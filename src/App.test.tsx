import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import App from './App'

vi.mock('./lib/wallet', () => ({
  connectWallet: vi.fn(),
  disconnectWallet: vi.fn(),
  initWalletKit: vi.fn(),
  getSupportedWallets: vi.fn(() =>
    Promise.resolve([
      { id: 'freighter', name: 'Freighter', available: true },
      { id: 'xbull', name: 'xBull', available: true },
    ]),
  ),
}))

vi.mock('./lib/stellar', () => ({
  assertSufficientBalance: vi.fn(() => Promise.resolve(1000)),
  fetchContractEvents: vi.fn(() => Promise.resolve({ events: [] })),
  isLiveContractConfigured: false,
  runBountyAction: vi.fn(() =>
    Promise.resolve({ hash: 'demo-hash', status: 'success' }),
  ),
}))

describe('App', () => {
  it('renders the BountyFlow hero and wallet options', async () => {
    render(<App />)

    expect(
      screen.getByRole('heading', {
        name: /bounties that pay the moment work ships/i,
      }),
    ).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByText('Freighter')).toBeInTheDocument()
    })
  })
})
