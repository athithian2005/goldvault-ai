import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    LayoutDashboard, Users, CreditCard, TrendingUp,
    RefreshCw, IndianRupee, Activity, Zap,
    ShieldCheck, ArrowUpRight, BarChart3, Globe
} from 'lucide-react';

// --- THEME CONSTANTS ---
const THEME = {
    blue: { bg: 'bg-blue-500/10', border: 'border-blue-500/20', text: 'text-blue-400', glow: 'shadow-blue-500/20' },
    emerald: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-400', glow: 'shadow-emerald-500/20' },
    amber: { bg: 'bg-amber-500/10', border: 'border-amber-500/20', text: 'text-amber-400', glow: 'shadow-amber-500/20' },
    purple: { bg: 'bg-purple-500/10', border: 'border-purple-500/20', text: 'text-purple-400', glow: 'shadow-purple-500/20' },
};

const StatCard = ({ title, value, icon, color }) => (
    <div className={`relative group overflow-hidden bg-gray-950/50 backdrop-blur-xl border ${THEME[color].border} rounded-[2rem] p-6 transition-all duration-500 hover:-translate-y-1`}>
        <div className={`absolute -top-10 -right-10 w-32 h-32 ${THEME[color].bg} rounded-full blur-[60px] group-hover:blur-[40px] transition-all`}></div>

        <div className="relative z-10 flex flex-col gap-4">
            <div className={`w-12 h-12 rounded-2xl ${THEME[color].bg} ${THEME[color].border} border flex items-center justify-center ${THEME[color].text}`}>
                {icon}
            </div>
            <div>
                <h3 className="text-gray-500 text-[10px] font-mono tracking-[0.2em] uppercase mb-1">{title}</h3>
                <div className="flex items-baseline gap-2">
                    <p className="text-3xl font-black text-white tracking-tighter">{value}</p>
                    <span className="text-emerald-400 text-xs font-bold flex items-center bg-emerald-500/10 px-1.5 py-0.5 rounded-md">
                        <ArrowUpRight size={12} /> 12%
                    </span>
                </div>
            </div>
        </div>
    </div>
);

const buildProjectionSeries = (forecast) => {
    const monthly = Number(forecast?.net_expected_profit || 0);
    const m3 = Number(forecast?.projection_3m ?? monthly * 3);
    const m6 = Number(forecast?.projection_6m ?? monthly * 6);
    const m12 = Number(forecast?.projection_12m ?? monthly * 12);
    return [
        { label: '1M', value: monthly },
        { label: '3M', value: m3 },
        { label: '6M', value: m6 },
        { label: '12M', value: m12 },
    ];
};

const ProjectionChart = ({ forecast }) => {
    const series = buildProjectionSeries(forecast);
    const maxVal = Math.max(...series.map(s => s.value), 1);
    const minVal = Math.min(...series.map(s => s.value), 0);
    const range = Math.max(maxVal - minVal, 1);

    const width = 520;
    const height = 230;
    const padding = 24;
    const xStep = (width - padding * 2) / (series.length - 1);

    const points = series.map((s, i) => {
        const x = padding + i * xStep;
        const y = height - padding - ((s.value - minVal) / range) * (height - padding * 2);
        return { ...s, x, y };
    });

    const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    const areaPath = `${linePath} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`;

    return (
        <div className="w-full overflow-x-auto">
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[460px] h-64">
                <defs>
                    <linearGradient id="profitArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="rgba(99,102,241,0.45)" />
                        <stop offset="100%" stopColor="rgba(99,102,241,0.03)" />
                    </linearGradient>
                </defs>

                <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
                <path d={areaPath} fill="url(#profitArea)" />
                <path d={linePath} fill="none" stroke="#818cf8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

                {points.map((p) => (
                    <g key={p.label}>
                        <circle cx={p.x} cy={p.y} r="5" fill="#a5b4fc" />
                        <text x={p.x} y={height - 6} textAnchor="middle" fill="#9ca3af" fontSize="10">{p.label}</text>
                        <text x={p.x} y={p.y - 10} textAnchor="middle" fill="#ffffff" fontSize="10">
                            {new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(p.value)}
                        </text>
                    </g>
                ))}
            </svg>
        </div>
    );
};

