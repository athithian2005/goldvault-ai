import React, { useEffect, useState } from 'react';
import {
    TrendingUp, Activity, IndianRupee, PieChart,
    Info, Zap, Target, ArrowUpRight, ShieldCheck,
    RefreshCw, BarChart
} from 'lucide-react';

export default function ProfitForecast() {
    const [forecast, setForecast] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchForecast = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await fetch('/api/ai/profit-forecast/');
            if (!res.ok) {
                throw new Error(`Server returned status ${res.status}`);
            }
            const responseData = await res.json();

            if (!responseData.success || !responseData.data) {
                throw new Error(responseData.error || "Forecast engine failure");
            }

            const payload = responseData.data;

            // Strict Schema Validation
            if (
                !payload ||
                typeof payload.net_expected_profit !== "number" ||
                typeof payload.customer_interest_revenue !== "number"
            ) {
                throw new Error("Invalid forecast payload constraint (Server format mismatch).");
            }

            setForecast(payload);
        } catch (err) {
            console.error("Forecast Error:", err);
            setError(err.message || "Failed to sync with AI Control Node");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchForecast();
    }, []);

    return (
        <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in zoom-in-95 duration-700">

            {/* --- TOP HUD --- */}
            <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-6">
                <div className="relative">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-2xl shadow-[0_0_20px_rgba(168,85,247,0.15)]">
                            <TrendingUp className="text-purple-400" size={32} />
                        </div>
                        <div>
                            <h1 className="text-4xl font-black text-white tracking-tighter uppercase">
                                Yield <span className="text-purple-500">Forecaster</span>
                            </h1>
                            <p className="text-gray-500 font-mono text-[10px] tracking-[0.3em] uppercase">AI_MODEL_BETA // MARGIN_ANALYSIS_V2</p>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <div className="px-4 py-2 bg-gray-900/50 border border-white/5 rounded-xl text-[10px] font-mono text-gray-400">
                        LATENCY: <span className="text-purple-400">12ms</span>
                    </div>
                    <button onClick={fetchForecast} disabled={loading} className="bg-purple-600 hover:bg-purple-500 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 transition-all active:scale-95 shadow-lg shadow-purple-600/20 disabled:animate-pulse disabled:opacity-75">
                        <RefreshCw size={18} className={loading ? "animate-spin" : ""} /> RE-RUN_SIMULATION
                    </button>
                </div>
            </div>

            {/* --- MAIN ENGINE PANEL --- */}
            <div className="relative group overflow-hidden bg-[#0a0a10] border border-white/5 rounded-[3rem] p-1 shadow-2xl">
                {/* Background Decor */}
                <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-purple-600/5 blur-[120px] rounded-full -mr-48 -mt-48 transition-opacity group-hover:opacity-20"></div>

                <div className="relative bg-[#0d0d16] rounded-[2.8rem] p-8 md:p-12 border border-white/5 overflow-hidden">

                    {loading ? (
                        <div className="py-24 flex flex-col items-center">
                            <div className="relative">
                                <Activity className="text-purple-500 animate-pulse" size={64} />
                                <div className="absolute inset-0 bg-purple-500 blur-2xl opacity-20 animate-pulse"></div>
                            </div>
                            <p className="mt-8 text-gray-500 font-mono text-xs tracking-[0.4em] uppercase">Processing_Forward_Yields...</p>
                        </div>
                    ) : error ? (
                        <div className="py-20 text-center flex flex-col items-center justify-center">
                            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl mb-4 text-red-500">
                                <Activity size={32} />
                            </div>
                            <p className="text-red-400 font-mono text-sm tracking-widest uppercase mb-2">[!] Sync_Error: System Failure</p>
                            <p className="text-gray-500 text-xs max-w-sm">{error}</p>
                            <button onClick={fetchForecast} className="mt-6 px-4 py-2 border border-white/10 hover:bg-white/5 rounded-xl text-gray-400 text-xs font-mono transition-colors">
                                RETRY_CONNECTION
                            </button>
                        </div>
                    ) : forecast ? (
                        <div className="grid grid-cols-1 lg:grid-cols-5 gap-12 items-center">

                            {/* Visual Liquid Gauge (2 cols) */}
                            <div className="lg:col-span-2 space-y-8">
                                <div className="relative w-64 h-64 mx-auto">
                                    {/* Circle Gauge */}
                                    <div className="absolute inset-0 border-[12px] border-white/5 rounded-full"></div>
                                    <div className="absolute inset-0 border-[12px] border-purple-500 border-t-transparent border-l-transparent rounded-full rotate-[45deg] shadow-[0_0_20px_rgba(168,85,247,0.3)]"></div>

                                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                                        <Zap className="text-purple-400 mb-2" size={24} />
                                        <span className="text-5xl font-black text-white tracking-tighter">{forecast.confidence_score || 0}%</span>
                                        <span className="text-[10px] text-gray-500 font-mono uppercase tracking-widest">Confidence</span>
                                    </div>
                                </div>

                                <div className="text-center space-y-2">
                                    <h2 className="text-gray-400 text-sm font-mono tracking-widest uppercase">Expected_30D_Trajectory</h2>
                                    <div className="flex items-center justify-center gap-2 text-white">
                                        <IndianRupee className="text-purple-500" size={32} />
                                        <span className="text-6xl font-black tracking-tighter animate-shimmer bg-gradient-to-r from-white via-purple-200 to-white bg-[length:200%_auto] bg-clip-text text-transparent">
                                            {forecast.net_expected_profit.toLocaleString()}
                                        </span>
                                    </div>
                                    <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-emerald-400 text-xs font-bold uppercase tracking-widest">
                                        <ArrowUpRight size={14} /> {forecast.status}
                                    </div>
                                </div>
                            </div>

                            {/* Data Breakdown (3 cols) */}
                            <div className="lg:col-span-3 space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="p-6 bg-white/[0.02] border border-white/5 rounded-3xl hover:bg-white/[0.04] transition-colors">
                                        <div className="flex items-center justify-between mb-4">
                                            <div className="p-2 bg-emerald-500/10 rounded-xl text-emerald-400">
                                                <Target size={20} />
                                            </div>
                                            <span className="text-[10px] font-mono text-gray-500">+8.2%</span>
                                        </div>
                                        <p className="text-xs text-gray-500 font-mono uppercase tracking-widest mb-1">Inbound Interest</p>
                                        <p className="text-2xl font-bold text-white">₹{parseFloat(forecast.customer_interest_revenue).toLocaleString()}</p>
                                    </div>

                                    <div className="p-6 bg-white/[0.02] border border-white/5 rounded-3xl hover:bg-white/[0.04] transition-colors">
                                        <div className="flex items-center justify-between mb-4">
                                            <div className="p-2 bg-red-500/10 rounded-xl text-red-400">
                                                <ShieldCheck size={20} />
                                            </div>
                                            <span className="text-[10px] font-mono text-gray-500">-2.1%</span>
                                        </div>
                                        <p className="text-xs text-gray-500 font-mono uppercase tracking-widest mb-1">Overhead_Cost</p>
                                        <p className="text-2xl font-bold text-white">₹{parseFloat(forecast.society_interest_liability).toLocaleString()}</p>
                                    </div>
                                </div>

                                <div className="p-8 bg-purple-500/5 border border-purple-500/10 rounded-3xl relative overflow-hidden group/info">
                                    <div className="absolute top-0 right-0 p-4">
                                        <Info className="text-purple-500/40 group-hover/info:text-purple-500 transition-colors" size={20} />
                                    </div>
                                    <h4 className="text-white font-bold mb-3 flex items-center gap-2">
                                        <BarChart size={18} className="text-purple-400" />
                                        Model_Insights
                                    </h4>
                                    <p className="text-gray-400 text-sm leading-relaxed font-light">
                                        Recommendation: <span className="text-white font-medium">{forecast.recommendation || 'N/A'}</span>
                                    </p>
                                    <div className="grid grid-cols-3 gap-3 mt-4 text-xs">
                                        <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-center">
                                            <p className="text-gray-500">3M</p>
                                            <p className="text-white font-bold">₹{Number(forecast.projection_3m || 0).toLocaleString()}</p>
                                        </div>
                                        <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-center">
                                            <p className="text-gray-500">6M</p>
                                            <p className="text-white font-bold">₹{Number(forecast.projection_6m || 0).toLocaleString()}</p>
                                        </div>
                                        <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-center">
                                            <p className="text-gray-500">12M</p>
                                            <p className="text-white font-bold">₹{Number(forecast.projection_12m || 0).toLocaleString()}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="py-20 text-center text-gray-500 font-mono text-sm uppercase tracking-widest">
                            [!] Sync_Error: Could not reach AI Control Node.
                        </div>
                    )}
                </div>
            </div>

            {/* --- MACRO TREND CHIPS --- */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {['Liquidity: HIGH', 'Default_Risk: 0.02%', 'Purity_Avg: 22k', 'Node_Status: ENCRYPTED'].map((text, i) => (
                    <div key={i} className="py-3 px-6 bg-white/[0.02] border border-white/5 rounded-2xl flex items-center justify-center">
                        <span className="text-[10px] font-mono text-gray-600 uppercase tracking-[0.2em]">{text}</span>
                    </div>
                ))}
            </div>

            <style jsx>{`
                @keyframes shimmer {
                    to { background-position: 200% center; }
                }
                .animate-shimmer {
                    animation: shimmer 3s linear infinite;
                }
            `}</style>
        </div>
    );
}
