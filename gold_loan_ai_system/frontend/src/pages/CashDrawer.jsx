import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { DollarSign, Lock, Unlock, CheckCircle, AlertCircle, TrendingUp, TrendingDown } from 'lucide-react';

export default function CashDrawer() {
    const [drawerData, setDrawerData] = useState(null);
    const [openingBalance, setOpeningBalance] = useState('');
    const [closingBalance, setClosingBalance] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);

    useEffect(() => {
        fetchTodayDrawer();
    }, []);

    const fetchTodayDrawer = async () => {
        try {
            setLoading(true);
            const res = await axios.get('/api/cash-drawer/');

            // Get the most recent drawer for today (assuming API returns descending order)
            if (res.data && res.data.length > 0) {
                // Checking if the drawer date is today
                const todayStr = new Date().toISOString().split('T')[0];
                const activeDrawer = res.data.find(d => d.date === todayStr);
                setDrawerData(activeDrawer || null);
            } else {
                setDrawerData(null);
            }
        } catch {
            setError('Failed to load Cash Drawer status.');
        } finally {
            setLoading(false);
        }
    };

    const handleOpenDrawer = async (e) => {
        e.preventDefault();
        if (!openingBalance) return;

        try {
            const res = await axios.post('/api/cash-drawer/open_drawer/', {
                opening_balance: parseFloat(openingBalance),
            });
            setDrawerData(res.data);
            setSuccess('Drawer opened successfully!');
            setTimeout(() => setSuccess(null), 3000);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to open drawer.');
            setTimeout(() => setError(null), 3000);
        }
    };

    const handleCloseDrawer = async (e) => {
        e.preventDefault();
        if (!drawerData || !closingBalance) return;

        try {
            await axios.post(`/api/cash-drawer/${drawerData.id}/close_drawer/`, {
                actual_cash_counted: parseFloat(closingBalance),
            });
            fetchTodayDrawer();
            setSuccess('Drawer End-of-Day closed successfully!');
            setClosingBalance('');
            setTimeout(() => setSuccess(null), 3000);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to close drawer.');
            setTimeout(() => setError(null), 3000);
        }
    };

    if (loading) return <div className="p-8 text-yellow-500 flex justify-center"><div className="w-8 h-8 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin"></div></div>;

    return (
        <div className="space-y-6 max-w-4xl mx-auto">
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
                        <DollarSign className="text-yellow-500" size={32} /> Cash Management (EOD)
                    </h1>
                    <p className="text-gray-400 mt-2">Reconcile physical till counts against the Master Ledger.</p>
                </div>
            </div>

            {error && (
                <div className="glass-panel-dark border border-red-900/50 bg-red-900/10 p-4 rounded-xl flex items-center gap-3 text-red-400">
                    <AlertCircle size={20} /> <span className="font-semibold">{error}</span>
                </div>
            )}

            {success && (
                <div className="glass-panel-dark border border-emerald-900/50 bg-emerald-900/10 p-4 rounded-xl flex items-center gap-3 text-emerald-400">
                    <CheckCircle size={20} /> <span className="font-semibold">{success}</span>
                </div>
            )}

            {!drawerData ? (
                <div className="glass-panel-dark border border-gray-800/80 p-8 rounded-2xl">
                    <div className="text-center mb-6">
                        <div className="w-16 h-16 bg-yellow-500/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-yellow-500/30">
                            <Unlock size={32} className="text-yellow-500" />
                        </div>
                        <h2 className="text-xl font-bold text-white">Open Today's Cash Drawer</h2>
                        <p className="text-sm text-gray-400 mt-2">Enter the exact physical cash amount present in the drawer this morning.</p>
                    </div>

                    <form onSubmit={handleOpenDrawer} className="max-w-md mx-auto space-y-4">
                        <div>
                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Opening Cash (₹)</label>
                            <input
                                type="number"
                                step="0.01"
                                required
                                value={openingBalance}
                                onChange={(e) => setOpeningBalance(e.target.value)}
                                className="w-full bg-gray-900/50 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 transition-colors"
                                placeholder="0.00"
                            />
                        </div>
                        <button
                            type="submit"
                            className="w-full bg-gradient-to-r from-yellow-500 to-amber-600 hover:from-yellow-400 hover:to-amber-500 text-gray-950 font-bold py-3 px-6 rounded-xl shadow-lg shadow-yellow-500/20 transition-all flex justify-center items-center gap-2"
                        >
                            <Unlock size={18} /> Open Drawer
                        </button>
                    </form>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Status Card */}
                    <div className="glass-panel-dark border border-gray-800/80 p-6 rounded-2xl relative overflow-hidden">
                        {drawerData.is_closed && (
                            <div className="absolute top-4 right-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                                <Lock size={12} /> CLOSED
                            </div>
                        )}
                        {!drawerData.is_closed && (
                            <div className="absolute top-4 right-4 bg-yellow-500/10 border border-yellow-500/30 text-yellow-500 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                                <Unlock size={12} /> ACTIVE
                            </div>
                        )}

                        <h3 className="text-lg font-bold text-white mb-6">Today's Operating Activity</h3>

                        <div className="space-y-4">
                            <div className="flex justify-between items-center p-3 rounded-lg bg-white/5">
                                <span className="text-gray-400 flex items-center gap-2"><TrendingUp size={16} /> Opening Balance</span>
                                <span className="text-white font-mono font-bold">₹ {parseFloat(drawerData.opening_balance).toLocaleString()}</span>
                            </div>

                            {drawerData.is_closed && (
                                <div className="flex justify-between items-center p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                                    <span className="text-emerald-400 flex items-center gap-2"><CheckCircle size={16} /> Final Audit Balance</span>
                                    <span className="text-emerald-400 font-mono font-bold text-lg">₹ {parseFloat(drawerData.closing_balance).toLocaleString()}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Close Action Card */}
                    {!drawerData.is_closed && (
                        <div className="glass-panel-dark border border-gray-800/80 p-6 rounded-2xl">
                            <h3 className="text-lg font-bold text-white mb-2">End of Day (EOD) Vault Closing</h3>
                            <p className="text-sm text-gray-400 mb-6">Enter the total physical cash counted in the till at the end of the shift. This will be audited against the Master Ledger.</p>

                            <form onSubmit={handleCloseDrawer} className="space-y-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Counted Cash (₹)</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        required
                                        value={closingBalance}
                                        onChange={(e) => setClosingBalance(e.target.value)}
                                        className="w-full bg-gray-900/50 border border-gray-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors"
                                        placeholder="Calculate total..."
                                    />
                                </div>
                                <button
                                    type="submit"
                                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 px-6 rounded-xl shadow-lg shadow-emerald-600/20 transition-all flex justify-center items-center gap-2"
                                >
                                    <Lock size={18} /> Seal Drawer & Generate Ledger Report
                                </button>
                            </form>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
