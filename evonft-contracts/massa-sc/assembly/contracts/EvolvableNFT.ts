/**
 * EvolvableNFT - Massa Smart Contract
 * 
 * NFT yang dapat berevolusi di Massa Network.
 * Menggunakan AssemblyScript dengan @massalabs/massa-as-sdk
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
    boolToByte,
} from '@massalabs/as-types';

// ============ STORAGE KEYS ============

const NAME_KEY = stringToBytes('NAME');
const SYMBOL_KEY = stringToBytes('SYMBOL');
const TOTAL_MINTED_KEY = stringToBytes('TOTAL_MINTED');
const MAX_SUPPLY_KEY = stringToBytes('MAX_SUPPLY');
const MINT_PRICE_KEY = stringToBytes('MINT_PRICE');
const OWNER_KEY = stringToBytes('OWNER');
const AI_SIGNER_KEY = stringToBytes('AI_SIGNER');
const COOLDOWN_KEY = stringToBytes('COOLDOWN');

// Default values
const DEFAULT_MAX_SUPPLY: u64 = 10000;
const DEFAULT_MINT_PRICE: u64 = 100_000_000; // 0.1 MAS in nanoMAS
const DEFAULT_COOLDOWN: u64 = 86400; // 24 hours

// ============ HELPER FUNCTIONS ============

function tokenKey(tokenId: u64, suffix: string): StaticArray<u8> {
    return stringToBytes('TOKEN_' + tokenId.toString() + '_' + suffix);
}

function balanceKey(address: string): StaticArray<u8> {
    return stringToBytes('BALANCE_' + address);
}

function getU64OrDefault(key: StaticArray<u8>, defaultValue: u64): u64 {
    if (Storage.has(key)) {
        return bytesToU64(Storage.get(key));
    }
    return defaultValue;
}

function getStringOrDefault(key: StaticArray<u8>, defaultValue: string): string {
    if (Storage.has(key)) {
        return bytesToString(Storage.get(key));
    }
    return defaultValue;
}

// ============ CONSTRUCTOR ============

/**
 * Initialize the NFT contract
 * @param binaryArgs - name: string, symbol: string, aiSigner: string
 */
export function constructor(binaryArgs: StaticArray<u8>): void {
    assert(Context.isDeployingContract(), 'Already deployed');

    const args = new Args(binaryArgs);
    const name = args.nextString().expect('Name is required');
    const symbol = args.nextString().expect('Symbol is required');
    const aiSigner = args.nextString().unwrapOrDefault();

    // Set contract metadata
    Storage.set(NAME_KEY, stringToBytes(name));
    Storage.set(SYMBOL_KEY, stringToBytes(symbol));
    Storage.set(OWNER_KEY, stringToBytes(Context.caller().toString()));
    Storage.set(AI_SIGNER_KEY, stringToBytes(aiSigner));

    // Set defaults
    Storage.set(TOTAL_MINTED_KEY, u64ToBytes(0));
    Storage.set(MAX_SUPPLY_KEY, u64ToBytes(DEFAULT_MAX_SUPPLY));
    Storage.set(MINT_PRICE_KEY, u64ToBytes(DEFAULT_MINT_PRICE));
    Storage.set(COOLDOWN_KEY, u64ToBytes(DEFAULT_COOLDOWN));

    generateEvent(`EvoNFT deployed: ${name} (${symbol})`);
}

// ============ VIEW FUNCTIONS ============

/**
 * Get contract name
 */
export function name(_: StaticArray<u8>): StaticArray<u8> {
    return Storage.get(NAME_KEY);
}

/**
 * Get contract symbol
 */
export function symbol(_: StaticArray<u8>): StaticArray<u8> {
    return Storage.get(SYMBOL_KEY);
}

/**
 * Get total minted
 */
export function totalMinted(_: StaticArray<u8>): StaticArray<u8> {
    return Storage.get(TOTAL_MINTED_KEY);
}

/**
 * Get max supply
 */
export function maxSupply(_: StaticArray<u8>): StaticArray<u8> {
    return Storage.get(MAX_SUPPLY_KEY);
}

/**
 * Get mint price
 */
export function mintPrice(_: StaticArray<u8>): StaticArray<u8> {
    return Storage.get(MINT_PRICE_KEY);
}

/**
 * Get owner of token
 * @param binaryArgs - tokenId: u64
 */
