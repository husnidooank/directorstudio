// Murni (tanpa DB) supaya gampang dites. Harga SELALU dihitung di server.
export function validateCoupon(coupon, productIds, now = new Date()) {
  if (!coupon || !coupon.active) throw new Error('Kode kupon tidak valid')
  if (coupon.expires_at && new Date(coupon.expires_at) < now) throw new Error('Kupon sudah kedaluwarsa')
  if (coupon.max_uses != null && coupon.used_count >= coupon.max_uses) throw new Error('Kuota kupon habis')
  if (coupon.product_id && !productIds.includes(coupon.product_id)) throw new Error('Kupon tidak berlaku untuk produk ini')
}

export function computePricing({ product, bump = null, coupon = null, kind = 'purchase', now = new Date() }) {
  const items = [{
    product,
    price: kind === 'renewal' ? (product.renewal_price ?? product.price) : product.price,
  }]
  if (kind === 'purchase' && bump) items.push({ product: bump, price: product.bump_price ?? bump.price })
  const subtotal = items.reduce((n, i) => n + i.price, 0)

  let discount = 0
  if (coupon && kind === 'purchase') {
    validateCoupon(coupon, items.map((i) => i.product.id), now)
    discount = coupon.type === 'percent' ? Math.floor((subtotal * coupon.value) / 100) : Math.min(coupon.value, subtotal)
  }
  const total = subtotal - discount
  if (total < 1000) throw new Error('Total pembayaran terlalu kecil')
  return { items, subtotal, discount, total }
}
