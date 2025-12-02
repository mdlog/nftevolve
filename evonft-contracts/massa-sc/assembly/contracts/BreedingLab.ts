/**
 * BreedingLab - Massa Smart Contract
 * Breed NFTs to create new offspring on Massa Network.
 * Features Autonomous Smart Contract (ASC) for auto-hatching eggs.
 */

import {
    Context,
    generateEvent,
    Storage,
    transferCoins,
    Address,
    balance,
    sendMessage,
    call,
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
const BREEDING_FEE_KEY = stringToBytes('BREEDING_FEE');
const BREEDING_COOLDOWN_KEY = stringToBytes('BREEDING_COOLDOWN');
const TOTAL_BREEDINGS_KEY = stringToBytes('TOTAL_BREEDINGS');
const PENDING_EGGS_KEY = stringToBytes('PENDING_EGGS');

// ASC Keys
const ASC_ENABLED_KEY = stringToBytes('ASC_ENABLED');
const ASC_INTERVAL_KEY = stringToBytes('ASC_INTERVAL');
const LAST_AUTO_RUN_KEY = stringToBytes('LAST_AUTO_RUN');

// Default values
const DEFAULT_BREEDING_FEE: u64 = 500_000_000; // 0.5 MAS
const DEFAULT_COOLDOWN: u64 = 86400; // 24 hours in seconds
const DEFAULT_ASC_INTERVAL: u64 = 3600000; // 1 hour in ms (check for ready eggs)

// ============ HELPER FUNCTIONS ============

function breedingKey(breedingId: u64): StaticArray<u8> {
    return stringToBytes('BREEDING_' + breedingId.toString());
}

function parentCooldownKey(tokenId: u64): StaticArray<u8> {
    return stringToBytes('PARENT_CD_' + tokenId.toString());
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

// ============ CONSTRUCTOR ============

export function constructor(binaryArgs: StaticArray<u8>): void {
    assert(Context.isDeployingContract(), 'Already deployed');

    const args = new Args(binaryArgs);
    const nftContract = args.nextString().expect('Missing NFT contract');

    setString(NFT_CONTRACT_KEY, nftContract);
    setString(OWNER_KEY, Context.caller().toString());
    setU64(BREEDING_FEE_KEY, DEFAULT_BREEDING_FEE);
    setU64(BREEDING_COOLDOWN_KEY, DEFAULT_COOLDOWN);
    setU64(TOTAL_BREEDINGS_KEY, 0);
    setU64(PENDING_EGGS_KEY, 0);

    generateEvent('BreedingLab deployed');
}

// ============ VIEW FUNCTIONS ============

export function breedingFee(_: StaticArray<u8>): StaticArray<u8> {
    return u64ToBytes(getU64(BREEDING_FEE_KEY, DEFAULT_BREEDING_FEE));
}

export function breedingCooldown(_: StaticArray<u8>): StaticArray<u8> {
    return u64ToBytes(getU64(BREEDING_COOLDOWN_KEY, DEFAULT_COOLDOWN));
}

export function totalBreedings(_: StaticArray<u8>): StaticArray<u8> {
    return u64ToBytes(getU64(TOTAL_BREEDINGS_KEY));
}

export function pendingEggs(_: StaticArray<u8>): StaticArray<u8> {
    return u64ToBytes(getU64(PENDING_EGGS_KEY));
}

export function getBreeding(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const breedingId = args.nextU64().expect('Missing breedingId');
    return stringToBytes(getString(breedingKey(breedingId)));
}

export function canBreed(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');

    const cooldownEnd = getU64(parentCooldownKey(tokenId), 0);
    const currentTime = Context.timestamp() / 1000;

    const result = new StaticArray<u8>(1);
    result[0] = currentTime >= cooldownEnd ? 1 : 0;
    return result;
}

export function getParentCooldown(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');
    return u64ToBytes(getU64(parentCooldownKey(tokenId), 0));
}

// ============ WRITE FUNCTIONS ============

/**
 * Start breeding between two NFTs
 * @param binaryArgs - parent1Id: u64, parent2Id: u64
 */
export function breed(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const parent1Id = args.nextU64().expect('Missing parent1Id');
    const parent2Id = args.nextU64().expect('Missing parent2Id');

    const caller = Context.caller().toString();
    const currentTime = Context.timestamp() / 1000;
    const fee = getU64(BREEDING_FEE_KEY, DEFAULT_BREEDING_FEE);
    const cooldown = getU64(BREEDING_COOLDOWN_KEY, DEFAULT_COOLDOWN);

    // Check payment
    assert(Context.transferredCoins() >= fee, 'Insufficient breeding fee');

    // Check parents are different
    assert(parent1Id != parent2Id, 'Cannot breed same NFT');

    // Check cooldowns
    const cd1 = getU64(parentCooldownKey(parent1Id), 0);
    const cd2 = getU64(parentCooldownKey(parent2Id), 0);
    assert(currentTime >= cd1, 'Parent 1 on cooldown');
    assert(currentTime >= cd2, 'Parent 2 on cooldown');

    // Create breeding record
    const breedingId = getU64(TOTAL_BREEDINGS_KEY);
    const hatchTime = currentTime + cooldown;

    // Format: "owner,parent1,parent2,startTime,hatchTime,status"
    // status: 0=pending, 1=hatched, 2=cancelled
    const breedingData = caller + ',' +
        parent1Id.toString() + ',' +
        parent2Id.toString() + ',' +
        currentTime.toString() + ',' +
        hatchTime.toString() + ',0';

    setString(breedingKey(breedingId), breedingData);

    // Set parent cooldowns
    setU64(parentCooldownKey(parent1Id), currentTime + cooldown);
    setU64(parentCooldownKey(parent2Id), currentTime + cooldown);

    // Update counters
    setU64(TOTAL_BREEDINGS_KEY, breedingId + 1);
    setU64(PENDING_EGGS_KEY, getU64(PENDING_EGGS_KEY) + 1);

    generateEvent('BreedingStarted: #' + breedingId.toString() +
        ' parents=' + parent1Id.toString() + ',' + parent2Id.toString() +
        ' hatchAt=' + hatchTime.toString());

    return u64ToBytes(breedingId);
}

/**
 * Hatch an egg (claim offspring NFT)
 * @param binaryArgs - breedingId: u64, newUri: string
 */
export function hatch(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const breedingId = args.nextU64().expect('Missing breedingId');
    const newUri = args.nextString().expect('Missing newUri');

    const caller = Context.caller().toString();
    const currentTime = Context.timestamp() / 1000;

    const breedingData = getString(breedingKey(breedingId));
    assert(breedingData != '', 'Breeding not found');

    const parts = breedingData.split(',');
    assert(parts.length >= 6, 'Invalid breeding data');

    const owner = parts[0];
    const hatchTime = U64.parseInt(parts[4]);
    const status = U64.parseInt(parts[5]);

    assert(owner == caller, 'Not breeding owner');
    assert(status == 0, 'Already hatched or cancelled');
    assert(currentTime >= hatchTime, 'Not ready to hatch');

    // Update breeding status to hatched
    setString(breedingKey(breedingId),
        parts[0] + ',' + parts[1] + ',' + parts[2] + ',' +
        parts[3] + ',' + parts[4] + ',1');

    // Decrease pending eggs
    const pending = getU64(PENDING_EGGS_KEY);
    if (pending > 0) setU64(PENDING_EGGS_KEY, pending - 1);

    // Call NFT contract to mint new offspring
    const nftContract = getString(NFT_CONTRACT_KEY);
    const mintArgs = new Args();
    mintArgs.add(caller);
    mintArgs.add(newUri);

    const result = call(
        new Address(nftContract),
        'mint',
        mintArgs,
        100_000_000 // 0.1 MAS for mint
    );

    generateEvent('Hatched: breeding #' + breedingId.toString() + ' by ' + caller);

    return result;
}

/**
 * Cancel a pending breeding (before hatch time)
 * @param binaryArgs - breedingId: u64
 */
export function cancelBreeding(binaryArgs: StaticArray<u8>): void {
    const args = new Args(binaryArgs);
    const breedingId = args.nextU64().expect('Missing breedingId');

    const caller = Context.caller().toString();

    const breedingData = getString(breedingKey(breedingId));
    assert(breedingData != '', 'Breeding not found');

    const parts = breedingData.split(',');
    const owner = parts[0];
    const status = U64.parseInt(parts[5]);

    assert(owner == caller, 'Not breeding owner');
    assert(status == 0, 'Cannot cancel');

    // Update status to cancelled
    setString(breedingKey(breedingId),
        parts[0] + ',' + parts[1] + ',' + parts[2] + ',' +
        parts[3] + ',' + parts[4] + ',2');

    // Decrease pending eggs
    const pending = getU64(PENDING_EGGS_KEY);
    if (pending > 0) setU64(PENDING_EGGS_KEY, pending - 1);

    // Refund 50% of fee
    const fee = getU64(BREEDING_FEE_KEY, DEFAULT_BREEDING_FEE);
    const refund = fee / 2;
    if (refund > 0 && balance() >= refund) {
        transferCoins(new Address(caller), refund);
    }

    generateEvent('BreedingCancelled: #' + breedingId.toString());
}

// ============ ADMIN FUNCTIONS ============

export function setBreedingFee(binaryArgs: StaticArray<u8>): void {
    const owner = getString(OWNER_KEY);
    assert(Context.caller().toString() == owner, 'Not owner');

    const args = new Args(binaryArgs);
    const newFee = args.nextU64().expect('Missing fee');

    setU64(BREEDING_FEE_KEY, newFee);
    generateEvent('BreedingFeeUpdated: ' + newFee.toString());
}

export function setBreedingCooldown(binaryArgs: StaticArray<u8>): void {
    const owner = getString(OWNER_KEY);
    assert(Context.caller().toString() == owner, 'Not owner');

    const args = new Args(binaryArgs);
    const newCooldown = args.nextU64().expect('Missing cooldown');

    setU64(BREEDING_COOLDOWN_KEY, newCooldown);
    generateEvent('BreedingCooldownUpdated: ' + newCooldown.toString());
}

export function withdrawFees(_: StaticArray<u8>): void {
    const owner = getString(OWNER_KEY);
    assert(Context.caller().toString() == owner, 'Not owner');

    const contractBalance = balance();
    if (contractBalance > 0) {
        transferCoins(new Address(owner), contractBalance);
        generateEvent('FeesWithdrawn: ' + contractBalance.toString());
    }
}

// ============ AUTONOMOUS SMART CONTRACT (ASC) ============

/**
 * Enable ASC for auto-notification of ready eggs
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

    scheduleNextRun(actualInterval);

    generateEvent('ASC Enabled: interval=' + actualInterval.toString() + 'ms');
}

export function disableASC(_: StaticArray<u8>): void {
    const owner = getString(OWNER_KEY);
    assert(Context.caller().toString() == owner, 'Not owner');

    setU64(ASC_ENABLED_KEY, 0);
    generateEvent('ASC Disabled');
}

export function isASCEnabled(_: StaticArray<u8>): StaticArray<u8> {
    return u64ToBytes(getU64(ASC_ENABLED_KEY, 0));
}

/**
 * Auto-check for ready eggs (called by Massa network)
 */
export function autoCheckEggs(_: StaticArray<u8>): void {
    if (getU64(ASC_ENABLED_KEY, 0) == 0) return;

    const currentTime = Context.timestamp();
    const lastRun = getU64(LAST_AUTO_RUN_KEY, 0);
    const interval = getU64(ASC_INTERVAL_KEY, DEFAULT_ASC_INTERVAL);

    if (currentTime < lastRun + interval) return;

    setU64(LAST_AUTO_RUN_KEY, currentTime);

    // Count ready eggs
    const totalBreedings = getU64(TOTAL_BREEDINGS_KEY);
    const currentTimeSec = currentTime / 1000;
    let readyCount: u64 = 0;

    for (let i: u64 = 0; i < totalBreedings; i++) {
        const data = getString(breedingKey(i));
        if (data != '') {
            const parts = data.split(',');
            if (parts.length >= 6) {
                const hatchTime = U64.parseInt(parts[4]);
                const status = U64.parseInt(parts[5]);
                if (status == 0 && currentTimeSec >= hatchTime) {
                    readyCount++;
                }
            }
        }
    }

    if (readyCount > 0) {
        generateEvent('EggsReady: ' + readyCount.toString() + ' eggs ready to hatch!');
    }

    scheduleNextRun(interval);
}

function scheduleNextRun(interval: u64): void {
    const MS_PER_PERIOD: u64 = 16000;
    const periodsToWait = interval / MS_PER_PERIOD;

    const currentPeriod = Context.timestamp() / MS_PER_PERIOD;
    const startPeriod = currentPeriod + periodsToWait;
    const endPeriod = startPeriod + 225;

    sendMessage(
        Context.callee(),
        'autoCheckEggs',
        startPeriod,
        0,
        endPeriod,
        31,
        10_000_000,
        0,
        0,
        new StaticArray<u8>(0)
    );
}

export function getASCStatus(_: StaticArray<u8>): StaticArray<u8> {
    const enabled = getU64(ASC_ENABLED_KEY, 0);
    const interval = getU64(ASC_INTERVAL_KEY, DEFAULT_ASC_INTERVAL);
    const lastRun = getU64(LAST_AUTO_RUN_KEY, 0);
    const nextRun = lastRun + interval;

    return stringToBytes(
        enabled.toString() + ',' +
        interval.toString() + ',' +
        lastRun.toString() + ',' +
        nextRun.toString()
    );
}
