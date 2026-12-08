import { useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ImagePlus, Lock, Plus, Ruler, Trash2 } from 'lucide-react'
import { useStore, update, usePhotos, setPhotos } from '../lib/store'
import { ChartTip, Modal, PageHead, Seg, toast } from '../components/ui'
import { bmi, bmiBand, compressImage, fmtDate, navyBodyFat, today, uid } from '../lib/util'
import type { BodyEntry } from '../lib/types'
import { bestLifts } from '../lib/derived'
import { EX_BY_ID } from '../data/exercises'

type M = 'waistCm' | 'chestCm' | 'hipCm' | 'armCm' | 'thighCm'
const M_LABEL: Record<M, string> = { waistCm: 'Waist', chestCm: 'Chest', hipCm: 'Hip', armCm: 'Arm', thighCm: 'Thigh' }

export default function Progress() {
  const profile = useStore((s) => s.profile)
  const body = useStore((s) => s.body)
  const workouts = useStore((s) => s.workouts)
  const photos = usePhotos()
  const [logOpen, setLogOpen] = useState(false)
  const [metric, setMetric] = useState<M>('waistCm')

  const rows = useMemo(() => body.map((b) => ({
    date: fmtDate(b.date),
    weight: b.weightKg,
    fat: b.waistCm && b.neckCm ? Math.round(navyBodyFat(profile.gender, profile.heightCm, b.waistCm, b.neckCm, b.hipCm) * 10) / 10 : null,
    waistCm: b.waistCm, chestCm: b.chestCm, hipCm: b.hipCm, armCm: b.armCm, thighCm: b.thighCm,
  })), [body, profile])

  const first = rows[0]
  const last = rows[rows.length - 1]
  const b = bmi(last?.weight ?? profile.weightKg, profile.heightCm)
  const lbm = last?.fat ? last.weight * (1 - last.fat / 100) : null
  const lbmFirst = first?.fat ? first.weight * (1 - first.fat / 100) : null

  const milestones = useMemo(() => {
    const out: { date: string; text: string; hit?: boolean }[] = [{ date: profile.joined, text: `Joined FitCognix ${profile.branchId === 'hbl-vid' ? 'Vidyanagar' : ''}` }]
    const start = body[0]?.weightKg
    let mark = 2
    for (const e of body) {
      if (start && start - e.weightKg >= mark) { out.push({ date: e.date, text: `${mark} kg down`, hit: true }); mark += 2 }
    }
    const best = bestLifts(workouts)
    Object.entries(best).sort((a, b) => b[1].e1rm - a[1].e1rm).slice(0, 2).forEach(([ex, v]) => out.push({ date: v.date, text: `PR · ${EX_BY_ID[ex]?.name} ${v.kg} kg × ${v.reps}` }))
    photos.forEach((p) => out.push({ date: p.date, text: `Photo added · ${p.label}` }))
    return out.sort((a, b) => b.date.localeCompare(a.date))
  }, [body, workouts, photos, profile])

  const addPhoto = async (file: File, label: string) => {
    const dataUrl = await compressImage(file)
    const ok = setPhotos([...photos, { id: uid('ph'), date: today(), label, dataUrl }])
    toast(ok ? 'Photo saved on this device' : 'Storage full — delete an older photo first')
  }
  const before = photos.find((p) => p.label === 'Before') ?? photos[0]
  const after = [...photos].reverse().find((p) => p.label !== 'Before' && p !== before)

  return (
    <div>
      <PageHead eyebrow="Body transformation" title="Progress">
        <button className="btn primary" onClick={() => setLogOpen(true)}><Plus /> Log measurements</button>
      </PageHead>

      <div className="grid g4 mb">
        <div className="card kpi"><span className="eyebrow">Weight</span><span className="v">{last?.weight}<small className="faint" style={{ fontSize: 16 }}> kg</small></span><span className="d up">−{(first.weight - last.weight).toFixed(1)} kg since {fmtDate(body[0].date)}</span></div>
        <div className="card kpi"><span className="eyebrow">BMI</span><span className="v">{b.toFixed(1)}</span><span className="d muted">{bmiBand(b)} · Asian cut-offs</span></div>
        <div className="card kpi"><span className="eyebrow">Body fat · US Navy</span><span className="v">{last?.fat ?? '—'}<small className="faint" style={{ fontSize: 16 }}> %</small></span><span className="d up">{first?.fat && last?.fat ? `−${(first.fat - last.fat).toFixed(1)} pts` : 'add waist + neck'}</span></div>
        <div className="card kpi"><span className="eyebrow">Lean mass</span><span className="v">{lbm ? lbm.toFixed(1) : '—'}<small className="faint" style={{ fontSize: 16 }}> kg</small></span><span className="d muted">{lbm && lbmFirst ? `${lbm - lbmFirst >= 0 ? '+' : ''}${(lbm - lbmFirst).toFixed(1)} kg — muscle kept` : ''}</span></div>
      </div>

      <div className="grid g12">
        <div className="card span-7">
          <div className="card-head"><div className="card-title">Weight vs body fat</div>
            <div className="row small"><span className="row" style={{ gap: 5 }}><span className="dot" style={{ background: 'var(--accent)' }} />kg</span><span className="row" style={{ gap: 5 }}><span className="dot" style={{ background: 'var(--text-2)' }} />% fat</span></div>
          </div>
          <div style={{ height: 420 }}>
            <ResponsiveContainer>
              <LineChart data={rows} margin={{ left: 0, right: 0, top: 6 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="date" tickLine={false} axisLine={false} />
                <YAxis yAxisId="kg" domain={[(v: number) => Math.floor(v - 1), (v: number) => Math.ceil(v + 1)]} allowDecimals={false} tickLine={false} axisLine={false} width={44} />
                <YAxis yAxisId="pct" orientation="right" domain={[(v: number) => Math.floor(v - 1), (v: number) => Math.ceil(v + 1)]} allowDecimals={false} tickLine={false} axisLine={false} width={40} />
                <Tooltip content={<ChartTip />} />
                <Line yAxisId="kg" dataKey="weight" name="Weight kg" stroke="var(--accent)" strokeWidth={2.4} dot={{ r: 2.5, fill: 'var(--accent)' }} />
                <Line yAxisId="pct" dataKey="fat" name="Body fat %" stroke="var(--text-2)" strokeWidth={1.6} strokeDasharray="4 3" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card span-5">
          <div className="card-head"><div className="card-title"><Ruler /> Measurements</div></div>
          <Seg<M> value={metric} onChange={setMetric} options={(Object.keys(M_LABEL) as M[]).map((k) => ({ v: k, label: M_LABEL[k] }))} />
          <div style={{ height: 160 }} className="mt-s">
            <ResponsiveContainer>
              <LineChart data={rows} margin={{ left: 0, right: 6, top: 8 }}>
                <XAxis dataKey="date" hide />
                <YAxis domain={[(v: number) => Math.floor(v - 1), (v: number) => Math.ceil(v + 1)]} allowDecimals={false} tickLine={false} axisLine={false} width={44} />
                <Tooltip content={<ChartTip unit=" cm" />} />
                <Line dataKey={metric} name={M_LABEL[metric]} stroke="var(--text)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <table className="table">
            <thead><tr><th>cm</th><th className="r">Start</th><th className="r">Now</th><th className="r">Δ</th></tr></thead>
            <tbody>
              {(Object.keys(M_LABEL) as M[]).map((k) => {
                const a = first?.[k] ?? 0, z = last?.[k] ?? 0
                return <tr key={k}><td>{M_LABEL[k]}</td><td className="r faint">{a || '—'}</td><td className="r">{z || '—'}</td><td className={`r ${z - a < 0 ? 'up' : 'muted'}`}>{a && z ? (z - a > 0 ? '+' : '') + (z - a).toFixed(1) : ''}</td></tr>
              })}
            </tbody>
          </table>
        </div>

        <div className="card span-7">
          <div className="card-head">
            <div className="card-title"><Lock /> Before / after · private</div>
            <span className="small faint">Stored only on this device</span>
          </div>
          <div className="grid g2">
            {[{ p: before, label: 'Before' }, { p: after, label: 'Now' }].map(({ p, label }) => (
              <label key={label} className="photo-slot" style={{ cursor: 'pointer' }}>
                <span className="tag cap">{label}{p ? ` · ${fmtDate(p.date)}` : ''}</span>
                {p ? <img src={p.dataUrl} alt={label} /> : <span className="stack" style={{ alignItems: 'center' }}><ImagePlus /><span className="small">Add {label.toLowerCase()} photo</span></span>}
                <input type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && addPhoto(e.target.files[0], label === 'Now' ? 'Progress' : 'Before')} />
              </label>
            ))}
          </div>
          {photos.length > 0 && (
            <div className="row wrap mt" style={{ gap: 8 }}>
              {photos.map((p) => (
                <div key={p.id} style={{ position: 'relative', width: 64 }}>
                  <img src={p.dataUrl} alt={p.label} style={{ width: 64, height: 84, objectFit: 'cover', borderRadius: 6 }} />
                  <button className="btn sm icon" style={{ position: 'absolute', top: 2, right: 2, height: 22, width: 22 }} aria-label="Delete photo" onClick={() => setPhotos(photos.filter((x) => x.id !== p.id))}><Trash2 size={12} /></button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card span-5">
          <div className="card-title mb">Timeline</div>
          <div className="timeline">
            {milestones.slice(0, 8).map((m, n) => (
              <div key={n} className={m.hit ? 'hit' : ''}>
                <div className="small faint">{fmtDate(m.date, { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                <div className="h3">{m.text}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <LogModal open={logOpen} onClose={() => setLogOpen(false)} last={body[body.length - 1]} />
    </div>
  )
}

function LogModal({ open, onClose, last }: { open: boolean; onClose: () => void; last?: BodyEntry }) {
  const gender = useStore((s) => s.profile.gender)
  const height = useStore((s) => s.profile.heightCm)
  const [f, setF] = useState<BodyEntry>({ date: today(), weightKg: last?.weightKg ?? 70, waistCm: last?.waistCm, neckCm: last?.neckCm, hipCm: last?.hipCm, chestCm: last?.chestCm, armCm: last?.armCm, thighCm: last?.thighCm })
  const fields: [keyof BodyEntry, string][] = [['weightKg', 'Weight (kg)'], ['waistCm', 'Waist at navel (cm)'], ['neckCm', 'Neck (cm)'], ['hipCm', 'Hip (cm)'], ['chestCm', 'Chest (cm)'], ['armCm', 'Arm (cm)'], ['thighCm', 'Thigh (cm)']]
  const bf = f.waistCm && f.neckCm ? navyBodyFat(gender, height, f.waistCm, f.neckCm, f.hipCm) : NaN
  return (
    <Modal open={open} onClose={onClose} title="Log measurements">
      <div className="grid g2">
        {fields.map(([k, label]) => (
          <label className="field" key={k}><span className="label">{label}</span>
            <input className="input" type="number" step="0.1" value={(f[k] as number) ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value ? +e.target.value : undefined })} />
          </label>
        ))}
        <div className="kpi" style={{ justifyContent: 'flex-end' }}><span className="faint small">Body fat (Navy)</span><span className="v" style={{ fontSize: 28 }}>{Number.isFinite(bf) ? bf.toFixed(1) + '%' : '—'}</span></div>
      </div>
      <button className="btn primary block mt" onClick={() => {
        update((s) => {
          s.body = s.body.filter((x) => x.date !== f.date).concat(f).sort((a, b) => a.date.localeCompare(b.date))
          s.profile.weightKg = f.weightKg
        })
        toast('Measurements saved'); onClose()
      }}>Save</button>
    </Modal>
  )
}
