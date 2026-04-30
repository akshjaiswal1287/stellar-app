#![no_std]
use soroban_sdk::{
    contract, contracterror, contractimpl, contractmeta, contracttype, panic_with_error,
    symbol_short, Address, Env, String,
};

#[contract]
pub struct ReputationTokenContract;

contractmeta!(
    key = "Description",
    val = "BountyFlow non-transferable reputation token"
);

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Admin,
    Issuer(Address),
    Balance(Address),
    Supply,
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum ReputationError {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    NotAdmin = 3,
    IssuerMissing = 4,
    InvalidAmount = 5,
}

#[contractimpl]
impl ReputationTokenContract {
    pub fn init(env: Env, admin: Address) {
        if env.storage().instance().has(&DataKey::Admin) {
            panic_with_error!(&env, ReputationError::AlreadyInitialized);
        }

        admin.require_auth();
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().persistent().set(&DataKey::Supply, &0_i128);
        env.events()
            .publish((symbol_short!("rep"), symbol_short!("init")), admin);
    }

    pub fn admin(env: Env) -> Address {
        read_admin(&env)
    }

    pub fn register_issuer(env: Env, admin: Address, issuer: Address) {
        ensure_admin(&env, &admin);
        env.storage()
            .persistent()
            .set(&DataKey::Issuer(issuer.clone()), &true);
        env.events()
            .publish((symbol_short!("rep"), symbol_short!("issuer")), issuer);
    }

    pub fn revoke_issuer(env: Env, admin: Address, issuer: Address) {
        ensure_admin(&env, &admin);
        env.storage()
            .persistent()
            .set(&DataKey::Issuer(issuer.clone()), &false);
        env.events()
            .publish((symbol_short!("rep"), symbol_short!("revoke")), issuer);
    }

    pub fn is_issuer(env: Env, issuer: Address) -> bool {
        env.storage()
            .persistent()
            .get(&DataKey::Issuer(issuer))
            .unwrap_or(false)
    }

    pub fn award(env: Env, issuer: Address, to: Address, amount: i128, reason: String) {
        if amount <= 0 {
            panic_with_error!(&env, ReputationError::InvalidAmount);
        }

        issuer.require_auth();
        if !Self::is_issuer(env.clone(), issuer.clone()) {
            panic_with_error!(&env, ReputationError::IssuerMissing);
        }

        let balance_key = DataKey::Balance(to.clone());
        let balance = Self::balance(env.clone(), to.clone());
        let supply = Self::supply(env.clone());

        env.storage()
            .persistent()
            .set(&balance_key, &(balance + amount));
        env.storage()
            .persistent()
            .set(&DataKey::Supply, &(supply + amount));
        env.events().publish(
            (symbol_short!("rep"), symbol_short!("award")),
            (issuer, to, amount, reason),
        );
    }

    pub fn balance(env: Env, id: Address) -> i128 {
        env.storage()
            .persistent()
            .get(&DataKey::Balance(id))
            .unwrap_or(0_i128)
    }

    pub fn supply(env: Env) -> i128 {
        env.storage()
            .persistent()
            .get(&DataKey::Supply)
            .unwrap_or(0_i128)
    }
}

fn read_admin(env: &Env) -> Address {
    env.storage()
        .instance()
        .get(&DataKey::Admin)
        .unwrap_or_else(|| panic_with_error!(env, ReputationError::NotInitialized))
}

fn ensure_admin(env: &Env, admin: &Address) {
    let stored = read_admin(env);
    if stored != *admin {
        panic_with_error!(env, ReputationError::NotAdmin);
    }
    admin.require_auth();
}

mod test;
