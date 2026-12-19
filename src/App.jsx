import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import IndexMap from './components/IndexMap.jsx'
import Chat from './components/Chat.jsx'
import { Position, Earlier, Projects, Footer } from './components/Sections.jsx'
import { ask, prefersReducedMotion } from './lib/ask.js'

// three.js is loaded on its own so it does not delay the first paint.
const IndexCloud = lazy(() => import('./components/IndexCloud.jsx'))

gsap.registerPlugin(ScrollTrigger)

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

// Phones get a different page: no 3D map, and the chat lives behind a button.
const PHONE = '(max-width: 760px)'
function useIsPhone() {
  const [phone, setPhone] = useState(() => window.matchMedia(PHONE).matches)
  useEffect(() => {
    const mq = window.matchMedia(PHONE), on = () => setPhone(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return phone
}

export default function App() {
  const rootRef = useRef(null)
  const topRef = useRef(null)
  const anchorRef = useRef(null)
  const [webgl, setWebgl] = useState(true)
  const phone = useIsPhone()
  const [chatOpen, setChatOpen] = useState(false)
  const sheetRef = useRef(null)
  const fabRef = useRef(null)
  const noWebgl = useCallback(() => setWebgl(false), [])
  const [chunks, setChunks] = useState([])
  const [info, setInfo] = useState(null)
  const [turns, setTurns] = useState([])
  const [busy, setBusy] = useState(false)
  const [budget, setBudget] = useState(null)
  const [query, setQuery] = useState(null)
  const turnId = useRef(0)

  useEffect(() => {
    fetch('/index-map.json').then((r) => r.json()).then((d) => setChunks(d.chunks)).catch(() => setChunks([]))
    fetch('/api/info').then((r) => (r.ok ? r.json() : null)).then((d) => { if (d) { setInfo(d); setBudget((b) => b || { used: 0, limit: d.budget }) } }).catch(() => {})
  }, [])

  // Entrance and scroll reveals.
  useEffect(() => {
    if (prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.from('[data-in]', { y: 20, autoAlpha: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1 })
      gsap.set('[data-rv]', { y: 28, autoAlpha: 0 })
      ScrollTrigger.batch('[data-rv]', {
        start: 'top 88%', once: true,
        onEnter: (els) => gsap.to(els, { y: 0, autoAlpha: 1, duration: 0.8, ease: 'power3.out', stagger: 0.07 }),
      })
    }, rootRef)
    return () => ctx.revert()
  }, [])

  // While the chat sheet is open on a phone, the page behind does not scroll,
  // focus moves into the sheet, and it returns to the button on close.
  useEffect(() => {
    if (!phone || !chatOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    // Focus the sheet itself, not the text box, so the phone keyboard stays
    // down until the visitor taps into the box.
    sheetRef.current?.focus({ preventScroll: true })
    const button = fabRef.current
    return () => { document.body.style.overflow = prev; button?.focus({ preventScroll: true }) }
  }, [phone, chatOpen])

  const send = useCallback(async (question) => {
    question = question.trim()
    if (!question || busy) return
    const id = ++turnId.current
    const history = turns.filter((t) => t.answer && !t.closed).slice(-2)
      .flatMap((t) => [{ role: 'user', content: t.question }, { role: 'assistant', content: t.answer }])
    const patch = (fn) => setTurns((all) => all.map((t) => (t.id === id ? fn(t) : t)))
    const step = (name, text, warn) => patch((t) => ({ ...t, steps: [...t.steps, { name, text, warn }] }))

    setBusy(true)
    setTurns((all) => [...all, { id, question, steps: [], sources: [], answer: '', pending: true }])
    try {
      for await (const ev of ask(question, history)) {
        if (ev.budget) setBudget(ev.budget)
        if (ev.type === 'embed') {
          step('embed()', 'question placed in the index')
          setQuery({ key: id, p: ev.point, hits: [], searched: false })
        } else if (ev.type === 'search') {
          if (ev.hits.length) step('search()', `${plural(ev.hits.length, 'passage')} by similarity and keyword`)
          else step('search()', `best match ${ev.best.toFixed(2)}, below the ${ev.floor} floor. No model call made`, true)
          patch((t) => ({ ...t, sources: ev.hits }))
          setQuery((q) => (q && q.key === id ? { ...q, hits: ev.hits, searched: true } : q))
        } else if (ev.type === 'tool') {
          // The model chose to look further: show what it did and add what it found.
          if (ev.name === 'search') step('search()', `${ev.queries.map((q) => `"${q}"`).join(', ')}  →  ${ev.hits.length ? plural(ev.hits.length, 'more passage') : 'nothing new'}${ev.keywordOnly ? ' (keyword only)' : ''}`)
          else step('read()', ev.id)
          if (ev.hits.length) {
            patch((t) => ({ ...t, sources: [...t.sources, ...ev.hits.filter((h) => !t.sources.some((x) => x.id === h.id))] }))
            setQuery((q) => (q && q.key === id ? { ...q, hits: [...q.hits, ...ev.hits.filter((h) => !q.hits.some((x) => x.id === h.id))] } : q))
          }
        } else if (ev.type === 'reset') {
          patch((t) => ({ ...t, answer: '' }))
        } else if (ev.type === 'delta') {
          patch((t) => ({ ...t, answer: t.answer + ev.text }))
        } else if (ev.type === 'closed') {
          if (ev.reason === 'rate' || ev.reason === 'budget' || ev.reason === 'site') step('guard()', 'limit reached. No model call made', true)
          patch((t) => ({ ...t, answer: ev.text, closed: true, pending: false }))
        } else if (ev.type === 'done') {
          step('done', ev.model ? `${plural(ev.tokens, 'token')} · ${ev.model}` : 'demo mode: quoted the best passage, no model call')
          patch((t) => ({ ...t, pending: false }))
        }
      }
    } catch {
      patch((t) => ({ ...t, answer: 'Something went wrong. Please try again.', closed: true }))
    } finally {
      patch((t) => ({ ...t, pending: false }))
      setBusy(false)
    }
  }, [busy, turns])

  return (
    <div className="site" ref={rootRef}>
      <div className="top" ref={topRef}>
        <header className="wrap nav">
          <span data-in>Jacob Heathcoat</span>
          <nav data-in aria-label="Primary">
            <a href="#now">Read instead</a>
            <a href="/jacob-heathcoat-resume.pdf" target="_blank" rel="noopener noreferrer">Résumé</a>
            <a href="https://github.com/Jheathc1" target="_blank" rel="noopener noreferrer">GitHub</a>
            <a href="https://www.linkedin.com/in/jheathcoat/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
          </nav>
        </header>

        <section className="wrap hero">
          <p className="eyebrow" data-in>Software Engineer II · AI Focus, NextGear Capital</p>
          <h1 data-in>Everything I&rsquo;ve done is in the index. Ask it{phone ? '' : ', and watch it look'}.</h1>
          {phone && <button type="button" className="send hero-ask" onClick={() => setChatOpen(true)}>Ask about my work</button>}
        </section>

        {!phone && (
        <section className="wrap ask" aria-label="Ask about Jacob">
          <div className="panel" data-in>
            <Chat turns={turns} busy={busy} budget={budget} onAsk={send} />
          </div>
          {webgl ? (
            <div className="stage" data-in>
              <div className="stage-bar"><span className="ink">vector index</span><span>{chunks.length ? plural(chunks.length, 'passage') : 'loading'}</span></div>
              <div className="stage-anchor" ref={anchorRef} />
              <div className="stage-bar">
                {info && <span>top {info.topK} retrieved</span>}
                {info && <span>similarity floor {info.floor}</span>}
                <span>drag to rotate</span>
              </div>
            </div>
          ) : (
            <div className="panel map" data-in>
              <div className="panel-bar"><span className="ink">vector index</span><span>{chunks.length ? plural(chunks.length, 'passage') : 'loading'}</span></div>
              <IndexMap chunks={chunks} query={query} />
              <div className="panel-bar foot">
                {info && <span>top {info.topK} retrieved</span>}
                {info && <span>similarity floor {info.floor}</span>}
                <span>drag to rotate</span>
              </div>
            </div>
          )}
        </section>
        )}

        {!phone && webgl && (
          <Suspense fallback={null}>
            <IndexCloud chunks={chunks} query={query} streaming={busy} topRef={topRef} anchorRef={anchorRef} onUnsupported={noWebgl} />
          </Suspense>
        )}
      </div>

      <main>
        {!phone && (
        <section className="wrap how" aria-label="How the chat works">
          <div data-rv><span className="mono accent">embed()</span><p>Each question is placed in the same space as an index of my own material. Every dot on the map is a real passage.</p></div>
          <div data-rv><span className="mono accent">search()</span><p>If nothing in the index is close enough, the agent declines before any model call is made.</p></div>
          <div data-rv><span className="mono accent">budget()</span><p>Every visitor has a daily token budget and a rate limit. When they run out, the agent stops and points to email.</p></div>
        </section>
        )}

        <Position />
        <Earlier />
        <Projects />
      </main>
      <Footer />

      {phone && (
        <>
          <button
            type="button" ref={fabRef} className="fab" aria-label="Open chat" aria-expanded={chatOpen}
            onClick={() => setChatOpen(true)} hidden={chatOpen}
          >
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 12a8 8 0 0 1-8 8H5l-2 2V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8Z" />
              <path d="M8.5 11.5h7M8.5 14.5h4" />
            </svg>
          </button>
          {chatOpen && (
            <div className="sheet-backdrop" onClick={() => setChatOpen(false)}>
              <div
                className="sheet" ref={sheetRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Ask about Jacob"
                onClick={(e) => e.stopPropagation()} onKeyDown={(e) => { if (e.key === 'Escape') setChatOpen(false) }}
              >
                <div className="sheet-bar">
                  <span className="mono ink">Ask about Jacob</span>
                  <button type="button" className="more" onClick={() => setChatOpen(false)}>Close</button>
                </div>
                <Chat turns={turns} busy={busy} budget={budget} onAsk={send} />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
