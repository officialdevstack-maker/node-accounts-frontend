import type { ReactNode } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import Seo from '../components/seo'

type StateAction = {
  label: string
  to?: string
  action?: 'reload' | 'back'
}

type StateDefinition = {
  id: string
  label: string
  group: string
  icon: string
  title: string
  description: string
  code?: string
  primary?: StateAction
  secondary?: StateAction
  loading?: boolean
}

const states: StateDefinition[] = [
  {
    id: 'empty',
    label: 'Empty state',
    group: 'Content',
    icon: 'box',
    title: 'Nothing here yet',
    description:
      'When you connect an app, it will show up here. You can explore available apps and add your first one.',
    primary: { label: 'Explore apps', to: '/profile' },
    secondary: { label: 'Learn more', to: '/help' },
  },
  {
    id: 'slow-network',
    label: 'Slow network',
    group: 'Connection',
    icon: 'signal',
    title: 'This is taking longer than usual',
    description:
      'Your connection seems slow. You can keep waiting, or try again when your network is more stable.',
    primary: { label: 'Try again', action: 'reload' },
    secondary: { label: 'Go to help', to: '/help' },
  },
  {
    id: 'offline',
    label: 'No network',
    group: 'Connection',
    icon: 'wifi',
    title: 'You’re offline',
    description:
      'Check your internet connection. We’ll be ready to pick up where you left off when you’re back online.',
    primary: { label: 'Check again', action: 'reload' },
    secondary: { label: 'Go to help', to: '/help' },
  },
  {
    id: 'no-session',
    label: 'No session',
    group: 'Account',
    icon: 'person',
    title: 'Your session has ended',
    description:
      'For your security, you’ve been signed out. Sign in again to continue to your account.',
    primary: { label: 'Sign in', to: '/login' },
    secondary: { label: 'Get help', to: '/help' },
  },
  {
    id: 'not-found',
    label: 'Not found',
    group: 'Errors',
    icon: 'search',
    code: '404',
    title: 'We can’t find that page',
    description:
      'The link may be broken, or the page may have moved. Check the address or head back to your account.',
    primary: { label: 'Back to sign in', to: '/login' },
    secondary: { label: 'Go back', action: 'back' },
  },
  {
    id: 'no-results',
    label: 'No search results',
    group: 'Content',
    icon: 'search',
    title: 'No results found',
    description:
      'We couldn’t find anything matching “quarterly report”. Try a different keyword or check your spelling.',
    primary: { label: 'Clear search', to: '/profile' },
    secondary: { label: 'Browse account', to: '/profile' },
  },
  {
    id: 'loading',
    label: 'Loading',
    group: 'Progress',
    icon: 'loading',
    title: 'Getting things ready',
    description: 'We’re loading your account details. This should only take a moment.',
    loading: true,
  },
  {
    id: 'server-error',
    label: 'Something went wrong',
    group: 'Errors',
    icon: 'alert',
    title: 'We hit a small snag',
    description:
      'Your account is safe, but we couldn’t load this page. Please try again in a moment.',
    primary: { label: 'Try again', action: 'reload' },
    secondary: { label: 'Contact support', to: '/help' },
  },
  {
    id: 'maintenance',
    label: 'Maintenance',
    group: 'Progress',
    icon: 'tools',
    title: 'We’ll be right back',
    description:
      'We’re making a few improvements to keep your account running smoothly. Please check back soon.',
    secondary: { label: 'Visit help center', to: '/help' },
  },
  {
    id: 'access-denied',
    label: 'Access denied',
    group: 'Account',
    icon: 'lock',
    code: '403',
    title: 'You don’t have access',
    description:
      'This page may need a different account or permission. If you think this is a mistake, contact support.',
    primary: { label: 'Go to my account', to: '/profile' },
    secondary: { label: 'Contact support', to: '/help' },
  },
] as const

const iconArtwork: Record<string, ReactNode> = {
  box: (
    <>
      <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
      <path d="m4.5 7.8 7.5 4.4 7.5-4.4M12 12.2V21M8 5.3l8 4.6" />
    </>
  ),
  signal: (
    <>
      <path d="M4 20v-3M9 20v-6M14 20V9M19 20V4" />
      <path d="M3 8c2.5-2.5 5.3-3.7 8.5-3.7" />
      <circle cx="18.5" cy="7" r="2.5" />
    </>
  ),
  wifi: (
    <>
      <path d="M3 9a14 14 0 0 1 18 0M6.5 12.5a9 9 0 0 1 11 0M10 16a3.5 3.5 0 0 1 4 0M12 20h.01" />
      <path d="m4 4 16 16" />
    </>
  ),
  person: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c.5-3.5 3.2-5.5 7-5.5s6.5 2 7 5.5" />
      <path d="m17 5 2 2 3-3" />
    </>
  ),
  search: (
    <>
      <circle cx="10.8" cy="10.8" r="6.8" />
      <path d="m16 16 4.5 4.5M8.5 8.5l4.6 4.6m0-4.6-4.6 4.6" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3 2.8 19h18.4L12 3Z" />
      <path d="M12 9v4M12 16.5h.01" />
    </>
  ),
  tools: (
    <>
      <path d="M14.5 6.5a5 5 0 0 0-6.7 6.7L3 18l3 3 4.8-4.8a5 5 0 0 0 6.7-6.7l-3 3-3-3 3-3Z" />
      <path d="m16 4 4 4" />
    </>
  ),
  lock: (
    <>
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
    </>
  ),
}

