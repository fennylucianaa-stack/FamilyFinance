import { useState } from 'react'
import { Paperclip, Pencil, Trash2 } from 'lucide-react'
import { MEMBERS, CATS, rp, fmtDate } from './lib'

export function Rows({ items, onView, onEdit, onDelete }) {
  if (!items.length) return <p className="py-8 text-center opacity-70">No transactions here yet. Use “Add transaction” to record one.</p>
  return <ul className="divide-y divide-line">{items.map(t => <li key={t.id} className="flex items-center gap-2 py-3">
    <button className="flex-1 min-w-0 text-left" onClick={() => onView(t)}>
      <span className="font-semibold flex items-center gap-1">{t.name}{t.files.length>0 && <Paperclip size={14}/>}</span>
      <span className="block text-sm opacity-70">{fmtDate(t.date)}, {t.category}, {t.member}, {t.type}</span>
    </button>
    <b className={t.type==='income'?'text-[#16865B]':'text-[#DC4C55]'}>
 {t.type==='income'?'+':'−'}{rp(t.amount)}
</b>
    {onEdit && <><button aria-label="Edit" onClick={() => onEdit(t)}><Pencil size={16}/></button><button aria-label="Delete" onClick={() => onDelete(t)}><Trash2 size={16}/></button></>}
  </li>)}</ul>
}

export default function List({ tx, type, ...actions }) {
  const [f, setF] = useState({ q:'', type:'', category:'', member:'', from:'', to:'', sort:'new' })
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const items = tx.filter(t => (!type || t.type===type) && (!f.type || t.type===f.type)
    && t.name.toLowerCase().includes(f.q.toLowerCase()) && (!f.category || t.category===f.category)
    && (!f.member || t.member===f.member) && (!f.from || t.date>=f.from) && (!f.to || t.date<=f.to))
    .sort((a,b) => (f.sort==='new'?-1:1) * a.date.localeCompare(b.date))
  const select = (k, all, opts) => <select aria-label={all} className="input" value={f[k]} onChange={set(k)}><option value="">{all}</option>{opts.map(o => <option key={o}>{o}</option>)}</select>
  return <div className="card">
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 mb-3">
      <input aria-label="Search" placeholder="Search name" className="input" value={f.q} onChange={set('q')}/>
      {!type && select('type','All types',['income','expense'])}
      {select('category','All categories', type ? CATS[type] : [...CATS.income,...CATS.expense])}
      {select('member','All members',MEMBERS)}
      <label className="text-sm">From<input type="date" className="input" value={f.from} onChange={set('from')}/></label>
      <label className="text-sm">To<input type="date" className="input" value={f.to} onChange={set('to')}/></label>
      <select aria-label="Sort" className="input" value={f.sort} onChange={set('sort')}><option value="new">Newest first</option><option value="old">Oldest first</option></select>
    </div>
    <Rows items={items} {...actions}/>
  </div>
}
