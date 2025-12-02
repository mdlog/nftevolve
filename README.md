<div align="center">
  <img src="evoNFT-logo.png" alt="EvoNFT Logo" width="200"/>
  
  # 🎮 EvoNFT - Evolving Digital Companions
  
  [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
  [![Network](https://img.shields.io/badge/Network-Massa%20Buildnet-00D4AA)](https://buildnet.massa.net)
  [![DeWeb](https://img.shields.io/badge/Hosting-DeWeb-purple)](https://docs.massa.net/docs/deweb/home)
</div>

---

## ✨ Overview

EvoNFT is an NFT platform running on **Massa Network** with evolution, staking, and marketplace features. The frontend is hosted decentrally using **Massa DeWeb**.

## 🌐 Network Info

| Property | Value |
|----------|-------|
| **Network** | Massa Buildnet |
| **Chain ID** | 77658366 |
| **Native Token** | MAS |
| **RPC URL** | https://buildnet.massa.net/api/v2 |
| **Explorer** | https://buildnet.massexplo.io |
| **Faucet** | https://buildnet.massa.net |

## ✅ Working Features (On-Chain)

| Feature | Status | Description |
|---------|--------|-------------|
| 🎨 **Mint NFT** | ✅ | Create new NFT with IPFS metadata |
| 📊 **Staking** | ✅ | Stake NFT to earn XP & MAS rewards |
| 🎁 **Claim Rewards** | ✅ | Claim XP and MAS from staking |
| 📤 **Unstake** | ✅ | Withdraw NFT from staking pool |
| 💰 **List for Sale** | ✅ | Sell NFT on marketplace |
| 🛒 **Buy NFT** | ✅ | Buy NFT from marketplace |
| ❌ **Cancel Listing** | ✅ | Cancel NFT sale |
| 🔍 **Explore NFTs** | ✅ | View all minted NFTs |
| 👛 **My Collection** | ✅ | View owned NFTs |
| 🍖 **Feed** | ✅ | Feed NFT to gain XP |
| � **Ttrain** | ✅ | Train NFT to boost stats |

## 🚧 Coming Soon

| Feature | Status |
|---------|--------|
| 🧬 Breeding | Contract deployed, frontend in progress |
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

> 💡 **Recommended**: Install [Bearby Wallet](https://bearby.io) for the best experience on Massa Network.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Bearby Wallet
- Test MAS from [Buildnet Faucet](https://buildnet.massa.net)

### Development
```bash
# Clone repository
git clone https://github.com/mdlog/nftevolve.git
cd nftevolve/evonft-app

# Install dependencies
npm install

# Start development server
npm run dev
```

Visit `http://localhost:3021`

### Build for DeWeb
```bash
# Build for Massa DeWeb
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
│   ├── dist-deweb/          # Build output for DeWeb
│   └── vite.config.deweb.js # Config for DeWeb build
├── evonft-contracts/        # Smart contracts
│   └── massa-sc/            # AssemblyScript contracts for Massa
├── evonft-ai-engine/        # AI backend for metadata generation
└── docs/                    # Documentation
    ├── DEWEB_DEPLOYMENT_GUIDE.md
    ├── MASSA_MIGRATION_GUIDE.md
    └── MASSA_DEVELOPER_GUIDE.md
```

## 🌐 Deploy to DeWeb

Frontend can be hosted decentrally on Massa DeWeb:

```bash
cd evonft-app

# 1. Build
npm run build:deweb

# 2. Upload to DeWeb
npx @massalabs/deweb-cli upload ./dist-deweb \
  --node_url https://buildnet.massa.net/api/v2
```

See [DEWEB_DEPLOYMENT_GUIDE.md](./DEWEB_DEPLOYMENT_GUIDE.md) for complete guide.

## 💎 Staking System

### Rewards
- **Base**: 50 XP + 0.01 MAS per day

### Tier Bonuses

| Tier | Duration | Bonus |
|------|----------|-------|
| � Bironze | 0-7 days | 0% |
| � Sildver | 8-30 days | +20% |
| 🥇 Gold | 31-89 days | +50% |
| 💎 Diamond | 90+ days | +100% |

## 🛒 Marketplace

- **Platform Fee**: 2.5%
- **Currency**: MAS
- **Features**: List, Buy, Cancel listing

## 💰 Action Costs

| Action | Cost |
|--------|------|
| Mint NFT | 0.1 MAS |
| Feed | 0.01 MAS |
| Train | 0.02 MAS |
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
