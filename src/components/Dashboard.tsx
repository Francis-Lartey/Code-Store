import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend,
  CartesianGrid
} from 'recharts';
import { 
  TrendingUp, 
  AlertTriangle, 
  Activity, 
  Users, 
  MessageSquare, 
  Send, 
  Clock, 
  CheckCircle,
  Thermometer,
  CalendarDays
} from 'lucide-react';
import { DashboardStats, AppNotification, Product } from '../types';

interface DashboardProps {
  token: string;
  userRole: string;
  onNavigate: (tab: string) => void;
}

export default function Dashboard({ token, userRole, onNavigate }: DashboardProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [chartData, setChartData] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [whatsappPhone, setWhatsappPhone] = useState('+1 (555) 725-3490');
  const [whatsappMessage, setWhatsappMessage] = useState('');
  const [isSendingWhatsApp, setIsSendingWhatsApp] = useState(false);
  const [whatsappStatus, setWhatsappStatus] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      
      const [statsRes, chartRes, notifRes, prodRes] = await Promise.all([
        fetch('/api/reports/summary', { headers }),
        fetch('/api/reports/charts/weekly', { headers }),
        fetch('/api/notifications', { headers }),
        fetch('/api/products', { headers })
      ]);

      if (statsRes.ok && chartRes.ok && notifRes.ok && prodRes.ok) {
        const statsData = await statsRes.json();
        const chartData = await chartRes.json();
        const notifData = await notifRes.json();
        const prodData = await prodRes.json();

        setStats(statsData);
        setChartData(chartData);
        setNotifications(notifData);
        setProducts(prodData);
      }
    } catch (err) {
      console.error('Error fetching dashboard statistics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 30000); // Poll every 30 seconds
    return () => clearInterval(interval);
  }, [token]);

  const handleReadNotification = async (id: string) => {
    try {
      const response = await fetch(`/api/notifications/${id}/read`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
        // Refresh counter statistics
        fetchDashboardData();
      }
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const handleReadAll = async () => {
    try {
      const response = await fetch('/api/notifications/read-all', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
        fetchDashboardData();
      }
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  };

  const handleSendWhatsApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!whatsappMessage.trim()) return;

    setIsSendingWhatsApp(true);
    setWhatsappStatus(null);

    try {
      const response = await fetch('/api/notifications/whatsapp', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ phone: whatsappPhone, message: whatsappMessage })
      });

      const resData = await response.json();
      if (response.ok) {
        setWhatsappStatus({
          type: 'success',
          text: `WhatsApp alert successfully delivered to ${whatsappPhone} (Simulator Active).`
        });
        setWhatsappMessage('');
      } else {
        throw new Error(resData.message || 'Failure dispatching notification');
      }
    } catch (err: any) {
      setWhatsappStatus({
        type: 'error',
        text: err.message || 'Verification failed.'
      });
    } finally {
      setIsSendingWhatsApp(false);
    }
  };

  const handlePrefillAlertText = (notif: AppNotification) => {
    let text = `[COLD STORE URGENT WARNING] \nType: ${notif.type.replace('_', ' ')}\nAlert: ${notif.message}\nDate Sent: ${new Date().toLocaleString()}`;
    setWhatsappMessage(text);
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-cyan-500 border-t-transparent mx-auto"></div>
          <p className="mt-4 text-sm text-slate-400">Assembling cold room telemetry boards...</p>
        </div>
      </div>
    );
  }

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold font-sans tracking-tight text-white">Cold Store Live Dashboard</h1>
          <p className="text-xs text-slate-400 mt-1">Real-time telemetry, shelf-life monitoring, and POS operations summary.</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-slate-900 border border-slate-800 px-4 py-2 text-xs">
          <Clock className="h-4 w-4 text-cyan-400" />
          <span className="text-slate-300 font-medium">Automatic refresh Active (30s)</span>
        </div>
      </div>

      {/* KPI Bento Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Today's Sales */}
        <div 
          onClick={() => onNavigate('sales')}
          className="rounded-xl border border-slate-800 bg-slate-950 p-5 shadow-sm hover:border-slate-700/80 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Today's Revenue</span>
            <div className="rounded-lg bg-cyan-950/40 p-2 text-cyan-400 border border-cyan-900/30">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold font-mono text-white">${stats?.totalSalesToday?.toFixed(2) || '0.00'}</h3>
            <p className="text-[11px] text-slate-500 mt-1">Monthly total: <span className="text-slate-300 font-mono">${stats?.totalSalesMonth?.toFixed(2) || '0.00'}</span></p>
          </div>
        </div>

        {/* Today's Profit */}
        <div 
          onClick={() => onNavigate('reports')}
          className="rounded-xl border border-slate-800 bg-slate-950 p-5 shadow-sm hover:border-slate-700/80 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Formulated Profits</span>
            <div className="rounded-lg bg-emerald-950/40 p-2 text-emerald-400 border border-emerald-900/30">
              <Activity className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold font-mono text-white">${stats?.totalProfitToday?.toFixed(2) || '0.00'}</h3>
            <p className="text-[11px] text-slate-500 mt-1">Monthly profit: <span className="text-slate-300 font-mono">${stats?.totalProfitMonth?.toFixed(2) || '0.00'}</span></p>
          </div>
        </div>

        {/* Low Stock Warning */}
        <div 
          onClick={() => onNavigate('inventory')}
          className={`rounded-xl border p-5 shadow-sm hover:brightness-110 transition cursor-pointer ${
            stats && stats.lowStockCount > 0 
              ? 'border-amber-900/40 bg-amber-950/5 text-amber-100' 
              : 'border-slate-800 bg-slate-950 text-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Low Stock Alerts</span>
            <div className={`rounded-lg p-2 border ${
              stats && stats.lowStockCount > 0 
                ? 'bg-amber-950/50 text-amber-400 border-amber-900/30' 
                : 'bg-slate-905/40 text-slate-500 border-slate-800'
            }`}>
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold font-mono text-white">{stats?.lowStockCount || '0'}</h3>
            <p className="text-[11px] text-slate-400 mt-1">Requires immediate restocking orders</p>
          </div>
        </div>

        {/* Expired Products Card */}
        <div 
          onClick={() => onNavigate('inventory')}
          className={`rounded-xl border p-5 shadow-sm hover:brightness-110 transition cursor-pointer ${
            stats && stats.expiredCount > 0 
              ? 'border-red-900/40 bg-red-950/5 text-red-100' 
              : 'border-slate-800 bg-slate-950 text-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Expired Batches</span>
            <div className={`rounded-lg p-2 border ${
              stats && stats.expiredCount > 0 
                ? 'bg-red-950/50 text-red-400 border-red-900/30' 
                : 'bg-slate-905/40 text-slate-500 border-slate-800'
            }`}>
              <Thermometer className="h-4 w-4 text-red-500" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold font-mono text-white">{stats?.expiredCount || '0'}</h3>
            <p className="text-[11px] text-slate-400 mt-1">
              {stats && stats.expiringSoonCount > 0 ? `${stats.expiringSoonCount} near expiry (14 days)` : 'Healthy shelf state'}
            </p>
          </div>
        </div>
      </div>

      {/* Main Analytics: Chart & WhatsApp Alerts */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Weekly Chart */}
        <div className="p-6 rounded-xl border border-slate-800 bg-slate-950 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-white">Visual Sourcing & Sales Streams</h2>
              <p className="text-xs text-slate-500 mt-0.5">Dual-layer display of aggregate revenue vs profit margins over the baseline 7 days.</p>
            </div>
          </div>
          
          <div className="h-72 w-full mt-4">
            {chartData && chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="dayName" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#020617', borderColor: '#1e293b', borderRadius: '8px' }}
                    labelClassName="text-slate-400 font-semibold text-xs"
                    itemStyle={{ fontSize: '11px', padding: '1px 0' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', marginTop: '10px' }} />
                  <Area type="monotone" name="Gross Revenue" dataKey="sales" stroke="#06b6d4" strokeWidth={2} fillOpacity={1} fill="url(#colorSales)" />
                  <Area type="monotone" name="Net Profit Margins" dataKey="profit" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorProfit)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-slate-500 text-xs font-mono">
                Awaiting sales transactions entries to populate metrics...
              </div>
            )}
          </div>
        </div>

        {/* WhatsApp Mobile Alert Dispatcher */}
        <div className="p-6 rounded-xl border border-slate-800 bg-slate-950 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="p-1.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-900/30">
                <MessageSquare className="h-4 w-4" />
              </div>
              <h2 className="text-base font-bold text-white">WhatsApp Alert Dispatcher</h2>
            </div>
            <p className="text-xs text-slate-500">
              Transmit low stock warnings or critical cold-room temperature alerts instantly to floor staff.
            </p>

            <form onSubmit={handleSendWhatsApp} className="mt-4 space-y-3">
              <div>
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                  On-Duty Operator Mobile No.
                </label>
                <input
                  type="text"
                  value={whatsappPhone}
                  onChange={(e) => setWhatsappPhone(e.target.value)}
                  placeholder="e.g. +1 555 123 4567"
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Broadcast Alert Message
                </label>
                <textarea
                  rows={4}
                  value={whatsappMessage}
                  onChange={(e) => setWhatsappMessage(e.target.value)}
                  placeholder="Select any alert on the list below to pre-populate message content, or type here custom thermal updates..."
                  className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white outline-none focus:border-emerald-500 resize-none font-sans"
                />
              </div>

              {whatsappStatus && (
                <div className={`p-3 rounded-lg text-xs border ${
                  whatsappStatus.type === 'success' 
                    ? 'bg-emerald-950/40 text-emerald-300 border-emerald-900/30' 
                    : 'bg-red-950/40 text-red-300 border-red-900/30'
                }`}>
                  {whatsappStatus.text}
                </div>
              )}

              <button
                id="send-whatsapp-trigger"
                type="submit"
                disabled={isSendingWhatsApp || !whatsappMessage.trim()}
                className="w-full cursor-pointer flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 active:scale-98 transition text-xs font-semibold text-white disabled:opacity-50"
              >
                <Send className="h-3 w-3" />
                {isSendingWhatsApp ? 'Broadcasting Alert...' : 'Simulate WhatsApp Delivery'}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Expiry Alarm & Inventory Alerts Feed */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Critical Alerts Console */}
        <div className="p-6 rounded-xl border border-slate-800 bg-slate-950">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75 animate-bounce"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
              </span>
              Risk Alerts Console ({unreadCount} unread)
            </h2>
            {unreadCount > 0 && (
              <button 
                id="dismiss-all-notifs"
                type="button"
                onClick={handleReadAll}
                className="text-slate-500 hover:text-white text-xs cursor-pointer"
              >
                Clear Alarm list
              </button>
            )}
          </div>

          <div className="space-y-2 max-h-80 overflow-y-auto">
            {notifications.length > 0 ? (
              notifications.map((n) => (
                <div 
                  key={n.id} 
                  className={`p-3 rounded-lg border flex flex-col justify-between gap-2.5 ${
                    n.read 
                      ? 'bg-slate-950 border-slate-800/60 opacity-60' 
                      : n.type === 'Expiry_Alert'
                        ? 'bg-red-950/10 border-red-900/30 text-slate-200'
                        : 'bg-amber-950/10 border-amber-900/30 text-slate-200'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <span className="mt-1">
                      {n.type === 'Expiry_Alert' ? (
                        <span className="text-red-400 text-xs">🛑</span>
                      ) : (
                        <span className="text-amber-400 text-xs">⚠️</span>
                      )}
                    </span>
                    <div className="flex-1">
                      <p className="text-xs">{n.message}</p>
                      <span className="text-[10px] text-slate-500 block mt-1">{new Date(n.timestamp).toLocaleString()}</span>
                    </div>
                  </div>
                  
                  <div className="flex justify-end gap-2 border-t border-slate-900/40 pt-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handlePrefillAlertText(n)}
                      className="cursor-pointer text-[10px] bg-slate-900 hover:bg-slate-800 text-slate-300 font-medium px-2 py-1 rounded border border-slate-800 flex items-center gap-1.5"
                    >
                      💬 Stage Message
                    </button>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => handleReadNotification(n.id)}
                        className="cursor-pointer text-[10px] bg-cyan-950/80 hover:bg-cyan-900 text-cyan-300 px-2 py-1 rounded border border-cyan-900/30 flex items-center gap-1"
                      >
                        <CheckCircle className="h-3 w-3" /> Dismiss Alert
                      </button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-slate-600 text-xs font-mono">
                No active cooling or inventory warnings registered. Good job!
              </div>
            )}
          </div>
        </div>

        {/* Space Temperature Guidelines & Quick Search */}
        <div className="p-6 rounded-xl border border-slate-800 bg-slate-950 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2 mb-2">
              <Thermometer className="h-4 w-4 text-cyan-400" />
              Thermal Storage Specifications Reference
            </h2>
            <p className="text-sm text-slate-400">
              Approved cold store temperature ranges and zones for various food products.
            </p>
            
            <div className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between items-center bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <span className="font-semibold text-red-300">Deep Frozen Meats</span>
                <span className="font-mono bg-red-950 text-red-400 px-2 py-0.5 rounded border border-red-900/30">-18°C to -25°C</span>
              </div>
              <div className="flex justify-between items-center bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <span className="font-semibold text-blue-300">Frozen Seafood</span>
                <span className="font-mono bg-blue-950 text-blue-400 px-2 py-0.5 rounded border border-blue-900/30">-20°C to -30°C</span>
              </div>
              <div className="flex justify-between items-center bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <span className="font-semibold text-cyan-300">Dairy Storage</span>
                <span className="font-mono bg-cyan-950 text-cyan-400 px-2 py-0.5 rounded border border-cyan-900/30">0°C to 4°C</span>
              </div>
              <div className="flex justify-between items-center bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <span className="font-semibold text-purple-300">Pharmaceuticals/Vaccines</span>
                <span className="font-mono bg-purple-950 text-purple-400 px-2 py-0.5 rounded border border-purple-900/30">2°C to 8°C</span>
              </div>
              <div className="flex justify-between items-center bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <span className="font-semibold text-emerald-300">Fresh Produce</span>
                <span className="font-mono bg-emerald-950 text-emerald-400 px-2 py-0.5 rounded border border-emerald-900/30">4°C to 8°C</span>
              </div>
            </div>
          </div>

          <div className="mt-4 border-t border-slate-800/80 pt-4">
            <div className="flex gap-2 items-center text-xs text-slate-500">
              <CalendarDays className="h-4 w-4 text-slate-400" />
              <span>Ensure FIFO (First-In, First-Out) rotation parameters are followed upon newly arrived consignments.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
