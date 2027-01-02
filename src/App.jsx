import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import LoginPage from './LoginPage'
import NetWorth from './NetWorth'
import PropertyPortfolio from './PropertyPortfolio'

import {
  LayoutDashboard,
  TrendingUp,
  TrendingDown,
  ArrowLeftRight,
  Users,
  BarChart3,
  Settings,
  Menu,
  Plus,
  Wallet,
  Landmark,
  Building2
} from 'lucide-react'

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  Legend
} from 'recharts'

import { useStore } from './store'
import { MEMBERS, rp, sum, today, lastMonths } from './lib'
import List, { Rows } from './List'
import { Form, Detail, Modal } from './Modals'

// NAVIGATION
const NAV = [
  ['Dashboard', LayoutDashboard],
  ['Income', TrendingUp],
  ['Expenses', TrendingDown],
  ['Transactions', ArrowLeftRight],
  ['Asset & Net Worth', Landmark],
  ['Property Portfolio', Building2],
  ['Family Members', Users],
  ['Reports', BarChart3],
  ['Settings', Settings]
]

// CHART COLORS
const COLORS = [
  '#DC4C55',
  '#0866B2',
  '#16865B',
  '#70A9D8',
  '#A8C9E8',
  '#B8C8D9'
]

const short = v =>
  new Intl.NumberFormat('id-ID', {
    notation: 'compact'
  }).format(v)

// STATISTICS
const Stats = ({ items }) => (
  <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
    {items.map(([label, value]) => (
      <div key={label} className="card">
        <p className="text-sm opacity-70">{label}</p>
        <p className="text-xl font-bold">{rp(value)}</p>
      </div>
    ))}
  </div>
)

// CHART COMPONENT
const Chart = ({ title, children }) => (
  <div className="card">
    <h2 className="font-bold mb-2">{title}</h2>
    <ResponsiveContainer width="100%" height={240}>
      {children}
    </ResponsiveContainer>
  </div>
)

const axes = [
  <XAxis key="x" dataKey="month" fontSize={12} />,
  <YAxis key="y" tickFormatter={short} fontSize={12} />,
  <Tooltip key="t" formatter={rp} />,
  <Legend key="l" />
]

