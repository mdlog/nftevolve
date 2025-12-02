/**
 * App.jsx for Massa Network
 * 
 * This is the main App component configured for Massa Network.
 * To use: rename this file to App.jsx (backup original first)
 * 
 * Changes from Polygon version:
 * - Uses MassaWeb3Provider instead of RainbowWeb3Provider
 * - Uses NavbarMassa instead of NavbarRainbow
 */

import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { MassaWeb3Provider } from './context/MassaWeb3Context';
import { ToastProvider } from './components/TransactionToast';
import NavbarMassa from './components/NavbarMassa';
import Footer from './components/Footer';

// Massa-specific pages
import HomeMassa from './pages/HomeMassa';
import MintMassa from './pages/MintMassa';
import MyNFTsMassa from './pages/MyNFTsMassa';
import StakingMassa from './pages/StakingMassa';
import MarketplaceMassa from './pages/MarketplaceMassa';
import NFTDetailMassa from './pages/NFTDetailMassa';

// Placeholder for pages not yet migrated
function ComingSoon({ title }) {
    return (
        <div className="min-h-[60vh] flex items-center justify-center">
            <div className="text-center">
                <div className="text-6xl mb-4">🚧</div>
                <h2 className="text-2xl font-bold mb-2">{title}</h2>
                <p className="text-slate-400">Coming soon to Massa Network</p>
            </div>
        </div>
    );
}

function App() {
    return (
        <MassaWeb3Provider>
            <ToastProvider>
                <Router>
                    <div className="min-h-screen flex flex-col">
                        <NavbarMassa />
                        <main className="flex-1">
                            <Routes>
                                <Route path="/" element={<HomeMassa />} />
                                <Route path="/mint" element={<MintMassa />} />
                                <Route path="/explore" element={<MarketplaceMassa />} />
                                <Route path="/my-nfts" element={<MyNFTsMassa />} />
                                <Route path="/nft/:id" element={<NFTDetailMassa />} />
                                <Route path="/breeding" element={<ComingSoon title="Breeding Lab" />} />
                                <Route path="/staking" element={<StakingMassa />} />
                                <Route path="/profile" element={<ComingSoon title="Profile" />} />
                            </Routes>
                        </main>
                        <Footer />
                    </div>
                </Router>
            </ToastProvider>
        </MassaWeb3Provider>
    );
}

export default App;
