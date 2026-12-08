import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Building2, Check, CreditCard, FileText, Landmark, Loader2, Pause, Play, Printer, ShieldCheck, Smartphone } from 'lucide-react'
import { useStore, update } from '../lib/store'
import { Modal, PageHead, toast } from '../components/ui'
import { BRANCHES, PLANS, PLAN_BY_ID } from '../data/seed'
import type { Payment, Plan } from '../lib/types'
import { addDays, daysBetween, fmtDate, iso, rupees, today, uid } from '../lib/util'

const FREEZE_DAYS: Record<string, number> = { m1: 0, m3: 7, m6: 15, m12: 30 }
const GSTIN = '29AAJFF4821K1ZP'

function MemberCard() {
  const profile = useStore((s) => s.profile)
  const ms = useStore((s) => s.membership)
  const [qr, setQr] = useState('')
  useEffect(() => {
    QRCode.toDataURL(`FCX:${profile.memberCode}:${ms.end}`, { margin: 0, width: 220, color: { dark: '#0b0b0c', light: '#ffffff' } }).then(setQr)
  }, [profile.memberCode, ms.end])
  const branch = BRANCHES.find((b) => b.id === profile.branchId)
  return (
    <div className="member-card">
      <div className="row between" style={{ position: 'relative' }}>
        <div className="brand-name" style={{ fontSize: 20 }}>FitCognix</div>
      </div>
      <div style={{ marginTop: 'auto', position: 'relative' }} className="row between">
        <div>
          <div style={{ fontSize: 11, letterSpacing: '.14em', textTransform: 'uppercase', color: '#9a9992' }}>{PLAN_BY_ID[ms.planId].name} member</div>
          <div className="display" style={{ fontSize: 30, marginTop: 4 }}>{profile.name}</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, letterSpacing: '.08em', color: '#c9c8c1', marginTop: 4 }}>{profile.memberCode}</div>
          <div style={{ fontSize: 12, color: '#9a9992', marginTop: 8 }}>{branch?.name}, {branch?.city} · valid till {fmtDate(ms.end, { day: 'numeric', month: 'short', year: 'numeric' })}</div>
        </div>
        {qr && <img className="qr" src={qr} alt="Membership QR code for check-in" />}
      </div>
    </div>
  )
}

function Checkout({ plan, onClose }: { plan: Plan | null; onClose: () => void }) {
  const profile = useStore((s) => s.profile)
  const [method, setMethod] = useState<'upi' | 'card' | 'nb'>('upi')
  const [stage, setStage] = useState<'choose' | 'paying' | 'done'>('choose')
  const [ref, setRef] = useState('')
  useEffect(() => { if (plan) { setStage('choose'); setMethod('upi') } }, [plan])
  if (!plan) return null
  const pay = () => {
    setStage('paying')
    const orderId = `order_${Math.random().toString(36).slice(2, 16)}`
    const payId = `pay_${Math.random().toString(36).slice(2, 16)}`
    setTimeout(() => {
      update((s) => {
        const n = s.payments.length + 420
        const p: Payment = {
          id: uid('p'), date: today(), planId: plan.id, amount: plan.price,
          method: method === 'upi' ? 'UPI · success@razorpay' : method === 'card' ? 'Card · Visa ···· 1111' : 'Netbanking · HDFC',
          ref: payId, status: 'paid', invoiceNo: `FCX/HBL/25-26/${String(n).padStart(4, '0')}`,
        }
        s.payments.unshift(p)
        if (plan.kind === 'pt') s.membership.ptLeft += plan.sessions ?? 0
        else {
          const base = s.membership.end > today() ? s.membership.end : today()
          s.membership = { ...s.membership, planId: plan.id, end: iso(addDays(base, plan.months * 30)), status: 'active' }
        }
      })
      setRef(`${orderId} · ${payId}`)
      setStage('done')
    }, 1600)
  }
  return (
    <Modal open onClose={onClose} title="Checkout">
      <div className="note warn" style={{ marginBottom: 14 }}><ShieldCheck /><div><b>Demo checkout.</b> Simulates Razorpay test mode. No real payment is taken. Production creates the order on the server and verifies the webhook signature.</div></div>
      {stage === 'choose' && (
        <>
          <div className="row between"><div><div className="h3">{plan.name}</div><div className="small faint">{profile.name} · {profile.phone}</div></div><div className="num" style={{ fontSize: 30 }}>{rupees(plan.price)}</div></div>
          <div className="small faint">Incl. 18% GST ({rupees(plan.price - plan.price / 1.18)})</div>
          <div className="stack mt">
            {([['upi', 'UPI', 'GPay, PhonePe, Paytm, BHIM', Smartphone], ['card', 'Card', 'Visa, Mastercard, RuPay', CreditCard], ['nb', 'Netbanking', 'All major Indian banks', Landmark]] as const).map(([id, label, sub, Icon]) => (
              <button key={id} className={`goal-opt ${method === id ? 'on' : ''}`} style={{ flexDirection: 'row', alignItems: 'center' }} onClick={() => setMethod(id)}>
                <Icon /><div style={{ textAlign: 'left' }}><div className="h3">{label}</div><div className="small faint">{sub}</div></div>
                {method === id && <Check style={{ marginLeft: 'auto' }} />}
              </button>
            ))}
          </div>
          <button className="btn primary lg block mt" onClick={pay}>Pay {rupees(plan.price)}</button>
          <div className="small faint mt-s" style={{ textAlign: 'center' }}>Secured by Razorpay · test mode</div>
        </>
      )}
      {stage === 'paying' && <div className="empty"><Loader2 className="spin" /><div className="mt-s">Waiting for payment confirmation…</div></div>}
      {stage === 'done' && (
        <div className="stack" style={{ alignItems: 'center', textAlign: 'center' }}>
          <div className="avatar lg" style={{ background: 'var(--volt)', color: 'var(--volt-ink)', border: 0 }}><Check /></div>
          <div className="h2">Payment received</div>
          <div className="small faint" style={{ wordBreak: 'break-all' }}>{ref}</div>
          <button className="btn primary block mt" onClick={onClose}>Done</button>
        </div>
      )}
    </Modal>
  )
}

