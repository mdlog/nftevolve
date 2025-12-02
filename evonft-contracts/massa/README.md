# 🚀 EvoNFT - Massa Smart Contracts

Smart contracts untuk EvoNFT di Massa Network menggunakan AssemblyScript.

## 📋 Perbedaan dengan Solidity

| Aspek | Solidity (Polygon) | AssemblyScript (Massa) |
|-------|-------------------|------------------------|
| Language | Solidity | AssemblyScript (TypeScript-like) |
| Storage | State variables | `Storage` module |
| Events | `emit Event()` | `generateEvent()` |
| Caller | `msg.sender` | `Context.caller()` |
| Value | `msg.value` | `Context.transferredCoins()` |
| Transfer | `payable().transfer()` | `Coins.transfer()` |

## 📦 Struktur Project

```
massa/
├── contracts/
│   ├── EvolvableNFT.ts      # NFT utama
│   ├── StakingPool.ts       # Staking
│   ├── NFTBreeding.ts       # Breeding
│   └── NFTMarketplace.ts    # Marketplace
├── assembly/
│   └── index.ts             # Entry point
├── package.json
└── asconfig.json
```

## 🛠️ Setup

```bash
# Install dependencies
npm install

# Compile
npm run build

# Deploy
npm run deploy
```

## 📚 Massa AS-SDK Modules

- `@massalabs/as-sdk/assembly/std` - Standard library
- `Storage` - Persistent storage
- `Context` - Transaction context
- `Coins` - Token transfers
- `generateEvent()` - Emit events
- `Address` - Address handling

## 🔗 Resources

- [Massa AS-SDK Docs](https://as-sdk.docs.massa.net)
- [Massa Documentation](https://docs.massa.net)
- [AssemblyScript](https://www.assemblyscript.org)
