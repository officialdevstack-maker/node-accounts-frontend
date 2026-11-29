import { useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import {
  ADDRESS_PROOF_OPTIONS,
  checkIdNumber,
  describeError,
  idFormatHint,
  maxBirthDate,
  NIGERIAN_STATES,
  submitStep,
  type KycData,
} from '../../lib/kyc'
import { Field } from './field'
import FileField from './file-field'
import { KycIcon } from './icons'

type FormProps = {
  kyc: KycData | null
  onSubmitted: (kyc: KycData, message: string) => void
  onUnauthorized: () => void
}

const SecureNote = ({ children }: { children: ReactNode }) => (
  <p className="kyc-secure">
    <KycIcon name="shield" />
    <span>{children}</span>
  </p>
)

const Banner = ({ message }: { message: string | null }) =>
  message ? <p role="alert" className="kyc-notice is-error">{message}</p> : null

export const Tier1Form = ({
  kyc,
  defaults,
  onSubmitted,
  onUnauthorized,
}: FormProps & { defaults: { fullName: string; phone: string } }) => {
  const [form, setForm] = useState({
    bvn: '',
    fullName: kyc?.fullName || defaults.fullName,
    dateOfBirth: kyc?.dateOfBirth ?? '',
    phone: kyc?.phone || defaults.phone,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [banner, setBanner] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const update =
    (field: keyof typeof form, errorKey: string) => (e: ChangeEvent<HTMLInputElement>) => {
      const value = field === 'bvn' ? e.target.value.replace(/\D/g, '').slice(0, 11) : e.target.value
      setForm((prev) => ({ ...prev, [field]: value }))
      setErrors((prev) => (prev[errorKey] ? { ...prev, [errorKey]: '' } : prev))
    }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBanner(null)
    setErrors({})
    const bvn = form.bvn.replace(/\s+/g, '')
    const fullName = form.fullName.trim().replace(/\s+/g, ' ')
    const phone = form.phone.trim()
    const next: Record<string, string> = {}
    if (!/^\d{11}$/.test(bvn)) next.bvn = 'BVN must be exactly 11 digits.'
    if (fullName.split(' ').filter(Boolean).length < 2 || fullName.length > 180) {
      next.full_name = 'Enter your first and last names as registered with your BVN.'
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.dateOfBirth)) next.date_of_birth = 'Enter a valid date of birth.'
    else if (form.dateOfBirth > maxBirthDate()) next.date_of_birth = 'You must be at least 16 years old.'
    if (!/^\+?[0-9\s-]{7,20}$/.test(phone)) next.phone = 'Enter a valid phone number.'
    if (Object.keys(next).length) return setErrors(next)

    setBusy(true)
    try {
      const { data, message } = await submitStep(1, {
        bvn,
        full_name: fullName,
        date_of_birth: form.dateOfBirth,
        phone,
      })
      onSubmitted(data.kyc, message)
    } catch (err) {
      const failure = describeError(err)
      if (failure.unauthorized) return onUnauthorized()
      setErrors(failure.fields)
      setBanner(Object.keys(failure.fields).length ? 'Please fix the highlighted fields.' : failure.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="kyc-form">
      <Field label="BVN" hint="Dial *565*0# on the phone linked to your bank to see your BVN." error={errors.bvn}>
        {(c) => (
          <input id={c.id} className="kyc-input" type="text" inputMode="numeric" autoComplete="off" maxLength={11}
            placeholder="11-digit BVN" aria-describedby={c.describedBy} aria-invalid={c.invalid}
            value={form.bvn} onChange={update('bvn', 'bvn')} />
        )}
      </Field>
      <Field label="Full name as registered with your BVN" error={errors.full_name}>
        {(c) => (
          <input id={c.id} className="kyc-input" type="text" autoComplete="name" aria-describedby={c.describedBy}
            aria-invalid={c.invalid} value={form.fullName} onChange={update('fullName', 'full_name')} />
        )}
      </Field>
      <div className="kyc-grid">
        <Field label="Date of birth" error={errors.date_of_birth}>
          {(c) => (
            <input id={c.id} className="kyc-input" type="date" autoComplete="bday" max={maxBirthDate()}
              aria-describedby={c.describedBy} aria-invalid={c.invalid} value={form.dateOfBirth}
              onChange={update('dateOfBirth', 'date_of_birth')} />
          )}
        </Field>
        <Field label="Phone number" error={errors.phone}>
          {(c) => (
            <input id={c.id} className="kyc-input" type="tel" autoComplete="tel" placeholder="+234…"
              aria-describedby={c.describedBy} aria-invalid={c.invalid} value={form.phone}
              onChange={update('phone', 'phone')} />
          )}
        </Field>
      </div>
      <SecureNote>Your BVN is encrypted. Only the last four digits are ever shown, to you or to reviewers.</SecureNote>
      <Banner message={banner} />
      <div className="kyc-actions">
        <button type="submit" className="profile-button is-primary" disabled={busy}>
          {busy ? 'Submitting…' : 'Submit for review'}
        </button>
      </div>
    </form>
  )
}

export const Tier2Form = ({
  kyc,
  idTypes,
  onSubmitted,
  onUnauthorized,
}: FormProps & { idTypes: Record<string, string> }) => {
  const types = Object.entries(idTypes)
  const [idType, setIdType] = useState(
    kyc?.tier2IdType && idTypes[kyc.tier2IdType] ? kyc.tier2IdType : (types[0]?.[0] ?? ''),
  )
  const [idNumber, setIdNumber] = useState('')
  const [docs, setDocs] = useState({
    document: kyc?.documents.document ?? false,
    selfie: kyc?.documents.selfie ?? false,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [banner, setBanner] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const clear = (key: string) => setErrors((prev) => (prev[key] ? { ...prev, [key]: '' } : prev))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBanner(null)
    setErrors({})
    const next: Record<string, string> = {}
    if (!idType) next.id_type = 'Choose an ID type.'
    else {
      const problem = checkIdNumber(idType, idNumber)
      if (problem) next.id_number = problem
    }
    if (!docs.document) next.document = 'Upload a photo of your ID first.'
    if (!docs.selfie) next.selfie = 'Upload a selfie first.'
    if (Object.keys(next).length) return setErrors(next)

    setBusy(true)
    try {
      const { data, message } = await submitStep(2, { id_type: idType, id_number: idNumber.trim() })
      onSubmitted(data.kyc, message)
    } catch (err) {
      const failure = describeError(err)
      if (failure.unauthorized) return onUnauthorized()
      setErrors(failure.fields)
      setBanner(Object.keys(failure.fields).length ? 'Please fix the highlighted fields.' : failure.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="kyc-form">
      <div className="kyc-grid">
        <Field label="ID type" error={errors.id_type}>
          {(c) => (
            <select id={c.id} className="kyc-input" aria-describedby={c.describedBy} aria-invalid={c.invalid}
              value={idType} onChange={(e) => { setIdType(e.target.value); clear('id_type'); clear('id_number') }}>
              {types.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          )}
        </Field>
        <Field label="ID number" hint={idFormatHint(idType) ? `Format: ${idFormatHint(idType)}.` : undefined} error={errors.id_number}>
          {(c) => (
            <input id={c.id} className="kyc-input" type="text" autoComplete="off" maxLength={32}
              aria-describedby={c.describedBy} aria-invalid={c.invalid} value={idNumber}
              onChange={(e) => { setIdNumber(e.target.value); clear('id_number') }} />
          )}
        </Field>
      </div>
      <FileField kind="document" label="Photo of your ID"
        hint="PNG, JPEG or PDF, up to 5 MB. Make sure all four corners are visible."
        uploaded={docs.document} error={errors.document}
        onUploaded={() => { setDocs((prev) => ({ ...prev, document: true })); clear('document') }}
        onUnauthorized={onUnauthorized} />
      <FileField kind="selfie" label="Selfie"
        hint="PNG or JPEG, up to 5 MB. Face the camera in good light."
        uploaded={docs.selfie} capture error={errors.selfie}
        onUploaded={() => { setDocs((prev) => ({ ...prev, selfie: true })); clear('selfie') }}
        onUnauthorized={onUnauthorized} />
      <SecureNote>Documents are stored privately and only opened by an administrator during review.</SecureNote>
      <Banner message={banner} />
      <div className="kyc-actions">
        <button type="submit" className="profile-button is-primary" disabled={busy}>
          {busy ? 'Submitting…' : 'Submit for review'}
        </button>
      </div>
    </form>
  )
}

export const Tier3Form = ({ kyc, onSubmitted, onUnauthorized }: FormProps) => {
  const [form, setForm] = useState({
    address: kyc?.address ?? '',
    state: kyc?.state ?? '',
    proofType: kyc?.addressProofType ?? ADDRESS_PROOF_OPTIONS[0].value,
  })
  const [proofUploaded, setProofUploaded] = useState(kyc?.documents.addressProof ?? false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [banner, setBanner] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const clear = (key: string) => setErrors((prev) => (prev[key] ? { ...prev, [key]: '' } : prev))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBanner(null)
    setErrors({})
    const address = form.address.trim()
    const next: Record<string, string> = {}
    if (address.length < 5) next.address = 'Enter your full residential address.'
    if (!form.state) next.state = 'Choose your state.'
    if (!proofUploaded) next.address_proof = 'Upload your proof of address first.'
    if (Object.keys(next).length) return setErrors(next)

    setBusy(true)
    try {
      const { data, message } = await submitStep(3, {
        address,
        state: form.state,
        address_proof_type: form.proofType,
      })
      onSubmitted(data.kyc, message)
    } catch (err) {
      const failure = describeError(err)
      if (failure.unauthorized) return onUnauthorized()
      setErrors(failure.fields)
      setBanner(Object.keys(failure.fields).length ? 'Please fix the highlighted fields.' : failure.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="kyc-form">
      <Field label="Residential address" error={errors.address}>
        {(c) => (
          <input id={c.id} className="kyc-input" type="text" autoComplete="street-address" maxLength={255}
            placeholder="House number, street, area" aria-describedby={c.describedBy} aria-invalid={c.invalid}
            value={form.address} onChange={(e) => { setForm((prev) => ({ ...prev, address: e.target.value })); clear('address') }} />
        )}
      </Field>
      <div className="kyc-grid">
        <Field label="State" error={errors.state}>
          {(c) => (
            <select id={c.id} className="kyc-input" aria-describedby={c.describedBy} aria-invalid={c.invalid}
              value={form.state} onChange={(e) => { setForm((prev) => ({ ...prev, state: e.target.value })); clear('state') }}>
              <option value="">Select state</option>
              {NIGERIAN_STATES.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          )}
        </Field>
        <Field label="Document type" error={errors.address_proof_type}>
          {(c) => (
            <select id={c.id} className="kyc-input" aria-describedby={c.describedBy} aria-invalid={c.invalid}
              value={form.proofType} onChange={(e) => setForm((prev) => ({ ...prev, proofType: e.target.value }))}>
              {ADDRESS_PROOF_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          )}
        </Field>
      </div>
      <FileField kind="address-proof" label="Proof of address"
        hint="PNG, JPEG or PDF, up to 5 MB. It must show your name and the address above."
        uploaded={proofUploaded} error={errors.address_proof}
        onUploaded={() => { setProofUploaded(true); clear('address_proof') }}
        onUnauthorized={onUnauthorized} />
      <SecureNote>Documents are stored privately and only opened by an administrator during review.</SecureNote>
      <Banner message={banner} />
      <div className="kyc-actions">
        <button type="submit" className="profile-button is-primary" disabled={busy}>
          {busy ? 'Submitting…' : 'Submit for review'}
        </button>
      </div>
    </form>
  )
}
