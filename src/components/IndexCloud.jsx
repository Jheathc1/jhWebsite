import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import gsap from 'gsap'
import { prefersReducedMotion } from '../lib/ask.js'

// The vector index as a cloud of light drawn over the top of the page.
//
// The canvas covers the whole `top` element and is blended onto the page, so
// points drift in front of the headline. The cloud is centred on `anchor`
// (the empty column beside the chat), which also takes the drag gestures.
// Bright points are real passages; the fine dust is only atmosphere.

const INK = new THREE.Color('#F2F0EA')
const AMBER = new THREE.Color('#FFB84D')
const FOV = 35, DIST = 9
// A soft tint per cluster, so related passages read as a group.
const TINTS = { career: '#A9C8FF', projects: '#B4F0C6', skills: '#F3C6A5', education: '#E9E29C', about: '#F2F0EA', agents: '#F2B8D4' }
const tint = (cluster) => TINTS[cluster] || '#F2F0EA'

const POINT_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aHit;
  attribute float aSeed;
  attribute vec3 aColor;
  uniform float uPx, uScale, uIntro, uTime, uNear, uFar, uStream;
  varying float vHit;
  varying vec3 vColor;
  varying float vFade;
  void main() {
    float appear = clamp(uIntro * 1.7 - aSeed * 0.7, 0.0, 1.0);
    float settle = 1.0 - pow(1.0 - appear, 3.0);
    vec3 from = position + normalize(vec3(sin(aSeed * 91.7), cos(aSeed * 53.3), sin(aSeed * 17.1 + 1.0))) * 2.6;
    vec4 mv = modelViewMatrix * vec4(mix(from, position, settle), 1.0);
    float twinkle = 1.0 + 0.1 * sin(uTime * 1.6 + aSeed * 40.0) + 0.3 * aHit * uStream * sin(uTime * 7.0 + aSeed * 30.0);
    gl_PointSize = aSize * uScale * (1.0 + 0.35 * aHit) * twinkle * appear * uPx / -mv.z;
    vFade = mix(0.3, 1.0, smoothstep(uFar, uNear, mv.z));
    vHit = aHit;
    vColor = aColor;
    gl_Position = projectionMatrix * mv;
  }
`
const POINT_FRAG = /* glsl */ `
  uniform vec3 uAmber;
  uniform float uAlpha, uFade;
  varying float vHit;
  varying float vFade;
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float core = smoothstep(0.15, 0.09, d);
    float halo = pow(max(0.0, 1.0 - d * 2.0), 2.4) * 0.55;
    vec3 c = mix(vColor, uAmber, vHit);
    gl_FragColor = vec4(c * (core + halo) * vFade * uAlpha * uFade, 1.0);
  }
`
const BEAM_VERT = /* glsl */ `
  attribute float aT;
  uniform float uPx, uScale;
  varying float vT;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = 0.045 * uScale * uPx / -mv.z;
    vT = aT;
    gl_Position = projectionMatrix * mv;
  }
`
const BEAM_FRAG = /* glsl */ `
  uniform vec3 uAmber;
  uniform float uProgress, uTime, uFade, uStream;
  varying float vT;
  void main() {
    if (vT > uProgress) discard;
    float d = length(gl_PointCoord - 0.5);
    float glow = pow(max(0.0, 1.0 - d * 2.0), 2.0);
    float pulse = pow(0.5 + 0.5 * sin((vT - uTime * 0.55) * 9.0), 8.0);
    gl_FragColor = vec4(uAmber * glow * (0.22 + (1.0 + 0.9 * uStream) * pulse) * uFade, 1.0);
  }