export function ownerOf(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');

    const ownerKey = tokenKey(tokenId, 'OWNER');
    assert(Storage.has(ownerKey), 'Token does not exist');

    return Storage.get(ownerKey);
}

/**
 * Get token URI
 * @param binaryArgs - tokenId: u64
 */
export function tokenURI(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');

    const uriKey = tokenKey(tokenId, 'URI');
    if (Storage.has(uriKey)) {
        return Storage.get(uriKey);
    }
    return stringToBytes('');
}

/**
 * Get balance of address
 * @param binaryArgs - address: string
 */
export function balanceOf(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const address = args.nextString().expect('Missing address');

    const key = balanceKey(address);
    return u64ToBytes(getU64OrDefault(key, 0));
}

/**
 * Get token XP
 * @param binaryArgs - tokenId: u64
 */
export function tokenXP(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');

    const xpKey = tokenKey(tokenId, 'XP');
    return u64ToBytes(getU64OrDefault(xpKey, 0));
}

/**
 * Get evolution info
 * @param binaryArgs - tokenId: u64
 * @returns version, lastEvolved, nextEvolveTime, xp
 */
export function getEvolutionInfo(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');

    const version = getU64OrDefault(tokenKey(tokenId, 'VERSION'), 1);
    const lastEvolved = getU64OrDefault(tokenKey(tokenId, 'LAST_EVOLVED'), 0);
    const cooldown = getU64OrDefault(COOLDOWN_KEY, DEFAULT_COOLDOWN);
    const nextEvolveTime = lastEvolved + cooldown;
    const xp = getU64OrDefault(tokenKey(tokenId, 'XP'), 0);

    const result = new Args();
    result.add(version);
    result.add(lastEvolved);
    result.add(nextEvolveTime);
    result.add(xp);

    return result.serialize();
}

/**
 * Check if token can evolve
 * @param binaryArgs - tokenId: u64
 */
export function canEvolve(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');

    const ownerKey = tokenKey(tokenId, 'OWNER');
    if (!Storage.has(ownerKey)) {
        return new StaticArray<u8>(1); // false
    }

    const lastEvolved = getU64OrDefault(tokenKey(tokenId, 'LAST_EVOLVED'), 0);
    const cooldown = getU64OrDefault(COOLDOWN_KEY, DEFAULT_COOLDOWN);
    const currentTime = Context.timestamp() / 1000;

    const result = new StaticArray<u8>(1);
    result[0] = currentTime >= lastEvolved + cooldown ? 1 : 0;
    return result;
}

// ============ WRITE FUNCTIONS ============

/**
 * Mint new NFT
 * @param binaryArgs - to: string, uri: string
 */
export function mint(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const to = args.nextString().expect('Missing recipient');
    const uri = args.nextString().expect('Missing URI');

    // Check payment
    const price = getU64OrDefault(MINT_PRICE_KEY, DEFAULT_MINT_PRICE);
    const paid = Context.transferredCoins();
    assert(paid >= price, 'Insufficient payment');

    // Check supply
    const minted = getU64OrDefault(TOTAL_MINTED_KEY, 0);
    const max = getU64OrDefault(MAX_SUPPLY_KEY, DEFAULT_MAX_SUPPLY);
    assert(minted < max, 'Max supply reached');

    // Mint token
    const tokenId = minted;
    Storage.set(tokenKey(tokenId, 'OWNER'), stringToBytes(to));
    Storage.set(tokenKey(tokenId, 'URI'), stringToBytes(uri));
    Storage.set(tokenKey(tokenId, 'VERSION'), u64ToBytes(1));
    Storage.set(tokenKey(tokenId, 'LAST_EVOLVED'), u64ToBytes(Context.timestamp() / 1000));
    Storage.set(tokenKey(tokenId, 'XP'), u64ToBytes(0));

    // Initialize stats
    const stats = '{"strength":5,"intelligence":5,"speed":5,"endurance":5,"luck":5}';
    Storage.set(tokenKey(tokenId, 'STATS'), stringToBytes(stats));

    // Update balance
    const currentBalance = getU64OrDefault(balanceKey(to), 0);
    Storage.set(balanceKey(to), u64ToBytes(currentBalance + 1));

    // Update total minted
    Storage.set(TOTAL_MINTED_KEY, u64ToBytes(minted + 1));

    generateEvent(`Minted: #${tokenId.toString()} to ${to}`);

    return u64ToBytes(tokenId);
}