// CHARTS
function Charts({ tx }) {
  const data = lastMonths(tx)

  const cats = Object.entries(
    tx
      .filter(t => t.type === 'expense')
      .reduce(
        (o, t) => ({
          ...o,
          [t.category]: (o[t.category] || 0) + t.amount
        }),
        {}
      )
  ).map(([name, value]) => ({ name, value }))

  return (
    <div className="grid lg:grid-cols-2 gap-3">

      <Chart title="Monthly income vs expenses">
        <BarChart data={data}>
          {axes}
          <Bar dataKey="Income" fill="#16865B" />
          <Bar dataKey="Expenses" fill="#DC4C55" />
        </BarChart>
      </Chart>

      <Chart title="Expenses by category, all time">
        <PieChart>
          <Pie
            data={cats}
            dataKey="value"
            nameKey="name"
            innerRadius={50}
          >
            {cats.map((c, i) => (
              <Cell
                key={c.name}
                fill={COLORS[i % COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip formatter={rp} />
          <Legend />
        </PieChart>
      </Chart>

      <Chart title="Net cash flow trend">
        <LineChart data={data}>
          {axes}
          <Line
            dataKey="Net"
            stroke="#0866B2"
            strokeWidth={3}
          />
        </LineChart>
      </Chart>

    </div>
  )
}
const WEALTH_CATEGORIES = [
  'Savings',
  'Stocks',
  'Mutual Funds',
  'Gold',
  'Deposits',
  'Property',
  'Other Assets'
]

function PersonalWealth({ memberName, onBack, notify }) {
  const [assets, setAssets] = useState([])
  const [loadingAssets, setLoadingAssets] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(null)
  const [showForm, setShowForm] = useState(false)

  const emptyForm = {
    asset_name: '',
    category: 'Savings',
    institution: '',
    account_number: '',
    balance: '',
    quantity: '',
    unit: '',
    current_price: '',
    notes: ''
  }

  const [form, setForm] = useState(emptyForm)

  const loadAssets = async () => {
    setLoadingAssets(true)

    const { data, error } = await supabase
      .from('personal_assets')
      .select('*')
      .eq('member_name', memberName)
      .order('created_at', { ascending: false })

    if (error) {
      notify('Failed to load assets: ' + error.message)
    } else {
      setAssets(data || [])
    }

    setLoadingAssets(false)
  }

  useEffect(() => {
    loadAssets()
  }, [memberName])

  const lastUpdated = assets.length
  ? assets.reduce((latest, asset) => {
      const current = new Date(asset.updated_at || asset.created_at)

      return !latest || current > latest ? current : latest
    }, null)
  : null

const formattedLastUpdated = lastUpdated
  ? new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
      timeZone: 'Asia/Jakarta'
    }).format(lastUpdated) + ' WIB'
  : 'No updates yet'
  const totalWealth = assets.reduce(
    (total, asset) => total + Number(asset.balance || 0),
    0
  )

  const categoryTotal = category =>
    assets
      .filter(asset => asset.category === category)
      .reduce((total, asset) => total + Number(asset.balance || 0), 0)

  const openAdd = () => {
    setEditing(null)
    setForm(emptyForm)
    setShowForm(true)
  }

  const openEdit = asset => {
    setEditing(asset)
    setForm({
      asset_name: asset.asset_name || '',
      category: asset.category || 'Savings',
      institution: asset.institution || '',
      account_number: asset.account_number || '',
      balance: asset.balance ?? '',
      quantity: asset.quantity ?? '',
      unit: asset.unit || '',
      current_price: asset.current_price ?? '',
      notes: asset.notes || ''
    })
    setShowForm(true)
  }

  const handleSave = async () => {
    if (!form.asset_name.trim() || form.balance === '') {
      notify('Please enter asset name and value')
      return
    }

    setSaving(true)

    try {
      const { data: { user }, error: userError } =
        await supabase.auth.getUser()

      if (userError) throw userError
      if (!user) throw new Error('Login session not found')

      const payload = {
        owner_id: user.id,
        member_name: memberName,
        asset_name: form.asset_name.trim(),
        category: form.category,
        institution: form.institution || null,
        account_number: form.account_number || null,
        balance: Number(form.balance),
        quantity: form.quantity === '' ? null : Number(form.quantity),
        unit: form.unit || null,
        current_price: form.current_price === ''
          ? null
          : Number(form.current_price),
        notes: form.notes || null,
        updated_at: new Date().toISOString()
      }

      let result

      if (editing) {
        result = await supabase
          .from('personal_assets')
          .update(payload)
          .eq('id', editing.id)
      } else {
        result = await supabase
          .from('personal_assets')
          .insert(payload)
      }

      if (result.error) throw result.error

      setShowForm(false)
      setEditing(null)
      setForm(emptyForm)

      await loadAssets()
      notify('Personal asset saved successfully')
    } catch (error) {
      notify('Save failed: ' + error.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async asset => {
    if (!window.confirm('Delete ${asset.asset_name}?')) return

    const { error } = await supabase
      .from('personal_assets')
      .delete()
      .eq('id', asset.id)

    if (error) {
      notify('Delete failed: ' + error.message)
      return
    }

    await loadAssets()
    notify('Asset deleted')
  }

  return (
    <div className="space-y-4">

      <button
        onClick={onBack}
        className="text-[#0866B2] font-semibold text-sm"
      >
        ← Back to Family Members
      </button>

      {/* TOTAL WEALTH */}
      <div className="rounded-3xl bg-gradient-to-br from-[#0866B2] to-[#174B78] p-6 text-white shadow-lg">
        <p className="text-blue-100 text-sm">
          {memberName}'s Total Personal Wealth
        </p>

        <h2 className="text-3xl font-bold mt-3">
          {rp(totalWealth)}
        </h2>

        <p className="text-xs text-blue-100 mt-2">
  {assets.length} registered assets
</p>

<div className="border-t border-white/20 mt-4 pt-3 flex items-center gap-2">
  <span className="text-blue-100 text-xs">
    Last updated:
  </span>

  <span className="text-white text-xs font-semibold">
    {formattedLastUpdated}
  </span>
</div>
      </div>

      {/* CATEGORY OVERVIEW */}
      <div className="card">
        <h3 className="font-bold mb-4">Asset Overview</h3>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {WEALTH_CATEGORIES.map(category => (
            <div
              key={category}
              className="bg-[#F3F8FE] rounded-xl p-3"
            >
              <p className="text-xs text-gray-500">
                {category}
              </p>

              <p className="font-bold text-[#0866B2] mt-2 break-words">
                {rp(categoryTotal(category))}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* ASSET LIST */}
      <div className="card">

        <div className="flex justify-between items-center gap-2 mb-4">
          <h3 className="font-bold">My Assets</h3>

          <button
            onClick={openAdd}
            className="btn flex items-center gap-1"
          >
            <Plus size={17} />
            Add Asset
          </button>
        </div>

        {loadingAssets ? (
          <p className="text-center py-6 text-gray-500">
            Loading personal wealth...
          </p>
        ) : assets.length === 0 ? (
          <div className="text-center py-8">
            <Wallet
              size={35}
              className="mx-auto text-[#70A9D8] mb-3"
            />
            <p className="font-semibold">
              No assets added yet
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Start by adding a bank account or another asset.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {assets.map(asset => (
              <div
                key={asset.id}
                className="border border-[#DCEAF7] rounded-xl p-4"
              >
                <div className="flex justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold break-words">
                      {asset.asset_name}
                    </p>

                    <p className="text-xs text-gray-500 mt-1">
                      {asset.category}
                      {asset.institution
                        ? ` · ${asset.institution}`
                        : ''}
                    </p>

                    {asset.account_number && (
                      <p className="text-xs text-gray-500 mt-1">
                        Account: {asset.account_number}
                      </p>
                    )}

                    {asset.quantity != null && (
                      <p className="text-xs text-gray-500 mt-1">
                        Quantity: {asset.quantity} {asset.unit || ''}
                      </p>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-bold text-[#0866B2]">
                      {rp(asset.balance)}
                    </p>

                    <div className="flex gap-3 justify-end mt-3">
                      <button
                        onClick={() => openEdit(asset)}
                        className="text-[#0866B2] text-xs font-semibold"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => handleDelete(asset)}
                        className="text-red-500 text-xs font-semibold"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ADD / EDIT FORM */}
      {showForm && (
        <div className="card border-2 border-[#70A9D8] space-y-3">

          <h3 className="font-bold text-lg">
            {editing ? 'Edit Asset' : 'Add New Asset'}
          </h3>

          <div>
            <label className="text-sm font-medium">
              Asset Name *
            </label>
            <input
              className="w-full border rounded-xl p-3 mt-1"
              placeholder="Example: BCA Tahapan"
              value={form.asset_name}
              onChange={e =>
                setForm({ ...form, asset_name: e.target.value })
              }
            />
          </div>

          <div>
            <label className="text-sm font-medium">
              Category *
            </label>
            <select
              className="w-full border rounded-xl p-3 mt-1 bg-white"
              value={form.category}
              onChange={e =>
                setForm({ ...form, category: e.target.value })
              }
            >
              {WEALTH_CATEGORIES.map(category => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm font-medium">
              Bank / Institution
            </label>
            <input
              className="w-full border rounded-xl p-3 mt-1"
              placeholder="Example: BCA, Mandiri, Bibit"
              value={form.institution}
              onChange={e =>
                setForm({ ...form, institution: e.target.value })
              }
            />
          </div>

          {form.category === 'Savings' && (
            <div>
              <label className="text-sm font-medium">
                Account Number (Optional)
              </label>
              <input
                className="w-full border rounded-xl p-3 mt-1"
                placeholder="Account number"
                value={form.account_number}
                onChange={e =>
                  setForm({ ...form, account_number: e.target.value })
                }
              />
            </div>
          )}

          <div>
            <label className="text-sm font-medium">
              Current Value (IDR) *
            </label>
            <input
              type="number"
              min="0"
              className="w-full border rounded-xl p-3 mt-1"
              placeholder="Enter current value"
              value={form.balance}
              onChange={e =>
                setForm({ ...form, balance: e.target.value })
              }
            />
          </div>

          {['Gold', 'Stocks', 'Mutual Funds'].includes(form.category) && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">
                  Quantity
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  className="w-full border rounded-xl p-3 mt-1"
                  value={form.quantity}
                  onChange={e =>
                    setForm({ ...form, quantity: e.target.value })
                  }
                />
              </div>

              <div>
                <label className="text-sm font-medium">
                  Unit
                </label>
                <input
                  className="w-full border rounded-xl p-3 mt-1"
                  placeholder="Gram / Lot / Unit"
                  value={form.unit}
                  onChange={e =>
                    setForm({ ...form, unit: e.target.value })
                  }
                />
              </div>
            </div>
          )}

          <div>
            <label className="text-sm font-medium">
              Notes
            </label>
            <textarea
              className="w-full border rounded-xl p-3 mt-1"
              rows="2"
              placeholder="Additional information..."
              value={form.notes}
              onChange={e =>
                setForm({ ...form, notes: e.target.value })
              }
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              onClick={() => setShowForm(false)}
              className="flex-1 border rounded-xl py-3"
              disabled={saving}
            >
              Cancel
            </button>

            <button
              onClick={handleSave}
              disabled={saving}
              className="btn flex-1"
            >
              {saving ? 'Saving...' : 'Save Asset'}
            </button>
          </div>
        </div>
      )}

    </div>
  )
}
// FAMILY DASHBOARD
function FamilyDashboard() {
  const { tx, save, remove, loading, error } = useStore()

  const [page, setPage] = useState('Dashboard')
  const [menu, setMenu] = useState(false)
  const [form, setForm] = useState(null)
  const [view, setView] = useState(null)
  const [del, setDel] = useState(null)
  const [toast, setToast] = useState('')
  const [selectedMember, setSelectedMember] = useState(null)

  const notify = message => {
    setToast(message)
    setTimeout(() => setToast(''), 2500)
  }

  const actions = {
    onView: setView,
    onEdit: setForm,
    onDelete: setDel
  }

  const month = tx.filter(
    t => t.date.startsWith(today().slice(0, 7))
  )

  const inc = sum(month, 'income')
  const exp = sum(month, 'expense')

  const monthStats = [
    ['Income this month', inc],
    ['Expenses this month', exp],
    ['Net cash flow', inc - exp]
  ]

  const recent = [...tx]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5)

  return (
    <div className="md:flex min-h-screen bg-[#F3F8FE]">

      {/* SIDEBAR */}
      <aside className="bg-white border-r border-[#DCEAF7] md:w-60 p-4 md:shrink-0">

        <div className="flex justify-between items-center">

          <div>
            <h1 className="font-bold text-[#0866B2]">
              Family Financial Management
            </h1>

            <p className="text-xs text-gray-500">
              Manage Together. Grow Together.
            </p>
          </div>

          <button
            className="md:hidden"
            aria-label="Menu"
            onClick={() => setMenu(!menu)}
          >
            <Menu />
          </button>

        </div>

        <nav
          className={
            ' ' +
            (menu ? 'block' : 'hidden') +
            ' md:block mt-4 space-y-1'
          }
        >

          {NAV.map(([name, Icon]) => (
            <button
              key={name}
              onClick={() => {
                setPage(name)
                setMenu(false)
              }}
              className={`flex items-center gap-3 w-full rounded-xl px-3 py-2 transition-colors ${
                page === name
                  ? 'bg-[#EAF4FF] text-[#0866B2] font-bold'
                  : 'hover:bg-[#F3F8FE] text-gray-600'
              }`}
            >
              <Icon size={20} />
              {name}
            </button>
          ))}

        </nav>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 min-w-0 p-4 md:p-6 space-y-4">

        {loading && (
          <div className="card text-center">
            Loading family transactions...
          </div>
        )}

        {error && (
          <div className="card text-red-600">
            Database Error: {error}
          </div>
        )}

        {/* PAGE HEADER */}
        <div className="flex justify-between items-center gap-2">

          <h2 className="text-2xl font-bold text-[#263746]">
            {page}
          </h2>

          {!['Asset & Net Worth', 'Property Portfolio', 'Family Members'].includes(page) && (
            <button
              className="btn flex gap-1 items-center"
              onClick={() =>
                setForm({
                  type: page === 'Income' ? 'income' : 'expense'
                })
              }
            >
              <Plus size={18} />
              Add transaction
            </button>
          )}

        </div>

        {/* DASHBOARD */}
        {page === 'Dashboard' && <>

          {/* FAMILY BALANCE */}
          <div className="rounded-3xl bg-gradient-to-br from-[#0866B2] to-[#174B78] p-6 text-white shadow-lg">

            <div className="flex justify-between items-center">

              <p className="text-sm font-medium text-blue-100">
                Total Family Balance
              </p>

              <Wallet size={26} />

            </div>

            <h2 className="text-3xl font-bold mt-4">
              {rp(
                sum(tx, 'income') - sum(tx, 'expense')
              )}
            </h2>

            <p className="text-xs text-blue-100 mt-2">
              Hutauruk Family · Available Balance
            </p>

          </div>

          {/* INCOME & EXPENSE */}
          <div className="grid grid-cols-2 gap-3">

            {/* INCOME */}
            <div className="card p-4">

              <div className="flex items-center gap-2 text-[#16865B]">
                <TrendingUp size={19} />
                <p className="text-sm font-semibold">
                  Income
                </p>
              </div>

              <p className="text-lg font-bold text-[#16865B] mt-3 break-words">
                {rp(sum(tx, 'income'))}
              </p>

              <p className="text-xs text-gray-500 mt-1">
                All time income
              </p>

            </div>

            {/* EXPENSE */}
            <div className="card p-4">

              <div className="flex items-center gap-2 text-[#DC4C55]">
                <TrendingDown size={19} />
                <p className="text-sm font-semibold">
                  Expense
                </p>
              </div>

              <p className="text-lg font-bold text-[#DC4C55] mt-3 break-words">
                {rp(sum(tx, 'expense'))}
              </p>

              <p className="text-xs text-gray-500 mt-1">
                All time expenses
              </p>

            </div>

          </div>

          {/* CHARTS */}
          <Charts tx={tx} />

          {/* RECENT TRANSACTIONS */}
          <div className="card">

            <div className="flex justify-between items-center gap-2">

              <h2 className="font-bold">
                Recent transactions
              </h2>

              <button
                className="text-[#0866B2] text-sm font-semibold"
                onClick={() => setPage('Transactions')}
              >
                View all transactions
              </button>

            </div>

            <Rows
              items={recent}
              onView={setView}
            />

          </div>

        </>}

        {/* INCOME PAGE */}
        {page === 'Income' && (
          <List
            key="i"
            type="income"
            tx={tx}
            {...actions}
          />
        )}

        {/* EXPENSE PAGE */}
        {page === 'Expenses' && (
          <List
            key="e"
            type="expense"
            tx={tx}
            {...actions}
          />
        )}

        {/* TRANSACTIONS PAGE */}
        {page === 'Transactions' && (
          <List
            key="a"
            tx={tx}
            {...actions}
          />
        )}

        {/* ASSET & NET WORTH */}
        {page === 'Asset & Net Worth' && (
          <NetWorth />
        )}

        {/* PROPERTY PORTFOLIO */}
        {page === 'Property Portfolio' && (
          <PropertyPortfolio />
        )}

        {/* FAMILY MEMBERS */}
{page === 'Family Members' && (
  selectedMember ? (
    <PersonalWealth
      memberName={selectedMember}
      onBack={() => setSelectedMember(null)}
      notify={notify}
    />
  ) : (
    <>
      <div className="grid md:grid-cols-3 gap-3">

        {MEMBERS.map(member => {
          const memberTx = tx.filter(
            t => t.member === member
          )

          return (
            <div
              key={member}
              className="card border-t-4 border-t-[#0866B2]"
            >
              <h3 className="font-bold text-lg">
                {member}
              </h3>

              <p className="text-[#16865B] mt-2">
                Income: {rp(sum(memberTx, 'income'))}
              </p>

              <p className="text-[#DC4C55]">
                Expenses: {rp(sum(memberTx, 'expense'))}
              </p>

              <button
                className="btn w-full mt-4"
                onClick={() => setSelectedMember(member)}
              >
                <Wallet size={17} className="inline mr-2" />
                View Personal Wealth
              </button>
            </div>
          )
        })}

      </div>

      <List
        key="f"
        tx={tx}
        {...actions}
      />
    </>
  )
)}
        {/* REPORTS */}
        {page === 'Reports' && <>

          <Stats items={monthStats} />

          <Charts tx={tx} />

          <div className="card overflow-x-auto">

            <table className="w-full text-right whitespace-nowrap">

              <thead>
                <tr>
                  <th className="text-left">Month</th>
                  <th className="text-[#16865B]">Income</th>
                  <th className="text-[#DC4C55]">Expenses</th>
                  <th>Net</th>
                </tr>
              </thead>

              <tbody>

                {lastMonths(tx).map(row => (
                  <tr key={row.month}>

                    <td className="text-left py-2">
                      {row.month}
                    </td>

                    <td className="text-[#16865B]">
                      {rp(row.Income)}
                    </td>

                    <td className="text-[#DC4C55]">
                      {rp(row.Expenses)}
                    </td>

                    <td>
                      {rp(row.Net)}
                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

          </div>

          <div className="card">

            <h3 className="font-bold mb-2">
              Spending by member this month
            </h3>

            {MEMBERS.map(member => (
              <p key={member}>
                {member}: {rp(
                  sum(
                    month.filter(t => t.member === member),
                    'expense'
                  )
                )}
              </p>
            ))}

          </div>

        </>}

        {/* SETTINGS */}
        {page === 'Settings' && (
          <div className="card space-y-2">

            <p>Currency: Indonesian Rupiah (IDR)</p>

            <p>Members: {MEMBERS.join(', ')}</p>

          </div>
        )}

      </main>

      {/* ADD / EDIT FORM */}
      {form && (
        <Form
          initial={form}
          onClose={() => setForm(null)}
          onSave={async transaction => {
            try {
              await save(transaction)
              setForm(null)
              notify('Transaction saved')
            } catch (err) {
              notify('Save failed: ' + err.message)
            }
          }}
        />
      )}

      {/* DETAIL */}
      {view && (
        <Detail
          t={view}
          onClose={() => setView(null)}
        />
      )}

      {/* DELETE */}
      {del && (
        <Modal
          title="Delete transaction?"
          onClose={() => setDel(null)}
        >

          <p className="mb-4">
            "{del.name}" ({rp(del.amount)}) will be removed.
          </p>

          <button
            className="btn w-full"
            onClick={async () => {
              try {
                await remove(del.id)
                setDel(null)
                notify('Transaction deleted')
              } catch (err) {
                notify('Delete failed: ' + err.message)
              }
            }}
          >
            Delete transaction
          </button>

        </Modal>
      )}

      {/* NOTIFICATION */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 bg-[#174B78] text-white rounded-xl px-4 py-3 shadow-lg"
        >
          {toast}
        </div>
      )}

    </div>
  )
}

// MAIN APP & SUPABASE AUTH
export default function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) console.error(error.message)

      setSession(data.session)
      setLoading(false)
    })

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession)
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center bg-[#F3F8FE] text-[#0866B2]">
        Loading Family Finance...
      </div>
    )
  }

  if (!session) {
    return <LoginPage />
  }

  return <FamilyDashboard />
}
