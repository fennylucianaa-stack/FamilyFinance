import { useState } from 'react'
import {
 Wallet,
 House,
 Coins,
 CreditCard,
 TrendingUp,
 Plus,
 ArrowUpRight,
 ArrowDownRight
} from 'lucide-react'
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
const formatRupiah = (value) =>
 new Intl.NumberFormat('id-ID', {
   style: 'currency',
   currency: 'IDR',
   maximumFractionDigits: 0
 }).format(value)
export default function NetWorth() {
 const [assets] = useState(0)
 const [liabilities] = useState(0)
 const netWorth = assets - liabilities
 return (
<div className="space-y-6 pb-8">
     {/* Header */}
<div className="flex items-center justify-between">
<div>
<h1 className="text-2xl font-bold text-slate-800">
           Asset & Net Worth
</h1>
<p className="text-sm text-slate-500 mt-1">
           Monitor your family wealth and financial position.
</p>
</div>
</div>
     {/* Net Worth Card */}
<div className="rounded-2xl bg-gradient-to-br from-blue-700 to-blue-500 p-6 text-white shadow-lg">
<div className="flex items-center gap-2 text-blue-100 text-sm">
<TrendingUp size={18} />
         Total Net Worth
</div>
<h2 className="text-3xl font-bold mt-4">
         {formatRupiah(netWorth)}
</h2>
<p className="text-blue-100 text-sm mt-2">
         Total Assets - Total Liabilities
</p>
<div className="border-t border-white/20 mt-6 pt-4 grid grid-cols-2 gap-4">
<div>
<p className="text-blue-100 text-xs">Total Assets</p>
<p className="font-semibold mt-1">
             {formatRupiah(assets)}
</p>
</div>
<div>
<p className="text-blue-100 text-xs">Total Liabilities</p>
<p className="font-semibold mt-1">
             {formatRupiah(liabilities)}
</p>
</div>
</div>
</div>
     {/* Categories */}
<div>
<div className="flex justify-between items-center mb-4">
<h2 className="font-bold text-lg text-slate-800">
           Asset Overview
</h2>
</div>
<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
         {categories.map((item) => {
           const Icon = item.icon
           return (
<div
               key={item.name}
               className="bg-white border border-slate-100 rounded-xl p-5 shadow-sm hover:shadow-md transition"
>
<div className="flex justify-between items-start">
<div className="p-3 bg-blue-50 rounded-xl">
<Icon
                     size={22}
                     className="text-blue-600"
                   />
</div>
<button className="text-blue-600 hover:bg-blue-50 p-2 rounded-lg">
<ArrowUpRight size={18} />
</button>
</div>
<h3 className="font-semibold text-slate-800 mt-4">
                 {item.name}
</h3>
<p className="text-xs text-slate-500 mt-1">
                 {item.description}
</p>
</div>
           )
         })}
</div>
</div>
     {/* Net Worth Formula */}
<div className="bg-white border border-slate-100 rounded-xl p-5">
<h2 className="font-bold text-slate-800 mb-4">
         Net Worth Calculation
</h2>
<div className="flex justify-between text-sm mb-3">
<span className="text-slate-500">Total Assets</span>
<span className="font-semibold">
           {formatRupiah(assets)}
</span>
</div>
<div className="flex justify-between text-sm mb-3">
<span className="text-slate-500">Total Liabilities</span>
<span className="font-semibold text-red-500">
           - {formatRupiah(liabilities)}
</span>
</div>
<div className="border-t pt-3 flex justify-between">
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
