import { useState, useEffect } from 'react'
import { useStore } from '../hooks/useStore'

export default function Settings() {
  const { S, toast, reset, importData, syncNow, reload } = useStore()
  const [jsonText, setJsonText] = useState(() => JSON.stringify(S, null, 2))
  const [isEditing, setIsEditing] = useState(false)

  useEffect(() => {
    if (!isEditing) {
      setJsonText(JSON.stringify(S, null, 2))
    }
  }, [S, isEditing])

  const handleCopy = () => {
    try {
      navigator.clipboard.writeText(JSON.stringify(S, null, 2))
      toast('คัดลอกข้อมูลสำรองแล้ว ✓')
    } catch {
      toast('กรุณาคัดลอกข้อมูลจากช่องข้อความด้านล่างด้วยตนเอง', true)
    }
  }

  const handleImport = () => {
    try {
      const d = JSON.parse(jsonText)
      if (!d || !d.plan || !d.exercises || !d.sessions) throw 0
      if (confirm('ยืนยันแทนที่ข้อมูลปัจจุบันทั้งหมดด้วยข้อมูลชุดใหม่?')) {
        setIsEditing(false)
        importData(d)
        toast('กู้คืนข้อมูลสำเร็จ ✓')
      }
    } catch {
      toast('รูปแบบข้อมูลไม่ถูกต้อง กรุณาตรวจสอบโค้ด JSON อีกครั้ง', true)
    }
  }

  const handleReset = () => {
    if (confirm('คำเตือน: คุณต้องการลบข้อมูลการฝึกทั้งหมดและรีเซ็ตเป็นค่าเริ่มต้นใช่หรือไม่?')) {
      setIsEditing(false)
      reset()
      toast('รีเซ็ตเป็นค่าเริ่มต้นเรียบร้อย ✓')
    }
  }

  return (
    <>
      <div style={{ marginBottom: 20 }}>
        <h1>⚙️ Settings & Backup</h1>
        <p className="mut" style={{ margin: 0, fontSize: 14 }}>
          จัดการข้อมูล สำรองและกู้คืนประวัติการฝึกของคุณ
        </p>
      </div>

      <div className="card" style={{ borderLeft: '4px solid var(--g)' }}>
        <div className="sp" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h3 style={{ margin: '0 0 4px' }}>☁️ สถานะการเชื่อมต่อ Supabase Cloud</h3>
            <p className="mut" style={{ margin: 0, fontSize: 13 }}>
              บันทึกข้อมูลในเครื่อง (Local Storage) + ออโต้ซิงค์ขึ้น Supabase Cloud อัตโนมัติ
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="b s p" onClick={syncNow}>
              ☁️ ซิงค์ขึ้น Supabase เดี๋ยวนี้
            </button>
            <button className="b s" onClick={() => { setIsEditing(false); reload() }}>
              🔄 ดึงข้อมูลจากคลาวด์
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: 6 }}>📦 สำรองและกู้คืนข้อมูล (Backup & Restore)</h3>
        <p className="mut" style={{ fontSize: 13, marginBottom: 14 }}>
          คัดลอกข้อความด้านล่างเก็บไว้ใน Note หรือไฟล์ เพื่อนำไปกู้คืนในเครื่องอื่นหรือเวลาเปลี่ยนเบราว์เซอร์
        </p>
        
        <textarea
          id="bk"
          rows="7"
          value={jsonText}
          onFocus={() => setIsEditing(true)}
          onBlur={() => setIsEditing(false)}
          onChange={e => { setIsEditing(true); setJsonText(e.target.value) }}
          style={{ fontFamily: 'monospace', fontSize: 12, padding: 12 }}
        />

        <div className="sp" style={{ marginTop: 14, flexWrap: 'wrap', gap: 10 }}>
          <div className="row" style={{ margin: 0 }}>
            <button className="b" onClick={handleCopy}>📋 คัดลอกข้อมูลสำรอง</button>
            <button className="b p" onClick={handleImport}>📥 กู้คืนจากข้อความ</button>
          </div>
          <button className="b d" onClick={handleReset}>⚠️ รีเซ็ตข้อมูลทั้งหมด</button>
        </div>
      </div>
    </>
  )
}
