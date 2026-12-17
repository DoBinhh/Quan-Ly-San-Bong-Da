import { useEffect, useRef, useState, type ReactNode } from 'react'
import { X, LoaderCircle, AlertCircle, RefreshCw } from 'lucide-react'
import { errorText } from './api'
export function Modal({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const modal = ref.current!
    modal.showModal()
    return () => modal.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="inside">
        <div className="spread">
          <h2>{title}</h2>
          <button className="icon" aria-label="Đóng" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Feedback({ error, retry }: { error?: string; retry?: () => void }) {
  return error ? (
    <div role="alert" className="error">
      <AlertCircle />
      {error}
      {retry && (
        <button type="button" onClick={retry} aria-label="Thử lại">
          <RefreshCw />
        </button>
      )}
    </div>
  ) : (
    <div className="loading" role="status">
      <LoaderCircle className="spin" />
      Đang tải…
    </div>
  )
}
export function useAction() {
  const [pending, setPending] = useState(false),
    [error, setError] = useState('')
  const lock = useRef(false)
  async function run(action: () => Promise<void>) {
    if (lock.current) return
    lock.current = true
    setPending(true)
    setError('')
    try {
      await action()
    } catch (e) {
      setError(errorText(e))
    } finally {
      lock.current = false
      setPending(false)
    }
  }
  return { run, pending, error, clear: () => setError('') }
}
export function Fields({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl>
      {rows.map(([k, v]) => (
        <div className="spread" key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}
export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>
}
export function useClock(ms: number) {
  const [now, set] = useState(Date.now)
  useEffect(() => {
    const handle = setInterval(() => set(Date.now()), ms)
    return () => clearInterval(handle)
  }, [ms])
  return now
}
