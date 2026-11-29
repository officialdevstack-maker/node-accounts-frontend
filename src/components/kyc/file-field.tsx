import { useId, useRef, useState, type ChangeEvent } from 'react'
import { checkDocument, describeError, DOCUMENT_RULES, uploadDocument, type DocumentKind } from '../../lib/kyc'
import { KycIcon } from './icons'

type Props = {
  kind: DocumentKind
  label: string
  hint: string
  uploaded: boolean
  capture?: boolean
  error?: string | undefined
  onUploaded: () => void
  onUnauthorized: () => void
}

const FileField = ({ kind, label, hint, uploaded, capture = false, error, onUploaded, onUnauthorized }: Props) => {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [fileName, setFileName] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  const handleChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const invalid = checkDocument(kind, file)
    if (invalid) {
      setProblem(invalid)
      return
    }
    setProblem(null)
    setBusy(true)
    try {
      await uploadDocument(kind, file)
      setFileName(file.name)
      onUploaded()
    } catch (err) {
      const failure = describeError(err)
      if (failure.unauthorized) {
        onUnauthorized()
        return
      }
      setProblem(failure.message)
    } finally {
      setBusy(false)
    }
  }

  const shownError = problem ?? error
  const state = shownError ? 'error' : uploaded ? 'done' : 'idle'
  const message = busy
    ? 'Uploading…'
    : shownError
      ? shownError
      : fileName
        ? `${fileName} uploaded. Choose another file to replace it.`
        : uploaded
          ? 'On file. Choose another file to replace it.'
          : hint

  return (
    <div className="kyc-file" data-state={state}>
      <span className="kyc-file-icon">
        <KycIcon name={state === 'done' ? 'check' : state === 'error' ? 'alert' : 'file'} />
      </span>
      <div className="kyc-file-text">
        <strong id={`${id}-label`}>{label}</strong>
        <span id={`${id}-message`} role={shownError ? 'alert' : undefined}>{message}</span>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={DOCUMENT_RULES[kind].accept}
        capture={capture ? 'user' : undefined}
        className="profile-sr"
        tabIndex={-1}
        aria-labelledby={`${id}-label`}
        onChange={(e) => void handleChange(e)}
      />
      <button
        type="button"
        className="profile-button is-small"
        aria-label={`${uploaded ? 'Replace' : 'Choose'} ${label}`}
        aria-describedby={`${id}-message`}
        onClick={() => inputRef.current?.click()}
        disabled={busy}
      >
        {busy ? 'Uploading…' : uploaded ? 'Replace' : 'Choose file'}
      </button>
    </div>
  )
}

export default FileField
