import { useState, useEffect } from 'react'
import { X, Paperclip, Trash2 } from 'lucide-react'
import { MEMBERS, CATS, today, rp, fmtDate } from './lib'
import { supabase } from './supabase'
export function Modal({ title, onClose, children }) {
 return (
<div className="fixed inset-0 z-50 bg-ink/40 flex items-end sm:items-center justify-center p-3">
<div role="dialog" aria-modal="true" className="card w-full max-w-lg max-h-[90vh] overflow-y-auto">
<div className="flex justify-between mb-4">
<h2 className="text-lg font-bold">{title}</h2>
<button aria-label="Close" onClick={onClose}><X /></button>
</div>
       {children}
</div>
</div>
 )
}
export function Files({ files = [], onRemove }) {
 const [urls, setUrls] = useState({})
 useEffect(() => {
   let active = true
   async function loadUrls() {
     const result = {}
     for (let i = 0; i < files.length; i++) {
       const f = files[i]
       if (f.path) {
         const { data, error } = await supabase.storage
           .from('receipts')
           .createSignedUrl(f.path, 3600)
         if (!error) result[i] = data.signedUrl
       } else if (f.url) {
         result[i] = f.url
       }
     }
     if (active) setUrls(result)
   }
   loadUrls()
   return () => { active = false }
 }, [files])
 return (
<ul className="space-y-2">
     {files.map((f, i) => (
<li key={f.path || f.name + i} className="flex items-center gap-3 border border-line rounded-xl p-2">
         {f.type?.startsWith('image/') ? (
           urls[i] ? <img src={urls[i]} alt="" className="w-12 h-12 rounded-lg object-cover" /> : <Paperclip />
         ) : <Paperclip />}
<a className="flex-1 truncate underline"
           href={urls[i] || undefined}
           target="_blank" rel="noreferrer">
           {f.name}
</a>
         {urls[i] && (
<a className="text-rose1 text-sm" href={urls[i]} download={f.name}>
             Download
</a>
         )}
         {onRemove && (
<button type="button" aria-label="Remove file" onClick={() => onRemove(i)}>
<Trash2 size={16} />
</button>
         )}
</li>
     ))}
</ul>
 )
}
export function Form({ initial, onSave, onClose }) {
 const [t, setT] = useState({
   type: 'expense',
   name: '',
   amount: '',
   date: today(),
   category: '',
   member: '',
   notes: '',
   files: [],
   ...initial
 })
 const [error, setError] = useState('')
 const [uploading, setUploading] = useState(false)
 const set = k => e => setT({ ...t, [k]: e.target.value })
 const addFiles = e => {
   const all = [...e.target.files]
   const ok = all.filter(f => /\.(jpe?g|png|pdf)$/i.test(f.name))
   setError(ok.length < all.length
     ? 'Only JPG, PNG or PDF files can be attached.'
     : '')
   setT({
     ...t,
     files: [
       ...t.files,
       ...ok.map(f => ({
         name: f.name,
         type: f.type,
         file: f,
         url: URL.createObjectURL(f)
       }))
     ]
   })
   e.target.value = ''
 }
 const submit = async e => {
   e.preventDefault()
   setError('')
   if (!t.name.trim() || !(+t.amount > 0) ||
       !t.date || !t.category || !t.member) {
     return setError('Fill in name, amount, date, category and family member.')
   }
   if (t.type === 'expense' && !t.files.length) {
     return setError('Attach at least one receipt to save an expense.')
   }
   setUploading(true)
   try {
     const savedFiles = []
     for (const f of t.files) {
       if (f.file) {
         const path = `${crypto.randomUUID()}-${f.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
         const { error: uploadError } = await supabase.storage
           .from('receipts')
           .upload(path, f.file, {
             contentType: f.type,
             upsert: false
           })
         if (uploadError) throw uploadError
         savedFiles.push({
           name: f.name,
           type: f.type,
           path
         })
       } else {
         savedFiles.push({
           name: f.name,
           type: f.type,
           path: f.path
         })
       }
     }
     await onSave({
       ...t,
       amount: Math.round(+t.amount),
       files: savedFiles
     })
   } catch (err) {
     setError('Save/upload failed: ' + err.message)
   } finally {
     setUploading(false)
   }
 }
 const select = (k, label, opts) => (
<label className="block">
     {label}
<select className="input" value={t[k]} onChange={set(k)}>
<option value="">Choose…</option>
       {opts.map(o => <option key={o}>{o}</option>)}
</select>
</label>
 )
 const inc = t.type === 'income'
 return (
<Modal title={`${t.id ? 'Edit' : 'Add'} ${t.type}`} onClose={onClose}>
<form onSubmit={submit} noValidate className="space-y-3">
       {!t.id && (
<div className="grid grid-cols-2 gap-2">
           {['expense', 'income'].map(k => (
<button type="button" key={k}
               onClick={() => setT({ ...t, type: k, category: '' })}
               className={`rounded-xl py-2 capitalize border border-line ${t.type === k ? 'bg-soft font-bold' : ''}`}>
               {k}
</button>
           ))}
</div>
       )}
<label className="block">
         {inc ? 'Income name' : 'Transaction name'}
<input className="input" value={t.name} onChange={set('name')} />
</label>
<label className="block">
         Amount (IDR)
<input className="input" type="number" min="1"
           inputMode="numeric" value={t.amount} onChange={set('amount')} />
         {+t.amount > 0 && <small>{rp(+t.amount)}</small>}
</label>
<label className="block">
         Date
<input className="input" type="date" value={t.date} onChange={set('date')} />
</label>
       {select('category', 'Category', CATS[t.type])}
       {select('member', inc ? 'Received by' : 'Paid by', MEMBERS)}
<label className="block">
         Notes
<textarea className="input" value={t.notes} onChange={set('notes')} />
</label>
<label className="block">
         Attachments {inc ? '(optional)' : '(required)'}
<input className="input" type="file" multiple
           accept=".jpg,.jpeg,.png,.pdf" onChange={addFiles} />
</label>
<Files files={t.files}
         onRemove={i => setT({
           ...t,
           files: t.files.filter((_, n) => n !== i)
         })}
       />
       {error && <p role="alert" className="text-red-600 text-sm">{error}</p>}
<button disabled={uploading} className="btn w-full disabled:opacity-60">
         {uploading ? 'Uploading...' : `Save ${t.type}`}
</button>
</form>
</Modal>
 )
}
export function Detail({ t, onClose }) {
 return (
<Modal title={t.name} onClose={onClose}>
<p className="text-2xl font-bold mb-2">{rp(t.amount)}</p>
<p className="capitalize">{t.type}, {t.category}</p>
<p>{t.member}, {fmtDate(t.date)}</p>
<p className="my-3">{t.notes || 'No notes'}</p>
<Files files={t.files || []} />
</Modal>
 )
}
