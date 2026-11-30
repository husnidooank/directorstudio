import { BLOCKS, newBlock } from '../lib/blocks'

const inp = 'w-full border rounded-lg px-3 py-2 text-sm'

function Field({ f, value, onChange }) {
  const common = { className: inp, value: value ?? '', placeholder: f.label, onChange: (e) => onChange(e.target.value) }
  return f.type === 'textarea' ? <textarea rows={3} {...common} /> : <input type={f.type === 'url' ? 'url' : 'text'} {...common} />
}

function BlockCard({ b, i, total, update, move, remove }) {
  const spec = BLOCKS[b.type]
  const set = (k, v) => update({ ...b, [k]: v })
  const setItem = (n, k, v) => set(spec.list.key, b[spec.list.key].map((it, x) => (x === n ? { ...it, [k]: v } : it)))
  return (
    <div className="border rounded-xl p-4 bg-white">
      <div className="flex justify-between items-center mb-3">
        <b className="text-sm">{i + 1}. {spec.label}</b>
        <div className="flex gap-1 text-sm">
          <button type="button" disabled={i === 0} onClick={() => move(-1)} className="px-2 border rounded disabled:opacity-30" aria-label="Naik">↑</button>
          <button type="button" disabled={i === total - 1} onClick={() => move(1)} className="px-2 border rounded disabled:opacity-30" aria-label="Turun">↓</button>
          <button type="button" onClick={remove} className="px-2 border rounded text-red-600" aria-label="Hapus">✕</button>
        </div>
      </div>
      <div className="space-y-2">
        {spec.fields.map((f) => <Field key={f.key} f={f} value={b[f.key]} onChange={(v) => set(f.key, v)} />)}
        {spec.list && (
          <div className="space-y-2 pl-3 border-l-2">
            {b[spec.list.key].map((it, n) => (
              <div key={n} className="space-y-1 relative">
                {spec.list.fields.map((f) => <Field key={f.key} f={f} value={it[f.key]} onChange={(v) => setItem(n, f.key, v)} />)}
                <button type="button" onClick={() => set(spec.list.key, b[spec.list.key].filter((_, x) => x !== n))} className="text-xs text-red-600 underline">hapus {spec.list.label.toLowerCase()}</button>
              </div>
            ))}
            <button type="button" onClick={() => set(spec.list.key, [...b[spec.list.key], structuredClone(spec.list.init)])} className="text-sm underline">+ {spec.list.label}</button>
          </div>
        )}
      </div>
    </div>
  )
}

export default function PageEditor({ blocks, onChange }) {
  const update = (i, nb) => onChange(blocks.map((b, x) => (x === i ? nb : b)))
  const move = (i, d) => { const a = [...blocks]; [a[i], a[i + d]] = [a[i + d], a[i]]; onChange(a) }
  return (
    <div className="space-y-3">
      <div className="font-semibold">Halaman jualan {blocks.length === 0 && <span className="font-normal text-sm text-slate-500">(kosong: pakai tampilan sederhana)</span>}</div>
      {blocks.map((b, i) => (
        <BlockCard key={b.id} b={b} i={i} total={blocks.length} update={(nb) => update(i, nb)} move={(d) => move(i, d)} remove={() => onChange(blocks.filter((_, x) => x !== i))} />
      ))}
      <div className="flex flex-wrap gap-2">
        {Object.entries(BLOCKS).map(([type, s]) => (
          <button key={type} type="button" onClick={() => onChange([...blocks, newBlock(type)])} className="px-3 py-1.5 text-sm border rounded-lg bg-slate-50">+ {s.label}</button>
        ))}
      </div>
    </div>
  )
}
