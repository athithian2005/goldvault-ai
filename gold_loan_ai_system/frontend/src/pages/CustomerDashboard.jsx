import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    LogOut, CheckCircle, Clock, FileText, AlertCircle, RefreshCw,
    Layers, TrendingUp, Sparkles, IndianRupee, ShieldCheck,
    Zap, Cpu, Globe, ArrowUpRight, ChevronRight, Box
} from 'lucide-react';

const CustomerDashboard = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    const customerName = localStorage.getItem('customerName') || 'Authorized User';

    useEffect(() => {
        const fetchDashboard = async () => {
            const token = localStorage.getItem('customerToken');
            if (!token) {
                navigate('/customer/login');
                return;
            }

            try {
                const response = await fetch('/api/customer-loans/customer_dashboard/', {
                    headers: { 'X-Session-Token': token }
                });

                if (response.ok) {
                    const result = await response.json();
                    setData(result);
                } else {
                    localStorage.removeItem('customerToken');
                    navigate('/customer/login');
                }
            } catch {
                localStorage.removeItem('customerToken');
                navigate('/customer/login');
            } finally {
                setLoading(false);
            }
        };

        fetchDashboard();
    }, [navigate]);

    const handleLogout = () => {
        localStorage.removeItem('customerToken');
        localStorage.removeItem('customerName');
        navigate('/customer/login');
    };

    if (loading) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-[#030712]">
                <div className="relative">
                    <div className="absolute inset-0 bg-blue-500/20 blur-3xl rounded-full animate-pulse"></div>
                    <RefreshCw className="animate-spin text-blue-500 relative z-10" size={48} />
                </div>
                <p className="mt-6 text-blue-400/60 font-mono tracking-[0.3em] text-xs uppercase animate-pulse">Syncing Mainframe...</p>
            </div>
        );
    }

    const { active_loans, closed_loans, full_history } = data;
    const totalActiveValue = active_loans.reduce((sum, loan) => sum + parseFloat(loan.principal_amount), 0);

    return (
        <div className="min-h-screen bg-[#030712] text-gray-300 font-sans selection:bg-blue-500/30">
            {/* Ambient Background Grid */}
            <div className="fixed inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_50%_50%_at_50%_50%,#000_20%,transparent_100%)] pointer-events-none"></div>

            {/* --- HEADER --- */}
            <header className="sticky top-0 z-50 bg-[#030712]/80 backdrop-blur-md border-b border-white/5">
                <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <div className="relative">
                            <img
                                src={`https://ui-avatars.com/api/?name=${customerName}&background=0A2E6D&color=8BB4F8&bold=true`}
                                alt="Profile"
                                className="w-10 h-10 rounded-xl border border-blue-500/30 shadow-[0_0_15px_rgba(59,130,246,0.2)]"
                            />
                            <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 border-2 border-[#030712] rounded-full"></div>
                        </div>
                        <div>
                            <h1 className="text-white font-semibold tracking-tight leading-tight">Welcome, {customerName}</h1>
                            <div className="flex items-center gap-2 mt-0.5">
                                <span className="flex h-1.5 w-1.5 rounded-full bg-blue-500"></span>
                                <p className="text-[10px] font-mono text-blue-400/70 uppercase tracking-widest">Operator Level 1</p>
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="group flex items-center gap-2 text-xs font-mono text-gray-500 hover:text-white transition-all bg-white/5 px-4 py-2 rounded-lg border border-white/5 hover:border-red-500/50"
                    >
                        DISCONNECT <LogOut size={14} className="group-hover:translate-x-1 transition-transform" />
                    </button>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">

                {/* --- TOP STATS PANEL --- */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-6 rounded-3xl bg-gradient-to-br from-blue-600/10 to-transparent border border-blue-500/20 relative overflow-hidden group">
                        <Zap className="absolute -right-4 -bottom-4 w-24 h-24 text-blue-500/5 group-hover:text-blue-500/10 transition-colors" />
                        <p className="text-xs font-mono text-blue-400 uppercase tracking-widest mb-2">Portfolio Value</p>
                        <h3 className="text-3xl font-bold text-white tracking-tighter">₹{totalActiveValue.toLocaleString('en-IN')}</h3>
                        <div className="mt-4 flex items-center gap-2 text-green-400 text-[10px] font-mono">
                            <TrendingUp size={12} /> +2.4% SYSTEM_VALUATION
                        </div>
                    </div>

                    <div className="p-6 rounded-3xl bg-white/[0.02] border border-white/5 flex flex-col justify-center">
                        <p className="text-xs font-mono text-gray-500 uppercase tracking-widest mb-2">Active Nodes</p>
                        <h3 className="text-3xl font-bold text-white tracking-tighter">{active_loans.length} <span className="text-sm font-light text-gray-500 uppercase">Pledges</span></h3>
                    </div>

                    <div className="p-6 rounded-3xl bg-white/[0.02] border border-white/5 flex flex-col justify-center">
                        <p className="text-xs font-mono text-gray-500 uppercase tracking-widest mb-2">Mainframe Status</p>
                        <div className="flex items-center gap-3">
                            <div className="h-2 flex-1 bg-white/5 rounded-full overflow-hidden">
                                <div className="h-full bg-blue-500 w-[94%] animate-pulse"></div>
                            </div>
                            <span className="text-xs font-mono text-blue-400">94% SECURE</span>
                        </div>
                    </div>
                </div>

                {/* --- ACTIVE PLEDGES GRID --- */}
                <section>
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                            <Box size={20} className="text-blue-500" /> ACTIVE ASSETS
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {active_loans.length === 0 ? (
                            <div className="col-span-full border border-dashed border-white/10 rounded-3xl p-12 text-center">
                                <Layers size={40} className="mx-auto text-white/5 mb-4" />
                                <p className="text-gray-500 font-mono text-sm uppercase">No active neural links found.</p>
                            </div>
                        ) : (
                            active_loans.map(loan => (
                                <div key={loan.id} className="group relative bg-white/[0.03] border border-white/5 rounded-[2rem] p-6 transition-all hover:bg-white/[0.05] hover:border-blue-500/30 overflow-hidden">
                                    {/* Accent Blur */}
                                    <div className="absolute -top-10 -right-10 w-24 h-24 bg-blue-500/10 blur-2xl rounded-full group-hover:bg-blue-500/20 transition-colors"></div>

                                    <div className="flex justify-between items-start mb-6">
                                        <div>
                                            <p className="text-[10px] font-mono text-gray-500 uppercase mb-1">Node Ref</p>
                                            <h4 className="text-white font-mono font-bold tracking-wider">{loan.ticket_number}</h4>
                                        </div>
                                        <div className="px-3 py-1 bg-green-500/10 border border-green-500/20 text-green-400 text-[10px] font-mono rounded-full animate-pulse">
                                            LIVE
                                        </div>
                                    </div>

                                    <div className="mb-6">
                                        <p className="text-[10px] font-mono text-gray-500 uppercase mb-1">Principal Liquidity</p>
                                        <div className="flex items-baseline gap-1">
                                            <span className="text-2xl font-bold text-white tracking-tighter">₹{parseFloat(loan.principal_amount).toLocaleString('en-IN')}</span>
                                            <span className="text-xs text-blue-400 font-mono">@{loan.interest_rate_monthly}%</span>
                                        </div>
                                    </div>

                                    <div className="space-y-3 mb-6">
                                        <div className="flex justify-between text-xs border-b border-white/5 pb-2">
                                            <span className="text-gray-500">Initiated</span>
                                            <span className="text-gray-300 font-mono">{new Date(loan.starting_date).toLocaleDateString()}</span>
                                        </div>
                                        <div className="flex justify-between text-xs">
                                            <span className="text-gray-500">Projected Return</span>
                                            <span className="text-blue-400 font-bold">₹{parseFloat(loan.total_payable).toLocaleString('en-IN')}</span>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap gap-2 pt-4 border-t border-white/5">
                                        {loan.items?.map(item => (
                                            <span key={item.id} className="text-[9px] font-mono bg-white/5 border border-white/5 px-2 py-1 rounded text-gray-400 uppercase tracking-tighter">
                                                {item.gold_type} • {item.weight_gm}g
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </section>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* --- CONTRACT LOGS (TABLE) --- */}
                    <div className="lg:col-span-2 space-y-4">
                        <h2 className="text-lg font-semibold text-white flex items-center gap-2 px-1">
                            <FileText size={20} className="text-purple-500" /> HISTORICAL LOGS
                        </h2>
                        <div className="bg-white/[0.02] border border-white/5 rounded-3xl overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs font-mono">
                                    <thead className="bg-white/5 text-gray-500 uppercase tracking-widest border-b border-white/5">
                                        <tr>
                                            <th className="px-6 py-4 font-medium">Ticket</th>
                                            <th className="px-6 py-4 font-medium">Value</th>
                                            <th className="px-6 py-4 font-medium">Period</th>
                                            <th className="px-6 py-4 font-medium">Resolution</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                        {closed_loans.length === 0 ? (
                                            <tr><td colSpan="4" className="px-6 py-12 text-center text-gray-600 uppercase">No Archive Found</td></tr>
                                        ) : (
                                            closed_loans.map(loan => (
                                                <tr key={loan.id} className="hover:bg-white/[0.03] transition-colors group">
                                                    <td className="px-6 py-4 font-bold text-gray-300">{loan.ticket_number}</td>
                                                    <td className="px-6 py-4 text-white">₹{parseFloat(loan.principal_amount).toLocaleString('en-IN')}</td>
                                                    <td className="px-6 py-4 text-gray-500">
                                                        {new Date(loan.starting_date).toLocaleDateString('en-GB', { month: 'short', year: '2-digit' })}
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className="flex items-center gap-1.5 text-gray-400 group-hover:text-green-400 transition-colors">
                                                            <CheckCircle size={12} /> SETTLED
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    {/* --- TRANSACTION FEED --- */}
                    <div className="space-y-4">
                        <h2 className="text-lg font-semibold text-white flex items-center gap-2 px-1">
                            <Activity size={20} className="text-cyan-500" /> DATA FEED
                        </h2>
                        <div className="bg-white/[0.02] border border-white/5 rounded-3xl h-[400px] flex flex-col overflow-hidden">
                            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-4">
                                {full_history.flatMap(loan => loan.payments || []).length === 0 ? (
                                    <div className="h-full flex flex-col items-center justify-center opacity-20">
                                        <Cpu size={32} />
                                        <p className="text-[10px] mt-2 font-mono uppercase tracking-[0.2em]">Idle...</p>
                                    </div>
                                ) : (
                                    full_history.flatMap(loan => (loan.payments || []).map(payment => (
                                        <div key={payment.id} className="flex gap-4 p-3 rounded-2xl bg-white/[0.03] border border-white/5 hover:border-blue-500/20 transition-all">
                                            <div className={`mt-1 h-8 w-8 rounded-lg flex items-center justify-center text-[10px] font-bold ${payment.is_interest ? 'bg-purple-500/20 text-purple-400' : 'bg-blue-500/20 text-blue-400'}`}>
                                                {payment.is_interest ? 'INT' : 'PRN'}
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex justify-between items-start">
                                                    <p className="text-sm font-bold text-white">₹{parseFloat(payment.amount_paid).toLocaleString('en-IN')}</p>
                                                    <span className="text-[9px] text-gray-500 font-mono uppercase tracking-tighter">{payment.payment_mode}</span>
                                                </div>
                                                <p className="text-[10px] text-gray-500 font-mono mt-1">LOG: {payment.payment_date}</p>
                                            </div>
                                        </div>
                                    )))
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            <style jsx>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: rgba(255, 255, 255, 0.1);
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: rgba(59, 130, 246, 0.5);
                }
            `}</style>
        </div>
    );
};

export default CustomerDashboard;

const Activity = (props) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2" /></svg>
);
