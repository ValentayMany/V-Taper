import { useState } from 'react'
import { useStore } from '../hooks/useStore'
import { uid, today, dow } from '../services/db'
import { applyLeanVTaperProgram } from '../services/seedData'

const DN = ['วันจันทร์ (Monday)', 'วันอังคาร (Tuesday)', 'วันพุธ (Wednesday)', 'วันพฤหัสบดี (Thursday)', 'วันศุกร์ (Friday)', 'วันเสาร์ (Saturday)', 'วันอาทิตย์ (Sunday)']

export default function Schedule() {
  const { S, update, toast } = useStore()
  const todayIdx = dow(today())
  const [openDays, setOpenDays] = useState(() => ({ [todayIdx]: true }))
  const exById = (id) => S.exercises.find(e => e.id === id)

  const toggleDay = (d) => {
    setOpenDays(prev => ({ ...prev, [d]: !prev[d] }))
  }

  const allExpanded = S.plan.days.every((_, idx) => !!openDays[idx])
  const toggleAllDays = () => {
    if (allExpanded) {
      setOpenDays({})
    } else {
      const next = {}
      S.plan.days.forEach((_, idx) => { next[idx] = true })
      setOpenDays(next)
    }
  }

  const handleRestToggle = (d, checked) => {
    update(s => { s.plan.days[d].rest = checked }, true)
  }

  const handleNameChange = (d, val) => {
    update(s => { s.plan.days[d].name = val.trim() || DN[d] }, true)
  }

  const handleItemChange = (d, i, field, val) => {
    const v = +val
    const R = { sets: [1, 20], reps: [1, 300], rest: [0, 900] }[field]
    if (!(v >= R[0] && v <= R[1])) { toast('ค่าไม่ถูกต้อง', true); return }
    update(s => { s.plan.days[d].items[i][field] = v }, true)
  }

  const handleMove = (d, i, dir) => {
    const j = i + dir
    const items = S.plan.days[d].items
    if (j < 0 || j >= items.length) return
    update(s => {
      const a = s.plan.days[d].items;
      [a[i], a[j]] = [a[j], a[i]]
    }, true)
  }

  const handleRemove = (d, i) => {
    update(s => { s.plan.days[d].items.splice(i, 1) }, true)
  }

  const handleAdd = (d) => {
    const sel = document.getElementById('pa' + d)
    if (!sel) return
    const e = exById(sel.value)
    if (!e) return
    update(s => {
      s.plan.days[d].items.push({ id: uid(), exId: e.id, sets: e.sets, reps: e.reps, rest: e.rest })
    }, true)
  }

  const applyStandardPlan = () => {
    if (!confirm('ยืนยันตั้งค่าเป็น "โปรแกรม Lean V-Taper 4 วัน (Upper / Lower)"?\n(ประวัติการฝึกเดิมของคุณจะไม่หาย)')) return
    update(s => {
      applyLeanVTaperProgram(s)
    })
    toast('อัปเดตเป็นโปรแกรม Lean V-Taper 4 วันเรียบร้อย ✓')
  }

  const detectActiveProgram = () => {
    const days = S.plan?.days || []
    const mon = days[0]?.name || ''
    const tue = days[1]?.name || ''
    if (mon.includes('Upper A (เน้นอก/ไหล่)') && tue.includes('Lower A')) return 'lean4'
    return 'custom'
  }
  const activeProgram = detectActiveProgram()
  const activeLabel = activeProgram === 'lean4'
    ? '✨ โปรแกรม Lean V-Taper 4 วัน (หลัก)'
    : '🛠️ กำหนดเอง (Custom)'

  const buildScheduleExportText = () => {
    const muscleVolume = {}
    let workoutDaysCount = 0
    let totalSetsWeek = 0

    const dayBlocks = S.plan.days.map((day, idx) => {
      if (day.rest) {
        return `### ${DN[idx]}\n- **สถานะ:** วันพักฟื้นฟู (${day.name || 'Rest Day'})`
      }
      workoutDaysCount++
      const lines = (day.items || []).map((item, n) => {
        const ex = exById(item.exId)
        const name = ex?.name || 'ไม่ระบุชื่อท่า'
        const muscle = ex?.muscle || '-'
        const equip = ex?.equip || '-'
        const sets = Number(item.sets) || 0
        totalSetsWeek += sets
        if (muscle && muscle !== '-') {
          muscleVolume[muscle] = (muscleVolume[muscle] || 0) + sets
        }
        const isTimed = !!(item.timed || ex?.timed || name.toLowerCase().includes('plank'))
        const repLabel = item.repRange || `${item.reps} ${isTimed ? 'วินาที' : 'ครั้ง'}`
        return `  ${n + 1}. **${name}** (${muscle} | ${equip}) — ${sets} เซ็ต × ${repLabel} · พัก ${item.rest} วินาที`
      })
      return `### ${DN[idx]} — ${day.name}\n${lines.length > 0 ? lines.join('\n') : '  - (ยังไม่มีท่าฝึก)'}`
    })

    const volumeLines = Object.entries(muscleVolume)
      .sort((a, b) => b[1] - a[1])
      .map(([m, s]) => `- **${m}:** ${s} เซ็ต/สัปดาห์`)

    return [
      `# ตารางฝึกประจำสัปดาห์ (My Lean V-Taper Tracker)`,
      `- **บริบทอุปกรณ์:** ฝึกที่บ้าน (ดัมเบลข้างละ 5 kg + บอร์ดวิดพื้น)`,
      `- **วันฝึก:** ${workoutDaysCount} วัน/สัปดาห์ (พัก ${7 - workoutDaysCount} วัน) · **ปริมาณรวม:** ${totalSetsWeek} เซ็ต/สัปดาห์`,
      ``,
      `## ปริมาณเซ็ตต่อกลุ่มกล้ามเนื้อ (Weekly Volume)`,
      volumeLines.length > 0 ? volumeLines.join('\n') : '- ยังไม่มีข้อมูล',
      ``,
      `## รายละเอียดตารางฝึก 7 วัน`,
      dayBlocks.join('\n\n'),
      ``,
      `---`,
      `ช่วยวิเคราะห์ตารางฝึกนี้ให้หน่อยครับว่า:`,
      `1. ปริมาณเซ็ตต่อกลุ่มกล้ามเนื้อและความถี่ต่อสัปดาห์เหมาะสมไหม (เทียบกับอุปกรณ์ดัมเบล 5 kg + บอร์ดวิดพื้น)?`,
      `2. จุดไหนควรเพิ่ม/ลด หรือจัดลำดับท่าใหม่เพื่อเน้นหุ่น V-Taper (ไหล่กว้าง อกชัด เอวคอด)?`,
    ].join('\n')
  }

  const handleCopyScheduleForAI = async () => {
    const text = buildScheduleExportText()
    try {
      await navigator.clipboard.writeText(text)
      toast('คัดลอกตารางสำหรับส่งให้ AI เรียบร้อยแล้ว ✓')
    } catch {
      const ta = document.createElement('textarea')
      ta.value = text
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
      toast('คัดลอกตารางสำหรับส่งให้ AI เรียบร้อยแล้ว ✓')
    }
  }

  const handleDownloadSchedule = () => {
    const text = buildScheduleExportText()
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `vtaper-schedule-${new Date().toISOString().slice(0, 10)}.md`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    toast('ดาวน์โหลดไฟล์ตารางฝึก (.md) เรียบร้อยแล้ว ✓')
  }

  return (
    <>
      <div className="sp" style={{ marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ marginBottom: 6 }}>🗓 Workout Schedule</h1>
          <p className="mut" style={{ margin: 0, fontSize: 14 }}>
            กำหนดตารางฝึกประจำสัปดาห์ (การแก้ไขตารางจะไม่กระทบประวัติการฝึกเดิมที่เคยบันทึกไว้)
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            className="b s p"
            onClick={handleCopyScheduleForAI}
            title="คัดลอกตารางฝึกพร้อมสรุป Volume เพื่อวางส่งให้ AI วิเคราะห์"
          >
            📋 คัดลอกให้ AI วิเคราะห์
          </button>
          <button
            className="b s"
            onClick={handleDownloadSchedule}
            title="ดาวน์โหลดตารางฝึกเป็นไฟล์ Markdown (.md)"
          >
            📥 Export ไฟล์
          </button>
        </div>
      </div>

      <div className="card" style={{
        background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(6, 78, 59, 0.2))',
        border: '1px solid var(--g2)',
        marginBottom: 20
      }}>
        <div className="sp" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <b style={{ fontSize: 16, color: 'var(--g)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>🎯</span> เทมเพลตโปรแกรมฝึก
              </b>
              <span className="bd" style={{
                background: activeProgram === 'custom' ? 'rgba(56, 189, 248, 0.16)' : 'rgba(16, 185, 129, 0.18)',
                color: activeProgram === 'custom' ? '#38bdf8' : 'var(--g-bright)',
                border: activeProgram === 'custom' ? '1px solid rgba(56, 189, 248, 0.35)' : '1px solid rgba(16, 185, 129, 0.35)',
                fontSize: 11.5,
                fontWeight: 700
              }}>
                ● กำลังใช้: {activeLabel}
              </span>
            </div>
            <p className="mut" style={{ margin: '5px 0 0', fontSize: 13 }}>
              คลิกเพื่อรีเซ็ตกลับเป็นโปรแกรมหลักได้ในคลิกเดียว (ไม่กระทบประวัติการฝึกเดิม)
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              className={`b ${activeProgram === 'lean4' ? 'p' : 's'}`}
              onClick={applyStandardPlan}
              style={{ fontSize: 13 }}
            >
              ✨ โปรแกรม Lean V-Taper 4 วัน (หลัก){activeProgram === 'lean4' ? ' ✓' : ''}
            </button>
          </div>
        </div>
      </div>

      <div className="sp" style={{ marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
        <span className="mut" style={{ fontSize: 13 }}>
          แตะแต่ละวันเพื่อเปิดแก้ไข (วันนี้ถูกเปิดไว้ให้อัตโนมัติ)
        </span>
        <button className="b s" onClick={toggleAllDays} style={{ fontSize: 12, padding: '6px 10px', minHeight: 32 }}>
          {allExpanded ? '▴ พับทุกวัน' : '▾ กางทุกวัน'}
        </button>
      </div>

      {S.plan.days.map((day, d) => {
        const isOpen = !!openDays[d]
        const isToday = d === todayIdx
        return (
          <div
            key={d}
            className="card"
            style={{
              borderLeft: day.rest ? '4px solid var(--b)' : '4px solid var(--g)',
              padding: isOpen ? undefined : '14px 16px',
              marginBottom: 12,
            }}
          >
            <div
              className="plan-day-header"
              onClick={() => toggleDay(d)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleDay(d) } }}
            >
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <b style={{ fontSize: 15.5 }}>{DN[d]}</b>
                  {isToday && (
                    <span className="bd" style={{ fontSize: 11, background: 'rgba(16, 185, 129, 0.16)', color: 'var(--g-bright)', border: '1px solid rgba(16, 185, 129, 0.35)' }}>
                      วันนี้
                    </span>
                  )}
                  {day.rest ? (
                    <span className="bd rest" style={{ fontSize: 11 }}>วันพัก</span>
                  ) : (
                    <span className="mut" style={{ fontSize: 12 }}>
                      · {(day.items || []).length} ท่า
                    </span>
                  )}
                </div>
                {!isOpen && !day.rest && day.name && (
                  <div className="mut" style={{ fontSize: 13, marginTop: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {day.name}
                  </div>
                )}
              </div>

              <span className="mut" style={{ fontSize: 14, flexShrink: 0, paddingLeft: 8 }}>
                {isOpen ? '▴' : '▾'}
              </span>
            </div>

            {isOpen && (
              <div style={{ marginTop: 12 }}>
                <div className="plan-day-meta">
                  <input
                    value={day.name}
                    onChange={e => handleNameChange(d, e.target.value)}
                    placeholder="ชื่อโปรแกรม เช่น Pull Day, Chest & Triceps"
                    style={{ flex: 1, minWidth: 0, fontWeight: 600 }}
                  />
                  <label style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', flexShrink: 0 }}>
                    <input
                      type="checkbox"
                      checked={day.rest}
                      onChange={e => handleRestToggle(d, e.target.checked)}
                      style={{ width: 16, height: 16, accentColor: 'var(--g)' }}
                    />
                    <span style={{ fontSize: 13 }}>วันพัก</span>
                  </label>
                </div>

                {!day.rest && (
                  <>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {day.items.map((item, i) => {
                        const e = exById(item.exId)
                        const isTimed = !!(item.timed || e?.timed || e?.name?.toLowerCase().includes('plank'))
                        return (
                          <div key={item.id || i} className="plan-ex-card">
                            <div className="plan-ex-top">
                              <div className="plan-ex-title">
                                <span>{e?.name || '(ลบแล้ว)'}</span>
                                {e?.muscle && (
                                  <span className="mut" style={{ fontSize: 12, marginLeft: 6, fontWeight: 400 }}>
                                    ({e.muscle})
                                  </span>
                                )}
                              </div>
                              <div className="plan-ex-actions">
                                <button
                                  className="b s"
                                  onClick={() => handleMove(d, i, -1)}
                                  disabled={i === 0}
                                  title="เลื่อนขึ้น"
                                >
                                  ↑
                                </button>
                                <button
                                  className="b s"
                                  onClick={() => handleMove(d, i, 1)}
                                  disabled={i === day.items.length - 1}
                                  title="เลื่อนลง"
                                >
                                  ↓
                                </button>
                                <button
                                  className="b s d"
                                  onClick={() => handleRemove(d, i)}
                                  title="ลบออก"
                                >
                                  ✕
                                </button>
                              </div>
                            </div>

                            <div className="plan-ex-inputs">
                              <label className="plan-ex-field">
                                <span>เซ็ต</span>
                                <input
                                  className="n"
                                  type="number"
                                  value={item.sets}
                                  onChange={ev => handleItemChange(d, i, 'sets', ev.target.value)}
                                />
                              </label>
                              <label className="plan-ex-field">
                                <span>{isTimed ? 'วินาที' : 'ครั้ง'}</span>
                                <input
                                  className="n"
                                  type="number"
                                  value={item.reps}
                                  onChange={ev => handleItemChange(d, i, 'reps', ev.target.value)}
                                />
                              </label>
                              <label className="plan-ex-field">
                                <span>พัก (วิ)</span>
                                <input
                                  className="n"
                                  type="number"
                                  value={item.rest}
                                  onChange={ev => handleItemChange(d, i, 'rest', ev.target.value)}
                                />
                              </label>
                            </div>
                          </div>
                        )
                      })}
                    </div>

                    <div className="plan-add-row">
                      <select id={'pa' + d} style={{ flex: 1, minWidth: 0 }}>
                        {S.exercises.map(e => (
                          <option key={e.id} value={e.id}>{e.name} ({e.muscle})</option>
                        ))}
                      </select>
                      <button className="b s p" onClick={() => handleAdd(d)}>+ เพิ่มท่า</button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )
      })}
    </>
  )
}
