import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { getCurrentRole } from '../utils/auth';
import {
    CreditCard, Search, FilePlus, Coins, IndianRupee,
    Filter, Download, MoreHorizontal, Eye,
    AlertCircle, CheckCircle2, Gavel, Calendar, X, TrendingDown,
    Activity
} from 'lucide-react';

export default function LoanList() {
    const role = getCurrentRole();
    const [loans, setLoans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [filterStatus, setFilterStatus] = useState("ALL");

    // Payment Modal State
    const [selectedLoan, setSelectedLoan] = useState(null);
    const [paymentAmount, setPaymentAmount] = useState('');
    const [paymentMode, setPaymentMode] = useState('CASH');
    const [paymentProcessing, setPaymentProcessing] = useState(false);
    const [paymentError, setPaymentError] = useState(null);
    const [paymentSuccess, setPaymentSuccess] = useState(null);
    const [settlementDate, setSettlementDate] = useState(new Date().toISOString().slice(0, 10));
    const [settlementLoading, setSettlementLoading] = useState(false);
    const [settlementQuote, setSettlementQuote] = useState(null);
    const [selectedCustomerMobile, setSelectedCustomerMobile] = useState(null);

    const fetchLoans = async () => {
        try {
            setLoading(true);
            const res = await axios.get('/api/customer-loans/');
            setLoans(Array.isArray(res.data) ? res.data : []);
        } catch (error) {
            console.error("Failed to fetch loans", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLoans();
    }, []);

    useEffect(() => {
        setSettlementDate(new Date().toISOString().slice(0, 10));
        setSettlementQuote(null);
        setPaymentAmount('');
        setPaymentMode('CASH');
        setPaymentError(null);
        setPaymentSuccess(null);
    }, [selectedLoan]);

    const processPayment = async (e) => {
        e.preventDefault();
        if (!selectedLoan || !paymentAmount) return;

        try {
            setPaymentProcessing(true);
            setPaymentError(null);

            await axios.post('/api/payments/', {
                loan: selectedLoan.id,
                amount_paid: parseFloat(paymentAmount),
                payment_mode: paymentMode
            });

            setPaymentSuccess(`₹${paymentAmount} payment committed to Ledger.`);
            setPaymentAmount('');

            // Refresh ledger
            fetchLoans();

            setTimeout(() => {
                setPaymentSuccess(null);
                setSelectedLoan(null); // Close modal
            }, 3000);

        } catch (err) {
            setPaymentError(err.response?.data?.error || "Ledger commit failed.");
        } finally {
            setPaymentProcessing(false);
        }
    };

    const fetchSettlementQuote = async () => {
        if (!selectedLoan || !settlementDate) return;
        try {
            setSettlementLoading(true);
            setPaymentError(null);
            const res = await axios.get(`/api/customer-loans/${selectedLoan.id}/settlement_quote/`, {
                params: { closure_date: settlementDate }
            });
            setSettlementQuote(res.data);
            setPaymentAmount(String(res.data.settlement_amount ?? ''));
        } catch (err) {
            setSettlementQuote(null);
            setPaymentError(err.response?.data?.error || 'Failed to fetch settlement quote.');
        } finally {
            setSettlementLoading(false);
        }
    };

    const filtered = loans.filter(l => {
        const matchesSearch = l.ticket_number.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesFilter = filterStatus === "ALL" || l.status === filterStatus;
        return matchesSearch && matchesFilter;
    });

    // Compute basic totals for the HUD
    const totalPrincipal = filtered.reduce((acc, curr) => acc + parseFloat(curr.principal_amount || 0), 0);
    const overdueCount = filtered.filter(l => l.status === 'OVERDUE').length;
    const selectedCustomerLoans = selectedCustomerMobile
        ? loans.filter(l => l.customer_mobile === selectedCustomerMobile)
        : [];

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-6 duration-700 relative">

            {/* --- HEADER & HUD --- */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
                <div className="space-y-1">
                    <h1 className="text-5xl font-black text-white tracking-tighter flex items-center gap-4">
                        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl">
                            <CreditCard className="text-emerald-500" size={32} />
                        </div>
                        CENTRAL <span className="text-emerald-500">LEDGER</span>
                    </h1>
                    <p className="text-gray-500 font-mono text-[10px] tracking-[0.3em] uppercase">Protocol // Contract_Audit_Engine</p>
                </div>

                <div className="flex gap-4">
                    <div className="bg-white/[0.02] border border-white/5 px-5 py-3 rounded-2xl backdrop-blur-md">
                        <p className="text-[10px] text-gray-500 font-mono uppercase tracking-widest mb-1">Total_AUM</p>
                        <p className="text-xl font-black text-white">₹{totalPrincipal.toLocaleString()}</p>
                    </div>
                    <div className="bg-red-500/5 border border-red-500/10 px-5 py-3 rounded-2xl backdrop-blur-md">
                        <p className="text-[10px] text-red-500/60 font-mono uppercase tracking-widest mb-1">Risk_Nodes</p>
                        <p className="text-xl font-black text-red-500">{overdueCount} Alerts</p>
                    </div>
                </div>
            </div>

            {/* --- FILTER BAR --- */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-white/[0.02] border border-white/5 p-4 rounded-[2rem]">
                <div className="md:col-span-5 relative group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600 group-focus-within:text-emerald-500 transition-colors" size={18} />
                    <input
                        type="text"
                        placeholder="SEARCH_BY_TICKET_HASH..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="w-full pl-12 pr-4 py-3 bg-black/40 border border-white/5 focus:border-emerald-500/50 text-white rounded-xl transition-all outline-none font-mono text-sm uppercase"
                    />
                </div>

                <div className="md:col-span-3 flex items-center gap-2 px-2">
                    <Filter size={16} className="text-gray-600" />
                    <select
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                        className="bg-transparent text-gray-400 text-xs font-bold uppercase tracking-widest outline-none cursor-pointer hover:text-white"
                    >
                        <option className="bg-gray-900" value="ALL">ALL_CONTRACTS</option>
                        <option className="bg-gray-900" value="ACTIVE">ACTIVE_ONLY</option>
                        <option className="bg-gray-900" value="OVERDUE">OVERDUE_ONLY</option>
                        <option className="bg-gray-900" value="CLOSED">CLOSED_ARCHIVE</option>
                    </select>
                </div>

                <div className="md:col-span-4 flex justify-end gap-3">
                    <button className="p-3 bg-white/5 text-gray-400 rounded-xl hover:text-white transition-all">
                        <Download size={20} />
                    </button>
                    <button onClick={fetchLoans} className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all active:scale-95 shadow-lg shadow-emerald-600/20">
                        <FilePlus size={18} /> REFRESH LEDGER
                    </button>
                </div>
            </div>

            {/* --- LEDGER TABLE --- */}
            <div className="bg-white/[0.01] border border-white/5 rounded-[2.5rem] overflow-hidden backdrop-blur-xl">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b border-white/5 bg-white/[0.02]">
                                <th className="px-8 py-5 text-[10px] font-mono text-gray-500 uppercase tracking-[0.2em]">Hash / Reference</th>
                                <th className="px-8 py-5 text-[10px] font-mono text-gray-500 uppercase tracking-[0.2em]">Customer / Phone</th>
                                <th className="px-8 py-5 text-[10px] font-mono text-gray-500 uppercase tracking-[0.2em]">Capital_Deployment</th>
                                <th className="px-8 py-5 text-[10px] font-mono text-gray-500 uppercase tracking-[0.2em]">Total Outstanding</th>
                                <th className="px-8 py-5 text-[10px] font-mono text-gray-500 uppercase tracking-[0.2em]">Temporal_Start</th>
                                <th className="px-8 py-5 text-[10px] font-mono text-gray-500 uppercase tracking-[0.2em] text-center">Protocol_Status</th>
                                <th className="px-8 py-5 text-[10px] font-mono text-gray-500 uppercase tracking-[0.2em] text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.03]">
                            {loading ? (
                                <tr>
                                    <td colSpan="7" className="py-20 text-center">
                                        <div className="flex flex-col items-center gap-3">
                                            <div className="w-12 h-12 border-2 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin"></div>
                                            <span className="text-gray-500 font-mono text-[10px] tracking-widest uppercase">Decryption_In_Progress</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : filtered.map(loan => (
                                <tr key={loan.id} className="group hover:bg-white/[0.02] transition-all cursor-default">
                                    <td className="px-8 py-6">
                                        <div className="flex items-center gap-4">
                                            <div className="p-2 bg-gray-900 rounded-lg text-gray-600 group-hover:text-yellow-500 transition-colors">
                                                <Coins size={18} />
                                            </div>
                                            <div>
                                                <p className="text-white font-mono font-bold tracking-widest">{loan.ticket_number}</p>
                                                <p className="text-[10px] text-gray-600 font-mono uppercase">ID: {loan.id.toString().padStart(4, '0')}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-8 py-6">
                                        <button
                                            onClick={() => setSelectedCustomerMobile(loan.customer_mobile)}
                                            className="text-left hover:text-emerald-300 transition-colors"
                                        >
                                            <p className="text-white font-semibold">{loan.customer_name || 'Unknown'}</p>
                                            <p className="text-emerald-400 font-mono text-xs">{loan.customer_mobile || 'N/A'}</p>
                                        </button>
                                    </td>
                                    <td className="px-8 py-6">
                                        <div className="flex flex-col">
                                            <span className="text-white font-black text-lg flex items-center gap-1">
                                                <IndianRupee size={14} className="text-gray-600" />
                                                {parseFloat(loan.principal_amount).toLocaleString()}
                                            </span>
                                            <span className="text-[10px] text-emerald-500/60 font-bold uppercase tracking-tighter">{loan.interest_rate_monthly}% /mo</span>
                                        </div>
                                    </td>
                                    <td className="px-8 py-6">
                                        <div className="flex flex-col">
                                            <span className="text-amber-400 font-black text-lg flex items-center gap-1">
                                                <IndianRupee size={14} className="text-amber-600" />
                                                {parseFloat(loan.total_payable || loan.principal_amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                            </span>
                                            <span className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter">Accrued: ₹{parseFloat(loan.accrued_interest || 0).toLocaleString()}</span>
                                        </div>
                                    </td>
                                    <td className="px-8 py-6">
                                        <div className="flex items-center gap-2 text-gray-400">
                                            <Calendar size={14} />
                                            <span className="text-sm font-medium">{new Date(loan.starting_date).toLocaleDateString()}</span>
                                        </div>
                                    </td>
                                    <td className="px-8 py-6 text-center">
                                        <StatusBadge status={loan.status} />
                                    </td>
                                    <td className="px-8 py-6 text-right">
                                        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            {loan.status !== 'CLOSED' && role !== 'AUDITOR' && (
                                                <button
                                                    onClick={() => setSelectedLoan(loan)}
                                                    className="px-4 py-2 bg-emerald-600/20 hover:bg-emerald-500 text-emerald-400 hover:text-white rounded-lg font-bold text-xs transition-all flex items-center gap-2"
                                                >
                                                    <IndianRupee size={14} /> PAY
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* --- PAYMENT MODAL --- */}
            {selectedLoan && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
                    <div className="bg-gray-950 border border-emerald-500/30 w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden">

                        {/* Decorative background element */}
                        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-[80px] pointer-events-none"></div>

                        <button
                            onClick={() => !paymentProcessing && setSelectedLoan(null)}
                            className="absolute top-6 right-6 text-gray-500 hover:text-white transition-colors"
                        >
                            <X size={24} />
                        </button>

                        <div className="mb-8 relative z-10">
                            <h2 className="text-2xl font-black text-white flex items-center gap-2">
                                <Activity className="text-emerald-500" /> Process Ledger Payment
                            </h2>
                            <p className="text-gray-400 text-sm mt-1">{selectedLoan.ticket_number}</p>
                        </div>

                        {paymentError && (
                            <div className="mb-6 p-4 bg-red-900/20 border border-red-500/30 rounded-xl flex gap-3 text-red-400 text-sm font-medium">
                                <AlertCircle size={20} className="shrink-0" />
                                {paymentError}
                            </div>
                        )}

                        {paymentSuccess && (
                            <div className="mb-6 p-4 bg-emerald-900/20 border border-emerald-500/30 rounded-xl flex gap-3 text-emerald-400 text-sm font-medium">
                                <CheckCircle2 size={20} className="shrink-0" />
                                {paymentSuccess}
                            </div>
                        )}

                        <div className="space-y-4 mb-8 bg-gray-900/50 p-5 rounded-2xl border border-white/5 relative z-10">
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-400">Principal Target</span>
                                <span className="text-white font-mono">₹{parseFloat(selectedLoan.principal_amount).toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-400">Accrued Interest</span>
                                <span className="text-amber-400 font-mono">₹{parseFloat(selectedLoan.accrued_interest || 0).toLocaleString()}</span>
                            </div>
                            <div className="pt-3 flex justify-between font-bold border-t border-white/10">
                                <span className="text-emerald-500">DYNAMIC OUTSTANDING</span>
                                <span className="text-emerald-500 font-mono text-lg">
                                    ₹{parseFloat(selectedLoan.total_payable || selectedLoan.principal_amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </span>
                            </div>
                        </div>

                        <form onSubmit={processPayment} className="relative z-10">
                            <div className="mb-6 p-4 bg-white/[0.02] border border-white/10 rounded-xl">
                                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest ml-1">Pre-close Date</label>
                                <div className="flex gap-2 mt-2">
                                    <input
                                        type="date"
                                        value={settlementDate}
                                        onChange={(e) => setSettlementDate(e.target.value)}
                                        disabled={paymentProcessing || paymentSuccess}
                                        className="flex-1 bg-black/60 border border-emerald-500/30 focus:border-emerald-400 text-white py-2.5 px-3 rounded-xl outline-none transition-all disabled:opacity-50"
                                    />
                                    <button
                                        type="button"
                                        onClick={fetchSettlementQuote}
                                        disabled={!settlementDate || settlementLoading || paymentProcessing || paymentSuccess}
                                        className="px-4 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-white font-bold text-xs transition-all disabled:opacity-50"
                                    >
                                        {settlementLoading ? 'QUOTING...' : 'GET SETTLEMENT'}
                                    </button>
                                </div>
                                {settlementQuote && (
                                    <div className="mt-3 text-[11px] text-gray-300 space-y-1">
                                        <p>Principal: ₹{Number(settlementQuote.principal_outstanding || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                                        <p>Dynamic Interest: ₹{Number(settlementQuote.dynamic_interest || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                                        <p>Penal Interest: ₹{Number(settlementQuote.penal_interest || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                                        <p className="text-emerald-400 font-bold">Settlement Amount: ₹{Number(settlementQuote.settlement_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                                    </div>
                                )}
                            </div>

                            <div className="mb-8 group">
                                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest ml-1">Payment Amount (INR)</label>
                                <div className="relative mt-2">
                                    <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-500" size={20} />
                                    <input
                                        type="number"
                                        step="0.01"
                                        required
                                        disabled={paymentProcessing || paymentSuccess}
                                        value={paymentAmount}
                                        onChange={e => setPaymentAmount(e.target.value)}
                                        className="w-full bg-black/60 border border-emerald-500/30 focus:border-emerald-400 text-white text-2xl font-bold py-4 pl-12 pr-4 rounded-2xl outline-none transition-all placeholder:text-gray-800 disabled:opacity-50"
                                        placeholder="0.00"
                                    />
                                </div>
                                <p className="text-[10px] text-gray-500 mt-2 font-mono ml-2">Applies to Interest first, then Principal.</p>
                            </div>

                            <button
                                type="submit"
                                disabled={paymentProcessing || paymentSuccess || !paymentAmount}
                                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-black py-4 rounded-2xl transition-all shadow-[0_0_20px_rgba(16,185,129,0.2)] hover:shadow-[0_0_30px_rgba(16,185,129,0.4)] disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {paymentProcessing ? (
                                    <div className="w-6 h-6 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                                ) : (
                                    <>COMMIT TO LEDGER <TrendingDown size={20} /></>
                                )}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* --- CUSTOMER DETAILS MODAL --- */}
            {selectedCustomerMobile && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
                    <div className="bg-gray-950 border border-blue-500/30 w-full max-w-3xl rounded-[2rem] p-6 shadow-2xl relative overflow-hidden">
                        <button
                            onClick={() => setSelectedCustomerMobile(null)}
                            className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors"
                        >
                            <X size={22} />
                        </button>
                        <h2 className="text-xl font-black text-white mb-1">Customer Details</h2>
                        <p className="text-blue-300 font-mono text-sm mb-5">{selectedCustomerMobile}</p>

                        <div className="max-h-[60vh] overflow-y-auto space-y-4 pr-1">
                            {selectedCustomerLoans.map((loan) => (
                                <div key={loan.id} className="p-4 rounded-xl border border-white/10 bg-white/[0.02]">
                                    <div className="flex justify-between items-center mb-3">
                                        <div>
                                            <p className="text-white font-bold">{loan.ticket_number}</p>
                                            <p className="text-gray-400 text-xs">Status: {loan.status}</p>
                                        </div>
                                        <p className="text-emerald-300 font-bold">₹{parseFloat(loan.principal_amount || 0).toLocaleString()}</p>
                                    </div>

                                    <div className="space-y-2">
                                        <p className="text-[11px] text-gray-500 uppercase tracking-wider">Items</p>
                                        {Array.isArray(loan.items) && loan.items.length > 0 ? (
                                            loan.items.map((item) => (
                                                <div key={item.id} className="text-sm text-gray-300 border border-white/5 rounded-lg px-3 py-2 flex justify-between">
                                                    <span>{item.gold_type} ({item.purity})</span>
                                                    <span>{item.weight_gm} g</span>
                                                </div>
                                            ))
                                        ) : (
                                            <p className="text-sm text-gray-500">No items found for this loan.</p>
                                        )}
                                    </div>
                                </div>
                            ))}
                            {selectedCustomerLoans.length === 0 && (
                                <p className="text-gray-400">No loan data found for this phone number.</p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

const StatusBadge = ({ status }) => {
    const configs = {
        ACTIVE: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20', icon: <CheckCircle2 size={12} /> },
        CLOSED: { bg: 'bg-gray-500/10', text: 'text-gray-400', border: 'border-gray-500/20', icon: <Calendar size={12} /> },
        OVERDUE: { bg: 'bg-red-500/10', text: 'text-red-500', border: 'border-red-500/20', icon: <AlertCircle size={12} />, animate: 'animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.2)]' },
        AUCTIONED: { bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/20', icon: <Gavel size={12} /> },
    };

    const config = configs[status] || configs.CLOSED;

    return (
        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border ${config.bg} ${config.text} ${config.border} ${config.animate || ''} text-[10px] font-black tracking-widest uppercase`}>
            {config.icon}
            {status}
        </span>
    );
};
