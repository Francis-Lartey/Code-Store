import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ThermometerSnowflake, 
  LogOut, 
  User, 
  LayoutDashboard, 
  PackageOpen, 
  ShoppingCart, 
  Building2, 
  Users, 
  FilePieChart, 
  ShieldCheck,
  CheckCircle,
  HelpCircle,
  Clock,
  ExternalLink
} from 'lucide-react';

import Login from './components/Login';
import Dashboard from './components/Dashboard';
import Inventory from './components/Inventory';
import SalesPOS from './components/SalesPOS';
import Suppliers from './components/Suppliers';
import Customers from './components/Customers';
import Reports from './components/Reports';
import UsersAdmin from './components/UsersAdmin';

export default function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('cs_token'));
  const [user, setUser] = useState<any | null>(() => {
    const cached = localStorage.getItem('cs_user');
    return cached ? JSON.parse(cached) : null;
  });

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [healthStatus, setHealthStatus] = useState<'ok' | 'checking' | 'failed'>('checking');
  const [timeStr, setTimeStr] = useState('');

  // Auto-redirect salesperson to Checkout directly
  useEffect(() => {
    if (user) {
      if (user.role === 'Salesperson') {
        setActiveTab('sales');
      } else {
        setActiveTab('dashboard');
      }
    }
  }, [user]);

  // Check backend server connection health
  useEffect(() => {
    const checkHealth = async () => {
      try {
        const response = await fetch('/api/health');
        if (response.ok) {
          setHealthStatus('ok');
        } else {
          setHealthStatus('failed');
        }
      } catch {
        setHealthStatus('failed');
      }
    };
    checkHealth();
  }, []);

  // Sync real-time ticks
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString());
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleLoginSuccess = (newToken: string, newUser: any) => {
    localStorage.setItem('cs_token', newToken);
    localStorage.setItem('cs_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const handleLogout = () => {
    localStorage.removeItem('cs_token');
    localStorage.removeItem('cs_user');
    setToken(null);
    setUser(null);
    setActiveTab('dashboard');
  };

  // Nav items based on roles
  const getNavItems = () => {
    if (!user) return [];

    const items = [];

    // Dashboard available to Admin & Managers
    if (user.role === 'Admin' || user.role === 'Manager') {
      items.push({ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard });
      items.push({ id: 'inventory', label: 'Consignments Catalog', icon: PackageOpen });
    }

    // Sales POS available to everyone
    items.push({ id: 'sales', label: 'Checkout POS', icon: ShoppingCart });

    // Sourcing available to Admin & Manager
    if (user.role === 'Admin' || user.role === 'Manager') {
      items.push({ id: 'suppliers', label: 'External Sourcing', icon: Building2 });
    }

    // Customers directory available to everyone
    items.push({ id: 'customers', label: 'Loyalty Database', icon: Users });

    // Analytical reports available to Admin & Manager
    if (user.role === 'Admin' || user.role === 'Manager') {
      items.push({ id: 'reports', label: 'Financial Audits', icon: FilePieChart });
    }

    // Users administration restricted strictly to Admin
    if (user.role === 'Admin') {
      items.push({ id: 'usersAdmin', label: 'Staff Credentials', icon: ShieldCheck });
    }

    return items;
  };

  const renderActiveTabContent = () => {
    if (!token || !user) return null;

    switch (activeTab) {
      case 'dashboard':
        return <Dashboard token={token} userRole={user.role} onNavigate={(tab) => setActiveTab(tab)} />;
      case 'inventory':
        return <Inventory token={token} userRole={user.role} />;
      case 'sales':
        return <SalesPOS token={token} userRole={user.role} />;
      case 'suppliers':
        return <Suppliers token={token} userRole={user.role} />;
      case 'customers':
        return <Customers token={token} userRole={user.role} />;
      case 'reports':
        return <Reports token={token} userRole={user.role} />;
      case 'usersAdmin':
        return <UsersAdmin token={token} adminUserId={user.id} />;
      default:
        return <div className="text-slate-500 font-mono text-center py-10">Module index unconfigured.</div>;
    }
  };

  if (!token || !user) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  const navItems = getNavItems();

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-100 antialiased flex flex-col md:flex-row">
      
      {/* SIDEBAR NAVIGATION PANEL */}
      <aside 
        className="w-full md:w-64 border-b md:border-b-0 md:border-r border-slate-900 bg-slate-950 flex flex-col justify-between shrink-0"
        id="sidebar_navigation_panel"
      >
        <div className="flex flex-col">
          {/* Logo Brand Header */}
          <div className="p-6 border-b border-slate-900 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <ThermometerSnowflake className="h-5.5 w-5.5 animate-pulse" />
            </div>
            <div>
              <span className="font-display font-extrabold text-sm uppercase tracking-wider text-white">Cold Store Pro</span>
              <span className="text-[10px] text-slate-500 block leading-none mt-1">Enterprise Logistics</span>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="p-4 space-y-1" id="nav_items_list">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              
              return (
                <button
                  key={item.id}
                  id={`nav-item-${item.id}`}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full cursor-pointer flex items-center gap-3 py-2.5 px-4 rounded-xl text-xs font-semibold tracking-wide transition relative ${
                    isActive 
                      ? 'bg-cyan-600/10 text-cyan-400 border border-cyan-500/20' 
                      : 'text-slate-400 hover:text-white hover:bg-slate-900/40 border border-transparent'
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" />
                  <span>{item.label}</span>
                  {isActive && (
                    <motion.div 
                      layoutId="active-indicator"
                      className="absolute right-0 h-4 w-1 bg-cyan-400 rounded-l-full"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Card & Logout Button */}
        <div className="p-4 border-t border-slate-900 space-y-3 bg-slate-950/40">
          <div className="flex items-center gap-3 bg-slate-900/40 p-3 rounded-xl border border-slate-900">
            <div className="h-9 w-9 bg-slate-900 border border-slate-800 text-slate-400 rounded-lg flex items-center justify-center font-bold">
              <User className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate leading-none">{user.name}</p>
              <span className={`text-[9px] uppercase font-bold tracking-wider mt-1 inline-block ${
                user.role === 'Admin' 
                  ? 'text-cyan-405' 
                  : user.role === 'Manager' 
                    ? 'text-purple-400' 
                    : 'text-emerald-400'
              }`}>
                🛡️ {user.role}
              </span>
            </div>
          </div>

          <button
            id="logout-action-trigger"
            type="button"
            onClick={handleLogout}
            className="w-full cursor-pointer py-2 px-4 rounded-xl bg-slate-900 hover:bg-red-950/10 hover:text-red-400 border border-slate-800 text-xs font-bold text-slate-400 flex items-center justify-center gap-2 transition"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout session</span>
          </button>
        </div>
      </aside>

      {/* CORE WORKSPACE SPACE */}
      <main className="flex-1 flex flex-col min-w-0" id="core_workspace">
        {/* Top telemetry bar */}
        <header className="h-16 border-b border-slate-900 bg-slate-950/80 px-6 backdrop-blur-md flex items-center justify-between shrink-0 z-10 select-none">
          <div className="flex items-center gap-4">
            {/* Health status check */}
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500 font-medium">Core Connection:</span>
              {healthStatus === 'checking' ? (
                <span className="flex items-center gap-1.5 text-slate-400 font-mono text-[11px]">
                  <span className="h-1.5 w-1.5 bg-slate-400 rounded-full animate-pulse"></span>
                  Checking telemetry...
                </span>
              ) : healthStatus === 'ok' ? (
                <span className="flex items-center gap-1.5 text-emerald-400 font-semibold font-mono text-[11px]">
                  <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full"></span>
                  ONLINE
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-red-400 font-bold font-mono text-[11px]">
                  <span className="h-1.5 w-1.5 bg-red-500 rounded-full animate-bounce"></span>
                  CONNECTIVITY FAIL
                </span>
              )}
            </div>
          </div>

          {/* Current system UTC metadata ticks */}
          <div className="flex items-center gap-4 text-xs font-mono text-slate-500">
            <div className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-cyan-400" />
              <span>{timeStr || 'Scanning...'}</span>
            </div>
            <div className="hidden sm:block border-l border-slate-800 h-4"></div>
            <div className="hidden sm:flex items-center gap-1 hover:text-white transition">
              <ExternalLink className="h-3.5 w-3.5 text-slate-500" />
              <span>Sourcing Grid Node 4A</span>
            </div>
          </div>
        </header>

        {/* ACTIVE Tab viewport container */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-950 pb-16">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15, ease: 'easeInOut' }}
            >
              {renderActiveTabContent()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
