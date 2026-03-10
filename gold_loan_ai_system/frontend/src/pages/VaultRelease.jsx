import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ShieldAlert, Unlock, Archive, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react';

export default function VaultRelease() {
    const [packets, setPackets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);
    const [releasingId, setReleasingId] = useState(null);

    const fetchPackets = async () => {
        try {
            setLoading(true);
            const res = await axios.get('/api/vault/');
            // We only want to see packets that haven't been physically released yet
            const activeCustodyPackets = res.data.filter(p => !p.is_released);
            setPackets(activeCustodyPackets);
        } catch {
            setError('Failed to load Vault Data.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPackets();
    }, []);

    const handleRelease = async (packetId, barcode) => {
        if (!window.confirm(`Are you absolutely sure you want to authorize the physical release of Packet ${barcode}? This action is logged permanently.`)) {
            return;
        }

        try {
            setReleasingId(packetId);
            await axios.post(`/api/vault/${packetId}/release_to_customer/`);
            setSuccess(`Physical release authorized for Packet ${barcode}.`);
            fetchPackets(); // Refresh the list
            setTimeout(() => setSuccess(null), 4000);
        } catch (err) {
            setError(err.response?.data?.error || 'Authorization failed. Check loan status.');
            setTimeout(() => setError(null), 4000);
        } finally {
            setReleasingId(null);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
                        <Archive className="text-emerald-500" size={32} /> Vault Control System
                    </h1>
                    <p className="text-gray-400 mt-2">Authorize physical gold packet extraction for closed loans.</p>
                </div>
                <button
                    onClick={fetchPackets}
                    className="bg-gray-800 hover:bg-gray-700 text-gray-300 p-2 rounded-xl transition-colors"
                >
                    <RefreshCw size={20} className={loading && packets.length > 0 ? "animate-spin" : ""} />
                </button>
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

            <div className="bg-amber-900/20 border border-amber-900/50 p-4 rounded-xl flex gap-4 text-amber-200/80 mb-6">
                <ShieldAlert className="shrink-0 text-amber-500" size={24} />
                <div>
                    <h4 className="font-bold text-amber-400">Strict Custody Rules Enforced</h4>
                    <p className="text-sm">The "Authorize Release" button will be rejected by the backend unless the associated loan's Ledger fully zeroes out the principal balance.</p>
                </div>
            </div>

            {loading && packets.length === 0 ? (
                <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div></div>
            ) : packets.length === 0 ? (
                <div className="text-center py-12 glass-panel-dark rounded-2xl border border-gray-800/80">
                    <Archive size={48} className="mx-auto text-gray-600 mb-4" />
                    <h3 className="text-xl font-bold text-white mb-2">Vault is Secured</h3>
                    <p className="text-gray-400">There are currently no closed loans awaiting gold extraction.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                    {packets.map((packet) => (
                        <div key={packet.id} className="glass-panel-dark border border-gray-800/80 rounded-2xl overflow-hidden shadow-lg relative group transition-all hover:border-gray-700">
                            {/* Header block */}
                            <div className="bg-gray-900/50 p-4 border-b border-gray-800 flex justify-between items-center">
                                <span className="font-mono font-bold text-gray-300">#{packet.barcode}</span>
                                <span className="text-xs font-bold px-2 py-1 rounded bg-gray-800 text-gray-400 border border-gray-700">
                                    {packet.locker_number}
                                </span>
                            </div>

                            <div className="p-5 space-y-4">
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-500">Loan Ticket ID</span>
                                    <span className="text-white font-semibold">{packet.loan || "N/A"}</span>
                                </div>
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-500">Sealed On</span>
                                    <span className="text-white font-semibold">{new Date(packet.sealed_date).toLocaleDateString()}</span>
                                </div>
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-500">Appraiser</span>
                                    <span className="text-white">{packet.appraiser_name}</span>
                                </div>

                                <div className="pt-4 border-t border-gray-800">
                                    <button
                                        onClick={() => handleRelease(packet.id, packet.barcode)}
                                        disabled={releasingId === packet.id}
                                        className="w-full bg-gray-800 hover:bg-emerald-600/20 hover:border-emerald-500/50 hover:text-emerald-400 text-white font-bold py-3 px-4 rounded-xl border border-transparent transition-all flex justify-center items-center gap-2 group-hover:shadow-[0_0_15px_rgba(16,185,129,0.1)]"
                                    >
                                        {releasingId === packet.id ? (
                                            <RefreshCw size={18} className="animate-spin" />
                                        ) : (
                                            <>
                                                <Unlock size={18} /> Authorize Handover
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
