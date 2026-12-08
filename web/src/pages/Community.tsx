import { useMemo, useState } from 'react'
import { Award, CalendarCheck, Droplet, Dumbbell, Flame, Footprints, Medal, Sunrise, Target, Trophy, Users } from 'lucide-react'
import { useStore, update } from '../lib/store'
import { Bar, PageHead, Seg, toast } from '../components/ui'
import { streak } from '../lib/derived'
import { BRANCHES } from '../data/seed'
import { daysBetween, initials, today } from '../lib/util'

export default function Community() {
  const state = useStore((s) => s)
  const { challenges, roster, workouts, body, water, profile } = state
  const [board, setBoard] = useState<'branch' | 'all'>('branch')
  const st = useMemo(() => streak(state), [state])

  const leaders = useMemo(() => {
    const list = roster
      .filter((m) => board === 'all' || m.branchId === profile.branchId)
      .map((m) => ({ id: m.id, name: m.name, branch: m.branchId, pts: m.id === 'me' ? workouts.filter((w) => daysBetween(w.date, today()) <= 30).length * 40 + st * 10 + 120 : m.visits30 * 38 + (m.id.charCodeAt(4) % 9) * 11 }))
      .sort((a, b) => b.pts - a.pts)
    return list
  }, [roster, board, profile.branchId, workouts, st])
  const myRank = leaders.findIndex((l) => l.id === 'me')
  const shown = leaders.slice(0, 10)
  if (myRank >= 10) shown.push(leaders[myRank])

  const lost = body.length ? body[0].weightKg - body[body.length - 1].weightKg : 0
  const hydratedDays = Object.values(water).filter((g) => g >= profile.waterGoal).length
  const badges = [
    { icon: Dumbbell, name: 'First session', got: workouts.length >= 1 },
    { icon: Target, name: '25 sessions', got: workouts.length >= 25 },
    { icon: Award, name: '50 sessions', got: workouts.length >= 50 },
    { icon: Flame, name: '7-day streak', got: st >= 7 },
    { icon: Medal, name: '5 kg down', got: lost >= 5 },
    { icon: Droplet, name: 'Hydration hero', got: hydratedDays >= 3 },
    { icon: Sunrise, name: 'Early bird', got: false },
    { icon: Users, name: 'Class regular', got: state.classes.filter((c) => c.booked.includes('me')).length >= 3 },
  ]

  return (
    <div>
      <PageHead eyebrow="Challenges, rankings, badges" title="Community" />
      <div className="grid g3 mb">
        {challenges.map((c) => {
          const joined = !!c.joinedOn
          const pct = c.doneDays / c.days
          const checkedToday = c.lastCheck === today()
          return (
            <div key={c.id} className={`card ${c.days === 90 ? 'inverse' : ''}`}>
              <div className="row between"><span className="num" style={{ fontSize: 52, lineHeight: 0.9 }}>{c.days}<span style={{ fontSize: 18 }}> days</span></span>{c.days === 30 ? <Footprints /> : c.days === 7 ? <Droplet /> : <Trophy />}</div>
              <div className="h2 mt-s">{c.title}</div>
              <div className={c.days === 90 ? 'small' : 'small muted'}>{c.metric}</div>
              {joined ? (
                <>
                  <div className="row between small mt"><span>Day {c.doneDays} of {c.days}</span><span>{Math.round(pct * 100)}%</span></div>
                  <Bar value={c.doneDays} max={c.days} />
                  <button className="btn block mt" disabled={checkedToday || c.doneDays >= c.days} onClick={() => { update((s) => { const x = s.challenges.find((y) => y.id === c.id)!; x.doneDays += 1; x.lastCheck = today() }); toast('Checked in for today') }}>
                    <CalendarCheck /> {checkedToday ? 'Done for today' : 'Mark today done'}
                  </button>
                </>
              ) : (
                <button className={`btn block mt ${c.days === 90 ? 'dark' : 'primary'}`} onClick={() => { update((s) => { s.challenges.find((x) => x.id === c.id)!.joinedOn = today() }); toast(`Joined ${c.title}`) }}>Join challenge · 412 members in</button>
              )}
            </div>
          )
        })}
      </div>

      <div className="grid g12">
        <div className="card span-7">
          <div className="card-head">
            <div className="card-title"><Trophy /> Leaderboard · last 30 days</div>
            <Seg value={board} onChange={setBoard} options={[{ v: 'branch', label: 'My branch' }, { v: 'all', label: 'All branches' }]} />
          </div>
          {shown.map((l) => {
            const rank = leaders.indexOf(l) + 1
            return (
              <div key={l.id} className={`lb-row ${l.id === 'me' ? 'me' : ''}`}>
                <span className="num" style={{ fontSize: 22, color: rank <= 3 ? 'var(--accent-text)' : 'var(--text-3)' }}>{rank}</span>
                <span className="avatar">{initials(l.name)}</span>
                <span><b style={{ fontWeight: 600 }}>{l.id === 'me' ? `${l.name} (you)` : l.name}</b><span className="small faint"> · {BRANCHES.find((b) => b.id === l.branch)?.name}</span></span>
                <span className="num" style={{ fontSize: 20 }}>{l.pts.toLocaleString('en-IN')}<span className="faint small"> pts</span></span>
              </div>
            )
          })}
          <p className="small faint mt-s">40 pts per logged session, 10 per streak day, bonus for challenges.</p>
        </div>
        <div className="card span-5">
          <div className="card-head"><div className="card-title"><Award /> Badges</div><span className="faint small">{badges.filter((b) => b.got).length}/{badges.length}</span></div>
          <div className="grid g4" style={{ gap: 8 }}>
            {badges.map((b) => (
              <div key={b.name} className={`badge ${b.got ? '' : 'locked'}`}>
                <div className="medal"><b.icon size={20} /></div>
                <div className="small" style={{ fontWeight: 600, lineHeight: 1.2 }}>{b.name}</div>
              </div>
            ))}
          </div>
          <div className="divider" />
          <div className="row between"><span className="muted">Current streak</span><span className="num" style={{ fontSize: 30 }}>{st} days</span></div>
        </div>
      </div>
    </div>
  )
}
