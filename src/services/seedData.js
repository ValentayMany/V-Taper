import { uid, today } from './db'

const BASE_EXERCISES = [
  { name: 'Push-up Board (Green Position)', muscle: 'Chest', equip: 'Push-up Board', sets: 3, reps: 15, repRange: '15', rest: 90 },
  { name: 'Feet-elevated Push-up', muscle: 'Chest', equip: 'Push-up Board', sets: 3, reps: 12, repRange: '12', rest: 90 },
  { name: 'Dumbbell Floor Press', muscle: 'Chest', equip: 'Dumbbell', sets: 3, reps: 15, repRange: '15', rest: 90 },
  { name: 'Dumbbell Squeeze Press', muscle: 'Chest', equip: 'Dumbbell', sets: 3, reps: 15, repRange: '15', rest: 75 },
  { name: 'Dumbbell Fly', muscle: 'Chest', equip: 'Dumbbell', sets: 3, reps: 15, repRange: '15', rest: 75 },
  { name: 'Incline Dumbbell Press', muscle: 'Chest', equip: 'Dumbbell', sets: 3, reps: 12, repRange: '10–12', rest: 90 },
  { name: 'Dumbbell Lateral Raise', muscle: 'Shoulders', equip: 'Dumbbell', sets: 4, reps: 20, repRange: '20', rest: 60 },
  { name: 'Pike Push-up', muscle: 'Shoulders', equip: 'Bodyweight', sets: 2, reps: 10, repRange: '10', rest: 75 },
  { name: 'Dumbbell Overhead Press', muscle: 'Shoulders', equip: 'Dumbbell', sets: 2, reps: 15, repRange: '15', rest: 75 },
  { name: 'Dumbbell Reverse Fly', muscle: 'Shoulders', equip: 'Dumbbell', sets: 4, reps: 15, repRange: '15', rest: 60 },
  { name: 'One-arm Dumbbell Row', muscle: 'Back', equip: 'Dumbbell', sets: 4, reps: 15, repRange: '15', rest: 75, perSide: true },
  { name: 'Dumbbell Shoulder Press', muscle: 'Shoulders', equip: 'Dumbbell', sets: 3, reps: 10, repRange: '8–12', rest: 90 },
  { name: 'Biceps Curl', muscle: 'Biceps', equip: 'Dumbbell', sets: 3, reps: 15, repRange: '15', rest: 60 },
  { name: 'Zottman Curl', muscle: 'Biceps', equip: 'Dumbbell', sets: 3, reps: 12, repRange: '12', rest: 60 },
  { name: 'Concentration Curl', muscle: 'Biceps', equip: 'Dumbbell', sets: 3, reps: 15, repRange: '15', rest: 60 },
  { name: 'Overhead Triceps Extension', muscle: 'Triceps', equip: 'Dumbbell', sets: 3, reps: 15, repRange: '15', rest: 60 },
  { name: 'Goblet Squat', muscle: 'Legs', equip: 'Dumbbell', sets: 3, reps: 15, repRange: '15', rest: 90 },
  { name: 'Dumbbell Romanian Deadlift', muscle: 'Legs', equip: 'Dumbbell', sets: 3, reps: 15, repRange: '15', rest: 90 },
  { name: 'Reverse Lunge', muscle: 'Legs', equip: 'Dumbbell', sets: 2, reps: 12, repRange: '10–12/side', rest: 75, perSide: true },
  { name: 'Calf Raise', muscle: 'Calves', equip: 'Dumbbell', sets: 2, reps: 20, repRange: '20', rest: 45 },
  { name: 'Plank', muscle: 'Core', equip: 'Bodyweight', sets: 3, reps: 45, repRange: '45 วินาที', rest: 45, timed: true },
  { name: 'Side Plank', muscle: 'Core', equip: 'Bodyweight', sets: 2, reps: 40, repRange: '40 วินาที', rest: 45, timed: true, perSide: true },
  { name: 'Bent-over Dumbbell Row', muscle: 'Back', equip: 'Dumbbell', sets: 4, reps: 15, repRange: '15', rest: 75 },
  { name: 'Dumbbell Pullover', muscle: 'Chest', equip: 'Dumbbell', sets: 2, reps: 15, repRange: '12–15', rest: 75 },
  { name: 'Prone Y-T Raise', muscle: 'Shoulders', equip: 'Bodyweight', sets: 3, reps: 10, repRange: '10–12', rest: 60 },
  { name: 'Hammer Curl', muscle: 'Biceps', equip: 'Dumbbell', sets: 3, reps: 15, repRange: '15', rest: 60 },
  { name: 'Close-grip Push-up', muscle: 'Triceps', equip: 'Push-up Board', sets: 3, reps: 12, repRange: '12', rest: 75 },
  { name: 'Bodyweight Squat', muscle: 'Legs', equip: 'Bodyweight', sets: 3, reps: 15, repRange: '12–15', rest: 60 },
  { name: 'Glute Bridge', muscle: 'Glutes', equip: 'Dumbbell', sets: 2, reps: 20, repRange: '20', rest: 60 },
  { name: 'Reverse Crunch', muscle: 'Core', equip: 'Bodyweight', sets: 3, reps: 15, repRange: '12–15', rest: 45 },
]

