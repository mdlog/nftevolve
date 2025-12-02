/**
 * StakingPool - Massa Smart Contract
 * Stake NFTs untuk mendapatkan rewards di Massa Network.
 */

import {
    Context,
    generateEvent,
    Storage,
    transferCoins,
    Address,
    balance,
    sendMessage,
} from '@massalabs/massa-as-sdk';

import {
    Args,
    stringToBytes,
    bytesToString,
    u64ToBytes,
    bytesToU64,
} from '@massalabs/as-types';

// ============ STORAGE KEYS ============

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

// Tier bonuses (percentage)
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
    return 0;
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
export function constructor(binaryArgs: StaticArray<u8>): void {
    assert(Context.isDeployingContract(), 'Already deployed');

    const args = new Args(binaryArgs);
    const nftContract = args.nextString().expect('Missing NFT contract');

    setString(NFT_CONTRACT_KEY, nftContract);
    setString(OWNER_KEY, Context.caller().toString());
    setU64(TOTAL_STAKED_KEY, 0);
    setU64(BASE_XP_PER_DAY_KEY, DEFAULT_BASE_XP);
    setU64(BASE_MAS_PER_DAY_KEY, DEFAULT_BASE_MAS);

    generateEvent('StakingPool deployed');
}

// ============ VIEW FUNCTIONS ============

export function totalStaked(_: StaticArray<u8>): StaticArray<u8> {
    return u64ToBytes(getU64(TOTAL_STAKED_KEY));
}

export function getStakeInfo(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');
    return stringToBytes(getString(stakeKey(tokenId)));
}

export function getUserStakes(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const address = args.nextString().expect('Missing address');
    return stringToBytes(getString(userStakesKey(address)));
}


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

export function getStakeTier(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');

    const stakeData = getString(stakeKey(tokenId));
    if (stakeData == '') return stringToBytes('None,0');

    const parts = stakeData.split(',');
    if (parts.length < 2) return stringToBytes('None,0');

    const stakedAt = U64.parseInt(parts[1]);
    const currentTime = Context.timestamp() / 1000;
    const daysStaked = (currentTime - stakedAt) / 86400;

    return stringToBytes(getTierName(daysStaked) + ',' + getTierBonus(daysStaked).toString());
}

// ============ WRITE FUNCTIONS ============

export function stake(binaryArgs: StaticArray<u8>): void {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');

    const caller = Context.caller().toString();
    const currentTime = Context.timestamp() / 1000;

    assert(getString(stakeKey(tokenId)) == '', 'Already staked');

    // Store: "owner,stakedAt,lastClaimAt"
    setString(stakeKey(tokenId), caller + ',' + currentTime.toString() + ',' + currentTime.toString());

    // Add to user's stakes
    let userStakes = getString(userStakesKey(caller));
    userStakes = userStakes == '' ? tokenId.toString() : userStakes + ',' + tokenId.toString();
    setString(userStakesKey(caller), userStakes);

    setU64(TOTAL_STAKED_KEY, getU64(TOTAL_STAKED_KEY) + 1);
    generateEvent('Staked: ' + tokenId.toString() + ' by ' + caller);
}


export function unstake(binaryArgs: StaticArray<u8>): void {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');

    const caller = Context.caller().toString();
    const stakeData = getString(stakeKey(tokenId));
    assert(stakeData != '', 'Not staked');

    const parts = stakeData.split(',');
    assert(parts[0] == caller, 'Not stake owner');

    claimRewardsInternal(tokenId);

    Storage.del(stakeKey(tokenId));

    // Remove from user's stakes
    let userStakes = getString(userStakesKey(caller));
    const stakeList = userStakes.split(',');
    let newStakes = '';
    for (let i = 0; i < stakeList.length; i++) {
        if (stakeList[i] != tokenId.toString()) {
            newStakes = newStakes == '' ? stakeList[i] : newStakes + ',' + stakeList[i];
        }
    }
    setString(userStakesKey(caller), newStakes);

    const total = getU64(TOTAL_STAKED_KEY);
    if (total > 0) setU64(TOTAL_STAKED_KEY, total - 1);

    generateEvent('Unstaked: ' + tokenId.toString() + ' by ' + caller);
}

export function claimRewards(binaryArgs: StaticArray<u8>): void {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');

    const caller = Context.caller().toString();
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

    const daysStaked = (currentTime - lastClaimAt) / 86400;
    if (daysStaked == 0) return;

    const baseXp = getU64(BASE_XP_PER_DAY_KEY, DEFAULT_BASE_XP);
    const baseMas = getU64(BASE_MAS_PER_DAY_KEY, DEFAULT_BASE_MAS);
    const totalDaysStaked = (currentTime - stakedAt) / 86400;
    const bonus = getTierBonus(totalDaysStaked);

    const xpReward = (baseXp * daysStaked) + ((baseXp * daysStaked * bonus) / 100);
    const masReward = (baseMas * daysStaked) + ((baseMas * daysStaked * bonus) / 100);

    setString(stakeKey(tokenId), owner + ',' + stakedAt.toString() + ',' + currentTime.toString());

    const contractBalance = balance();
    if (masReward > 0 && contractBalance >= masReward) {
        transferCoins(new Address(owner), masReward);
    }

    generateEvent('RewardsClaimed: ' + tokenId.toString() + ' XP:' + xpReward.toString() + ' MAS:' + masReward.toString());
}

// ============ ADMIN FUNCTIONS ============

