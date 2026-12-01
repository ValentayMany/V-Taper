import { supabase } from './supabase'
import { today } from './db'
import { seed } from './seedData'

const DN = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']

// ── Load all user data from Supabase → build S object ──
export async function loadFromSupabase() {
  const { data: exercises, error: errEx } = await supabase.from('exercises').select('*')
  if (errEx) throw errEx

  const { data: planDays } = await supabase.from('plan_days').select('*').order('day_of_week')
  const { data: plannedExercises } = await supabase.from('planned_exercises').select('*').order('position')
  const { data: sessions } = await supabase.from('workout_sessions').select('*')
  const { data: sessionExercises } = await supabase.from('session_exercises').select('*').order('position')
  const { data: sets } = await supabase.from('workout_sets').select('*').order('set_no')
  const { data: measurements } = await supabase.from('body_measurements').select('*')

  // If no plan_days exist, user is new → return null so caller can seed
  if (!planDays || planDays.length === 0) return null

  const exList = (exercises || []).map(e => ({
    id: e.id, name: e.name, muscle: e.muscle, equip: e.equipment,
    sets: e.default_sets, reps: e.default_reps, rest: e.default_rest,
  }))
  const findExByName = (name) => name
    ? exList.find(e => e.name.trim().toLowerCase() === name.trim().toLowerCase())
    : null
  const findExById = (id) => id ? exList.find(e => e.id === id) : null

  return {
    v: 1,
    exercises: exList,
    settings: { start: today() },
    sessions: (() => {
      // Deduplicate by session_date (keep the latest/completed)
      const dateMap = {}
      ;(sessions || []).forEach(s => {
        if (!dateMap[s.session_date] || (s.status === 'completed' && dateMap[s.session_date].status !== 'completed')) {
          dateMap[s.session_date] = s
        }
      })
      return Object.values(dateMap).map(s => {
        const sexs = (sessionExercises || []).filter(se => se.session_id === s.id).sort((a, b) => a.position - b.position)
        return {
          id: s.id, date: s.session_date, dayName: s.day_name,
          status: s.status, note: s.note || '', startedAt: null,
          exercises: sexs.map(se => {
            const matchedEx = findExByName(se.name)
            return {
              dbId: se.id,
              exId: matchedEx ? matchedEx.id : null,
              name: se.name,
              muscle: se.muscle,
              equip: matchedEx?.equip || '-',
              targetSets: se.target_sets,
              targetReps: se.target_reps,
              repRange: matchedEx?.repRange || '',
              perSide: !!matchedEx?.perSide,
              timed: !!matchedEx?.timed,
              rest: se.rest,
              done: se.done,
              note: se.note || '',
              sets: (sets || []).filter(st => st.session_exercise_id === se.id).sort((a, b) => a.set_no - b.set_no).map(st => ({
                dbId: st.id,
                reps: st.reps ?? '',
                repsLeft: st.reps_left ?? '',
                repsRight: st.reps_right ?? '',
                kg: st.weight_kg ?? '',
                rest: st.rest_sec ?? '',
                rpe: st.rpe ?? '',
                done: st.done != null ? Boolean(st.done) : !!(se.done && st.reps > 0),
              })),
            }
          }),
        }
      })
    })(),
    measures: (measurements || []).map(m => ({
      id: m.id, date: m.measured_on, weight: m.weight_kg,
      height: m.height_cm, shoulders: m.shoulders_cm, chest: m.chest_cm, waist: m.waist_cm, pushups: m.pushups, note: m.note || '',
    })),
    plan: {
      days: Array.from({ length: 7 }, (_, i) => {
        const pd = (planDays || []).find(p => p.day_of_week === i)
        if (!pd) return { name: DN[i], rest: true, items: [] }
        const items = (plannedExercises || []).filter(pe => pe.plan_day_id === pd.id).sort((a, b) => a.position - b.position)
        return {
          dbId: pd.id, name: pd.name, rest: pd.is_rest,
          items: items.map(pe => {
            const matchedEx = findExById(pe.exercise_id)
            return {
              dbId: pe.id,
              id: pe.id,
              exId: pe.exercise_id,
              sets: pe.sets,
              reps: pe.reps,
              rest: pe.rest,
              ...(matchedEx?.perSide ? { perSide: true } : {}),
              ...(matchedEx?.timed ? { timed: true } : {}),
            }
          }),
        }
      }),
    },
  }
}

