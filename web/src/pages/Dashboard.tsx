import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowRight, CalendarDays, Droplet, Flame, MessageSquareText, Timer, TrendingDown } from 'lucide-react'
import { useStore, update } from '../lib/store'
import { useT } from '../lib/i18n'
import { Bar, ChartTip, Ring } from '../components/ui'
import { nextBookedClass, planDayFor, streak, totals } from '../lib/derived'
import { EX_BY_ID } from '../data/exercises'
import { PROG_BY_ID } from '../data/programmes'
import { TRAINER_BY_ID } from '../data/seed'
import { addDays, daysBetween, fmtDate, iso, today, weekdayIdx } from '../lib/util'

export default function Dashboard() {
  const t = useT()
  const state = useStore((s) => s)
  const { profile, meals, water, body, classes, workouts, membership, aiPlans } = state
  const d = today()
  const hour = new Date().getHours()
  const greet = hour < 12 ? t('dash.greeting.morning') : hour < 17 ? t('dash.greeting.afternoon') : t('dash.greeting.evening')

  const planDay = planDayFor(profile.programmeId)
  const doneToday = workouts.some((w) => w.date === d)
  const tot = useMemo(() => totals(meals.filter((m) => m.date === d)), [meals, d])
  const glasses = water[d] ?? 0
  const st = useMemo(() => streak(state), [state])
  const next = useMemo(() => nextBookedClass(classes), [classes])
  const daysLeft = daysBetween(d, membership.end)
  const pending = aiPlans.filter((p) => p.memberId === 'me' && p.review === 'pending').length

  const weekStart = addDays(new Date(), -weekdayIdx())
  const week = Array.from({ length: 7 }, (_, n) => {
    const day = iso(addDays(weekStart, n))
    return { day, label: ['M', 'T', 'W', 'T', 'F', 'S', 'S'][n], done: workouts.some((w) => w.date === day), isToday: day === d }
  })
  const weightData = body.map((b) => ({ date: fmtDate(b.date), kg: b.weightKg }))
  const lost = body.length > 1 ? body[0].weightKg - body[body.length - 1].weightKg : 0
  const coachNote = useMemo(() => {
    const days = Array.from({ length: 6 }, (_, n) => iso(addDays(new Date(), -(n + 1))))
    const logged = days.filter((day) => meals.some((m) => m.date === day))
    const under = logged.filter((day) => totals(meals.filter((m) => m.date === day)).p < profile.targetProtein * 0.9).length
    if (!logged.length) return 'Log your meals for three days and I will point out the one change that moves the needle most.'
    if (under >= 2) return `Protein landed under target on ${under} of the last ${logged.length} logged days. Add a bowl of curd${profile.diet === 'vegan' ? ' — or tofu' : profile.diet === 'veg' ? ' or 100 g paneer' : ' or 4 egg whites'} at dinner and you’re there.`
    if (lost > 0) return `Down ${lost.toFixed(1)} kg with strength going up — that’s fat, not muscle. Keep the same calories this week.`
    return 'Food is on point this week. Focus on adding one rep to your main lift each session.'
  }, [meals, profile.targetProtein, profile.diet, lost])
  const otherBookings = classes.filter((c) => c.booked.includes('me') && c.id !== next?.cls.id)

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="eyebrow">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <h1 className="h1" style={{ marginTop: 6 }}>{greet}, {profile.name.split(' ')[0]}</h1>
        </div>
        <div className="row">
          <span className="chip"><Flame /> {st} {t('dash.days')}</span>
          <span className="chip">{PROG_BY_ID[profile.programmeId]?.name}</span>
        </div>
      </div>

      <div className="grid g12">
        <section className="card inverse span-8">
          <div className="card-head">
            <div className="card-title"><Timer /> {t('dash.todaysWorkout')}</div>
            {doneToday && <span className="tag" style={{ background: 'var(--volt-ink)', color: 'var(--volt)' }}>Logged</span>}
          </div>
          {planDay ? (
            <div className="hero-workout">
              <div>
                <div className="display" style={{ fontSize: 'clamp(38px, 6vw, 58px)' }}>{planDay.name}</div>
                <div style={{ fontWeight: 600, marginTop: 6 }}>{planDay.focus}</div>
                <div className="row wrap" style={{ marginTop: 14, gap: 6 }}>
                  {planDay.items.map((it) => (
                    <span key={it.ex} className="chip" style={{ borderColor: 'rgba(13,15,4,.25)', color: 'var(--volt-ink)' }}>
                      {EX_BY_ID[it.ex]?.name} · {it.sets}×{it.reps}
                    </span>
                  ))}
                </div>
              </div>
              <div className="stack" style={{ alignItems: 'flex-end' }}>
                <div className="stat-strip">
                  <div><div className="num">{planDay.items.length}</div><div className="small">{t('dash.exercises')}</div></div>
                  <div><div className="num">{planDay.items.reduce((a, i) => a + i.sets, 0)}</div><div className="small">sets</div></div>
                  <div><div className="num">~55</div><div className="small">{t('dash.minutes')}</div></div>
                </div>
                <Link to="/train/log" className="btn dark lg" style={{ marginTop: 10 }}>{t('dash.start')} <ArrowRight /></Link>
              </div>
            </div>
          ) : (
            <div>
              <div className="display" style={{ fontSize: 52 }}>{t('dash.restDay')}</div>
              <p style={{ marginTop: 8, maxWidth: 520, fontWeight: 500 }}>{t('dash.restDayText')}</p>
            </div>
          )}
        </section>

        <section className="card span-4">
          <div className="card-head"><div className="card-title"><Flame /> {t('dash.thisWeek')}</div><span className="faint small">{week.filter((w) => w.done).length}/{PROG_BY_ID[profile.programmeId]?.perWeek ?? 4}</span></div>
          <div className="week-strip">
            {week.map((w) => (
              <div key={w.day} className={`${w.done ? 'done' : ''} ${w.isToday ? 'today' : ''}`}>
                <b>{w.label}</b>{new Date(w.day + 'T00:00:00').getDate()}
              </div>
            ))}
          </div>
          <div className="divider" />
          <div className="row between">
            <div>
              <div className="faint small">{t('dash.streak')}</div>
              <div className="num" style={{ fontSize: 40, lineHeight: 1 }}>{st}<span className="faint" style={{ fontSize: 18 }}> {t('dash.days')}</span></div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="faint small">{t('dash.membershipEnds')}</div>
              <div className="num" style={{ fontSize: 40, lineHeight: 1, color: daysLeft < 20 ? 'var(--warn)' : undefined }}>{daysLeft}<span className="faint" style={{ fontSize: 18 }}> {t('dash.days')}</span></div>
            </div>
          </div>
        </section>

        <section className="card span-5">
          <div className="card-head"><div className="card-title">{t('dash.calories')} · {t('dash.protein')}</div><Link to="/nutrition" className="btn ghost sm">Log food <ArrowRight /></Link></div>
          <div className="row" style={{ gap: 22, flexWrap: 'wrap' }}>
            <Ring value={tot.kcal} max={profile.targetKcal} size={132} stroke={11}>
              <div><div className="num" style={{ fontSize: 30 }}>{Math.round(tot.kcal)}</div><div className="faint small">/ {profile.targetKcal} kcal</div></div>
            </Ring>
            <Ring value={tot.p} max={profile.targetProtein} size={132} stroke={11} color="var(--text)">
              <div><div className="num" style={{ fontSize: 30 }}>{Math.round(tot.p)}<span style={{ fontSize: 16 }}>g</span></div><div className="faint small">/ {profile.targetProtein} g</div></div>
            </Ring>
            <div className="stack grow" style={{ minWidth: 140 }}>
              {[['Carbs', tot.c, Math.round((profile.targetKcal * 0.45) / 4)], ['Fat', tot.f, Math.round((profile.targetKcal * 0.27) / 9)]].map(([k, v, m]) => (
                <div key={k as string}>
                  <div className="row between small"><span className="muted">{k}</span><span><b>{Math.round(v as number)}</b> / {m} g</span></div>
                  <Bar value={v as number} max={m as number} />
                </div>
              ))}
              <div className="small faint">{Math.max(0, profile.targetKcal - Math.round(tot.kcal))} kcal {t('dash.left')}</div>
            </div>
          </div>
        </section>

        <section className="card span-3">
          <div className="card-head"><div className="card-title"><Droplet /> {t('dash.water')}</div><span className="faint small">{glasses}/{profile.waterGoal}</span></div>
          <div className="num" style={{ fontSize: 44, lineHeight: 1 }}>{(glasses * 0.25).toFixed(2)}<span className="faint" style={{ fontSize: 18 }}> L</span></div>
          <div className="water-cups mt">
            {Array.from({ length: profile.waterGoal }, (_, n) => (
              <button key={n} className={n < glasses ? 'full' : ''} aria-label={`${n + 1} ${t('dash.glasses')}`}
                onClick={() => update((s) => { s.water[d] = n < glasses ? n : n + 1 })} />
            ))}
          </div>
          <div className="small faint mt-s">Tap a glass · 250 ml each</div>
        </section>

        <section className="card span-4">
          <div className="card-head"><div className="card-title"><CalendarDays /> {t('dash.nextClass')}</div><Link to="/classes" className="btn ghost sm">All <ArrowRight /></Link></div>
          {next ? (
            <div>
              <div className="display" style={{ fontSize: 34 }}>{next.cls.title}</div>
              <div className="muted" style={{ marginTop: 6 }}>
                {fmtDate(next.date, { weekday: 'short', day: 'numeric', month: 'short' })} · {next.cls.time} · {next.cls.minutes} min
              </div>
              <div className="row mt">
                <div className="avatar">{TRAINER_BY_ID[next.cls.trainerId].name.split(' ').map((x) => x[0]).join('')}</div>
                <div>
                  <div className="h3">{TRAINER_BY_ID[next.cls.trainerId].name}</div>
                  <div className="small faint">{next.cls.room}</div>
                </div>
              </div>
              {otherBookings.length > 0 && (
                <div className="mt">
                  {otherBookings.slice(0, 2).map((c) => (
                    <div key={c.id} className="row between small" style={{ padding: '7px 0', borderTop: '1px solid var(--line)' }}>
                      <span>{c.title}</span><span className="faint">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][c.weekday]} · {c.time}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="empty">{t('dash.noClass')} · <Link to="/classes" className="accent">{t('dash.bookOne')}</Link></div>
          )}
        </section>

        <section className="card span-8">
          <div className="card-head">
            <div className="card-title"><TrendingDown /> {t('dash.weight')}</div>
            <span className="small"><b className="accent">−{lost.toFixed(1)} kg</b> <span className="faint">in {body.length - 1} weeks</span></span>
          </div>
          <div style={{ height: 180 }}>
            <ResponsiveContainer>
              <AreaChart data={weightData} margin={{ left: 0, right: 8, top: 6 }}>
                <defs>
                  <linearGradient id="wfill" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" stopColor="var(--accent)" stopOpacity={0.28} />
                    <stop offset="1" stopColor="var(--accent)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis domain={[(v: number) => Math.floor(v - 1), (v: number) => Math.ceil(v + 1)]} allowDecimals={false} tickLine={false} axisLine={false} width={44} />
                <Tooltip content={<ChartTip unit=" kg" />} />
                <Area type="monotone" dataKey="kg" name="Weight" stroke="var(--accent)" strokeWidth={2.2} fill="url(#wfill)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card span-4">
          <div className="card-head"><div className="card-title"><MessageSquareText /> {t('dash.coachSays')}</div></div>
          <p style={{ fontSize: 15, lineHeight: 1.5 }}>
            {coachNote}
          </p>
          {pending > 0 && (
            <div className="note mt"><span className="tag warn">Pending</span><span>{pending} AI plan awaiting review by {TRAINER_BY_ID[profile.trainerId].name.split(' ')[0]}</span></div>
          )}
          <Link to="/coach" className="btn block mt">Ask the coach <ArrowRight /></Link>
        </section>
      </div>
    </div>
  )
}
