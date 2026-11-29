import { useEffect, useId, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  activeTier,
  ADDRESS_PROOF_OPTIONS,
  describeError,
  fetchKyc,
  formatDate,
  tierState,
  TIERS,
  type KycData,
  type KycResponse,
  type TierNumber,
  type TierState,
} from '../../lib/kyc'
import { toast } from '../../lib/toast'
import { KycIcon, type KycIconName } from './icons'
import { Tier1Form, Tier2Form, Tier3Form } from './tier-forms'

type Defaults = { fullName: string; phone: string }

const STATE_CHIP: Record<TierState, { label: string; className: string }> = {
  verified: { label: 'Verified', className: 'is-good' },
  pending: { label: 'In review', className: 'is-warn' },
  rejected: { label: 'Rejected', className: 'is-bad' },
  available: { label: 'Next step', className: 'is-info' },
  locked: { label: 'Locked', className: 'is-muted' },
}

const STATE_ICON: Record<Exclude<TierState, 'available'>, KycIconName> = {
  verified: 'check',
  pending: 'clock',
  rejected: 'alert',
  locked: 'lock',
}

const summaryText = (kyc: KycData | null): string => {
  const level = kyc?.level ?? 0
  const current = activeTier(kyc)
  if (level >= 3) return 'You are fully verified. Nothing more is needed.'
  if (current === null) return ''
  const state = tierState(kyc, current)
  if (state === 'pending') return `Tier ${current} is in review. You can continue once it is approved.`
  if (state === 'rejected') return `Tier ${current} was rejected. Fix the issue below and submit it again.`
  return level === 0
    ? 'Start with Tier 1 to verify your identity.'
    : `Tier ${level} is done. Continue with Tier ${current} when you are ready.`
}

const detailRows = (
  tier: TierNumber,
  kyc: KycData,
  idTypes: Record<string, string>,
): Array<[string, string]> => {
  const rows: Array<[string, string | null]> =
    tier === 1
      ? [
          ['BVN', kyc.bvnMasked],
          ['Name', kyc.fullName],
          ['Date of birth', formatDate(kyc.dateOfBirth, true)],
          ['Phone', kyc.phone],
        ]
      : tier === 2
        ? [
            ['ID type', kyc.tier2IdType ? (idTypes[kyc.tier2IdType] ?? kyc.tier2IdType) : null],
            ['ID number', kyc.tier2IdMasked],
            ['Documents', kyc.documents.document && kyc.documents.selfie ? 'ID photo and selfie on file' : null],
          ]
        : [
            ['Address', kyc.address],
            ['State', kyc.state],
            ['Proof of address', ADDRESS_PROOF_OPTIONS.find((option) => option.value === kyc.addressProofType)?.label ?? null],
          ]
  return rows.filter((row): row is [string, string] => Boolean(row[1]))
}

type CardProps = {
  info: (typeof TIERS)[number]
  kyc: KycData | null
  state: TierState
  idTypes: Record<string, string>
  defaults: Defaults
  expanded: boolean
  onToggle: () => void
  onSubmitted: (kyc: KycData, message: string) => void
  onUnauthorized: () => void
}

