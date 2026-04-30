export type AppErrorType =
  | 'wallet_not_found'
  | 'wallet_rejected'
  | 'insufficient_balance'
  | 'contract_error'

export type ClassifiedError = {
  type: AppErrorType
  title: string
  message: string
}

const fallbackMessage = 'The transaction could not be completed.'

export function classifyError(error: unknown): ClassifiedError {
  const message = getErrorMessage(error)
  const lower = message.toLowerCase()

  if (
    lower.includes('not installed') ||
    lower.includes('not found') ||
    lower.includes('wallet missing') ||
    lower.includes('extension')
  ) {
    return {
      type: 'wallet_not_found',
      title: 'Wallet not found',
      message: 'Install or unlock a Stellar wallet, then try connecting again.',
    }
  }

  if (
    lower.includes('reject') ||
    lower.includes('denied') ||
    lower.includes('declined') ||
    lower.includes('cancel')
  ) {
    return {
      type: 'wallet_rejected',
      title: 'Request rejected',
      message: 'The wallet declined the request before it reached testnet.',
    }
  }

  if (
    lower.includes('insufficient') ||
    lower.includes('underfunded') ||
    lower.includes('balance') ||
    lower.includes('op_underfunded')
  ) {
    return {
      type: 'insufficient_balance',
      title: 'Insufficient balance',
      message: 'The connected account needs more testnet XLM for reward and fees.',
    }
  }

  return {
    type: 'contract_error',
    title: 'Contract call failed',
    message: message || fallbackMessage,
  }
}

function getErrorMessage(error: unknown) {
  if (typeof error === 'string') return error
  if (error instanceof Error) return error.message
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message?: unknown }).message ?? fallbackMessage)
  }

  return fallbackMessage
}
