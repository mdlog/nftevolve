/**
 * StakingPool - Massa Smart Contract
 * 
 * Stake NFTs untuk mendapatkan rewards di Massa Network.
 * 
 * Storage Keys:
 * - "NFT_CONTRACT" : string - NFT contract address
 * - "OWNER" : string - Contract owner
 * - "TOTAL_STAKED" : u64 - Total NFTs staked
 * - "BASE_XP_PER_DAY" : u64 - Base XP reward per day
 * - "BASE_MAS_PER_DAY" : u64 - Base MAS reward per day (nanoMAS)
 * - "STAKE_{tokenId}" : string - Stake info JSON
 * - "USER_STAKES_{address}" : string - User's staked token IDs (comma separated)
 */

import {
    Storage,
    Context,
    generateEvent,
    Address,
    transferCoins,
    balance
} from '@massalabs/massa-as-sdk/assembly/std';

import {
    Args,
    stringToBytes,
    bytesToString,
    u64ToBytes,
    bytesToU64
} from '@massalabs/as-types/assembly';

// ============ CONSTANTS ============

const NFT_CONTRACT_KEY = stringToBytes('NFT_CONTRACT');
const OWNER_KEY = stringToBytes('OWNER');
const TOTAL_STAKED_KEY = stringToBytes('TOTAL_STAKED');
const BASE_XP_PER_DAY_KEY = stringToBytes('BASE_XP_PER_DAY');
const BASE_MAS_PER_DAY_KEY = stringToBytes('BASE_MAS_PER_DAY');

// Default values
const DEFAULT_BASE_XP: u64 = 50;
const DEFAULT_BASE_MAS: u64 = 10_000_000; // 0.01 MAS per day

// Tier thresholds (in days)
const SILVER_DAYS: u64 = 8;
const GOLD_DAYS: u64 = 31;
const DIAMOND_DAYS: u64 = 90;

// Tier bonuses (percentage * 100)
const BRONZE_BONUS: u64 = 0;
const SILVER_BONUS: u64 = 20;
const GOLD_BONUS: u64 = 50;
const DIAMOND_BONUS: u64 = 100;

// ============ HELPER FUNCTIONS ============

function stakeKey(tokenId: u64): StaticArray<u8> {
    return stringToBytes('STAKE_' + tokenId.toString());
}

function userStakesKey(address: string): StaticArray<u8> {
    return stringToBytes('USER_STAKES_' + address);
}

function getU64(key: StaticArray<u8>, defaultValue: u64 = 0): u64 {
    if (Storage.has(key)) {
        return bytesToU64(Storage.get(key));
    }
    return defaultValue;
}

function setU64(key: StaticArray<u8>, value: u64): void {
    Storage.set(key, u64ToBytes(value));
}

function getString(key: StaticArray<u8>, defaultValue: string = ''): string {
    if (Storage.has(key)) {
        return bytesToString(Storage.get(key));
    }
    return defaultValue;
}

function setString(key: StaticArray<u8>, value: string): void {
    Storage.set(key, stringToBytes(value));
}

function getTierBonus(daysStaked: u64): u64 {
    if (daysStaked >= DIAMOND_DAYS) return DIAMOND_BONUS;
    if (daysStaked >= GOLD_DAYS) return GOLD_BONUS;
    if (daysStaked >= SILVER_DAYS) return SILVER_BONUS;
    return BRONZE_BONUS;
}

function getTierName(daysStaked: u64): string {
    if (daysStaked >= DIAMOND_DAYS) return 'Diamond';
    if (daysStaked >= GOLD_DAYS) return 'Gold';
    if (daysStaked >= SILVER_DAYS) return 'Silver';
    return 'Bronze';
}

// ============ CONSTRUCTOR ============

/**
 * Initialize staking contract
 * @param binaryArgs - nftContract: string
 */
export function constructorStaking(binaryArgs: StaticArray<u8>): void {
    const args = new Args(binaryArgs);
    const nftContract = args.nextString().expect('Missing NFT contract');

    setString(NFT_CONTRACT_KEY, nftContract);
    setString(OWNER_KEY, Context.caller().toString());
    setU64(TOTAL_STAKED_KEY, 0);
    setU64(BASE_XP_PER_DAY_KEY, DEFAULT_BASE_XP);
    setU64(BASE_MAS_PER_DAY_KEY, DEFAULT_BASE_MAS);

    generateEvent('StakingPoolDeployed');
}

