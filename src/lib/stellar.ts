import { Client } from '@stellar/stellar-sdk/contract'
import { Networks as StellarNetworks } from '@stellar/stellar-sdk'
import { Server as RpcServer } from '@stellar/stellar-sdk/rpc'
import { classifyError } from './errors'
import { signAuthEntryWithWallet, signWithWallet } from './wallet'
import type { ActivityEvent, BountyAction } from './types'

const rpcUrl =
  import.meta.env.VITE_STELLAR_RPC_URL ?? 'https://soroban-testnet.stellar.org'
const horizonUrl =
  import.meta.env.VITE_HORIZON_URL ?? 'https://horizon-testnet.stellar.org'
const bountyContractId = import.meta.env.VITE_BOUNTY_FLOW_CONTRACT_ID

type DynamicContractClient = Record<
  string,
  (
    args: Record<string, unknown>,
    options?: { fee?: string; timeoutInSeconds?: number },
  ) => Promise<{
    signAndSend: () => Promise<{
      sendTransactionResponse?: { hash?: string; status?: string }
      getTransactionResponse?: { txHash?: string; status?: string }
    }>
  }>
>

export const isLiveContractConfigured = Boolean(bountyContractId)

export async function runBountyAction(action: BountyAction) {
  if (!isLiveContractConfigured) {
    return {
      hash: `demo-${action.type}-${Date.now().toString(16)}`,
      status: 'success' as const,
    }
  }

  try {
    const client = (await Client.from({
      contractId: bountyContractId,
      networkPassphrase: StellarNetworks.TESTNET,
      rpcUrl,
      publicKey: action.address,
      signTransaction: (xdr, opts) =>
        signWithWallet(
          xdr,
          opts?.networkPassphrase ?? StellarNetworks.TESTNET,
          opts?.address ?? action.address,
        ),
      signAuthEntry: (entry, opts) =>
        signAuthEntryWithWallet(
          entry,
          opts?.networkPassphrase ?? StellarNetworks.TESTNET,
          opts?.address ?? action.address,
        ),
      errorTypes: {
        3: { message: 'Invalid reward amount' },
        4: { message: 'Invalid deadline' },
        7: { message: 'Only the sponsor can review this bounty' },
        8: { message: 'Bounty is not in the required state' },
        9: { message: 'Submission window has closed' },
      },
    })) as unknown as DynamicContractClient

    const { method, args } = toContractCall(action)
    const assembled = await client[method](args, {
      fee: '10000000',
      timeoutInSeconds: 60,
    })
    const sent = await assembled.signAndSend()

    return {
      hash:
        sent.sendTransactionResponse?.hash ??
        sent.getTransactionResponse?.txHash ??
        'submitted',
      status:
        sent.getTransactionResponse?.status === 'SUCCESS'
          ? ('success' as const)
          : ('pending' as const),
    }
  } catch (error) {
    throw classifyError(error)
  }
}

export async function getXlmBalance(address: string): Promise<number | undefined> {
  try {
    const response = await fetch(`${horizonUrl}/accounts/${address}`)
    if (!response.ok) return undefined
    const account = (await response.json()) as {
      balances?: Array<{ asset_type: string; balance: string }>
    }
    const native = account.balances?.find(
      (balance) => balance.asset_type === 'native',
    )

    return native ? Number(native.balance) : undefined
  } catch {
    return undefined
  }
}

export async function assertSufficientBalance(address: string, amount: number) {
  const balance = await getXlmBalance(address)
  if (typeof balance === 'number' && balance < amount + 1) {
    throw classifyError(new Error('insufficient balance'))
  }

  return balance
}

export async function fetchContractEvents(
  cursor?: string,
): Promise<{ cursor?: string; events: ActivityEvent[] }> {
  if (!isLiveContractConfigured) {
    return { events: [] }
  }

  try {
    const server = new RpcServer(rpcUrl)
    const response = await server.getEvents({
      cursor,
      limit: 12,
      filters: [
        {
          type: 'contract',
          contractIds: [bountyContractId],
        },
      ],
    })

    return {
      cursor: response.cursor,
      events: response.events.map((event, index) => ({
        id: `${event.ledger}-${index}`,
        kind: 'sync',
        title: 'Contract event synced',
        meta: event.topic.map(String).join(' / '),
        ledger: `Testnet ledger ${event.ledger}`,
        timestamp: 'live',
      })),
    }
  } catch {
    return { events: [] }
  }
}

function toContractCall(action: BountyAction) {
  if (action.type === 'create') {
    return {
      method: 'create_bounty',
      args: {
        sponsor: action.address,
        title: action.bounty.title,
        spec_uri: action.bounty.specUri,
        reward: BigInt(action.bounty.reward),
        deadline: BigInt(Math.floor(new Date(action.bounty.deadline).getTime() / 1000)),
      },
    }
  }

  if (action.type === 'submit') {
    return {
      method: 'submit_work',
      args: {
        hunter: action.address,
        bounty_id: action.bountyId,
        proof_uri: action.proofUri,
      },
    }
  }

  if (action.type === 'approve') {
    return {
      method: 'approve_work',
      args: {
        sponsor: action.address,
        bounty_id: action.bountyId,
      },
    }
  }

  return {
    method: 'refund_open',
    args: {
      sponsor: action.address,
      bounty_id: action.bountyId,
    },
  }
}
