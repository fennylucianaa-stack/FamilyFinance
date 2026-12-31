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

// FAMILY DASHBOARD
function FamilyDashboard() {
  const { tx, save, remove, loading, error } = useStore()

  const [page, setPage] = useState('Dashboard')
  const [menu, setMenu] = useState(false)
  const [form, setForm] = useState(null)
  const [view, setView] = useState(null)
  const [del, setDel] = useState(null)
  const [toast, setToast] = useState('')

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

          {!['Asset & Net Worth', 'Property Portfolio'].includes(page) && (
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
        {page === 'Family Members' && <>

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

                  <h3 className="font-bold">
                    {member}
                  </h3>

                  <p className="text-[#16865B]">
                    Income: {rp(sum(memberTx, 'income'))}
                  </p>

                  <p className="text-[#DC4C55]">
                    Expenses: {rp(sum(memberTx, 'expense'))}
                  </p>

                </div>
              )
            })}

          </div>

          <List
            key="f"
            tx={tx}
            {...actions}
          />

        </>}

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
