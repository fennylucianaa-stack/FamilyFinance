import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft, Building2, CalendarDays, Camera, ChevronRight, Clock3,
  Edit3, FileText, Home, MapPin, Plus, Search, Trash2, Upload,
  UserRound, X, Download
} from 'lucide-react'
import { supabase } from './supabase'

const PHOTO_BUCKET = 'property-photos'
const CONTRACT_BUCKET = 'property-contracts'

const money = n => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0
}).format(Number(n) || 0)

const today = () => new Date().toISOString().slice(0, 10)

const emptyProperty = {
  name: '', address: '', description: '', landArea: '',
  buildingArea: '', value: '', ownership: 'Family', photos: []
}

const emptyRental = {
  rent: '', period: 'monthly', startDate: '', endDate: '',
  tenantName: '', nik: '', phone: '', notes: '', contractFile: null
}

function getErrorMessage(error) {
  return error?.message || 'Terjadi kesalahan. Silakan coba lagi.'
}

export default function PropertyPortfolio() {
  const [properties, setProperties] = useState([])
  const [rentalsByAsset, setRentalsByAsset] = useState({})
  const [photosByAsset, setPhotosByAsset] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [pageError, setPageError] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [showPropertyForm, setShowPropertyForm] = useState(false)
  const [showRentalForm, setShowRentalForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [propertyForm, setPropertyForm] = useState(emptyProperty)
  const [rentalForm, setRentalForm] = useState(emptyRental)
  const [showNik, setShowNik] = useState(false)

  useEffect(() => {
    loadPortfolio()
  }, [])

  async function loadPortfolio() {
    setLoading(true)
    setPageError('')
    try {
      const { data: assets, error: assetError } = await supabase
        .from('assets')
        .select('id, name, category, description, purchase_value, current_value, ownership, address, land_area, building_area')
        .eq('category', 'Property')
        .order('created_at', { ascending: true })
      if (assetError) throw assetError

      const ids = (assets || []).map(item => item.id)
      let rentals = []
      let photos = []

      if (ids.length) {
        const [{ data: rentalData, error: rentalError }, { data: photoData, error: photoError }] = await Promise.all([
          supabase
            .from('property_rentals')
            .select('id, asset_id, rental_amount, rental_period, start_date, end_date, status, notes, contract_file_path, contract_file_name, created_at')
            .in('asset_id', ids)
            .order('start_date', { ascending: false }),
          supabase
            .from('property_photos')
            .select('id, asset_id, storage_path, caption, created_at')
            .in('asset_id', ids)
            .order('created_at', { ascending: false })
        ])
        if (rentalError) throw rentalError
        if (photoError) throw photoError
        rentals = rentalData || []
        photos = photoData || []
      }

      const rentalIds = rentals.map(item => item.id)
      let tenants = []
      if (rentalIds.length) {
        const { data, error } = await supabase
          .from('property_tenants')
          .select('id, rental_id, tenant_name, nik, phone')
          .in('rental_id', rentalIds)
        if (error) throw error
        tenants = data || []
      }

      const tenantMap = Object.fromEntries(tenants.map(t => [t.rental_id, t]))
      const rentalMap = {}
      rentals.forEach(r => {
        rentalMap[r.asset_id] ||= []
        rentalMap[r.asset_id].push({ ...r, tenant: tenantMap[r.id] || null })
      })

      const photoMap = {}
      for (const photo of photos) {
        photoMap[photo.asset_id] ||= []
        const { data } = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(photo.storage_path)
        // Private buckets require signed URLs; these are generated below.
        photoMap[photo.asset_id].push({ ...photo, url: data?.publicUrl || '' })
      }
      for (const list of Object.values(photoMap)) {
        for (const photo of list) {
          const { data, error } = await supabase.storage
            .from(PHOTO_BUCKET)
            .createSignedUrl(photo.storage_path, 60 * 60)
          if (!error && data?.signedUrl) photo.url = data.signedUrl
        }
      }

      setProperties(assets || [])
      setRentalsByAsset(rentalMap)
      setPhotosByAsset(photoMap)
    } catch (error) {
      setPageError(getErrorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  const getRentals = assetId => rentalsByAsset[assetId] || []
  const getActiveRental = assetId => getRentals(assetId).find(r => r.status === 'active' && r.end_date >= today()) || null
  const getStatus = assetId => getActiveRental(assetId) ? 'Rented' : 'Available'

  const totals = useMemo(() => {
    const rented = properties.filter(p => getActiveRental(p.id))
    const annual = rented.reduce((sum, p) => {
      const r = getActiveRental(p.id)
      return sum + (Number(r?.rental_amount) || 0) * (r?.rental_period === 'yearly' ? 1 : 12)
    }, 0)
    return {
      value: properties.reduce((sum, p) => sum + Number(p.current_value || 0), 0),
      rented: rented.length,
      available: properties.length - rented.length,
      annual,
      monthly: annual / 12,
      occupancy: properties.length ? Math.round(rented.length / properties.length * 100) : 0
    }
  }, [properties, rentalsByAsset])

  const visible = properties.filter(p => {
    const status = getStatus(p.id)
    return (filter === 'All' || status === filter) &&
      `${p.name} ${p.address || ''}`.toLowerCase().includes(query.toLowerCase())
  })

  const selected = properties.find(p => p.id === selectedId)
  const selectedRental = selected ? getActiveRental(selected.id) : null
  const selectedPhotos = selected ? (photosByAsset[selected.id] || []) : []

  function openAddProperty() {
    setEditingId(null)
    setPropertyForm({ ...emptyProperty })
    setShowPropertyForm(true)
  }

  function openEditProperty(p) {
    setEditingId(p.id)
    setPropertyForm({
      name: p.name || '',
      address: p.address || '',
      description: p.description || '',
      landArea: p.land_area ?? '',
      buildingArea: p.building_area ?? '',
      value: p.current_value ?? '',
      ownership: p.ownership || 'Family',
      photos: []
    })
    setShowPropertyForm(true)
  }

  async function saveProperty(e) {
    e.preventDefault()
    setSaving(true)
    setPageError('')
    try {
      const payload = {
        name: propertyForm.name.trim(),
        category: 'Property',
        description: propertyForm.description || null,
        current_value: Number(propertyForm.value) || 0,
        ownership: propertyForm.ownership || 'Family',
        address: propertyForm.address || null,
        land_area: Number(propertyForm.landArea) || 0,
        building_area: Number(propertyForm.buildingArea) || 0,
        updated_at: new Date().toISOString()
      }

      let assetId = editingId
      if (editingId) {
        const { error } = await supabase.from('assets').update(payload).eq('id', editingId)
        if (error) throw error
      } else {
        const { data, error } = await supabase.from('assets')
          .insert({ ...payload, purchase_value: Number(propertyForm.value) || 0 })
          .select('id').single()
        if (error) throw error
        assetId = data.id
      }

      const files = propertyForm.photos || []
      for (const file of files) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
        const path = `${assetId}/${Date.now()}-${safeName}`
        const { error: uploadError } = await supabase.storage.from(PHOTO_BUCKET).upload(path, file, {
          upsert: false,
          contentType: file.type || undefined
        })
        if (uploadError) throw uploadError
        const { error: photoError } = await supabase.from('property_photos').insert({
          asset_id: assetId,
          storage_path: path,
          caption: file.name
        })
        if (photoError) throw photoError
      }

      setShowPropertyForm(false)
      await loadPortfolio()
      setSelectedId(assetId)
    } catch (error) {
      setPageError(getErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  function openRentalForm() {
    setRentalForm({ ...emptyRental })
    setShowRentalForm(true)
  }

  async function saveRental(e) {
    e.preventDefault()
    if (!selected) return
    setSaving(true)
    setPageError('')
    try {
      if (!rentalForm.startDate || !rentalForm.endDate) {
        throw new Error('Tanggal mulai dan berakhir kontrak wajib diisi.')
      }
      if (rentalForm.endDate < rentalForm.startDate) {
        throw new Error('Tanggal akhir kontrak tidak boleh sebelum tanggal mulai.')
      }

      const { data: rental, error: rentalError } = await supabase
        .from('property_rentals')
        .insert({
          asset_id: selected.id,
          rental_amount: Number(rentalForm.rent) || 0,
          rental_period: rentalForm.period,
          start_date: rentalForm.startDate,
          end_date: rentalForm.endDate,
          status: 'active',
          notes: rentalForm.notes || null
        })
        .select('id')
        .single()
      if (rentalError) throw rentalError

      const { error: tenantError } = await supabase.from('property_tenants').insert({
        rental_id: rental.id,
        tenant_name: rentalForm.tenantName.trim(),
        nik: rentalForm.nik || null,
        phone: rentalForm.phone || null
      })
      if (tenantError) throw tenantError

      if (rentalForm.contractFile) {
        const file = rentalForm.contractFile
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
        const path = `${selected.id}/${rental.id}/${Date.now()}-${safeName}`
        const { error: uploadError } = await supabase.storage.from(CONTRACT_BUCKET).upload(path, file, {
          upsert: false,
          contentType: file.type || undefined
        })
        if (uploadError) throw uploadError

        const { error: updateError } = await supabase.from('property_rentals').update({
          contract_file_path: path,
          contract_file_name: file.name
        }).eq('id', rental.id)
        if (updateError) throw updateError
      }

      setShowRentalForm(false)
      await loadPortfolio()
    } catch (error) {
      setPageError(getErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  async function openContract(rental) {
    if (!rental?.contract_file_path) return
    const { data, error } = await supabase.storage
      .from(CONTRACT_BUCKET)
      .createSignedUrl(rental.contract_file_path, 60)
    if (error) {
      setPageError(getErrorMessage(error))
      return
    }
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
  }

  async function deleteProperty(id) {
    if (!window.confirm('Hapus aset properti ini beserta data kontrak dan fotonya?')) return
    setSaving(true)
    setPageError('')
    try {
      const { error } = await supabase.from('assets').delete().eq('id', id)
      if (error) throw error
      setSelectedId(null)
      await loadPortfolio()
    } catch (error) {
      setPageError(getErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  async function deletePhoto(photo) {
    if (!window.confirm('Hapus foto ini?')) return
    setSaving(true)
    try {
      const { error: storageError } = await supabase.storage.from(PHOTO_BUCKET).remove([photo.storage_path])
      if (storageError) throw storageError
      const { error } = await supabase.from('property_photos').delete().eq('id', photo.id)
      if (error) throw error
      await loadPortfolio()
    } catch (error) {
      setPageError(getErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const fieldClass = 'mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100'
  const labelClass = 'block text-xs font-semibold text-slate-600'

  if (loading) return <main className="mx-auto max-w-6xl p-7 text-sm text-slate-500">Loading property portfolio...</main>

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 pb-10 md:p-7">
      {pageError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {pageError}
        </div>
      )}

      {selected ? (
        <>
          <button onClick={() => setSelectedId(null)} className="flex items-center gap-2 text-sm font-semibold text-blue-700">
            <ArrowLeft size={17} /> Back to Property Portfolio
          </button>
          <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            {selectedPhotos.length ? (
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {selectedPhotos.slice(0, 4).map(photo => (
                  <div key={photo.id} className="group relative">
                    {photo.url ? <img src={photo.url} alt={photo.caption || selected.name} className="h-56 w-full object-cover" /> : <div className="h-56 bg-slate-100" />}
                    <button onClick={() => deletePhoto(photo)} className="absolute right-2 top-2 rounded-lg bg-white/90 p-2 text-red-600"><Trash2 size={15} /></button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex h-56 flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 to-blue-50 text-slate-400">
                <Building2 size={42} /><span className="text-sm">Property photos not uploaded</span>
              </div>
            )}
            <div className="space-y-5 p-5 md:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${selectedRental ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{selectedRental ? 'Rented' : 'Available'}</span>
                  <h1 className="mt-3 text-2xl font-bold text-slate-900">{selected.name}</h1>
                  <p className="mt-1 flex items-center gap-1 text-sm text-slate-500"><MapPin size={14} />{selected.address || 'Address not provided'}</p>
                </div>
                <button onClick={() => openEditProperty(selected)} className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"><Edit3 size={16} /> Edit Property</button>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <Info label="Current Property Value" value={money(selected.current_value)} />
                <Info label="Land / Building" value={`${Number(selected.land_area || 0)} / ${Number(selected.building_area || 0)} m²`} />
                <Info label="Rental Price" value={selectedRental ? `${money(selectedRental.rental_amount)} / ${selectedRental.rental_period === 'yearly' ? 'year' : 'month'}` : 'Not rented'} />
              </div>

              <section className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold text-slate-900">Rental History</h2>
                  <button onClick={openRentalForm} className="flex items-center gap-2 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white"><Plus size={15} /> Add Rental Contract</button>
                </div>
                <div className="mt-3 space-y-3">
                  {getRentals(selected.id).length ? getRentals(selected.id).map(r => (
                    <div key={r.id} className="rounded-xl border border-emerald-100 bg-white p-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-slate-900">{r.tenant?.tenant_name || 'Tenant not entered'}</p>
                          <p className="mt-1 text-xs text-slate-500">{r.start_date} — {r.end_date}</p>
                        </div>
                        <span className={`rounded-full px-2 py-1 text-xs font-bold ${r.status === 'active' && r.end_date >= today() ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{r.status === 'active' && r.end_date >= today() ? 'Active' : r.status}</span>
                      </div>
                      <p className="mt-2 text-sm font-bold text-emerald-700">{money(r.rental_amount)} / {r.rental_period === 'yearly' ? 'year' : 'month'}</p>
                      {r.tenant && <div className="mt-2 grid gap-2 text-xs text-slate-600 sm:grid-cols-2">
                        <p>NIK: {r.tenant.nik ? (showNik ? r.tenant.nik : `${r.tenant.nik.slice(0, 4)}••••••••••••`) : '-'}</p>
                        <p>Phone: {r.tenant.phone || '-'}</p>
                      </div>}
                      {r.contract_file_path && (
                        <button onClick={() => openContract(r)} className="mt-3 flex items-center gap-2 text-xs font-bold text-blue-700">
                          <FileText size={15} /> {r.contract_file_name || 'View rental agreement'} <Download size={14} />
                        </button>
                      )}
                    </div>
                  )) : <p className="text-sm text-slate-500">No rental history yet.</p>}
                </div>
                {getRentals(selected.id).some(r => r.tenant?.nik) && (
                  <button onClick={() => setShowNik(v => !v)} className="mt-3 text-xs font-semibold text-blue-700">{showNik ? 'Hide NIK' : 'Show full NIK'}</button>
                )}
              </section>

              <section className="rounded-2xl border border-slate-200 p-4">
                <h2 className="font-bold text-slate-900">Property Information</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Info label="Ownership" value={selected.ownership || '-'} />
                  <Info label="Description" value={selected.description || '-'} />
                </div>
              </section>
              <div className="flex justify-end">
                <button disabled={saving} onClick={() => deleteProperty(selected.id)} className="flex items-center gap-2 text-sm font-semibold text-red-600 disabled:opacity-50"><Trash2 size={15} /> Delete property</button>
              </div>
            </div>
          </section>
        </>
      ) : (
        <>
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-blue-600">Family Financial Management</p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900 md:text-3xl">Property Portfolio</h1>
              <p className="mt-1 text-sm text-slate-500">Manage properties, rental contracts and tenant information.</p>
            </div>
            <button onClick={openAddProperty} className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"><Plus size={17} /> Add Property</button>
          </header>

          <section className="rounded-3xl bg-gradient-to-br from-blue-800 to-blue-500 p-5 text-white shadow-lg md:p-7">
            <p className="text-sm text-blue-100">Total Property Value</p>
            <p className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">{money(totals.value)}</p>
            <div className="mt-6 grid grid-cols-2 gap-4 border-t border-white/20 pt-4 md:grid-cols-4">
              <Metric label="Total Properties" value={properties.length} />
              <Metric label="Rented" value={totals.rented} />
              <Metric label="Available" value={totals.available} />
              <Metric label="Occupancy Rate" value={`${totals.occupancy}%`} />
            </div>
          </section>

          <section className="grid gap-3 md:grid-cols-2">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5"><p className="text-sm font-medium text-emerald-800">Monthly Passive Income</p><p className="mt-2 text-2xl font-bold text-emerald-700">{money(totals.monthly)}</p><p className="mt-1 text-xs text-emerald-700/75">Based on active rental contracts</p></div>
            <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5"><p className="text-sm font-medium text-blue-800">Annual Passive Income</p><p className="mt-2 text-2xl font-bold text-blue-700">{money(totals.annual)}</p><p className="mt-1 text-xs text-blue-700/75">Annualized rental income</p></div>
          </section>

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold text-slate-900">Property Details</h2><span className="text-xs text-slate-500">{visible.length} properties shown</span></div>
            <div className="flex flex-wrap gap-2">
              <div className="relative min-w-48 flex-1"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search property..." className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500" /></div>
              {['All', 'Rented', 'Available'].map(f => <button key={f} onClick={() => setFilter(f)} className={`rounded-xl px-3 py-2 text-sm font-semibold ${filter === f ? 'bg-blue-600 text-white' : 'border border-slate-200 text-slate-600'}`}>{f}</button>)}
            </div>
            {visible.length ? <div className="grid gap-4 md:grid-cols-2">
              {visible.map(p => {
                const rental = getActiveRental(p.id)
                const photo = (photosByAsset[p.id] || [])[0]
                return (
                  <article key={p.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="relative flex h-44 items-center justify-center bg-gradient-to-br from-slate-100 to-blue-50 text-slate-300">
                      {photo?.url ? <img src={photo.url} alt={p.name} className="h-full w-full object-cover" /> : <div className="flex flex-col items-center gap-2"><Home size={40} /><span className="text-xs">Upload property photo</span></div>}
                      <span className={`absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-bold ${rental ? 'bg-emerald-100 text-emerald-800' : 'bg-white text-slate-600'}`}>{rental ? 'Rented' : 'Available'}</span>
                    </div>
                    <div className="space-y-3 p-4">
                      <div><h3 className="font-bold text-slate-900">{p.name}</h3><p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><MapPin size={13} />{p.address || 'Address not provided'}</p></div>
                      <div className="flex justify-between gap-2 text-xs text-slate-500"><span>LT {Number(p.land_area || 0)} m²</span><span>LB {Number(p.building_area || 0)} m²</span></div>
                      <div className="border-t border-slate-100 pt-3"><p className="text-xs text-slate-500">Current Value</p><p className="font-bold text-slate-900">{money(p.current_value)}</p></div>
                      <div className="flex items-end justify-between gap-2"><div><p className="text-xs text-slate-500">Rental Price</p><p className="font-bold text-emerald-700">{rental ? `${money(rental.rental_amount)} / ${rental.rental_period === 'yearly' ? 'year' : 'month'}` : 'Not rented'}</p></div><button onClick={() => setSelectedId(p.id)} className="flex items-center gap-1 text-sm font-bold text-blue-700">View Details <ChevronRight size={16} /></button></div>
                      {rental && <p className="flex items-center gap-1 text-xs text-slate-500"><CalendarDays size={13} /> {rental.start_date} to {rental.end_date}</p>}
                    </div>
                  </article>
                )
              })}
            </div> : <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">No property assets found. Add a property to the assets table or use Add Property.</div>}
          </section>
        </>
      )}

      {showPropertyForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 md:p-6">
          <form onSubmit={saveProperty} className="my-auto max-h-[95vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl md:p-7">
            <div className="flex items-center justify-between"><div><h2 className="text-xl font-bold text-slate-900">{editingId ? 'Edit Property' : 'Add Property'}</h2><p className="text-xs text-slate-500">Saved directly to your existing assets table.</p></div><button type="button" onClick={() => setShowPropertyForm(false)} className="rounded-full p-2 text-slate-500 hover:bg-slate-100"><X /></button></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={`${labelClass} sm:col-span-2`}>Property name<input required className={fieldClass} value={propertyForm.name} onChange={e => setPropertyForm(v => ({ ...v, name: e.target.value }))} /></label>
              <label className={`${labelClass} sm:col-span-2`}>Address<input className={fieldClass} value={propertyForm.address} onChange={e => setPropertyForm(v => ({ ...v, address: e.target.value }))} /></label>
              <label className={labelClass}>Land area (m²)<input type="number" min="0" className={fieldClass} value={propertyForm.landArea} onChange={e => setPropertyForm(v => ({ ...v, landArea: e.target.value }))} /></label>
              <label className={labelClass}>Building area (m²)<input type="number" min="0" className={fieldClass} value={propertyForm.buildingArea} onChange={e => setPropertyForm(v => ({ ...v, buildingArea: e.target.value }))} /></label>
              <label className={`${labelClass} sm:col-span-2`}>Current property value (Rp)<input required type="number" min="0" className={fieldClass} value={propertyForm.value} onChange={e => setPropertyForm(v => ({ ...v, value: e.target.value }))} /></label>
              <label className={`${labelClass} sm:col-span-2`}>Description / notes<textarea rows="2" className={fieldClass} value={propertyForm.description} onChange={e => setPropertyForm(v => ({ ...v, description: e.target.value }))} /></label>
            </div>
            <div className="rounded-2xl border border-slate-200 p-4"><h3 className="mb-2 flex items-center gap-2 font-bold text-slate-800"><Camera size={17} /> Property Photos</h3><label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-blue-300 bg-blue-50 p-4 text-sm font-semibold text-blue-700"><Upload size={17} /> Upload photos<input type="file" accept="image/*" multiple className="hidden" onChange={e => setPropertyForm(v => ({ ...v, photos: [...v.photos, ...Array.from(e.target.files || [])] }))} /></label>{propertyForm.photos.length > 0 && <p className="mt-2 text-xs text-slate-500">{propertyForm.photos.length} photo(s) selected</p>}</div>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={() => setShowPropertyForm(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</button><button disabled={saving} type="submit" className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">{saving ? 'Saving...' : 'Save Property'}</button></div>
          </form>
        </div>
      )}

      {showRentalForm && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 md:p-6">
          <form onSubmit={saveRental} className="my-auto max-h-[95vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl md:p-7">
            <div className="flex items-center justify-between"><div><h2 className="text-xl font-bold text-slate-900">Add Rental Contract</h2><p className="text-xs text-slate-500">{selected.name}</p></div><button type="button" onClick={() => setShowRentalForm(false)} className="rounded-full p-2 text-slate-500 hover:bg-slate-100"><X /></button></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={labelClass}>Rental amount (Rp)<input required type="number" min="0" className={fieldClass} value={rentalForm.rent} onChange={e => setRentalForm(v => ({ ...v, rent: e.target.value }))} /></label>
              <label className={labelClass}>Rental period<select className={fieldClass} value={rentalForm.period} onChange={e => setRentalForm(v => ({ ...v, period: e.target.value }))}><option value="monthly">Per month</option><option value="yearly">Per year</option></select></label>
              <label className={labelClass}>Contract start<input required type="date" className={fieldClass} value={rentalForm.startDate} onChange={e => setRentalForm(v => ({ ...v, startDate: e.target.value }))} /></label>
              <label className={labelClass}>Contract end<input required type="date" className={fieldClass} value={rentalForm.endDate} onChange={e => setRentalForm(v => ({ ...v, endDate: e.target.value }))} /></label>
            </div>
            <div className="rounded-2xl border border-slate-200 p-4"><h3 className="mb-3 flex items-center gap-2 font-bold text-slate-800"><UserRound size={17} /> Tenant Information</h3><div className="grid gap-3 sm:grid-cols-2">
              <label className={`${labelClass} sm:col-span-2`}>Full name<input required className={fieldClass} value={rentalForm.tenantName} onChange={e => setRentalForm(v => ({ ...v, tenantName: e.target.value }))} /></label>
              <label className={labelClass}>NIK<input inputMode="numeric" maxLength={16} className={fieldClass} value={rentalForm.nik} onChange={e => setRentalForm(v => ({ ...v, nik: e.target.value.replace(/\D/g, '').slice(0, 16) }))} placeholder="16 digit NIK" /></label>
              <label className={labelClass}>Phone<input className={fieldClass} value={rentalForm.phone} onChange={e => setRentalForm(v => ({ ...v, phone: e.target.value }))} /></label>
            </div></div>
            <div className="rounded-2xl border border-slate-200 p-4"><h3 className="mb-2 flex items-center gap-2 font-bold text-slate-800"><FileText size={17} /> Rental Agreement</h3><label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-blue-300 bg-blue-50 p-4 text-sm font-semibold text-blue-700"><Upload size={17} /> {rentalForm.contractFile ? rentalForm.contractFile.name : 'Upload contract file'}<input type="file" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" className="hidden" onChange={e => setRentalForm(v => ({ ...v, contractFile: e.target.files?.[0] || null }))} /></label><p className="mt-2 text-xs text-slate-500">PDF, Word, JPG, atau PNG. File disimpan di private Supabase Storage.</p></div>
            <label className={labelClass}>Notes<textarea rows="2" className={fieldClass} value={rentalForm.notes} onChange={e => setRentalForm(v => ({ ...v, notes: e.target.value }))} /></label>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={() => setShowRentalForm(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</button><button disabled={saving} type="submit" className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">{saving ? 'Saving...' : 'Save Contract'}</button></div>
          </form>
        </div>
      )}
    </main>
  )
}

function Metric({ label, value }) {
  return <div><p className="text-xs text-blue-100">{label}</p><p className="mt-1 text-xl font-bold">{value}</p></div>
}

function Info({ label, value }) {
  return <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 break-words text-sm font-bold text-slate-900">{value || '-'}</p></div>
}
