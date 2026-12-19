import { useRef, useState } from 'react'
import gsap from 'gsap'
import { prefersReducedMotion } from '../lib/ask.js'
import TerrariumStatus from './TerrariumStatus.jsx'

const TAGS = ['Java', 'Python', 'Spring Boot', 'REST APIs', 'Claude Code', 'MCP', 'Agent Skills', 'Spec-Driven Development']

export function Position() {
  const [open, setOpen] = useState(false)
  const panel = useRef(null)
  const chev = useRef(null)

  const toggle = () => {
    const next = !open, d = prefersReducedMotion() ? 0 : 0.5
    setOpen(next)
    gsap.to(panel.current, { height: next ? 'auto' : 0, duration: d, ease: 'power3.inOut' })
    gsap.to(chev.current, { rotation: next ? 180 : 0, duration: d, ease: 'power3.inOut' })
  }

  return (
    <section id="now" className="band">
      <div className="wrap position">
        <p className="mono accent" data-rv>Or read it yourself</p>
        <h2 data-rv>Software Engineer II, AI Focus · NextGear Capital</h2>
        <div className="meta" data-rv>
          <span className="ink"><span className="dot" />Current position</span><span>Cox Automotive</span><span>Jan 2025 — Present</span>
        </div>
        <p className="lede" data-rv>
          Cox Automotive hired me as a backend engineer on Spring Boot services and REST APIs. I&rsquo;m now on the founding AI team,
          which sets how agentic workflows get built and adopted across the engineering org.
        </p>
        <ul className="tags" data-rv>{TAGS.map((t) => <li key={t}>{t}</li>)}</ul>
        <div>
          <div className="actions">
            <button type="button" className="more" aria-expanded={open} aria-controls="now-details" onClick={toggle}>
              Details <span ref={chev} aria-hidden="true">↓</span>
            </button>
            <a className="more" href="/jacob-heathcoat-resume.pdf" target="_blank" rel="noopener noreferrer">Résumé (PDF) ↗</a>
          </div>
          <div id="now-details" className="details" ref={panel}>
            <ul>
              <li>Co-built the agent harness now used across nearly all of Product &amp; Engineering.</li>
              <li>Authored most of its agent skills, which drive ~70% of all skill invocations.</li>
              <li>Replaced costly MCP tools with token-efficient skills, and built lean MCP tools where a live integration was needed.</li>
              <li>Administer the harness org-wide and coach engineers on building their own skills and tools.</li>
              <li>Self-driven: building an agent factory on AWS Strands Agents for outage and alert response, PR review, dependency maintenance and defect response.</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}

const ROLES = [
  ['May 2021 — Jan 2025', 'Network Operations Engineer', 'Cox Communications, Phoenix. Reliability redesigns, proactive monitoring, RF and optical signal issues.'],
  ['2012 — 2021', 'Core Technology Technician', 'Cox Communications. Nine years in the field, where the network meets the customer.'],
  ['Aug 2021 — May 2025', 'BS, Software Engineering', 'Arizona State University, alongside the day job.'],
]

export function Earlier() {
  return (
    <section className="band">
      <div className="wrap grid3">
        {ROLES.map(([when, title, body]) => (
          <div key={title} data-rv><span className="mono">{when}</span><h3>{title}</h3><p>{body}</p></div>
        ))}
      </div>
    </section>
  )
}

const PROJECTS = [
  {
    kind: 'Personal · Python, MCP SDK', title: 'Terrarium MCP Server',
    body: 'Agents monitor and control a DIY Matter/Thread terrarium. Mist and heat safety limits are enforced in code, not left to the model.',
    links: [], status: true,
  },
  {
    kind: 'Personal · React, three.js, vector search', title: 'This website',
    body: 'A portfolio you can ask. Hybrid search over a vector index of my own material, an agent loop that can look again, and a 3D map of the index.',
    links: [['Source on GitHub', 'https://github.com/Jheathc1/jhWebsite']],
  },
  {
    kind: 'Client · React Native', title: 'Island of Shared Meaning',
    body: 'A therapy app for Silicon Valley Therapy, shipped on the App Store and Google Play.',
    links: [['App Store', 'https://apps.apple.com/us/app/island-of-shared-meaning/id6738144776'], ['Google Play', 'https://play.google.com/store/apps/details?id=com.svt.ism']],
  },
]

export function Projects() {
  return (
    <section className="band">
      <div className="wrap">
        <p className="mono accent" data-rv>Projects</p>
        <div className="rows">
          {PROJECTS.map((p) => (
            <div className="row" key={p.title} data-rv>
              <h3>{p.title}</h3>
              <div>
                <span className="mono">{p.kind}</span>
                <p>{p.body}</p>
                {p.links.length > 0 && (
                  <span className="row-links">
                    {p.links.map(([label, href]) => <a key={href} href={href} target="_blank" rel="noopener noreferrer">{label} ↗</a>)}
                  </span>
                )}
                {p.status && <TerrariumStatus />}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="band">
      <div className="wrap contact">
        <p className="mono accent" data-rv>Or ask the real one</p>
        <a className="email" href="mailto:jh.heathcoat@gmail.com" data-rv>jh.heathcoat@gmail.com</a>
        <span className="mono">Carmel, Indiana</span>
      </div>
    </footer>
  )
}
