import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Code2,
  ExternalLink,
  GitPullRequest,
  Radio,
  ShieldCheck,
  Trophy,
  Wallet,
} from 'lucide-react'
import './App.css'
import { classifyError, type ClassifiedError } from './lib/errors'
import {
  calculateStats,
  getStatusTone,
  sampleBounties,
  sampleEvents,
  sampleTransactions,
  shortAddress,
} from './lib/mockData'
import {
  assertSufficientBalance,
  fetchContractEvents,
  isLiveContractConfigured,
  runBountyAction,
} from './lib/stellar'
import {
  connectWallet,
  disconnectWallet,
  getSupportedWallets,
  initWalletKit,
} from './lib/wallet'
import type {
  ActivityEvent,
  Bounty,
  BountyStatus,
  TxRecord,
  WalletOption,
  WalletState,
} from './lib/types'

const videoUrl =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260217_030345_246c0224-10a4-422c-b324-070b7c0eceda.mp4'

const navItems = ['Get Started', 'Developers', 'Features', 'Resources']

function App() {
  const [wallet, setWallet] = useState<WalletState>({ connecting: false })
  const [wallets, setWallets] = useState<WalletOption[]>([])
  const [bounties, setBounties] = useState<Bounty[]>(sampleBounties)
  const [events, setEvents] = useState<ActivityEvent[]>(sampleEvents)
  const [transactions, setTransactions] =
    useState<TxRecord[]>(sampleTransactions)
  const [appError, setAppError] = useState<ClassifiedError>()
  const [eventCursor, setEventCursor] = useState<string>()

  const stats = useMemo(() => calculateStats(bounties), [bounties])
  const activeBounty =
    bounties.find((bounty) => bounty.status === 'Submitted') ?? bounties[0]

  useEffect(() => {
    initWalletKit()
    getSupportedWallets()
      .then(setWallets)
      .catch((error) => setAppError(classifyError(error)))
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => {
      fetchContractEvents(eventCursor).then((payload) => {
        if (payload.cursor) setEventCursor(payload.cursor)
        if (payload.events.length > 0) {
          setEvents((current) => [...payload.events, ...current].slice(0, 8))
        }
      })
    }, 7000)

    return () => window.clearInterval(timer)
  }, [eventCursor])

  async function handleConnect() {
    setWallet((current) => ({ ...current, connecting: true }))
    setAppError(undefined)

    try {
      const { address } = await connectWallet()
      const balance = await assertSufficientBalance(address, 0)
      setWallet({ address, balance, connecting: false })
    } catch (error) {
      setWallet((current) => ({ ...current, connecting: false }))
      setAppError(classifyError(error))
    }
  }

  async function handleDisconnect() {
    await disconnectWallet()
    setWallet({ connecting: false })
  }

  async function handleBountyAction(
    type: 'create' | 'submit' | 'approve' | 'refund',
    bounty: Bounty,
  ) {
    if (!wallet.address) {
      setAppError(classifyError(new Error('wallet not found')))
      return
    }

    const address = wallet.address
    const txId = createId()
    const label = `${actionLabel(type)} #${bounty.id}`
    setAppError(undefined)
    setTransactions((current) => [
      { id: txId, label, status: 'pending', submittedAt: 'now' },
      ...current,
    ])

    try {
      if (type === 'create') {
        await assertSufficientBalance(address, bounty.reward)
      }

      const result = await runBountyAction(toAction(type, bounty, address))
      setTransactions((current) =>
        current.map((tx) =>
          tx.id === txId
            ? { ...tx, status: result.status, hash: result.hash }
            : tx,
        ),
      )
      setBounties((current) =>
        current.map((item) =>
          item.id === bounty.id ? applyBountyStatus(type, item, address) : item,
        ),
      )
      setEvents((current) => [toEvent(type, bounty), ...current].slice(0, 8))
    } catch (error) {
      setTransactions((current) =>
        current.map((tx) =>
          tx.id === txId ? { ...tx, status: 'failed', hash: 'not-submitted' } : tx,
        ),
      )
      setAppError(classifyError(error))
    }
  }

  return (
    <main className="app-shell">
      <section className="hero-section" id="get-started">
        <video
          className="hero-video"
          src={videoUrl}
          autoPlay
          muted
          loop
          playsInline
        />
        <div className="hero-overlay" />
        <nav className="navbar" aria-label="Primary navigation">
          <div className="nav-left">
            <a className="wordmark" href="#get-started" aria-label="BountyFlow">
              BOUNTYFLOW
            </a>
            <div className="nav-links">
              {navItems.map((item) => (
                <a href={`#${item.toLowerCase().replace(' ', '-')}`} key={item}>
                  <span>{item}</span>
                  <ChevronDown size={14} strokeWidth={2} />
                </a>
              ))}
            </div>
          </div>
          <button className="outline-pill" type="button" onClick={handleConnect}>
            <span>{wallet.address ? shortAddress(wallet.address) : 'Connect Wallet'}</span>
          </button>
        </nav>

        <div className="hero-content">
          <div className="hero-badge">
            <span className="badge-dot" />
            <span>Testnet review build opens</span>
            <strong> May 1, 2026</strong>
          </div>
          <div className="hero-copy">
            <h1>Bounties that Pay the Moment Work Ships</h1>
            <p>
              BountyFlow escrows Stellar testnet rewards, streams proof events,
              and mints on-chain reputation when sponsors approve completed work.
            </p>
          </div>
          <button className="solid-pill" type="button" onClick={handleConnect}>
            <span>{wallet.connecting ? 'Connecting...' : 'Launch BountyFlow'}</span>
          </button>
        </div>
      </section>

      <section className="dashboard-section" id="features">
        <div className="section-header">
          <div>
            <span className="eyebrow">Mission Control</span>
            <h2>Escrow, review, payout, reputation</h2>
          </div>
          <div className="network-pill">
            <Radio size={16} />
            <span>{isLiveContractConfigured ? 'Live testnet' : 'Demo mode'}</span>
          </div>
        </div>

        <div className="stats-grid">
          <StatTile icon={<Wallet size={18} />} label="Locked" value={`${stats.locked} XLM`} />
          <StatTile icon={<GitPullRequest size={18} />} label="Open" value={stats.open} />
          <StatTile icon={<Clock3 size={18} />} label="In review" value={stats.submitted} />
          <StatTile icon={<Trophy size={18} />} label="Paid" value={stats.paid} />
        </div>

        {appError ? (
          <div className="error-banner" role="alert">
            <AlertTriangle size={18} />
            <div>
              <strong>{appError.title}</strong>
              <span>{appError.message}</span>
            </div>
          </div>
        ) : null}

        <div className="workspace-grid">
          <section className="glass-panel bounty-panel" aria-labelledby="bounty-board">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">Bounty Board</span>
                <h3 id="bounty-board">Active contract work</h3>
              </div>
              <button
                className="icon-action"
                type="button"
                aria-label="Fund selected bounty"
                onClick={() => handleBountyAction('create', activeBounty)}
              >
                <Code2 size={17} />
              </button>
            </div>

            <div className="bounty-list">
              {bounties.map((bounty) => (
                <article className="bounty-card" key={bounty.id}>
                  <div className="bounty-topline">
                    <span className={`status-pill ${getStatusTone(bounty.status)}`}>
                      {bounty.status}
                    </span>
                    <span>{bounty.reward} test XLM</span>
                  </div>
                  <h4>{bounty.title}</h4>
                  <div className="tag-row">
                    {bounty.tags.map((tag) => (
                      <span key={tag}>{tag}</span>
                    ))}
                  </div>
                  <div className="progress-track">
                    <span style={{ width: `${bounty.progress}%` }} />
                  </div>
                  <div className="bounty-meta">
                    <span>{bounty.deadline}</span>
                    <a href={explorerLink()} target="_blank" rel="noreferrer">
                      Explorer <ExternalLink size={12} />
                    </a>
                  </div>
                  <div className="action-row">
                    <button
                      type="button"
                      onClick={() => handleBountyAction('submit', bounty)}
                      disabled={bounty.status !== 'Open'}
                    >
                      Submit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBountyAction('approve', bounty)}
                      disabled={bounty.status !== 'Submitted'}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBountyAction('refund', bounty)}
                      disabled={bounty.status !== 'Open'}
                    >
                      Refund
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <aside className="side-stack">
            <section className="glass-panel wallet-panel" id="developers">
              <div className="panel-heading compact">
                <div>
                  <span className="eyebrow">Wallets</span>
                  <h3>Multi-wallet access</h3>
                </div>
                <button
                  className="icon-action"
                  type="button"
                  aria-label={wallet.address ? 'Disconnect wallet' : 'Connect wallet'}
                  onClick={wallet.address ? handleDisconnect : handleConnect}
                >
                  <Wallet size={17} />
                </button>
              </div>
              <div className="connected-account">
                <span>Account</span>
                <strong>{shortAddress(wallet.address)}</strong>
                <small>
                  {typeof wallet.balance === 'number'
                    ? `${wallet.balance.toFixed(2)} test XLM`
                    : 'Balance pending'}
                </small>
              </div>
              <div className="wallet-options">
                {wallets.slice(0, 5).map((option) => (
                  <div className="wallet-option" key={option.id}>
                    {option.icon ? <img src={option.icon} alt="" /> : <Wallet size={16} />}
                    <span>{option.name}</span>
                    <strong>{option.available ? 'Ready' : 'Install'}</strong>
                  </div>
                ))}
              </div>
            </section>

            <section className="glass-panel tx-panel">
              <div className="panel-heading compact">
                <div>
                  <span className="eyebrow">Transactions</span>
                  <h3>Status tracker</h3>
                </div>
                <Activity size={18} />
              </div>
              <div className="tx-list">
                {transactions.map((tx) => (
                  <div className="tx-row" key={tx.id}>
                    {statusIcon(tx.status)}
                    <div>
                      <strong>{tx.label}</strong>
                      <span>{tx.hash ? `${tx.hash.slice(0, 18)}...` : tx.submittedAt}</span>
                    </div>
                    <em>{tx.status}</em>
                  </div>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </section>

      <section className="event-section" id="resources">
        <div className="section-header">
          <div>
            <span className="eyebrow">Realtime Sync</span>
            <h2>Contract events as product state</h2>
          </div>
          <ShieldCheck size={24} />
        </div>
        <div className="event-grid">
          {events.map((event) => (
            <article className="event-card" key={event.id}>
              <span>{event.ledger}</span>
              <h3>{event.title}</h3>
              <p>{event.meta}</p>
              <small>{event.timestamp}</small>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}

function StatTile({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode
  label: string
  value: string | number
}) {
  return (
    <div className="stat-tile">
      {icon}
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

function statusIcon(status: TxRecord['status']) {
  if (status === 'success') return <CheckCircle2 className="tx-success" size={17} />
  if (status === 'failed') return <AlertTriangle className="tx-failed" size={17} />
  return <Clock3 className="tx-pending" size={17} />
}

function actionLabel(type: 'create' | 'submit' | 'approve' | 'refund') {
  const labels = {
    create: 'create_bounty',
    submit: 'submit_work',
    approve: 'approve_work',
    refund: 'refund_open',
  }

  return labels[type]
}

function toAction(
  type: 'create' | 'submit' | 'approve' | 'refund',
  bounty: Bounty,
  address: string,
) {
  if (type === 'create') return { type, bounty, address } as const
  if (type === 'submit') {
    return {
      type,
      bountyId: bounty.id,
      address,
      proofUri: `ipfs://proof-${bounty.id}`,
    } as const
  }
  return { type, bountyId: bounty.id, address } as const
}

function applyBountyStatus(
  type: 'create' | 'submit' | 'approve' | 'refund',
  bounty: Bounty,
  address: string,
): Bounty {
  const statusByAction: Record<typeof type, BountyStatus> = {
    create: 'Open',
    submit: 'Submitted',
    approve: 'Approved',
    refund: 'Refunded',
  }

  return {
    ...bounty,
    hunter: type === 'submit' ? shortAddress(address) : bounty.hunter,
    proofUri: type === 'submit' ? `ipfs://proof-${bounty.id}` : bounty.proofUri,
    progress: type === 'approve' ? 100 : Math.max(bounty.progress, 68),
    status: statusByAction[type],
  }
}

function toEvent(
  type: 'create' | 'submit' | 'approve' | 'refund',
  bounty: Bounty,
): ActivityEvent {
  const eventCopy = {
    create: ['Escrow funded', `Bounty #${bounty.id} locked ${bounty.reward} test XLM`],
    submit: ['Proof submitted', `Bounty #${bounty.id} received a proof URI`],
    approve: [
      'Payout released',
      `Bounty #${bounty.id} paid ${bounty.reward} test XLM and minted REP`,
    ],
    refund: ['Bounty refunded', `Bounty #${bounty.id} returned escrow to sponsor`],
  } satisfies Record<typeof type, [string, string]>

  return {
    id: createId(),
    kind: type === 'approve' ? 'approved' : type === 'submit' ? 'submitted' : 'created',
    title: eventCopy[type][0],
    meta: eventCopy[type][1],
    ledger: 'Testnet ledger pending',
    timestamp: 'now',
  }
}

function explorerLink() {
  return isLiveContractConfigured
    ? 'https://stellar.expert/explorer/testnet'
    : 'https://stellar.expert/explorer/testnet'
}

function createId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }

  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export default App
