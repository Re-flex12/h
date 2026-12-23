import { Link } from 'react-router'
import { usePageTitle } from '../components/usePageTitle'

export function AboutPage() {
  usePageTitle('About')
  return (
    <div className="max-w-2xl">
      <h1 className="text-4xl">About</h1>
      <div className="mt-5 space-y-4 text-lg">
        <p>Hi, my name's Hamza.</p>
        <p>
          I wanted to create a tool for effective studying. When you have a few exams coming up, working out what to do
          first can feel harder than the studying itself, and it's easy to spend your time planning, or worrying, and not
          get much done.
        </p>
        <p>
          So this planner makes that decision for you. You tell it your exams, your topics and how much time you have. It
          gives you a short list for today, spends more time on the topics you find hard, and brings them back on
          different days so they stick.
        </p>
        <p>
          Life gets in the way sometimes, so if you miss a day, your sessions simply move. There are no streaks to lose
          and nothing here will tell you off.
        </p>
        <p>I hope it helps you sit down, start, and feel a bit calmer about what's ahead. Good luck!</p>
      </div>
      <Link to="/planner" className="btn btn-main mt-8">
        Plan my studying
      </Link>
    </div>
  )
}
