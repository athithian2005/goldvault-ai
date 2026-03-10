import React, { useState } from 'react';
import {
    AlertTriangle, ShieldAlert, Activity, ShieldCheck,
    Zap, Search, Radar, Eye, ShieldX, Terminal,
    ChevronRight, Fingerprint
} from 'lucide-react';

export default function RiskAlerts() {
    const [riskProfile, setRiskProfile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [targetId, setTargetId] = useState("");
    const [fetchError, setFetchError] = useState("");

    const fetchRisk = async () => {
        if (!targetId) return;
        setLoading(true);
        setFetchError("");
        setRiskProfile(null);
        try {
            const res = await fetch(`/api/ai/loan-risk/${targetId}/`);
            if (res.ok) {
                const data = await res.json();
                setRiskProfile(data);
            } else {
                setFetchError("TARGET_NOT_FOUND");
            }
        } catch (err) {
            console.error(err);
            setFetchError("NETWORK_ERROR");
        } finally {
            setLoading(false);
        }
    };

    const isHighRisk = riskProfile?.risk_score > 60;

    return (
        <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in zoom-in-95 duration-700">

            {/* --- TOP HUD: DEFENSE STATUS --- */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
                <div>
                    <h1 className="text-5xl font-black text-white tracking-tighter flex items-center gap-4">
                        <Radar className="text-red-500 animate-pulse" size={40} />
                        RISK <span className="text-red-500">DEFENSE</span>
                    </h1>
                    <p className="text-gray-500 font-mono text-[10px] tracking-[0.3em] uppercase mt-2">Active_Shield // Neural_Fraud_Detection</p>
                </div>

                <div className="flex items-center gap-4">
                    <div className="bg-red-500/5 border border-red-500/20 px-4 py-2 rounded-xl">
                        <p className="text-[10px] text-red-500/60 font-mono uppercase">System_Threat_Level</p>
                        <p className="text-white font-black">STABLE_LOW</p>
                    </div>
                    <div className="bg-emerald-500/5 border border-emerald-500/20 px-4 py-2 rounded-xl">
                        <p className="text-[10px] text-emerald-500/60 font-mono uppercase">Scans_Today</p>
                        <p className="text-white font-black">12,402</p>
                    </div>
                </div>
            </div>

            {/* --- SCAN TARGET SELECTION --- */}
            <div className="bg-white/[0.02] border border-white/5 p-4 rounded-[2rem] flex flex-col md:flex-row gap-4 items-center">
                <div className="relative flex-1 group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600 group-focus-within:text-red-500 transition-colors" size={18} />
                    <input
                        type="text"
                        placeholder="INPUT_TARGET_UID..."
                        className="w-full bg-black/40 border border-white/5 rounded-xl py-3 pl-12 pr-4 text-white font-mono text-sm outline-none focus:border-red-500/50"
                        value={targetId}
                        onChange={(e) => setTargetId(e.target.value)}
                    />
                </div>
                <button
                    onClick={fetchRisk}
                    className="bg-red-600 hover:bg-red-500 text-white px-8 py-3 rounded-xl font-bold flex items-center gap-2 transition-all active:scale-95 shadow-lg shadow-red-600/20 text-sm tracking-widest uppercase">
                    <Fingerprint size={18} /> Run_Deep_Scan
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                {/* --- AI CORE ANALYSIS --- */}
                <div className="lg:col-span-2 relative">
                    <div className="absolute inset-0 bg-red-500/5 blur-[100px] rounded-full"></div>
                    <div className="relative glass-panel-dark bg-gray-950/40 border border-white/5 rounded-[3rem] p-8 md:p-12">

                        <div className="flex justify-between items-start mb-10">
                            <h2 className="text-xl font-bold text-white flex items-center gap-3">
                                <Terminal className="text-red-500" size={20} /> ANALYTICS_REPORT: #{targetId}
                            </h2>
                            <div className="flex items-center gap-2 text-xs font-mono text-gray-500">
                                <Activity size={14} className="text-red-500" /> LIVE_ENGINE_FEED
                            </div>
                        </div>

                        {loading ? (
                            <div className="py-24 text-center">
                                <div className="inline-block relative">
                                    <Zap className="text-red-500 animate-pulse" size={48} />
                                    <div className="absolute inset-0 bg-red-500 blur-2xl opacity-20"></div>
                                </div>
                                <p className="mt-6 text-gray-500 font-mono text-xs tracking-widest uppercase">Sequencing_Behavioral_Data...</p>
                            </div>
                        ) : fetchError ? (
                            <div className="py-24 text-center">
                                <ShieldX className="text-red-500 mx-auto" size={48} />
                                <p className="mt-6 text-red-500 font-mono text-xs tracking-widest uppercase">{fetchError}</p>
                            </div>
                        ) : riskProfile ? (
                            <div className="flex flex-col xl:flex-row items-center gap-12">
                                {/* Vector Risk Gauge */}
                                <div className="relative group/gauge cursor-default">
                                    <div className={`absolute inset-0 rounded-full blur-3xl transition-opacity duration-1000 ${isHighRisk ? 'bg-red-500/20' : 'bg-emerald-500/20'} opacity-50`}></div>
                                    <svg className="w-56 h-56 transform -rotate-90">
                                        <circle cx="112" cy="112" r="100" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-gray-900" />
                                        <circle cx="112" cy="112" r="100" stroke="currentColor" strokeWidth="12" fill="transparent"
                                            strokeDasharray={2 * Math.PI * 100}
                                            strokeDashoffset={2 * Math.PI * 100 * (1 - riskProfile.risk_score / 100)}
                                            strokeLinecap="round"
                                            className={`${isHighRisk ? 'text-red-500' : 'text-emerald-500'} transition-all duration-1000 ease-in-out drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]`}
                                        />
                                    </svg>
                                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                                        <span className="text-6xl font-black text-white tracking-tighter">{riskProfile.risk_score}</span>
                                        <span className="text-[10px] font-mono text-gray-500 tracking-[0.3em] uppercase">Score</span>
                                    </div>
                                </div>

                                {/* Metric Breakdown */}
                                <div className="flex-1 space-y-8 w-full">
                                    <div className="space-y-2">
                                        <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-lg border text-[10px] font-black tracking-widest uppercase ${isHighRisk ? 'bg-red-500/10 border-red-500/20 text-red-500' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'}`}>
                                            {isHighRisk ? <ShieldX size={12} /> : <ShieldCheck size={12} />}
                                            {riskProfile.risk_level} Protocol
                                        </div>
                                        <h3 className="text-2xl font-bold text-white tracking-tight">Predictive Behavior Summary</h3>
                                        <p className="text-gray-500 text-sm leading-relaxed">
                                            The neural engine identified <span className="text-white">anomaly clusters</span> in recent EMI cycles. Historical collateral liquidity suggests a <span className="text-red-400">{riskProfile.risk_score}% default correlation</span>.
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="p-4 bg-white/5 border border-white/5 rounded-2xl">
                                            <p className="text-[10px] text-gray-500 font-mono uppercase mb-1">Overdue_Instances</p>
                                            <p className="text-2xl font-black text-white">{riskProfile.overdue_count}</p>
                                        </div>
                                        <div className="p-4 bg-white/5 border border-white/5 rounded-2xl">
                                            <p className="text-[10px] text-gray-500 font-mono uppercase mb-1">Historical_LTV</p>
                                            <p className="text-2xl font-black text-white">74%</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : null}
                    </div>
                </div>

                {/* --- THREAT INTELLIGENCE FEED --- */}
                <div className="flex flex-col gap-6">
                    <div className="glass-panel-dark border border-white/5 rounded-[2.5rem] overflow-hidden flex flex-col h-full">
                        <div className="p-6 bg-white/[0.03] border-b border-white/5 flex items-center justify-between">
                            <h3 className="text-sm font-bold text-white flex items-center gap-2 uppercase tracking-widest">
                                <ShieldAlert className="text-red-500" size={16} /> Threat_Intel
                            </h3>
                            <div className="w-2 h-2 rounded-full bg-red-500 animate-ping"></div>
                        </div>

                        <div className="p-4 space-y-4 overflow-y-auto max-h-[500px]">
                            {[
                                { level: "CRITICAL", msg: "UID#1025 threshold breach: Initiate Liquidation.", time: "14m", color: "text-red-400", bg: "bg-red-500/10", border: "border-red-500/20" },
                                { level: "WARNING", msg: "Pattern Anomaly detected in Segment_A2.", time: "1h", color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20" },
                                { level: "SECURE", msg: "Model training v4.2 optimization complete.", time: "4h", color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20" },
                                { level: "ALERT", msg: "New high-value pledge detected for Scan.", time: "6h", color: "text-purple-400", bg: "bg-purple-500/10", border: "border-purple-500/20" },
                            ].map((alert, i) => (
                                <div key={i} className={`p-4 rounded-2xl border ${alert.bg} ${alert.border} group/alert hover:scale-[1.02] transition-all cursor-pointer`}>
                                    <div className="flex justify-between items-center mb-2">
                                        <span className={`text-[10px] font-black uppercase tracking-tighter ${alert.color}`}>{alert.level}</span>
                                        <span className="text-[10px] text-gray-600 font-mono">{alert.time} AGO</span>
                                    </div>
                                    <p className="text-xs text-gray-300 leading-tight mb-3 font-medium">{alert.msg}</p>
                                    <div className="flex items-center gap-1 text-[10px] font-mono text-gray-500 group-hover/alert:text-white transition-colors">
                                        OPEN_LOG <ChevronRight size={10} />
                                    </div>
                                </div>
                            ))}
                        </div>

                        <button className="m-4 p-4 rounded-2xl border border-dashed border-white/10 text-gray-600 text-[10px] font-mono uppercase tracking-[0.2em] hover:text-white hover:border-white/30 transition-all">
                            Review_All_Protocols
                        </button>
                    </div>
                </div>

            </div>
        </div>
    );
}
