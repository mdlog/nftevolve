#!/bin/bash

# ============================================
# EvoNFT Migration Script: Polygon → Massa
# ============================================

echo "🚀 EvoNFT Migration to Massa Network"
echo "======================================"
echo ""

# Check if we're in the right directory
if [ ! -d "evonft-contracts" ] || [ ! -d "evonft-app" ]; then
    echo "❌ Error: Run this script from the project root directory"
    exit 1
fi

# Step 1: Setup environment files
echo "📋 Step 1: Setting up environment files..."

if [ ! -f "evonft-contracts/.env" ]; then
    cp evonft-contracts/.env.massa.example evonft-contracts/.env
    echo "   ✅ Created evonft-contracts/.env"
    echo "   ⚠️  Please edit and add your MASSA_PRIVATE_KEY"
fi

if [ ! -f "evonft-app/.env" ]; then
    cp evonft-app/.env.massa.example evonft-app/.env
    echo "   ✅ Created evonft-app/.env"
fi

if [ ! -f "evonft-ai-engine/.env" ]; then
    cp evonft-ai-engine/.env.massa.example evonft-ai-engine/.env
    echo "   ✅ Created evonft-ai-engine/.env"
fi

echo ""

# Step 2: Install dependencies
echo "📦 Step 2: Installing dependencies..."

cd evonft-contracts
npm install
cd ..

cd evonft-app
npm install
cd ..

cd evonft-ai-engine
npm install
cd ..

echo "   ✅ Dependencies installed"
echo ""

# Step 3: Compile contracts
echo "🔨 Step 3: Compiling smart contracts..."

cd evonft-contracts
cp hardhat.config.massa.js hardhat.config.js
npx hardhat compile
cd ..

echo "   ✅ Contracts compiled"
echo ""

# Step 4: Instructions for deployment
echo "📝 Step 4: Next steps..."
echo ""
echo "   1. Edit evonft-contracts/.env and add your MASSA_PRIVATE_KEY"
echo "   2. Get test MAS from https://buildnet.massa.net"
echo "   3. Deploy contracts:"
echo "      cd evonft-contracts"
echo "      npx hardhat run scripts/deployToMassa.js --network massaBuildnet"
echo ""
echo "   4. Copy contract addresses to evonft-app/.env"
echo "   5. Switch frontend to Massa:"
echo "      cd evonft-app"
echo "      cp src/App.massa.jsx src/App.jsx"
echo ""
echo "   6. Start the app:"
echo "      npm run dev"
echo ""
echo "🎉 Migration preparation complete!"
