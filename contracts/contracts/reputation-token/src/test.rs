#![cfg(test)]

use super::*;
use soroban_sdk::{testutils::Address as _, Address, Env, String};

#[test]
fn admin_registers_issuer_and_awards_reputation() {
    let env = Env::default();
    env.mock_all_auths();

    let contract_id = env.register(ReputationTokenContract, ());
    let client = ReputationTokenContractClient::new(&env, &contract_id);

    let admin = Address::generate(&env);
    let issuer = Address::generate(&env);
    let hunter = Address::generate(&env);

    client.init(&admin);
    client.register_issuer(&admin, &issuer);
    client.award(
        &issuer,
        &hunter,
        &75_i128,
        &String::from_str(&env, "accepted-bounty"),
    );

    assert_eq!(client.admin(), admin);
    assert!(client.is_issuer(&issuer));
    assert_eq!(client.balance(&hunter), 75_i128);
    assert_eq!(client.supply(), 75_i128);
}

#[test]
#[should_panic(expected = "Error(Contract, #4)")]
fn unregistered_issuer_cannot_award() {
    let env = Env::default();
    env.mock_all_auths();

    let contract_id = env.register(ReputationTokenContract, ());
    let client = ReputationTokenContractClient::new(&env, &contract_id);

    let admin = Address::generate(&env);
    let issuer = Address::generate(&env);
    let hunter = Address::generate(&env);

    client.init(&admin);
    client.award(
        &issuer,
        &hunter,
        &25_i128,
        &String::from_str(&env, "should-fail"),
    );
}
