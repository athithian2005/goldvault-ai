import { BrowserRouter as Router, Routes, Route, Link, useLocation, Navigate, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, CreditCard, AlertTriangle, TrendingUp, Archive, DollarSign, FilePlus, LogOut } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import LoanList from './pages/LoanList';
import RiskAlerts from './pages/RiskAlerts';
import ProfitForecast from './pages/ProfitForecast';
import CustomerLoanEntry from './pages/CustomerLoanEntry';
import VaultRelease from './pages/VaultRelease';
import CashDrawer from './pages/CashDrawer';
import ExecutiveDashboard from './pages/ExecutiveDashboard';
import StaffAccounts from './pages/StaffAccounts';
import AdminLogin from './pages/AdminLogin';
import { clearAdminSession, getCurrentRole } from './utils/auth';

// New Customer Pages
import CustomerLogin from './pages/CustomerLogin';
import CustomerDashboard from './pages/CustomerDashboard';

function AdminLayout({ children }) {
  const navigate = useNavigate();
  const role = getCurrentRole();

  const handleLogout = () => {
    clearAdminSession();
    navigate('/admin/login');
  };

  return (
    <div className="flex h-screen bg-gray-950 font-sans text-gray-200 selection:bg-yellow-500/30 overflow-hidden relative">
      {/* Background Ambience */}
      <div className="absolute top-[-5%] left-[-5%] w-[400px] h-[400px] bg-yellow-600/10 rounded-full blur-[120px] mix-blend-screen pointer-events-none"></div>

      {/* Sidebar */}
      <div className="w-72 glass-panel-dark border-r border-gray-800/60 flex-shrink-0 flex flex-col z-10 relative">
        <div className="p-6 font-bold text-3xl tracking-tight flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-400 to-amber-600 flex items-center justify-center shadow-[0_0_15px_rgba(217,119,6,0.4)]">
            <span className="text-white text-lg font-black">G</span>
          </div>
          <span className="text-white">Gold<span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-amber-500">Loan</span></span>
        </div>
        <nav className="mt-8 flex flex-col gap-2 px-4 flex-1 overflow-y-auto custom-scrollbar">
          <p className="px-4 text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Main Menu</p>
          <Link to="/" className="flex items-center gap-4 p-3.5 rounded-xl hover:bg-white/[0.04] text-gray-300 hover:text-yellow-400 transition group border border-transparent hover:border-gray-800/50">
            <LayoutDashboard size={20} className="group-hover:text-yellow-400 transition-colors" /> <span className="font-semibold">Home</span>
          </Link>
          {(role === 'ADMIN' || role === 'AUDITOR') && (
            <Link to="/admin/dashboard" className="flex items-center gap-4 p-3.5 rounded-xl hover:bg-white/[0.04] text-gray-300 hover:text-orange-400 transition group border border-transparent hover:border-gray-800/50">
              <TrendingUp size={20} className="group-hover:text-orange-400 transition-colors" /> <span className="font-semibold">Exec Dashboard</span>
            </Link>
          )}
          <Link to="/loans" className="flex items-center gap-4 p-3.5 rounded-xl hover:bg-white/[0.04] text-gray-300 hover:text-green-400 transition group border border-transparent hover:border-gray-800/50">
            <CreditCard size={20} className="group-hover:text-green-400 transition-colors" /> <span className="font-semibold">Active Loans</span>
          </Link>
          {(role === 'ADMIN' || role === 'STAFF') && (
            <Link to="/new-loan" className="flex items-center gap-4 p-3.5 rounded-xl hover:bg-white/[0.04] text-gray-300 hover:text-indigo-400 transition group border border-transparent hover:border-gray-800/50">
              <FilePlus size={20} className="group-hover:text-indigo-400 transition-colors" /> <span className="font-semibold">New Entry</span>
            </Link>
          )}
          {role === 'ADMIN' && (
            <Link to="/staff-accounts" className="flex items-center gap-4 p-3.5 rounded-xl hover:bg-white/[0.04] text-gray-300 hover:text-cyan-400 transition group border border-transparent hover:border-gray-800/50">
              <Users size={20} className="group-hover:text-cyan-400 transition-colors" /> <span className="font-semibold">Staff Accounts</span>
            </Link>
          )}

          <div className="my-4 h-px bg-gray-800/50 mx-4"></div>
          <p className="px-4 text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Operations</p>

          {(role === 'ADMIN' || role === 'STAFF') && (
            <Link to="/cash-drawer" className="flex items-center gap-4 p-3.5 rounded-xl hover:bg-white/[0.04] text-gray-300 hover:text-yellow-500 transition group border border-transparent hover:border-gray-800/50">
              <DollarSign size={20} className="group-hover:text-yellow-500 transition-colors" /> <span className="font-semibold">Cash Drawer</span>
            </Link>
          )}
          {role === 'ADMIN' && (
            <Link to="/vault" className="flex items-center gap-4 p-3.5 rounded-xl hover:bg-white/[0.04] text-gray-300 hover:text-emerald-500 transition group border border-transparent hover:border-gray-800/50">
              <Archive size={20} className="group-hover:text-emerald-500 transition-colors" /> <span className="font-semibold">Vault Control</span>
            </Link>
          )}

          <div className="my-4 h-px bg-gray-800/50 mx-4"></div>
          <p className="px-4 text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">AI Insights</p>

          {role === 'ADMIN' && (
            <>
              <Link to="/alerts" className="flex items-center gap-4 p-3.5 rounded-xl hover:bg-white/[0.04] text-gray-300 hover:text-red-400 transition group border border-transparent hover:border-gray-800/50">
                <AlertTriangle size={20} className="group-hover:text-red-400 transition-colors" /> <span className="font-semibold">Risk & Frauds</span>
              </Link>
              <Link to="/forecast" className="flex items-center gap-4 p-3.5 rounded-xl hover:bg-white/[0.04] text-gray-300 hover:text-purple-400 transition group border border-transparent hover:border-gray-800/50">
                <TrendingUp size={20} className="group-hover:text-purple-400 transition-colors" /> <span className="font-semibold">Profit Forecast</span>
              </Link>
            </>
          )}
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden relative z-10">
        {/* Header */}
        <header className="h-20 glass-panel-dark border-b border-gray-800/60 flex items-center justify-between px-8 flex-shrink-0">
          <h2 className="text-xl font-bold text-white tracking-wide">Admin Command Center</h2>
          <div className="flex items-center gap-5">
            <Link to="/customer/login" className="text-sm border border-gray-700 hover:border-yellow-500/50 text-gray-300 hover:text-yellow-400 py-2 px-5 rounded-full transition-all flex items-center gap-2 font-semibold">
              Client Portal <span>&#8599;</span>
            </Link>
            <button
              onClick={handleLogout}
              className="text-sm border border-gray-700 hover:border-red-500/50 text-gray-300 hover:text-red-400 py-2 px-4 rounded-full transition-all flex items-center gap-2 font-semibold"
            >
              Logout <LogOut size={14} />
            </button>
            <div className="flex items-center gap-3 border-l border-gray-800 pl-5">
              <div className="text-right">
                <p className="text-sm font-bold text-white">{localStorage.getItem('admin_name') || 'System Admin'}</p>
                <p className="text-xs text-emerald-400 font-medium tracking-wider">ONLINE</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-gray-800 border border-gray-700 flex items-center justify-center">
                <Users size={18} className="text-gray-400" />
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-transparent p-8 custom-scrollbar relative z-0">
          {children}
        </main>
      </div>
    </div>
  );
}

