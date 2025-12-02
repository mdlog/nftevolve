/**
 * NFTMarketplace - Massa Smart Contract
 * 
 * Marketplace untuk jual beli NFT di Massa Network.
 * 
 * Storage Keys:
 * - "NFT_CONTRACT" : string - NFT contract address
 * - "OWNER" : string - Contract owner
 * - "FEE" : u64 - Marketplace fee (basis points, 250 = 2.5%)
 * - "TOTAL_LISTINGS" : u64 - Total listings created
 * - "TOTAL_SALES" : u64 - Total sales completed
 * - "TOTAL_VOLUME" : u64 - Total volume in nanoMAS
 * - "LISTING_{tokenId}" : string - Listing info "seller,price,listedAt,active"
 */

import {
    Storage,
    Context,
    generateEvent,
    Address,
    transferCoins,
    balance,
    call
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
const FEE_KEY = stringToBytes('FEE');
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

/**
 * Initialize marketplace contract
 * @param binaryArgs - nftContract: string
 */
export function constructorMarketplace(binaryArgs: StaticArray<u8>): void {
    const args = new Args(binaryArgs);
    const nftContract = args.nextString().expect('Missing NFT contract');

    setString(NFT_CONTRACT_KEY, nftContract);
    setString(OWNER_KEY, Context.caller().toString());
    setU64(FEE_KEY, DEFAULT_FEE);
    setU64(TOTAL_LISTINGS_KEY, 0);
    setU64(TOTAL_SALES_KEY, 0);
    setU64(TOTAL_VOLUME_KEY, 0);

    generateEvent('MarketplaceDeployed');
}

// ============ VIEW FUNCTIONS ============

/**
 * Get listing info
 * @param binaryArgs - tokenId: u64
 * @returns seller, price, listedAt, active
 */
export function getListing(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');

    const listingData = getString(listingKey(tokenId));
    return stringToBytes(listingData);
}

/**
 * Check if token is listed
 * @param binaryArgs - tokenId: u64
 */
export function isListed(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');

    const listingData = getString(listingKey(tokenId));
    if (listingData == '') {
        return u64ToBytes(0); // false
    }

    const parts = listingData.split(',');
    if (parts.length >= 4 && parts[3] == '1') {
        return u64ToBytes(1); // true
    }
    return u64ToBytes(0); // false
}

/**
 * Get marketplace stats
 */
export function getMarketplaceStats(_: StaticArray<u8>): StaticArray<u8> {
    const totalListings = getU64(TOTAL_LISTINGS_KEY);
    const totalSales = getU64(TOTAL_SALES_KEY);
    const totalVolume = getU64(TOTAL_VOLUME_KEY);
    const fee = getU64(FEE_KEY, DEFAULT_FEE);

    const result = new Args();
    result.add(totalListings);
    result.add(totalSales);
    result.add(totalVolume);
    result.add(fee);
    return result.serialize();
}

/**
 * Get marketplace fee
 */
export function marketplaceFee(_: StaticArray<u8>): StaticArray<u8> {
    return u64ToBytes(getU64(FEE_KEY, DEFAULT_FEE));
}

// ============ WRITE FUNCTIONS ============

/**
 * List NFT for sale
 * @param binaryArgs - tokenId: u64, price: u64
 */
export function listForSale(binaryArgs: StaticArray<u8>): void {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');
    const price = args.nextU64().expect('Missing price');

    assert(price > 0, 'Price must be greater than 0');

    const caller = Context.caller().toString();
    const currentTime = Context.timestamp() / 1000;

    // Check not already listed
    const existingListing = getString(listingKey(tokenId));
    if (existingListing != '') {
        const parts = existingListing.split(',');
        assert(parts.length < 4 || parts[3] != '1', 'Already listed');
    }

    // Create listing: "seller,price,listedAt,active"
    const listingInfo = caller + ',' + price.toString() + ',' + currentTime.toString() + ',1';
    setString(listingKey(tokenId), listingInfo);

    // Update stats
    const totalListings = getU64(TOTAL_LISTINGS_KEY);
    setU64(TOTAL_LISTINGS_KEY, totalListings + 1);

    generateEvent('Listed: ' + tokenId.toString() + ' for ' + price.toString() + ' nanoMAS');
}

/**
 * Buy NFT
 * @param binaryArgs - tokenId: u64
 */
export function buyNFT(binaryArgs: StaticArray<u8>): void {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');

    const buyer = Context.caller().toString();
    const paid = Context.transferredCoins();

    // Get listing
    const listingData = getString(listingKey(tokenId));
    assert(listingData != '', 'Not listed');

    const parts = listingData.split(',');
    assert(parts.length >= 4, 'Invalid listing');
    assert(parts[3] == '1', 'Not active');

    const seller = parts[0];
    const price = U64.parseInt(parts[1]);

    assert(buyer != seller, 'Cannot buy own NFT');
    assert(paid >= price, 'Insufficient payment');

    // Calculate fee
    const fee = getU64(FEE_KEY, DEFAULT_FEE);
    const feeAmount = (price * fee) / 10000;
    const sellerAmount = price - feeAmount;

    // Mark as sold FIRST (prevent reentrancy)
    const newListingInfo = seller + ',' + parts[1] + ',' + parts[2] + ',0';
    setString(listingKey(tokenId), newListingInfo);

    // Transfer NFT ownership from seller to buyer
    const nftContract = getString(NFT_CONTRACT_KEY);
    const transferArgs = new Args();
    transferArgs.add(seller);      // from
    transferArgs.add(buyer);       // to
    transferArgs.add(tokenId);     // tokenId

    call(new Address(nftContract), 'marketplaceTransfer', transferArgs, 0);

    // Transfer MAS to seller
    transferCoins(new Address(seller), sellerAmount);

    // Update stats
    const totalSales = getU64(TOTAL_SALES_KEY);
    setU64(TOTAL_SALES_KEY, totalSales + 1);

    const totalVolume = getU64(TOTAL_VOLUME_KEY);
    setU64(TOTAL_VOLUME_KEY, totalVolume + price);

    // Refund excess
    if (paid > price) {
        transferCoins(new Address(buyer), paid - price);
    }

    generateEvent('Sold: ' + tokenId.toString() + ' to ' + buyer + ' for ' + price.toString());
}

/**
 * Cancel listing
 * @param binaryArgs - tokenId: u64
 */
export function cancelListing(binaryArgs: StaticArray<u8>): void {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');

    const caller = Context.caller().toString();

    // Get listing
    const listingData = getString(listingKey(tokenId));
    assert(listingData != '', 'Not listed');

    const parts = listingData.split(',');
    assert(parts[0] == caller, 'Not seller');
    assert(parts[3] == '1', 'Not active');

    // Mark as cancelled
    const newListingInfo = parts[0] + ',' + parts[1] + ',' + parts[2] + ',0';
    setString(listingKey(tokenId), newListingInfo);

    generateEvent('Cancelled: ' + tokenId.toString());
}

/**
 * Update listing price
 * @param binaryArgs - tokenId: u64, newPrice: u64
 */
export function updatePrice(binaryArgs: StaticArray<u8>): void {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');
    const newPrice = args.nextU64().expect('Missing new price');

    assert(newPrice > 0, 'Price must be greater than 0');

    const caller = Context.caller().toString();

    // Get listing
    const listingData = getString(listingKey(tokenId));
    assert(listingData != '', 'Not listed');

    const parts = listingData.split(',');
    assert(parts[0] == caller, 'Not seller');
    assert(parts[3] == '1', 'Not active');

    // Update price
    const newListingInfo = parts[0] + ',' + newPrice.toString() + ',' + parts[2] + ',1';
    setString(listingKey(tokenId), newListingInfo);

    generateEvent('PriceUpdated: ' + tokenId.toString() + ' to ' + newPrice.toString());
}

// ============ ADMIN FUNCTIONS ============

/**
 * Set marketplace fee (owner only)
 * @param binaryArgs - newFee: u64 (basis points)
 */
export function setMarketplaceFee(binaryArgs: StaticArray<u8>): void {
    const owner = getString(OWNER_KEY);
    assert(Context.caller().toString() == owner, 'Not owner');

    const args = new Args(binaryArgs);
    const newFee = args.nextU64().expect('Missing fee');

    assert(newFee <= 1000, 'Fee too high'); // Max 10%

    setU64(FEE_KEY, newFee);
    generateEvent('FeeUpdated: ' + newFee.toString());
}

/**
 * Withdraw fees (owner only)
 */
export function withdrawFees(_: StaticArray<u8>): void {
    const owner = getString(OWNER_KEY);
    assert(Context.caller().toString() == owner, 'Not owner');

    const contractBalance = balance();
    assert(contractBalance > 0, 'No fees to withdraw');

    transferCoins(new Address(owner), contractBalance);
    generateEvent('FeesWithdrawn: ' + contractBalance.toString());
}
