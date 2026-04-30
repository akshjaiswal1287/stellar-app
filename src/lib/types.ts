export type BountyStatus =
  | 'Open'
  | 'Submitted'
  | 'Approved'
  | 'Refunded'
  | 'Expired'

export type Bounty = {
  id: number
  title: string
  sponsor: string
  hunter?: string
  reward: number
  reputation: number
  status: BountyStatus
  deadline: string
  specUri: string
  proofUri?: string
  tags: string[]
  progress: number
}

export type ActivityEvent = {
  id: string
  kind: 'created' | 'submitted' | 'approved' | 'refunded' | 'rep_award' | 'sync'
  title: string
  meta: string
  ledger: string
  timestamp: string
}

export type TxStatus = 'pending' | 'success' | 'failed'

export type TxRecord = {
  id: string
  label: string
  hash?: string
  status: TxStatus
  submittedAt: string
}

export type WalletOption = {
  id: string
  name: string
  available: boolean
  icon?: string
}

export type WalletState = {
  address?: string
  balance?: number
  connecting: boolean
}

export type BountyAction =
  | { type: 'create'; bounty: Bounty; address: string }
  | { type: 'submit'; bountyId: number; address: string; proofUri: string }
  | { type: 'approve'; bountyId: number; address: string }
  | { type: 'refund'; bountyId: number; address: string }
