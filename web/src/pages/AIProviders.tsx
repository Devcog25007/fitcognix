import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, Download, ExternalLink, Eye, EyeOff, GripVertical, KeyRound, Loader2, RotateCcw, Server, Upload, Zap } from 'lucide-react'
import { exportConfig, importConfig, resetConfig, setConfig, useAIConfig, type ProviderConfig, type ProviderStatus } from '../ai/config'
import { PROVIDER_BY_ID, type ProviderDef, type Task } from '../ai/providers'
import { candidates, testProvider } from '../ai/router'
import { Modal, PageHead, Switch, toast } from '../components/ui'
import { downloadText } from '../lib/util'

const STATUS: Record<ProviderStatus, { label: string; cls: string }> = {
  unknown: { label: 'Not tested', cls: '' },
  ok: { label: 'OK', cls: 'ok' },
  rate_limited: { label: 'Rate-limited', cls: 'warn' },
  no_credits: { label: 'Out of credits', cls: 'bad' },
  auth: { label: 'Key rejected', cls: 'bad' },
  error: { label: 'Error', cls: 'bad' },
  unreachable: { label: 'Unreachable', cls: 'bad' },
  server_only: { label: 'Server only', cls: '' },
}
const TIER: Record<ProviderDef['tier'], string> = { free: 'Free · no key', 'free-tier': 'Free tier', paid: 'Paid', local: 'Local', self: 'Self-hosted' }

function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(id) }, [ms])
  return now
}

function StatusTag({ def, pc, now }: { def: ProviderDef; pc: ProviderConfig; now: number }) {
  if (!def.browser) return <span className="tag"><Server size={11} /> Server only</span>
  if (def.needsKey && !pc.apiKey) return <span className="tag">No key</span>
  const s = STATUS[pc.status]
  const cool = pc.cooldownUntil && pc.cooldownUntil > now ? Math.ceil((pc.cooldownUntil - now) / 1000) : 0
  return (
    <span className={`tag ${s.cls}`} title={pc.lastError}>
      {s.label}{cool ? ` · retry in ${cool > 90 ? Math.ceil(cool / 60) + 'm' : cool + 's'}` : ''}{pc.status === 'ok' && pc.latencyMs ? ` · ${(pc.latencyMs / 1000).toFixed(1)}s` : ''}
    </span>
  )
}

