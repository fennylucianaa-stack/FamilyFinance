export const MEMBERS = ['Mama','Fenny','Fita']
export const CATS = {
  income: ['Salary','Rental Income','Business Income','Investment Income','Other Income'],
  expense: ['Groceries','Household','Electricity & Water','Transportation','Health','Education','Shopping','Dining','Entertainment','Insurance','Other Expenses']
}
export const rp = n => new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(n)
export const fmtDate = s => new Date(s+'T00:00').toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})
export const today = () => new Date().toLocaleDateString('en-CA')
export const sum = (list, type) => list.filter(t => t.type===type).reduce((a,t) => a+t.amount, 0)
export const lastMonths = (tx, n=6) => [...Array(n)].map((_,i) => {
  const d = new Date(); d.setDate(1); d.setMonth(d.getMonth()-(n-1-i))
  const key = d.toLocaleDateString('en-CA').slice(0,7)
  const m = tx.filter(t => t.date.startsWith(key))
  const income = sum(m,'income'), expense = sum(m,'expense')
  return { month: d.toLocaleDateString('en-GB',{month:'short',year:'2-digit'}), Income: income, Expenses: expense, Net: income-expense }
})