/**
 * Feed NFT to gain XP
 * @param binaryArgs - tokenId: u64, foodType: u8
 */
export function feed(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');
    const foodType = args.nextU8().unwrapOrDefault();

    // Check ownership
    const ownerKey = tokenKey(tokenId, 'OWNER');
    assert(Storage.has(ownerKey), 'Token does not exist');
    const owner = bytesToString(Storage.get(ownerKey));
    assert(owner == Context.caller().toString(), 'Not token owner');

    // Check payment (0.01 MAS)
    const feedPrice: u64 = 10_000_000;
    assert(Context.transferredCoins() >= feedPrice, 'Insufficient payment');

    // Calculate XP gain
    let xpGain: u64 = 10;
    if (foodType == 1) xpGain = 25;
    if (foodType == 2) xpGain = 50;

    // Update XP
    const xpKey = tokenKey(tokenId, 'XP');
    const currentXp = getU64OrDefault(xpKey, 0);
    Storage.set(xpKey, u64ToBytes(currentXp + xpGain));

    generateEvent(`Fed: #${tokenId.toString()} +${xpGain.toString()} XP`);

    return u64ToBytes(currentXp + xpGain);
}

/**
 * Train NFT to increase stats
 * @param binaryArgs - tokenId: u64, statType: u8
 * statType: 0=Strength, 1=Intelligence, 2=Speed, 3=Endurance, 4=Luck
 */
export function train(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');
    const statType = args.nextU8().unwrapOrDefault();

    // Check ownership
    const ownerKey = tokenKey(tokenId, 'OWNER');
    assert(Storage.has(ownerKey), 'Token does not exist');
    const owner = bytesToString(Storage.get(ownerKey));
    assert(owner == Context.caller().toString(), 'Not token owner');

    // Check payment (0.02 MAS)
    const trainPrice: u64 = 20_000_000;
    assert(Context.transferredCoins() >= trainPrice, 'Insufficient payment');

    // Update XP
    const xpGain: u64 = 20;
    const xpKey = tokenKey(tokenId, 'XP');
    const currentXp = getU64OrDefault(xpKey, 0);
    Storage.set(xpKey, u64ToBytes(currentXp + xpGain));

    // Update specific stat
    const statsKey = tokenKey(tokenId, 'STATS');
    let statsJson = getStringOrDefault(statsKey, '{"strength":5,"intelligence":5,"speed":5,"endurance":5,"luck":5}');

    // Parse and update stat (simple string manipulation for AssemblyScript)
    const statNames: string[] = ['strength', 'intelligence', 'speed', 'endurance', 'luck'];
    const statName = statNames[statType];

    // Find and increment the stat value (max 100)
    const searchStr = '"' + statName + '":';
    const startIdx = statsJson.indexOf(searchStr);
    if (startIdx >= 0) {
        const valueStart = startIdx + searchStr.length;
        let valueEnd = statsJson.indexOf(',', valueStart);
        if (valueEnd < 0) valueEnd = statsJson.indexOf('}', valueStart);

        const currentValue = I32.parseInt(statsJson.substring(valueStart, valueEnd));
        const newValue = currentValue < 100 ? currentValue + 1 : 100;

        statsJson = statsJson.substring(0, valueStart) + newValue.toString() + statsJson.substring(valueEnd);
        Storage.set(statsKey, stringToBytes(statsJson));
    }

    generateEvent(`Trained: #${tokenId.toString()} ${statName} +1, XP +${xpGain.toString()}`);

    return u64ToBytes(currentXp + xpGain);
}

/**
 * Get token stats
 * @param binaryArgs - tokenId: u64
 */
export function getStats(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');

    const statsKey = tokenKey(tokenId, 'STATS');
    return stringToBytes(getStringOrDefault(statsKey, '{"strength":5,"intelligence":5,"speed":5,"endurance":5,"luck":5}'));
}

/**
 * Evolve NFT
 * @param binaryArgs - tokenId: u64, newUri: string
 */
