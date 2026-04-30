# BountyFlow

BountyFlow is a Stellar testnet bounty dApp for funded work, proof submission, sponsor approval, escrow payout, live event sync, and non-transferable reputation awards.

## Submission Status

| Requirement | Status |
| --- | --- |
| Multi-wallet integration | StellarWalletsKit with Freighter, xBull, Albedo, Rabet, LOBSTR |
| 3 error types handled | Wallet not found, rejected request, insufficient balance |
| Contract deployed on testnet | BountyFlow + ReputationToken deployed |
| Contract called from frontend | `create_bounty`, `submit_work`, `approve_work`, `refund_open` service calls |
| Transaction status visible | Pending, success, and failed tracker in the app |
| Real-time events | RPC event polling with demo fallback |
| 3+ tests passing | 6 frontend tests + 5 Soroban tests |
| CI/CD | GitHub Actions runs frontend tests/build and contract tests |
| Mobile responsive | Verified with Playwright screenshot |
| 8+ meaningful commits | Yes |

## Links

- Live demo: add Vercel/Netlify URL after deployment
- Demo video: add 1-minute video URL after recording
- BountyFlow contract: [CCSNOB5PK6KFPDDV3KY2KWAHZODE3BA4EPZ5Q2T76TNE3RVBOOO4N7PV](https://lab.stellar.org/r/testnet/contract/CCSNOB5PK6KFPDDV3KY2KWAHZODE3BA4EPZ5Q2T76TNE3RVBOOO4N7PV)
- Reputation contract: [CBGLV3CUOEBHVO7EOXKKNM6UMQAQTRDRWORJUDDN43DWZSXX27SFUCBS](https://lab.stellar.org/r/testnet/contract/CBGLV3CUOEBHVO7EOXKKNM6UMQAQTRDRWORJUDDN43DWZSXX27SFUCBS)
- Verifiable contract call: [`approve_work` transaction](https://stellar.expert/explorer/testnet/tx/07a496b71d34d943215275c0bf9051e93f1966c1f11972935d21b46e38d7d52c)

## Screenshots

Wallet options and desktop app:

![Wallet options desktop](docs/screenshots/wallet-options-desktop.png)

Mobile responsive view:

![Mobile responsive](docs/screenshots/mobile-responsive.png)

Test output:

![Test output](docs/screenshots/test-output.png)

## Testnet Deployment

Deployment evidence is stored in [`deployment/testnet.json`](deployment/testnet.json).

| Item | Value |
| --- | --- |
| Network | Stellar testnet |
| Deployer | `GB3UD425FJS43QKH6X2MD3NIEIWW4KSRVFNXLVS6ONV4WA6ACIJ6N3FU` |
| Native token contract | `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` |
| BountyFlow deploy tx | `f7630d814b540a5b45144481977279a900a6338dd4efe7217a7f1dfb340f1739` |
| Reputation deploy tx | `116e9763f5dde0f185d84b142566b14deb7ded943e336a3795dbcd350cc560cc` |
| Create bounty tx | `5a23baba24159787286e02aac203e4d18779979a2557485249e599efece74242` |
| Submit work tx | `31b7e9821d2d178d135fdb29d7f1e157e80684fa694a04b78fb9ae2c51637898` |
| Approve work tx | `07a496b71d34d943215275c0bf9051e93f1966c1f11972935d21b46e38d7d52c` |

The sample bounty reached `Approved`, released `10000000` stroops of native test XLM, and minted `100` reputation to the hunter.

## Local Setup

```bash
npm ci --ignore-scripts
cp .env.example .env
npm run dev
```

Open the local URL printed by Vite.

## Environment

```bash
VITE_STELLAR_RPC_URL=https://soroban-testnet.stellar.org
VITE_HORIZON_URL=https://horizon-testnet.stellar.org
VITE_BOUNTY_FLOW_CONTRACT_ID=CCSNOB5PK6KFPDDV3KY2KWAHZODE3BA4EPZ5Q2T76TNE3RVBOOO4N7PV
VITE_REPUTATION_TOKEN_CONTRACT_ID=CBGLV3CUOEBHVO7EOXKKNM6UMQAQTRDRWORJUDDN43DWZSXX27SFUCBS
```

## Scripts

```bash
npm test
npm run build
cargo test --manifest-path contracts/Cargo.toml
```

Build contracts:

```powershell
.\scripts\build-contracts.ps1
```

Deploy fresh testnet contracts:

```powershell
.\scripts\deploy-testnet.ps1 -SourceAccount deployer
```

Run a full demo flow:

```powershell
.\scripts\invoke-demo-flow.ps1 -Sponsor deployer -Hunter my-freighter
```

## Architecture

- `contracts/contracts/bounty-flow`: funded escrow contract for bounty lifecycle, token transfers, events, and inter-contract reputation awards.
- `contracts/contracts/reputation-token`: non-transferable reputation contract with issuer registration and award events.
- `src/lib/wallet.ts`: StellarWalletsKit setup and wallet signing.
- `src/lib/stellar.ts`: contract action service, balance checks, transaction submission, and RPC event polling.
- `src/App.tsx`: Web3 landing hero, bounty board, wallet section, tx tracker, and event feed.

## Final Submission Steps

1. Push this repo to a public GitHub repository.
2. Deploy the frontend to Vercel, Netlify, or similar and replace the live demo placeholder.
3. Record a 1-minute walkthrough and replace the demo video placeholder.
4. Submit the GitHub repository link in the challenge portal.
