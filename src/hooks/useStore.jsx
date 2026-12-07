import { useState, useCallback, useRef, createContext, useContext, useEffect } from 'react'
import { load, save } from '../services/db'
import { seed, migrateStore } from '../services/seedData'
import { loadFromSupabase, seedToSupabase, syncStoreToSupabase } from '../services/supabaseSync'

const StoreCtx = createContext(null)

export function StoreProvider({ children }) {
  const [store, setStore] = useState(null)
  const [loading, setLoading] = useState(true)

  const [toasts, setToasts] = useState([])
  const [restTimer, setRestTimer] = useState(null)
  const syncTimeoutRef = useRef(null)
  const lastSyncErrRef = useRef(0)

  // Load data: try Supabase first, fallback to localStorage
  useEffect(() => {
    ;(async () => {
      try {
        let s = await loadFromSupabase()
        if (!s) {
          // If Supabase is empty, seed initial data to Supabase
          s = await seedToSupabase()
        }
        if (s) {
          const needsSync = migrateStore(s)
          save(s)
          setStore(s)
          if (needsSync) {
            syncStoreToSupabase(s).catch(() => {})
          }
        }
      } catch (err) {
        console.warn('Supabase load error, falling back to localStorage:', err)
        let s = load()
        if (!s || !s.plan) { s = seed(); save(s) }
        else { migrateStore(s); save(s) }
        setStore(s)
      } finally {
        setLoading(false)
      }
    })()
  }, [])

  const toast = useCallback((text, error = false) => {
    setToasts(prev => [...prev, { id: Date.now() + Math.random(), text, error }])
  }, [])

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const startTimer = useCallback((seconds, mode = 'rest') => {
    setRestTimer({ seconds, mode, key: Date.now() + Math.random() })
  }, [])

  const clearTimer = useCallback(() => {
    setRestTimer(null)
  }, [])

  // Auto-sync to Supabase in the background (immediate when quiet is false)
  const triggerSupabaseSync = useCallback((nextState, immediate = false) => {
    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current)
    const run = async () => {
      try {
        await syncStoreToSupabase(nextState)
        save(nextState)
      } catch (e) {
        console.error('Auto sync to Supabase error:', e)
        const now = Date.now()
        if (now - lastSyncErrRef.current > 15000) {
          lastSyncErrRef.current = now
          toast('ซิงค์คลาวด์ไม่สำเร็จ ข้อมูลยังอยู่ในเครื่อง', true)
        }
      }
    }
    if (immediate) {
      run()
    } else {
      syncTimeoutRef.current = setTimeout(run, 600)
    }
  }, [toast])

  // Update local state + persist to localStorage + auto-sync to Supabase
  const update = useCallback((fn, quiet) => {
    setStore(prev => {
      if (!prev) return prev
      const next = JSON.parse(JSON.stringify(prev))
      fn(next)
      save(next) // local instant save
      triggerSupabaseSync(next, !quiet) // immediate sync on explicit actions (e.g. delete/complete/save)
      if (!quiet) {
        setToasts(t => [...t, { id: Date.now() + Math.random(), text: 'บันทึกแล้ว ✓', error: false }])
      }
      return next
    })
  }, [triggerSupabaseSync])

  const reset = useCallback(async () => {
    const s = seed()
    save(s)
    setStore(s)
    try { await syncStoreToSupabase(s) } catch {}
  }, [])

  const importData = useCallback(async (data) => {
    save(data)
    setStore(data)
    try { await syncStoreToSupabase(data) } catch {}
  }, [])

  const reload = useCallback(async () => {
    try {
      const s = await loadFromSupabase()
      if (s) { save(s); setStore(s) }
    } catch (err) {
      console.error('Reload error:', err)
    }
  }, [])

  const syncNow = useCallback(async () => {
    if (!store) return
    try {
      await syncStoreToSupabase(store)
      save(store)
      toast('ซิงค์ข้อมูลขึ้น Supabase สำเร็จ ✓')
    } catch (err) {
      console.error('Manual sync error:', err)
      toast(`การซิงค์ผิดพลาด: ${err.message || 'โปรดตรวจสอบสิทธิ์ RLS'}`, true)
    }
  }, [store, toast])

  return (
    <StoreCtx.Provider value={{
      S: store, loading, update, persist: update, toast,
      toasts, removeToast, reset, importData,
      reload, syncNow, restTimer, startTimer, clearTimer,
    }}>
      {children}
    </StoreCtx.Provider>
  )
}

export function useStore() {
  return useContext(StoreCtx)
}
