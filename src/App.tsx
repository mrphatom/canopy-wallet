// Canopy Wallet visual system: Prismatic Liquid Glass — sparse mineral-black
// surfaces, sea-glass accents, disciplined blur, and status-first motion.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { Wallet } from 'ethers/wallet'
import { IslandToast, type WalletToast } from './components/IslandToast'
import { ChromeVaultStorage, IndexedDbVaultStorage, MemoryVaultStorage, type VaultRecord, type VaultStorage } from './lib/storage'
import { selectStoragePlatform, type StoragePlatform } from './lib/platform'
import { mapTransactionError } from './lib/errors'
import type { TransferInput } from './lib/transaction'
import type { TransferPreflight } from './lib/wallet'
import './App.css'

type Screen = 'loading' | 'onboarding' | 'locked' | 'unlocked'
type OnboardingMode = 'choose' | 'create' | 'import' | 'recovery'
type SendStage = 'draft' | 'preflighting' | 'review' | 'broadcasting' | 'confirming'
type WalletTab = 'home' | 'send' | 'activity' | 'settings'

const volatileFallbackStorage = new MemoryVaultStorage()

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

function hasExtensionStorage(): boolean {
  return typeof globalThis !== 'undefined' && 'chrome' in globalThis && Boolean((globalThis as { chrome?: { storage?: unknown } }).chrome?.storage)
}

