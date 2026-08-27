type ToastTone = 'quiet' | 'progress' | 'success' | 'danger'

export type WalletToast = {
  tone: ToastTone
  title: string
  detail: string
  action?: { label: string; href: string }
}

export function IslandToast({ toast, onDismiss }: { toast: WalletToast | null; onDismiss: () => void }) {
  if (!toast) return null

  return (
    <aside className={`island island--${toast.tone}`} aria-live="polite" aria-atomic="true">
      <span className="island__orb" aria-hidden="true" />
      <div className="island__copy">
        <strong>{toast.title}</strong>
        <span>{toast.detail}</span>
      </div>
      {toast.action ? (
        <a href={toast.action.href} target="_blank" rel="noreferrer" className="island__action">{toast.action.label}</a>
      ) : null}
      <button type="button" className="island__close" onClick={onDismiss} aria-label="Dismiss status notification">×</button>
    </aside>
  )
}
