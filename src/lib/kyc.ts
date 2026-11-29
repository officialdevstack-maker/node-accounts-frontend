export type TierNumber = 1 | 2 | 3
export type TierState = 'verified' | 'pending' | 'rejected' | 'available' | 'locked'
export type DocumentKind = 'document' | 'selfie' | 'address-proof'

export type KycData = {
  level: number
  tier: string
  status: 'pending' | 'verified' | 'rejected'
  submittedTier: TierNumber
  bvnMasked: string
  fullName: string
  dateOfBirth: string
  phone: string
  tier2IdType: string | null
  tier2IdMasked: string | null
  address: string | null
  state: string | null
  addressProofType: string | null
  documents: { document: boolean; selfie: boolean; addressProof: boolean }
  rejectionReason: string | null
  submittedAt: string
  reviewedAt: string | null
}

export type KycResponse = {
  kyc: KycData | null
  tier2IdTypes: Record<string, string>
}

export const TIER_NUMBERS: readonly TierNumber[] = [1, 2, 3]

export const TIERS: ReadonlyArray<{
  tier: TierNumber
  title: string
  summary: string
  needs: string[]
}> = [
  {
    tier: 1,
    title: 'Tier 1 · BVN',
    summary: 'Confirm who you are with your Bank Verification Number.',
    needs: [
      'Your 11-digit BVN',
      'Your full name and date of birth exactly as registered with your BVN',
      'A phone number',
    ],
  },
  {
    tier: 2,
    title: 'Tier 2 · ID document',
    summary: 'Add a second government ID and a selfie.',
    needs: [
      'A NIN, international passport, driver’s licence or voter’s card',
      'A clear photo or scan of that ID',
      'A selfie of you',
    ],
  },
  {
    tier: 3,
    title: 'Tier 3 · Proof of address',
    summary: 'Show where you live.',
    needs: [
      'Your residential address and state',
      'A utility bill, bank statement or tenancy agreement showing your name and that address',
    ],
  },
]

export const ADDRESS_PROOF_OPTIONS = [
  { value: 'utility_bill', label: 'Utility bill' },
  { value: 'bank_statement', label: 'Bank statement' },
  { value: 'tenancy_agreement', label: 'Tenancy agreement' },
] as const

export const NIGERIAN_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT (Abuja)', 'Gombe',
  'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos',
  'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto',
  'Taraba', 'Yobe', 'Zamfara',
] as const

export const tierState = (kyc: KycData | null, tier: TierNumber): TierState => {
  const level = kyc?.level ?? 0
  if (level >= tier) return 'verified'
  if (kyc && kyc.submittedTier === tier) {
    if (kyc.status === 'pending') return 'pending'
    if (kyc.status === 'rejected') return 'rejected'
  }
  if (tier === level + 1 && kyc?.status !== 'pending') return 'available'
  return 'locked'
}

export const activeTier = (kyc: KycData | null): TierNumber | null =>
  TIER_NUMBERS.find((tier) => {
    const state = tierState(kyc, tier)
    return state === 'available' || state === 'pending' || state === 'rejected'
  }) ?? null

export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024

export const DOCUMENT_RULES: Record<DocumentKind, { types: string[]; accept: string; formats: string }> = {
  document: {
    types: ['image/png', 'image/jpeg', 'application/pdf'],
    accept: 'image/png,image/jpeg,application/pdf',
    formats: 'PNG, JPEG or PDF',
  },
  selfie: {
    types: ['image/png', 'image/jpeg'],
    accept: 'image/png,image/jpeg',
    formats: 'PNG or JPEG',
  },
  'address-proof': {
    types: ['image/png', 'image/jpeg', 'application/pdf'],
    accept: 'image/png,image/jpeg,application/pdf',
    formats: 'PNG, JPEG or PDF',
  },
}

export const checkDocument = (kind: DocumentKind, file: File): string | null => {
  const rule = DOCUMENT_RULES[kind]
  if (!rule.types.includes(file.type)) return `Choose a ${rule.formats} file.`
  if (file.size === 0) return 'That file is empty.'
  if (file.size > MAX_DOCUMENT_BYTES) return 'That file is larger than 5 MB.'
  return null
}

const ID_FORMATS: Record<string, { pattern: RegExp; format: string } | undefined> = {
  nin: { pattern: /^\d{11}$/, format: '11 digits' },
  passport: { pattern: /^[A-Z0-9]{6,9}$/, format: '6 to 9 letters or digits' },
  drivers_license: { pattern: /^[A-Z0-9]{8,20}$/, format: '8 to 20 letters or digits' },
  voters_card: { pattern: /^[A-Z0-9]{9,19}$/, format: '9 to 19 letters or digits' },
}

const normalizeId = (value: string): string => value.toUpperCase().replace(/[^A-Z0-9]/g, '')

export const idFormatHint = (type: string): string | undefined => ID_FORMATS[type]?.format

export const checkIdNumber = (type: string, value: string): string | null => {
  const spec = ID_FORMATS[type]
  if (!spec) return value.trim() ? null : 'Enter your ID number.'
  return spec.pattern.test(normalizeId(value)) ? null : `ID number must be ${spec.format}.`
}

export const maxBirthDate = (): string => {
  const date = new Date()
  date.setFullYear(date.getFullYear() - 16)
  return date.toISOString().slice(0, 10)
}

export const formatDate = (iso: string, utc = false): string =>
  new Date(iso).toLocaleDateString('en-NG', { dateStyle: 'medium', ...(utc ? { timeZone: 'UTC' } : {}) })

export class ApiError extends Error {
  status: number
  fields: Record<string, string>

  constructor(message: string, status: number, fields: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fields = fields
  }
}

const firstMessages = (raw: unknown): Record<string, string> => {
  const out: Record<string, string> = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const message = Array.isArray(value) ? value[0] : value
    if (typeof message === 'string') out[key] = message
  }
  return out
}

type Init = Omit<RequestInit, 'headers'> & { headers?: Record<string, string> }

async function request<T>(path: string, init: Init, fallback: string): Promise<{ data: T; message: string }> {
  const res = await fetch(path, {
    credentials: 'include',
    ...init,
    headers: { Accept: 'application/json', ...init.headers },
  })
  const payload = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(payload.message ?? fallback, res.status, firstMessages(payload.errors))
  return { data: payload.data as T, message: payload.message ?? '' }
}

export const fetchKyc = () =>
  request<KycResponse>('/api/auth/kyc', {}, 'Could not load your verification status.')

export const submitStep = (step: TierNumber, fields: Record<string, string>) =>
  request<{ kyc: KycData }>(
    '/api/auth/kyc',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ step: String(step), ...fields }),
    },
    'Could not submit your details.',
  )

export const uploadDocument = (kind: DocumentKind, file: File) =>
  request<{ uploaded: string }>(
    `/api/auth/kyc/documents/${kind}`,
    { method: 'PUT', headers: { 'Content-Type': file.type }, body: file },
    'Could not upload that file.',
  )

export const describeError = (
  err: unknown,
): { unauthorized: boolean; fields: Record<string, string>; message: string } => {
  if (err instanceof ApiError) {
    return { unauthorized: err.status === 401, fields: err.fields, message: err.message }
  }
  return {
    unauthorized: false,
    fields: {},
    message: err instanceof Error ? err.message : 'Something went wrong.',
  }
}
