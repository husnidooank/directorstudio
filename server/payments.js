import { env, sql, sha256, randomToken, extendExpiry, sendEmail, getDokuStatus } from './lib.js'

const rupiah = (n) => 'Rp ' + n.toLocaleString('id-ID')

// Status transaksi DOKU -> status order. FAILED = satu percobaan gagal (pembeli masih bisa mencoba lagi) -> diabaikan.
export const ORDER_STATUS = { SUCCESS: 'paid', EXPIRED: 'expired' }

export async function loginLink(customerId) {
  const token = randomToken()
  await sql()`insert into login_tokens (token_hash, customer_id, expires_at)
              values (${sha256(token)}, ${customerId}, ${new Date(Date.now() + 30 * 60e3)})`
  return `${env('SITE_URL')}/api/auth/verify?token=${token}`
}

// Ubah status order. Atomik: hanya satu pemanggil (webhook, cek status, atau cron) yang berhasil menandai
// order lunas, jadi lisensi, kupon, dan email tidak terproses dua kali. Mengembalikan true kalau order berubah.
export async function settleOrder(orderId, status) {
  const [order] = await sql()`
    update orders set status = ${status}, paid_at = ${status === 'paid' ? new Date() : null}
    where id = ${orderId} and status <> 'paid' and status <> ${status}
    returning *`
  if (!order) return false
  if (status !== 'paid') return true

  if (order.coupon_id) await sql()`update coupons set used_count = used_count + 1 where id = ${order.coupon_id}`
  const items = await sql()`select p.* from order_items i join products p on p.id = i.product_id where i.order_id = ${order.id}`
  for (const product of items) {
    const [existing] = await sql()`select * from licenses where customer_id = ${order.customer_id} and product_id = ${product.id}`
    const expires = extendExpiry(existing?.expires_at, product.license_days)
    await sql()`
      insert into licenses (customer_id, product_id, expires_at, status, license_key)
      values (${order.customer_id}, ${product.id}, ${expires}, 'active',
              ${product.has_license_key ? randomToken().slice(0, 24).toUpperCase() : null})
      on conflict (customer_id, product_id) do update
        set expires_at = ${expires}, status = 'active', reminded_7d = false, reminded_1d = false`
  }
  const link = await loginLink(order.customer_id)
  await sendEmail({
    to: order.customer_email,
    subject: `Pembayaran berhasil di DapurPromo`,
    html: `<p>Terima kasih! Akses berikut sudah aktif (${rupiah(order.amount)}):</p>
           <ul>${items.map((p) => `<li>${p.name}</li>`).join('')}</ul>
           <p><a href="${link}">Masuk ke akun &amp; download</a> (link berlaku 30 menit).</p>`,
  })
  return true
}

// Tanya DOKU langsung untuk satu order (cadangan kalau notifikasi tidak sampai). Tidak pernah melempar error.
export async function syncOrderWithDoku(orderId) {
  try {
    const mapped = ORDER_STATUS[await getDokuStatus(orderId)]
    if (mapped) await settleOrder(orderId, mapped)
  } catch (err) {
    console.error('cek status DOKU gagal', err)
  }
}

// Dipanggil terjadwal: cek order yang masih pending (maks. 25 jam terakhir, sesuai batas bayar 24 jam).
export async function reconcilePending() {
  const rows = await sql()`
    select id from orders
    where status = 'pending' and created_at > now() - interval '25 hours' and created_at < now() - interval '2 minutes'
    order by created_at limit 50`
  let changed = 0
  for (const { id } of rows) {
    try {
      const mapped = ORDER_STATUS[await getDokuStatus(id)]
      if (mapped && (await settleOrder(id, mapped))) changed++
    } catch (err) {
      console.error('rekonsiliasi gagal untuk', id, err)
    }
  }
  return changed
}
