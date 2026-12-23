import { Link } from 'react-router'
import { usePageTitle } from '../components/usePageTitle'

export function NotFoundPage() {
  usePageTitle('Page not found')
  return (
    <div className="max-w-2xl">
      <h1 className="text-4xl">Page not found</h1>
      <p className="mt-3 text-soft">This address doesn't lead anywhere. Your plan is safe.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link to="/today" className="btn btn-main">
          Go to Today
        </Link>
        <Link to="/" className="btn">
          Home
        </Link>
      </div>
    </div>
  )
}
