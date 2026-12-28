/**
 * pages/Home.jsx - the front door.
 *
 * The claim is one line, the artifact is the code block, and the three cards
 * are what the code block does. The prose that argues lives in shared/why.md
 * and shared/rules.md - rendered on the landing and projected into the docs
 * half by `coreforge sync` - so the landing only says what this is and where
 * to go next.
 */
import usePageMeta from '../hooks/usePageMeta.js'
import site, { routeMeta } from '../site.js'

export default function Home() {
  const meta = routeMeta('/')
  usePageMeta({ siteUrl: site.url, path: '/', title: meta.title, description: meta.description })
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <p className="eyebrow">{site.name}</p>
          <h1>{site.tagline}</h1>
          <p className="lede">
            Every record carries a counter for order and a stamp for humans, and the stamp names the
            clock that produced it. An unlabelled timestamp is a rumour: it reads like a fact and
            answers to nobody.
          </p>
          <div className="cta-row">
            <a className="btn btn-primary" href={`${site.docs.url}/spec/`}>Read the spec</a>
            <a className="btn btn-ghost" href="https://www.npmjs.com/package/timestruct">npm i timestruct</a>
          </div>
          <pre className="code">
            <span className="cm"># instant and local reading together, or neither</span>{'\n'}
            <span className="k">2026-12-27T11:24:07Z</span> (America/New_York 06:24, EST){'\n\n'}
            <span className="cm"># and the linter that refuses the rest</span>{'\n'}
            {'$ timestruct lint records.jsonl\n'}
            <span className="k">timestruct: record 2: no clock source [no-clock]</span>{'\n'}
            timestruct: FAIL (3 records, 1 refused)
          </pre>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <p className="band-kicker">the three refusals</p>
          <p className="band-line">
            Order is <span className="accent">logical</span>, the stamp is{' '}
            <span className="accent">both halves</span>, and a record that cannot name its clock says{' '}
            <span className="accent">unknown</span>.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="grid">
            <div className="card">
              <h3><span className="glyph">=</span>A counter, not a clock</h3>
              <p>
                <code>mono</code> orders records and survives a crash: write a temp file, fsync,
                rename. Wall time is metadata and never the tiebreaker - two machines that disagree
                by six days still agree on the order.
              </p>
            </div>
            <div className="card">
              <h3><span className="glyph">~</span>A format that reads back</h3>
              <p>
                <code>parseStamp</code> checks the halves against each other. A stamp whose local
                reading is not what its instant is in its own zone is refused, because that is the
                record that looks authoritative and is not.
              </p>
            </div>
            <div className="card">
              <h3><span className="glyph">x</span>A linter with no opinion on style</h3>
              <p>
                No clock, not two halves, halves that disagree, a counter that does not advance, a
                skew past an hour: refused. A skew past a minute is carried with the record.
                Everything else is style.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="cta-row">
            <a className="btn btn-primary" href="/rules">The six rules</a>
            <a className="btn btn-ghost" href="/why">Why it exists</a>
            <a className="btn btn-ghost" href={site.repo}>Source</a>
          </div>
        </div>
      </section>
    </>
  )
}
