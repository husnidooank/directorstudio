import { createCheckout } from '../../server/handlers.js'
export default (req) => createCheckout(req)
export const config = { path: '/api/checkout' }