function Invoice({ p, onClose }: { p: Payment | null; onClose: () => void }) {
  const profile = useStore((s) => s.profile)
  if (!p) return null
  const plan = PLAN_BY_ID[p.planId]
  const taxable = p.amount / 1.18
  const half = (p.amount - taxable) / 2
  return (
    <Modal open onClose={onClose} title="Tax invoice" wide>
      <div style={{ border: '1px solid var(--line-strong)', borderRadius: 8, padding: 20 }}>
        <div className="row between wrap">
          <div>
            <div className="brand-name">FitCognix</div>
            <div className="small muted">FitCognix Fitness LLP · 2nd floor, Vidyanagar Main Rd, Hubballi 580021, Karnataka</div>
            <div className="small muted">GSTIN {GSTIN} · demo</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="eyebrow">Invoice</div>
            <div className="h3">{p.invoiceNo}</div>
            <div className="small muted">{fmtDate(p.date, { day: 'numeric', month: 'short', year: 'numeric' })}</div>
          </div>
        </div>
        <div className="divider" />
        <div className="small"><span className="faint">Billed to</span><br /><b>{profile.name}</b> · {profile.phone} · {profile.memberCode}<br />Place of supply: Karnataka (29)</div>
        <table className="table mt">
          <thead><tr><th>Description</th><th>SAC</th><th className="r">Taxable value</th></tr></thead>
          <tbody>
            <tr><td>{plan.name} {plan.kind === 'pt' ? 'personal training' : 'membership'}</td><td>999723</td><td className="r">{(Math.round(taxable * 100) / 100).toFixed(2)}</td></tr>
            <tr><td className="faint">CGST 9%</td><td /><td className="r">{half.toFixed(2)}</td></tr>
            <tr><td className="faint">SGST 9%</td><td /><td className="r">{half.toFixed(2)}</td></tr>
            <tr><td><b>Total</b></td><td /><td className="r"><b>{rupees(p.amount)}</b></td></tr>
          </tbody>
        </table>
        <div className="small faint mt">Paid via {p.method} · {p.ref}</div>
      </div>
      <button className="btn mt" onClick={() => window.print()}><Printer /> Print / save PDF</button>
    </Modal>
  )
}

