import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import {
  Wallet,
  House,
  Coins,
  CreditCard,
  TrendingUp,
  Plus,
  Pencil,
  Trash2,
  X,
  RefreshCw
} from 'lucide-react'

const formatRupiah = (value) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(Number(value) || 0)

const categories = [
  {
    name: 'Cash & Savings',
    description: 'Cash, bank accounts and deposits',
    icon: Wallet,
    color: 'blue'
  },
  {
    name: 'Property',
    description: 'House, land and real estate',
    icon: House,
    color: 'blue'
  },
  {
    name: 'Gold & Investments',
    description: 'Gold and other investments',
    icon: Coins,
    color: 'blue'
  },
  {
    name: 'Liabilities',
    description: 'Loans and outstanding debts',
    icon: CreditCard,
    color: 'red'
  }
]

const emptyForm = {
  name: '',
  category: 'Property',
  description: '',
  purchase_value: '',
  current_value: '',
  ownership: ''
}

const emptyDebtForm = {
  name: '',
  category: 'Loan',
  initial_amount: '',
  outstanding_amount: ''
}

export default function NetWorth() {
  const [assets, setAssets] = useState([])
  const [liabilities, setLiabilities] = useState([])
  const [cashSavings, setCashSavings] = useState(0)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [showAssetForm, setShowAssetForm] = useState(false)
  const [showDebtForm, setShowDebtForm] = useState(false)

  const [editingAsset, setEditingAsset] = useState(null)
  const [editingDebt, setEditingDebt] = useState(null)

  const [assetForm, setAssetForm] = useState(emptyForm)
  const [debtForm, setDebtForm] = useState(emptyDebtForm)

  const [activeCategory, setActiveCategory] = useState('')

  // FETCH ALL DATA
  async function fetchData() {
    setLoading(true)
    setError('')

    try {
      const [
        assetResult,
        debtResult,
        transactionResult
      ] = await Promise.all([
        supabase.from('assets').select('*').order('created_at', {
          ascending: false
        }),

        supabase.from('liabilities').select('*').order('created_at', {
          ascending: false
        }),

        supabase.from('transactions').select('type, amount')
      ])

      if (assetResult.error) throw assetResult.error
      if (debtResult.error) throw debtResult.error
      if (transactionResult.error) throw transactionResult.error

      setAssets(assetResult.data || [])
      setLiabilities(debtResult.data || [])

      const transactions = transactionResult.data || []

      const income = transactions
        .filter(item => String(item.type).toLowerCase() === 'income')
        .reduce((sum, item) => sum + Number(item.amount || 0), 0)

      const expense = transactions
        .filter(item => String(item.type).toLowerCase() === 'expense')
        .reduce((sum, item) => sum + Number(item.amount || 0), 0)

      setCashSavings(income - expense)

    } catch (err) {
      console.error('Net Worth Error:', err)
      setError(err.message || 'Failed to load financial data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // CALCULATIONS
  const propertyTotal = assets
    .filter(item => String(item.category).toLowerCase() === 'property')
    .reduce((sum, item) => sum + Number(item.current_value || 0), 0)

  const investmentTotal = assets
    .filter(item =>
      ['gold & investments', 'gold', 'investment', 'investments']
        .includes(String(item.category).toLowerCase())
    )
    .reduce((sum, item) => sum + Number(item.current_value || 0), 0)

  const otherAssetTotal = assets.reduce(
    (sum, item) => sum + Number(item.current_value || 0), 0
  )

  const totalAssets = cashSavings + otherAssetTotal

  const totalLiabilities = liabilities.reduce(
    (sum, item) => sum + Number(item.outstanding_amount || 0), 0
  )

  const netWorth = totalAssets - totalLiabilities

  // ASSET FORM
  function openAddAsset() {
    setEditingAsset(null)
    setAssetForm(emptyForm)
    setShowAssetForm(true)
    setShowDebtForm(false)
  }

  function openEditAsset(item) {
    setEditingAsset(item)
    setAssetForm({
      name: item.name || '',
      category: item.category || 'Property',
      description: item.description || '',
      purchase_value: item.purchase_value ?? '',
      current_value: item.current_value ?? '',
      ownership: item.ownership || ''
    })
    setShowAssetForm(true)
    setShowDebtForm(false)
  }

  async function saveAsset(e) {
    e.preventDefault()
    setSaving(true)
    setError('')

    const payload = {
      name: assetForm.name.trim(),
      category: assetForm.category,
      description: assetForm.description,
      purchase_value: Number(assetForm.purchase_value || 0),
      current_value: Number(assetForm.current_value || 0),
      ownership: assetForm.ownership
    }

    try {
      const result = editingAsset
        ? await supabase
            .from('assets')
            .update(payload)
            .eq('id', editingAsset.id)
        : await supabase
            .from('assets')
            .insert([payload])

      if (result.error) throw result.error

      setShowAssetForm(false)
      setEditingAsset(null)
      setAssetForm(emptyForm)
      await fetchData()

    } catch (err) {
      setError(err.message || 'Failed to save asset.')
    } finally {
      setSaving(false)
    }
  }

  async function deleteAsset(id) {
    if (!window.confirm('Delete this asset?')) return

    setError('')

    const { error } = await supabase
      .from('assets')
      .delete()
      .eq('id', id)

    if (error) {
      setError(error.message)
      return
    }

    await fetchData()
  }

  // LIABILITY FORM
  function openAddDebt() {
    setEditingDebt(null)
    setDebtForm(emptyDebtForm)
    setShowDebtForm(true)
    setShowAssetForm(false)
  }

  function openEditDebt(item) {
    setEditingDebt(item)
    setDebtForm({
      name: item.name || '',
      category: item.category || 'Loan',
      initial_amount: item.initial_amount ?? '',
      outstanding_amount: item.outstanding_amount ?? ''
    })
    setShowDebtForm(true)
    setShowAssetForm(false)
  }

  async function saveDebt(e) {
    e.preventDefault()
    setSaving(true)
    setError('')

    const payload = {
      name: debtForm.name.trim(),
      category: debtForm.category,
      initial_amount: Number(debtForm.initial_amount || 0),
      outstanding_amount: Number(debtForm.outstanding_amount || 0)
    }

    try {
      const result = editingDebt
        ? await supabase
            .from('liabilities')
            .update(payload)
            .eq('id', editingDebt.id)
        : await supabase
            .from('liabilities')
            .insert([payload])

      if (result.error) throw result.error

      setShowDebtForm(false)
      setEditingDebt(null)
      setDebtForm(emptyDebtForm)
      await fetchData()

    } catch (err) {
      setError(err.message || 'Failed to save liability.')
    } finally {
      setSaving(false)
    }
  }

  async function deleteDebt(id) {
    if (!window.confirm('Delete this liability?')) return

    setError('')

    const { error } = await supabase
      .from('liabilities')
      .delete()
      .eq('id', id)

    if (error) {
      setError(error.message)
      return
    }

    await fetchData()
  }

  // CATEGORY VALUES
  function getCategoryValue(name) {
    if (name === 'Cash & Savings') return cashSavings
    if (name === 'Property') return propertyTotal
    if (name === 'Gold & Investments') return investmentTotal
    if (name === 'Liabilities') return totalLiabilities
    return 0
  }

  return (
    <div className="space-y-6 pb-8">

      {/* HEADER */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Asset & Net Worth
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Monitor your family wealth and financial position.
          </p>
        </div>

        <button
          onClick={fetchData}
          disabled={loading}
          className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
          title="Refresh data"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      {/* ERROR */}
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* NET WORTH CARD */}
      <div className="rounded-2xl bg-gradient-to-br from-blue-700 to-blue-500 p-6 text-white shadow-lg">
        <div className="flex items-center gap-2 text-blue-100 text-sm">
          <TrendingUp size={18} />
          Total Net Worth
        </div>

        <h2 className="text-3xl font-bold mt-4">
          {loading ? 'Loading...' : formatRupiah(netWorth)}
        </h2>

        <p className="text-blue-100 text-sm mt-2">
          Total Assets - Total Liabilities
        </p>

        <div className="border-t border-white/20 mt-6 pt-4 grid grid-cols-2 gap-4">
          <div>
            <p className="text-blue-100 text-xs">Total Assets</p>
            <p className="font-semibold mt-1">
              {formatRupiah(totalAssets)}
            </p>
          </div>

          <div>
            <p className="text-blue-100 text-xs">Total Liabilities</p>
            <p className="font-semibold mt-1">
              {formatRupiah(totalLiabilities)}
            </p>
          </div>
        </div>
      </div>

      {/* ASSET OVERVIEW */}
      <div>
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-bold text-lg text-slate-800">
            Asset Overview
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {categories.map((item) => {
            const Icon = item.icon
            const value = getCategoryValue(item.name)
            const isDebt = item.name === 'Liabilities'

            return (
              <button
                key={item.name}
                onClick={() => setActiveCategory(
                  activeCategory === item.name ? '' : item.name
                )}
                className="text-left bg-white border border-slate-100 rounded-xl p-5 shadow-sm hover:shadow-md transition"
              >
                <div className="flex justify-between items-start">
                  <div className={`p-3 rounded-xl ${
                    isDebt ? 'bg-red-50' : 'bg-blue-50'
                  }`}>
                    <Icon
                      size={22}
                      className={isDebt ? 'text-red-500' : 'text-blue-600'}
                    />
                  </div>
                  <span className="text-slate-400 text-sm">
                    {activeCategory === item.name ? '−' : '+'}
                  </span>
                </div>

                <h3 className="font-semibold text-slate-800 mt-4">
                  {item.name}
                </h3>

                <p className="text-xs text-slate-500 mt-1">
                  {item.description}
                </p>

                <p className={`text-lg font-bold mt-3 ${
                  isDebt ? 'text-red-500' : 'text-slate-800'
                }`}>
                  {formatRupiah(value)}
                </p>
              </button>
            )
          })}
        </div>
      </div>

      {/* CASH INFORMATION */}
      {activeCategory === 'Cash & Savings' && (
        <div className="bg-white border rounded-xl p-5 space-y-2">
          <h3 className="font-bold text-slate-800">
            Cash & Savings Breakdown
          </h3>
          <p className="text-sm text-green-600">
            Income and expenses are automatically calculated from transactions.
          </p>
          <p className="text-xs text-slate-500">
            Cash & Savings = Total Income - Total Expense
          </p>
        </div>
      )}

      {/* ASSET LIST */}
      {(activeCategory === 'Property' ||
        activeCategory === 'Gold & Investments') && (
        <div className="bg-white border border-slate-100 rounded-xl p-5">
          <div className="flex justify-between items-center gap-2 mb-4">
            <h3 className="font-bold text-slate-800">
              {activeCategory} Details
            </h3>

            <button
              onClick={openAddAsset}
              className="flex items-center gap-1 bg-blue-600 text-white text-sm px-3 py-2 rounded-lg"
            >
              <Plus size={16} />
              Add
            </button>
          </div>

          {assets.filter(item =>
            activeCategory === 'Property'
              ? String(item.category).toLowerCase() === 'property'
              : ['gold & investments', 'gold', 'investment', 'investments']
                  .includes(String(item.category).toLowerCase())
          ).length === 0 ? (
            <p className="text-sm text-slate-400 py-4 text-center">
              No assets recorded yet.
            </p>
          ) : (
            assets.filter(item =>
              activeCategory === 'Property'
                ? String(item.category).toLowerCase() === 'property'
                : ['gold & investments', 'gold', 'investment', 'investments']
                    .includes(String(item.category).toLowerCase())
            ).map(item => (
              <div
                key={item.id}
                className="border-b last:border-0 py-4 flex justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-800">
                    {item.name}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {item.description}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Ownership: {item.ownership || '-'}
                  </p>
                  <p className="font-semibold text-blue-600 mt-2">
                    {formatRupiah(item.current_value)}
                  </p>
                </div>

                <div className="flex gap-1 shrink-0">
                  <button
                    onClick={() => openEditAsset(item)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    onClick={() => deleteAsset(item.id)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* LIABILITY LIST */}
      {activeCategory === 'Liabilities' && (
        <div className="bg-white border border-slate-100 rounded-xl p-5">
          <div className="flex justify-between items-center gap-2 mb-4">
            <h3 className="font-bold text-slate-800">
              Liabilities Details
            </h3>

            <button
              onClick={openAddDebt}
              className="flex items-center gap-1 bg-blue-600 text-white text-sm px-3 py-2 rounded-lg"
            >
              <Plus size={16} />
              Add
            </button>
          </div>

          {liabilities.length === 0 ? (
            <p className="text-sm text-slate-400 py-4 text-center">
              No liabilities recorded yet.
            </p>
          ) : (
            liabilities.map(item => (
              <div
                key={item.id}
                className="border-b last:border-0 py-4 flex justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-800">
                    {item.name}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {item.category}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Initial: {formatRupiah(item.initial_amount)}
                  </p>
                  <p className="font-semibold text-red-500 mt-2">
                    Outstanding: {formatRupiah(item.outstanding_amount)}
                  </p>
                </div>

                <div className="flex gap-1 shrink-0">
                  <button
                    onClick={() => openEditDebt(item)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    onClick={() => deleteDebt(item.id)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ADD / EDIT ASSET MODAL */}
      {showAssetForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-lg font-bold text-slate-800">
                {editingAsset ? 'Edit Asset' : 'Add New Asset'}
              </h3>
              <button onClick={() => setShowAssetForm(false)}>
                <X size={22} />
              </button>
            </div>

            <form onSubmit={saveAsset} className="space-y-4">

              <div>
                <label className="text-sm font-medium text-slate-700">
                  Asset Name
                </label>
                <input
                  required
                  value={assetForm.name}
                  onChange={e => setAssetForm({
                    ...assetForm,
                    name: e.target.value
                  })}
                  placeholder="e.g. Jalan Bondol"
                  className="w-full border rounded-lg px-3 py-2 mt-1"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700">
                  Category
                </label>
                <select
                  value={assetForm.category}
                  onChange={e => setAssetForm({
                    ...assetForm,
                    category: e.target.value
                  })}
                  className="w-full border rounded-lg px-3 py-2 mt-1"
                >
                  <option value="Property">Property</option>
                  <option value="Gold & Investments">Gold & Investments</option>
                </select>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700">
                  Description
                </label>
                <textarea
                  value={assetForm.description}
                  onChange={e => setAssetForm({
                    ...assetForm,
                    description: e.target.value
                  })}
                  placeholder="Asset details..."
                  className="w-full border rounded-lg px-3 py-2 mt-1"
                  rows={2}
                />
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700">
                  Purchase Value (Rp)
                </label>
                <input
                  type="number"
                  min="0"
                  value={assetForm.purchase_value}
                  onChange={e => setAssetForm({
                    ...assetForm,
                    purchase_value: e.target.value
                  })}
                  className="w-full border rounded-lg px-3 py-2 mt-1"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700">
                  Current Value (Rp)
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  value={assetForm.current_value}
                  onChange={e => setAssetForm({
                    ...assetForm,
                    current_value: e.target.value
                  })}
                  placeholder="Enter estimated current value"
                  className="w-full border rounded-lg px-3 py-2 mt-1"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700">
                  Ownership
                </label>
                <input
                  value={assetForm.ownership}
                  onChange={e => setAssetForm({
                    ...assetForm,
                    ownership: e.target.value
                  })}
                  placeholder="e.g. Family / Mama / Fenny"
                  className="w-full border rounded-lg px-3 py-2 mt-1"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full bg-blue-600 text-white rounded-lg py-3 font-semibold disabled:opacity-50"
              >
                {saving ? 'Saving...' : editingAsset ? 'Update Asset' : 'Save Asset'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT LIABILITY MODAL */}
      {showDebtForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-lg font-bold text-slate-800">
                {editingDebt ? 'Edit Liability' : 'Add Liability'}
              </h3>
              <button onClick={() => setShowDebtForm(false)}>
                <X size={22} />
              </button>
            </div>

            <form onSubmit={saveDebt} className="space-y-4">

              <div>
                <label className="text-sm font-medium text-slate-700">
                  Liability Name
                </label>
                <input
                  required
                  value={debtForm.name}
                  onChange={e => setDebtForm({
                    ...debtForm,
                    name: e.target.value
                  })}
                  placeholder="e.g. Car Loan"
                  className="w-full border rounded-lg px-3 py-2 mt-1"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700">
                  Category
                </label>
                <input
                  value={debtForm.category}
                  onChange={e => setDebtForm({
                    ...debtForm,
                    category: e.target.value
                  })}
                  placeholder="e.g. Vehicle Loan"
                  className="w-full border rounded-lg px-3 py-2 mt-1"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700">
                  Initial Amount (Rp)
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  value={debtForm.initial_amount}
                  onChange={e => setDebtForm({
                    ...debtForm,
                    initial_amount: e.target.value
                  })}
                  className="w-full border rounded-lg px-3 py-2 mt-1"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700">
                  Outstanding Amount (Rp)
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  value={debtForm.outstanding_amount}
                  onChange={e => setDebtForm({
                    ...debtForm,
                    outstanding_amount: e.target.value
                  })}
                  className="w-full border rounded-lg px-3 py-2 mt-1"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full bg-blue-600 text-white rounded-lg py-3 font-semibold disabled:opacity-50"
              >
                {saving ? 'Saving...' : editingDebt ? 'Update Liability' : 'Save Liability'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* NET WORTH FORMULA */}
      <div className="bg-white border border-slate-100 rounded-xl p-5">
        <h2 className="font-bold text-slate-800 mb-4">
          Net Worth Calculation
        </h2>

        <div className="flex justify-between text-sm mb-3">
          <span className="text-slate-500">Total Assets</span>
          <span className="font-semibold">
            {formatRupiah(totalAssets)}
          </span>
        </div>

        <div className="flex justify-between text-sm mb-3">
          <span className="text-slate-500">Total Liabilities</span>
          <span className="font-semibold text-red-500">
            - {formatRupiah(totalLiabilities)}
          </span>
        </div>

        <div className="border-t pt-3 flex justify-between gap-2">
          <span className="font-bold text-slate-800">
            Net Worth
          </span>
          <span className="font-bold text-blue-600">
            {formatRupiah(netWorth)}
          </span>
        </div>
      </div>

    </div>
  )
}
