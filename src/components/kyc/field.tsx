import { useId, type ReactNode } from 'react'

type Props = {
  label: string
  hint?: string
  error?: string | undefined
  children: (control: { id: string; describedBy: string | undefined; invalid: boolean }) => ReactNode
}

export const Field = ({ label, hint, error, children }: Props) => {
  const id = useId()
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  return (
    <div className="kyc-field">
      <label className="kyc-label" htmlFor={id}>{label}</label>
      {children({ id, describedBy, invalid: Boolean(error) })}
      {error ? (
        <span id={`${id}-error`} role="alert" className="kyc-error">{error}</span>
      ) : hint ? (
        <span id={`${id}-hint`} className="kyc-hint">{hint}</span>
      ) : null}
    </div>
  )
}