`

function pointsGeometry(positions, sizes, colors) {
  const n = sizes.length, g = new THREE.BufferGeometry()
  const col = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) { const c = colors ? colors[i] : INK; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b }
  g.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3))
  g.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(sizes), 1))
  g.setAttribute('aHit', new THREE.BufferAttribute(new Float32Array(n), 1))
  g.setAttribute('aSeed', new THREE.BufferAttribute(Float32Array.from({ length: n }, (_, i) => (i * 0.618034) % 1), 1))
  return g
}

export default function IndexCloud({ chunks, query, streaming, topRef, anchorRef, onUnsupported }) {
  const canvasRef = useRef(null)
  const labelsRef = useRef(null)
  const cardRef = useRef(null)
  const api = useRef(null)
  const [selected, setSelected] = useState(null)

  useEffect(() => { api.current?.setChunks(chunks) }, [chunks])
  useEffect(() => { api.current?.setQuery(query) }, [query])
  useEffect(() => { api.current?.setStreaming(streaming) }, [streaming])
  useEffect(() => { api.current?.setSelected(selected) }, [selected])

  useEffect(() => {
    const top = topRef.current, anchor = anchorRef.current, canvas = canvasRef.current, labelRoot = labelsRef.current
    let renderer
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' }) }
    catch { onUnsupported?.(); return }
    renderer.setClearColor(0x000000, 1)
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100)
    camera.position.z = DIST
    const world = new THREE.Group(), spin = new THREE.Group()
    scene.add(world); world.add(spin)
    // Bloom makes bright points bleed light. Skipped on small screens and
    // for reduced motion, where the cost is not worth it.
    let composer = null
    if (!prefersReducedMotion() && window.innerWidth >= 760) {
      composer = new EffectComposer(renderer)
      renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1))
      composer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1))
      composer.addPass(new RenderPass(scene, camera))
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.2, 0.45, 0.42))
    }

    const shared = { uPx: { value: 1 }, uScale: { value: 1 }, uIntro: { value: 0 }, uTime: { value: 0 }, uNear: { value: -7 }, uFar: { value: -11 }, uAmber: { value: AMBER }, uStream: { value: 0 }, uFade: { value: 1 } }
    const pointMat = (alpha) => new THREE.ShaderMaterial({
      vertexShader: POINT_VERT, fragmentShader: POINT_FRAG, uniforms: { ...shared, uAlpha: { value: alpha } },
      blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true,
    })
    const beamUniforms = { uPx: shared.uPx, uScale: shared.uScale, uTime: shared.uTime, uAmber: shared.uAmber, uFade: shared.uFade, uStream: shared.uStream, uProgress: { value: 0 } }
    const beamMat = new THREE.ShaderMaterial({ vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, uniforms: beamUniforms, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true })
    const lineMats = []
    const lineMat = (opacity) => {
      const m = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false })
      m.userData.base = opacity; lineMats.push(m); return m
    }

    // Atmosphere: fine dust and two faint orbit rings.
    let seed = 7
    const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296 }
    const dustPos = [], dustSize = []
    for (let i = 0; i < 420; i++) {
      const a = rnd() * 6.283, b = Math.acos(rnd() * 2 - 1), r = 0.5 + Math.pow(rnd(), 0.6) * 2.6
      dustPos.push(Math.sin(b) * Math.cos(a) * r, Math.cos(b) * r * 0.8, Math.sin(b) * Math.sin(a) * r)
      dustSize.push(0.014 + rnd() * 0.026)
    }
    const dust = new THREE.Points(pointsGeometry(dustPos, dustSize), pointMat(0.4))
    spin.add(dust)
    const ring = (radius, tilt) => {
      const pts = []
      for (let i = 0; i <= 96; i++) { const a = (i / 96) * 6.283; pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius)) }
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat(0.07))
      l.rotation.set(tilt, 0, tilt * 0.6); spin.add(l); return l
    }
    const rings = [ring(1.35, 0.35), ring(1.7, -0.9)]

    const s = {
      chunks: [], query: null, passages: null, links: null, beams: null,
      ry: 0.5, rx: 0.22, vy: 0, drag: null, hold: 0, par: { x: 0, y: 0 }, parTo: { x: 0, y: 0 }, pointer: null,
      qs: { v: 0 }, lk: { v: 0 }, zoom: { v: 1 }, scale: 1, glows: [], w: 1, h: 1, visible: true, dirty: true, baseY: 0, halfH: 1, scroll: 0, selected: null, press: null,
    }
    const still = () => prefersReducedMotion()
    const queryPoint = new THREE.Points(pointsGeometry([0, 0, 0], [0.24]), pointMat(1))
    queryPoint.geometry.attributes.aHit.array[0] = 1
    queryPoint.geometry.attributes.aSeed.array[0] = 0
    queryPoint.visible = false
    spin.add(queryPoint)

    // A soft radial texture, used for the haze around each cluster.
    const hazeTexture = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 128
      const g = c.getContext('2d'), grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
      grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.35, 'rgba(255,255,255,0.35)'); grad.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = grad; g.fillRect(0, 0, 128, 128)
      return new THREE.CanvasTexture(c)
    })()

    function setChunks(chunks) {
      s.chunks = chunks || []
      for (const g of s.glows) { spin.remove(g); g.material.dispose() }
      s.glows = []
      for (const key of ['passages', 'links']) if (s[key]) { spin.remove(s[key]); s[key].geometry.dispose(); s[key] = null }
      if (!s.chunks.length) return
      s.passages = new THREE.Points(pointsGeometry(s.chunks.flatMap((c) => c.p), s.chunks.map(() => 0.17), s.chunks.map((c) => new THREE.Color(tint(c.cluster)).lerp(INK, 0.35))), pointMat(1))
      // Constellation lines: each passage to its two nearest neighbours.
      const seg = [], seen = new Set()
      s.chunks.forEach((a, i) => {
        s.chunks.map((b, j) => ({ j, d: Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]) }))
          .filter((o) => o.j !== i).sort((m, n) => m.d - n.d).slice(0, 2)
          .forEach(({ j }) => { const k = Math.min(i, j) + '-' + Math.max(i, j); if (seen.has(k)) return; seen.add(k); seg.push(...a.p, ...s.chunks[j].p) })
      })
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(seg), 3))
      s.links = new THREE.LineSegments(lg, lineMat(0.13))
      // Haze behind each cluster, in its tint.
      const groups = {}
      for (const c of s.chunks) { const g = groups[c.cluster] || (groups[c.cluster] = { n: 0, p: [0, 0, 0], r: 0 }); g.n++; for (let i = 0; i < 3; i++) g.p[i] += c.p[i] }
      for (const [name, g] of Object.entries(groups)) {
        const centre = g.p.map((v) => v / g.n)
        const spread = Math.max(...s.chunks.filter((c) => c.cluster === name).map((c) => Math.hypot(c.p[0] - centre[0], c.p[1] - centre[1], c.p[2] - centre[2])))
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: hazeTexture, color: tint(name), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false }))
        sprite.position.set(...centre); sprite.scale.setScalar(0.9 + spread * 1.3); sprite.userData.base = 0.03
        s.glows.push(sprite); spin.add(sprite)
      }
      spin.add(s.links); spin.add(s.passages)
      gsap.fromTo(shared.uIntro, { value: still() ? 1 : 0 }, { value: 1, duration: still() ? 0 : 2.2, ease: 'power2.out', onUpdate: () => { s.dirty = true } })
      s.dirty = true
    }

    function setQuery(query) {
      const prev = s.query, d = (x) => (still() ? 0 : x)
      s.query = query
      if (s.beams) { spin.remove(s.beams); s.beams.geometry.dispose(); s.beams = null }
      if (!query) { queryPoint.visible = false; s.qs.v = 0; s.lk.v = 0; s.dirty = true; return }
      queryPoint.visible = true
      queryPoint.position.set(...query.p)
      if (!prev || prev.key !== query.key) {
        s.lk.v = 0
        gsap.fromTo(s.qs, { v: 0 }, { v: 1, duration: d(0.7), ease: 'back.out(2.2)', overwrite: true })
        // Turn the cloud so the question faces the viewer.
        const target = Math.atan2(-query.p[0], query.p[2]) - 0.3
        const delta = ((target - s.ry + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI
        gsap.to(s, { ry: s.ry + delta, rx: 0.18, duration: d(1.4), ease: 'power3.inOut', overwrite: true })
        s.vy = 0; s.hold = 5; s.pingAt = performance.now()
        gsap.timeline({ overwrite: true }).to(s.zoom, { v: 1.1, duration: d(1.2), ease: 'power2.out' }).to(s.zoom, { v: 1.03, duration: d(2.4), ease: 'power2.inOut' }, '+=1.5')
      }
      const hits = (query.hits || []).map((h) => s.chunks.find((c) => c.id === h.id)).filter(Boolean)
      if (hits.length) {
        const pos = [], ts = [], N = 96
        for (const c of hits) {
          // Each beam is an arc that bows away from the centre of the cloud.
          const a = query.p, b = c.p, mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]
          const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), ml = Math.hypot(...mid) || 1
          const out = ml > 0.05 ? mid.map((v) => v / ml) : [0, 1, 0]
          const ctrl = mid.map((v, i) => v + out[i] * len * 0.28)
          for (let i = 0; i < N; i++) {
            const t = i / (N - 1), u = 1 - t
            pos.push(...[0, 1, 2].map((k) => u * u * a[k] + 2 * u * t * ctrl[k] + t * t * b[k])); ts.push(t)
          }
        }
        const g = new THREE.BufferGeometry()
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3))
        g.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(ts), 1))
        s.beams = new THREE.Points(g, beamMat)
        spin.add(s.beams)
      }
      if (query.searched) gsap.to(s.lk, { v: 1, duration: d(0.9), ease: 'power2.out', overwrite: true })
      s.dirty = true
    }

    // Size the canvas to `top` and centre the cloud on `anchor`.
    function layout() {
      const tr = top.getBoundingClientRect(), ar = anchor.getBoundingClientRect()
      const w = Math.max(1, top.clientWidth), h = Math.max(1, top.clientHeight)
      s.w = w; s.h = h
      renderer.setSize(w, h, false)
      camera.aspect = w / h; camera.updateProjectionMatrix()
      const halfH = DIST * Math.tan(THREE.MathUtils.degToRad(FOV / 2)), halfW = halfH * camera.aspect
      const cx = ar.left - tr.left + ar.width / 2, cy = ar.top - tr.top + ar.height * 0.44
      s.baseY = -(cy / h * 2 - 1) * halfH; s.halfH = halfH
      world.position.set((cx / w * 2 - 1) * halfW, s.baseY, 0)
      const scale = Math.min(ar.width, ar.height) * 0.6 / (h / (2 * halfH))
      s.scale = scale
      world.scale.setScalar(scale)
      shared.uScale.value = scale
      if (composer) { composer.setSize(w, h) }
      shared.uPx.value = (h * renderer.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)))
      shared.uNear.value = -(DIST - scale * 1.2); shared.uFar.value = -(DIST + scale * 1.4)
      s.dirty = true
    }

    // Labels are HTML so the text stays crisp.
    const labels = new Map()
    function label(key, cls) {
      let el = labels.get(key)
      if (!el) { el = document.createElement('span'); el.className = cls; labelRoot.appendChild(el); labels.set(key, el) }
      el.dataset.used = '1'
      return el
    }
    const v3 = new THREE.Vector3()
    function screen(p) {
      v3.set(p[0], p[1], p[2]).applyMatrix4(spin.matrixWorld).project(camera)
      return { x: (v3.x * 0.5 + 0.5) * s.w, y: (-v3.y * 0.5 + 0.5) * s.h, z: v3.z }
    }
    function place(el, x, y, text, opacity = 1) {
      if (el.textContent !== text) el.textContent = text
      el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`
      el.style.opacity = String(opacity)
    }

    function frame(dt) {
      if (!s.visible) return
      const moving = !still()
      if (moving) {
        if (s.hold > 0) s.hold -= dt
        else if (!s.drag) s.ry += dt * 0.09
        if (!s.drag) { s.ry += s.vy; s.vy *= 0.93 }
        s.par.x += (s.parTo.x - s.par.x) * 0.05; s.par.y += (s.parTo.y - s.par.y) * 0.05
        shared.uTime.value += dt
      } else if (!s.dirty) return
      s.dirty = false

      // As the page scrolls away the cloud lags behind, tilts and dims.
      const k = Math.max(0, Math.min(1, s.scroll))
      world.position.y = s.baseY - k * s.halfH * 0.55
      shared.uFade.value = 1 - k * 0.85
      const intro = Math.pow(shared.uIntro.value, 3)
      for (const m of lineMats) m.opacity = m.userData.base * (1 - k) * intro
      for (const g of s.glows) g.material.opacity = g.userData.base * (1 - k) * intro * (1 + 0.15 * Math.sin(shared.uTime.value * 0.6 + g.position.x * 5))
      world.scale.setScalar(s.scale * s.zoom.v); shared.uScale.value = s.scale * s.zoom.v
      spin.rotation.set(s.rx + s.par.y * 0.12 + k * 0.5, s.ry + s.par.x * 0.18, 0)
      rings[0].rotation.y += moving ? dt * 0.05 : 0
      const q = s.query, lk = s.lk.v
      if (s.passages) {
        const hitIds = q && q.hits ? q.hits.map((h) => h.id) : []
        const arr = s.passages.geometry.attributes.aHit.array
        s.chunks.forEach((c, i) => { arr[i] = hitIds.includes(c.id) ? lk : 0 })
        s.passages.geometry.attributes.aHit.needsUpdate = true
      }
      queryPoint.geometry.attributes.aSize.array[0] = 0.24 * s.qs.v
      queryPoint.geometry.attributes.aSize.needsUpdate = true
      beamUniforms.uProgress.value = lk
      if (composer) composer.render(); else renderer.render(scene, camera)

      // Labels.
      for (const el of labels.values()) el.dataset.used = ''
      const groups = {}
      for (const c of s.chunks) { const g = groups[c.cluster] || (groups[c.cluster] = { n: 0, p: [0, 0, 0] }); g.n++; for (let i = 0; i < 3; i++) g.p[i] += c.p[i] }
      for (const [name, g] of Object.entries(groups)) {
        const p = screen([g.p[0] / g.n, g.p[1] / g.n + 0.34, g.p[2] / g.n])
        const el = label('c:' + name, 'lbl lbl-cluster'); el.style.color = tint(name)
        place(el, p.x, p.y, name, 0.8 * (1 - k))
      }
      const placed = []
      if (q) {
        const Q = screen(q.p)
        if (s.qs.v > 0.6) { place(label('q', 'lbl lbl-q'), Q.x + 16, Q.y - 22, 'question'); placed.push({ x: Q.x + 16, y: Q.y - 22 }) }
        if (lk > 0.9 && q.hits) {
          const items = q.hits.map((h) => ({ h, c: s.chunks.find((c) => c.id === h.id) })).filter((o) => o.c).map((o) => ({ ...o, at: screen(o.c.p) })).sort((a, b) => a.at.y - b.at.y)
          for (const it of items) {
            let x = it.at.x + 14, y = it.at.y + 8
            // Nudge down until it clears labels already placed.
            for (let guard = 0; guard < 8 && placed.some((o) => Math.abs(o.y - y) < 20 && Math.abs(o.x - x) < 190); guard++) y += 20
            placed.push({ x, y })
            x = Math.min(x, s.w - 200)
            place(label('h:' + it.c.id, 'lbl lbl-hit'), x, y, it.h.score === null || it.h.score === undefined ? it.c.label : `${it.c.label}  ${it.h.score.toFixed(2)}`)
            // A hairline from the passage to its label.
            const dx = x - it.at.x, dy = y + 9 - it.at.y, line = label('l:' + it.c.id, 'lbl-line')
            line.style.width = `${Math.hypot(dx, dy)}px`
            line.style.transform = `translate(${it.at.x}px, ${it.at.y}px) rotate(${Math.atan2(dy, dx)}rad)`
            line.style.opacity = '1'
          }
        }
        if (q.searched && (!q.hits || !q.hits.length) && lk > 0) {
          const el = label('none', 'lbl-none'), size = 150 * lk
          el.style.width = el.style.height = `${size}px`
          el.style.transform = `translate(${Math.round(Q.x - size / 2)}px, ${Math.round(Q.y - size / 2)}px)`
          el.style.opacity = '1'
          if (lk > 0.9) place(label('none-text', 'lbl lbl-hit'), Q.x - 30, Q.y + 84, 'no match')
        }
      }
      if (q && s.pingAt) {
        const age = (performance.now() - s.pingAt) / 900
        if (age < 1) {
          const Q = screen(q.p), el = label('ping', 'lbl-ping'), size = 20 + 180 * age
          el.style.width = el.style.height = `${size}px`
          el.style.transform = `translate(${Q.x - size / 2}px, ${Q.y - size / 2}px)`
          el.style.opacity = String(0.7 * (1 - age))
        } else s.pingAt = 0
      }
      const sel = s.selected && s.chunks.find((c) => c.id === s.selected)
      if (sel) {
        const p = screen(sel.p), ring = label('sel', 'lbl-sel'), card = cardRef.current
        ring.style.transform = `translate(${p.x - 13}px, ${p.y - 13}px)`; ring.style.opacity = '1'
        if (card) {
          const cw = card.offsetWidth, ch = card.offsetHeight
          const x = p.x + 28 + cw > s.w - 12 ? p.x - 28 - cw : p.x + 28
          const y = Math.max(12, Math.min(s.h - ch - 12, p.y - ch / 2))
          card.style.transform = `translate(${Math.round(Math.max(12, x))}px, ${Math.round(y)}px)`
        }
        s.hold = Math.max(s.hold, 0.5)
      }
      if (s.pointer && !s.drag) {
        let best = null, bd = 20
        for (const c of s.chunks) { const p = screen(c.p), d = Math.hypot(p.x - s.pointer.x, p.y - s.pointer.y); if (d < bd) { bd = d; best = { c, p } } }
        if (best && !(q && q.hits && q.hits.some((h) => h.id === best.c.id))) place(label('hover', 'lbl lbl-hit'), best.p.x + 14, best.p.y - 26, best.c.label)
      }
      for (const el of labels.values()) if (!el.dataset.used) el.style.opacity = '0'
    }

    let last = performance.now()
    const tick = () => { const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; frame(dt) }
    gsap.ticker.add(tick)

    const topPoint = (e) => { const r = top.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
    const down = (e) => { s.press = { x: e.clientX, y: e.clientY }; s.drag = { x: e.clientX, y: e.clientY }; s.vy = 0; anchor.style.cursor = 'grabbing'; anchor.setPointerCapture?.(e.pointerId) }
    const move = (e) => {
      s.pointer = topPoint(e)
      if (s.drag) {
        const dx = (e.clientX - s.drag.x) * 0.006
        s.ry += dx; s.vy = dx
        s.rx = Math.max(-0.9, Math.min(0.9, s.rx + (e.clientY - s.drag.y) * 0.005))
        s.drag = { x: e.clientX, y: e.clientY }; s.hold = 3
      }
      s.dirty = true
    }
    const up = (e) => {
      // A press that did not move is a click: open the passage under it.
      if (s.press && e && e.type === 'pointerup' && Math.hypot(e.clientX - s.press.x, e.clientY - s.press.y) < 5) {
        const at = topPoint(e)
        let best = null, bd = 24
        for (const c of s.chunks) { const p = screen(c.p), d = Math.hypot(p.x - at.x, p.y - at.y); if (d < bd) { bd = d; best = c } }
        setSelected(best ? best.id : null)
      }
      s.press = null; s.drag = null; anchor.style.cursor = 'grab'
    }
    // How far the map has scrolled away, 0 to 1. Beside the chat (wide
    // screens) the map starts at the top, so page scroll is the measure. When
    // the layout stacks it below the chat (phones), nothing should fade until
    // the map itself has passed the middle of the screen.
    const onScroll = () => {
      const ar = anchor.getBoundingClientRect(), panel = top.querySelector('.panel')
      const stacked = !!panel && ar.top >= panel.getBoundingClientRect().bottom - 10
      s.scroll = stacked
        ? (window.innerHeight * 0.3 - (ar.top + ar.height / 2)) / (window.innerHeight * 0.9)
        : window.scrollY / Math.max(1, top.offsetHeight * 0.8)
      s.dirty = true
    }
    const leave = () => { s.pointer = null; s.dirty = true }
    const parallax = (e) => { s.parTo = { x: e.clientX / window.innerWidth - 0.5, y: e.clientY / window.innerHeight - 0.5 } }
    anchor.addEventListener('pointerdown', down); anchor.addEventListener('pointermove', move)
    anchor.addEventListener('pointerup', up); anchor.addEventListener('pointercancel', up); anchor.addEventListener('pointerleave', leave)
    window.addEventListener('pointermove', parallax, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll()

    const ro = new ResizeObserver(() => { layout(); onScroll() }); ro.observe(top); ro.observe(anchor)
    const io = new IntersectionObserver(([entry]) => { s.visible = entry.isIntersecting; s.dirty = true }); io.observe(top)
    layout()
    api.current = {
      setChunks, setQuery,
      setStreaming: (on) => gsap.to(shared.uStream, { value: on ? 1 : 0, duration: still() ? 0 : 0.6, onUpdate: () => { s.dirty = true } }),
      setSelected: (id) => { s.selected = id; s.dirty = true },
    }

    return () => {
      api.current = null
      gsap.ticker.remove(tick); ro.disconnect(); io.disconnect()
      anchor.removeEventListener('pointerdown', down); anchor.removeEventListener('pointermove', move)
      anchor.removeEventListener('pointerup', up); anchor.removeEventListener('pointercancel', up); anchor.removeEventListener('pointerleave', leave)
      window.removeEventListener('pointermove', parallax)
      window.removeEventListener('scroll', onScroll)
      gsap.killTweensOf([s, s.qs, s.lk, s.zoom, shared.uIntro, shared.uStream])
      composer?.dispose(); hazeTexture.dispose()
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose() })
      renderer.dispose()
      labelRoot.textContent = ''
    }
  }, [topRef, anchorRef, onUnsupported])

  // The mount effect above runs after the data effects on first render, so
  // hand it the current props once it is ready.
  useEffect(() => { api.current?.setChunks(chunks); api.current?.setQuery(query) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <canvas ref={canvasRef} className="cloud-canvas" aria-hidden="true" />
      <div ref={labelsRef} className="cloud-labels" aria-hidden="true" />
      {(() => {
        const c = selected && chunks.find((x) => x.id === selected)
        if (!c) return null
        return (
          <aside ref={cardRef} className="cloud-card" aria-label="Passage">
            <span className="mono" style={{ color: tint(c.cluster) }}>{c.id}</span>
            <h3>{c.title}</h3>
            <p>{c.text}</p>
            <button type="button" className="more" onClick={() => setSelected(null)}>Close</button>
          </aside>
        )
      })()}
    </>
  )
}
