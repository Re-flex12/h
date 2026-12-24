import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { usePageTitle } from '../components/usePageTitle'
import { LEGAL, SITE_NAME, TERMS_VERSION } from '../config'
import { formatDate } from '../domain/dates'

// Plain-language starting point, not legal advice. When you change the meaning
// of either page, also change TERMS_VERSION in src/config.ts.

const Email = () => (
  <a href={`mailto:${LEGAL.contactEmail}`} className="link break-words">
    {LEGAL.contactEmail}
  </a>
)

function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  usePageTitle(title)
  return (
    <article className="max-w-2xl [&_h2]:mt-8 [&_h2]:text-2xl [&_li]:mt-2 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6">
      <h1 className="text-4xl">{title}</h1>
      <p className="text-soft">
        Last updated {formatDate(TERMS_VERSION, 'long')} {TERMS_VERSION.slice(0, 4)}
      </p>
      {children}
    </article>
  )
}

export function TermsPage() {
  return (
    <LegalPage title="Terms of Service">
      <p>
        These terms are an agreement between you and {LEGAL.operator} (“we”), who runs {SITE_NAME}. By creating an
        account or using the site, you agree to them and to the{' '}
        <Link to="/privacy" className="link">
          Privacy Policy
        </Link>
        . If you don't agree, please don't use the site.
      </p>
      <h2>Who can have an account</h2>
      <p>
        You must be at least 13. If you're under 18, or under the age of adulthood where you live, you need a parent or
        guardian's permission. You can use the planner without an account.
      </p>
      <h2>Your account</h2>
      <ul>
        <li>Use an email address that belongs to you, and keep your password private.</li>
        <li>
          Tell us at <Email /> if you think someone else has got into your account.
        </li>
        <li>You can delete your account at any time on the Account page.</li>
      </ul>
      <h2>What the planner does and doesn't do</h2>
      <p>
        {SITE_NAME} suggests a schedule from the information you give it. It can't promise any grade or result, and it
        doesn't replace advice from your school or teachers. Always check your exam dates and requirements with them.
      </p>
      <h2>Fair use</h2>
      <p>
        Don't break the law with the site, try to get into other people's accounts, disrupt the service, or upload
        anything harmful. We may suspend accounts that do.
      </p>
      <h2>Your content</h2>
      <p>
        Your subjects, topics, to-dos, homework and study history belong to you. We only store and process them to
        provide the planner to you. The site's own design, code and guides belong to us.
      </p>
      <h2>Availability</h2>
      <p>
        The site is free and provided as it is. We try to keep it working and your plan safe, but we can't promise it
        will always be available or free of mistakes. We may change or stop features. You can export a copy of your plan
        from Settings at any time, and we recommend it.
      </p>
      <h2>Our responsibility to you</h2>
      <p>
        As far as the law allows, we aren't responsible for indirect losses, or for losses from relying on the schedule
        or from lost data. Nothing in these terms limits responsibility that can't legally be limited, or takes away
        your rights as a consumer.
      </p>
      <h2>Changes and ending</h2>
      <p>
        If we change these terms in a way that matters, we'll ask you to accept the new version when you next use your
        account. You can stop using the site whenever you like. We may close accounts that break these terms, or if we
        stop running the site, and we'll give notice where we reasonably can.
      </p>
      <h2>Law and contact</h2>
      <p>
        These terms follow the laws of {LEGAL.jurisdiction}. If you're a consumer elsewhere, you keep the protection of
        your local laws. Questions? Email <Email />.
      </p>
    </LegalPage>
  )
}

export function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <p>
        {LEGAL.operator} runs {SITE_NAME} and is responsible for your personal data. You can write to <Email />.
      </p>
      <h2>Without an account</h2>
      <p>
        Your plan, to-dos, homework and settings stay in your browser. They aren't sent to us. Clearing your browser's
        data deletes them.
      </p>
      <h2>With an account</h2>
      <p>We store:</p>
      <ul>
        <li>your email address and an encrypted (hashed) form of your password, which we can't read</li>
        <li>your plan: subjects, exam dates, topics, study times, schedule, to-dos, homework and study history</li>
        <li>which version of the terms you accepted, and when</li>
        <li>
          technical records such as log-in times, IP address and browser type, kept by our account provider for
          security.
        </li>
      </ul>
      <p>
        Please don't put sensitive personal information in topic names, to-dos or homework. The planner doesn't need it.
      </p>
      <h2>Why we use it</h2>
      <p>
        We use this data to run your account, sync your plan between devices, keep accounts secure and send essential
        emails such as password resets. We don't show adverts, send marketing, use analytics or sell your data.
      </p>
      <h2>Who else handles it</h2>
      <p>
        Accounts and plans are stored by{' '}
        <a href="https://supabase.com/privacy" className="link">
          Supabase
        </a>{' '}
        in {LEGAL.dataRegion}. The company that hosts this website also receives your IP address when you load a page,
        as with any site. Our providers may process some data in other countries, using the legal safeguards that apply.
        Otherwise we only share data if the law requires it.
      </p>
      <h2>How long we keep it</h2>
      <p>
        We keep it for as long as you have an account. If you delete your account, your account and plan are removed
        from our database straight away. Copies in our providers' backups and security logs are deleted later, on their
        normal schedule.
      </p>
      <h2>Your choices</h2>
      <p>
        You can export your plan or clear it in Settings, and delete your account on the Account page. Depending on
        where you live, you may also have the right to see, correct, move or limit the use of your data, and to complain
        to a data protection authority. Email us and we'll help.
      </p>
      <h2>Children</h2>
      <p>
        Accounts are for people aged 13 and over, with a parent or guardian's permission if under 18. If you think a
        younger child has made an account, tell us and we'll delete it.
      </p>
      <h2>Browser storage</h2>
      <p>
        We store your plan, your settings and, if you log in, what keeps you logged in. The site needs these to work. We
        don't use tracking cookies.
      </p>
      <h2>Changes</h2>
      <p>If we change this policy in a way that matters, we'll ask you to accept the new version.</p>
    </LegalPage>
  )
}
