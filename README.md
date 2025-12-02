<div align="center">
  <img src="evoNFT-logo.png" alt="EvoNFT Logo" width="200"/>
  
  # 🎮 EvoNFT - Evolving Digital Companions
  
  [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
  [![Network](https://img.shields.io/badge/Network-Massa%20Buildnet-00D4AA)](https://buildnet.massa.net)
  [![DeWeb](https://img.shields.io/badge/Hosting-DeWeb-purple)](https://docs.massa.net/docs/deweb/home)
</div>

---

## ✨ Overview

EvoNFT adalah platform NFT yang berjalan di **Massa Network** dengan fitur evolusi, staking, dan marketplace. Frontend di-host secara desentralisasi menggunakan **Massa DeWeb**.

## � *Network Info

| Property | Value |
|----------|-------|
| **Network** | Massa Buildnet |
| **Chain ID** | 77658366 |
| **Native Token** | MAS |
| **RPC URL** | https://buildnet.massa.net/api/v2 |
| **Explorer** | https://buildnet.massexplo.io |
| **Faucet** | https://buildnet.massa.net |

## ✅ Fitur yang Berfungsi (On-Chain)

| Fitur | Status | Deskripsi |
|-------|--------|-----------|
| 🎨 **Mint NFT** | ✅ | Buat NFT baru dengan metadata di IPFS |
| 📊 **Staking** | ✅ | Stake NFT untuk earn XP & MAS rewards |
| 🎁 **Claim Rewards** | ✅ | Klaim XP dan MAS dari staking |
| 📤 **Unstake** | ✅ | Tarik NFT dari staking pool |
| 💰 **List for Sale** | ✅ | Jual NFT di marketplace |
| 🛒 **Buy NFT** | ✅ | Beli NFT dari marketplace |
| ❌ **Cancel Listing** | ✅ | Batalkan penjualan NFT |
| 🔍 **Explore NFTs** | ✅ | Lihat semua NFT yang sudah di-mint |
| � **My iCollection** | ✅ | Lihat NFT yang dimiliki |

## 🚧 Fitur Coming Soon

| Fitur | Status |
|-------|--------|
| 🧬 Breeding | ✅ Contract deployed |
| 🍖 Feed/Train | Perlu migrasi frontend |
| 👤 Profile | Placeholder |

## 🔗 Smart Contracts (Massa Buildnet)

| Contract | Address |
|----------|---------|
| **NFT** | `AS1kNZRFCnDy6xiGCELsUEqxcjUoqusf36YSYZAnHZEMbCkHoqbo` |
| **Staking** | `AS12CRMQDowXEUBeDDP4TSyfoLwg9G23pS7jjqq1u5LE9J4d1j5C5` |
| **Marketplace** | `AS12e2A4emZgA1WKogwy4ntbE9KmkiwteiZr7FPYpGDYzmZTdCQtb` |
| **Breeding** | `AS12LjQw9wx1H5StYbSYUgthHasnewfrpEBMFSUAJ9wtjUhRz794X` |

## 👛 Wallet Support

| Wallet | Status |
|--------|--------|
| **Bearby Wallet** | ✅ Fully supported |
| **MetaMask** | ⚠️ Fallback (limited) |

> 💡 **Recommended**: Install [Bearby Wallet](https://bearby.io) untuk pengalaman terbaik di Massa Network.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Bearby Wallet
- Test MAS dari [Buildnet Faucet](https://buildnet.massa.net)

### Development
```bash
# Clone repository
git clone <repo-url>
cd evonft-app

# Install dependencies
npm install

# Start development server
npm run dev
```

Visit `http://localhost:3021`

### Build untuk DeWeb
```bash
# Build untuk Massa DeWeb
npm run build:deweb

# Preview locally
npm run preview:deweb
```

## 📁 Project Structure

```
.
├── evonft-app/              # Frontend React + Vite
│   ├── src/
│   │   ├── pages/           # Page components (*Massa.jsx)
│   │   ├── context/         # MassaWeb3Context
│   │   ├── config/          # massa.js config
│   │   └── components/      # UI components
│   ├── dist-deweb/          # Build output untuk DeWeb
│   └── vite.config.deweb.js # Config untuk DeWeb build
├── evonft-contracts/        # Smart contracts
│   └── massa-sc/            # AssemblyScript contracts untuk Massa
├── evonft-ai-engine/        # AI backend untuk metadata generation
└── docs/                    # Dokumentasi
    ├── DEWEB_DEPLOYMENT_GUIDE.md
    ├── MASSA_MIGRATION_GUIDE.md
    └── MASSA_DEVELOPER_GUIDE.md
```

## 🌐 Deploy ke DeWeb

Frontend dapat di-host secara desentralisasi di Massa DeWeb:

```bash
cd evonft-app

# 1. Build
npm run build:deweb

# 2. Upload ke DeWeb
npx @massalabs/deweb-cli upload ./dist-deweb \
  --node_url https://buildnet.massa.net/api/v2
```

Lihat [DEWEB_DEPLOYMENT_GUIDE.md](./DEWEB_DEPLOYMENT_GUIDE.md) untuk panduan lengkap.

## 💎 Staking System

### Rewards
- **Base**: 50 XP + 0.01 MAS per hari

### Tier Bonuses

| Tier | Duration | Bonus |
|------|----------|-------|
| 🥉 Bronze | 0-7 hari | 0% |
| 🥈 Silver | 8-30 hari | +20% |
| 🥇 Gold | 31-89 hari | +50% |
| 💎 Diamond | 90+ hari | +100% |

## 🛒 Marketplace

- **Platform Fee**: 2.5%
- **Currency**: MAS
- **Features**: List, Buy, Cancel listing

## 💰 Action Costs

| Action | Cost |
|--------|------|
| Mint NFT | 0.1 MAS |
| Stake | Free |
| List for Sale | Free |
| Buy NFT | Price + 2.5% fee |

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 18, Vite, Tailwind CSS |
| **Web3** | @hicaru/bearby.js |
| **Blockchain** | Massa Network (Buildnet) |
| **Storage** | IPFS (Pinata) |
| **Hosting** | Massa DeWeb |
| **Smart Contracts** | AssemblyScript |

## 📚 Documentation

- [DeWeb Deployment Guide](./DEWEB_DEPLOYMENT_GUIDE.md)
- [Massa Migration Guide](./MASSA_MIGRATION_GUIDE.md)
- [Massa Developer Guide](./MASSA_DEVELOPER_GUIDE.md)
- [Massa Deployment Instructions](./MASSA_DEPLOYMENT_INSTRUCTIONS.md)

## 🔗 Resources

- [Massa Network](https://massa.net)
- [Massa Documentation](https://docs.massa.net)
- [Massa DeWeb](https://docs.massa.net/docs/deweb/home)
- [Bearby Wallet](https://bearby.io)
- [Buildnet Faucet](https://buildnet.massa.net)
- [Massa Explorer](https://buildnet.massexplo.io)

## 📄 License

MIT License

---

<div align="center">
  
  **Status**: ✅ Live on Massa Buildnet
  
  **Hosting**: Massa DeWeb (Decentralized)
  
  Made with ❤️ for the Massa community
  
</div>