// ============ VIEW FUNCTIONS ============

/**
 * Get total staked
 */
export function totalStaked(_: StaticArray<u8>): StaticArray<u8> {
    return u64ToBytes(getU64(TOTAL_STAKED_KEY));
}

/**
 * Get stake info
 * @param binaryArgs - tokenId: u64
 */
export function getStakeInfo(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');

    const stakeData = getString(stakeKey(tokenId));
    return stringToBytes(stakeData);
}

/**
 * Get user's staked tokens
 * @param binaryArgs - address: string
 */
export function getUserStakes(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const address = args.nextString().expect('Missing address');

    const stakes = getString(userStakesKey(address));
    return stringToBytes(stakes);
}

/**
 * Get pending rewards
 * @param binaryArgs - tokenId: u64
 * @returns xpReward: u64, masReward: u64
 */
export function getPendingRewards(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');

    const stakeData = getString(stakeKey(tokenId));
    if (stakeData == '') {
        const result = new Args();
        result.add<u64>(0);
        result.add<u64>(0);
        return result.serialize();
    }

    // Parse stake data (simple format: "owner,stakedAt,lastClaimAt")
    const parts = stakeData.split(',');
    if (parts.length < 3) {
        const result = new Args();
        result.add<u64>(0);
        result.add<u64>(0);
        return result.serialize();
    }

    const stakedAt = U64.parseInt(parts[1]);
    const lastClaimAt = U64.parseInt(parts[2]);
    const currentTime = Context.timestamp() / 1000;

    const timeStaked = currentTime - lastClaimAt;
    const daysStaked = timeStaked / 86400;

    if (daysStaked == 0) {
        const result = new Args();
        result.add<u64>(0);
        result.add<u64>(0);
        return result.serialize();
    }

    const baseXp = getU64(BASE_XP_PER_DAY_KEY, DEFAULT_BASE_XP);
    const baseMas = getU64(BASE_MAS_PER_DAY_KEY, DEFAULT_BASE_MAS);

    const totalDaysStaked = (currentTime - stakedAt) / 86400;
    const bonus = getTierBonus(totalDaysStaked);

    const xpReward = (baseXp * daysStaked) + ((baseXp * daysStaked * bonus) / 100);
    const masReward = (baseMas * daysStaked) + ((baseMas * daysStaked * bonus) / 100);

    const result = new Args();
    result.add(xpReward);
    result.add(masReward);
    return result.serialize();
}

/**
 * Get stake tier
 * @param binaryArgs - tokenId: u64
 */
export function getStakeTier(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');

    const stakeData = getString(stakeKey(tokenId));
    if (stakeData == '') {
        return stringToBytes('None,0');
    }

    const parts = stakeData.split(',');
    if (parts.length < 2) {
        return stringToBytes('None,0');
    }

    const stakedAt = U64.parseInt(parts[1]);
    const currentTime = Context.timestamp() / 1000;
    const daysStaked = (currentTime - stakedAt) / 86400;

    const tierName = getTierName(daysStaked);
    const bonus = getTierBonus(daysStaked);

    return stringToBytes(tierName + ',' + bonus.toString());
}

// ============ WRITE FUNCTIONS ============

/**
 * Stake NFT
 * @param binaryArgs - tokenId: u64
 */
export function stake(binaryArgs: StaticArray<u8>): void {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');

    const caller = Context.caller().toString();
    const currentTime = Context.timestamp() / 1000;

    // Check not already staked
    const existingStake = getString(stakeKey(tokenId));
    assert(existingStake == '', 'Already staked');

    // Store stake info: "owner,stakedAt,lastClaimAt"
    const stakeInfo = caller + ',' + currentTime.toString() + ',' + currentTime.toString();
    setString(stakeKey(tokenId), stakeInfo);

    // Add to user's stakes
    let userStakes = getString(userStakesKey(caller));
    if (userStakes == '') {
        userStakes = tokenId.toString();
    } else {
        userStakes = userStakes + ',' + tokenId.toString();
    }
    setString(userStakesKey(caller), userStakes);

    // Update total
    const total = getU64(TOTAL_STAKED_KEY);
    setU64(TOTAL_STAKED_KEY, total + 1);

    generateEvent('Staked: ' + tokenId.toString() + ' by ' + caller);
}

