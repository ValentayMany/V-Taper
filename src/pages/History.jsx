import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../hooks/useStore'
import { Badge } from '../components/Calendar'

const MU = ['Chest', 'Shoulders', 'Back', 'Biceps', 'Triceps', 'Legs', 'Glutes', 'Calves', 'Core']
const PAGE_SIZE = 5

export default function History() {
  const { S, toast } = useStore()
  const navigate = useNavigate()
  const [filterDate, setFilterDate] = useState('')
  const [filterMuscle, setFilterMuscle] = useState('')
  const [expandedEx, setExpandedEx] = useState({})
  const [page, setPage] = useState(1)

  const toggleExpand = (key) => setExpandedEx(prev => ({ ...prev, [key]: !prev[key] }))

  const sessions = [...S.sessions]
    .sort((a, b) => a.date < b.date ? 1 : -1)
    .filter(s => (!filterDate || s.date === filterDate) && (!filterMuscle || (s.exercises || []).some(e => e.muscle === filterMuscle)))

  const totalPages = Math.max(1, Math.ceil(sessions.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const visibleSessions = sessions.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const goPage = (p) => {
    setPage(p)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const clearFilters = () => { setFilterDate(''); setFilterMuscle(''); setPage(1) }

  // Summary stats for filtered sessions
  const workoutSessions = sessions.filter(s => s.status !== 'rest')
  const totalSetsCount = workoutSessions.reduce((acc, s) =>
    acc + (s.exercises || []).reduce((ea, e) => ea + (e.sets || []).filter(st => +st.reps > 0).length, 0), 0
  )
  const totalRepsCount = workoutSessions.reduce((acc, s) =>
    acc + (s.exercises || []).reduce((ea, e) => ea + (e.sets || []).reduce((sa, st) => sa + (+st.reps || 0), 0), 0), 0
  )

  const handleExportExcel = () => {
    if (!sessions || sessions.length === 0) {
      toast('ยังไม่มีประวัติการฝึกสำหรับส่งออก', true)
      return
    }

    const headers = [
      'วันที่ (Date)',
      'โปรแกรม (Program)',
      'สถานะ (Status)',
      'ท่าออกกำลังกาย (Exercise)',
      'กลุ่มกล้ามเนื้อ (Muscle)',
      'เซ็ตที่ (Set)',
      'จำนวนครั้ง/วินาที (Reps/Sec)',
      'ซ้าย (Left)',
      'ขวา (Right)',
      'เสร็จสิ้น (Done)',
      'น้ำหนัก (kg)',
      'พัก (วินาที)',
      'ระดับความเหนื่อย (RPE 1-10)',
      'โน้ตท่าฝึก',
      'โน้ตประจำวัน',
    ]

    const statusMap = {
      completed: 'ฝึกสำเร็จ',
      in_progress: 'กำลังฝึก',
      partial: 'กำลังฝึก',
      rest: 'วันพัก',
      skipped: 'ไม่ได้ฝึก',
    }

    const rows = [headers]

    sessions.forEach(s => {
      const dateStr = s.date || ''
      const dayName = s.dayName || ''
      const statusStr = statusMap[s.status] || s.status || ''
      const sessionNote = s.note || ''

      const filteredExercises = (s.exercises || []).filter(
        e => !filterMuscle || e.muscle === filterMuscle
      )

      if (!filteredExercises || filteredExercises.length === 0) {
        rows.push([
          dateStr,
          dayName,
          statusStr,
          '-',
          '-',
          '-',
          '-',
          '-',
          '-',
          '-',
          '-',
          '-',
          '-',
          '-',
          sessionNote,
        ])
        return
      }

      filteredExercises.forEach(e => {
        const exName = e.name || ''
        const muscle = e.muscle || ''
        const exNote = e.note || ''
        const validSets = (e.sets || []).filter(st => st.reps !== '' && st.reps != null && +st.reps > 0)

        if (validSets.length === 0) {
          rows.push([
            dateStr,
            dayName,
            statusStr,
            exName,
            muscle,
            '1',
            '-',
            '-',
            '-',
            '-',
            '-',
            e.rest || '-',
            '-',
            exNote,
            sessionNote,
          ])
        } else {
          validSets.forEach((st, idx) => {
            rows.push([
              dateStr,
              dayName,
              statusStr,
              exName,
              muscle,
              idx + 1,
              st.reps ?? '-',
              st.repsLeft !== '' && st.repsLeft != null ? st.repsLeft : '-',
              st.repsRight !== '' && st.repsRight != null ? st.repsRight : '-',
              st.done ? '✓' : '-',
              st.kg !== '' && st.kg != null ? st.kg : '0',
              st.rest || e.rest || '-',
              st.rpe || '-',
              exNote,
              sessionNote,
            ])
          })
        }
      })
    })

    const csvContent = '\uFEFF' + rows.map(r => r.map(c => {
      const str = String(c == null ? '' : c).replace(/"/g, '""')
      return `"${str}"`
    }).join(',')).join('\r\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `vtaper-workout-history-${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)

    toast('ดาวน์โหลดไฟล์ Excel เรียบร้อยแล้ว ✓')
  }

  return (
    <>
      <div style={{ marginBottom: 20 }}>
        <h1>📜 Workout History</h1>
        <p className="mut" style={{ margin: 0, fontSize: 14 }}>
          ประวัติการฝึกซ้อมทั้งหมด บันทึกสถิติ และการพัฒนาของคุณ
        </p>
      </div>

      <div className="card" style={{ padding: 14 }}>
        <div className="sp" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div className="row" style={{ margin: 0, gap: 8, flex: 1, minWidth: 220 }}>
            <input
              type="date"
              value={filterDate}
              onChange={e => { setFilterDate(e.target.value); setPage(1) }}
              style={{ fontWeight: 500, flex: 1, minWidth: 130 }}
            />
            <select value={filterMuscle} onChange={e => { setFilterMuscle(e.target.value); setPage(1) }} style={{ flex: 1, minWidth: 130 }}>
              <option value="">ทุกกลุ่มกล้ามเนื้อ</option>
              {MU.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
            {(filterDate || filterMuscle) && (
              <button className="b s" onClick={clearFilters}>✕ ล้าง</button>
            )}
          </div>

          <button
            className="b s p"
            onClick={handleExportExcel}
            title="ดาวน์โหลดประวัติการฝึกเป็นไฟล์ Excel (.csv)"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            📊 ส่งออก Excel
          </button>
        </div>
      </div>

      {/* Compact Summary Strip */}
      {sessions.length > 0 && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 10,
          marginBottom: 16
        }}>
          <div className="st" style={{ padding: '12px 10px', textAlign: 'center' }}>
            <b style={{ fontSize: 22 }}>{workoutSessions.length}</b>
            <span style={{ fontSize: 12 }}>วันที่ฝึก</span>
          </div>
          <div className="st" style={{ padding: '12px 10px', textAlign: 'center' }}>
            <b style={{ fontSize: 22 }}>{totalSetsCount}</b>
            <span style={{ fontSize: 12 }}>เซ็ตรวม</span>
          </div>
          <div className="st" style={{ padding: '12px 10px', textAlign: 'center' }}>
            <b style={{ fontSize: 22 }}>{totalRepsCount.toLocaleString()}</b>
            <span style={{ fontSize: 12 }}>ครั้งรวม</span>
          </div>
        </div>
      )}

      {sessions.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '36px 16px' }}>
          <div style={{ fontSize: 36, marginBottom: 10 }}>🏋️‍♂️</div>
          <b style={{ fontSize: 16 }}>ยังไม่พบประวัติการฝึก</b>
          <p className="mut" style={{ margin: '6px 0 0' }}>เริ่มฝึกซ้อมวันนี้เพื่อเริ่มบันทึกประวัติความคืบหน้าแรกของคุณ</p>
        </div>
      ) : (
        <>
          {visibleSessions.map(s => {
          const exercises = (s.exercises || []).filter(e => !filterMuscle || e.muscle === filterMuscle)
          const sessSets = exercises.reduce((acc, e) => acc + (e.sets || []).filter(x => +x.reps > 0).length, 0)
          const sessReps = exercises.reduce((acc, e) => acc + (e.sets || []).reduce((sa, x) => sa + (+x.reps || 0), 0), 0)

          return (
            <div key={s.id} className="card">
              <div className="sp" style={{ borderBottom: '1px solid var(--ln)', paddingBottom: 10, marginBottom: 12, gap: 8 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <b style={{ fontSize: 16 }}>{s.date}</b>
                    <span className="mut" style={{ fontSize: 13 }}>{s.dayName}</span>
                  </div>
                  {s.status !== 'rest' && sessSets > 0 && (
                    <div className="mut" style={{ fontSize: 12, marginTop: 2 }}>
                      รวม {exercises.length} ท่า · {sessSets} เซ็ต · {sessReps} ครั้ง
                    </div>
                  )}
                </div>
                <Badge status={s.status === 'in_progress' ? 'partial' : s.status} />
              </div>

              {s.status === 'rest' ? (
                <div style={{ padding: '8px 0', color: 'var(--b)', fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>🛌</span> วันพักฟื้นฟูกล้ามเนื้อ
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {exercises.map((e, i) => {
                    const validSets = (e.sets || []).filter(x => +x.reps > 0)
                    const exKey = `${s.id}-${i}`
                    const isExpanded = !!expandedEx[exKey]

                    const normKg = (x) => (x.kg !== '' && x.kg != null && +x.kg > 0) ? String(x.kg) : 'BW'
                    const firstReps = validSets[0]?.reps
                    const firstKg = validSets[0] ? normKg(validSets[0]) : 'BW'
                    const allSameReps = validSets.length > 0 && validSets.every(x => String(x.reps) === String(firstReps))
                    const allSameKg = validSets.length > 0 && validSets.every(x => normKg(x) === firstKg)
                    const exTotalReps = validSets.reduce((sum, x) => sum + (+x.reps || 0), 0)

                    const isTimed = !!(e.timed || e.name?.toLowerCase().includes('plank'))
                    const unit = isTimed ? 'วิ' : 'ครั้ง'
                    const formatRep = (x) => (x.repsLeft != null && x.repsRight != null && (x.repsLeft !== '' || x.repsRight !== ''))
                      ? `L${x.repsLeft || 0}/R${x.repsRight || 0}`
                      : x.reps

                    return (
                      <div key={i} className="ex-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6, padding: '10px 12px' }}>
                        <div className="sp" style={{ width: '100%', gap: 8 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', minWidth: 0 }}>
                            <span style={{ fontWeight: 600, fontSize: 14.5 }}>{e.name}</span>
                            {validSets.length > 0 && allSameKg && (
                              <span style={{
                                fontSize: 11,
                                fontWeight: 700,
                                color: firstKg === 'BW' ? 'var(--mt)' : 'var(--g-bright)',
                                background: 'var(--c)',
                                border: '1px solid var(--ln)',
                                padding: '1px 7px',
                                borderRadius: 99
                              }}>
                                {firstKg === 'BW' ? 'BW' : `${firstKg} kg`}
                              </span>
                            )}
                          </div>
                          <span className="bd" style={{ background: 'var(--c)', fontSize: 11, flexShrink: 0 }}>{e.muscle}</span>
                        </div>

                        {validSets.length > 0 ? (
                          allSameReps && allSameKg && validSets.length > 1 && !isExpanded ? (
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', flexWrap: 'wrap', gap: 8 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                <span style={{
                                  fontSize: 12.5,
                                  fontWeight: 700,
                                  background: 'rgba(16, 185, 129, 0.12)',
                                  border: '1px solid rgba(16, 185, 129, 0.25)',
                                  color: 'var(--g-bright)',
                                  borderRadius: 'var(--radius-sm)',
                                  padding: '3px 9px'
                                }}>
                                  {validSets.length} เซ็ต × {firstReps} {unit}
                                </span>
                                <span className="mut" style={{ fontSize: 12 }}>
                                  รวม {exTotalReps} {unit}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleExpand(exKey)}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  color: 'var(--mt)',
                                  fontSize: 11.5,
                                  cursor: 'pointer',
                                  padding: '2px 4px',
                                  textDecoration: 'underline'
                                }}
                              >
                                ดูรายเซ็ต ▾
                              </button>
                            </div>
                          ) : (
                            <div style={{ width: '100%' }}>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                                {validSets.map((x, j) => {
                                  const kgLabel = normKg(x)
                                  return (
                                    <span
                                      key={j}
                                      style={{
                                        fontSize: 12,
                                        background: 'var(--c)',
                                        border: '1px solid var(--ln)',
                                        borderRadius: 'var(--radius-sm)',
                                        padding: '3px 8px',
                                        color: 'var(--tx)',
                                        fontVariantNumeric: 'tabular-nums'
                                      }}
                                    >
                                      <b style={{ color: 'var(--g-bright)' }}>S{j + 1}:</b> {formatRep(x)}{isTimed ? 'วิ' : ''}
                                      {!allSameKg && (kgLabel === 'BW' ? ' (BW)' : ` × ${kgLabel}kg`)}
                                      {x.rpe ? <span className="mut"> · RPE {x.rpe}</span> : null}
                                    </span>
                                  )
                                })}
                              </div>
                              {isExpanded && (
                                <button
                                  type="button"
                                  onClick={() => toggleExpand(exKey)}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    color: 'var(--mt)',
                                    fontSize: 11.5,
                                    cursor: 'pointer',
                                    padding: '4px 0 0',
                                    textDecoration: 'underline'
                                  }}
                                >
                                  ย่อรายเซ็ต ▴
                                </button>
                              )}
                            </div>
                          )
                        ) : (
                          <div className="mut" style={{ fontSize: 12.5 }}>— ยังไม่ได้บันทึกเซ็ต</div>
                        )}

                        {e.note && (
                          <div className="mut" style={{ fontSize: 12 }}>
                            📝 {e.note}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}

              {s.note && (
                <div style={{ marginTop: 12, padding: '8px 12px', background: 'var(--c2)', borderRadius: 'var(--radius-sm)', fontSize: 13 }}>
                  💬 <span className="mut">{s.note}</span>
                </div>
              )}

              <div className="row" style={{ marginTop: 14 }}>
                <button className="b s" onClick={() => navigate(`/daily/${s.date}`)}>
                  ✏️ ดูรายละเอียด / แก้ไข
                </button>
              </div>
            </div>
          )
        })}

          {totalPages > 1 && (
            <div className="card" style={{ padding: '12px 14px' }}>
              <div className="sp" style={{ gap: 8, flexWrap: 'wrap' }}>
                <button
                  className="b s"
                  disabled={safePage <= 1}
                  onClick={() => goPage(safePage - 1)}
                  style={{ opacity: safePage <= 1 ? 0.45 : 1 }}
                >
                  ‹ ก่อนหน้า
                </button>
                <span className="mut" style={{ fontSize: 13, fontWeight: 600 }}>
                  หน้า <b style={{ color: 'var(--g-bright)' }}>{safePage}</b> / {totalPages} · ทั้งหมด {sessions.length} วัน
                </span>
                <button
                  className="b s"
                  disabled={safePage >= totalPages}
                  onClick={() => goPage(safePage + 1)}
                  style={{ opacity: safePage >= totalPages ? 0.45 : 1 }}
                >
                  ถัดไป ›
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </>
  )
}
