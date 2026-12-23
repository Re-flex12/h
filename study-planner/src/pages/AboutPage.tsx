import { Link } from 'react-router'
import { usePageTitle } from '../components/usePageTitle'

// EDIT ME: everything in the dashed box below is placeholder text.
export function AboutPage() {
  usePageTitle('About')
  return (
    <div className="max-w-2xl">
      <h1 className="text-4xl">About</h1>
      <div className="mt-6 space-y-4 rounded-xl border-2 border-dashed border-field p-5">
        <p className="font-semibold">[Placeholder: replace this text in src/pages/AboutPage.tsx]</p>
        <p>[Who you are, in one or two sentences.]</p>
        <p>[Why you made this planner and who it's for.]</p>
        <p>[How people can contact you or send feedback.]</p>
      </div>
      <Link to="/planner" className="btn btn-main mt-8">
        Plan my studying
      </Link>
    </div>
  )
}
