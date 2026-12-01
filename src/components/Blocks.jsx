import { Link } from 'react-router-dom'
import { safeUrl, youtubeId } from '../lib/blocks'
import { rupiah } from '../lib/products'
import { CheckIcon } from './ui'

const Heading = ({ children }) => (children ? <h2 className="text-2xl font-bold mb-5 text-center">{children}</h2> : null)
const Section = ({ children, className = '' }) => <section className={`max-w-2xl mx-auto px-4 py-8 ${className}`}>{children}</section>
const Btn = ({ to, children }) => (
  <Link to={to} className="btn btn-primary px-8 py-3.5 text-lg">{children}</Link>
)

function Block({ b, product }) {
  const checkout = `/checkout/${product.slug}`
  switch (b.type) {
    case 'hero':
      return (
        <div className="bg-linear-to-b from-indigo-50 to-slate-50"><Section className="text-center pt-12 pb-10">
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">{b.headline}</h1>
          {b.subheadline && <p className="mt-4 text-lg text-slate-600 whitespace-pre-line">{b.subheadline}</p>}
          {safeUrl(b.image) && <img src={safeUrl(b.image)} alt="" className="mt-6 rounded-2xl mx-auto max-h-96 shadow-md" loading="lazy" />}
          <div className="mt-7"><Btn to={checkout}>{b.cta || 'Beli Sekarang'}</Btn></div>
          <p className="mt-3 text-sm text-slate-500">
            {rupiah(product.price)} {product.original_price > product.price && <s className="text-slate-400">{rupiah(product.original_price)}</s>}
          </p>
        </Section></div>
      )
    case 'text':
      return <Section><Heading>{b.heading}</Heading><p className="whitespace-pre-line leading-relaxed text-slate-700">{b.body}</p></Section>
    case 'features':
      return (
        <Section>
          <Heading>{b.heading}</Heading>
          <ul className="space-y-4">{b.items?.map((i, n) => (
            <li key={n} className="flex gap-3"><CheckIcon className="w-5 h-5 mt-0.5 shrink-0 text-indigo-600" /><div><b>{i.title}</b>{i.text && <p className="text-slate-600 text-sm">{i.text}</p>}</div></li>
          ))}</ul>
        </Section>
      )
    case 'image':
      return safeUrl(b.url) ? (
        <Section><figure><img src={safeUrl(b.url)} alt={b.caption || ''} className="rounded-xl w-full" loading="lazy" />
          {b.caption && <figcaption className="text-center text-sm text-slate-500 mt-2">{b.caption}</figcaption>}</figure></Section>
      ) : null
    case 'video': {
      const id = youtubeId(b.url)
      return id ? (
        <Section><div className="aspect-video"><iframe className="w-full h-full rounded-xl" src={`https://www.youtube-nocookie.com/embed/${id}`} title="Video" allowFullScreen loading="lazy" /></div></Section>
      ) : null
    }
    case 'testimonials':
      return (
        <Section>
          <Heading>{b.heading}</Heading>
          <div className="space-y-3">{b.items?.map((i, n) => (
            <blockquote key={n} className="card p-4"><p className="whitespace-pre-line">“{i.text}”</p><footer className="mt-2 text-sm font-semibold">{i.name}</footer></blockquote>
          ))}</div>
        </Section>
      )
    case 'faq':
      return (
        <Section>
          <Heading>{b.heading}</Heading>
          <div className="space-y-2">{b.items?.map((i, n) => (
            <details key={n} className="card p-4"><summary className="font-semibold cursor-pointer">{i.q}</summary><p className="mt-2 text-slate-600 whitespace-pre-line">{i.a}</p></details>
          ))}</div>
        </Section>
      )
    case 'cta':
      return (
        <Section className="text-center">
          <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-8">
            <h2 className="text-2xl font-bold">{b.heading}</h2>
            {b.text && <p className="mt-2 text-slate-600">{b.text}</p>}
            <div className="mt-5"><Btn to={checkout}>{b.button || 'Beli Sekarang'}</Btn></div>
          </div>
        </Section>
      )
    default:
      return null
  }
}

export default function Blocks({ blocks, product }) {
  return <>{blocks.map((b) => <Block key={b.id} b={b} product={product} />)}</>
}