export function evolve(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');
    const newUri = args.nextString().expect('Missing new URI');

    // Check token exists
    const ownerKey = tokenKey(tokenId, 'OWNER');
    assert(Storage.has(ownerKey), 'Token does not exist');

    // Check cooldown
    const lastEvolved = getU64OrDefault(tokenKey(tokenId, 'LAST_EVOLVED'), 0);
    const cooldown = getU64OrDefault(COOLDOWN_KEY, DEFAULT_COOLDOWN);
    const currentTime = Context.timestamp() / 1000;
    assert(currentTime >= lastEvolved + cooldown, 'Cooldown not passed');

    // Update token
    Storage.set(tokenKey(tokenId, 'URI'), stringToBytes(newUri));

    const versionKey = tokenKey(tokenId, 'VERSION');
    const version = getU64OrDefault(versionKey, 1);
    Storage.set(versionKey, u64ToBytes(version + 1));
    Storage.set(tokenKey(tokenId, 'LAST_EVOLVED'), u64ToBytes(currentTime));

    generateEvent(`Evolved: #${tokenId.toString()} v${(version + 1).toString()}`);

    return u64ToBytes(version + 1);
}

/**
 * Transfer NFT
 * @param binaryArgs - from: string, to: string, tokenId: u64
 */
export function transfer(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const from = args.nextString().expect('Missing from');
    const to = args.nextString().expect('Missing to');
    const tokenId = args.nextU64().expect('Missing tokenId');

    // Check ownership
    const ownerKey = tokenKey(tokenId, 'OWNER');
    const owner = bytesToString(Storage.get(ownerKey));
    assert(owner == from, 'Not token owner');
    assert(owner == Context.caller().toString(), 'Not authorized');

    // Transfer
    Storage.set(ownerKey, stringToBytes(to));

    // Update balances
    const fromBalance = getU64OrDefault(balanceKey(from), 0);
    const toBalance = getU64OrDefault(balanceKey(to), 0);
    Storage.set(balanceKey(from), u64ToBytes(fromBalance - 1));
    Storage.set(balanceKey(to), u64ToBytes(toBalance + 1));

    generateEvent(`Transfer: #${tokenId.toString()} ${from} -> ${to}`);

    return stringToBytes('OK');
}

/**
 * Transfer NFT by marketplace (called by marketplace contract)
 * @param binaryArgs - from: string, to: string, tokenId: u64
 */
export function marketplaceTransfer(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const from = args.nextString().expect('Missing from');
    const to = args.nextString().expect('Missing to');
    const tokenId = args.nextU64().expect('Missing tokenId');

    // Check caller is marketplace contract
    const marketplaceKey = stringToBytes('MARKETPLACE');
    assert(Storage.has(marketplaceKey), 'Marketplace not set');
    const marketplace = bytesToString(Storage.get(marketplaceKey));
    assert(Context.caller().toString() == marketplace, 'Only marketplace can call');

    // Check ownership
    const ownerKey = tokenKey(tokenId, 'OWNER');
    const owner = bytesToString(Storage.get(ownerKey));
    assert(owner == from, 'Not token owner');

    // Transfer
    Storage.set(ownerKey, stringToBytes(to));

    // Update balances
    const fromBalance = getU64OrDefault(balanceKey(from), 0);
    const toBalance = getU64OrDefault(balanceKey(to), 0);
    Storage.set(balanceKey(from), u64ToBytes(fromBalance - 1));
    Storage.set(balanceKey(to), u64ToBytes(toBalance + 1));

    generateEvent(`MarketplaceTransfer: #${tokenId.toString()} ${from} -> ${to}`);

    return stringToBytes('OK');
}

/**
 * Set marketplace address (owner only)
 * @param binaryArgs - marketplace: string
 */
export function setMarketplace(binaryArgs: StaticArray<u8>): void {
    const owner = bytesToString(Storage.get(OWNER_KEY));
    assert(Context.caller().toString() == owner, 'Not owner');

    const args = new Args(binaryArgs);
    const marketplace = args.nextString().expect('Missing marketplace address');

    Storage.set(stringToBytes('MARKETPLACE'), stringToBytes(marketplace));
    generateEvent(`Marketplace set: ${marketplace}`);
}

// ============ ADMIN FUNCTIONS ============

/**
 * Set mint price (owner only)
 */
export function setMintPrice(binaryArgs: StaticArray<u8>): void {
    const owner = bytesToString(Storage.get(OWNER_KEY));
    assert(Context.caller().toString() == owner, 'Not owner');

    const args = new Args(binaryArgs);
    const newPrice = args.nextU64().expect('Missing price');

    Storage.set(MINT_PRICE_KEY, u64ToBytes(newPrice));
    generateEvent(`MintPrice updated: ${newPrice.toString()}`);
}

