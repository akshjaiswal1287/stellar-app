import type { ActivityEvent, Bounty, BountyStatus, TxRecord } from './types'

export const sampleBounties: Bounty[] = [
  {
    id: 1,
    title: 'Audit the Soroban payout router',
    sponsor: 'GDUX...K9WA',
    hunter: 'GB3R...M2QV',
    reward: 420,
    reputation: 100,
    status: 'Submitted',
    deadline: '2026-05-07',
    specUri: 'ipfs://bountyflow-router-audit',
    proofUri: 'ipfs://hunter-router-report',
    tags: ['security', 'soroban', 'escrow'],
    progress: 76,
  },
  {
    id: 2,
    title: 'Build mobile claim receipts',
    sponsor: 'GC5V...1NQP',
    reward: 260,
    reputation: 80,
    status: 'Open',
    deadline: '2026-05-10',
    specUri: 'ipfs://mobile-receipts-spec',
    tags: ['frontend', 'mobile', 'events'],
    progress: 38,
  },
  {
    id: 3,
    title: 'Index accepted work into live feed',
    sponsor: 'GDQ2...7LKP',
    hunter: 'GAV9...8RME',
    reward: 315,
    reputation: 100,
    status: 'Approved',
    deadline: '2026-05-03',
    specUri: 'ipfs://event-indexer-spec',
    proofUri: 'ipfs://event-indexer-proof',
    tags: ['indexer', 'rpc', 'reputation'],
    progress: 100,
  },
]

export const sampleEvents: ActivityEvent[] = [
  {
    id: 'evt-approval',
    kind: 'approved',
    title: 'Payout released',
    meta: 'Bounty #3 paid 315 test XLM and minted 100 REP',
    ledger: 'Testnet ledger 185248',
    timestamp: 'now',
  },
  {
    id: 'evt-submit',
    kind: 'submitted',
    title: 'Proof submitted',
    meta: 'Bounty #1 received an IPFS proof package',
    ledger: 'Testnet ledger 185241',
    timestamp: '2m ago',
  },
  {
    id: 'evt-created',
    kind: 'created',
    title: 'Escrow funded',
    meta: 'Bounty #2 locked 260 test XLM in contract escrow',
    ledger: 'Testnet ledger 185230',
    timestamp: '8m ago',
  },
]

export const sampleTransactions: TxRecord[] = [
  {
    id: 'tx-1',
    label: 'approve_work #3',
    hash: '8c1f9d67f1b44c6c9f6f0d5a2d9f0f70c8d0bountyflow',
    status: 'success',
    submittedAt: 'just now',
  },
  {
    id: 'tx-2',
    label: 'submit_work #1',
    hash: '2ac4b920e77b45f1b6f7c2db7d52bf1b9e13proof',
    status: 'success',
    submittedAt: '2m ago',
  },
]

export function calculateStats(bounties: Bounty[]) {
  return {
    open: bounties.filter((bounty) => bounty.status === 'Open').length,
    submitted: bounties.filter((bounty) => bounty.status === 'Submitted').length,
    paid: bounties.filter((bounty) => bounty.status === 'Approved').length,
    locked: bounties
      .filter((bounty) => bounty.status === 'Open' || bounty.status === 'Submitted')
      .reduce((total, bounty) => total + bounty.reward, 0),
  }
}

export function getStatusTone(status: BountyStatus) {
  const tones: Record<BountyStatus, string> = {
    Open: 'tone-open',
    Submitted: 'tone-submitted',
    Approved: 'tone-approved',
    Refunded: 'tone-refunded',
    Expired: 'tone-expired',
  }

  return tones[status]
}

export function shortAddress(address?: string) {
  if (!address) return 'Not connected'
  if (address.length <= 12) return address
  return `${address.slice(0, 6)}...${address.slice(-5)}`
}
