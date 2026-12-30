import { useState, useEffect, useCallback } from 'react'
import { supabase } from './supabase'
export function useStore() {
 const [tx, setTx] = useState([])
 const [loading, setLoading] = useState(true)
 const [error, setError] = useState(null)
 const load = useCallback(async () => {
   setLoading(true)
   const { data, error } = await supabase
     .from('transactions')
     .select('*')
     .order('date', { ascending: false })
   if (error) {
     setError(error.message)
   } else {
     setTx(data || [])
     setError(null)
   }
   setLoading(false)
 }, [])
 useEffect(() => {
   load()
 }, [load])
 const save = async (t) => {
   const payload = {
     type: t.type,
     name: t.name,
     amount: Number(t.amount),
     date: t.date,
     category: t.category,
     member: t.member,
     notes: t.notes || '',
     files: t.files || [],
     updated_at: new Date().toISOString()
   }
   let result
   if (t.id) {
     result = await supabase
       .from('transactions')
       .update(payload)
       .eq('id', t.id)
       .select()
       .single()
   } else {
     result = await supabase
       .from('transactions')
       .insert(payload)
       .select()
       .single()
   }
   if (result.error) throw result.error
   await load()
   return result.data
 }
 const remove = async (id) => {
   const { error } = await supabase
     .from('transactions')
     .delete()
     .eq('id', id)
   if (error) throw error
   await load()
 }
 return {
   tx,
   save,
   remove,
   loading,
   error,
   reload: load
 }
}
