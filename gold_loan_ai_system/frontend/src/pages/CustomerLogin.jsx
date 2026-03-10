import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    AlertCircle, Lock, Phone, Fingerprint, ChevronRight,
    Activity, ShieldCheck, Cpu, Terminal, Eye, EyeOff, Loader2
} from 'lucide-react';

const CustomerLogin = () => {
    const [mobile, setMobile] = useState('');
    const [ticketNumber, setTicketNumber] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isScanning, setIsScanning] = useState(false);
    const [showTicket, setShowTicket] = useState(false);
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setIsScanning(true);

        // Security Theater: Artificial "Biometric Scan" delay
        setTimeout(async () => {
            setIsScanning(false);
            setIsLoading(true);

            try {
                const response = await fetch('/api/customers/login/', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ mobile, ticket_number: ticketNumber }),
                });

                const data = await response.json();

                if (response.ok) {
                    localStorage.setItem('customerToken', data.session_token);
                    localStorage.setItem('customerName', data.customer_name);
                    navigate('/customer/dashboard');
                } else {
                    setError(data.error || 'Ticket/Loan ID and mobile do not match.');
                    setIsLoading(false);
                }
            } catch {
                setError('Neural Link Failure: Archive unreachable.');
                setIsLoading(false);
            }
        }, 1500);
    };

    return (
        <div className="min-h-screen bg-[#020617] flex selection:bg-cyan-500/40 text-slate-200 font-sans overflow-hidden">

            {/* Background Architecture */}
            <div className="fixed inset-0 pointer-events-none">
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay"></div>
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]"></div>
                <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-600/10 blur-[120px] rounded-full animate-pulse"></div>
            </div>

            {/* --- LEFT PANEL: THE "CORE" --- */}
            <div className="hidden lg:flex w-[45%] flex-col justify-between p-12 border-r border-white/5 bg-black/40 backdrop-blur-xl relative">
                <div className="relative z-10">
                    <div className="flex items-center gap-3 p-4 bg-white/5 rounded-2xl border border-white/5 w-fit backdrop-blur-md">
                        <Cpu className="text-cyan-400 animate-spin-slow" size={20} />
                        <span className="text-[10px] font-mono tracking-[0.4em] text-cyan-400 uppercase">System Status: Optimal</span>
                    </div>
                </div>

                <div className="relative z-10 space-y-8">
                    <div className="space-y-4">
                        <h1 className="text-7xl font-black tracking-tighter text-white leading-none">
                            GOLD<span className="text-cyan-500">.</span>OS
                        </h1>
                        <p className="text-xl text-slate-400 font-light max-w-sm leading-relaxed">
                            Encrypted gateway to high-yield collateralized assets.
                        </p>
                    </div>

                    <div className="space-y-2 font-mono text-[10px] text-slate-500">
                        <div className="flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse"></div>
                            DECRYPTING_SECURE_TUNNEL... DONE
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse delay-150"></div>
                            GEO_LOC_LOCK: VERIFIED
                        </div>
                    </div>
                </div>

                <div className="relative z-10 flex gap-10 border-t border-white/5 pt-8">
                    <div>
                        <p className="text-[10px] uppercase tracking-widest text-slate-600 mb-1">Architecture</p>
                        <p className="text-xs font-mono text-slate-300">v9.4-LTS/Quantum</p>
                    </div>
                    <div>
                        <p className="text-[10px] uppercase tracking-widest text-slate-600 mb-1">Uptime</p>
                        <p className="text-xs font-mono text-slate-300">99.998%</p>
                    </div>
                </div>
            </div>

            {/* --- RIGHT PANEL: AUTH TERMINAL --- */}
            <div className="flex-1 flex items-center justify-center p-6 relative">
                <div className="w-full max-w-md space-y-8">

                    <div className="relative p-1 rounded-[2.5rem] bg-gradient-to-b from-white/10 to-transparent">
                        <div className="bg-[#0b1120]/90 backdrop-blur-3xl rounded-[2.3rem] p-10 shadow-2xl relative overflow-hidden">

                            {/* Scanning Overlay Effect */}
                            {isScanning && (
                                <div className="absolute inset-0 z-50 bg-cyan-500/5 backdrop-blur-[2px] flex flex-col items-center justify-center animate-in fade-in duration-300">
                                    <Fingerprint size={64} className="text-cyan-400 animate-pulse mb-4" />
                                    <div className="text-cyan-400 font-mono text-xs tracking-[0.3em] uppercase">Authenticating_Biometrics</div>
                                    <div className="w-48 h-1 bg-white/10 mt-4 rounded-full overflow-hidden">
                                        <div className="w-full h-full bg-cyan-500 origin-left animate-[loading_1.5s_ease-in-out]"></div>
                                    </div>
                                </div>
                            )}

                            <div className="text-center mb-10">
                                <h3 className="text-2xl font-bold text-white tracking-tight">Access Terminal</h3>
                                <p className="text-slate-500 text-sm mt-2">Enter credentials to establish uplink</p>
                            </div>

                            <form onSubmit={handleLogin} className="space-y-5">
                                <div className="space-y-4">
                                    {/* Mobile Input */}
                                    <div className="group relative">
                                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-cyan-400 transition-colors">
                                            <Phone size={18} />
                                        </div>
                                        <input
                                            type="tel"
                                            value={mobile}
                                            onChange={(e) => setMobile(e.target.value)}
                                            className="w-full bg-black/40 border border-white/5 focus:border-cyan-500/50 rounded-2xl pl-12 pr-4 py-4 text-white outline-none transition-all placeholder:text-slate-700"
                                            placeholder="Registered Mobile"
                                            required
                                        />
                                    </div>

                                    {/* Ticket Number or Loan ID Input */}
                                    <div className="group relative">
                                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-cyan-400 transition-colors">
                                            <Lock size={18} />
                                        </div>
                                        <input
                                            type={showTicket ? "text" : "password"}
                                            value={ticketNumber}
                                            onChange={(e) => setTicketNumber(e.target.value)}
                                            className="w-full bg-black/40 border border-white/5 focus:border-cyan-500/50 rounded-2xl pl-12 pr-12 py-4 text-white outline-none transition-all placeholder:text-slate-700 font-mono tracking-widest"
                                            placeholder="Ticket Number or Loan ID"
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowTicket(!showTicket)}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-400"
                                        >
                                            {showTicket ? <EyeOff size={18} /> : <Eye size={18} />}
                                        </button>
                                    </div>
                                </div>

                                {error && (
                                    <div className="p-4 bg-red-500/5 border border-red-500/20 rounded-2xl flex items-center gap-3 animate-shake">
                                        <AlertCircle className="text-red-500 shrink-0" size={18} />
                                        <span className="text-red-400 text-xs font-mono">{error}</span>
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={isLoading || isScanning}
                                    className="w-full relative group/btn overflow-hidden rounded-2xl bg-cyan-600 py-4 font-bold text-white transition-all hover:bg-cyan-500 disabled:opacity-50"
                                >
                                    <div className="relative z-10 flex items-center justify-center gap-2">
                                        {isLoading ? (
                                            <>
                                                <Loader2 className="animate-spin" size={18} />
                                                <span className="tracking-[0.2em] text-sm uppercase">Synchronizing</span>
                                            </>
                                        ) : (
                                            <>
                                                <span className="tracking-[0.2em] text-sm uppercase">Initialize_Access</span>
                                                <ChevronRight size={18} className="group-hover/btn:translate-x-1 transition-transform" />
                                            </>
                                        )}
                                    </div>
                                </button>
                            </form>
                        </div>
                    </div>

                    {/* Footer Links */}
                    <div className="flex justify-between items-center px-4">
                        <button className="text-[10px] font-mono text-slate-600 hover:text-cyan-500 uppercase tracking-widest transition-colors">Request Terminal Reset</button>
                        <div className="h-[1px] w-12 bg-white/5"></div>
                        <button className="text-[10px] font-mono text-slate-600 hover:text-cyan-500 uppercase tracking-widest transition-colors">Emergency Protocol</button>
                    </div>
                </div>
            </div>

            <style jsx>{`
                @keyframes loading {
                    0% { transform: scaleX(0); }
                    100% { transform: scaleX(1); }
                }
                .animate-spin-slow {
                    animation: spin 8s linear infinite;
                }
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                @keyframes shake {
                    0%, 100% { transform: translateX(0); }
                    25% { transform: translateX(-5px); }
                    75% { transform: translateX(5px); }
                }
                .animate-shake {
                    animation: shake 0.2s ease-in-out 0s 2;
                }
            `}</style>
        </div>
    );
};

export default CustomerLogin;
