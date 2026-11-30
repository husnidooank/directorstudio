import { runReminders } from '../../server/reminders.js'
export default async () => {
  const sent = await runReminders()
  console.log(`reminder terkirim: ${sent}`)
}
export const config = { schedule: '0 2 * * *' } // 02:00 UTC = 09:00 WIB
