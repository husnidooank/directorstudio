import { env, sql, sendEmail, sha256, randomToken } from './lib.js'

async function loginLink(customerId) {
  const token = randomToken()
  await sql()`insert into login_tokens (token_hash, customer_id, expires_at)
              values (${sha256(token)}, ${customerId}, ${new Date(Date.now() + 24 * 3600e3)})`
  return `${env('SITE_URL')}/api/auth/verify?token=${token}`
}

// Dijalankan harian. H-1 dicek duluan; lisensi yang sudah masuk H-1 tidak dikirimi H-7 lagi.
export async function runReminders() {
  let sent = 0
  for (const [days, flag] of [[1, 'reminded_1d'], [7, 'reminded_7d']]) {
    const rows = await sql()`
      select l.id, c.id as customer_id, c.email, p.name, l.expires_at
      from licenses l join customers c on c.id = l.customer_id join products p on p.id = l.product_id
      where l.status = 'active' and l.expires_at is not null
        and l.expires_at > now() and l.expires_at <= now() + ${days + ' days'}::interval
        and not l.${sql()(flag)}`
    for (const r of rows) {
      const tgl = new Date(r.expires_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
      await sendEmail({
        to: r.email,
        subject: `Lisensi ${r.name} berakhir ${days === 1 ? 'besok' : 'dalam ' + days + ' hari'}`,
        html: `<p>Lisensi <b>${r.name}</b> berakhir pada ${tgl}.</p>
               <p><a href="${await loginLink(r.customer_id)}">Masuk &amp; perpanjang sekarang</a></p>`,
      })
      await sql()`update licenses set reminded_1d = true, reminded_7d = true where id = ${r.id}`
      sent++
    }
  }
  return sent
}