export function fundRewards(_: StaticArray<u8>): void {
    generateEvent('RewardsFunded: ' + Context.transferredCoins().toString());
}

export function withdrawExcess(binaryArgs: StaticArray<u8>): void {
    const owner = getString(OWNER_KEY);
    assert(Context.caller().toString() == owner, 'Not owner');

    const args = new Args(binaryArgs);
    const amount = args.nextU64().expect('Missing amount');

    assert(balance() >= amount, 'Insufficient balance');
    transferCoins(new Address(owner), amount);
    generateEvent('ExcessWithdrawn: ' + amount.toString());
}

// ============ AUTONOMOUS SMART CONTRACT (ASC) FUNCTIONS ============

const ASC_ENABLED_KEY = stringToBytes('ASC_ENABLED');
const ASC_INTERVAL_KEY = stringToBytes('ASC_INTERVAL'); // in milliseconds
const LAST_AUTO_RUN_KEY = stringToBytes('LAST_AUTO_RUN');

const DEFAULT_ASC_INTERVAL: u64 = 86400000; // 24 hours in ms

/**
 * Enable Autonomous Smart Contract for auto rewards distribution
 * @param binaryArgs - interval: u64 (in milliseconds, default 24h)
 */
export function enableASC(binaryArgs: StaticArray<u8>): void {
    const owner = getString(OWNER_KEY);
    assert(Context.caller().toString() == owner, 'Not owner');

    const args = new Args(binaryArgs);
    const interval = args.nextU64().unwrapOrDefault();
    const actualInterval = interval > 0 ? interval : DEFAULT_ASC_INTERVAL;

    setU64(ASC_ENABLED_KEY, 1);
    setU64(ASC_INTERVAL_KEY, actualInterval);
    setU64(LAST_AUTO_RUN_KEY, Context.timestamp());

    // Schedule first autonomous execution
    scheduleNextRun(actualInterval);

    generateEvent('ASC Enabled: interval=' + actualInterval.toString() + 'ms');
}

/**
 * Disable Autonomous Smart Contract
 */
export function disableASC(_: StaticArray<u8>): void {
    const owner = getString(OWNER_KEY);
    assert(Context.caller().toString() == owner, 'Not owner');

    setU64(ASC_ENABLED_KEY, 0);
    generateEvent('ASC Disabled');
}

/**
 * Check if ASC is enabled
 */
export function isASCEnabled(_: StaticArray<u8>): StaticArray<u8> {
    return u64ToBytes(getU64(ASC_ENABLED_KEY, 0));
}

/**
 * Autonomous execution function - called by Massa network
 * This function auto-processes rewards for all stakers
 */
export function autoProcessRewards(_: StaticArray<u8>): void {
    // Only run if ASC is enabled
    if (getU64(ASC_ENABLED_KEY, 0) == 0) return;

    const currentTime = Context.timestamp();
    const lastRun = getU64(LAST_AUTO_RUN_KEY, 0);
    const interval = getU64(ASC_INTERVAL_KEY, DEFAULT_ASC_INTERVAL);

    // Check if enough time has passed
    if (currentTime < lastRun + interval) return;

    // Update last run time
    setU64(LAST_AUTO_RUN_KEY, currentTime);

    // Process rewards notification (actual claim still requires user action for security)
    const totalStaked = getU64(TOTAL_STAKED_KEY, 0);

    generateEvent('AutoProcess: ' + totalStaked.toString() + ' NFTs staked, rewards accumulating');

    // Schedule next autonomous run
    scheduleNextRun(interval);
}

/**
 * Schedule next autonomous execution using Massa ASC
 * sendMessage signature:
 * sendMessage(at, functionName, validityStartPeriod, validityStartThread, 
 *             validityEndPeriod, validityEndThread, maxGas, rawFee, coins, functionParams)
 */
function scheduleNextRun(interval: u64): void {
    // Calculate periods (1 period = ~16 seconds on Massa)
    const MS_PER_PERIOD: u64 = 16000;
    const periodsToWait = interval / MS_PER_PERIOD;

    // Get current period (approximate)
    const currentPeriod = Context.timestamp() / MS_PER_PERIOD;
    const startPeriod = currentPeriod + periodsToWait;
    const endPeriod = startPeriod + 225; // ~1 hour window (225 periods)

    // Use sendMessage to schedule autonomous execution
    sendMessage(
        Context.callee(),           // at: target contract (this)
        'autoProcessRewards',       // functionName
        startPeriod,                // validityStartPeriod
        0,                          // validityStartThread
        endPeriod,                  // validityEndPeriod
        31,                         // validityEndThread (max thread)
        10_000_000,                 // maxGas
        0,                          // rawFee
        0,                          // coins
        new StaticArray<u8>(0)      // functionParams (empty)
    );
}

/**
 * Get ASC status
 */
export function getASCStatus(_: StaticArray<u8>): StaticArray<u8> {
    const enabled = getU64(ASC_ENABLED_KEY, 0);
    const interval = getU64(ASC_INTERVAL_KEY, DEFAULT_ASC_INTERVAL);
    const lastRun = getU64(LAST_AUTO_RUN_KEY, 0);
    const nextRun = lastRun + interval;

    // Return as string: "enabled,interval,lastRun,nextRun"
    return stringToBytes(
        enabled.toString() + ',' +
        interval.toString() + ',' +
        lastRun.toString() + ',' +
        nextRun.toString()
    );
}
