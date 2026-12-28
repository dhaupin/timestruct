/**
 * routes.jsx - the site's client routes, one { path, element } per page.
 *
 * AppLayout renders this list and then the shell's NotFound. Keep the paths in
 * sync with site.config.js (the sitemap/SSR list) and pages/seo.js (the extra
 * prerender routes).
 *
 * Site-owned: `update` never overwrites this file.
 */
import Home from './Home.jsx'
import Rules from './Rules.jsx'
import Why from './Why.jsx'
import Terms from './Terms.jsx'
import Privacy from './Privacy.jsx'

export const routes = [
  { path: '/', element: <Home /> },
  { path: '/rules', element: <Rules /> },
  { path: '/why', element: <Why /> },
  { path: '/terms', element: <Terms /> },
  { path: '/privacy', element: <Privacy /> },
]
