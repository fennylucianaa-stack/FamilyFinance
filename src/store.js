import { useState } from 'react'
// Phase 1: data lives in memory. Phase 2 replaces this file with Supabase.
export function useStore() {
  const [tx, setTx] = useState([])
  return {
    tx,
    save: t => setTx(l => t.id ? l.map(x => x.id===t.id ? t : x) : [...l, {...t, id: crypto.randomUUID()}]),
    remove: id => setTx(l => l.filter(x => x.id!==id))
  }
}