function hasIndexedDb(): boolean {
  return typeof globalThis !== 'undefined' && 'indexedDB' in globalThis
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
  const { storage, storagePlatform } = useMemo<{ storage: VaultStorage; storagePlatform: StoragePlatform }>(() => {
    const selectedPlatform = selectStoragePlatform({ extensionStorage: hasExtensionStorage(), indexedDb: hasIndexedDb() })
    if (selectedPlatform === 'extension') return { storage: new ChromeVaultStorage(), storagePlatform: selectedPlatform }
    if (selectedPlatform === 'browser') return { storage: new IndexedDbVaultStorage(), storagePlatform: selectedPlatform }
    return { storage: volatileFallbackStorage, storagePlatform: selectedPlatform }
  }, [])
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
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null)
  const [activeTab, setActiveTab] = useState<WalletTab>('home')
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

  useEffect(() => {
    const handleInstallPrompt = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as InstallPromptEvent)
    }
    const handleInstalled = () => {
      setInstallPrompt(null)
      setToast({ tone: 'success', title: 'Canopy installed', detail: 'Open the app from your device to use the same local vault.' })
    }
    window.addEventListener('beforeinstallprompt', handleInstallPrompt)
    window.addEventListener('appinstalled', handleInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt)
      window.removeEventListener('appinstalled', handleInstalled)
    }
  }, [])

  const displayOnboarding = onboarding === 'recovery' && !recoveryPhrase ? 'choose' : onboarding
  const showIosInstallHint = /iPad|iPhone|iPod/.test(window.navigator.userAgent) && !window.matchMedia('(display-mode: standalone)').matches

  const requestInstall = async () => {
    if (!installPrompt) return
    await installPrompt.prompt()
    const choice = await installPrompt.userChoice
    if (choice.outcome === 'dismissed') setToast({ tone: 'quiet', title: 'Install postponed', detail: 'Canopy remains available in this mobile browser.' })
    setInstallPrompt(null)
  }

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

  const copyAddress = async (address: string) => {
    if (!navigator.clipboard?.writeText) {
      setToast({ tone: 'danger', title: 'Copy unavailable', detail: 'This browser does not allow address copying from the wallet.' })
      return
    }
    try {
      await navigator.clipboard.writeText(address)
      setToast({ tone: 'quiet', title: 'Address copied', detail: 'Only the public Sepolia address was copied.' })
    } catch {
      setToast({ tone: 'danger', title: 'Copy unavailable', detail: 'The browser did not allow address copying. Select it manually instead.' })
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
      setToast({ tone: 'success', title: 'Vault unlocked', detail: 'Private material is held only in this active wallet session.' })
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
    setToast({ tone: 'quiet', title: 'Local vault removed', detail: 'No wallet data remains in this device’s local wallet storage.' })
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
    <main className={`wallet-shell${storagePlatform === 'extension' ? ' wallet-shell--extension' : ''}`}>
      <div className="ambient ambient--one" aria-hidden="true" />
      <div className="ambient ambient--two" aria-hidden="true" />
      <header className="topbar">
        <div className="wordmark" aria-label="Canopy Wallet">
          <span className="mark" aria-hidden="true"><i /><i /><i /></span>
          <span>CANOPY</span>
        </div>
        <div className="topbar-actions">
          {installPrompt ? <button type="button" className="install-button" onClick={() => void requestInstall()}>Install</button> : null}
          {!installPrompt && showIosInstallHint ? <span className="install-hint">Share · Add to Home Screen</span> : null}
          <div className="network-pill"><span aria-hidden="true" /> Sepolia only</div>
        </div>
      </header>

      {storagePlatform === 'browser' ? <div className="preview-banner preview-banner--ready" role="status">Mobile web mode: encrypted vault data remains on this browser and never leaves this device.</div> : null}
      {storagePlatform === 'volatile' ? <div className="preview-banner" role="status">This browser does not provide persistent vault storage. Wallet data will be cleared when this session ends.</div> : null}

      {screen === 'loading' ? <section className="state-card"><span className="spinner" aria-hidden="true" /><p>Opening local vault…</p></section> : null}

      {screen === 'onboarding' && displayOnboarding === 'choose' ? (
        <section className="onboarding glass-panel" aria-labelledby="welcome-title">
          <p className="eyebrow">Testnet-first self custody</p>
          <h1 id="welcome-title">Your keys, <em>intentionally local.</em></h1>
          <p className="lede">Create a Sepolia-only account or encrypt one test key in this wallet. Canopy works in a browser, as an installable web app, or as a Chromium extension.</p>
          <div className="choice-stack">
            <button ref={createButton} type="button" className="choice choice--primary" onClick={() => setOnboarding('create')}>
              <span className="choice__icon">＋</span><span><strong>Create a new wallet</strong><small>Generate a recovery phrase and local encrypted vault.</small></span><b aria-hidden="true">→</b>
            </button>
            <button type="button" className="choice" onClick={() => setOnboarding('import')}>
              <span className="choice__icon">↗</span><span><strong>Import test account</strong><small>Encrypt one existing EVM private key locally.</small></span><b aria-hidden="true">→</b>
            </button>
          </div>
          <p className="microcopy">Encrypted on this device · Not audited · Do not use with real funds. <a href="https://sepolia.dev/" target="_blank" rel="noreferrer">Get Sepolia ETH</a></p>
        </section>
      ) : null}

      {screen === 'onboarding' && displayOnboarding === 'create' ? <VaultForm title="Create encrypted vault" description="Choose a password of at least 12 characters. It never leaves this device." password={password} repeat={repeatPassword} onPassword={setPassword} onRepeat={setRepeatPassword} onSubmit={handleCreate} onBack={() => setOnboarding('choose')} action="Generate recovery phrase" /> : null}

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
          {activeTab === 'home' ? <HomeView wallet={wallet} balance={balance} balanceState={balanceState} onRefresh={() => void loadBalance(wallet)} onCopy={() => void copyAddress(wallet.address)} onSend={() => setActiveTab('send')} /> : null}
          {activeTab === 'send' ? <SendView input={sendInput} stage={sendStage} balanceState={balanceState} onChange={setSendInput} onSubmit={prepareSend} reviewButton={reviewButton} /> : null}
          {activeTab === 'activity' ? <ActivityView /> : null}
          {activeTab === 'settings' ? <SettingsView storagePlatform={storagePlatform} installed={window.matchMedia('(display-mode: standalone)').matches} canPromptInstall={Boolean(installPrompt)} showIosInstallHint={showIosInstallHint} onInstall={() => void requestInstall()} onLock={() => void lock()} onRemove={() => void resetVault()} /> : null}
          <nav className="wallet-tabs" aria-label="Wallet sections">
            <button type="button" className={activeTab === 'home' ? 'is-active' : ''} aria-current={activeTab === 'home' ? 'page' : undefined} onClick={() => setActiveTab('home')}><span aria-hidden="true">◌</span>Home</button>
            <button type="button" className={activeTab === 'send' ? 'is-active' : ''} aria-current={activeTab === 'send' ? 'page' : undefined} onClick={() => setActiveTab('send')}><span aria-hidden="true">↗</span>Send</button>
            <button type="button" className={activeTab === 'activity' ? 'is-active' : ''} aria-current={activeTab === 'activity' ? 'page' : undefined} onClick={() => setActiveTab('activity')}><span aria-hidden="true">◴</span>Activity</button>
            <button type="button" className={activeTab === 'settings' ? 'is-active' : ''} aria-current={activeTab === 'settings' ? 'page' : undefined} onClick={() => setActiveTab('settings')}><span aria-hidden="true">⌘</span>Settings</button>
          </nav>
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

function HomeView({ wallet, balance, balanceState, onRefresh, onCopy, onSend }: { wallet: Wallet; balance: bigint | null; balanceState: 'idle' | 'reading' | 'ready' | 'error'; onRefresh: () => void; onCopy: () => void; onSend: () => void }) {
  return <><section className="balance-card glass-panel"><div className="account-row"><span>Available on Sepolia</span><button type="button" onClick={onRefresh} disabled={balanceState === 'reading'} aria-label="Refresh Sepolia balance">↻</button></div><div className="balance-display"><strong>{displayEth(balance)}</strong><span>ETH</span></div><div className="address-row"><code>{shorten(wallet.address)}</code><button type="button" onClick={onCopy}>Copy</button></div>{balanceState === 'error' ? <p className="stale-note">Balance may be stale. Sepolia connection needs attention.</p> : null}</section><section className="wallet-action-card glass-panel" aria-labelledby="quick-actions-title"><p className="eyebrow">Account actions</p><h2 id="quick-actions-title">Move with a review.</h2><p>Canopy prepares a native Sepolia transfer, shows the maximum cost, then requires a final confirmation before it broadcasts.</p><button type="button" className="action-button" onClick={onSend}>Send Sepolia ETH <span aria-hidden="true">→</span></button></section></>
}

function SendView({ input, stage, balanceState, onChange, onSubmit, reviewButton }: { input: TransferInput; stage: SendStage; balanceState: 'idle' | 'reading' | 'ready' | 'error'; onChange: (input: TransferInput) => void; onSubmit: (event: FormEvent) => void; reviewButton: React.RefObject<HTMLButtonElement | null> }) {
  return <section className="send-card glass-panel" aria-labelledby="send-title"><div className="section-heading"><div><p className="eyebrow">Native transfer</p><h2 id="send-title">Send Sepolia ETH</h2></div><span className="scope-label">Testnet only</span></div><form onSubmit={onSubmit} className="send-form"><label>Recipient address<input value={input.recipient} onChange={(event) => onChange({ ...input, recipient: event.target.value })} placeholder="0x…" autoComplete="off" spellCheck="false" required /></label><label>Amount in ETH<div className="amount-input"><input value={input.amount} onChange={(event) => onChange({ ...input, amount: event.target.value })} placeholder="0.00" inputMode="decimal" required /><span>ETH</span></div></label><p className="form-note">Canopy preflights a native transfer only. It rejects contract data, mainnet, and insufficient maximum cost before review.</p><button ref={reviewButton} type="submit" className="action-button" disabled={stage !== 'draft' || balanceState === 'reading'}>{stage === 'preflighting' ? 'Preflighting…' : 'Review transfer'} <span aria-hidden="true">→</span></button></form></section>
}

function ActivityView() {
  return <section className="empty-state glass-panel" aria-labelledby="activity-title"><div className="empty-orb" aria-hidden="true">◴</div><p className="eyebrow">Local session</p><h2 id="activity-title">No recorded activity.</h2><p>Canopy does not sync account history from a third-party indexer in this release. Transaction records are not retained beyond the current status surface.</p></section>
}

function SettingsView({ storagePlatform, installed, canPromptInstall, showIosInstallHint, onInstall, onLock, onRemove }: { storagePlatform: StoragePlatform; installed: boolean; canPromptInstall: boolean; showIosInstallHint: boolean; onInstall: () => void; onLock: () => void; onRemove: () => void }) {
  const storageLabel = storagePlatform === 'browser' ? 'Encrypted IndexedDB vault' : storagePlatform === 'extension' ? 'Chrome extension vault' : 'Volatile session storage'
  return <section className="settings-stack" aria-label="Wallet settings"><article className="settings-card glass-panel"><p className="eyebrow">Storage</p><h2>{storageLabel}</h2><p>{storagePlatform === 'browser' ? 'Your encrypted vault is scoped to this browser and origin. Clearing site data or browser eviction can remove it; keep your recovery phrase offline.' : storagePlatform === 'extension' ? 'Your encrypted vault is held in the current Chromium extension profile and does not automatically move to browser/PWA mode.' : 'This browser cannot persist a local vault. Wallet data ends with the session.'}</p></article><article className="settings-card glass-panel"><p className="eyebrow">Install</p><h2>{installed ? 'Running as an installed web app' : 'Use Canopy your way'}</h2><p>{installed ? 'The installed PWA uses the same browser-local vault for this origin.' : showIosInstallHint ? 'In Safari, use Share, then Add to Home Screen. iOS browsers do not provide the standard install-prompt event.' : 'When supported, install Canopy for a standalone app window. Installation never changes the wallet’s local-only storage model.'}</p>{canPromptInstall ? <button type="button" className="secondary-button" onClick={onInstall}>Install Canopy</button> : null}</article><article className="settings-card glass-panel danger-zone"><p className="eyebrow">Session and vault</p><h2>Control local access.</h2><div className="settings-actions"><button type="button" className="secondary-button" onClick={onLock}>Lock now</button><button type="button" className="quiet-link" onClick={onRemove}>Remove local test vault</button></div></article></section>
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