/**
 * Withdraw contract balance (owner only)
 */
export function withdraw(_: StaticArray<u8>): void {
    const owner = bytesToString(Storage.get(OWNER_KEY));
    assert(Context.caller().toString() == owner, 'Not owner');

    const contractBalance = balance();
    if (contractBalance > 0) {
        transferCoins(new Address(owner), contractBalance);
        generateEvent(`Withdrawn: ${contractBalance.toString()}`);
    }
}

// ============ AUTONOMOUS SMART CONTRACT (ASC) ============
// Auto-check for NFTs ready to evolve

const ASC_ENABLED_KEY = stringToBytes('ASC_ENABLED');
const ASC_INTERVAL_KEY = stringToBytes('ASC_INTERVAL');
const LAST_AUTO_RUN_KEY = stringToBytes('LAST_AUTO_RUN');

const DEFAULT_ASC_INTERVAL: u64 = 3600000; // 1 hour in ms

/**
 * Enable ASC for auto-checking evolution readiness
 */
export function enableASC(binaryArgs: StaticArray<u8>): void {
    const owner = bytesToString(Storage.get(OWNER_KEY));
    assert(Context.caller().toString() == owner, 'Not owner');

    const args = new Args(binaryArgs);
    const interval = args.nextU64().unwrapOrDefault();
    const actualInterval = interval > 0 ? interval : DEFAULT_ASC_INTERVAL;

    Storage.set(ASC_ENABLED_KEY, u64ToBytes(1));
    Storage.set(ASC_INTERVAL_KEY, u64ToBytes(actualInterval));
    Storage.set(LAST_AUTO_RUN_KEY, u64ToBytes(Context.timestamp()));

    scheduleNextRun(actualInterval);

    generateEvent(`ASC Enabled: interval=${actualInterval.toString()}ms`);
}

export function disableASC(_: StaticArray<u8>): void {
    const owner = bytesToString(Storage.get(OWNER_KEY));
    assert(Context.caller().toString() == owner, 'Not owner');

    Storage.set(ASC_ENABLED_KEY, u64ToBytes(0));
    generateEvent('ASC Disabled');
}

export function isASCEnabled(_: StaticArray<u8>): StaticArray<u8> {
    return u64ToBytes(getU64OrDefault(ASC_ENABLED_KEY, 0));
}

/**
 * Auto-check for NFTs ready to evolve (called by Massa network)
 */
export function autoEvolutionCheck(_: StaticArray<u8>): void {
    if (getU64OrDefault(ASC_ENABLED_KEY, 0) == 0) return;

    const currentTime = Context.timestamp();
    const lastRun = getU64OrDefault(LAST_AUTO_RUN_KEY, 0);
    const interval = getU64OrDefault(ASC_INTERVAL_KEY, DEFAULT_ASC_INTERVAL);

    if (currentTime < lastRun + interval) return;

    Storage.set(LAST_AUTO_RUN_KEY, u64ToBytes(currentTime));

    // Count NFTs ready to evolve
    const totalMinted = getU64OrDefault(TOTAL_MINTED_KEY, 0);
    const cooldown = getU64OrDefault(COOLDOWN_KEY, DEFAULT_COOLDOWN);
    const currentTimeSec = currentTime / 1000;
    let readyCount: u64 = 0;

    for (let i: u64 = 0; i < totalMinted; i++) {
        const lastEvolved = getU64OrDefault(tokenKey(i, 'LAST_EVOLVED'), 0);
        if (currentTimeSec >= lastEvolved + cooldown) {
            readyCount++;
        }
    }

    if (readyCount > 0) {
        generateEvent(`EvolutionReady: ${readyCount.toString()} NFTs ready to evolve!`);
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
        'autoEvolutionCheck',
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
    const enabled = getU64OrDefault(ASC_ENABLED_KEY, 0);
    const interval = getU64OrDefault(ASC_INTERVAL_KEY, DEFAULT_ASC_INTERVAL);
    const lastRun = getU64OrDefault(LAST_AUTO_RUN_KEY, 0);
    const nextRun = lastRun + interval;

    return stringToBytes(
        enabled.toString() + ',' +
        interval.toString() + ',' +
        lastRun.toString() + ',' +
        nextRun.toString()
    );
}
