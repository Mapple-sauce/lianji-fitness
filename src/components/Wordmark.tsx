export function Wordmark({ light = false }: { light?: boolean }) {
  return (
    <div className={`wordmark${light ? ' is-light' : ''}`} aria-label="练记">
      <span className="wordmark-seal" aria-hidden="true">
        练
      </span>
      <span className="wordmark-copy">
        <span className="wordmark-name">练记</span>
        <span className="wordmark-sub">TRAINING LEDGER</span>
      </span>
    </div>
  )
}