function RequireAdminAuth({ children }) {
  const role = getCurrentRole();
  if (!role) {
    return <Navigate to="/admin/login" replace />;
  }
  return children;
}

function RequireRole({ roles, children }) {
  const role = getCurrentRole();
  if (!role) return <Navigate to="/admin/login" replace />;
  if (!roles.includes(role)) return <Navigate to="/" replace />;
  return children;
}

function MainApp() {
  const location = useLocation();
  const isCustomerRoute = location.pathname.startsWith('/customer/') || location.pathname === '/customer';
  const isAdminLoginRoute = location.pathname === '/admin/login';

  if (isCustomerRoute) {
    return (
      <Routes>
        <Route path="/customer/login" element={<CustomerLogin />} />
        <Route path="/customer/dashboard" element={<CustomerDashboard />} />
      </Routes>
    );
  }

  if (isAdminLoginRoute) {
    return (
      <Routes>
        <Route path="/admin/login" element={<AdminLogin />} />
      </Routes>
    );
  }

  return (
    <RequireAdminAuth>
      <AdminLayout>
        <Routes>
          <Route path="/" element={getCurrentRole() === 'ADMIN' ? <Dashboard /> : (getCurrentRole() === 'AUDITOR' ? <ExecutiveDashboard /> : <LoanList />)} />
          <Route path="/admin/dashboard" element={<RequireRole roles={['ADMIN', 'AUDITOR']}><ExecutiveDashboard /></RequireRole>} />
          <Route path="/loans" element={<LoanList />} />
          <Route path="/new-loan" element={<RequireRole roles={['ADMIN', 'STAFF']}><CustomerLoanEntry /></RequireRole>} />
          <Route path="/staff-accounts" element={<RequireRole roles={['ADMIN']}><StaffAccounts /></RequireRole>} />
          <Route path="/cash-drawer" element={<RequireRole roles={['ADMIN', 'STAFF']}><CashDrawer /></RequireRole>} />
          <Route path="/vault" element={<RequireRole roles={['ADMIN']}><VaultRelease /></RequireRole>} />
          <Route path="/alerts" element={<RequireRole roles={['ADMIN']}><RiskAlerts /></RequireRole>} />
          <Route path="/forecast" element={<RequireRole roles={['ADMIN']}><ProfitForecast /></RequireRole>} />
        </Routes>
      </AdminLayout>
    </RequireAdminAuth>
  );
}

function App() {
  return (
    <Router>
      <MainApp />
    </Router>
  );
}

export default App;
