import { useState, type ReactNode } from 'react'
import {
  Casper,
  CasperAvatar,
  builtInFaces,
  casperLibrary,
  casperStateGroups,
  customFaces,
  gestures,
  spinnerStates,
  useCasper,
} from './casper'

const SAMPLE_LINE =
  "Hi! I'm the guide on this portfolio. Hover any section and I'll tell you what it's about."

const GUIDE_CARDS = [
  {
    title: 'About',
    body: 'Who you are, in a few lines.',
    line: 'This is the About section. In a few lines it says who you are and what you love building.',
  },
  {
    title: 'Projects',
    body: 'Case studies, one card each.',
    line: 'Projects! Each card opens a case study: the problem, what was built, and how it turned out.',
    face: 'star',
  },
  {
    title: 'Experience',
    body: 'Roles and highlights, in order.',
    line: "Experience, in order. I'll point out the highlights so nobody misses them.",
    state: 'proud',
  },
  {
    title: 'Contact',
    body: 'The fastest way to reach you.',
    line: 'Like what you see? This is the fastest way to get in touch.',
    face: 'heart',
  },
]

const THINGS_TO_TRY: [string, string][] = [
  ['Move the pointer', 'Casper follows it with its head.'],
  ['Hover or Tab to Casper', 'It leans in, curious.'],
  ['Click (or Enter)', 'Bounce, nod, spin, in turn, with a happy hop.'],
  ['Double-click', 'Celebrates with star eyes.'],
  ['Click 5 times fast', 'Gets cross, then laughs it off.'],
  ['Keep clicking', 'Gets dizzy.'],
  ['Hover a guide card', 'Looks at the card and explains it.'],
  ['Turn on floating and drag it', 'Surprised while carried, happy when dropped.'],
  ['Leave it alone', 'Bored → drowsy → asleep. Move to wake it.'],
  ['Switch tabs and come back', 'Says welcome back.'],
  ['Scroll very fast', 'Gets excited.'],
  ['Press Esc', 'Closes the speech bubble.'],
]

function Panel({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="panel">
      <header className="panel__head">
        <h2>{title}</h2>
        {hint && <p>{hint}</p>}
      </header>
      {children}
    </section>
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)} />
      <span className="toggle__track" aria-hidden="true" />
      {label}
    </label>
  )
}

