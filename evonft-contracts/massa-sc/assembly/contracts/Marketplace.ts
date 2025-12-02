/**
 * Marketplace - Massa Smart Contract
 * Buy and sell NFTs on Massa Network.
 */

import {
    Context,
    generateEvent,
    Storage,
    transferCoins,
    Address,
    balance,
    call,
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
const FEE_KEY = stringToBytes('FEE'); // basis points (250 = 2.5%)
const TOTAL_LISTINGS_KEY = stringToBytes('TOTAL_LISTINGS');
const TOTAL_SALES_KEY = stringToBytes('TOTAL_SALES');
const TOTAL_VOLUME_KEY = stringToBytes('TOTAL_VOLUME');

const DEFAULT_FEE: u64 = 250; // 2.5%

// ============ HELPER FUNCTIONS ============

function listingKey(tokenId: u64): StaticArray<u8> {
    return stringToBytes('LISTING_' + tokenId.toString());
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
    setU64(FEE_KEY, DEFAULT_FEE);
    setU64(TOTAL_LISTINGS_KEY, 0);
    setU64(TOTAL_SALES_KEY, 0);
    setU64(TOTAL_VOLUME_KEY, 0);

    generateEvent('Marketplace deployed');
}

// ============ VIEW FUNCTIONS ============

export function marketplaceFee(_: StaticArray<u8>): StaticArray<u8> {
    return u64ToBytes(getU64(FEE_KEY, DEFAULT_FEE));
}

export function getListing(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');
    return stringToBytes(getString(listingKey(tokenId)));
}

export function isListed(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');
    const listing = getString(listingKey(tokenId));
    const result = new StaticArray<u8>(1);
    result[0] = listing != '' ? 1 : 0;
    return result;
}

export function getMarketplaceStats(_: StaticArray<u8>): StaticArray<u8> {
    const result = new Args();
    result.add(getU64(TOTAL_LISTINGS_KEY));
    result.add(getU64(TOTAL_SALES_KEY));
    result.add(getU64(TOTAL_VOLUME_KEY));
    result.add(getU64(FEE_KEY, DEFAULT_FEE));
    return result.serialize();
}

// ============ WRITE FUNCTIONS ============

export function listForSale(binaryArgs: StaticArray<u8>): void {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');
    const price = args.nextU64().expect('Missing price');

    const caller = Context.caller().toString();
    const currentTime = Context.timestamp() / 1000;

    assert(price > 0, 'Price must be > 0');
    assert(getString(listingKey(tokenId)) == '', 'Already listed');

    // Store: "seller,price,listedAt"
    setString(listingKey(tokenId), caller + ',' + price.toString() + ',' + currentTime.toString());
    setU64(TOTAL_LISTINGS_KEY, getU64(TOTAL_LISTINGS_KEY) + 1);

    generateEvent('Listed: #' + tokenId.toString() + ' for ' + price.toString() + ' nanoMAS');
}


export function cancelListing(binaryArgs: StaticArray<u8>): void {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');

    const caller = Context.caller().toString();
    const listing = getString(listingKey(tokenId));
    assert(listing != '', 'Not listed');

    const parts = listing.split(',');
    assert(parts[0] == caller, 'Not seller');

    Storage.del(listingKey(tokenId));
    generateEvent('Cancelled: #' + tokenId.toString());
}

export function updatePrice(binaryArgs: StaticArray<u8>): void {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');
    const newPrice = args.nextU64().expect('Missing newPrice');

    const caller = Context.caller().toString();
    const listing = getString(listingKey(tokenId));
    assert(listing != '', 'Not listed');

    const parts = listing.split(',');
    assert(parts[0] == caller, 'Not seller');
    assert(newPrice > 0, 'Price must be > 0');

    const currentTime = Context.timestamp() / 1000;
    setString(listingKey(tokenId), caller + ',' + newPrice.toString() + ',' + currentTime.toString());

    generateEvent('PriceUpdated: #' + tokenId.toString() + ' to ' + newPrice.toString());
}

export function buyNFT(binaryArgs: StaticArray<u8>): void {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');

    const buyer = Context.caller().toString();
    const listing = getString(listingKey(tokenId));
    assert(listing != '', 'Not listed');

    const parts = listing.split(',');
    const seller = parts[0];
    const price = U64.parseInt(parts[1]);

    assert(buyer != seller, 'Cannot buy own NFT');
    assert(Context.transferredCoins() >= price, 'Insufficient payment');

    // Calculate fee
    const fee = getU64(FEE_KEY, DEFAULT_FEE);
    const feeAmount = (price * fee) / 10000;
    const sellerAmount = price - feeAmount;

    // Get NFT contract address
    const nftContract = getString(NFT_CONTRACT_KEY);
    assert(nftContract != '', 'NFT contract not set');

    // Transfer NFT from seller to buyer
    // Call NFT contract's transferFrom function
    const transferArgs = new Args();
    transferArgs.add(seller);    // from
    transferArgs.add(buyer);     // to
    transferArgs.add(tokenId);   // tokenId

    call(
        new Address(nftContract),
        'marketplaceTransfer',
        transferArgs,
        0  // no coins needed for transfer
    );

    // Transfer MAS to seller
    transferCoins(new Address(seller), sellerAmount);

    // Remove listing
    Storage.del(listingKey(tokenId));

    // Update stats
    setU64(TOTAL_SALES_KEY, getU64(TOTAL_SALES_KEY) + 1);
    setU64(TOTAL_VOLUME_KEY, getU64(TOTAL_VOLUME_KEY) + price);

    generateEvent('Sold: #' + tokenId.toString() + ' to ' + buyer + ' for ' + price.toString());
}

// ============ ADMIN FUNCTIONS ============

export function setFee(binaryArgs: StaticArray<u8>): void {
    const owner = getString(OWNER_KEY);
    assert(Context.caller().toString() == owner, 'Not owner');

    const args = new Args(binaryArgs);
    const newFee = args.nextU64().expect('Missing fee');
    assert(newFee <= 1000, 'Fee too high'); // Max 10%

    setU64(FEE_KEY, newFee);
    generateEvent('FeeUpdated: ' + newFee.toString());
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
// Auto-expire old listings after X days

const ASC_ENABLED_KEY = stringToBytes('ASC_ENABLED');
const ASC_INTERVAL_KEY = stringToBytes('ASC_INTERVAL');
const LAST_AUTO_RUN_KEY = stringToBytes('LAST_AUTO_RUN');
const LISTING_EXPIRY_KEY = stringToBytes('LISTING_EXPIRY'); // in seconds

const DEFAULT_ASC_INTERVAL: u64 = 86400000; // 24 hours in ms
const DEFAULT_LISTING_EXPIRY: u64 = 2592000; // 30 days in seconds

/**
 * Enable ASC for auto-expiring old listings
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

    if (getU64(LISTING_EXPIRY_KEY, 0) == 0) {
        setU64(LISTING_EXPIRY_KEY, DEFAULT_LISTING_EXPIRY);
    }

    scheduleNextRun(actualInterval);

    generateEvent('ASC Enabled: interval=' + actualInterval.toString() + 'ms');
}

export function disableASC(_: StaticArray<u8>): void {
    const owner = getString(OWNER_KEY);
    assert(Context.caller().toString() == owner, 'Not owner');

    setU64(ASC_ENABLED_KEY, 0);
    generateEvent('ASC Disabled');
}

export function setListingExpiry(binaryArgs: StaticArray<u8>): void {
    const owner = getString(OWNER_KEY);
    assert(Context.caller().toString() == owner, 'Not owner');

    const args = new Args(binaryArgs);
    const expiry = args.nextU64().expect('Missing expiry');

    setU64(LISTING_EXPIRY_KEY, expiry);
    generateEvent('ListingExpiryUpdated: ' + expiry.toString() + ' seconds');
}

export function isASCEnabled(_: StaticArray<u8>): StaticArray<u8> {
    return u64ToBytes(getU64(ASC_ENABLED_KEY, 0));
}

/**
 * Auto-expire old listings (called by Massa network)
 */
export function autoExpireListings(_: StaticArray<u8>): void {
    if (getU64(ASC_ENABLED_KEY, 0) == 0) return;

    const currentTime = Context.timestamp();
    const lastRun = getU64(LAST_AUTO_RUN_KEY, 0);
    const interval = getU64(ASC_INTERVAL_KEY, DEFAULT_ASC_INTERVAL);

    if (currentTime < lastRun + interval) return;

    setU64(LAST_AUTO_RUN_KEY, currentTime);

    const currentTimeSec = currentTime / 1000;
    const expiryDuration = getU64(LISTING_EXPIRY_KEY, DEFAULT_LISTING_EXPIRY);
    let expiredCount: u64 = 0;

    // Note: In production, you'd want to track active listing IDs
    // For now, emit event about check completion
    generateEvent('AutoExpireCheck: completed at ' + currentTimeSec.toString());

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
        'autoExpireListings',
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
    const expiry = getU64(LISTING_EXPIRY_KEY, DEFAULT_LISTING_EXPIRY);

    return stringToBytes(
        enabled.toString() + ',' +
        interval.toString() + ',' +
        lastRun.toString() + ',' +
        expiry.toString()
    );
}
