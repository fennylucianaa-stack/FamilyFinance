import { useMemo, useState } from 'react'
import {
  ArrowLeft, Building2, CalendarDays, Camera, CheckCircle2,
  ChevronRight, Clock3, Edit3, Home, Mail, MapPin, Phone,
  Plus, Search, Trash2, Upload, UserRound, X
} from 'lucide-react'

const initialProperties = [
  {
    id: 1,
    name: 'The Breeze Sentul Nirwana No. 3',
    address: 'Sentul Nirwana, Bogor',
    landArea: 105,
    buildingArea: 100,
    value: 1300000000,
    status: 'Rented',
    rent: 25000000,
    period: 'annual',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    tenant: { name: 'Nama Penyewa', nik: '', phone: '', email: '' },
    photos: [],
    notes: 'Contoh data awal — silakan sesuaikan.'
  },
  {
    id: 2,
    name: 'Jalan Bondol 1B',
    address: 'Tanah Sareal, Kota Bogor',
    landArea: 234,
    buildingArea: 336,
    value: 2500000000,
    status: 'Available',
    rent: 0,
    period: 'annual',
    startDate: '',
    endDate: '',
    tenant: { name: '', nik: '', phone: '', email: '' },
    photos: [],
    notes: 'Rumah 2 lantai.'
  },
  {
    id: 3,
    name: 'Tanah Kosong Jalan Bondol',
    address: 'Dekat Taman Heulang, Tanah Sareal, Bogor',
    landArea: 145,
    buildingArea: 0,
    value: 1000000000,
    status: 'Rented',
    rent: 6500000,
    period: 'monthly',
    startDate: '2026-06-01',
    endDate: '2027-05-31',
    tenant: { name: 'Nama Penyewa', nik: '', phone: '', email: '' },
    photos: [],
    notes: 'Contoh data sewa — periksa kembali status dan tanggal.'
  }
]

const money = n => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0
}).format(Number(n) || 0)

const monthlyRent = p => p.status === 'Rented'
  ? (Number(p.rent) || 0) / (p.period === 'annual' ? 12 : 1)
  : 0

const emptyProperty = {
  name: '', address: '', landArea: '', buildingArea: '', value: '',
  status: 'Available', rent: '', period: 'monthly', startDate: '',
  endDate: '', tenant: { name: '', nik: '', phone: '', email: '' },
  photos: [], notes: ''
}

