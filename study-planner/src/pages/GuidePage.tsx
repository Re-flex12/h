import { Link, useParams } from 'react-router'
import { usePageTitle } from '../components/usePageTitle'
import { GUIDES } from '../content/guides'
import { NotFoundPage } from './NotFoundPage'

export function GuidePage() {
  const { slug } = useParams()
  const guide = GUIDES.find((g) => g.slug === slug)
  usePageTitle(guide?.title)
  if (!guide) return <NotFoundPage />

  return (
    <article className="max-w-2xl">
      <Link to="/guides" className="btn-text -ml-2">
        All guides
      </Link>
      <h1 className="mt-2 text-4xl">{guide.title}</h1>
      <div className="mt-5 text-lg [&_h2]:mt-8 [&_h2]:text-2xl [&_li]:mt-2 [&_ol]:mt-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6">
        {guide.body}
      </div>
      <div className="mt-10 border-t border-line pt-6">
        <p>{guide.closing}</p>
        <Link to="/planner" className="btn btn-main mt-4">
          Open the planner
        </Link>
      </div>
    </article>
  )
}
