// Meta Pixel & TikTok Pixel, dimuat hanya kalau ID diset di env server (/api/config).
let ready
export function initPixels() {
  ready ??= fetch('/api/config').then((r) => r.json()).then((cfg) => {
    if (cfg.metaPixelId && !window.fbq) {
      !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', cfg.metaPixelId)
    }
    if (cfg.tiktokPixelId && !window.ttq) {
      !function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.load=function(e){var n="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._t=ttq._t||{},ttq._t[e]=+new Date;var o=d.createElement("script");o.type="text/javascript",o.async=!0,o.src=n+"?sdkid="+e+"&lib="+t;var a=d.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load(cfg.tiktokPixelId)}(window,document,'ttq');
    }
  }).catch(() => {})
  return ready
}

// event: 'PageView' | 'ViewContent' | 'InitiateCheckout' | 'Purchase'
export async function track(event, data = {}) {
  await initPixels()
  if (window.fbq) window.fbq('track', event, data.value != null ? { value: data.value, currency: 'IDR', content_name: data.name } : {})
  if (window.ttq) {
    const map = { PageView: null, ViewContent: 'ViewContent', InitiateCheckout: 'InitiateCheckout', Purchase: 'CompletePayment' }
    const name = map[event]
    if (name) window.ttq.track(name, data.value != null ? { value: data.value, currency: 'IDR', content_name: data.name } : {})
    else window.ttq.page()
  }
}