export default function Membership() {
  const ms = useStore((s) => s.membership)
  const payments = useStore((s) => s.payments)
  const [buy, setBuy] = useState<Plan | null>(null)
  const [inv, setInv] = useState<Payment | null>(null)
  const [freeze, setFreeze] = useState(false)
  const [fDays, setFDays] = useState(7)
  const left = daysBetween(today(), ms.end)
  const allowance = FREEZE_DAYS[ms.planId] ?? 0

  return (
    <div>
      <PageHead eyebrow="Plans & payments" title="Membership" />
      <div className="grid g12">
        <div className="span-6"><MemberCard /><p className="small faint mt-s">Show this QR at the front desk scanner to check in.</p></div>
        <div className="card span-6">
          <div className="card-title mb">Status</div>
          <div className="grid g2">
            <div className="kpi"><span className="faint small">Plan</span><span className="v" style={{ fontSize: 28 }}>{PLAN_BY_ID[ms.planId].name}</span></div>
            <div className="kpi"><span className="faint small">Days left</span><span className="v" style={{ fontSize: 28, color: left < 20 ? 'var(--warn)' : undefined }}>{left}</span></div>
            <div className="kpi"><span className="faint small">PT credits</span><span className="v" style={{ fontSize: 28 }}>{ms.ptLeft}</span></div>
            <div className="kpi"><span className="faint small">State</span><span><span className={`tag ${ms.status === 'active' ? 'ok' : 'warn'}`}>{ms.status}</span></span></div>
          </div>
          <div className="divider" />
          {ms.status === 'frozen' ? (
            <div className="row between"><span className="small">Frozen from {fmtDate(ms.frozenFrom!)} for {ms.frozenDays} days. End date moved to {fmtDate(ms.end)}.</span>
              <button className="btn" onClick={() => { update((s) => { s.membership.status = 'active' }); toast('Membership resumed') }}><Play /> Resume</button></div>
          ) : (
            <div className="row between"><span className="small muted">{allowance ? `Your plan allows a ${allowance}-day freeze (travel, illness, exams).` : 'Monthly plans cannot be frozen.'}</span>
              <button className="btn" disabled={!allowance} onClick={() => setFreeze(true)}><Pause /> Freeze</button></div>
          )}
        </div>

        <div className="span-12">
          <div className="h2 mb mt">Renew or upgrade</div>
          <div className="grid g3">
            {PLANS.map((p) => {
              const perMonth = p.kind === 'membership' ? Math.round(p.price / p.months) : null
              return (
                <div key={p.id} className="card" style={p.id === 'm12' ? { borderColor: 'var(--text)' } : undefined}>
                  <div className="row between"><span className="eyebrow">{p.kind === 'pt' ? 'Personal training' : `${p.months} month${p.months > 1 ? 's' : ''}`}</span>{p.id === 'm12' && <span className="tag volt">Best value</span>}</div>
                  <div className="h2 mt-s">{p.name}</div>
                  <div className="num mt-s" style={{ fontSize: 40, lineHeight: 1 }}>{rupees(p.price)}</div>
                  <div className="small faint">{perMonth ? `${rupees(perMonth)}/month · incl. GST` : `${rupees(Math.round(p.price / (p.sessions ?? 1)))}/session · incl. GST`}</div>
                  <ul style={{ margin: '12px 0 14px', paddingLeft: 18, color: 'var(--text-2)' }}>{p.perks.map((x) => <li key={x}>{x}</li>)}</ul>
                  <button className={`btn block ${p.id === 'm12' ? 'primary' : ''}`} onClick={() => setBuy(p)}>{p.kind === 'pt' ? 'Add PT pack' : ms.planId === p.id ? 'Renew' : 'Choose'}</button>
                </div>
              )
            })}
          </div>
        </div>

        <div className="card flush span-12">
          <div className="card-head" style={{ padding: '16px 18px 0' }}><div className="card-title"><FileText /> Payment history</div></div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Date</th><th>Item</th><th>Method</th><th>Razorpay ref</th><th className="r">Amount</th><th /></tr></thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td>{fmtDate(p.date, { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                    <td><b style={{ fontWeight: 500 }}>{PLAN_BY_ID[p.planId].name}</b></td>
                    <td className="muted">{p.method}</td>
                    <td className="faint small">{p.ref}</td>
                    <td className="r"><b>{rupees(p.amount)}</b></td>
                    <td className="r"><button className="btn ghost sm" onClick={() => setInv(p)}><Building2 /> GST invoice</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Checkout plan={buy} onClose={() => setBuy(null)} />
      <Invoice p={inv} onClose={() => setInv(null)} />
      <Modal open={freeze} onClose={() => setFreeze(false)} title="Freeze membership">
        <label className="field"><span className="label">Days (max {allowance})</span>
          <input className="input" type="number" min={3} max={allowance} value={fDays} onChange={(e) => setFDays(Math.min(allowance, Math.max(3, +e.target.value)))} /></label>
        <p className="small muted mt-s">Starts today. Your end date moves from {fmtDate(ms.end)} to {fmtDate(iso(addDays(ms.end, fDays)))}.</p>
        <button className="btn primary block mt" onClick={() => {
          update((s) => { s.membership = { ...s.membership, status: 'frozen', frozenFrom: today(), frozenDays: fDays, end: iso(addDays(s.membership.end, fDays)) } })
          toast(`Frozen for ${fDays} days`); setFreeze(false)
        }}>Freeze for {fDays} days</button>
      </Modal>
    </div>
  )
}