// ── Seed default data to Supabase for new user ──
export async function seedToSupabase() {
  const s = seed()

  // Insert exercises
  const exRows = s.exercises.map(e => ({
    name: e.name, muscle: e.muscle, equipment: e.equip,
    default_sets: e.sets, default_reps: e.reps, default_rest: e.rest,
  }))
  const { data: insertedExercises, error: errEx } = await supabase.from('exercises').insert(exRows).select()
  if (errEx) throw errEx

  // Map old seed IDs to new Supabase IDs
  const exMap = {}
  s.exercises.forEach((old, i) => { exMap[old.id] = insertedExercises[i].id })

  // Insert plan_days + planned_exercises
  for (let i = 0; i < 7; i++) {
    const day = s.plan.days[i]
    const { data: pd, error: errPd } = await supabase.from('plan_days').insert({
      day_of_week: i, name: day.name, is_rest: day.rest,
    }).select().single()
    if (errPd) throw errPd

    if (!day.rest && day.items.length > 0) {
      const peRows = day.items.map((item, pos) => ({
        plan_day_id: pd.id, exercise_id: exMap[item.exId],
        position: pos, sets: item.sets, reps: item.reps, rest: item.rest,
      }))
      const { error: errPe } = await supabase.from('planned_exercises').insert(peRows)
      if (errPe) throw errPe
    }
  }

  // Reload fresh
  return await loadFromSupabase()
}

// ── Synchronize full in-memory store state to Supabase (serialized to prevent duplicate sets) ──
let isSyncing = false
let pendingSyncState = null
let pendingSyncPromise = null

export async function syncStoreToSupabase(s) {
  if (!s) return
  pendingSyncState = JSON.parse(JSON.stringify(s))
  if (isSyncing) {
    return pendingSyncPromise
  }

  isSyncing = true
  pendingSyncPromise = (async () => {
    try {
      while (pendingSyncState) {
        const current = pendingSyncState
        pendingSyncState = null
        await performSyncToSupabase(current)
      }
    } finally {
      isSyncing = false
      pendingSyncPromise = null
    }
  })()

  return pendingSyncPromise
}

