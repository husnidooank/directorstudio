import { useEffect, useState } from 'react'

export const rupiah = (n) => 'Rp ' + Number(n ?? 0).toLocaleString('id-ID')

function useFetch(url) {
  const [state, setState] = useState({ loading: true, data: null, error: null })
  useEffect(() => {
    let alive = true
    fetch(url)
      .then(async (r) => {
        const d = await r.json().catch(() => ({}))
        if (alive) setState({ loading: false, data: r.ok ? d : null, error: r.ok ? null : r.status })
      })
      .catch(() => alive && setState({ loading: false, data: null, error: 'network' }))
    return () => { alive = false }
  }, [url])
  return state
}

export const useProducts = () => {
  const s = useFetch('/api/products')
  return { ...s, products: s.data?.products ?? [] }
}
export const useProduct = (slug) => {
  const s = useFetch(`/api/products/${slug}`)
  return { ...s, product: s.data?.product ?? null }
}

// Metode bayar aktif dari Tripay. Kalau gagal dimuat, daftar kosong dan server memakai metode bawaan.
export const usePaymentChannels = () => {
  const s = useFetch('/api/payment-channels')
  return s.data?.channels ?? []
}
