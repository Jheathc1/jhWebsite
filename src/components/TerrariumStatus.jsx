import { useEffect, useState } from 'react'
import day from '../data/terrarium-day.json'

// A status panel for the terrarium project. The hardware is not connected
// yet, so this replays one day produced by the project's own simulator (its
// real safety, rules and audit-log code running against a simulated tank),
// in step with the visitor's clock. It is labelled as simulated on the page.

const DAY = 1440
const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m }
const clock = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const ago = (mins) => (mins < 1 ? 'just now' : mins < 60 ? `${mins} min ago` : `${Math.floor(mins / 60)} h ${mins % 60 ? `${mins % 60} min ` : ''}ago`)
const nowMinutes = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() }

function describe(e) {
  const who = e.source === 'agent' ? 'agent' : e.source.replace('rule:', 'rule ')
  if (e.tool === 'mist') {
    if (e.status === 'ok') return { who, what: `misted ${Math.round(e.dur)} s${e.hb != null && e.ha != null ? ` (${e.hb}% → ${e.ha}%)` : ''}`, why: e.reason }
    return { who, what: `mist refused`, why: e.result, refused: true }
  }
  if (e.tool === 'set_heat_lamp') return { who, what: `heat lamp ${e.args.on ? 'on' : 'off'}`, why: e.reason }
  if (e.tool === 'update_rule') {
    const change = e.args.reset ? 'reset to the owner\u2019s settings' : Object.entries(e.args.changes || {}).map(([k, v]) => `${k} to ${v}`).join(', ')
    if (e.status === 'ok') return { who, what: `tuned ${e.args.name}: ${change}`, why: e.reason }
    return { who, what: `change to ${e.args.name} refused`, why: e.result, refused: true }
  }
  return { who, what: e.tool, why: e.reason }
}

export default function TerrariumStatus() {
  const [now, setNow] = useState(nowMinutes)
  useEffect(() => { const id = setInterval(() => setNow(nowMinutes()), 30000); return () => clearInterval(id) }, [])

  const sample = [...day.samples].reverse().find((s) => s.m <= now) || day.samples[day.samples.length - 1]
  const on = toMin(day.lights.on), off = toMin(day.lights.off)
  const period = now >= on && now < off ? 'day' : 'night'
  const target = day.targets[period]
  const inRange = (v, [lo, hi]) => v >= lo && v <= hi

  // Events up to now, newest first, wrapping into "yesterday" when the day is young.
  const past = day.events.map((e) => ({ ...e, age: ((now - e.m) % DAY + DAY) % DAY })).sort((a, b) => a.age - b.age)
  const recent = past.slice(0, 4)
  const lastMist = past.find((e) => e.tool === 'mist' && e.status === 'ok')
  const mistUsed = day.events.filter((e) => e.tool === 'mist' && e.status === 'ok').reduce((s, e) => s + (e.dur || 0), 0)

  // Humidity over the last six hours, as a sparkline.
  const HOURS = 6, W = 280, H = 56
  const window = Array.from({ length: HOURS * 12 + 1 }, (_, i) => {
    const m = ((now - (HOURS * 60 - i * 5)) % DAY + DAY) % DAY
    return [...day.samples].reverse().find((s) => s.m <= m) || day.samples[day.samples.length - 1]
  })
  const lo = 70, hi = 100
  const x = (i) => (i / (window.length - 1)) * W, y = (h) => H - ((h - lo) / (hi - lo)) * H
  const line = window.map((s, i) => `${x(i).toFixed(1)},${y(s.h).toFixed(1)}`).join(' ')
  const mists = past.filter((e) => e.tool === 'mist' && e.status === 'ok' && e.age <= HOURS * 60)

  return (
    <aside className="tank" aria-label="Terrarium status, simulated">
      <div className="tank-head">
        <span className="mono ink">Tank status</span>
        <span className="tank-badge">Simulated</span>
        <span className="mono">{day.species} · {period === 'day' ? 'lights on' : 'lights off'} · {clock(now)}</span>
      </div>

      <div className="tank-grid">
        <div className="tank-stat">
          <span className="mono">Temperature</span>
          <strong>{sample.t.toFixed(1)}°F</strong>
          <span className={`mono ${inRange(sample.t, target.t) ? 'ok' : 'warn'}`}>target {target.t[0]}–{target.t[1]}°F</span>
        </div>
        <div className="tank-stat">
          <span className="mono">Humidity</span>
          <strong>{sample.h.toFixed(1)}%</strong>
          <span className={`mono ${inRange(sample.h, target.h) ? 'ok' : 'warn'}`}>target {target.h[0]}–{target.h[1]}%</span>
        </div>
        <div className="tank-stat">
          <span className="mono">Devices</span>
          <span className="tank-dev"><i className={sample.lamp ? 'on' : ''} />Heat lamp {sample.lamp ? 'on' : 'off'}</span>
          <span className="tank-dev"><i />Mister idle{lastMist ? `, last ran ${ago(lastMist.age)}` : ''}</span>
          <span className="mono">misting {Math.round(mistUsed)} / {day.limits.mist_daily_cap_seconds} s daily cap</span>
        </div>
        <div className="tank-stat tank-chart">
          <span className="mono">Humidity, last {HOURS} h</span>
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`Humidity over the last ${HOURS} hours, between ${Math.min(...window.map((s) => s.h))}% and ${Math.max(...window.map((s) => s.h))}%`}>
            <rect x="0" y={y(target.h[1])} width={W} height={y(target.h[0]) - y(target.h[1])} className="band-ok" />
            <polyline points={line} fill="none" className="spark" vectorEffect="non-scaling-stroke" />
            {mists.map((e) => <line key={e.m} x1={W - (e.age / (HOURS * 60)) * W} x2={W - (e.age / (HOURS * 60)) * W} y1="0" y2={H} className="mist-mark" vectorEffect="non-scaling-stroke" />)}
          </svg>
          <span className="mono">shaded: target range · lines: mists</span>
        </div>
      </div>

      <ol className="tank-log" aria-label="Recent actions from the audit log">
        {recent.map((e) => {
          const d = describe(e)
          return (
            <li key={`${e.m}-${e.tool}-${e.status}`}>
              <span className="mono">{clock(e.m)}</span>
              <span><span className="mono accent">{d.who}</span> <span className={d.refused ? 'refused' : 'ink'}>{d.what}</span><br /><span className="why">{d.why}</span></span>
            </li>
          )
        })}
      </ol>

      <p className="tank-note">
        The hardware isn&rsquo;t connected yet. This replays one day from the project&rsquo;s own simulator, in step with your clock:
        the real safety limits, trigger rules and audit log running against a simulated tank. The agent&rsquo;s rule changes are scripted.
      </p>
    </aside>
  )
}
