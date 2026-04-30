param(
  [string]$Sponsor = 'deployer',
  [string]$Hunter = 'my-freighter',
  [string]$BountyFlowContract = 'CCSNOB5PK6KFPDDV3KY2KWAHZODE3BA4EPZ5Q2T76TNE3RVBOOO4N7PV'
)

$ErrorActionPreference = 'Stop'

$sponsorAddress = (stellar keys public-key $Sponsor).Trim()
$hunterAddress = (stellar keys public-key $Hunter).Trim()

stellar keys fund $Sponsor --network testnet
stellar keys fund $Hunter --network testnet

$bountyId = (
  stellar contract invoke `
    --id $BountyFlowContract `
    --source-account $Sponsor `
    --network testnet `
    -- create_bounty `
    --sponsor $sponsorAddress `
    --title "Audit Soroban payout router" `
    --spec_uri ipfs://bountyflow-router-audit `
    --reward 10000000 `
    --deadline 1790000000 |
  Select-Object -First 1
).Trim()

stellar contract invoke `
  --id $BountyFlowContract `
  --source-account $Hunter `
  --network testnet `
  -- submit_work `
  --hunter $hunterAddress `
  --bounty_id $bountyId `
  --proof_uri ipfs://bountyflow-router-proof

stellar contract invoke `
  --id $BountyFlowContract `
  --source-account $Sponsor `
  --network testnet `
  -- approve_work `
  --sponsor $sponsorAddress `
  --bounty_id $bountyId