/**
 * Unstake NFT
 * @param binaryArgs - tokenId: u64
 */
export function unstake(binaryArgs: StaticArray<u8>): void {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');

    const caller = Context.caller().toString();

    // Check stake exists and owned by caller
    const stakeData = getString(stakeKey(tokenId));
    assert(stakeData != '', 'Not staked');

    const parts = stakeData.split(',');
    assert(parts[0] == caller, 'Not stake owner');

    // Claim rewards first
    claimRewardsInternal(tokenId);

    // Remove stake
    Storage.del(stakeKey(tokenId));

    // Remove from user's stakes
    let userStakes = getString(userStakesKey(caller));
    const stakeList = userStakes.split(',');
    let newStakes = '';
    for (let i = 0; i < stakeList.length; i++) {
        if (stakeList[i] != tokenId.toString()) {
            if (newStakes == '') {
                newStakes = stakeList[i];
            } else {
                newStakes = newStakes + ',' + stakeList[i];
            }
        }
    }
    setString(userStakesKey(caller), newStakes);

    // Update total
    const total = getU64(TOTAL_STAKED_KEY);
    if (total > 0) {
        setU64(TOTAL_STAKED_KEY, total - 1);
    }

    generateEvent('Unstaked: ' + tokenId.toString() + ' by ' + caller);
}

/**
 * Claim rewards
 * @param binaryArgs - tokenId: u64
 */
export function claimRewards(binaryArgs: StaticArray<u8>): void {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');

    const caller = Context.caller().toString();

    // Check stake exists and owned by caller
    const stakeData = getString(stakeKey(tokenId));
    assert(stakeData != '', 'Not staked');

    const parts = stakeData.split(',');
    assert(parts[0] == caller, 'Not stake owner');

    claimRewardsInternal(tokenId);
}

function claimRewardsInternal(tokenId: u64): void {
    const stakeData = getString(stakeKey(tokenId));
    if (stakeData == '') return;

    const parts = stakeData.split(',');
    if (parts.length < 3) return;

    const owner = parts[0];
    const stakedAt = U64.parseInt(parts[1]);
    const lastClaimAt = U64.parseInt(parts[2]);
    const currentTime = Context.timestamp() / 1000;

    const timeStaked = currentTime - lastClaimAt;
    const daysStaked = timeStaked / 86400;

    if (daysStaked == 0) return;

    const baseXp = getU64(BASE_XP_PER_DAY_KEY, DEFAULT_BASE_XP);
    const baseMas = getU64(BASE_MAS_PER_DAY_KEY, DEFAULT_BASE_MAS);

    const totalDaysStaked = (currentTime - stakedAt) / 86400;
    const bonus = getTierBonus(totalDaysStaked);

    const xpReward = (baseXp * daysStaked) + ((baseXp * daysStaked * bonus) / 100);
    const masReward = (baseMas * daysStaked) + ((baseMas * daysStaked * bonus) / 100);

    // Update last claim time
    const newStakeInfo = owner + ',' + stakedAt.toString() + ',' + currentTime.toString();
    setString(stakeKey(tokenId), newStakeInfo);

    // Transfer MAS rewards if contract has balance
    const contractBalance = balance();
    if (masReward > 0 && contractBalance >= masReward) {
        transferCoins(new Address(owner), masReward);
    }

    generateEvent('RewardsClaimed: ' + tokenId.toString() + ' XP:' + xpReward.toString() + ' MAS:' + masReward.toString());
}

// ============ ADMIN FUNCTIONS ============

/**
 * Fund rewards pool
 */
export function fundRewards(_: StaticArray<u8>): void {
    const amount = Context.transferredCoins();
    generateEvent('RewardsFunded: ' + amount.toString());
}

/**
 * Withdraw excess funds (owner only)
 * @param binaryArgs - amount: u64
 */
export function withdrawExcess(binaryArgs: StaticArray<u8>): void {
    const owner = getString(OWNER_KEY);
    assert(Context.caller().toString() == owner, 'Not owner');

    const args = new Args(binaryArgs);
    const amount = args.nextU64().expect('Missing amount');

    const contractBalance = balance();
    assert(contractBalance >= amount, 'Insufficient balance');

    transferCoins(new Address(owner), amount);
    generateEvent('ExcessWithdrawn: ' + amount.toString());
}
