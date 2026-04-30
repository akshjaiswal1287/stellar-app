param(
  [string]$SourceAccount = 'deployer'
)

$ErrorActionPreference = 'Stop'

stellar keys fund $SourceAccount --network testnet
stellar contract build --manifest-path contracts\Cargo.toml --out-dir target\wasm

$admin = (stellar keys public-key $SourceAccount).Trim()
$nativeToken = (stellar contract asset id --asset native --network testnet | Select-Object -First 1).Trim()

$reputationId = (
  stellar contract deploy `
    --wasm target\wasm\reputation_token.wasm `
    --source-account $SourceAccount `
    --network testnet `
    --alias bountyflow-reputation |
  Select-Object -First 1
).Trim()

$bountyFlowId = (
  stellar contract deploy `
    --wasm target\wasm\bounty_flow.wasm `
    --source-account $SourceAccount `
    --network testnet `
    --alias bountyflow-escrow |
  Select-Object -First 1
).Trim()

stellar contract invoke `
  --id $reputationId `
  --source-account $SourceAccount `
  --network testnet `
  -- init --admin $admin

stellar contract invoke `
  --id $bountyFlowId `
  --source-account $SourceAccount `
  --network testnet `
  -- init `
  --admin $admin `
  --reward_token $nativeToken `
  --reputation_token $reputationId

stellar contract invoke `
  --id $reputationId `
  --source-account $SourceAccount `
  --network testnet `
  -- register_issuer --admin $admin --issuer $admin

Write-Output "BountyFlow contract: $bountyFlowId"
Write-Output "Reputation contract: $reputationId"
Write-Output "Native token contract: $nativeToken"
