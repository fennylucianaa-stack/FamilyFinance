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
     setError(
       err.message === 'Invalid login credentials'
         ? 'Password is incorrect. Please try again.'
         : err.message
     )
   } finally {
     setLoading(false)
   }
 }
 return (
<main className="min-h-screen bg-gradient-to-br from-[#EAF4FF] via-[#F7FBFF] to-[#DCEEFF] flex items-center justify-center p-5">
<div className="w-full max-w-md">
       {/* Header */}
<div className="text-center mb-8">
<div className="mx-auto mb-4 h-16 w-16 rounded-3xl bg-[#D5EBFF] text-[#0866B2] grid place-items-center text-4xl shadow-sm">
           ♡
</div>
<p className="text-sm font-semibold tracking-widest uppercase text-[#0866B2]">
           FAMILY FINANCIAL MANAGER
</p>
<h1 className="text-3xl font-bold text-[#173B65] mt-2">
           Hutauruk Family
</h1>
<p className="text-sm text-[#71869D] mt-2">
           Manage Together. Grow Together.
</p>
</div>
       {/* Login Card */}
<form
         onSubmit={handleLogin}
         className="bg-white border border-[#DCEAF7] rounded-3xl shadow-xl p-7 space-y-5"
>
<div>
<h2 className="text-xl font-bold text-[#173B65]">
             Welcome Home!
</h2>
<p className="text-sm text-[#71869D] mt-1">
             Enter your family password to continue.
</p>
</div>
         {/* Password */}
<label className="block text-sm font-semibold text-[#294A6B]">
           Family Password
<div className="flex items-center border border-[#D5E4F2] rounded-xl px-3 mt-2 focus-within:ring-2 focus-within:ring-[#8BC5F5]">
<input
               type={showPassword ? 'text' : 'password'}
               autoComplete="current-password"
               placeholder="Enter family password"
               value={password}
               onChange={e => setPassword(e.target.value)}
               className="w-full p-3 outline-none bg-transparent text-sm text-[#263746]"
               required
             />
<button
               type="button"
               onClick={() => setShowPassword(!showPassword)}
               className="text-xs font-semibold text-[#0866B2]"
>
               {showPassword ? 'Hide' : 'Show'}
</button>
</div>
</label>
         {/* Error */}
         {error && (
<div className="rounded-xl bg-red-50 text-red-600 p-3 text-sm">
             {error}
</div>
         )}
         {/* Login Button */}
<button
           type="submit"
           disabled={loading}
           className="w-full rounded-xl bg-[#0866B2] hover:bg-[#075596] text-white font-semibold py-3 shadow-md transition-colors disabled:opacity-50"
>
           {loading ? 'Please wait...' : 'Unlock Family Financial Report'}
</button>
</form>
       {/* Footer */}
<p className="text-center text-xs text-[#71869D] mt-6">
         Mama · Fenny · Fita
</p>
</div>
</main>
 )
}