export function App({ fast }: { fast: boolean }) {
  const casper = useCasper()
  const { view } = casper
  const [floating, setFloating] = useState(false)
  const [follow, setFollow] = useState(true)
  const [muted, setMuted] = useState(false)
  const [size, setSize] = useState(260)
  const [line, setLine] = useState(SAMPLE_LINE)
  const [lineFace, setLineFace] = useState('')

  const shownState = view.reported ?? view.state

  return (
    <div className="page">
      <header className="top">
        <div className="brand">
          <CasperAvatar size={40} settleAfterMs={1} followPointer={false} ariaLabel="Casper" />
          <div>
            <h1>Casper Lab</h1>
            <p>Mascot playground for the portfolio</p>
          </div>
        </div>
        <ul className="specs" aria-label="Design specs">
          <li>Cloudee shape</li>
          <li>
            <i className="swatch" style={{ background: '#4ab5b5' }} /> Body #4AB5B5
          </li>
          <li>
            <i className="swatch" style={{ background: '#0e2a2a' }} /> Eyes #0E2A2A
          </li>
          <li>
            <a href={fast ? '?' : '?fast'}>{fast ? 'Fast timers: on' : 'Fast timers: off'}</a>
          </li>
        </ul>
      </header>

      <main className="lab">
        <div className="stage-col">
          <div className="stage">
            {floating && (
              <div className="stage__empty">
                <p>Casper is floating in the corner, as it will on the portfolio. Drag it anywhere.</p>
                <button type="button" className="btn" onClick={() => setFloating(false)}>
                  Dock it back here
                </button>
              </div>
            )}
            <Casper mode={floating ? 'floating' : 'docked'} size={floating ? undefined : size} followPointer={follow} muted={muted} />
          </div>

          <div className="readout" aria-live="off">
            <span>
              State <b>{shownState}</b>
              {view.heldState ? (
                <button type="button" className="link" onClick={() => casper.holdState(null)}>
                  release
                </button>
              ) : (
                <em>auto</em>
              )}
            </span>
            <span>
              Face <b>{view.face ?? 'from state'}</b>
              {view.heldFace ? (
                <button type="button" className="link" onClick={() => casper.holdFace(null)}>
                  release
                </button>
              ) : (
                <em>auto</em>
              )}
            </span>
          </div>

          <div className="options">
            <Toggle label="Follow pointer" checked={follow} onChange={setFollow} />
            <Toggle label="Muted" checked={muted} onChange={setMuted} />
            <Toggle label="Float like on the portfolio" checked={floating} onChange={setFloating} />
            <label className={`range ${floating ? 'is-off' : ''}`}>
              Size <b>{size}px</b>
              <input
                type="range"
                min={140}
                max={340}
                step={10}
                value={size}
                disabled={floating}
                onChange={event => setSize(Number(event.target.value))}
              />
            </label>
          </div>
        </div>

        <div className="panel-col">
          <Panel title="Faces" hint="Click a face to hold it. Drawn faces come from casper-library.json — add more there.">
            <div className="faces">
              <button
                type="button"
                className={`face ${view.heldFace === null ? 'is-on' : ''}`}
                onClick={() => casper.holdFace(null)}
              >
                <span className="face__auto">Auto</span>
                <span className="face__name">let states decide</span>
              </button>
              {[...builtInFaces, ...customFaces].map(face => (
                <button
                  key={face}
                  type="button"
                  className={`face ${view.heldFace === face ? 'is-on' : ''}`}
                  aria-pressed={view.heldFace === face}
                  onClick={() => casper.holdFace(view.heldFace === face ? null : face)}
                >
                  <CasperAvatar
                    library={casperLibrary}
                    face={face}
                    size={64}
                    settleAfterMs={1200}
                    ariaLabel={`Casper with the ${face} face`}
                  />
                  <span className="face__name">
                    {face}
                    {customFaces.includes(face) && <i className="tag">drawn</i>}
                  </span>
                </button>
              ))}
            </div>
          </Panel>

          <Panel title="Gestures" hint="Laid over whatever plays.">
            <div className="row">
              {gestures.map(gesture => (
                <button key={gesture} type="button" className="btn" onClick={() => casper.poke(gesture)}>
                  {gesture}
                </button>
              ))}
            </div>
          </Panel>

          <Panel title="Make Casper talk" hint="How explanations will look on the portfolio.">
            <form
              className="say"
              onSubmit={event => {
                event.preventDefault()
                if (line.trim()) casper.say(line.trim(), { face: lineFace || undefined })
              }}
            >
              <textarea value={line} rows={3} onChange={event => setLine(event.target.value)} aria-label="What Casper says" />
              <div className="row">
                <select value={lineFace} onChange={event => setLineFace(event.target.value)} aria-label="Face while talking">
                  <option value="">Face: from state</option>
                  {[...builtInFaces, ...customFaces].map(face => (
                    <option key={face} value={face}>
                      Face: {face}
                    </option>
                  ))}
                </select>
                <button type="submit" className="btn btn--primary">
                  Speak
                </button>
              </div>
            </form>
          </Panel>

          <Panel title="States" hint="Every state of the catalogue. Dotted ones turn Casper into a spinner.">
            <button
              type="button"
              className={`chip chip--auto ${view.heldState === null ? 'is-on' : ''}`}
              onClick={() => casper.holdState(null)}
            >
              Auto (brain)
            </button>
            {casperStateGroups.map(group => (
              <div key={group.label} className="group">
                <h3>{group.label}</h3>
                <div className="chips">
                  {group.states.map(state => (
                    <button
                      key={state}
                      type="button"
                      className={`chip ${view.heldState !== null && shownState === state ? 'is-on' : ''} ${spinnerStates.has(state) ? 'chip--spinner' : ''}`}
                      onClick={() => casper.holdState(state)}
                    >
                      {state}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </Panel>
        </div>
      </main>

      <section className="guide">
        <header>
          <h2>Guide preview</h2>
          <p>
            Hover a card, or Tab to it. Casper turns to look at it and explains it. On the portfolio, any element with a{' '}
            <code>data-casper</code> line gets this.
          </p>
        </header>
        <div className="cards">
          {GUIDE_CARDS.map(card => (
            <article
              key={card.title}
              className="card"
              tabIndex={0}
              data-casper={card.line}
              data-casper-face={card.face}
              data-casper-state={card.state}
            >
              <span className="card__tag">Sample</span>
              <h3>{card.title}</h3>
              <p>{card.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="try">
        <h2>Things to try</h2>
        <dl>
          {THINGS_TO_TRY.map(([what, result]) => (
            <div key={what}>
              <dt>{what}</dt>
              <dd>{result}</dd>
            </div>
          ))}
        </dl>
      </section>

      <footer className="foot">
        Built on <a href="https://github.com/smontlouis/bible-strong-avatar-lab">bible-strong-avatar-lab</a> (MIT).
      </footer>
    </div>
  )
}
