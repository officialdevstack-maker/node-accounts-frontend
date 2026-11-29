import type { ReactNode } from 'react'

export type KycIconName = 'check' | 'lock' | 'clock' | 'alert' | 'file' | 'chevron' | 'shield'

const paths: Record<KycIconName, ReactNode> = {
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  alert: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5" />
      <path d="M12 16v.01" />
    </>
  ),
  file: (
    <>
      <path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 6.5 20V4a.5.5 0 0 1 .5-.5z" />
      <path d="M14 3.5V8h4" />
    </>
  ),
  chevron: <path d="m9 6 6 6-6 6" />,
  shield: <path d="M12 3 4.5 6v5.5c0 4.4 3 8 7.5 9.5 4.5-1.5 7.5-5.1 7.5-9.5V6z" />,
}

export const KycIcon = ({ name }: { name: KycIconName }) => (
  <svg className="profile-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    {paths[name]}
  </svg>
)
