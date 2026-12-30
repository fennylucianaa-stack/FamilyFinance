import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import LoginPage from './LoginPage'
import {
 LayoutDashboard,
 TrendingUp,
 TrendingDown,
 ArrowLeftRight,
 Users,
 BarChart3,
 Settings,
 Menu,
 Plus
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

const NAV = [['Dashboard',LayoutDashboard],['Income',TrendingUp],['Expenses',TrendingDown],['Transactions',ArrowLeftRight],['Family Members',Users],['Reports',BarChart3],['Settings',Settings]]
const COLORS = ['#B96B8D','#EBAFC7','#D9B878','#5A4550','#8FAF9A','#F8DCE8']
const short = v => new Intl.NumberFormat('id-ID',{notation:'compact'}).format(v)

const Stats = ({ items }) => <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">{items.map(([l,v]) => <div key={l} className="card"><p className="text-sm opacity-70">{l}</p><p className="text-xl font-bold">{rp(v)}</p></div>)}</div>
const Chart = ({ title, children }) => <div className="card"><h2 className="font-bold mb-2">{title}</h2><ResponsiveContainer width="100%" height={240}>{children}</ResponsiveContainer></div>
const axes = [<XAxis key="x" dataKey="month" fontSize={12}/>, <YAxis key="y" tickFormatter={short} fontSize={12}/>, <Tooltip key="t" formatter={rp}/>, <Legend key="l"/>]

function Charts({ tx }) {
  const data = lastMonths(tx)
  const cats = Object.entries(tx.filter(t => t.type==='expense').reduce((o,t) => ({...o,[t.category]:(o[t.category]||0)+t.amount}),{})).map(([name,value]) => ({name,value}))
  return <div className="grid lg:grid-cols-2 gap-3">
    <Chart title="Monthly income vs expenses"><BarChart data={data}>{axes}<Bar dataKey="Income" fill="#8FAF9A"/><Bar dataKey="Expenses" fill="#EBAFC7"/></BarChart></Chart>
    <Chart title="Expenses by category, all time"><PieChart><Pie data={cats} dataKey="value" nameKey="name" innerRadius={50}>{cats.map((c,i) => <Cell key={c.name} fill={COLORS[i%COLORS.length]}/>)}</Pie><Tooltip formatter={rp}/><Legend/></PieChart></Chart>
    <Chart title="Net cash flow trend"><LineChart data={data}>{axes}<Line dataKey="Net" stroke="#B96B8D" strokeWidth={3}/></LineChart></Chart>
  </div>
}

function FamilyDashboard() {
  const { tx, save, remove, loading, error } = useStore()
  const [page, setPage] = useState('Dashboard')
  const [menu, setMenu] = useState(false)
  const [form, setForm] = useState(null)
  const [view, setView] = useState(null)
  const [del, setDel] = useState(null)
  const [toast, setToast] = useState('')
  const notify = m => { setToast(m); setTimeout(() => setToast(''), 2500) }
  const actions = { onView:setView, onEdit:setForm, onDelete:setDel }
  const month = tx.filter(t => t.date.startsWith(today().slice(0,7)))
  const inc = sum(month,'income'), exp = sum(month,'expense')
  const monthStats = [['Income this month',inc],['Expenses this month',exp],['Net cash flow',inc-exp]]
  const recent = [...tx].sort((a,b) => b.date.localeCompare(a.date)).slice(0,5)

  return <div className="md:flex min-h-screen">
    <aside className="bg-white border-r border-line md:w-60 p-4 md:shrink-0">
      <div className="flex justify-between">
        <div><h1 className="font-bold text-rose1">Family Financial Management</h1><p className="text-xs">Manage Together. Grow Together.</p></div>
        <button className="md:hidden" aria-label="Menu" onClick={() => setMenu(!menu)}><Menu/></button>
      </div>
      <nav className={`${menu?'block':'hidden'} md:block mt-4 space-y-1`}>{NAV.map(([n,Icon]) => <button key={n} onClick={() => { setPage(n); setMenu(false) }} className={`flex gap-3 w-full rounded-xl px-3 py-2 hover:bg-soft ${page===n?'bg-soft font-bold':''}`}><Icon size={20}/>{n}</button>)}</nav>
    </aside>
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
      <div className="flex justify-between items-center gap-2"><h2 className="text-2xl font-bold">{page}</h2><button className="btn flex gap-1" onClick={() => setForm({type: page==='Income'?'income':'expense'})}><Plus/>Add transaction</button></div>
      {page==='Dashboard' && <><Stats items={[['Total family balance',sum(tx,'income')-sum(tx,'expense')],...monthStats]}/><Charts tx={tx}/>
        <div className="card"><div className="flex justify-between"><h2 className="font-bold">Recent transactions</h2><button className="text-rose1" onClick={() => setPage('Transactions')}>View all transactions</button></div><Rows items={recent} onView={setView}/></div></>}
      {page==='Income' && <List key="i" type="income" tx={tx} {...actions}/>}
      {page==='Expenses' && <List key="e" type="expense" tx={tx} {...actions}/>}
      {page==='Transactions' && <List key="a" tx={tx} {...actions}/>}
      {page==='Family Members' && <><div className="grid md:grid-cols-3 gap-3">{MEMBERS.map(m => { const l = tx.filter(t => t.member===m); return <div key={m} className="card border-t-4 border-t-gold"><h3 className="font-bold">{m}</h3><p>Income: {rp(sum(l,'income'))}</p><p>Expenses: {rp(sum(l,'expense'))}</p></div> })}</div><List key="f" tx={tx} {...actions}/></>}
      {page==='Reports' && <><Stats items={monthStats}/><Charts tx={tx}/>
        <div className="card overflow-x-auto"><table className="w-full text-right whitespace-nowrap"><thead><tr><th className="text-left">Month</th><th>Income</th><th>Expenses</th><th>Net</th></tr></thead><tbody>{lastMonths(tx).map(r => <tr key={r.month}><td className="text-left py-1">{r.month}</td><td>{rp(r.Income)}</td><td>{rp(r.Expenses)}</td><td>{rp(r.Net)}</td></tr>)}</tbody></table></div>
        <div className="card"><h3 className="font-bold">Spending by member this month</h3>{MEMBERS.map(m => <p key={m}>{m}: {rp(sum(month.filter(t => t.member===m),'expense'))}</p>)}</div></>}
      {page==='Settings' && <div className="card"><p>Currency: Indonesian Rupiah (IDR)</p><p>Members: {MEMBERS.join(', ')}</p><p className="mt-2">Preview mode: data is cleared when you refresh. Cloud saving arrives in Phase 2.</p></div>}
    </main>
   {form && (
<Form
       initial={form}
       onClose={() => setForm(null)}
       onSave={async t => {
         try {
           await save(t)
           setForm(null)
           notify('Transaction saved')
         } catch (err) {
           notify('Save failed: ' + err.message)
         }
       }}
     />
   )}
   {view && (
<Detail
       t={view}
       onClose={() => setView(null)}
     />
   )}
   {del && (
<Modal
       title="Delete transaction?"
       onClose={() => setDel(null)}
>
<p className="mb-4">
         “{del.name}” ({rp(del.amount)}) will be removed.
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
   {toast && (
<div
       role="status"
       className="fixed bottom-4 right-4 z-50 bg-ink text-white rounded-xl px-4 py-3"
>
       {toast}
</div>
   )}
</div>
}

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
   } = supabase.auth.onAuthStateChange((_event, newSession) => {
     setSession(newSession)
   })
   return () => subscription.unsubscribe()
 }, [])
 if (loading) {
   return (
<div className="min-h-screen grid place-items-center bg-[#FFF6FA]">
       Loading Family Finance...
</div>
   )
 }
 if (!session) {
   return <LoginPage />
 }
 return <FamilyDashboard />
}