export const NEW_WEEKLY_PROGRAM = [
  {
    name: 'Upper A (เน้นอก/ไหล่)',
    rest: false,
    items: [
      { name: 'Push-up Board (Green Position)', sets: 3, reps: 15, repRange: '15', rest: 90 },
      { name: 'Dumbbell Floor Press', sets: 3, reps: 15, repRange: '15', rest: 90 },
      { name: 'Dumbbell Lateral Raise', sets: 4, reps: 20, repRange: '20', rest: 60 },
      { name: 'Pike Push-up', sets: 2, reps: 10, repRange: '10', rest: 75 },
      { name: 'One-arm Dumbbell Row', sets: 4, reps: 15, repRange: '15', rest: 75, perSide: true },
      { name: 'Biceps Curl', sets: 3, reps: 15, repRange: '15', rest: 60 },
    ],
  },
  {
    name: 'Lower A',
    rest: false,
    items: [
      { name: 'Goblet Squat', sets: 3, reps: 15, repRange: '15', rest: 90 },
      { name: 'Dumbbell Romanian Deadlift', sets: 3, reps: 15, repRange: '15', rest: 90 },
      { name: 'Calf Raise', sets: 2, reps: 20, repRange: '20', rest: 45 },
      { name: 'Plank', sets: 3, reps: 45, repRange: '45 วินาที', rest: 45, timed: true },
    ],
  },
  { name: 'Rest Day', rest: true, items: [] },
  {
    name: 'Upper B (เน้นไหล่/แขน/อก)',
    rest: false,
    items: [
      { name: 'Feet-elevated Push-up', sets: 3, reps: 12, repRange: '12', rest: 90 },
      { name: 'Dumbbell Squeeze Press', sets: 3, reps: 15, repRange: '15', rest: 75 },
      { name: 'Dumbbell Lateral Raise', sets: 4, reps: 20, repRange: '20', rest: 60 },
      { name: 'Dumbbell Reverse Fly', sets: 4, reps: 15, repRange: '15', rest: 60 },
      { name: 'Bent-over Dumbbell Row', sets: 4, reps: 15, repRange: '15', rest: 75 },
      { name: 'Hammer Curl', sets: 3, reps: 15, repRange: '15', rest: 60 },
      { name: 'Close-grip Push-up', sets: 3, reps: 12, repRange: '12', rest: 75 },
    ],
  },
  { name: 'Rest Day', rest: true, items: [] },
  {
    name: 'Lower B + ไหล่/แขน',
    rest: false,
    items: [
      { name: 'Goblet Squat', sets: 3, reps: 15, repRange: '15', rest: 90 },
      { name: 'Glute Bridge', sets: 2, reps: 20, repRange: '20', rest: 60 },
      { name: 'Calf Raise', sets: 2, reps: 20, repRange: '20', rest: 45 },
      { name: 'Side Plank', sets: 2, reps: 40, repRange: '40 วินาที', rest: 45, timed: true, perSide: true },
      { name: 'Dumbbell Lateral Raise', sets: 2, reps: 20, repRange: '20', rest: 60 },
      { name: 'Zottman Curl', sets: 3, reps: 12, repRange: '12', rest: 60 },
      { name: 'Overhead Triceps Extension', sets: 3, reps: 15, repRange: '15', rest: 60 },
    ],
  },
  { name: 'Rest Day', rest: true, items: [] },
]