export default function PropertyPortfolio() {
  const [properties, setProperties] = useState(initialProperties)
  const [selectedId, setSelectedId] = useState(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyProperty)
  const [showNik, setShowNik] = useState(false)

  const selected = properties.find(p => p.id === selectedId)
  const totals = useMemo(() => {
    const rented = properties.filter(p => p.status === 'Rented')
    const annual = rented.reduce((s, p) => s + monthlyRent(p) * 12, 0)
    return {
      value: properties.reduce((s, p) => s + Number(p.value || 0), 0),
      rented: rented.length,
      available: properties.length - rented.length,
      annual,
      monthly: annual / 12,
      occupancy: properties.length ? Math.round(rented.length / properties.length * 100) : 0
    }
  }, [properties])

  const visible = properties.filter(p =>
    (filter === 'All' || p.status === filter) &&
    `${p.name} ${p.address}`.toLowerCase().includes(query.toLowerCase())
  )

  function openAdd() {
    setEditingId(null)
    setForm({ ...emptyProperty, tenant: { ...emptyProperty.tenant }, photos: [] })
    setShowForm(true)
  }

  function openEdit(p) {
    setEditingId(p.id)
    setForm({ ...p, tenant: { ...p.tenant }, photos: [...(p.photos || [])] })
    setShowForm(true)
  }

  function save(e) {
    e.preventDefault()
    const next = {
      ...form,
      id: editingId ?? Math.max(0, ...properties.map(p => p.id)) + 1,
      landArea: Number(form.landArea) || 0,
      buildingArea: Number(form.buildingArea) || 0,
      value: Number(form.value) || 0,
      rent: Number(form.rent) || 0
    }
    setProperties(prev => editingId
      ? prev.map(p => p.id === editingId ? next : p)
      : [...prev, next])
    setShowForm(false)
    setSelectedId(next.id)
  }

  function update(field, value) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  function updateTenant(field, value) {
    setForm(prev => ({ ...prev, tenant: { ...prev.tenant, [field]: value } }))
  }

  function addPhotos(files) {
    const readers = Array.from(files || []).map(file => new Promise(resolve => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.readAsDataURL(file)
    }))
    Promise.all(readers).then(urls => setForm(prev => ({ ...prev, photos: [...prev.photos, ...urls] })))
  }

  function removeProperty(id) {
    if (window.confirm('Hapus properti dummy ini?')) {
      setProperties(prev => prev.filter(p => p.id !== id))
      setSelectedId(null)
    }
  }

  const fieldClass = 'mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100'
  const labelClass = 'block text-xs font-semibold text-slate-600'

  if (selected) return (
    <main className="mx-auto max-w-6xl space-y-5 p-4 pb-10 md:p-7">
      <button onClick={() => setSelectedId(null)} className="flex items-center gap-2 text-sm font-semibold text-blue-700">
        <ArrowLeft size={17} /> Back to Property Portfolio
      </button>
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        {selected.photos?.length ? (
          <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            {selected.photos.slice(0, 4).map((src, i) => <img key={i} src={src} alt={`${selected.name} ${i + 1}`} className="h-56 w-full object-cover" />)}
          </div>
        ) : (
          <div className="flex h-56 flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 to-blue-50 text-slate-400">
            <Building2 size={42} /><span className="text-sm">Property photos not uploaded</span>
          </div>
        )}
        <div className="space-y-5 p-5 md:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><span className={`rounded-full px-3 py-1 text-xs font-bold ${selected.status === 'Rented' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{selected.status}</span>
              <h1 className="mt-3 text-2xl font-bold text-slate-900">{selected.name}</h1>
              <p className="mt-1 flex items-center gap-1 text-sm text-slate-500"><MapPin size={14}/>{selected.address}</p>
            </div>
            <button onClick={() => openEdit(selected)} className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"><Edit3 size={16}/> Edit Property</button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Info label="Current Property Value" value={money(selected.value)} />
            <Info label="Land / Building" value={`${selected.landArea} / ${selected.buildingArea} m²`} />
            <Info label="Rental Price" value={selected.status === 'Rented' ? `${money(selected.rent)} / ${selected.period === 'annual' ? 'year' : 'month'}` : 'Not rented'} />
          </div>
          {selected.status === 'Rented' && <section className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
            <h2 className="font-bold text-slate-900">Rental Contract</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Info label="Start Date" value={selected.startDate || '-'} />
              <Info label="End Date" value={selected.endDate || '-'} />
            </div>
            {selected.endDate && <p className="mt-3 flex items-center gap-2 text-xs text-emerald-800"><Clock3 size={14}/> Contract end date is {selected.endDate}.</p>}
          </section>}
          <section className="rounded-2xl border border-slate-200 p-4">
            <h2 className="font-bold text-slate-900">Tenant Information</h2>
            {selected.status === 'Rented' ? <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Info label="Tenant Name" value={selected.tenant?.name || '-'} />
              <Info label="NIK" value={selected.tenant?.nik ? `${selected.tenant.nik.slice(0, 4)}••••••••••••` : 'Not provided'} />
              <Info label="Phone" value={selected.tenant?.phone || '-'} />
              <Info label="Email" value={selected.tenant?.email || '-'} />
            </div> : <p className="mt-2 text-sm text-slate-500">No active tenant. Add tenant details when the property is rented.</p>}
          </section>
          {selected.notes && <p className="text-sm text-slate-500">{selected.notes}</p>}
          <div className="flex justify-end"><button onClick={() => removeProperty(selected.id)} className="flex items-center gap-2 text-sm font-semibold text-red-600"><Trash2 size={15}/> Delete property</button></div>
        </div>
      </section>
    </main>
  )

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 pb-10 md:p-7">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-widest text-blue-600">Family Financial Management</p><h1 className="mt-1 text-2xl font-bold text-slate-900 md:text-3xl">Property Portfolio</h1><p className="mt-1 text-sm text-slate-500">Manage properties, rental contracts and tenant information.</p></div>
        <button onClick={openAdd} className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"><Plus size={17}/> Add Property</button>
      </header>

      <section className="rounded-3xl bg-gradient-to-br from-blue-800 to-blue-500 p-5 text-white shadow-lg md:p-7">
        <p className="text-sm text-blue-100">Total Property Value</p><p className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">{money(totals.value)}</p>
        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-white/20 pt-4 md:grid-cols-4">
          <Metric label="Total Properties" value={properties.length}/>
          <Metric label="Rented" value={totals.rented}/>
          <Metric label="Available" value={totals.available}/>
          <Metric label="Occupancy Rate" value={`${totals.occupancy}%`}/>
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5"><p className="text-sm font-medium text-emerald-800">Monthly Passive Income</p><p className="mt-2 text-2xl font-bold text-emerald-700">{money(totals.monthly)}</p><p className="mt-1 text-xs text-emerald-700/75">Based on active rental contracts</p></div>
        <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5"><p className="text-sm font-medium text-blue-800">Annual Passive Income</p><p className="mt-2 text-2xl font-bold text-blue-700">{money(totals.annual)}</p><p className="mt-1 text-xs text-blue-700/75">Annualized rental income</p></div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold text-slate-900">Property Details</h2><span className="text-xs text-slate-500">{visible.length} properties shown</span></div>
        <div className="flex flex-wrap gap-2">
          <div className="relative min-w-48 flex-1"><Search className="absolute left-3 top-3 text-slate-400" size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search property..." className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500"/></div>
          {['All', 'Rented', 'Available'].map(f => <button key={f} onClick={() => setFilter(f)} className={`rounded-xl px-3 py-2 text-sm font-semibold ${filter === f ? 'bg-blue-600 text-white' : 'border border-slate-200 text-slate-600'}`}>{f}</button>)}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {visible.map(p => <article key={p.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="relative flex h-44 items-center justify-center bg-gradient-to-br from-slate-100 to-blue-50 text-slate-300">
              {p.photos?.[0] ? <img src={p.photos[0]} alt={p.name} className="h-full w-full object-cover"/> : <div className="flex flex-col items-center gap-2"><Home size={40}/><span className="text-xs">Upload property photo</span></div>}
              <span className={`absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-bold ${p.status === 'Rented' ? 'bg-emerald-100 text-emerald-800' : 'bg-white text-slate-600'}`}>{p.status}</span>
            </div>
            <div className="space-y-3 p-4">
              <div><h3 className="font-bold text-slate-900">{p.name}</h3><p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><MapPin size={13}/>{p.address}</p></div>
              <div className="flex justify-between gap-2 text-xs text-slate-500"><span>LT {p.landArea} m²</span><span>LB {p.buildingArea} m²</span></div>
              <div className="border-t border-slate-100 pt-3"><p className="text-xs text-slate-500">Current Value</p><p className="font-bold text-slate-900">{money(p.value)}</p></div>
              <div className="flex items-end justify-between gap-2"><div><p className="text-xs text-slate-500">Rental Price</p><p className="font-bold text-emerald-700">{p.status === 'Rented' ? `${money(p.rent)} / ${p.period === 'annual' ? 'year' : 'month'}` : 'Not rented'}</p></div><button onClick={() => setSelectedId(p.id)} className="flex items-center gap-1 text-sm font-bold text-blue-700">View Details <ChevronRight size={16}/></button></div>
              {p.status === 'Rented' && <p className="flex items-center gap-1 text-xs text-slate-500"><CalendarDays size={13}/> {p.startDate || '—'} to {p.endDate || '—'}</p>}
            </div>
          </article>)}
        </div>
      </section>

      {showForm && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 md:p-6">
        <form onSubmit={save} className="my-auto max-h-[95vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl md:p-7">
          <div className="flex items-center justify-between"><div><h2 className="text-xl font-bold text-slate-900">{editingId ? 'Edit Property' : 'Add Property'}</h2><p className="text-xs text-slate-500">Property and rental information</p></div><button type="button" onClick={() => setShowForm(false)} className="rounded-full p-2 text-slate-500 hover:bg-slate-100"><X/></button></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={`${labelClass} sm:col-span-2`}>Property name<input required className={fieldClass} value={form.name} onChange={e => update('name', e.target.value)} placeholder="e.g. The Breeze Sentul"/></label>
            <label className={`${labelClass} sm:col-span-2`}>Address<input className={fieldClass} value={form.address} onChange={e => update('address', e.target.value)}/></label>
            <label className={labelClass}>Land area (m²)<input type="number" min="0" className={fieldClass} value={form.landArea} onChange={e => update('landArea', e.target.value)}/></label>
            <label className={labelClass}>Building area (m²)<input type="number" min="0" className={fieldClass} value={form.buildingArea} onChange={e => update('buildingArea', e.target.value)}/></label>
            <label className={`${labelClass} sm:col-span-2`}>Current property value (Rp)<input required type="number" min="0" className={fieldClass} value={form.value} onChange={e => update('value', e.target.value)}/></label>
            <label className={labelClass}>Rental status<select className={fieldClass} value={form.status} onChange={e => update('status', e.target.value)}><option>Available</option><option>Rented</option></select></label>
            <label className={labelClass}>Rental amount (Rp)<input type="number" min="0" className={fieldClass} value={form.rent} onChange={e => update('rent', e.target.value)}/></label>
            <label className={labelClass}>Rental period<select className={fieldClass} value={form.period} onChange={e => update('period', e.target.value)}><option value="monthly">Per month</option><option value="annual">Per year</option></select></label>
            <label className={labelClass}>Contract start<input type="date" className={fieldClass} value={form.startDate} onChange={e => update('startDate', e.target.value)}/></label>
            <label className={labelClass}>Contract end<input type="date" className={fieldClass} value={form.endDate} onChange={e => update('endDate', e.target.value)}/></label>
          </div>
          <div className="rounded-2xl border border-slate-200 p-4"><h3 className="mb-3 flex items-center gap-2 font-bold text-slate-800"><UserRound size={17}/> Tenant Information</h3><div className="grid gap-3 sm:grid-cols-2">
            <label className={labelClass}>Full name<input className={fieldClass} value={form.tenant.name} onChange={e => updateTenant('name', e.target.value)}/></label>
            <label className={labelClass}>NIK<input inputMode="numeric" maxLength={16} className={fieldClass} value={form.tenant.nik} onChange={e => updateTenant('nik', e.target.value.replace(/\D/g, '').slice(0,16))} placeholder="16 digit NIK"/></label>
            <label className={labelClass}>Phone<input className={fieldClass} value={form.tenant.phone} onChange={e => updateTenant('phone', e.target.value)}/></label>
            <label className={labelClass}>Email<input type="email" className={fieldClass} value={form.tenant.email} onChange={e => updateTenant('email', e.target.value)}/></label>
          </div><p className="mt-2 text-xs text-amber-700">Prototype only. Do not enter real NIK or sensitive tenant data here.</p></div>
          <div className="rounded-2xl border border-slate-200 p-4"><h3 className="mb-2 flex items-center gap-2 font-bold text-slate-800"><Camera size={17}/> Property Photos</h3><label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-blue-300 bg-blue-50 p-4 text-sm font-semibold text-blue-700"><Upload size={17}/> Upload photos<input type="file" accept="image/*" multiple className="hidden" onChange={e => addPhotos(e.target.files)}/></label>{form.photos.length > 0 && <div className="mt-3 grid grid-cols-3 gap-2">{form.photos.map((src,i) => <img key={i} src={src} alt="Property preview" className="h-20 w-full rounded-lg object-cover"/>)}</div>}</div>
          <label className={labelClass}>Notes<textarea rows="2" className={fieldClass} value={form.notes} onChange={e => update('notes', e.target.value)}/></label>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</button><button type="submit" className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white">Save Property</button></div>
        </form>
      </div>}
    </main>
  )
}

function Metric({ label, value }) {
  return <div><p className="text-xs text-blue-100">{label}</p><p className="mt-1 text-xl font-bold">{value}</p></div>
}

function Info({ label, value }) {
  return <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 break-words text-sm font-bold text-slate-900">{value || '-'}</p></div>
}
