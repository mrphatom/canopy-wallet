// Canopy Wallet visual system: Prismatic Liquid Glass — sparse mineral-black
// surfaces, sea-glass accents, disciplined blur, and status-first motion.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { Wallet } from 'ethers/wallet'
import { IslandToast, type WalletToast } from './components/IslandToast'
import { ChromeVaultStorage, MemoryVaultStorage, type VaultRecord, type VaultStorage } from './lib/storage'
import { mapTransactionError } from './lib/errors'
import type { TransferInput } from './lib/transaction'
import type { TransferPreflight } from './lib/wallet'
import './App.css'

type Screen = 'loading' | 'onboarding' | 'locked' | 'unlocked'
type OnboardingMode = 'choose' | 'create' | 'import' | 'recovery'
type SendStage = 'draft' | 'preflighting' | 'review' | 'broadcasting' | 'confirming'

const localPreviewStorage = new MemoryVaultStorage()

function hasExtensionStorage(): boolean {
  return typeof globalThis !== 'undefined' && 'chrome' in globalThis && Boolean((globalThis as { chrome?: { storage?: unknown } }).chrome?.storage)
}

function shorten(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`
}

function displayEth(value: bigint | null): string {
  if (value === null) return '—'
  const units = value.toString().padStart(19, '0')
  const whole = units.slice(0, -18)
  const fraction = units.slice(-18).replace(/0+$/, '').slice(0, 5)
  return Number(`${whole}.${fraction || '0'}`).toLocaleString(undefined, { maximumFractionDigits: 5 })
}

function App() {
  const storage = useMemo<VaultStorage>(() => hasExtensionStorage() ? new ChromeVaultStorage() : localPreviewStorage, [])
  const [screen, setScreen] = useState<Screen>('loading')
  const [onboarding, setOnboarding] = useState<OnboardingMode>('choose')
  const [record, setRecord] = useState<VaultRecord | null>(null)
  const [wallet, setWallet] = useState<Wallet | null>(null)
  const [balance, setBalance] = useState<bigint | null>(null)
  const [balanceState, setBalanceState] = useState<'idle' | 'reading' | 'ready' | 'error'>('idle')
  const [toast, setToast] = useState<WalletToast | null>(null)
  const [unlockPassword, setUnlockPassword] = useState('')
  const [password, setPassword] = useState('')
  const [repeatPassword, setRepeatPassword] = useState('')
  const [privateKey, setPrivateKey] = useState('')
  const [recoveryPhrase, setRecoveryPhrase] = useState('')
  const [recoveryAcknowledged, setRecoveryAcknowledged] = useState(false)
  const [sendInput, setSendInput] = useState<TransferInput>({ recipient: '', amount: '' })
  const [sendStage, setSendStage] = useState<SendStage>('draft')
  const [preflight, setPreflight] = useState<TransferPreflight | null>(null)
  const createButton = useRef<HTMLButtonElement>(null)
  const reviewButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        if (storage instanceof ChromeVaultStorage) await storage.harden()
        const stored = await storage.get()
        if (!active) return
        setRecord(stored)
        setScreen(stored ? 'locked' : 'onboarding')
      } catch {
        if (active) {
          setScreen('onboarding')
          setToast({ tone: 'danger', title: 'Storage unavailable', detail: 'The wallet could not open its local vault storage.' })
        }
      }
    }
    void load()
    return () => { active = false }
  }, [storage])

  const displayOnboarding = onboarding === 'recovery' && !recoveryPhrase ? 'choose' : onboarding

  const loadBalance = async (activeWallet: Wallet) => {
    setBalanceState('reading')
    try {
      const { readAccount } = await import('./lib/wallet')
      const account = await readAccount(activeWallet)
      setBalance(account.balanceWei)
      setBalanceState('ready')
    } catch (error) {
      setBalanceState('error')
      setToast({ tone: 'danger', title: 'Sepolia unavailable', detail: mapTransactionError(error).message })
    }
  }

  const handleUnlock = async (event: FormEvent) => {
    event.preventDefault()
    if (!record) return
    try {
      const { unlockVault } = await import('./lib/vault')
      const unlocked = await unlockVault(unlockPassword, record, storage)
      setUnlockPassword('')
      setWallet(unlocked)
      setScreen('unlocked')
      setToast({ tone: 'success', title: 'Vault unlocked', detail: 'Private material is held only in this active extension session.' })
      await loadBalance(unlocked)
    } catch (error) {
      setToast({ tone: 'danger', title: 'Unlock did not complete', detail: error instanceof Error ? error.message : 'Unable to unlock the local vault.' })
    }
  }

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault()
    if (password !== repeatPassword) {
      setToast({ tone: 'danger', title: 'Passwords do not match', detail: 'Choose matching vault passwords before creating a wallet.' })
      return
    }
    try {
      const { createVault } = await import('./lib/vault')
      const created = await createVault(password, storage)
      setPassword('')
      setRepeatPassword('')
      setRecord(await storage.get())
      setRecoveryPhrase(created.recoveryPhrase)
      setOnboarding('recovery')
      setToast({ tone: 'success', title: 'New Sepolia account created', detail: 'Write the recovery phrase down before continuing.' })
    } catch (error) {
      setToast({ tone: 'danger', title: 'Vault creation failed', detail: error instanceof Error ? error.message : 'A secure wallet could not be created.' })
    }
  }

  const handleImport = async (event: FormEvent) => {
    event.preventDefault()
    if (password !== repeatPassword) {
      setToast({ tone: 'danger', title: 'Passwords do not match', detail: 'Choose matching vault passwords before importing a wallet.' })
      return
    }
    try {
      const { importVault } = await import('./lib/vault')
      await importVault(privateKey, password, storage)
      setPrivateKey('')
      setPassword('')
      setRepeatPassword('')
      setRecord(await storage.get())
      setOnboarding('choose')
      setScreen('locked')
      setToast({ tone: 'success', title: 'Test account secured', detail: 'The imported key is encrypted locally. Unlock it to continue.' })
    } catch (error) {
      setToast({ tone: 'danger', title: 'Import did not complete', detail: error instanceof Error ? error.message : 'The private key was not accepted.' })
    }
  }

  const lock = async () => {
    await storage.setSessionAddress(null)
    setWallet(null)
    setBalance(null)
    setPreflight(null)
    setSendStage('draft')
    setScreen('locked')
    setToast({ tone: 'quiet', title: 'Vault locked', detail: 'The in-memory account has been cleared from the wallet interface.' })
  }

  const resetVault = async () => {
    await storage.clear()
    setRecord(null)
    setWallet(null)
    setBalance(null)
    setRecoveryPhrase('')
    setOnboarding('choose')
    setScreen('onboarding')
    setToast({ tone: 'quiet', title: 'Local vault removed', detail: 'No wallet data remains in this extension storage area.' })
    window.setTimeout(() => createButton.current?.focus(), 0)
  }

  const prepareSend = async (event: FormEvent) => {
    event.preventDefault()
    if (!wallet || sendStage !== 'draft') return
    setSendStage('preflighting')
    setToast({ tone: 'progress', title: 'Preparing transfer', detail: 'Checking Sepolia, available balance, gas estimate, and maximum fee.' })
    try {
      const { preflightTransfer } = await import('./lib/wallet')
      const prepared = await preflightTransfer(wallet, sendInput)
      setPreflight(prepared)
      setSendStage('review')
      setToast({ tone: 'quiet', title: 'Review required', detail: 'No transaction has been signed or sent.' })
    } catch (error) {
      setSendStage('draft')
      setToast({ tone: 'danger', title: 'Transfer blocked', detail: mapTransactionError(error).message })
    }
  }

  const confirmSend = async () => {
    if (!wallet || !preflight || sendStage !== 'review') return
    setSendStage('broadcasting')
    setToast({ tone: 'progress', title: 'Broadcasting once', detail: 'Signing the reviewed native Sepolia transfer. Do not close this view.' })
    try {
      const { broadcastTransfer, waitForConfirmation } = await import('./lib/wallet')
      const { response, result } = await broadcastTransfer(wallet, preflight)
      setSendStage('confirming')
      setToast({ tone: 'progress', title: 'Transaction submitted', detail: 'Broadcast succeeded; waiting for one Sepolia confirmation.', action: { label: 'Explorer', href: result.explorerUrl } })
      await waitForConfirmation(response)
      setBalanceState('reading')
      await loadBalance(wallet)
      setSendStage('draft')
      setPreflight(null)
      setSendInput({ recipient: '', amount: '' })
      setToast({ tone: 'success', title: 'Transaction confirmed', detail: 'The Sepolia receipt reported a successful confirmation.', action: { label: 'Explorer', href: result.explorerUrl } })
    } catch (error) {
      setSendStage('draft')
      setToast({ tone: 'danger', title: 'Transfer needs attention', detail: mapTransactionError(error).message })
    }
  }

  const cancelReview = () => {
    setSendStage('draft')
    setPreflight(null)
    setToast({ tone: 'quiet', title: 'Transfer cancelled', detail: 'Nothing was signed or sent.' })
    window.setTimeout(() => reviewButton.current?.focus(), 0)
  }

  return (
    <main className="wallet-shell">
      <div className="ambient ambient--one" aria-hidden="true" />
      <div className="ambient ambient--two" aria-hidden="true" />
      <header className="topbar">
        <div className="wordmark" aria-label="Canopy Wallet">
          <span className="mark" aria-hidden="true"><i /><i /><i /></span>
          <span>CANOPY</span>
        </div>
        <div className="network-pill"><span aria-hidden="true" /> Sepolia only</div>
      </header>

      {!hasExtensionStorage() ? <div className="preview-banner" role="status">Local preview: vault storage is memory-only until installed as an extension.</div> : null}

      {screen === 'loading' ? <section className="state-card"><span className="spinner" aria-hidden="true" /><p>Opening local vault…</p></section> : null}

      {screen === 'onboarding' && displayOnboarding === 'choose' ? (
        <section className="onboarding glass-panel" aria-labelledby="welcome-title">
          <p className="eyebrow">Testnet-first self custody</p>
          <h1 id="welcome-title">Your keys, <em>intentionally local.</em></h1>
          <p className="lede">Create a Sepolia-only account or encrypt one test key in this browser extension. Canopy never connects to dApps or mainnet.</p>
          <div className="choice-stack">
            <button ref={createButton} type="button" className="choice choice--primary" onClick={() => setOnboarding('create')}>
              <span className="choice__icon">＋</span><span><strong>Create a new wallet</strong><small>Generate a recovery phrase and local encrypted vault.</small></span><b aria-hidden="true">→</b>
            </button>
            <button type="button" className="choice" onClick={() => setOnboarding('import')}>
              <span className="choice__icon">↗</span><span><strong>Import test account</strong><small>Encrypt one existing EVM private key locally.</small></span><b aria-hidden="true">→</b>
            </button>
          </div>
          <p className="microcopy">Not audited. Do not use with real funds. <a href="https://sepolia.dev/" target="_blank" rel="noreferrer">Get Sepolia ETH</a></p>
        </section>
      ) : null}

      {screen === 'onboarding' && displayOnboarding === 'create' ? <VaultForm title="Create encrypted vault" description="Choose a password of at least 12 characters. It never leaves this extension." password={password} repeat={repeatPassword} onPassword={setPassword} onRepeat={setRepeatPassword} onSubmit={handleCreate} onBack={() => setOnboarding('choose')} action="Generate recovery phrase" /> : null}

      {screen === 'onboarding' && displayOnboarding === 'import' ? (
        <section className="onboarding glass-panel" aria-labelledby="import-title">
          <button type="button" className="back" onClick={() => setOnboarding('choose')}>← Back</button>
          <p className="eyebrow">Sepolia test account</p><h1 id="import-title">Import with <em>care.</em></h1>
          <p className="lede">Paste only a testnet private key. It is encrypted locally and the input is cleared after submission.</p>
          <form className="vault-form" onSubmit={handleImport}>
            <label>Private key<textarea value={privateKey} onChange={(event) => setPrivateKey(event.target.value)} autoComplete="off" spellCheck="false" required maxLength={80} placeholder="0x…" /></label>
            <PasswordFields password={password} repeat={repeatPassword} onPassword={setPassword} onRepeat={setRepeatPassword} />
            <button className="action-button" type="submit">Encrypt & lock <span aria-hidden="true">→</span></button>
          </form>
        </section>
      ) : null}

      {screen === 'onboarding' && displayOnboarding === 'recovery' ? (
        <section className="onboarding glass-panel recovery" aria-labelledby="recovery-title">
          <p className="eyebrow">One-time recovery display</p><h1 id="recovery-title">Write these words <em>offline.</em></h1>
          <p className="lede">Anyone with this phrase can control the account. Canopy will not show it again after you continue.</p>
          <div className="phrase-grid" aria-label="Recovery phrase">{recoveryPhrase.split(' ').map((word, index) => <span key={`${word}-${index}`}><b>{String(index + 1).padStart(2, '0')}</b>{word}</span>)}</div>
          <label className="checkline"><input type="checkbox" checked={recoveryAcknowledged} onChange={(event) => setRecoveryAcknowledged(event.target.checked)} /> <span>I have written this phrase down securely.</span></label>
          <button type="button" className="action-button" disabled={!recoveryAcknowledged} onClick={() => { setRecoveryPhrase(''); setRecoveryAcknowledged(false); setScreen('locked'); setToast({ tone: 'quiet', title: 'Vault locked', detail: 'Unlock your local encrypted vault to view the Sepolia account.' }) }}>I understand — lock vault</button>
        </section>
      ) : null}

      {screen === 'locked' ? (
        <section className="locked glass-panel" aria-labelledby="unlock-title">
          <div className="lock-orb" aria-hidden="true">⌁</div><p className="eyebrow">Encrypted local vault</p><h1 id="unlock-title">Welcome <em>back.</em></h1>
          <p className="address-label">{record ? shorten(record.address) : 'No vault address available'}</p>
          <form className="vault-form" onSubmit={handleUnlock}>
            <label>Vault password<input type="password" value={unlockPassword} onChange={(event) => setUnlockPassword(event.target.value)} autoComplete="current-password" required minLength={12} /></label>
            <button className="action-button" type="submit">Unlock wallet <span aria-hidden="true">→</span></button>
          </form>
          <button type="button" className="quiet-link" onClick={() => void resetVault()}>Remove this local test vault</button>
        </section>
      ) : null}

      {screen === 'unlocked' && wallet ? (
        <section className="dashboard" aria-label="Canopy wallet dashboard">
          <section className="balance-card glass-panel">
            <div className="account-row"><span>Available on Sepolia</span><button type="button" onClick={() => void loadBalance(wallet)} disabled={balanceState === 'reading'} aria-label="Refresh Sepolia balance">↻</button></div>
            <div className="balance-display"><strong>{displayEth(balance)}</strong><span>ETH</span></div>
            <div className="address-row"><code>{shorten(wallet.address)}</code><button type="button" onClick={() => void navigator.clipboard?.writeText(wallet.address).then(() => setToast({ tone: 'quiet', title: 'Address copied', detail: 'Only the public Sepolia address was copied.' }))}>Copy</button></div>
            {balanceState === 'error' ? <p className="stale-note">Balance may be stale. Sepolia connection needs attention.</p> : null}
          </section>

          <section className="send-card glass-panel" aria-labelledby="send-title">
            <div className="section-heading"><div><p className="eyebrow">Native transfer</p><h2 id="send-title">Send Sepolia ETH</h2></div><button type="button" className="lock-button" onClick={() => void lock()}>Lock</button></div>
            <form onSubmit={prepareSend} className="send-form">
              <label>Recipient address<input value={sendInput.recipient} onChange={(event) => setSendInput((input) => ({ ...input, recipient: event.target.value }))} placeholder="0x…" autoComplete="off" spellCheck="false" required /></label>
              <label>Amount in ETH<div className="amount-input"><input value={sendInput.amount} onChange={(event) => setSendInput((input) => ({ ...input, amount: event.target.value }))} placeholder="0.00" inputMode="decimal" required /><span>ETH</span></div></label>
              <p className="form-note">Canopy preflights a native transfer only. It rejects contract data, mainnet, and insufficient maximum cost before review.</p>
              <button ref={reviewButton} type="submit" className="action-button" disabled={sendStage !== 'draft' || balanceState === 'reading'}>{sendStage === 'preflighting' ? 'Preflighting…' : 'Review transfer'} <span aria-hidden="true">→</span></button>
            </form>
          </section>
        </section>
      ) : null}

      {sendStage === 'review' && preflight ? <ReviewSheet preflight={preflight} onCancel={cancelReview} onConfirm={() => void confirmSend()} /> : null}
      <IslandToast toast={toast} onDismiss={() => setToast(null)} />
    </main>
  )
}

function PasswordFields({ password, repeat, onPassword, onRepeat }: { password: string; repeat: string; onPassword: (value: string) => void; onRepeat: (value: string) => void }) {
  return <><label>Vault password<input type="password" value={password} onChange={(event) => onPassword(event.target.value)} autoComplete="new-password" required minLength={12} /></label><label>Confirm password<input type="password" value={repeat} onChange={(event) => onRepeat(event.target.value)} autoComplete="new-password" required minLength={12} /></label></>
}

function VaultForm({ title, description, password, repeat, onPassword, onRepeat, onSubmit, onBack, action }: { title: string; description: string; password: string; repeat: string; onPassword: (value: string) => void; onRepeat: (value: string) => void; onSubmit: (event: FormEvent) => void; onBack: () => void; action: string }) {
  return <section className="onboarding glass-panel" aria-labelledby="create-title"><button type="button" className="back" onClick={onBack}>← Back</button><p className="eyebrow">Testnet-first self custody</p><h1 id="create-title">{title.split(' ').slice(0, -1).join(' ')} <em>{title.split(' ').at(-1)}</em></h1><p className="lede">{description}</p><form className="vault-form" onSubmit={onSubmit}><PasswordFields password={password} repeat={repeat} onPassword={onPassword} onRepeat={onRepeat} /><button className="action-button" type="submit">{action} <span aria-hidden="true">→</span></button></form></section>
}

function ReviewSheet({ preflight, onCancel, onConfirm }: { preflight: TransferPreflight; onCancel: () => void; onConfirm: () => void }) {
  const cancelButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    cancelButton.current?.focus()
    const handleKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onCancel() }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onCancel])

  return <div className="modal-backdrop" role="presentation"><section className="review-sheet" role="dialog" aria-modal="true" aria-labelledby="review-title" aria-describedby="review-description"><div className="sheet-handle" aria-hidden="true" /><p className="eyebrow">Final review · Sepolia</p><h2 id="review-title">Confirm native transfer</h2><p id="review-description">Review every field. Confirming signs and broadcasts this one testnet transfer; it does not mean it is confirmed.</p><dl className="review-list"><div><dt>To</dt><dd><code>{shorten(preflight.recipient)}</code></dd></div><div><dt>Send</dt><dd>{displayEth(preflight.valueWei)} ETH</dd></div><div><dt>Max network fee</dt><dd>{displayEth(preflight.maxFeeWei)} ETH</dd></div><div className="review-total"><dt>Maximum total</dt><dd>{displayEth(preflight.totalMaximumWei)} ETH</dd></div></dl><p className="risk-note">Native ETH only · No contract data · Gas simulated · Do not confirm if the recipient is unexpected.</p><div className="review-actions"><button ref={cancelButton} type="button" className="secondary-button" onClick={onCancel}>Cancel</button><button type="button" className="action-button" onClick={onConfirm}>Sign & broadcast once</button></div></section></div>
}

export default App