function ProviderRow({ id, index, total, onDrag }: { id: string; index: number; total: number; onDrag: { start: (i: number) => void; over: (i: number) => void; drop: () => void; dragging: number | null; overIdx: number | null } }) {
  const cfg = useAIConfig()
  const def = PROVIDER_BY_ID[id]
  const pc = cfg.providers[id]
  const now = useNow()
  const [open, setOpen] = useState(false)
  const [show, setShow] = useState(false)
  const [testing, setTesting] = useState(false)
  const patch = (p: Partial<ProviderConfig>) => setConfig((c) => { Object.assign(c.providers[id], p) })
  const move = (dir: -1 | 1) => setConfig((c) => { const j = index + dir; [c.order[index], c.order[j]] = [c.order[j], c.order[index]] })

  const test = async () => {
    setTesting(true)
    try {
      const r = await testProvider(id)
      toast(`${def.name} answered in ${((r.attempts[0]?.ms ?? 0) / 1000).toFixed(1)}s`)
    } catch {
      toast(`${def.name}: ${STATUS[cfg.providers[id].status]?.label ?? 'failed'}`)
    } finally {
      setTesting(false)
    }
  }

  return (
    <div
      className={`provider-row ${onDrag.dragging === index ? 'dragging' : ''} ${onDrag.overIdx === index && onDrag.dragging !== index ? 'over' : ''}`}
      draggable
      onDragStart={() => onDrag.start(index)}
      onDragOver={(e) => { e.preventDefault(); onDrag.over(index) }}
      onDrop={onDrag.drop}
      onDragEnd={onDrag.drop}
      style={{ opacity: pc.enabled || open ? 1 : 0.72 }}
    >
      <span className="grip" title="Drag to reorder"><GripVertical size={18} /></span>
      <span className="prio">{index + 1}</span>
      <div style={{ minWidth: 0 }}>
        <div className="row wrap" style={{ gap: 8 }}>
          <span className="h3" style={{ fontSize: 15 }}>{def.name}</span>
          <span className="tag">{TIER[def.tier]}</span>
          <StatusTag def={def} pc={pc} now={now} />
        </div>
        <div className="small faint" style={{ marginTop: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{pc.model || 'set a model'} · {def.freeNote}</div>
      </div>
      <div className="row" style={{ gap: 6 }}>
        <button className="btn ghost sm icon" disabled={index === 0} onClick={() => move(-1)} aria-label="Move up"><ArrowUp /></button>
        <button className="btn ghost sm icon" disabled={index === total - 1} onClick={() => move(1)} aria-label="Move down"><ArrowDown /></button>
        <button className="btn sm" disabled={testing || !def.browser || (def.needsKey && !pc.apiKey)} onClick={test}>{testing ? <Loader2 className="spin" /> : <Zap />} Test</button>
        <Switch on={pc.enabled} onChange={(v) => patch({ enabled: v })} label={`Enable ${def.name}`} />
        <button className="btn ghost sm icon" onClick={() => setOpen(!open)} aria-label="Details"><ChevronDown style={{ transform: open ? 'rotate(180deg)' : undefined, transition: 'transform .2s' }} /></button>
      </div>
      {open && (
        <div className="provider-detail">
          {def.needsKey && (
            <label className="field"><span className="label">API key</span>
              <div className="row" style={{ gap: 4 }}>
                <input className="input" type={show ? 'text' : 'password'} autoComplete="off" spellCheck={false} placeholder={def.id === 'github' ? 'github_pat_…' : 'Paste key'} value={pc.apiKey}
                  onChange={(e) => patch({ apiKey: e.target.value.trim(), status: def.browser ? 'unknown' : 'server_only', cooldownUntil: undefined, lastError: undefined })} />
                <button className="btn icon" onClick={() => setShow(!show)} aria-label="Show key">{show ? <EyeOff /> : <Eye />}</button>
              </div>
            </label>
          )}
          <label className="field"><span className="label">Model</span>
            <input className="input" list={`models-${id}`} value={pc.model} onChange={(e) => patch({ model: e.target.value, status: def.browser ? 'unknown' : 'server_only', cooldownUntil: undefined })} placeholder="model id" />
            <datalist id={`models-${id}`}>{def.models.map((m) => <option key={m} value={m} />)}</datalist>
          </label>
          {def.fields?.includes('baseUrl') && (
            <label className="field"><span className="label">Base URL</span><input className="input" value={pc.baseUrl ?? ''} placeholder="https://host/v1" onChange={(e) => patch({ baseUrl: e.target.value.trim() })} /></label>
          )}
          {def.fields?.includes('accountId') && (
            <label className="field"><span className="label">Account ID</span><input className="input" value={pc.accountId ?? ''} onChange={(e) => patch({ accountId: e.target.value.trim() })} /></label>
          )}
          <div className="field" style={{ justifyContent: 'flex-end' }}>
            {def.keyUrl && <a className="btn ghost sm" href={def.keyUrl} target="_blank" rel="noreferrer"><KeyRound /> Get a key <ExternalLink /></a>}
          </div>
          <div className="small" style={{ gridColumn: '1 / -1', color: 'var(--text-2)' }}>
            {def.freeNote}
            {def.visionModels.length > 0 && <> · Vision: {def.visionModels.slice(0, 2).join(', ')}</>}
            {!def.browser && <div className="note mt-s"><Server />This API does not allow browser calls (no CORS headers). Put the key in the server’s .env and enable “FitCognix server” here — the server gateway calls it.</div>}
            {pc.lastError && <div className="note bad mt-s" style={{ wordBreak: 'break-word' }}>{pc.lastError}</div>}
          </div>
        </div>
      )}
    </div>
  )
}

export default function AIProviders() {
  const cfg = useAIConfig()
  const [drag, setDrag] = useState<number | null>(null)
  const [over, setOver] = useState<number | null>(null)
  const [exp, setExp] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const chain = candidates('chat')
  const visionChain = candidates('vision')

  const dragApi = {
    dragging: drag, overIdx: over,
    start: (i: number) => setDrag(i),
    over: (i: number) => setOver(i),
    drop: () => {
      if (drag !== null && over !== null && drag !== over) {
        setConfig((c) => { const [x] = c.order.splice(drag, 1); c.order.splice(over, 0, x) })
      }
      setDrag(null); setOver(null)
    },
  }

  const routeOptions = (task: Task) => cfg.order.filter((id) => PROVIDER_BY_ID[id].browser && (task !== 'vision' || PROVIDER_BY_ID[id].visionModels.length || id === 'custom'))

  return (
    <div>
      <PageHead eyebrow="Settings" title="AI providers">
        <button className="btn" onClick={() => fileRef.current?.click()}><Upload /> Import</button>
        <button className="btn" onClick={() => setExp(true)}><Download /> Export</button>
        <button className="btn ghost" onClick={() => { if (confirm('Reset all provider settings and keys?')) { resetConfig(); toast('Providers reset') } }}><RotateCcw /> Reset</button>
        <input ref={fileRef} type="file" accept="application/json" hidden onChange={async (e) => {
          const f = e.target.files?.[0]
          if (!f) return
          try { importConfig(await f.text()); toast('Configuration imported') } catch (err) { toast((err as Error).message) }
          e.target.value = ''
        }} />
      </PageHead>

      <div className="grid g12 mb">
        <div className="card span-8">
          <div className="card-title mb">How routing works</div>
          <p className="muted" style={{ maxWidth: 680 }}>
            Every coach request walks this list top to bottom. A provider that returns 401/402/403/429, a quota message, a 5xx or times out is put on cool-down and the next one answers — the member never sees the switch. When credits run out on one key, add another provider or drag a different one to the top. No redeploy needed.
          </p>
          <div className="row wrap mt" style={{ gap: 6 }}>
            <span className="small faint" style={{ marginRight: 4 }}>Live chat chain:</span>
            {chain.length ? chain.map((id, n) => <span key={id} className="row" style={{ gap: 6 }}><span className={`chip ${n === 0 ? 'on' : ''}`}>{PROVIDER_BY_ID[id].name}</span>{n < chain.length - 1 && <span className="faint">→</span>}</span>) : <span className="tag bad">No provider ready</span>}
            {cfg.offlineFallback && <><span className="faint">→</span><span className="chip">Offline rules</span></>}
          </div>
          <div className="row wrap mt-s" style={{ gap: 6 }}>
            <span className="small faint" style={{ marginRight: 4 }}>Vision (food photos):</span>
            {visionChain.length ? visionChain.map((id) => <span key={id} className="chip">{PROVIDER_BY_ID[id].name}</span>) : <span className="small faint">enable Gemini, OpenRouter, Mistral, OpenAI or Anthropic</span>}
          </div>
        </div>
        <div className="card span-4">
          <div className="card-title mb">Routing options</div>
          <div className="stack">
            {(['chat', 'plan', 'vision'] as Task[]).map((task) => (
              <label key={task} className="row between"><span className="small" style={{ textTransform: 'capitalize' }}>{task === 'plan' ? 'Plans & analysis' : task === 'vision' ? 'Food photo' : 'Chat'}</span>
                <select className="select" style={{ width: 170, height: 32 }} value={cfg.route[task]} onChange={(e) => setConfig((c) => { c.route[task] = e.target.value })}>
                  <option value="auto">Priority order</option>
                  {routeOptions(task).map((id) => <option key={id} value={id}>Prefer {PROVIDER_BY_ID[id].name}</option>)}
                </select>
              </label>
            ))}
            <label className="row between"><span className="small">Timeout per provider</span>
              <select className="select" style={{ width: 170, height: 32 }} value={cfg.timeoutMs} onChange={(e) => setConfig((c) => { c.timeoutMs = +e.target.value })}>
                {[10000, 20000, 30000, 45000, 60000].map((v) => <option key={v} value={v}>{v / 1000} s</option>)}
              </select>
            </label>
            <div className="row between"><span className="small">Offline rule-based fallback</span><Switch on={cfg.offlineFallback} onChange={(v) => setConfig((c) => { c.offlineFallback = v })} /></div>
          </div>
        </div>
      </div>

      <div className="card flush">
        {cfg.order.map((id, i) => <ProviderRow key={id} id={id} index={i} total={cfg.order.length} onDrag={dragApi} />)}
      </div>

      <div className="note mt"><KeyRound /><div>Keys are kept only in this browser’s local storage for the prototype. In production the keys live in the NestJS server’s environment and the app calls <code>/api/ai/complete</code>; members never see a key.</div></div>

      <div className="card flush mt">
        <div className="card-head" style={{ padding: '16px 18px 0' }}><div className="card-title">Recent calls</div><button className="btn ghost sm" onClick={() => setConfig((c) => { c.log = [] })}>Clear</button></div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Time</th><th>Task</th><th>Provider</th><th>Model</th><th>Result</th><th className="r">Latency</th></tr></thead>
            <tbody>
              {cfg.log.slice().reverse().slice(0, 15).map((l, n) => (
                <tr key={n}>
                  <td className="faint">{new Date(l.ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</td>
                  <td>{l.task}</td>
                  <td><b style={{ fontWeight: 600 }}>{PROVIDER_BY_ID[l.provider]?.name ?? l.provider}</b></td>
                  <td className="muted small">{l.model}</td>
                  <td><span className={`tag ${STATUS[l.status].cls}`}>{l.ok ? 'answered' : STATUS[l.status].label}</span>{l.error && <span className="small faint" style={{ marginLeft: 6 }}>{l.error.slice(0, 60)}</span>}</td>
                  <td className="r">{(l.ms / 1000).toFixed(2)} s</td>
                </tr>
              ))}
              {!cfg.log.length && <tr><td colSpan={6} className="empty">No calls yet. Ask the coach something or press Test.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={exp} onClose={() => setExp(false)} title="Export configuration">
        <p className="muted">A JSON file with provider order, models and routing. Use it to move the setup to another device or keep a backup.</p>
        <div className="row mt">
          <button className="btn" onClick={() => { downloadText('fitcognix-ai-providers.json', exportConfig(false), 'application/json'); setExp(false) }}>Without keys</button>
          <button className="btn primary" onClick={() => { downloadText('fitcognix-ai-providers.with-keys.json', exportConfig(true), 'application/json'); setExp(false) }}>Include keys</button>
        </div>
        <p className="small faint mt-s">A file with keys is a secret. Don’t share it on WhatsApp or email.</p>
      </Modal>
    </div>
  )
}
