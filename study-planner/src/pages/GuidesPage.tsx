import { Link } from 'react-router'
import { usePageTitle } from '../components/usePageTitle'
import { GUIDES } from '../content/guides'

export function GuidesPage() {
  usePageTitle('Guides')
  return (
    <div className="max-w-3xl">
      <h1 className="text-4xl">Guides</h1>
      <p className="mt-2 text-soft">Short reads on how to study, for when you know what to study.</p>
      <ul className="mt-6 divide-y divide-line border-y border-line">
        {GUIDES.map((g) => (
          <li key={g.slug} className="py-5">
            <h2 className="text-2xl">
              <Link to={`/guides/${g.slug}`} className="link">
                {g.title}
              </Link>
            </h2>
            <p className="mt-2 text-soft">{g.summary}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
