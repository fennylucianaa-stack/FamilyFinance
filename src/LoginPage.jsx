import { useState } from 'react'
import { supabase } from './supabase'
export default function LoginPage() {
 const [password, setPassword] = useState('')
 const [showPassword, setShowPassword] = useState(false)
 const [loading, setLoading] = useState(false)
 const [error, setError] = useState('')
 async function handleLogin(e) {
   e.preventDefault()
   setError('')
   setLoading(true)
   try {
     const email = import.meta.env.VITE_FAMILY_LOGIN_EMAIL
     if (!email) {
       throw new Error('Family login email is not configured.')
     }
     const { error } = await supabase.auth.signInWithPassword({
       email,
       password
     })
     if (error) throw error
   } catch (err) {
     setError(err.message === 'Invalid login credentials'
       ? 'Password is incorrect. Please try again.'
       : err.message)
   } finally {
     setLoading(false)
   }
 }
 return (
<main className="min-h-screen bg-gradient-to-br from-[#fff7fb] via-[#fffafd] to-[#fce8f1] flex items-center justify-center p-5">
<div className="w-full max-w-md">
<div className="text-center mb-8">
<div className="mx-auto mb-4 h-16 w-16 rounded-3xl bg-[#f7d7e5] text-[#a64f76] grid place-items-center text-4xl">
           ♡
</div>
<p className="text-sm font-semibold tracking-widest uppercase text-[#B96B8D]">
           FAMILY FINANCIAL MANAGER
</p>
<h1 className="text-3xl font-bold text-[#594451] mt-2">
           Hutauruk Family
</h1>
<p className="text-sm text-[#907F88] mt-2">
           Manage Together. Grow Together.
</p>
</div>
<form
         onSubmit={handleLogin}
         className="bg-white border border-[#F1DFE7] rounded-3xl shadow-lg p-7 space-y-5"
>
<div>
<h2 className="text-xl font-bold text-[#594451]">
             Welcome Home!
</h2>
<p className="text-sm text-[#907F88] mt-1">
             Enter your family password to continue.
</p>
</div>
<label className="block text-sm font-semibold text-[#594451]">
           Family Password
<div className="flex items-center border border-[#EBDCE4] rounded-xl px-3 mt-2">
<input
               type={showPassword ? 'text' : 'password'}
               autoComplete="current-password"
               placeholder="Enter family password"
               value={password}
               onChange={e => setPassword(e.target.value)}
               className="w-full p-3 outline-none bg-transparent text-sm"
               required
             />
<button
               type="button"
               onClick={() => setShowPassword(!showPassword)}
               className="text-xs font-semibold text-[#B96B8D]"
>
               {showPassword ? 'Hide' : 'Show'}
</button>
</div>
</label>
         {error && (
<div className="rounded-xl bg-red-50 text-red-600 p-3 text-sm">
             {error}
</div>
         )}
<button
           type="submit"
           disabled={loading}
           className="w-full rounded-xl bg-[#B96B8D] hover:bg-[#A85B7D] text-white font-semibold py-3 disabled:opacity-50"
>
           {loading ? 'Please wait...' : 'Unlock Family Financial Report'}
</button>
</form>
<p className="text-center text-xs text-[#9B8490] mt-6">
         Mama · Fenny · Fita
</p>
</div>
</main>
 )
}