export default function Dashboard() {
    const [stats, setStats] = useState({
        customers: 0,
        loans: 0,
        forecast: null,
        marketDelta: 0,
        marketTrend: 'NEUTRAL'
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                // Simulating API calls with realistic fallbacks
                const [custRes, loanRes, healthRes, forecastRes] = await Promise.all([
                    fetch('/api/customers/'),
                    fetch('/api/customer-loans/'),
                    fetch('/api/ai/business-health/'),
                    fetch('/api/ai/profit-forecast/')
                ]);

                const customers = custRes.ok ? await custRes.json() : [];
                const loans = loanRes.ok ? await loanRes.json() : [];
                const health = healthRes.ok ? await healthRes.json() : { health_score: 95 };
                const forecastResBody = forecastRes.ok ? await forecastRes.json() : { success: false, data: null };
                const forecastData = forecastResBody?.data ?? {};
                const totalPrincipal = Number(forecastData?.total_active_principal || 0);
                const netProfit = Number(forecastData?.net_expected_profit || 0);
                const rawDelta = totalPrincipal > 0 ? (netProfit / totalPrincipal) * 100 : 0;
                const marketDelta = Number.isFinite(rawDelta) ? rawDelta : 0;
                const marketTrend = marketDelta > 0 ? 'BULLISH' : marketDelta < 0 ? 'BEARISH' : 'NEUTRAL';

                setStats({
                    customers: Array.isArray(customers) ? customers.length : 0,
                    loans: Array.isArray(loans) ? loans.filter(l => l.status === 'ACTIVE').length : 0,
                    healthScore: health.health_score,
                    forecast: forecastData,
                    marketDelta,
                    marketTrend
                });
            } catch (err) {
                console.error("Dashboard api error", err);
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh]">
                <div className="relative">
                    <RefreshCw className="animate-spin text-indigo-500" size={48} />
                    <div className="absolute inset-0 blur-xl bg-indigo-500/20 animate-pulse"></div>
                </div>
                <p className="text-gray-500 font-mono text-xs tracking-widest uppercase mt-6">Synchronizing_Intelligence_Core...</p>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-1000">

            {/* --- TOP HUD --- */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                    <h1 className="text-5xl font-black text-white tracking-tighter flex items-center gap-4">
                        <Zap className="text-indigo-500 fill-indigo-500/20" size={40} />
                        CORE <span className="text-indigo-500">CONTROL</span>
                    </h1>
                    <p className="text-gray-500 font-mono text-[10px] tracking-[0.3em] uppercase mt-2">Neural Link Operational // v9.4 Stable</p>
                </div>

                <div className="flex items-center gap-3 bg-white/[0.03] border border-white/5 p-2 rounded-2xl backdrop-blur-md">
                    <div className="flex -space-x-2">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="w-8 h-8 rounded-full border-2 border-gray-900 bg-gray-800 flex items-center justify-center text-[10px] font-bold text-gray-400">
                                S{i}
                            </div>
                        ))}
                    </div>
                    <div className="h-8 w-[1px] bg-white/10 mx-2"></div>
                    <div className="pr-4">
                        <p className="text-[10px] text-gray-500 font-mono uppercase tracking-tighter">Active Staff</p>
                        <p className="text-white text-xs font-bold">4 Nodes Online</p>
                    </div>
                </div>
            </div>

            {/* --- STAT GRID --- */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard title="Total Registered" value={stats.customers} icon={<Users size={24} />} color="blue" />
                <StatCard title="Active Vaults" value={stats.loans} icon={<CreditCard size={24} />} color="emerald" />
                <StatCard title="Expected Yield" value={`₹${stats.forecast?.net_expected_profit || '0'}`} icon={<IndianRupee size={24} />} color="amber" />
                <StatCard title="Finance Health Score" value={`${stats.healthScore || 0}/100`} icon={<ShieldCheck size={24} />} color="purple" />
            </div>

            {/* --- MAIN ANALYTICS SECTION --- */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                {/* AI Forecasting Visualizer */}
                <div className="lg:col-span-2 bg-white/[0.02] border border-white/5 rounded-[2.5rem] p-8 relative overflow-hidden group">
                    <div className="flex justify-between items-start mb-12">
                        <div>
                            <h3 className="text-xl font-bold text-white flex items-center gap-2">
                                <BarChart3 className="text-indigo-400" size={20} /> Profit Trajectory
                            </h3>
                            <p className="text-gray-500 text-xs font-mono mt-1 uppercase tracking-widest">AI_MODEL_PREDICTION_BETA</p>
                        </div>
                        <select className="bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-xs text-gray-400 outline-none">
                            <option>Q3 FISCAL</option>
                            <option>ANNUAL_FORECAST</option>
                        </select>
                    </div>

                    <ProjectionChart forecast={stats.forecast} />
                </div>

                {/* Live Activity Feed */}
                <div className="bg-white/[0.02] border border-white/5 rounded-[2.5rem] p-8">
                    <h3 className="text-xl font-bold text-white flex items-center gap-2 mb-8">
                        <Activity className="text-emerald-400" size={20} /> Neural Feed
                    </h3>
                    <div className="space-y-6">
                        {[
                            { msg: "New Ticket TKT-492 Issued", time: "2m ago", icon: <Zap size={14} />, color: "text-amber-400" },
                            { msg: "Node #104 Purity Verified", time: "14m ago", icon: <ShieldCheck size={14} />, color: "text-emerald-400" },
                            { msg: "Vault Entry: Alexander P.", time: "1h ago", icon: <Users size={14} />, color: "text-blue-400" },
                            { msg: "Daily Backup Synchronized", time: "3h ago", icon: <Globe size={14} />, color: "text-purple-400" },
                        ].map((log, i) => (
                            <div key={i} className="flex gap-4 items-start">
                                <div className={`mt-1 p-1.5 rounded-lg bg-white/5 ${log.color}`}>
                                    {log.icon}
                                </div>
                                <div>
                                    <p className="text-white text-sm font-medium leading-tight">{log.msg}</p>
                                    <p className="text-[10px] text-gray-600 font-mono uppercase mt-1">{log.time}</p>
                                </div>
                            </div>
                        ))}
                    </div>

                    <Link
                        to="/audit-logs"
                        className="block text-center w-full mt-10 py-3 rounded-2xl bg-white/5 border border-white/5 text-gray-500 text-[10px] font-mono tracking-widest uppercase hover:bg-white/10 transition-all"
                    >
                        View_All_Logs
                    </Link>
                </div>
            </div>

            {/* --- FOOTER INTEL --- */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 border-t border-white/5">
                <div className="flex items-center gap-4 px-6 py-4 bg-indigo-500/5 rounded-3xl border border-indigo-500/10">
                    <div className="p-3 bg-indigo-500/20 rounded-2xl text-indigo-400">
                        <TrendingUp size={20} />
                    </div>
                    <div>
                        <p className="text-xs text-indigo-300 font-bold uppercase tracking-tighter">Market Delta</p>
                        <p className="text-gray-500 text-[10px] font-mono">
                            {stats.marketDelta >= 0 ? '+' : ''}{stats.marketDelta.toFixed(2)}% {stats.marketTrend}
                        </p>
                    </div>
                </div>
                {/* Additional intel cards can go here */}
            </div>
        </div>
    );
}
