#![no_std]
use soroban_sdk::{
    contract, contracterror, contractimpl, contractmeta, contracttype, panic_with_error,
    symbol_short, token, vec, Address, Env, IntoVal, String, Val, Vec,
};

#[contract]
pub struct BountyFlowContract;

contractmeta!(
    key = "Description",
    val = "BountyFlow funded bounty escrow with reputation awards"
);

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Admin,
    RewardToken,
    ReputationToken,
    Count,
    Bounty(u32),
    Submission(u32),
}

#[contracttype]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
pub enum BountyStatus {
    Open,
    Submitted,
    Approved,
    Refunded,
    Expired,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Bounty {
    pub id: u32,
    pub sponsor: Address,
    pub title: String,
    pub spec_uri: String,
    pub reward: i128,
    pub deadline: u64,
    pub created_at: u64,
    pub status: BountyStatus,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Submission {
    pub bounty_id: u32,
    pub hunter: Address,
    pub proof_uri: String,
    pub submitted_at: u64,
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum BountyError {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    InvalidReward = 3,
    InvalidDeadline = 4,
    BountyMissing = 5,
    SubmissionMissing = 6,
    NotSponsor = 7,
    InvalidStatus = 8,
    DeadlinePassed = 9,
}

#[contractimpl]
impl BountyFlowContract {
    pub fn init(env: Env, admin: Address, reward_token: Address, reputation_token: Address) {
        if env.storage().instance().has(&DataKey::Admin) {
            panic_with_error!(&env, BountyError::AlreadyInitialized);
        }

        admin.require_auth();
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage()
            .instance()
            .set(&DataKey::RewardToken, &reward_token);
        env.storage()
            .instance()
            .set(&DataKey::ReputationToken, &reputation_token);
        env.storage().persistent().set(&DataKey::Count, &0_u32);
        env.events().publish(
            (symbol_short!("flow"), symbol_short!("init")),
            (admin, reward_token, reputation_token),
        );
    }

    pub fn create_bounty(
        env: Env,
        sponsor: Address,
        title: String,
        spec_uri: String,
        reward: i128,
        deadline: u64,
    ) -> u32 {
        sponsor.require_auth();
        if reward <= 0 {
            panic_with_error!(&env, BountyError::InvalidReward);
        }
        if deadline <= env.ledger().timestamp() {
            panic_with_error!(&env, BountyError::InvalidDeadline);
        }

        let token_client = token::Client::new(&env, &read_reward_token(&env));
        token_client.transfer(&sponsor, &env.current_contract_address(), &reward);

        let id = Self::count(env.clone()) + 1;
        let bounty = Bounty {
            id,
            sponsor,
            title,
            spec_uri,
            reward,
            deadline,
            created_at: env.ledger().timestamp(),
            status: BountyStatus::Open,
        };

        env.storage().persistent().set(&DataKey::Count, &id);
        env.storage()
            .persistent()
            .set(&DataKey::Bounty(id), &bounty);
        env.events()
            .publish((symbol_short!("bounty"), symbol_short!("created")), bounty);

        id
    }

    pub fn submit_work(env: Env, hunter: Address, bounty_id: u32, proof_uri: String) {
        hunter.require_auth();

        let mut bounty = read_bounty(&env, bounty_id);
        if bounty.status != BountyStatus::Open {
            panic_with_error!(&env, BountyError::InvalidStatus);
        }
        if env.ledger().timestamp() > bounty.deadline {
            panic_with_error!(&env, BountyError::DeadlinePassed);
        }

        let submission = Submission {
            bounty_id,
            hunter,
            proof_uri,
            submitted_at: env.ledger().timestamp(),
        };
        bounty.status = BountyStatus::Submitted;

        env.storage()
            .persistent()
            .set(&DataKey::Submission(bounty_id), &submission);
        env.storage()
            .persistent()
            .set(&DataKey::Bounty(bounty_id), &bounty);
        env.events().publish(
            (symbol_short!("bounty"), symbol_short!("submit")),
            (bounty, submission),
        );
    }

    pub fn approve_work(env: Env, sponsor: Address, bounty_id: u32) {
        sponsor.require_auth();

        let mut bounty = read_bounty(&env, bounty_id);
        if bounty.sponsor != sponsor {
            panic_with_error!(&env, BountyError::NotSponsor);
        }
        if bounty.status != BountyStatus::Submitted {
            panic_with_error!(&env, BountyError::InvalidStatus);
        }

        let submission = read_submission(&env, bounty_id);
        bounty.status = BountyStatus::Approved;
        env.storage()
            .persistent()
            .set(&DataKey::Bounty(bounty_id), &bounty);

        award_reputation(&env, &sponsor, &submission.hunter, bounty_id);
        let token_client = token::Client::new(&env, &read_reward_token(&env));
        token_client.transfer(
            &env.current_contract_address(),
            &submission.hunter,
            &bounty.reward,
        );

        env.events().publish(
            (symbol_short!("bounty"), symbol_short!("approved")),
            (bounty, submission),
        );
    }

    pub fn refund_open(env: Env, sponsor: Address, bounty_id: u32) {
        sponsor.require_auth();

        let mut bounty = read_bounty(&env, bounty_id);
        if bounty.sponsor != sponsor {
            panic_with_error!(&env, BountyError::NotSponsor);
        }
        if bounty.status != BountyStatus::Open {
            panic_with_error!(&env, BountyError::InvalidStatus);
        }

        bounty.status = BountyStatus::Refunded;
        env.storage()
            .persistent()
            .set(&DataKey::Bounty(bounty_id), &bounty);

        let token_client = token::Client::new(&env, &read_reward_token(&env));
        token_client.transfer(&env.current_contract_address(), &sponsor, &bounty.reward);
        env.events()
            .publish((symbol_short!("bounty"), symbol_short!("refund")), bounty);
    }

    pub fn reclaim_expired(env: Env, sponsor: Address, bounty_id: u32) {
        sponsor.require_auth();

        let mut bounty = read_bounty(&env, bounty_id);
        if bounty.sponsor != sponsor {
            panic_with_error!(&env, BountyError::NotSponsor);
        }
        if bounty.status != BountyStatus::Open {
            panic_with_error!(&env, BountyError::InvalidStatus);
        }
        if env.ledger().timestamp() <= bounty.deadline {
            panic_with_error!(&env, BountyError::InvalidDeadline);
        }

        bounty.status = BountyStatus::Expired;
        env.storage()
            .persistent()
            .set(&DataKey::Bounty(bounty_id), &bounty);

        let token_client = token::Client::new(&env, &read_reward_token(&env));
        token_client.transfer(&env.current_contract_address(), &sponsor, &bounty.reward);
        env.events()
            .publish((symbol_short!("bounty"), symbol_short!("expired")), bounty);
    }

    pub fn get_bounty(env: Env, bounty_id: u32) -> Bounty {
        read_bounty(&env, bounty_id)
    }

    pub fn get_submission(env: Env, bounty_id: u32) -> Submission {
        read_submission(&env, bounty_id)
    }

    pub fn count(env: Env) -> u32 {
        env.storage()
            .persistent()
            .get(&DataKey::Count)
            .unwrap_or(0_u32)
    }

    pub fn list_bounties(env: Env, start: u32, limit: u32) -> Vec<Bounty> {
        let mut output = Vec::new(&env);
        let mut current = start;
        let total = Self::count(env.clone());
        let max = if limit > 20 { 20 } else { limit };

        while current <= total && output.len() < max {
            if let Some(bounty) = env
                .storage()
                .persistent()
                .get::<DataKey, Bounty>(&DataKey::Bounty(current))
            {
                output.push_back(bounty);
            }
            current += 1;
        }

        output
    }

    pub fn reward_token(env: Env) -> Address {
        read_reward_token(&env)
    }

    pub fn reputation_token(env: Env) -> Address {
        read_reputation_token(&env)
    }
}

fn read_reward_token(env: &Env) -> Address {
    env.storage()
        .instance()
        .get(&DataKey::RewardToken)
        .unwrap_or_else(|| panic_with_error!(env, BountyError::NotInitialized))
}

fn read_reputation_token(env: &Env) -> Address {
    env.storage()
        .instance()
        .get(&DataKey::ReputationToken)
        .unwrap_or_else(|| panic_with_error!(env, BountyError::NotInitialized))
}

fn read_bounty(env: &Env, bounty_id: u32) -> Bounty {
    env.storage()
        .persistent()
        .get(&DataKey::Bounty(bounty_id))
        .unwrap_or_else(|| panic_with_error!(env, BountyError::BountyMissing))
}

fn read_submission(env: &Env, bounty_id: u32) -> Submission {
    env.storage()
        .persistent()
        .get(&DataKey::Submission(bounty_id))
        .unwrap_or_else(|| panic_with_error!(env, BountyError::SubmissionMissing))
}

fn award_reputation(env: &Env, sponsor: &Address, hunter: &Address, bounty_id: u32) {
    let args: Vec<Val> = vec![
        env,
        sponsor.clone().into_val(env),
        hunter.clone().into_val(env),
        100_i128.into_val(env),
        String::from_str(env, "bounty-approved").into_val(env)
    ];
    env.invoke_contract::<()>(
        &read_reputation_token(env),
        &symbol_short!("award"),
        args,
    );
    env.events().publish(
        (symbol_short!("flow"), symbol_short!("rep_award")),
        (bounty_id, hunter.clone(), 100_i128),
    );
}

mod test;
