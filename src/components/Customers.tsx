import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Users, 
  UserPlus, 
  Edit, 
  Trash2, 
  Award, 
  Phone, 
  Mail, 
  CalendarDays, 
  History,
  X,
  ShieldCheck,
  Star
} from 'lucide-react';
import { Customer, Sale } from '../types';

interface CustomerProps {
  token: string;
  userRole: string;
}

export default function Customers({ token, userRole }: CustomerProps) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);

  // Selected customer for history drilldown
  const [activeCustomer, setActiveCustomer] = useState<Customer | null>(null);

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  // Form State
  const [custForm, setCustForm] = useState({
    name: '',
    phone: '',
    email: '',
    loyaltyPoints: '0'
  });

  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const canDelete = userRole === 'Admin' || userRole === 'Manager';

  const fetchData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const [custRes, salesRes] = await Promise.all([
        fetch('/api/customers', { headers }),
        fetch('/api/sales', { headers })
      ]);

      if (custRes.ok && salesRes.ok) {
        const custData = await custRes.json();
        const salesData = await salesRes.json();
        setCustomers(custData);
        setSales(salesData);
      }
    } catch (err) {
      console.error('Failed to load customers list:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    const payload = {
      ...custForm,
      loyaltyPoints: Number(custForm.loyaltyPoints)
    };

    try {
      let url = '/api/customers';
      let method = 'POST';

      if (editingCustomer) {
        url = `/api/customers/${editingCustomer.id}`;
        method = 'PUT';
      }

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Action execution failed');
      }

      setSuccessMsg(editingCustomer ? 'Loyalty member details updated.' : `Registered Customer [${data.name}] successfully.`);
      setIsModalOpen(false);
      setCustForm({ name: '', phone: '', email: '', loyaltyPoints: '0' });
      fetchData();
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred.');
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete client "${name}" loyalty account?`)) return;

    try {
      const response = await fetch(`/api/customers/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        setSuccessMsg('Loyalty account purged successfully.');
        if (activeCustomer?.id === id) setActiveCustomer(null);
        fetchData();
      } else {
        const data = await response.json();
        throw new Error(data.message || 'Operation failed');
      }
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const openAddModal = () => {
    setEditingCustomer(null);
    setCustForm({ name: '', phone: '', email: '', loyaltyPoints: '0' });
    setIsModalOpen(true);
  };

  const openEditModal = (c: Customer) => {
    setEditingCustomer(c);
    setCustForm({
      name: c.name,
      phone: c.phone,
      email: c.email || '',
      loyaltyPoints: String(c.loyaltyPoints)
    });
    setIsModalOpen(true);
  };

  const getCustomerSalesHistory = (customerId: string) => {
    return sales.filter(s => s.customerId === customerId);
  };

  // Determine Loyalty Tier Classification
  const getLoyaltyTier = (points: number) => {
    if (points >= 500) return { name: 'Platinum Wholesale VIP', color: 'text-cyan-400 bg-cyan-950/40 border-cyan-900/30' };
    if (points >= 200) return { name: 'Gold Premium Sourced', color: 'text-amber-400 bg-amber-950/40 border-amber-900/30' };
    return { name: 'Standard Sourcing Partner', color: 'text-slate-400 bg-slate-900/40 border-slate-800' };
  };

  if (loading) {
    return (
      <div className="flex h-[40vh] items-center justify-center">
        <div className="text-center p-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-cyan-500 border-t-transparent mx-auto"></div>
          <p className="mt-4 text-xs text-slate-400">Querying loyalty ledgers and purchase summaries...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between font-sans">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Loyalty Members & Customer Accounts</h1>
          <p className="text-xs text-slate-400 mt-1">Configure retail/wholesale customers, edit active reward balances, and investigate purchase histories.</p>
        </div>
        <button
          id="btn-add-customer"
          type="button"
          onClick={openAddModal}
          className="cursor-pointer bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow"
        >
          <UserPlus className="h-4 w-4" />
          Add Loyalty Customer
        </button>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-900/30 text-emerald-300 text-xs flex items-center gap-2">
          <span>✔️</span>
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-950/20 border border-red-900/30 text-red-400 text-xs flex items-center gap-2">
          <span>⚠️</span>
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* LEFT: Customer List */}
        <div className="p-5 rounded-xl border border-slate-800 bg-slate-950 lg:col-span-2 space-y-4">
          <h2 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-900 pb-3">
            <Users className="h-4.5 w-4.5 text-cyan-400" />
            Registered Loyalty Members ({customers.length})
          </h2>

          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
            {customers.map((c) => {
              const tier = getLoyaltyTier(c.loyaltyPoints);
              const isSelected = activeCustomer?.id === c.id;

              return (
                <div 
                  key={c.id}
                  onClick={() => setActiveCustomer(c)}
                  className={`p-4 rounded-xl border transition cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isSelected 
                      ? 'border-cyan-500 bg-cyan-950/5' 
                      : 'border-slate-850 bg-slate-900/10 hover:border-slate-800 hover:bg-slate-900/35'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-xs">{c.name}</span>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border uppercase ${tier.color}`}>
                        {tier.name}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-500 text-[11px] font-mono">
                      <span className="flex items-center gap-1">
                        <Phone className="h-3 w-3 text-slate-600" />
                        {c.phone}
                      </span>
                      {c.email && (
                        <span className="flex items-center gap-1">
                          <Mail className="h-3 w-3 text-slate-600" />
                          {c.email}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <CalendarDays className="h-3 w-3 text-slate-600" />
                        Since {new Date(c.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {/* Actions & points */}
                  <div className="flex items-center gap-3 self-end sm:self-auto shrink-0 touch-target pt-2 sm:pt-0">
                    <div className="text-right">
                      <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider block">Balance Points</span>
                      <span className="font-mono text-xs font-extrabold text-cyan-400 flex items-center gap-1.5 justify-end">
                        <Award className="h-4 w-4 text-amber-500 shrink-0" />
                        {c.loyaltyPoints} pts
                      </span>
                    </div>

                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); openEditModal(c); }}
                        className="cursor-pointer p-1.5 rounded bg-slate-900 border border-slate-850 hover:text-white text-slate-400"
                        title="Update details"
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleDelete(c.id, c.name); }}
                          className="cursor-pointer p-1.5 rounded bg-red-950/10 border border-red-900/30 hover:text-red-400 text-slate-400"
                          title="Purge profile"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT: Selected Customer History & Mileposts */}
        <div className="space-y-6">
          {/* History ledger panel */}
          <div className="p-5 rounded-xl border border-slate-800 bg-slate-950 min-h-[250px] flex flex-col justify-between">
            {activeCustomer ? (
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-900 pb-2 mb-3">
                  <History className="h-4.5 w-4.5 text-cyan-440" />
                  Sourcing History: {activeCustomer.name}
                </h3>

                <div className="space-y-3 max-h-[300px] overflow-y-auto">
                  {getCustomerSalesHistory(activeCustomer.id).length > 0 ? (
                    getCustomerSalesHistory(activeCustomer.id).map((sale) => (
                      <div 
                        key={sale.id}
                        className="p-3 bg-slate-905 border border-slate-900 rounded-lg text-xs tracking-wide"
                      >
                        <div className="flex justify-between items-start font-mono">
                          <span className="font-bold text-white">{sale.receiptNumber}</span>
                          <span className="text-[10px] text-slate-500">{new Date(sale.date).toLocaleDateString()}</span>
                        </div>

                        <div className="mt-2 space-y-1 text-slate-400 text-[11px]">
                          {sale.items.map((it: any, i: number) => (
                            <div key={i} className="flex justify-between pl-2 border-l border-cyan-800">
                              <span>{it.productName} (x{it.quantity})</span>
                              <span className="font-mono text-slate-300">${it.total.toFixed(2)}</span>
                            </div>
                          ))}
                        </div>

                        <div className="mt-2 pt-2 border-t border-slate-900/60 flex justify-between font-mono text-xs text-cyan-405 font-bold">
                          <span>Total charges paid:</span>
                          <span>${sale.total.toFixed(2)}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12 text-slate-600 font-mono text-xs">
                      No matching sales items listed for this member.
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-slate-600 font-mono text-xs">
                <span>Select any registered member card on the left to drill down into transaction receipts history.</span>
              </div>
            )}
          </div>

          {/* Reward Milestones specifications */}
          <div className="p-5 rounded-xl border border-slate-800 bg-slate-950">
            <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-1.5 uppercase tracking-wider text-[11px] text-cyan-400">
              <Star className="h-4 w-4 text-yellow-500 shrink-0" />
              Loyalty Milestone Guidelines
            </h3>
            <p className="text-xs text-slate-500 mb-4">Milestone threshold requirements to discount wholesale bookings:</p>
            
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between items-center bg-slate-900 p-2 rounded-lg border border-slate-850">
                <span className="font-semibold text-slate-300">100 Points Milestone</span>
                <span className="font-bold font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-900/30 px-2 py-0.5 rounded">$10.00 bill Credit</span>
              </div>
              <div className="flex justify-between items-center bg-slate-900 p-2 rounded-lg border border-slate-850">
                <span className="font-semibold text-slate-300">250 Points Milestone</span>
                <span className="font-bold font-mono text-amber-405 bg-amber-955/40 border border-amber-900/30 px-2 py-0.5 rounded">Free Cold Room Row</span>
              </div>
              <div className="flex justify-between items-center bg-slate-900 p-2 rounded-lg border border-slate-850">
                <span className="font-semibold text-slate-300">500 Points Milestone</span>
                <span className="font-bold font-mono text-cyan-400 bg-cyan-950/40 border border-cyan-800/30 px-2 py-0.5 rounded">Platinum wholesale VIP</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL: ADD / EDIT CUSTOMER */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-2xl relative"
          >
            <button 
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-slate-500 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 className="text-sm font-bold text-white mb-4">
              {editingCustomer ? "Update Loyalty Member Parameters" : "Register Loyalty Customer"}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Customer Name / Firm</label>
                <input
                  type="text"
                  required
                  value={custForm.name}
                  onChange={(e) => setCustForm({ ...custForm, name: e.target.value })}
                  placeholder="e.g. Prestige Steakhouse Group"
                  className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Mobile Phone (No spaces/Unique)</label>
                <input
                  type="text"
                  required
                  value={custForm.phone}
                  onChange={(e) => setCustForm({ ...custForm, phone: e.target.value })}
                  placeholder="e.g. +17180902344"
                  className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white font-mono outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Email address</label>
                <input
                  type="email"
                  value={custForm.email}
                  onChange={(e) => setCustForm({ ...custForm, email: e.target.value })}
                  placeholder="e.g. purchasing@corporate.com"
                  className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Adjust Loyalty Points balance</label>
                <input
                  type="number"
                  disabled={!canDelete} // Only Admin/Manager can override points manually
                  value={custForm.loyaltyPoints}
                  onChange={(e) => setCustForm({ ...custForm, loyaltyPoints: e.target.value })}
                  placeholder="0"
                  className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white font-mono outline-none focus:border-cyan-500 disabled:opacity-50"
                />
                {!canDelete && (
                  <span className="text-[9px] text-slate-500 mt-1 block">Only system Admin/Manager can override points balance.</span>
                )}
              </div>

              <div className="pt-4 border-t border-slate-900 flex justify-end gap-2 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="cursor-pointer bg-slate-900 hover:bg-slate-800 text-slate-350 py-2 px-4 rounded-lg border border-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="cursor-pointer bg-cyan-600 hover:bg-cyan-500 text-white py-2 px-5 rounded-lg shadow"
                >
                  Save loyalty credentials
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
