/**
 * pages/Rules.jsx - the rules, written once.
 *
 * The prose is `web/src/shared/rules.md`: this page renders it and
 * `coreforge sync` projects the same file into `docs/rules.md`, so the landing
 * and the reference cannot drift into two versions of the same law.
 */
import usePageMeta from '../hooks/usePageMeta.js'
import site, { routeMeta } from '../site.js'
import Markdown from '../components/Markdown.jsx'
import source from '../shared/rules.md?raw'

export default function Rules() {
  const meta = routeMeta('/rules')
  usePageMeta({ siteUrl: site.url, path: '/rules', title: meta.title, description: meta.description })
  return (
    <>
      <section className="section">
        <div className="wrap">
          <p className="eyebrow">rules</p>
          <h1>The six rules</h1>
          <p className="lede">{meta.description}</p>
        </div>
      </section>
      <section className="section">
        <div className="wrap">
          <Markdown source={source} />
        </div>
      </section>
    </>
  )
}
