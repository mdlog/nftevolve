/**
 * EvolvableNFT - Massa Smart Contract
 */

import {
    Storage,
    Context,
    generateEvent,
    Address,
    transferCoins,
    balance,
    isDeployingContract
} from '@massalabs/massa-as-sdk/assembly/std';

import {
    Args,
    stringToBytes,
    bytesToString,
    u64ToBytes,
    bytesToU64
} from '@massalabs/as-types/assembly';

const NAME_KEY = stringToBytes('NAME');
const SYMBOL_KEY = stringToBytes('SYMBOL');
const TOTAL_MINTED_KEY = stringToBytes('TOTAL_MINTED');
const MAX_SUPPLY_KEY = stringToBytes('MAX_SUPPLY');
const MINT_PRICE_KEY = stringToBytes('MINT_PRICE');
const OWNER_KEY = stringToBytes('OWNER');
const MARKETPLACE_KEY = stringToBytes('MARKETPLACE');

const DEFAULT_MAX_SUPPLY: u64 = 10000;
const DEFAULT_MINT_PRICE: u64 = 100_000_000;

function tokenOwnerKey(tokenId: u64): StaticArray<u8> {
    return stringToBytes('TOKEN_' + tokenId.toString() + '_OWNER');
}

function tokenUriKey(tokenId: u64): StaticArray<u8> {
    return stringToBytes('TOKEN_' + tokenId.toString() + '_URI');
}

function tokenXpKey(tokenId: u64): StaticArray<u8> {
    return stringToBytes('TOKEN_' + tokenId.toString() + '_XP');
}

function balanceKey(address: string): StaticArray<u8> {
    return stringToBytes('BALANCE_' + address);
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

export function constructor(_: StaticArray<u8>): void {
    if (!isDeployingContract()) return;
    setString(NAME_KEY, 'EvoNFT');
    setString(SYMBOL_KEY, 'ENFT');
    setU64(MAX_SUPPLY_KEY, DEFAULT_MAX_SUPPLY);
    setU64(MINT_PRICE_KEY, DEFAULT_MINT_PRICE);
    setU64(TOTAL_MINTED_KEY, 0);
    setString(OWNER_KEY, Context.caller().toString());
    generateEvent('EvoNFT Deployed');
}

export function totalMinted(_: StaticArray<u8>): StaticArray<u8> {
    return u64ToBytes(getU64(TOTAL_MINTED_KEY));
}

export function ownerOf(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');
    return stringToBytes(getString(tokenOwnerKey(tokenId)));
}

export function tokenURI(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');
    return stringToBytes(getString(tokenUriKey(tokenId)));
}

export function tokenXP(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const tokenId = args.nextU64().expect('Missing tokenId');
    return u64ToBytes(getU64(tokenXpKey(tokenId)));
}

export function mint(binaryArgs: StaticArray<u8>): void {
    const args = new Args(binaryArgs);
    const to = args.nextString().expect('Missing to');
    const uri = args.nextString().expect('Missing uri');
    
    const total = getU64(TOTAL_MINTED_KEY);
    const maxSupply = getU64(MAX_SUPPLY_KEY, DEFAULT_MAX_SUPPLY);
    const price = getU64(MINT_PRICE_KEY, DEFAULT_MINT_PRICE);
    const paid = Context.transferredCoins();
    
    assert(total < maxSupply, 'Max supply reached');
    assert(paid >= price, 'Insufficient payment');
    
    const tokenId = total;
    setString(tokenOwnerKey(tokenId), to);
    setString(tokenUriKey(tokenId), uri);
    setU64(tokenXpKey(tokenId), 0);
    setU64(TOTAL_MINTED_KEY, total + 1);
    
    const bal = getU64(balanceKey(to));
    setU64(balanceKey(to), bal + 1);
    
    generateEvent('Minted: ' + tokenId.toString() + ' to ' + to);
}

export function transfer(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const args = new Args(binaryArgs);
    const from = args.nextString().expect('Missing from');
    const to = args.nextString().expect('Missing to');
    const tokenId = args.nextU64().expect('Missing tokenId');
    
    const owner = getString(tokenOwnerKey(tokenId));
    assert(owner == from, 'Not token owner');
    assert(owner == Context.caller().toString(), 'Not authorized');
    
    setString(tokenOwnerKey(tokenId), to);
    
    const fromBal = getU64(balanceKey(from));
    const toBal = getU64(balanceKey(to));
    setU64(balanceKey(from), fromBal - 1);
    setU64(balanceKey(to), toBal + 1);
    
    generateEvent('Transfer: ' + tokenId.toString());
    return stringToBytes('OK');
}

export function setMarketplace(binaryArgs: StaticArray<u8>): void {
    const owner = getString(OWNER_KEY);
    assert(Context.caller().toString() == owner, 'Not owner');
    const args = new Args(binaryArgs);
    const marketplace = args.nextString().expect('Missing marketplace');
    setString(MARKETPLACE_KEY, marketplace);
    generateEvent('MarketplaceSet: ' + marketplace);
}

export function marketplaceTransfer(binaryArgs: StaticArray<u8>): StaticArray<u8> {
    const marketplace = getString(MARKETPLACE_KEY);
    assert(marketplace != '', 'Marketplace not set');
    assert(Context.caller().toString() == marketplace, 'Not marketplace');
    
    const args = new Args(binaryArgs);
    const from = args.nextString().expect('Missing from');
    const to = args.nextString().expect('Missing to');
    const tokenId = args.nextU64().expect('Missing tokenId');
    
    const owner = getString(tokenOwnerKey(tokenId));
    assert(owner == from, 'Not token owner');
    
    setString(tokenOwnerKey(tokenId), to);
    
    const fromBal = getU64(balanceKey(from));
    const toBal = getU64(balanceKey(to));
    setU64(balanceKey(from), fromBal - 1);
    setU64(balanceKey(to), toBal + 1);
    
    generateEvent('MarketplaceTransfer: ' + tokenId.toString());
    return stringToBytes('OK');
}

export function withdraw(_: StaticArray<u8>): void {
    const owner = getString(OWNER_KEY);
    assert(Context.caller().toString() == owner, 'Not owner');
    const bal = balance();
    if (bal > 0) {
        transferCoins(new Address(owner), bal);
    }
}
