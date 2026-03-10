import React, { useEffect, useState } from 'react';
import {
    Activity, TrendingUp, DollarSign, Archive, AlertTriangle, ShieldAlert,
    Wallet, Briefcase, RefreshCw, Layers
} from 'lucide-react';

const THEME = {
    blue: { bg: 'bg-blue-500/10', border: 'border-blue-500/20', text: 'text-blue-400', glow: 'shadow-blue-500/20' },
    emerald: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-400', glow: 'shadow-emerald-500/20' },
    amber: { bg: 'bg-amber-500/10', border: 'border-amber-500/20', text: 'text-amber-400', glow: 'shadow-amber-500/20' },
    purple: { bg: 'bg-purple-500/10', border: 'border-purple-500/20', text: 'text-purple-400', glow: 'shadow-purple-500/20' },
    rose: { bg: 'bg-rose-500/10', border: 'border-rose-500/20', text: 'text-rose-400', glow: 'shadow-rose-500/20' }
};

const MetricCard = ({ title, value, subtitle, icon, color }) => (
    <div className={`relative overflow-hidden bg-gray-950/60 backdrop-blur-xl border ${THEME[color].border} rounded-3xl p-6 transition-all duration-300 hover:shadow-lg ${THEME[color].glow}`}>
        <div className={`absolute -right-6 -top-6 w-24 h-24 rounded-full blur-2xl opacity-50 ${THEME[color].bg}`}></div>
        <div className="relative z-10">
            <div className="flex justify-between items-start mb-4">
                <div className={`p-3 rounded-2xl ${THEME[color].bg} ${THEME[color].text}`}>
                    {icon}
                </div>
            </div>
            <div>
                <h3 className="text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">{title}</h3>
                <p className="text-3xl font-bold text-white tracking-tight">{value}</p>
                {subtitle && <p className="text-gray-500 text-sm mt-2">{subtitle}</p>}
            </div>
        </div>
    </div>
);

export default function ExecutiveDashboard() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchDashboard = async () => {
        setLoading(true);
        setError(null);
        try {
            const token = localStorage.getItem('access_token');
            const res = await fetch('/api/dashboard/summary/', {
                headers: {
                    'Authorization': token ? `Bearer ${token}` : ''
                }
            });

            if (res.status === 401 || res.status === 403) {
                throw new Error("Access Denied. You must be an Admin or Staff to view telemetry.");
            }

            const json = await res.json();
            if (!json.success) throw new Error(json.error || "Failed to load dashboard");

            setData(json.data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboard();
    }, []);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-[70vh]">
                <RefreshCw className="animate-spin text-amber-500 mb-4" size={40} />
                <p className="text-gray-400 font-mono tracking-widest text-sm uppercase">Loading Financial Telemetry...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center h-[70vh]">
                <ShieldAlert className="text-rose-500 mb-4" size={48} />
                <h2 className="text-white text-xl font-bold mb-2">Security Override</h2>
                <p className="text-gray-400 text-sm">{error}</p>
                <button onClick={fetchDashboard} className="mt-6 px-6 py-2 bg-white/5 border border-white/10 rounded-xl text-gray-300 hover:bg-white/10 transition">
                    Retry Connection
                </button>
            </div>
        );
    }

    if (!data) return null;

    const formatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Header */}
            <div className="flex justify-between items-end border-b border-gray-800 pb-6">
                <div>
                    <h1 className="text-4xl font-black text-white tracking-tighter flex items-center gap-3">
                        <Activity className="text-amber-500" size={32} />
                        Executive Dashboard
                    </h1>
                    <p className="text-gray-500 font-mono text-xs uppercase tracking-[0.2em] mt-2">
                        Live Financial Overview & Risk Monitoring
                    </p>
                </div>
                <button onClick={fetchDashboard} className="flex items-center gap-2 px-4 py-2 bg-gray-900 border border-gray-800 rounded-xl text-gray-400 hover:bg-gray-800 hover:text-white transition">
                    <RefreshCw size={14} /> Refresh
                </button>
            </div>

            {/* Section 1: Live Financial Overview */}
            <section>
                <h2 className="text-lg font-bold text-gray-200 mb-4 flex items-center gap-2">
                    <Briefcase size={18} className="text-emerald-500" /> Portfolio Health
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
                    <MetricCard
                        title="Active Loans"
                        value={data.active_loans}
                        icon={<Layers size={22} />}
                        color="blue"
                    />
                    <MetricCard
                        title="Principal Outstanding"
                        value={formatter.format(data.principal_outstanding)}
                        icon={<DollarSign size={22} />}
                        color="emerald"
                    />
                    <MetricCard
                        title="Gold Vault Weight"
                        value={`${data.gold_weight_total.toFixed(2)} g`}
                        icon={<Archive size={22} />}
                        color="amber"
                    />
                </div>
            </section>

            {/* Section 2: Revenue & Cash Flow */}
            <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="xl:col-span-2 space-y-4">
                    <h2 className="text-lg font-bold text-gray-200 mb-2 flex items-center gap-2">
                        <TrendingUp size={18} className="text-purple-500" /> Revenue Stream (This Month)
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <MetricCard
                            title="Interest Collected"
                            value={formatter.format(data.interest_this_month)}
                            subtitle="Realized Revenue"
                            icon={<DollarSign size={22} />}
                            color="purple"
                        />
                        <MetricCard
                            title="Expected Interest"
                            value={formatter.format(data.expected_interest)}
                            subtitle="Projected Monthly Run-Rate"
                            icon={<TrendingUp size={22} />}
                            color="blue"
                        />
                    </div>
                </div>

                <div className="space-y-4">
                    <h2 className="text-lg font-bold text-gray-200 mb-2 flex items-center gap-2">
                        <Wallet size={18} className="text-rose-500" /> Daily Cash Counter
                    </h2>
                    <div className="bg-gray-950/60 border border-gray-800 rounded-3xl p-6 h-[calc(100%-2.5rem)] flex flex-col justify-center">
                        <div className="mb-6">
                            <p className="text-gray-400 text-xs font-semibold uppercase tracking-widest mb-1">Today's Cash IN</p>
                            <p className="text-2xl font-bold text-emerald-400">{formatter.format(data.cash_in_today)}</p>
                        </div>
                        <div className="mb-6">
                            <p className="text-gray-400 text-xs font-semibold uppercase tracking-widest mb-1">Today's Cash OUT</p>
                            <p className="text-2xl font-bold text-rose-400">{formatter.format(data.cash_out_today)}</p>
                        </div>
                        <div className="border-t border-gray-800 pt-4 mt-auto">
                            <p className="text-gray-500 text-xs font-semibold uppercase tracking-widest mb-1">Drawer Balance</p>
                            <p className="text-3xl font-black text-white">{formatter.format(data.cash_drawer_balance)}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Section 3: Risk Exposure */}
            <section>
                <div className="bg-rose-500/5 border border-rose-500/20 rounded-3xl p-6 flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <div className="p-4 bg-rose-500/10 rounded-2xl text-rose-400">
                            <AlertTriangle size={28} />
                        </div>
                        <div>
                            <h3 className="text-rose-400 font-bold text-lg">Risk Exposure</h3>
                            <p className="text-gray-400 text-sm">Loans marked as overdue requiring immediate action</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-4xl font-black text-rose-500">{data.overdue_loans}</p>
                        <p className="text-rose-400/60 uppercase tracking-widest text-[10px] font-bold mt-1">Overdue Accounts</p>
                    </div>
                </div>
            </section>
        </div>
    );
}
