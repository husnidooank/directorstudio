// Handler framework-agnostic: (Request) => Response.
// Netlify Functions memanggilnya langsung; di VPS tinggal dipasang di Hono/Express.
// TODO Fase 2: createCheckout (buat order + Xendit invoice), xenditWebhook (verifikasi
// x-callback-token, tandai paid, kirim email berisi link download), download (cek token).
export async function createCheckout(/* req */) {
  return Response.json({ error: 'Belum diimplementasi (Fase 2)' }, { status: 501 })
}