const TierCard = ({
  info,
  kyc,
  state,
  idTypes,
  defaults,
  expanded,
  onToggle,
  onSubmitted,
  onUnauthorized,
}: CardProps) => {
  const bodyId = useId()
  const locked = state === 'locked'
  const chip = STATE_CHIP[state]
  const rows = kyc && (state === 'verified' || state === 'pending') ? detailRows(info.tier, kyc, idTypes) : []
  const formKey = `${info.tier}-${kyc?.submittedAt ?? 'new'}`
  const form =
    info.tier === 1 ? (
      <Tier1Form key={formKey} kyc={kyc} defaults={defaults} onSubmitted={onSubmitted} onUnauthorized={onUnauthorized} />
    ) : info.tier === 2 ? (
      <Tier2Form key={formKey} kyc={kyc} idTypes={idTypes} onSubmitted={onSubmitted} onUnauthorized={onUnauthorized} />
    ) : (
      <Tier3Form key={formKey} kyc={kyc} onSubmitted={onSubmitted} onUnauthorized={onUnauthorized} />
    )

  return (
    <section className={`profile-card kyc-tier ${locked ? 'is-locked' : ''}`.trim()}>
      <button
        type="button"
        className="kyc-tier-head"
        aria-expanded={expanded && !locked}
        aria-controls={bodyId}
        disabled={locked}
        onClick={onToggle}
      >
        <span className={`kyc-badge is-${state}`}>
          {state === 'available' ? info.tier : <KycIcon name={STATE_ICON[state]} />}
        </span>
        <span className="kyc-tier-title">
          <strong>{info.title}</strong>
          <span>{locked ? `Complete Tier ${info.tier - 1} first.` : info.summary}</span>
        </span>
        <span className={`profile-chip kyc-chip ${chip.className}`}>{chip.label}</span>
        {!locked && <span className="kyc-chevron"><KycIcon name="chevron" /></span>}
      </button>
      {expanded && !locked && (
        <div id={bodyId} className="kyc-tier-body">
          {state === 'pending' && kyc && (
            <p role="status" className="kyc-notice is-info">
              <strong>In review</strong>
              <span>Submitted {formatDate(kyc.submittedAt)}. Check back here for the result.</span>
            </p>
          )}
          {state === 'rejected' && kyc && (
            <p role="alert" className="kyc-notice is-error">
              <strong>This submission was rejected</strong>
              <span>{kyc.rejectionReason ?? 'Check your details and try again.'}</span>
            </p>
          )}
          {(state === 'available' || state === 'rejected') && (
            <>
              <div>
                <p className="kyc-needs-title">What you’ll need</p>
                <ul className="kyc-needs">{info.needs.map((need) => <li key={need}>{need}</li>)}</ul>
              </div>
              {form}
            </>
          )}
          {rows.length > 0 && (
            <dl className="profile-rows kyc-rows">
              {rows.map(([label, value]) => (
                <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>
          )}
        </div>
      )}
    </section>
  )
}

const KycTiers = ({ defaults, onChange }: { defaults: Defaults; onChange?: () => void }) => {
  const navigate = useNavigate()
  const [data, setData] = useState<KycResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [open, setOpen] = useState<TierNumber | null>(null)

  useEffect(() => {
    let alive = true
    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const { data: next } = await fetchKyc()
        if (!alive) return
        setData(next)
        setOpen((current) => current ?? activeTier(next.kyc))
      } catch (err) {
        if (!alive) return
        const failure = describeError(err)
        if (failure.unauthorized) {
          navigate('/login', { replace: true })
          return
        }
        setError(failure.message)
      } finally {
        if (alive) setLoading(false)
      }
    }
    void load()
    return () => { alive = false }
  }, [navigate, reloadKey])

  const onUnauthorized = () => navigate('/login', { replace: true })
  const handleSubmitted = (kyc: KycData, message: string) => {
    setData((prev) => (prev ? { ...prev, kyc } : prev))
    setOpen(kyc.submittedTier)
    toast.success(message || 'Submitted for review.', { title: 'Submitted' })
    onChange?.()
  }

  if (loading && !data) {
    return <section className="profile-card profile-device-state" role="status">Loading your verification status…</section>
  }
  if (error || !data) {
    return (
      <section className="profile-card profile-device-state" role="alert">
        <span>{error ?? 'Could not load your verification status.'}</span>
        <button type="button" className="profile-button is-small" onClick={() => setReloadKey((n) => n + 1)}>
          Try again
        </button>
      </section>
    )
  }

  const { kyc, tier2IdTypes } = data
  const level = kyc?.level ?? 0
  return (
    <div className="profile-stack">
      <section className="profile-card kyc-summary" aria-labelledby="kyc-level-title">
        <div className="profile-card-title-row">
          <h2 id="kyc-level-title">Your verification level</h2>
          <span className={`profile-chip kyc-chip ${level === 0 ? 'is-warn' : 'is-good'}`}>
            {level === 0 ? 'Not verified' : `Tier ${level} verified`}
          </span>
        </div>
        <ol className="kyc-meter" aria-label="Verification progress">
          {TIERS.map((info) => {
            const state = tierState(kyc, info.tier)
            return (
              <li key={info.tier} className={`is-${state}`}>
                <span className="kyc-meter-bar" />
                <span className="kyc-meter-label">
                  Tier {info.tier}
                  <span className="profile-sr">: {STATE_CHIP[state].label}</span>
                </span>
              </li>
            )
          })}
        </ol>
        <p className="kyc-summary-text">{summaryText(kyc)}</p>
      </section>
      <div className="kyc-tiers">
        {TIERS.map((info) => (
          <TierCard
            key={info.tier}
            info={info}
            kyc={kyc}
            state={tierState(kyc, info.tier)}
            idTypes={tier2IdTypes}
            defaults={defaults}
            expanded={open === info.tier}
            onToggle={() => setOpen((current) => (current === info.tier ? null : info.tier))}
            onSubmitted={handleSubmitted}
            onUnauthorized={onUnauthorized}
          />
        ))}
      </div>
    </div>
  )
}

export default KycTiers