const StatePages = () => {
  const { state = 'empty' } = useParams()
  const activeState = states.find((item) => item.id === state)

  if (!activeState) return <Navigate to="/states/empty" replace />

  const groups = [...new Set(states.map((item) => item.group))]

  return (
    <>
      <Seo title={`${activeState.label} state`} noindex />
      <main className="min-h-screen bg-[#f7f8fa] text-slate-900">
        <div className="mx-auto flex min-h-screen max-w-[1440px] flex-col md:flex-row">
          <aside className="w-full shrink-0 border-b border-slate-200 bg-white p-5 md:min-h-screen md:w-72 md:border-b-0 md:border-r md:p-7">
            <Link to="/login" className="inline-flex items-center gap-3 no-underline">
              <span className="grid size-10 place-items-center rounded-xl bg-slate-900 text-lg font-bold text-white">
                S
              </span>
              <span>
                <span className="block text-base font-semibold tracking-tight text-slate-900">
                  spurs
                </span>
                <span className="block text-xs text-slate-500">Account experience</span>
              </span>
            </Link>

            <div className="mt-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Page states
              </p>
              <nav aria-label="State examples" className="mt-3 grid grid-cols-2 gap-1 md:grid-cols-1">
                {groups.map((group) => (
                  <div key={group} className="contents">
                    <p className="col-span-2 mb-1 mt-4 px-3 text-xs font-medium text-slate-400 first:mt-1 md:col-span-1">
                      {group}
                    </p>
                    {states
                      .filter((item) => item.group === group)
                      .map((item) => (
                        <Link
                          key={item.id}
                          to={`/states/${item.id}`}
                          aria-current={activeState.id === item.id ? 'page' : undefined}
                          className={`rounded-lg px-3 py-2 text-sm no-underline transition-colors ${
                            activeState.id === item.id
                              ? 'bg-blue-50 font-medium text-blue-700'
                              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                          }`}
                        >
                          {item.label}
                        </Link>
                      ))}
                  </div>
                ))}
              </nav>
            </div>

            <div className="mt-8 hidden rounded-xl bg-slate-50 p-4 md:block">
              <p className="text-sm font-medium text-slate-800">A better experience</p>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                Clear guidance keeps people moving, even when something doesn’t go to plan.
              </p>
            </div>
          </aside>

          <section className="flex min-h-[70vh] flex-1 flex-col px-5 py-6 md:min-h-screen md:px-12 md:py-10">
            <header className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm text-slate-500">Experience patterns / {activeState.group}</p>
                <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-900">
                  {activeState.label}
                </h1>
              </div>
              <Link
                to="/profile"
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 no-underline hover:bg-slate-50"
              >
                Back to account
              </Link>
            </header>

            <div className="grid flex-1 place-items-center py-10">
              <article
                className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white px-7 py-12 text-center shadow-[0_12px_40px_-24px_rgba(15,23,42,0.22)] sm:px-12"
                aria-live={activeState.loading ? 'polite' : undefined}
              >
                {activeState.code ? (
                  <p className="mb-5 text-xs font-semibold tracking-[0.2em] text-slate-400">
                    ERROR {activeState.code}
                  </p>
                ) : null}
                <div className="mx-auto mb-7 grid size-20 place-items-center rounded-[28px] bg-blue-50 text-blue-700">
                  {activeState.loading ? (
                    <span
                      className="size-8 animate-spin rounded-full border-[3px] border-blue-200 border-t-blue-700 motion-reduce:animate-none"
                      role="status"
                      aria-label="Loading"
                    />
                  ) : (
                    <svg
                      className="size-9 fill-none stroke-current"
                      viewBox="0 0 24 24"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      {iconArtwork[activeState.icon]}
                    </svg>
                  )}
                </div>
                <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                  {activeState.title}
                </h2>
                <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">
                  {activeState.description}
                </p>
                {activeState.loading ? (
                  <div className="mx-auto mt-8 grid max-w-sm gap-3" aria-hidden="true">
                    <span className="h-3 animate-pulse rounded-full bg-slate-100" />
                    <span className="h-3 w-4/5 animate-pulse rounded-full bg-slate-100" />
                    <span className="h-3 w-3/5 animate-pulse rounded-full bg-slate-100" />
                  </div>
                ) : null}
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                  {[activeState.primary, activeState.secondary].map((action, index) => {
                    if (!action) return null
                    const className =
                      index === 0
                        ? 'rounded-full bg-blue-700 px-5 py-2.5 text-sm font-medium text-white no-underline hover:bg-blue-800'
                        : 'rounded-full border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 no-underline hover:bg-slate-50'

                    return action.to ? (
                      <Link key={action.label} to={action.to} className={className}>
                        {action.label}
                      </Link>
                    ) : (
                      <button
                        key={action.label}
                        type="button"
                        onClick={() =>
                          action.action === 'back'
                            ? window.history.back()
                            : window.location.reload()
                        }
                        className={className}
                      >
                        {action.label}
                      </button>
                    )
                  })}
                </div>
              </article>
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-400">
              <span>Spurs account · Experience patterns</span>
              <Link to="/help" className="text-slate-500 hover:text-slate-800">
                Need help?
              </Link>
            </footer>
          </section>
        </div>
      </main>
    </>
  )
}

export default StatePages
