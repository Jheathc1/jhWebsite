import { useEffect, useRef, useState } from 'react'
import { SUGGESTIONS, OFF_TOPIC } from '../../shared/suggestions.js'

const MAX = 300

export default function Chat({ turns, busy, budget, onAsk }) {
  const [text, setText] = useState('')
  const logRef = useRef(null)

  // Keep the newest message in view as the answer streams in.
  useEffect(() => { const el = logRef.current; if (el) el.scrollTop = el.scrollHeight }, [turns])

  const submit = (e) => {
    e.preventDefault()
    if (!text.trim() || busy) return
    onAsk(text)
    setText('')
  }

  const used = budget ? Math.min(1, budget.used / budget.limit) : 0

  return (
    <>
      <div className="log" ref={logRef} aria-live="polite">
        <p className="answer">Ask me about Jacob&rsquo;s work, background or projects. I stay on that topic.</p>
        {turns.map((t) => (
          <div className="turn" key={t.id}>
            <p className="bubble">{t.question}</p>
            {t.steps.map((s, i) => (
              <p className="step" key={i}><span className="accent">{s.name}</span>{'  '}<span className={s.warn ? 'ink' : undefined}>{s.text}</span></p>
            ))}
            {t.sources.length > 0 && (
              <ul className="sources" aria-label="Sources">
                {t.sources.map((s) => <li key={s.id}>{s.id}</li>)}
              </ul>
            )}
            {t.answer && <p className="answer">{t.answer}</p>}
            {t.pending && !t.answer && <p className="step" aria-hidden="true">working…</p>}
          </div>
        ))}
      </div>

      <div className="composer">
        <form onSubmit={submit}>
          <input
            type="text" value={text} maxLength={MAX} onChange={(e) => setText(e.target.value)}
            aria-label="Ask a question about Jacob" placeholder="Ask about Jacob's work, background or projects"
          />
          <button type="submit" className="send" disabled={busy || !text.trim()}>Ask</button>
        </form>
        <div className="chips" aria-label="Suggested questions">
          {SUGGESTIONS.map((q) => <button key={q} type="button" className="chip" disabled={busy} onClick={() => onAsk(q)}>{q}</button>)}
          <button type="button" className="chip dashed" disabled={busy} onClick={() => onAsk(OFF_TOPIC)}>{OFF_TOPIC}</button>
        </div>
      </div>

      <div className="budget">
        <span>today&rsquo;s budget</span>
        <span className="meter" aria-hidden="true"><span style={{ transform: `scaleX(${used})` }} /></span>
        <span>{budget ? `${budget.used.toLocaleString()} / ${budget.limit.toLocaleString()} tokens` : '—'}</span>
      </div>
    </>
  )
}
