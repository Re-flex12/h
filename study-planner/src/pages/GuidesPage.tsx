import { Link } from 'react-router'
import { usePageTitle } from '../components/usePageTitle'
import { GUIDES } from '../content/guides'

export function GuidesPage() {
  usePageTitle('Guides')
  return (
    <div className="max-w-3xl">
      <h1 className="text-4xl">Guides</h1>
      <p className="mt-2 text-soft">Four short reads on how to study.</p>
      <ul className="mt-6 space-y-6">
        {GUIDES.map((g) => (
          <li key={g.slug}>
            <h2 className="text-xl">
              <Link to={`/guides/${g.slug}`} className="link">
                {g.title}
              </Link>
            </h2>
            <p className="mt-0.5 text-soft">{g.summary}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
