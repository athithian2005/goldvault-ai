import React, { useEffect, useState } from 'react';
import {
    Users, Search, ShieldCheck, UserPlus, FileText,
    MoreVertical, ExternalLink, ShieldAlert, Filter,
    Database, Activity, CheckCircle2
} from 'lucide-react';

export default function CustomerList() {
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");

    // New state for modal and form
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [newCustomer, setNewCustomer] = useState({
        name: '',
        mobile: '',
        address: '',
        customer_segment: 'NEW'
    });
    const [formError, setFormError] = useState("");

    useEffect(() => {
        const fetchCustomers = async () => {
            try {
                const token = localStorage.getItem('access_token');
                const res = await fetch('/api/customers/', {
                    headers: {
                        'Authorization': token ? `Bearer ${token}` : ''
                    }
                });
                const data = await res.json();
                setCustomers(Array.isArray(data) ? data : []);
            } catch (error) {
                console.error("Failed to fetch customers", error);
            } finally {
                setLoading(false);
            }
        };
        fetchCustomers();
    }, []);

    const filtered = customers.filter(c =>
        (c.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.mobile || '').includes(searchTerm)
    );

    const handleRegister = async (e) => {
        e.preventDefault();
        setFormError("");
        const payload = {
            ...newCustomer,
            name: newCustomer.name.trim(),
            mobile: newCustomer.mobile.trim(),
            address: newCustomer.address.trim(),
        };

        if (!payload.name || !payload.mobile || !payload.address) {
            setFormError("Please fill all required fields.");
            return;
        }
        if (payload.mobile.length > 15) {
            setFormError("Mobile number must be 15 characters or fewer.");
            return;
        }

        setIsSubmitting(true);
        try {
            const token = localStorage.getItem('access_token');
            const res = await fetch('/api/customers/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': token ? `Bearer ${token}` : ''
                },
                body: JSON.stringify(payload)
            });

            if (!res.ok) {
                let message = "Failed to register customer.";
                try {
                    const errorData = await res.json();
                    if (errorData?.mobile) {
                        message = Array.isArray(errorData.mobile) ? errorData.mobile[0] : String(errorData.mobile);
                    } else if (errorData?.detail) {
                        message = errorData.detail;
                    }
                } catch {
                    // Keep generic message if response is not JSON.
                }
                throw new Error(message);
            }

            const data = await res.json();
            setCustomers((prev) => [data, ...prev]);
            setIsModalOpen(false);
            setNewCustomer({
                name: '',
                mobile: '',
                address: '',
                customer_segment: 'NEW'
            });
        } catch (error) {
            console.error("Registration failed", error);
            setFormError(error.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-700">

            {/* --- TOP INTEL BAR --- */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div>
                    <div className="flex items-center gap-3 mb-1">
                        <div className="p-2 bg-blue-500/10 rounded-lg border border-blue-500/20">
                            <Database className="text-blue-500 w-5 h-5" />
                        </div>
                        <h1 className="text-3xl font-black text-white tracking-tighter uppercase">
                            Client <span className="text-blue-500">Registry</span>
                        </h1>
                    </div>
                    <p className="text-gray-500 font-mono text-[10px] tracking-[0.2em] uppercase pl-11">
                        Mainframe Verified Access Points
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <div className="hidden sm:flex items-center gap-4 px-6 py-3 bg-white/[0.02] border border-white/5 rounded-2xl mr-4">
                        <div className="text-center border-r border-white/10 pr-4">
                            <p className="text-[10px] text-gray-500 font-mono uppercase">Total Nodes</p>
                            <p className="text-white font-bold">{customers.length}</p>
                        </div>
                        <div className="text-center">
                            <p className="text-[10px] text-gray-500 font-mono uppercase">Verified</p>
                            <p className="text-emerald-400 font-bold">{customers.length}</p>
                        </div>
                    </div>
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="group bg-blue-600 hover:bg-blue-500 text-white px-5 py-3 rounded-2xl font-bold shadow-lg shadow-blue-600/20 transition-all flex items-center gap-2 text-sm active:scale-95"
                    >
                        <UserPlus size={18} /> REGISTER_NEW_USER
                    </button>
                </div>
            </div>

            {/* --- SEARCH & FILTERS --- */}
            <div className="bg-white/[0.02] border border-white/5 p-4 rounded-3xl flex flex-col md:flex-row gap-4 items-center">
                <div className="relative flex-1 group w-full">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-blue-500 transition-colors" size={18} />
                    <input
                        type="text"
                        placeholder="SEARCH_NAME_OR_IDENTIFIER..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="w-full pl-12 pr-4 py-3 bg-black/40 border border-white/5 hover:border-white/10 focus:border-blue-500/50 text-white font-mono text-sm rounded-2xl transition-all outline-none placeholder:text-gray-700"
                    />
                </div>
                <button className="flex items-center gap-2 px-4 py-3 bg-white/5 border border-white/5 rounded-2xl text-gray-400 text-xs font-mono hover:bg-white/10 transition-all">
                    <Filter size={14} /> FILTER_SEC
                </button>
            </div>

            {/* --- TABLE CONTAINER --- */}
            <div className="bg-white/[0.02] border border-white/5 rounded-[2.5rem] overflow-hidden backdrop-blur-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-white/5 text-[10px] uppercase tracking-[0.2em] text-gray-500 font-bold border-b border-white/5">
                                <th className="px-8 py-5">Node Identity</th>
                                <th className="px-8 py-5">Communication</th>
                                <th className="px-8 py-5">Geo Location</th>
                                <th className="px-8 py-5 text-center">Protocol Status</th>
                                <th className="px-8 py-5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.03]">
                            {loading ? (
                                <tr>
                                    <td colSpan="5" className="py-20">
                                        <div className="flex flex-col items-center justify-center opacity-40">
                                            <Activity className="animate-pulse text-blue-500 mb-2" />
                                            <p className="text-xs font-mono tracking-widest uppercase">Fetching_Data_Packets...</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : filtered.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="py-20 text-center text-gray-600 font-mono text-xs">NO_MATCHING_RECORDS_IN_ARCHIVE</td>
                                </tr>
                            ) : (
                                filtered.map(customer => (
                                    <tr key={customer.id} className="hover:bg-blue-500/[0.03] transition-all group">
                                        <td className="px-8 py-5">
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-gray-800 to-black border border-white/5 flex items-center justify-center relative overflow-hidden group-hover:border-blue-500/40 transition-colors">
                                                    <span className="text-lg font-black text-gray-500 group-hover:text-blue-400 z-10">{customer.name.charAt(0)}</span>
                                                    <div className="absolute inset-0 bg-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                                                </div>
                                                <div>
                                                    <p className="font-bold text-white tracking-tight group-hover:text-blue-400 transition-colors">{customer.name}</p>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <span className="text-[9px] px-1.5 py-0.5 bg-white/5 text-gray-500 font-mono rounded border border-white/5">NODE_{customer.id}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-8 py-5">
                                            <div className="flex flex-col">
                                                <span className="font-mono text-xs text-gray-300 tracking-wider">{customer.mobile}</span>
                                                <span className={`text-[9px] uppercase font-mono mt-1 ${customer.customer_segment === 'HIGH_VALUE' ? 'text-purple-400 font-bold' :
                                                    customer.customer_segment === 'LOYAL' ? 'text-emerald-400' :
                                                        customer.customer_segment === 'SLOW' ? 'text-amber-400' :
                                                            customer.customer_segment === 'DEFAULTER' ? 'text-red-400 font-bold animate-pulse' :
                                                                'text-blue-500/50'
                                                    }`}>
                                                    SEGM: {customer.customer_segment || 'NEW'}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-5">
                                            <div className="max-w-[180px]">
                                                <p className="text-gray-400 text-xs truncate font-light italic">"{customer.address || 'LOC_UNDEFINED'}"</p>
                                            </div>
                                        </td>
                                        <td className="px-8 py-5 text-center">
                                            <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/5 border border-emerald-500/20 text-emerald-500 rounded-lg text-[10px] font-black tracking-tighter group-hover:bg-emerald-500/10 transition-colors">
                                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                                                VERIFIED_SEC
                                            </div>
                                        </td>
                                        <td className="px-8 py-5 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <button title="View History" className="p-2 hover:bg-blue-500/10 hover:text-blue-400 text-gray-600 rounded-lg transition-all">
                                                    <FileText size={16} />
                                                </button>
                                                <button title="Edit Node" className="p-2 hover:bg-white/10 hover:text-white text-gray-600 rounded-lg transition-all">
                                                    <ExternalLink size={16} />
                                                </button>
                                                <button className="p-2 hover:bg-red-500/10 hover:text-red-400 text-gray-600 rounded-lg transition-all">
                                                    <ShieldAlert size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* --- FOOTER --- */}
            <div className="flex justify-between items-center px-6 text-[10px] font-mono text-gray-600 uppercase tracking-[0.3em]">
                <span>Neural Registry Core v4.1.0</span>
                <span>Ready_Status: Optimal</span>
            </div>

            {/* --- REGISTRATION MODAL --- */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm px-4">
                    <div className="bg-gray-950 border border-white/5 shadow-2xl rounded-3xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="p-6 border-b border-white/5 bg-white/[0.02]">
                            <h2 className="text-xl font-bold text-white flex items-center gap-2 uppercase tracking-tight">
                                <UserPlus className="text-blue-500" /> New Node Registration
                            </h2>
                        </div>
                        <div className="p-6">
                            {formError && (
                                <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-xl">
                                    {formError}
                                </div>
                            )}
                            <form onSubmit={handleRegister} className="space-y-4" noValidate>
                                <div>
                                    <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1 ml-1">Full Name</label>
                                    <input
                                        type="text"
                                        value={newCustomer.name}
                                        onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                                        className="w-full bg-black/40 border border-white/5 focus:border-blue-500/50 rounded-xl px-4 py-3 text-white transition-all outline-none font-sans"
                                        placeholder="John Doe"
                                        required
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1 ml-1">Mobile Number</label>
                                        <input
                                            type="text"
                                            value={newCustomer.mobile}
                                            onChange={(e) => setNewCustomer({ ...newCustomer, mobile: e.target.value })}
                                            className="w-full bg-black/40 border border-white/5 focus:border-blue-500/50 rounded-xl px-4 py-3 text-white transition-all outline-none font-mono"
                                            placeholder="+91..."
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1 ml-1">Segment</label>
                                        <select
                                            value={newCustomer.customer_segment}
                                            onChange={(e) => setNewCustomer({ ...newCustomer, customer_segment: e.target.value })}
                                            className="w-full bg-black/40 border border-white/5 focus:border-blue-500/50 rounded-xl px-4 py-3 text-white transition-all outline-none appearance-none"
                                        >
                                            <option className="bg-gray-900" value="NEW">New</option>
                                            <option className="bg-gray-900" value="LOYAL">Loyal Payer</option>
                                            <option className="bg-gray-900" value="SLOW">Slow Payer</option>
                                            <option className="bg-gray-900" value="DEFAULTER">Chronic Defaulter</option>
                                            <option className="bg-gray-900" value="HIGH_VALUE">High-Value Client</option>
                                        </select>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1 ml-1">Address</label>
                                    <textarea
                                        value={newCustomer.address}
                                        onChange={(e) => setNewCustomer({ ...newCustomer, address: e.target.value })}
                                        className="w-full bg-black/40 border border-white/5 focus:border-blue-500/50 rounded-xl px-4 py-3 text-white transition-all outline-none font-sans resize-none h-24"
                                        placeholder="Residential Address..."
                                        required
                                    ></textarea>
                                </div>

                                <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/5 mt-6">
                                    <button
                                        type="button"
                                        onClick={() => setIsModalOpen(false)}
                                        className="px-5 py-2.5 rounded-xl border border-white/5 hover:bg-white/5 text-gray-400 font-bold text-sm transition-all"
                                    >
                                        CANCEL
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-50 transition-all shadow-lg shadow-blue-600/20"
                                    >
                                        {isSubmitting ? (
                                            <><Activity size={16} className="animate-spin" /> EXECUTING...</>
                                        ) : (
                                            <><ShieldCheck size={16} /> CONFIRM_ENTRY</>
                                        )}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
