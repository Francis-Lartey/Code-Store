import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Building2, 
  MapPin, 
  Phone, 
  Mail, 
  Plus, 
  Edit, 
  Trash2, 
  History, 
  Truck, 
  X,
  PlusCircle
} from 'lucide-react';
import { Supplier, PurchaseHistory } from '../types';

interface SupplierProps {
  token: string;
  userRole: string;
}

export default function Suppliers({ token, userRole }: SupplierProps) {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchases, setPurchases] = useState<PurchaseHistory[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal controls
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [isPurchaseModalOpen, setIsPurchaseModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);

  // Supplier Form state
  const [supForm, setSupForm] = useState({
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    category: 'Deep Frozen Meats'
  });

  // Purchase Ledger form state
  const [purchForm, setPurchForm] = useState({
    supplierId: '',
    productName: '',
    quantity: '50',
    pricePerUnit: '120.00'
  });

  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const canManage = userRole === 'Admin' || userRole === 'Manager';

  const fetchData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const [supRes, purchRes] = await Promise.all([
        fetch('/api/suppliers', { headers }),
        fetch('/api/purchases', { headers })
      ]);

      if (supRes.ok && purchRes.ok) {
        const supData = await supRes.json();
        const purchData = await purchRes.json();
        setSuppliers(supData);
        setPurchases(purchData);
        
        if (supData.length > 0) {
          setPurchForm(prev => ({ ...prev, supplierId: supData[0].id }));
        }
      }
    } catch (err) {
      console.error('Failed to query suppliers and purchases ledger:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const handleSupplierSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    try {
      let url = '/api/suppliers';
      let method = 'POST';

      if (editingSupplier) {
        url = `/api/suppliers/${editingSupplier.id}`;
        method = 'PUT';
      }

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(supForm)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Supplier adjustment failed');
      }

      setSuccessMsg(editingSupplier ? 'Supplier parameters updated' : `New Supplier [${data.name}] registered.`);
      setIsSupplierModalOpen(false);
      resetSupplierForm();
      fetchData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Operation failed.');
    }
  };

  const handlePurchaseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    const payload = {
      ...purchForm,
      quantity: Number(purchForm.quantity),
      pricePerUnit: Number(purchForm.pricePerUnit)
    };

    try {
      const response = await fetch('/api/purchases', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Ledger recording failed');
      }

      setSuccessMsg(`Bulk Supply received: [${data.quantity}] units of [${data.productName}] successfully loaded into cold room.`);
      setIsPurchaseModalOpen(false);
      setPurchForm(prev => ({ ...prev, productName: '', quantity: '50', pricePerUnit: '120.00' }));
      fetchData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Recording failure.');
    }
  };

  const handleDeleteSupplier = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to remove supplier "${name}"?`)) return;

    try {
      const response = await fetch(`/api/suppliers/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        setSuccessMsg('Supplier removed successfully.');
        fetchData();
      } else {
        const data = await response.json();
        throw new Error(data.message || 'Failed to delete');
      }
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const openAddSupplierModal = () => {
    setEditingSupplier(null);
    resetSupplierForm();
    setIsSupplierModalOpen(true);
  };

  const openEditSupplierModal = (sup: Supplier) => {
    setEditingSupplier(sup);
    setSupForm({
      name: sup.name,
      contactPerson: sup.contactPerson || '',
      phone: sup.phone,
      email: sup.email,
      address: sup.address || '',
      category: sup.category
    });
    setIsSupplierModalOpen(true);
  };

  const resetSupplierForm = () => {
    setSupForm({
      name: '',
      contactPerson: '',
      phone: '',
      email: '',
      address: '',
      category: 'Deep Frozen Meats'
    });
  };

  if (loading) {
    return (
      <div className="flex h-[40vh] items-center justify-center">
        <div className="text-center p-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-cyan-500 border-t-transparent mx-auto"></div>
          <p className="mt-4 text-xs text-slate-400">Loading supply ledgers and cold chains...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between font-sans">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">External Sourcing & Supplier Directory</h1>
          <p className="text-xs text-slate-400 mt-1">Manage food partners, register cold box ship deliveries, and document wholesale purchase logs.</p>
        </div>
        {canManage && (
          <div className="flex items-center gap-2">
            <button
              id="btn-purch-invoice"
              type="button"
              onClick={() => setIsPurchaseModalOpen(true)}
              className="cursor-pointer bg-slate-900 hover:bg-slate-800 text-slate-350 border border-slate-800 px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Truck className="h-4 w-4 text-cyan-400" />
              Document Delivery batch
            </button>
            <button
              id="btn-add-supplier"
              type="button"
              onClick={openAddSupplierModal}
              className="cursor-pointer bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow"
            >
              <Plus className="h-4 w-4" />
              Register Supplier
            </button>
          </div>
        )}
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-900/30 text-emerald-300 text-xs flex items-center gap-2 animate-pulse">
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

      {/* Main suppliers bento grid */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {suppliers.length > 0 ? (
          suppliers.map((s) => (
            <div 
              key={s.id}
              className="p-5 rounded-xl border border-slate-800 bg-slate-950 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between mb-3 border-b border-slate-900 pb-3">
                  <div>
                    <h3 className="font-bold text-white text-sm">{s.name}</h3>
                    <span className="text-[10px] text-cyan-400 font-semibold bg-cyan-950/40 border border-cyan-900/30 px-2 py-0.5 rounded mt-1.5 inline-block">
                      Category Supplied: {s.category}
                    </span>
                  </div>
                  <div className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400">
                    <Building2 className="h-4.5 w-4.5" />
                  </div>
                </div>

                {/* Sourcing details */}
                <div className="space-y-2 text-xs text-slate-400 pt-1">
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                    <span className="font-mono">{s.phone}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-slate-500 shrink-0 animate-bounce" />
                    <span className="truncate">{s.email}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="h-3.5 w-3.5 text-slate-500 shrink-0 mt-0.5" />
                    <span className="line-clamp-2">{s.address || 'Address unprovided'}</span>
                  </div>
                  {s.contactPerson && (
                    <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-950">
                      Primary Contact: <span className="font-semibold text-slate-350">{s.contactPerson}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Controls */}
              {canManage && (
                <div className="flex gap-2 justify-end border-t border-slate-900 pt-3 mt-4 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditSupplierModal(s)}
                    className="cursor-pointer text-[10px] font-semibold text-slate-350 bg-slate-900 hover:bg-slate-800 border border-slate-850 p-2 rounded-lg flex items-center gap-1"
                  >
                    <Edit className="h-3.5 w-3.5" /> Update Vendor
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSupplier(s.id, s.name)}
                    className="cursor-pointer text-[10px] font-semibold text-red-400 bg-red-950/10 hover:bg-red-950/25 border border-red-900/30 p-2 rounded-lg flex items-center gap-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="p-8 text-center text-xs text-slate-500 font-mono col-span-3 border border-dashed border-slate-800 rounded-xl bg-slate-950">
            No registered food supply partners. Setup external suppliers.
          </div>
        )}
      </div>

      {/* SOURCING LOGS TABLE (PURCHASES LEDGER) */}
      <div className="p-5 rounded-xl border border-slate-800 bg-slate-950">
        <h2 className="text-sm font-bold text-white flex items-center gap-2 mb-1">
          <History className="h-4.5 w-4.5 text-cyan-405" />
          Bulk Sourcing Delivery ledger
        </h2>
        <p className="text-xs text-slate-550 mb-4 font-sans">
          Permanent history tracking consignments arrived at storage doors. Recording arrivals automatically re-stocks products.
        </p>

        <div className="overflow-x-auto rounded-lg border border-slate-900">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-900 bg-slate-900/40 font-semibold text-slate-500 text-[10px] uppercase tracking-wider">
                <th className="p-3">Reference Date</th>
                <th className="p-3">Sourced Supplier</th>
                <th className="p-3">Product Consignment</th>
                <th className="p-3 text-right">Received Qty</th>
                <th className="p-3 text-right">Purchase Price</th>
                <th className="p-3 text-right">Paid Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/30">
              {purchases.length > 0 ? (
                purchases.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-900/25">
                    <td className="p-3 text-slate-500 font-mono">
                      {new Date(p.date).toLocaleString()}
                    </td>
                    <td className="p-3 font-bold text-white">
                      {p.supplierName}
                    </td>
                    <td className="p-3 text-slate-350">
                      {p.productName}
                    </td>
                    <td className="p-3 text-right font-mono font-bold text-slate-300">
                      {p.quantity} units
                    </td>
                    <td className="p-3 text-right font-mono text-slate-400">
                      ${p.pricePerUnit.toFixed(2)}
                    </td>
                    <td className="p-3 text-right font-mono font-extrabold text-cyan-400">
                      ${p.totalCost.toFixed(2)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-600 font-mono">
                    No sourcing delivery consignments registered in history catalog.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: REGISTER SUPPLIER PROFILE */}
      {isSupplierModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-2xl relative"
          >
            <button 
              type="button"
              onClick={() => setIsSupplierModalOpen(false)}
              className="absolute top-4 right-4 text-slate-500 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 className="text-sm font-bold text-white mb-4">
              {editingSupplier ? 'Modify Supplier credentials' : 'Register Wholesale Supplier'}
            </h2>

            <form onSubmit={handleSupplierSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Company/Vendor Name</label>
                <input
                  type="text"
                  required
                  value={supForm.name}
                  onChange={(e) => setSupForm({ ...supForm, name: e.target.value })}
                  placeholder="e.g. Arctic Ocean Shippers"
                  className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Primary Representative</label>
                  <input
                    type="text"
                    required
                    value={supForm.contactPerson}
                    onChange={(e) => setSupForm({ ...supForm, contactPerson: e.target.value })}
                    placeholder="e.g. James Peterson"
                    className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Supply category</label>
                  <select
                    value={supForm.category}
                    onChange={(e) => setSupForm({ ...supForm, category: e.target.value })}
                    className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-300 outline-none focus:border-cyan-500 cursor-pointer"
                  >
                    <option value="Deep Frozen Meats">🥩 Deep Frozen Meats</option>
                    <option value="Frozen Seafood">🐟 Frozen Seafood</option>
                    <option value="Dairy Products">🧀 Dairy Products</option>
                    <option value="Pharmaceuticals">🧪 Pharmaceuticals</option>
                    <option value="Fruits & Veg">🥬 Fruits & Veg</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Mobile Contact No.</label>
                  <input
                    type="text"
                    required
                    value={supForm.phone}
                    onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })}
                    placeholder="e.g. +1 (555) 0192"
                    className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white font-mono outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={supForm.email}
                    onChange={(e) => setSupForm({ ...supForm, email: e.target.value })}
                    placeholder="e.g. supplier@domain.com"
                    className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Company Physical Address</label>
                <textarea
                  rows={2}
                  value={supForm.address}
                  onChange={(e) => setSupForm({ ...supForm, address: e.target.value })}
                  placeholder="Street and Warehouse Row indicators..."
                  className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white outline-none focus:border-cyan-500 resize-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-900 flex justify-end gap-2 text-xs font-semibold font-sans">
                <button
                  type="button"
                  onClick={() => setIsSupplierModalOpen(false)}
                  className="cursor-pointer bg-slate-900 hover:bg-slate-800 text-slate-300 py-2 px-4 rounded-lg border border-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="cursor-pointer bg-cyan-600 hover:bg-cyan-500 text-white py-2 px-5 rounded-lg shadow"
                >
                  Confirm Registration
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* MODAL 2: DOCUMENT DELIVERY BATCH (RESTOCKING PURCHASES) */}
      {isPurchaseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-2xl relative"
          >
            <button 
              type="button"
              onClick={() => setIsPurchaseModalOpen(false)}
              className="absolute top-4 right-4 text-slate-500 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 className="text-sm font-bold text-white mb-2 flex items-center gap-1.5 leading-none">
              <Truck className="h-5 w-5 text-cyan-405" />
              Ingress Wholesale Delivery Ledger
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Restock cold storage rows instantly by documenting arrived shipments.
            </p>

            <form onSubmit={handlePurchaseSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Contractor Supplier Partner</label>
                <select
                  value={purchForm.supplierId}
                  onChange={(e) => setPurchForm({ ...purchForm, supplierId: e.target.value })}
                  className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-350 outline-none focus:border-cyan-500 cursor-pointer"
                >
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.category})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Product Description / Name Match</label>
                <input
                  type="text"
                  required
                  value={purchForm.productName}
                  onChange={(e) => setPurchForm({ ...purchForm, productName: e.target.value })}
                  placeholder="Match product. e.g. Norwegian Whole Salmon (Pre-packed 10kg)"
                  className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white outline-none focus:border-cyan-500"
                />
                <span className="text-[9px] text-slate-500 mt-1 block leading-tight">
                  Note: If database has matching text in catalogs, stocks increment instantly upon saving.
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Ingress Order Qty</label>
                  <input
                    type="number"
                    required
                    value={purchForm.quantity}
                    onChange={(e) => setPurchForm({ ...purchForm, quantity: e.target.value })}
                    className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white font-mono outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Cost Per Unit ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={purchForm.pricePerUnit}
                    onChange={(e) => setPurchForm({ ...purchForm, pricePerUnit: e.target.value })}
                    className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white font-mono outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-900/60 flex justify-end gap-2 text-xs font-semibold font-sans">
                <button
                  type="button"
                  onClick={() => setIsPurchaseModalOpen(false)}
                  className="cursor-pointer bg-slate-900 hover:bg-slate-800 text-slate-350 py-2 px-4 rounded-lg border border-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="cursor-pointer bg-cyan-600 hover:bg-cyan-500 text-white py-2 px-5 rounded-lg shadow"
                >
                  Log Shipment Entry
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