async function performSyncToSupabase(s) {
  if (!s) return

  // ── 1. Sync workout_sessions, session_exercises, and sets FIRST (parallelized for instant save) ──
  const { data: remoteSessions } = await supabase.from('workout_sessions').select('id, session_date')
  const dateToRemoteId = {}
  if (remoteSessions) {
    remoteSessions.forEach(r => { dateToRemoteId[r.session_date] = r.id })
    const localDates = new Set((s.sessions || []).map(sess => sess.date))
    const localSessUUIDs = new Set((s.sessions || []).map(sess => sess.id).filter(id => typeof id === 'string' && id.length === 36))
    const toDeleteSessions = remoteSessions
      .filter(r => !localSessUUIDs.has(r.id) && !localDates.has(r.session_date))
      .map(r => r.id)
    if (toDeleteSessions.length > 0) {
      const { data: childSexs } = await supabase.from('session_exercises').select('id').in('session_id', toDeleteSessions)
      if (childSexs && childSexs.length > 0) {
        const childSexIds = childSexs.map(c => c.id)
        await supabase.from('workout_sets').delete().in('session_exercise_id', childSexIds)
        await supabase.from('session_exercises').delete().in('id', childSexIds)
      }
      const { error: delSessErr } = await supabase.from('workout_sessions').delete().in('id', toDeleteSessions)
      if (delSessErr) console.error('Delete workout_sessions error:', delSessErr)
    }
  }

  if (s.sessions && s.sessions.length > 0) {
    await Promise.all(s.sessions.map(async (sess) => {
      const isUUID = typeof sess.id === 'string' && sess.id.length === 36
      let sessId = dateToRemoteId[sess.date] || (isUUID ? sess.id : null)

      const sessPayload = {
        session_date: sess.date,
        day_name: sess.dayName || 'Workout',
        status: sess.status || 'in_progress',
        note: sess.note || ''
      }

      if (sessId) {
        sessPayload.id = sessId
        const { error: upSessErr } = await supabase.from('workout_sessions').upsert(sessPayload)
        if (upSessErr) console.error('Upsert workout_sessions error:', upSessErr)
        sess.id = sessId
      } else {
        const { data, error: insSessErr } = await supabase.from('workout_sessions').insert(sessPayload).select().single()
        if (insSessErr) console.error('Insert workout_sessions error:', insSessErr)
        if (data) {
          sess.id = data.id
          sessId = data.id
          dateToRemoteId[sess.date] = data.id
        }
      }

      if (sessId && sess.exercises) {
        const { data: remoteSexs } = await supabase
          .from('session_exercises')
          .select('id, position')
          .eq('session_id', sessId)
          .order('position')
        const remoteSexList = remoteSexs || []
        const usedSeIds = new Set()

        await Promise.all(sess.exercises.map(async (ex, pos) => {
          const matchedRemote = ex.dbId
            ? remoteSexList.find(r => r.id === ex.dbId)
            : remoteSexList.find(r => r.position === pos)
          let seId = matchedRemote ? matchedRemote.id : null

          const sePayload = {
            session_id: sessId,
            name: ex.name,
            muscle: ex.muscle,
            target_sets: ex.targetSets || 3,
            target_reps: ex.targetReps || 10,
            rest: ex.rest || 60,
            position: pos,
            done: !!ex.done,
            note: ex.note || ''
          }

          if (seId) {
            sePayload.id = seId
            const { error: upSeErr } = await supabase.from('session_exercises').upsert(sePayload)
            if (upSeErr) console.error('Upsert session_exercises error:', upSeErr)
          } else {
            const { data, error: insSeErr } = await supabase.from('session_exercises').insert(sePayload).select().single()
            if (insSeErr) console.error('Insert session_exercises error:', insSeErr)
            if (data) {
              ex.dbId = data.id
              seId = data.id
            }
          }

          if (seId) {
            usedSeIds.add(seId)
            if (ex.sets) {
              await supabase.from('workout_sets').delete().eq('session_exercise_id', seId)
              const setRows = ex.sets.map((st, idx) => ({
                session_exercise_id: seId,
                set_no: idx + 1,
                reps: st.reps !== '' && st.reps != null ? Number(st.reps) : null,
                reps_left: st.repsLeft !== '' && st.repsLeft != null ? Number(st.repsLeft) : null,
                reps_right: st.repsRight !== '' && st.repsRight != null ? Number(st.repsRight) : null,
                weight_kg: st.kg !== '' && st.kg != null ? Number(st.kg) : null,
                rest_sec: st.rest !== '' && st.rest != null ? Number(st.rest) : null,
                rpe: st.rpe !== '' && st.rpe != null ? Number(st.rpe) : null,
                done: !!st.done,
              }))
              if (setRows.length > 0) {
                let { data: insertedSets, error: insSetErr } = await supabase.from('workout_sets').insert(setRows).select()
                if (insSetErr && (insSetErr.code === 'PGRST204' || insSetErr.message?.includes('column'))) {
                  // Fallback if SQL migration 001_add_columns.sql has not been run yet
                  const legacyRows = setRows.map(({ reps_left: _rl, reps_right: _rr, done: _d, ...rest }) => rest)
                  const retry = await supabase.from('workout_sets').insert(legacyRows).select()
                  insertedSets = retry.data
                  insSetErr = retry.error
                }
                if (insSetErr) console.error('Insert workout_sets error:', insSetErr)
                if (insertedSets) {
                  insertedSets.forEach((row, k) => {
                    if (ex.sets[k]) ex.sets[k].dbId = row.id
                  })
                }
              }
            }
          }
        }))

        const toDeleteSex = remoteSexList.map(r => r.id).filter(id => !usedSeIds.has(id))
        if (toDeleteSex.length > 0) {
          await supabase.from('workout_sets').delete().in('session_exercise_id', toDeleteSex)
          const { error: delSexErr } = await supabase.from('session_exercises').delete().in('id', toDeleteSex)
          if (delSexErr) console.error('Delete session_exercises error:', delSexErr)
        }
      }
    }))
  }

  // ── 2. Sync body_measurements (Batched upsert + delete removed) ──
  const { data: remoteMeasures } = await supabase.from('body_measurements').select('id')
  if (remoteMeasures) {
    const localMeasureUUIDs = new Set((s.measures || []).map(m => m.id).filter(id => typeof id === 'string' && id.length === 36))
    const toDeleteMeasures = remoteMeasures.map(r => r.id).filter(id => !localMeasureUUIDs.has(id))
    if (toDeleteMeasures.length > 0) {
      await supabase.from('body_measurements').delete().in('id', toDeleteMeasures)
    }
  }

  if (s.measures && s.measures.length > 0) {
    const upsertMeasures = []
    const insertMeasures = []
    s.measures.forEach(m => {
      const payload = {
        measured_on: m.date,
        weight_kg: m.weight ? Number(m.weight) : null,
        height_cm: m.height ? Number(m.height) : null,
        shoulders_cm: m.shoulders ? Number(m.shoulders) : null,
        chest_cm: m.chest ? Number(m.chest) : null,
        waist_cm: m.waist ? Number(m.waist) : null,
        pushups: m.pushups ? Number(m.pushups) : null,
        note: m.note || ''
      }
      if (typeof m.id === 'string' && m.id.length === 36) {
        upsertMeasures.push({ id: m.id, ...payload })
      } else {
        insertMeasures.push(payload)
      }
    })
    if (upsertMeasures.length > 0) await supabase.from('body_measurements').upsert(upsertMeasures)
    if (insertMeasures.length > 0) await supabase.from('body_measurements').insert(insertMeasures)
  }

  // ── 3. Sync plan days & planned exercises (Parallelized, 1 row per day_of_week) ──
  if (s.plan && s.plan.days) {
    const { data: remotePlanDays } = await supabase.from('plan_days').select('id, day_of_week')
    const dowToPlanId = {}
    ;(remotePlanDays || []).forEach(r => {
      if (!dowToPlanId[r.day_of_week]) dowToPlanId[r.day_of_week] = r.id
    })

    const activePlanDayIds = new Set()
    await Promise.all(s.plan.days.map(async (day, i) => {
      let planDayId = (day.dbId && (remotePlanDays || []).some(r => r.id === day.dbId)) ? day.dbId : dowToPlanId[i]
      if (planDayId) {
        const { error: updPdErr } = await supabase.from('plan_days').update({
          name: day.name,
          is_rest: day.rest
        }).eq('id', planDayId)
        if (updPdErr) console.error('Update plan_days error:', updPdErr)
      } else {
        const { data, error: insPdErr } = await supabase.from('plan_days').insert({
          day_of_week: i,
          name: day.name,
          is_rest: day.rest
        }).select().single()
        if (insPdErr) console.error('Insert plan_days error:', insPdErr)
        if (data) {
          day.dbId = data.id
          planDayId = data.id
        }
      }

      if (planDayId) {
        activePlanDayIds.add(planDayId)
        await supabase.from('planned_exercises').delete().eq('plan_day_id', planDayId)
        if (!day.rest && day.items && day.items.length > 0) {
          const rows = day.items.map((item, idx) => ({
            plan_day_id: planDayId,
            exercise_id: (typeof item.exId === 'string' && item.exId.length === 36) ? item.exId : null,
            position: idx,
            sets: Number(item.sets) || 3,
            reps: Number(item.reps) || 10,
            rest: Number(item.rest) || 60
          }))
          const { error: insPeErr } = await supabase.from('planned_exercises').insert(rows)
          if (insPeErr) console.error('Insert planned_exercises error:', insPeErr)
        }
      }
    }))

    // Remove any duplicate/stale plan_days rows
    const extraPlanDayIds = (remotePlanDays || []).map(r => r.id).filter(id => !activePlanDayIds.has(id))
    if (extraPlanDayIds.length > 0) {
      await supabase.from('planned_exercises').delete().in('plan_day_id', extraPlanDayIds)
      await supabase.from('plan_days').delete().in('id', extraPlanDayIds)
    }
  }

  // ── 4. Sync exercises (Batched upsert + delete removed) ──
  const { data: remoteExercises } = await supabase.from('exercises').select('id')
  if (remoteExercises) {
    const localExUUIDs = new Set((s.exercises || []).map(e => e.id).filter(id => typeof id === 'string' && id.length === 36))
    const toDeleteExercises = remoteExercises.map(r => r.id).filter(id => !localExUUIDs.has(id))
    if (toDeleteExercises.length > 0) {
      await supabase.from('exercises').delete().in('id', toDeleteExercises)
    }
  }

  if (s.exercises && s.exercises.length > 0) {
    const upsertEx = []
    const insertEx = []
    s.exercises.forEach(e => {
      const payload = {
        name: e.name,
        muscle: e.muscle,
        equipment: e.equip,
        default_sets: e.sets,
        default_reps: e.reps,
        default_rest: e.rest
      }
      if (typeof e.id === 'string' && e.id.length === 36) {
        upsertEx.push({ id: e.id, ...payload })
      } else {
        insertEx.push(payload)
      }
    })
    if (upsertEx.length > 0) await supabase.from('exercises').upsert(upsertEx)
    if (insertEx.length > 0) await supabase.from('exercises').insert(insertEx)
  }
}
