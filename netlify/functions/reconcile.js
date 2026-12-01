import { reconcilePending } from '../../server/payments.js'
// Jaring pengaman: order yang masih pending dicek ke DOKU tiap 15 menit (kalau notifikasi tidak sampai
// dan pembeli menutup halaman sebelum status terkonfirmasi).
export default async () => {
  const changed = await reconcilePending()
  console.log(`order diperbarui dari DOKU: ${changed}`)
}
export const config = { schedule: '*/15 * * * *' }
