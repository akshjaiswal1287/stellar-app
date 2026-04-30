#![cfg(test)]

use super::*;
use reputation_token::{ReputationTokenContract, ReputationTokenContractClient};
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    token::{Client as TokenClient, StellarAssetClient},
    Address, Env, String,
};

#[test]
fn full_bounty_flow_escrows_pays_and_awards_reputation() {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().with_mut(|ledger| ledger.timestamp = 1_770_000_000);

    let admin = Address::generate(&env);
    let sponsor = Address::generate(&env);
    let hunter = Address::generate(&env);
    let token_admin = Address::generate(&env);

    let token_id = env
        .register_stellar_asset_contract_v2(token_admin.clone())
        .address();
    let token_admin_client = StellarAssetClient::new(&env, &token_id);
    let token_client = TokenClient::new(&env, &token_id);
    token_admin_client.mint(&sponsor, &1_000_i128);

    let reputation_id = env.register(ReputationTokenContract, ());
    let reputation_client = ReputationTokenContractClient::new(&env, &reputation_id);
    reputation_client.init(&admin);
    reputation_client.register_issuer(&admin, &sponsor);

    let bounty_id = env.register(BountyFlowContract, ());
    let bounty_client = BountyFlowContractClient::new(&env, &bounty_id);
    bounty_client.init(&admin, &token_id, &reputation_id);

    let id = bounty_client.create_bounty(
        &sponsor,
        &String::from_str(&env, "Audit Soroban payout router"),
        &String::from_str(&env, "ipfs://bounty-spec"),
        &250_i128,
        &1_770_086_400_u64,
    );

    assert_eq!(id, 1_u32);
    assert_eq!(token_client.balance(&sponsor), 750_i128);
    assert_eq!(token_client.balance(&bounty_client.address), 250_i128);

    bounty_client.submit_work(
        &hunter,
        &id,
        &String::from_str(&env, "ipfs://proof-and-pr"),
    );
    bounty_client.approve_work(&sponsor, &id);

    let bounty = bounty_client.get_bounty(&id);
    assert_eq!(bounty.status, BountyStatus::Approved);
    assert_eq!(token_client.balance(&hunter), 250_i128);
    assert_eq!(token_client.balance(&bounty_client.address), 0_i128);
    assert_eq!(reputation_client.balance(&hunter), 100_i128);
}

#[test]
fn sponsor_can_refund_open_bounty() {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().with_mut(|ledger| ledger.timestamp = 1_770_000_000);

    let admin = Address::generate(&env);
    let sponsor = Address::generate(&env);
    let token_admin = Address::generate(&env);

    let token_id = env
        .register_stellar_asset_contract_v2(token_admin.clone())
        .address();
    let token_admin_client = StellarAssetClient::new(&env, &token_id);
    let token_client = TokenClient::new(&env, &token_id);
    token_admin_client.mint(&sponsor, &500_i128);

    let reputation_id = env.register(ReputationTokenContract, ());
    let reputation_client = ReputationTokenContractClient::new(&env, &reputation_id);
    reputation_client.init(&admin);
    reputation_client.register_issuer(&admin, &sponsor);

    let bounty_id = env.register(BountyFlowContract, ());
    let bounty_client = BountyFlowContractClient::new(&env, &bounty_id);
    bounty_client.init(&admin, &token_id, &reputation_id);

    let id = bounty_client.create_bounty(
        &sponsor,
        &String::from_str(&env, "Design mobile bounty cards"),
        &String::from_str(&env, "ipfs://mobile-spec"),
        &125_i128,
        &1_770_086_400_u64,
    );
    bounty_client.refund_open(&sponsor, &id);

    let bounty = bounty_client.get_bounty(&id);
    assert_eq!(bounty.status, BountyStatus::Refunded);
    assert_eq!(token_client.balance(&sponsor), 500_i128);
}

#[test]
#[should_panic(expected = "Error(Contract, #8)")]
fn submitted_bounty_cannot_be_refunded_without_review() {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().with_mut(|ledger| ledger.timestamp = 1_770_000_000);

    let admin = Address::generate(&env);
    let sponsor = Address::generate(&env);
    let hunter = Address::generate(&env);
    let token_admin = Address::generate(&env);

    let token_id = env
        .register_stellar_asset_contract_v2(token_admin.clone())
        .address();
    let token_admin_client = StellarAssetClient::new(&env, &token_id);
    token_admin_client.mint(&sponsor, &500_i128);

    let reputation_id = env.register(ReputationTokenContract, ());
    let reputation_client = ReputationTokenContractClient::new(&env, &reputation_id);
    reputation_client.init(&admin);
    reputation_client.register_issuer(&admin, &sponsor);

    let bounty_id = env.register(BountyFlowContract, ());
    let bounty_client = BountyFlowContractClient::new(&env, &bounty_id);
    bounty_client.init(&admin, &token_id, &reputation_id);

    let id = bounty_client.create_bounty(
        &sponsor,
        &String::from_str(&env, "Write event listener"),
        &String::from_str(&env, "ipfs://event-spec"),
        &100_i128,
        &1_770_086_400_u64,
    );
    bounty_client.submit_work(&hunter, &id, &String::from_str(&env, "ipfs://proof"));
    bounty_client.refund_open(&sponsor, &id);
}
