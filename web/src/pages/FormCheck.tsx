import { useEffect, useRef, useState } from 'react'
import { Camera, CameraOff, Info, Loader2, RotateCcw } from 'lucide-react'
import { PageHead, Seg } from '../components/ui'

const MP_VERSION = '0.10.14'
const MP_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}`
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'

type Mode = 'squat' | 'pushup'
type P = { x: number; y: number; visibility?: number }

const EDGES: [number, number][] = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]]

function angle(a: P, b: P, c: P) {
  const ab = Math.atan2(a.y - b.y, a.x - b.x)
  const cb = Math.atan2(c.y - b.y, c.x - b.x)
  let deg = Math.abs(((ab - cb) * 180) / Math.PI)
  if (deg > 180) deg = 360 - deg
  return deg
}

const side = (lm: P[], l: number, r: number) => ((lm[l].visibility ?? 1) >= (lm[r].visibility ?? 1) ? lm[l] : lm[r])

export default function FormCheck() {
  const [mode, setMode] = useState<Mode>('squat')
  const [status, setStatus] = useState<'idle' | 'loading' | 'running' | 'error'>('idle')
  const [error, setError] = useState('')
  const [reps, setReps] = useState(0)
  const [cue, setCue] = useState('Stand side-on to the camera, full body in frame.')
  const [angleNow, setAngleNow] = useState<number | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const landmarkerRef = useRef<any>(null)
  const rafRef = useRef(0)
  const phase = useRef<'up' | 'down'>('up')
  const minAngle = useRef(180)
  const modeRef = useRef(mode)
  modeRef.current = mode

  const stop = () => {
    cancelAnimationFrame(rafRef.current)
    const v = videoRef.current
    ;(v?.srcObject as MediaStream | null)?.getTracks().forEach((t) => t.stop())
    if (v) v.srcObject = null
    setStatus('idle')
  }
  useEffect(() => stop, [])
  useEffect(() => { setReps(0); phase.current = 'up'; minAngle.current = 180 }, [mode])

  const start = async () => {
    setStatus('loading'); setError('')
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser cannot open the camera.')
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 }, audio: false })
      const v = videoRef.current!
      v.srcObject = stream
      await v.play()
      if (!landmarkerRef.current) {
        const vision: any = await import(/* @vite-ignore */ `${MP_BASE}/vision_bundle.mjs`)
        const files = await vision.FilesetResolver.forVisionTasks(`${MP_BASE}/wasm`)
        landmarkerRef.current = await vision.PoseLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: MODEL, delegate: 'GPU' }, runningMode: 'VIDEO', numPoses: 1,
        })
      }
      setStatus('running')
      loop()
    } catch (e) {
      setError((e as Error).message || 'Could not start')
      setStatus('error')
    }
  }

  const loop = () => {
    const v = videoRef.current
    const c = canvasRef.current
    const lmk = landmarkerRef.current
    if (!v || !c || !lmk) return
    if (v.readyState >= 2) {
      c.width = v.videoWidth
      c.height = v.videoHeight
      const ctx = c.getContext('2d')!
      ctx.clearRect(0, 0, c.width, c.height)
      const res = lmk.detectForVideo(v, performance.now())
      const lm: P[] | undefined = res?.landmarks?.[0]
      if (lm) {
        ctx.strokeStyle = '#D4FF3A'
        ctx.lineWidth = 4
        for (const [a, b] of EDGES) {
          ctx.beginPath(); ctx.moveTo(lm[a].x * c.width, lm[a].y * c.height); ctx.lineTo(lm[b].x * c.width, lm[b].y * c.height); ctx.stroke()
        }
        ctx.fillStyle = '#ffffff'
        for (const i of [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) { ctx.beginPath(); ctx.arc(lm[i].x * c.width, lm[i].y * c.height, 5, 0, Math.PI * 2); ctx.fill() }
        analyse(lm)
      }
    }
    rafRef.current = requestAnimationFrame(loop)
  }

  const analyse = (lm: P[]) => {
    const sh = side(lm, 11, 12), hip = side(lm, 23, 24), knee = side(lm, 25, 26), ank = side(lm, 27, 28), el = side(lm, 13, 14), wr = side(lm, 15, 16)
    if (modeRef.current === 'squat') {
      const k = angle(hip, knee, ank)
      const torso = Math.abs((Math.atan2(sh.x - hip.x, hip.y - sh.y) * 180) / Math.PI)
      setAngleNow(Math.round(k))
      minAngle.current = Math.min(minAngle.current, k)
      if (phase.current === 'up' && k < 100) phase.current = 'down'
      if (phase.current === 'down' && k > 160) {
        phase.current = 'up'
        setReps((r) => r + 1)
        setCue(minAngle.current > 95 ? 'Rep counted — sit a little deeper next one.' : torso > 50 ? 'Good depth. Keep the chest prouder.' : 'Clean rep. Brace and go again.')
        minAngle.current = 180
      } else if (phase.current === 'up' && k < 140 && k > 110) setCue('Keep going — hips below knees.')
    } else {
      const e = angle(sh, el, wr)
      const line = angle(sh, hip, ank)
      setAngleNow(Math.round(e))
      minAngle.current = Math.min(minAngle.current, e)
      if (phase.current === 'up' && e < 95) phase.current = 'down'
      if (phase.current === 'down' && e > 155) {
        phase.current = 'up'
        setReps((r) => r + 1)
        setCue(line < 155 ? 'Rep counted — hips are sagging, squeeze glutes.' : minAngle.current > 90 ? 'Rep counted — lower your chest a bit more.' : 'Strong rep. Body in one line.')
        minAngle.current = 180
      }
    }
  }

  return (
    <div>
      <PageHead eyebrow="Preview · runs on this device" title="Form check">
        <Seg<Mode> value={mode} onChange={setMode} options={[{ v: 'squat', label: 'Squat' }, { v: 'pushup', label: 'Push-up' }]} />
      </PageHead>
      <div className="grid g12">
        <div className="span-8">
          <div className="cam-stage">
            <video ref={videoRef} playsInline muted />
            <canvas ref={canvasRef} />
            {status !== 'running' && (
              <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: '#f2f1ec', textAlign: 'center', padding: 20 }}>
                {status === 'loading' ? <div><Loader2 className="spin" /><div className="mt-s">Loading pose model (~6 MB)…</div></div>
                  : status === 'error' ? <div><CameraOff /><div className="mt-s" style={{ maxWidth: 360 }}>{error}</div><div className="small mt-s" style={{ color: '#9a9992' }}>Form check needs camera permission and WebGL. Logging still works without it.</div></div>
                  : <button className="btn primary lg" onClick={start}><Camera /> Start camera</button>}
              </div>
            )}
            {status === 'running' && (
              <div className="cam-hud">
                <div className="num">{reps}</div>
                <div style={{ fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.1em', fontSize: 12 }}>{mode === 'squat' ? 'Squats' : 'Push-ups'}</div>
              </div>
            )}
          </div>
          {status === 'running' && <div className="row mt"><button className="btn" onClick={stop}><CameraOff /> Stop</button><button className="btn ghost" onClick={() => setReps(0)}><RotateCcw /> Reset count</button></div>}
        </div>
        <div className="span-4 stack">
          <div className="card">
            <div className="card-title mb">Live feedback</div>
            <div className="h3" style={{ fontSize: 18, lineHeight: 1.35 }}>{cue}</div>
            <div className="grid g2 mt">
              <div className="kpi"><span className="faint small">Reps</span><span className="v">{reps}</span></div>
              <div className="kpi"><span className="faint small">{mode === 'squat' ? 'Knee' : 'Elbow'} angle</span><span className="v">{angleNow ?? '—'}°</span></div>
            </div>
          </div>
          <div className="note"><Info /><div>
            <b>How to set up.</b> Phone at hip height, 2–3 m away, side-on. Good light, full body visible. Video never leaves the device — the pose model runs in the browser (MediaPipe Pose Landmarker).
          </div></div>
          <div className="note warn"><Info /><div>This is a counting and cueing aid, not an injury assessment. Stop if anything hurts and tell your trainer.</div></div>
        </div>
      </div>
    </div>
  )
}
