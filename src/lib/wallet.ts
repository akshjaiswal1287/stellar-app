import { StellarWalletsKit } from '@creit.tech/stellar-wallets-kit/sdk'
import { Networks as WalletNetworks } from '@creit.tech/stellar-wallets-kit/types'
import { AlbedoModule } from '@creit.tech/stellar-wallets-kit/modules/albedo'
import { FreighterModule } from '@creit.tech/stellar-wallets-kit/modules/freighter'
import { LobstrModule } from '@creit.tech/stellar-wallets-kit/modules/lobstr'
import { RabetModule } from '@creit.tech/stellar-wallets-kit/modules/rabet'
import { xBullModule } from '@creit.tech/stellar-wallets-kit/modules/xbull'
import { classifyError } from './errors'
import type { WalletOption } from './types'

let initialized = false

export function initWalletKit() {
  if (initialized || typeof window === 'undefined') return

  StellarWalletsKit.init({
    modules: [
      new FreighterModule(),
      new xBullModule(),
      new AlbedoModule(),
      new RabetModule(),
      new LobstrModule(),
    ],
    network: WalletNetworks.TESTNET,
    authModal: {
      showInstallLabel: true,
      hideUnsupportedWallets: false,
    },
  })
  initialized = true
}

export async function getSupportedWallets(): Promise<WalletOption[]> {
  initWalletKit()
  const wallets = await StellarWalletsKit.refreshSupportedWallets()

  return wallets.map((wallet) => ({
    id: wallet.id,
    name: wallet.name,
    available: wallet.isAvailable,
    icon: wallet.icon,
  }))
}

export async function connectWallet() {
  try {
    initWalletKit()
    return await StellarWalletsKit.authModal()
  } catch (error) {
    throw classifyError(error)
  }
}

export async function disconnectWallet() {
  initWalletKit()
  await StellarWalletsKit.disconnect()
}

export async function signWithWallet(
  xdr: string,
  networkPassphrase: string,
  address: string,
) {
  initWalletKit()

  return StellarWalletsKit.signTransaction(xdr, {
    networkPassphrase,
    address,
  })
}

export async function signAuthEntryWithWallet(
  authEntry: string,
  networkPassphrase: string,
  address: string,
) {
  initWalletKit()

  return StellarWalletsKit.signAuthEntry(authEntry, {
    networkPassphrase,
    address,
  })
}