/** Ensure all exercises needed by the new program exist without removing user's custom/old exercises */
export function ensureProgramExercises(store) {
  if (!store.exercises) store.exercises = []
  BASE_EXERCISES.forEach(def => {
    const match = store.exercises.find(e =>
      e.name.toLowerCase() === def.name.toLowerCase() ||
      (def.name === 'Glute Bridge' && e.name.toLowerCase() === 'dumbbell glute bridge')
    )
    if (!match) {
      store.exercises.push({ id: uid(), ...def })
    } else {
      // Enrich existing exercise metadata safely without changing its id or user's name
      if (def.perSide && !match.perSide) match.perSide = true
      if (def.timed && !match.timed) match.timed = true
      if (def.repRange && !match.repRange) match.repRange = def.repRange
    }
  })
}

/** Apply the 4-day Lean V-Taper program to store.plan.days while preserving sessions & measures */
export function applyLeanVTaperProgram(store) {
  ensureProgramExercises(store)
  const findEx = (name) => store.exercises.find(e =>
    e.name.toLowerCase() === name.toLowerCase() ||
    (name === 'Glute Bridge' && e.name.toLowerCase() === 'dumbbell glute bridge')
  )
  if (!store.plan) store.plan = {}
  const oldDays = store.plan?.days || []
  store.plan.days = NEW_WEEKLY_PROGRAM.map((day, idx) => ({
    ...(oldDays[idx]?.dbId ? { dbId: oldDays[idx].dbId } : {}),
    name: day.name,
    rest: day.rest,
    items: (day.items || []).map(it => {
      const ex = findEx(it.name)
      if (!ex) return null
      return {
        id: uid(),
        exId: ex.id,
        sets: it.sets,
        reps: it.reps,
        repRange: it.repRange,
        rest: it.rest,
        ...(it.perSide ? { perSide: true } : {}),
        ...(it.timed ? { timed: true } : {}),
      }
    }).filter(Boolean),
  }))
  store.planVersion = 3
}

/** Clean up sets that were accidentally doubled (2x/4x targetSets) by earlier concurrent Supabase syncs */
export function cleanDuplicatedSets(store) {
  let changed = false
  ;(store.sessions || []).forEach(sess => {
    ;(sess.exercises || []).forEach(ex => {
      const tSets = Number(ex.targetSets) || 3
      if (Array.isArray(ex.sets) && ex.sets.length >= tSets * 2 && ex.sets.length % tSets === 0) {
        const firstReps = String(ex.sets[0]?.reps ?? '')
        const blockReps = String(ex.sets[tSets]?.reps ?? '')
        if (firstReps && firstReps === blockReps) {
          ex.sets = ex.sets.slice(0, tSets)
          changed = true
        }
      }
    })
  })
  return changed
}

/** Safe one-time migration that preserves all workout history, measures, and settings */
export function migrateStore(store) {
  if (!store || !store.plan) return false
  let changed = false
  ensureProgramExercises(store)

  const forceLean4V3 = typeof localStorage !== 'undefined' && localStorage.getItem('vtaper.forceLean4.v3') === '1'
  if (!forceLean4V3) {
    applyLeanVTaperProgram(store)
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('vtaper.planV2', '1')
      localStorage.setItem('vtaper.forceLean4.v1', '1')
      localStorage.setItem('vtaper.forceLean4.v2', '1')
      localStorage.setItem('vtaper.forceLean4.v3', '1')
    }
    changed = true
  } else {
    store.planVersion = 4
  }

  const dupCleaned = typeof localStorage !== 'undefined' && localStorage.getItem('vtaper.cleanedDupSets.v1') === '1'
  if (!dupCleaned) {
    if (cleanDuplicatedSets(store)) changed = true
    if (typeof localStorage !== 'undefined') localStorage.setItem('vtaper.cleanedDupSets.v1', '1')
  }

  return changed
}

export function seed() {
  const store = {
    v: 1,
    planVersion: 3,
    exercises: BASE_EXERCISES.map(e => ({ id: uid(), ...e })),
    settings: { start: today() },
    sessions: [],
    measures: [],
    plan: { days: [] },
  }
  applyLeanVTaperProgram(store)
  return store
}
