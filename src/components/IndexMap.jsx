import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { prefersReducedMotion } from '../lib/ask.js'

const INK = '242,240,234'
const AMBER = '#FFB84D'
const FONT = "12px 'IBM Plex Mono', ui-monospace, monospace"

// The vector index as a rotating 3D cloud. Every dot is a real passage,
// placed by projecting its embedding to three dimensions. `query` is the
// visitor's question in the same space, with the passages it retrieved.
export default function IndexMap({ chunks, query }) {
  const canvasRef = useRef(null)
  const state = useRef({ chunks: [], query: null, ry: 0.5, rx: 0.28, drag: null, hover: null, t: 0, qs: { v: 0 }, lk: { v: 0 } })
  const drawRef = useRef(() => {})

  useEffect(() => { state.current.chunks = chunks; drawRef.current(0) }, [chunks])

  // Animate the question in, then its links to the retrieved passages.
  useEffect(() => {
    const s = state.current, still = prefersReducedMotion()
    const prev = s.query
    s.query = query
    if (!query) { s.qs.v = 0; s.lk.v = 0; drawRef.current(0); return }
    if (!prev || prev.key !== query.key) {
      s.lk.v = 0
      gsap.fromTo(s.qs, { v: 0 }, { v: 1, duration: still ? 0 : 0.5, ease: 'back.out(2)', overwrite: true, onUpdate: () => still && drawRef.current(0) })
    }
    if (query.searched) {
      gsap.to(s.lk, { v: 1, duration: still ? 0 : 0.6, ease: 'power2.out', overwrite: true, onUpdate: () => still && drawRef.current(0) })
    }
    drawRef.current(0)
  }, [query])

  useEffect(() => {
    const cv = canvasRef.current, ctx = cv.getContext('2d'), s = state.current
    const still = () => prefersReducedMotion()

    function draw(dt) {
      const dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight
      if (!w || !h) return
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr) }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h)
      if (!s.drag && dt) s.ry += dt * 0.14
      s.t += dt
      const cy = Math.cos(s.ry), sy = Math.sin(s.ry), cx = Math.cos(s.rx), sx = Math.sin(s.rx), S = Math.min(w, h) * 0.34
      const P = (p) => {
        const x = p[0] * cy + p[2] * sy, z0 = -p[0] * sy + p[2] * cy, y = p[1] * cx - z0 * sx, z = p[1] * sx + z0 * cx
        const f = 4 / (4 + z)
        return { x: w / 2 + x * S * f, y: h / 2 + y * S * f, f, z }
      }

      // Wireframe cube for depth.
      const E = 0.95, C = []
      for (let i = 0; i < 8; i++) C.push(P([i & 1 ? E : -E, i & 2 ? E : -E, i & 4 ? E : -E]))
      ctx.strokeStyle = `rgba(${INK},0.09)`; ctx.lineWidth = 1; ctx.beginPath()
      for (let a = 0; a < 8; a++) for (let b = 0; b < 3; b++) { const o = a ^ (1 << b); if (o > a) { ctx.moveTo(C[a].x, C[a].y); ctx.lineTo(C[o].x, C[o].y) } }
      ctx.stroke()

      ctx.font = FONT; ctx.textBaseline = 'middle'

      // Cluster names, at each cluster's centre.
      const groups = {}
      for (const c of s.chunks) { const g = groups[c.cluster] || (groups[c.cluster] = { n: 0, p: [0, 0, 0] }); g.n++; for (let i = 0; i < 3; i++) g.p[i] += c.p[i] }
      ctx.textAlign = 'center'
      for (const [name, g] of Object.entries(groups)) {
        const p = P([g.p[0] / g.n, g.p[1] / g.n - 0.3, g.p[2] / g.n])
        ctx.fillStyle = `rgba(171,169,161,${Math.max(0.35, Math.min(1, p.f - 0.15))})`
        ctx.fillText(name, p.x, p.y)
      }
      ctx.textAlign = 'left'

      const q = s.query, lk = s.lk.v, qs = s.qs.v
      const hitIds = q && q.hits ? q.hits.map((hit) => hit.id) : []
      const pts = s.chunks.map((c) => ({ ...P(c.p), c })).sort((m, n) => n.z - m.z)
      s.screen = pts
      const hits = []
      for (const p of pts) {
        if (hitIds.includes(p.c.id)) hits.push(p)
        const al = Math.max(0.2, Math.min(1, (p.f - 0.8) * 2.6))
        ctx.fillStyle = `rgba(${INK},${al * 0.8})`; ctx.beginPath(); ctx.arc(p.x, p.y, 3 * p.f, 0, 6.283); ctx.fill()
      }

      const label = (text, p, dy = 14) => {
        const tw = ctx.measureText(text).width, x = Math.max(6, Math.min(w - tw - 6, p.x + 10 + tw > w - 4 ? p.x - 10 - tw : p.x + 10))
        ctx.fillStyle = 'rgba(20,20,24,0.82)'; ctx.fillRect(x - 4, p.y + dy - 9, tw + 8, 18)
        ctx.fillStyle = `rgb(${INK})`
        ctx.fillText(text, x, p.y + dy)
      }

      if (q) {
        const Q = P(q.p), R = S * 0.3 * Q.f
        ctx.strokeStyle = AMBER; ctx.lineWidth = 1.5
        for (const p of hits) {
          if (lk <= 0) break
          ctx.beginPath(); ctx.moveTo(Q.x, Q.y); ctx.lineTo(Q.x + (p.x - Q.x) * lk, Q.y + (p.y - Q.y) * lk); ctx.stroke()
          if (lk > 0.95) {
            ctx.fillStyle = AMBER; ctx.beginPath(); ctx.arc(p.x, p.y, 5 * p.f, 0, 6.283); ctx.fill()
            const score = q.hits.find((hit) => hit.id === p.c.id).score
            label(score === null || score === undefined ? p.c.label : `${p.c.label}  ${score.toFixed(2)}`, p)
          }
        }
        if (q.searched && !hits.length && lk > 0) {
          ctx.setLineDash([4, 5]); ctx.strokeStyle = `rgba(${INK},0.55)`; ctx.beginPath(); ctx.arc(Q.x, Q.y, R * lk, 0, 6.283); ctx.stroke(); ctx.setLineDash([])
          if (lk > 0.95) { ctx.fillStyle = `rgb(${INK})`; ctx.textAlign = 'center'; ctx.fillText('no match', Q.x, Q.y + R + 14); ctx.textAlign = 'left' }
        }
        ctx.fillStyle = AMBER; ctx.beginPath(); ctx.arc(Q.x, Q.y, 6 * qs * Q.f, 0, 6.283); ctx.fill()
        ctx.strokeStyle = 'rgba(255,184,77,0.4)'; ctx.beginPath(); ctx.arc(Q.x, Q.y, (11 + Math.sin(s.t * 3) * 2) * qs, 0, 6.283); ctx.stroke()
        if (qs > 0.9) { const tw = ctx.measureText('question').width; ctx.fillStyle = 'rgba(20,20,24,0.82)'; ctx.fillRect(Q.x + 12, Q.y - 29, tw + 8, 18); ctx.fillStyle = AMBER; ctx.fillText('question', Q.x + 16, Q.y - 20) }
      }

      // Name the passage under the pointer.
      if (s.hover && !s.drag) {
        let best = null, bd = 16
        for (const p of pts) { const d = Math.hypot(p.x - s.hover.x, p.y - s.hover.y); if (d < bd) { bd = d; best = p } }
        if (best && !hitIds.includes(best.c.id)) {
          ctx.strokeStyle = `rgb(${INK})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(best.x, best.y, 6, 0, 6.283); ctx.stroke()
          label(best.c.label, best, -14)
        }
      }
    }
    drawRef.current = draw

    let last = performance.now()
    const tick = () => { const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; draw(dt) }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => { gsap.ticker.remove(tick); if (mq.matches) draw(0); else { last = performance.now(); gsap.ticker.add(tick) } }
    sync()
    mq.addEventListener('change', sync)

    // Client coordinates -> canvas coordinates.
    const local = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
    const down = (e) => { s.drag = { x: e.clientX, y: e.clientY }; cv.style.cursor = 'grabbing'; cv.setPointerCapture?.(e.pointerId) }
    const move = (e) => {
      s.hover = local(e)
      if (s.drag) {
        s.ry += (e.clientX - s.drag.x) * 0.008
        s.rx = Math.max(-0.9, Math.min(0.9, s.rx + (e.clientY - s.drag.y) * 0.006))
        s.drag = { x: e.clientX, y: e.clientY }
      }
      if (still()) draw(0)
    }
    const up = () => { s.drag = null; cv.style.cursor = 'grab' }
    const leave = () => { s.hover = null; if (still()) draw(0) }
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move)
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', leave)
    const ro = new ResizeObserver(() => draw(0)); ro.observe(cv)

    return () => {
      gsap.ticker.remove(tick); mq.removeEventListener('change', sync); ro.disconnect()
      cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move)
      cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); cv.removeEventListener('pointerleave', leave)
    }
  }, [])

  return <div className="map-stage"><canvas ref={canvasRef} className="map-canvas" aria-hidden="true" /></div>
}
