import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Search, 
  Barcode, 
  ThermometerSnowflake, 
  Filter, 
  FolderPlus,
  AlertTriangle,
  X,
  FileCheck2,
  Calendar
} from 'lucide-react';
import { Product, Category } from '../types';

interface InventoryProps {
  token: string;
  userRole: string;
}

export default function Inventory({ token, userRole }: InventoryProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Searching
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [onlyExpired, setOnlyExpired] = useState(false);

  // Modal Triggers
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Product Form State
  const [prodForm, setProdForm] = useState({
    name: '',
    barcode: '',
    categoryId: '',
    price: '',
    costPrice: '',
    stock: '',
    minStock: '10',
    expiryDate: '',
    storageSection: '',
    unit: 'box'
  });

  // Category Form State
  const [catForm, setCatForm] = useState({
    name: '',
    description: '',
    tempRange: ''
  });

  // Scanner Simulator State
  const [scanInput, setScanInput] = useState('');
  const [scannedProduct, setScannedProduct] = useState<Product | null>(null);
  const [scannerError, setScannerError] = useState('');

  // Response statuses
  const [errorStatus, setErrorStatus] = useState('');
  const [successStatus, setSuccessStatus] = useState('');

  const canManage = userRole === 'Admin' || userRole === 'Manager';

  const fetchData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const [prodRes, catRes] = await Promise.all([
        fetch('/api/products', { headers }),
        fetch('/api/categories', { headers })
      ]);

      if (prodRes.ok && catRes.ok) {
        const prodData = await prodRes.json();
        const catData = await catRes.json();
        setProducts(prodData);
        setCategories(catData);
      }
    } catch (err) {
      console.error('Failed to query inventory:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorStatus('');
    setSuccessStatus('');

    const payload = {
      name: prodForm.name,
      barcode: prodForm.barcode,
      categoryId: prodForm.categoryId,
      price: Number(prodForm.price),
      costPrice: Number(prodForm.costPrice),
      stock: Number(prodForm.stock),
      minStock: Number(prodForm.minStock),
      expiryDate: prodForm.expiryDate,
      storageSection: prodForm.storageSection,
      unit: prodForm.unit
    };

    try {
      const headers = { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      };

      let url = '/api/products';
      let method = 'POST';

      if (editingProduct) {
        url = `/api/products/${editingProduct.id}`;
        method = 'PUT';
      }

      const response = await fetch(url, {
        method,
        headers,
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Action execution error');
      }

      setSuccessStatus(editingProduct ? 'Product specifications updated successfully.' : 'Product appended to inventory ledger.');
      setIsProductModalOpen(false);
      resetProductForm();
      fetchData();
    } catch (err: any) {
      setErrorStatus(err.message || 'Operation failed.');
    }
  };

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorStatus('');

    try {
      const response = await fetch('/api/categories', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(catForm)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to create category');
      }

      setCatForm({ name: '', description: '', tempRange: '' });
      setIsCategoryModalOpen(false);
      setSuccessStatus(`Category [${data.name}] established for cold rooms.`);
      fetchData();
    } catch (err: any) {
      setErrorStatus(err.message || 'Sourcing error.');
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete "${name}" from inventory?`)) {
      return;
    }

    try {
      const response = await fetch(`/api/products/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        setSuccessStatus('Product purged successfully.');
        fetchData();
      } else {
        const data = await response.json();
        throw new Error(data.message || 'Purge failed.');
      }
    } catch (err: any) {
      setErrorStatus(err.message);
    }
  };

  const handleBarcodeSearchSimulation = (barcodeToScan: string) => {
    setScanInput(barcodeToScan);
    setScannerError('');
    const matched = products.find(p => p.barcode === barcodeToScan);
    if (matched) {
      setScannedProduct(matched);
    } else {
      setScannedProduct(null);
      setScannerError('No registered cold room container matches this barcode.');
    }
  };

  const handleManualScan = (e: React.FormEvent) => {
    e.preventDefault();
    handleBarcodeSearchSimulation(scanInput);
  };

  const openAddModal = () => {
    setEditingProduct(null);
    resetProductForm();
    setIsProductModalOpen(true);
  };

  const openEditModal = (prod: Product) => {
    setEditingProduct(prod);
    setProdForm({
      name: prod.name,
      barcode: prod.barcode,
      categoryId: prod.categoryId,
      price: String(prod.price),
      costPrice: String(prod.costPrice),
      stock: String(prod.stock),
      minStock: String(prod.minStock),
      expiryDate: prod.expiryDate,
      storageSection: prod.storageSection,
      unit: prod.unit
    });
    setIsProductModalOpen(true);
  };

  const resetProductForm = () => {
    setProdForm({
      name: '',
      barcode: '',
      categoryId: categories[0]?.id || '',
      price: '',
      costPrice: '',
      stock: '',
      minStock: '10',
      expiryDate: new Date().toISOString().slice(0, 10),
      storageSection: '',
      unit: 'box'
    });
  };

  // Evaluation helpers
  const getDaysRemaining = (expiryDateStr: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const exp = new Date(expiryDateStr);
    exp.setHours(0, 0, 0, 0);
    const diffTime = exp.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const filterAndSortProducts = () => {
    return products.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            p.barcode.includes(searchQuery);
      
      const matchesCategory = selectedCategory === 'ALL' || p.categoryId === selectedCategory;
      
      const matchesLowStock = !onlyLowStock || p.stock <= p.minStock;
      
      const matchesExpired = !onlyExpired || getDaysRemaining(p.expiryDate) <= 0;

      return matchesSearch && matchesCategory && matchesLowStock && matchesExpired;
    });
  };

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="text-center p-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-cyan-500 border-t-transparent mx-auto"></div>
          <p className="mt-4 text-xs text-slate-400">Inspecting barcode lists and catalog registries...</p>
        </div>
      </div>
    );
  }

  const filteredProducts = filterAndSortProducts();

  return (
    <div className="space-y-6">
      {/* Header operations bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold font-sans tracking-tight text-white">Consignment & Inventory Catalog</h1>
          <p className="text-xs text-slate-400 mt-0.5">Control cold room rows, barcode lists, expiry thresholds, and temperature mappings.</p>
        </div>
        {canManage && (
          <div className="flex items-center gap-2">
            <button
              id="btn-add-category"
              type="button"
              onClick={() => setIsCategoryModalOpen(true)}
              className="cursor-pointer bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <FolderPlus className="h-4 w-4 text-cyan-400" />
              Establish Zone
            </button>
            <button
              id="btn-add-product"
              type="button"
              onClick={openAddModal}
              className="cursor-pointer bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow"
            >
              <Plus className="h-4 w-4" />
              Add Product
            </button>
          </div>
        )}
      </div>

      {successStatus && (
        <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-900/30 text-emerald-300 text-xs flex items-center gap-2">
          <span>✔️</span>
          <span>{successStatus}</span>
        </div>
      )}

      {errorStatus && (
        <div className="p-4 rounded-xl bg-red-950/30 border border-red-900/30 text-red-400 text-xs flex items-center gap-2">
          <span>⚠️</span>
          <span>{errorStatus}</span>
        </div>
      )}

      {/* Barcode Scanner Simulator Widget */}
      <div className="p-5 rounded-xl border border-slate-800 bg-slate-950">
        <h2 className="text-sm font-bold text-white flex items-center gap-2 mb-1.5">
          <Barcode className="h-4 w-4 text-cyan-400 animate-pulse" />
          Terminal Barcode Scanner Simulator
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Click the barcode badge (<span className="font-mono text-cyan-400 font-bold border-b border-cyan-800">|||</span>) next to any product in the ledger below, or input barcode numbers manually to simulate a physical handheld laser scan.
        </p>

        <div className="grid gap-4 md:grid-cols-3">
          <form onSubmit={handleManualScan} className="flex gap-2 items-center md:col-span-1">
            <input
              type="text"
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              placeholder="Key-in scanner barcode..."
              className="flex-1 text-xs px-3 py-2 bg-slate-900 border border-slate-850 rounded-lg text-white font-mono outline-none focus:border-cyan-500"
            />
            <button 
              type="submit"
              className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-xs font-semibold px-3 py-2 rounded-lg text-slate-200 border border-slate-750 shrink-0"
            >
              Scan
            </button>
          </form>

          <div className="md:col-span-2">
            {scannedProduct ? (
              <div className="p-3 rounded-lg bg-cyan-950/30 border border-cyan-900/30 text-xs flex flex-wrap gap-x-6 gap-y-2 items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-cyan-400 font-mono tracking-wider">Scanner Locked-On Successfully:</span>
                  <p className="font-bold text-white mt-0.5">{scannedProduct.name}</p>
                </div>
                <div className="flex gap-4">
                  <div>
                    <span className="text-[9px] text-slate-500 uppercase block">Available Stock:</span>
                    <span className="font-mono font-bold text-white">{scannedProduct.stock} {scannedProduct.unit}s</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 uppercase block">Thermal Row Location:</span>
                    <span className="text-slate-300 font-semibold">{scannedProduct.storageSection}</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 uppercase block">Operational Temperature:</span>
                    <span className="bg-cyan-950/80 px-1.5 py-0.5 border border-cyan-850 rounded text-[10px] text-cyan-400 font-mono">
                      {categories.find(c => c.id === scannedProduct.categoryId)?.tempRange || 'N/A'}
                    </span>
                  </div>
                </div>
              </div>
            ) : scannerError ? (
              <div className="p-3 rounded-lg bg-red-950/20 border border-red-900/30 text-xs text-red-300">
                ❌ {scannerError}
              </div>
            ) : (
              <div className="h-full flex items-center justify-center p-3 border border-dashed border-slate-800 rounded-lg text-xs text-slate-600 font-mono leading-none">
                Awaiting laser scan read...
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Grid Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between bg-slate-950 p-4 rounded-xl border border-slate-850">
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center flex-1">
          {/* Keyword Search */}
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
              <Search className="h-4 w-4" />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search product metadata or barcode..."
              className="w-full text-xs pl-9 pr-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white outline-none focus:border-cyan-500"
            />
          </div>

          {/* Category Filter */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
              <Filter className="h-3.5 w-3.5" />
            </span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="text-xs pl-9 pr-8 py-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-300 outline-none focus:border-cyan-500 appearance-none cursor-pointer"
            >
              <option value="ALL">All Zone Categories</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.name} ({c.tempRange})</option>
              ))}
            </select>
          </div>
        </div>

        {/* Checkbox triggers */}
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-300 pt-2 lg:pt-0">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyLowStock}
              onChange={(e) => setOnlyLowStock(e.target.checked)}
              className="h-4 w-4 rounded border-slate-800 bg-slate-905 text-cyan-500 focus:ring-0 focus:ring-offset-0"
            />
            <span className="text-amber-400 flex items-center gap-1">
              <AlertTriangle className="h-3.5 w-3.5" />
              Low Stock Warnings
            </span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyExpired}
              onChange={(e) => setOnlyExpired(e.target.checked)}
              className="h-4 w-4 rounded border-slate-800 bg-slate-905 text-cyan-500 focus:ring-0 focus:ring-offset-0"
            />
            <span className="text-red-400 flex items-center gap-1">
              <ThermometerSnowflake className="h-3.5 w-3.5" />
              Expired consignments
            </span>
          </label>
        </div>
      </div>

      {/* Main Ledger Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <th className="p-4">Product Consignment Info</th>
              <th className="p-4">Shelf / Row Section</th>
              <th className="p-4 text-right">Selling Price</th>
              <th className="p-4 text-right">Cost Price</th>
              <th className="p-4 text-center">Remaining Stock</th>
              <th className="p-4">Expiry date</th>
              <th className="p-4 text-right">Shelf Health</th>
              <th className="p-4"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-850/80 text-xs">
            {filteredProducts.length > 0 ? (
              filteredProducts.map((p) => {
                const daysLeft = getDaysRemaining(p.expiryDate);
                const isExpired = daysLeft <= 0;
                const isExpiringSoon = daysLeft > 0 && daysLeft <= 14;
                const isStockLow = p.stock <= p.minStock;
                const cat = categories.find(c => c.id === p.categoryId);

                return (
                  <tr key={p.id} className="hover:bg-slate-900/45 transition">
                    {/* Name / Barcode */}
                    <td className="p-4">
                      <div className="flex items-start gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleBarcodeSearchSimulation(p.barcode)}
                          title="Click to simulate laser barcode scan"
                          className="cursor-pointer mt-0.5 flex h-7 items-center justify-center rounded bg-slate-900 border border-slate-800 text-cyan-400 hover:bg-cyan-950/20 px-2 font-mono text-[10px] font-bold tracking-tighter"
                        >
                          <Barcode className="h-3.5 w-3.5 mr-1" />
                          {p.barcode}
                        </button>
                        <div>
                          <p className="font-bold text-white leading-tight">{p.name}</p>
                          <span className="text-[10px] text-slate-500 mt-1 block">
                            Zone: {cat ? `${cat.name} (${cat.tempRange})` : 'Unassigned'}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* storageSection */}
                    <td className="p-4 text-slate-300 font-medium">
                      {p.storageSection}
                    </td>

                    {/* Selling price */}
                    <td className="p-4 text-right font-mono font-bold text-white">
                      ${p.price.toFixed(2)}
                    </td>

                    {/* Cost price */}
                    <td className="p-4 text-right font-mono text-slate-500">
                      ${p.costPrice.toFixed(2)}
                    </td>

                    {/* Remaining Stock */}
                    <td className="p-4 text-center">
                      <div className="inline-flex flex-col items-center">
                        <span className={`font-mono font-bold px-2.5 py-0.5 rounded text-xs ${
                          isStockLow 
                            ? 'bg-amber-950 text-amber-400 border border-amber-900/30' 
                            : 'bg-slate-900 text-slate-300'
                        }`}>
                          {p.stock} {p.unit}s
                        </span>
                        {isStockLow && (
                          <span className="text-[9px] text-amber-500 font-medium mt-1 font-sans">
                            Low Stock (Limit: {p.minStock})
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Expiry Date */}
                    <td className="p-4 text-slate-400 font-medium font-mono">
                      {p.expiryDate}
                    </td>

                    {/* Expiry Alarm Alert */}
                    <td className="p-4 text-right">
                      {isExpired ? (
                        <span className="inline-flex items-center gap-1 rounded bg-red-950/80 border border-red-900/30 px-2 py-0.5 text-[10px] font-bold text-red-400 animate-pulse">
                          🛑 EXPIRED ({Math.abs(daysLeft)} days ago)
                        </span>
                      ) : isExpiringSoon ? (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-950/80 border border-amber-900/30 px-2 py-0.5 text-[10px] font-bold text-amber-400">
                          ⚠️ EXPIRING SOON ({daysLeft} days)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-950/50 border border-emerald-900/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                          ✔️ Stable ({daysLeft} days)
                        </span>
                      )}
                    </td>

                    {/* Controls */}
                    <td className="p-4 text-right">
                      <div className="flex justify-end gap-1.5">
                        {canManage ? (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditModal(p)}
                              className="cursor-pointer rounded p-1.5 text-slate-400 hover:text-white hover:bg-slate-900 border border-slate-800"
                              title="Edit product consignment specifications"
                            >
                              <Edit className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p.id, p.name)}
                              className="cursor-pointer rounded p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-950/20 border border-slate-800"
                              title="Purge product from ledger"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : (
                          <span className="text-[10px] text-slate-600 italic">Read-only operator</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={8} className="p-8 text-center text-xs text-slate-500 font-mono">
                  No matching cold store consignments found. Modify search filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* 1. PRODUCT SPECIFICATION MODAL (ADD / EDIT) */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-2xl relative"
          >
            <button 
              type="button"
              onClick={() => setIsProductModalOpen(false)}
              className="absolute top-4 right-4 text-slate-500 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 className="text-base font-bold font-sans text-white mb-4">
              {editingProduct ? 'Update Consignment Parameters' : 'Register New Cold Store Consignment'}
            </h2>

            <form onSubmit={handleProductSubmit} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Product Description/Name</label>
                  <input
                    type="text"
                    required
                    value={prodForm.name}
                    onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                    placeholder="e.g. Whole Turkey (10kg box)"
                    className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Container Barcode</label>
                  <input
                    type="text"
                    required
                    value={prodForm.barcode}
                    onChange={(e) => setProdForm({ ...prodForm, barcode: e.target.value })}
                    placeholder="12 digit identifier..."
                    className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white font-mono outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Thermal Zone Category</label>
                  <select
                    value={prodForm.categoryId}
                    onChange={(e) => setProdForm({ ...prodForm, categoryId: e.target.value })}
                    className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-300 outline-none focus:border-cyan-500 cursor-pointer"
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name} ({c.tempRange})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Row / Storage Section</label>
                  <input
                    type="text"
                    required
                    value={prodForm.storageSection}
                    onChange={(e) => setProdForm({ ...prodForm, storageSection: e.target.value })}
                    placeholder="e.g. Freezer Row B - Rack 2"
                    className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Selling Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={prodForm.price}
                    onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })}
                    placeholder="115.00"
                    className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white font-mono outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Cost / Supply Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={prodForm.costPrice}
                    onChange={(e) => setProdForm({ ...prodForm, costPrice: e.target.value })}
                    placeholder="80.00"
                    className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white font-mono outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Dosing unit</label>
                  <select
                    value={prodForm.unit}
                    onChange={(e) => setProdForm({ ...prodForm, unit: e.target.value })}
                    className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-300 outline-none focus:border-cyan-500"
                  >
                    <option value="box">Box</option>
                    <option value="kg">Kilogram (kg)</option>
                    <option value="container">Container</option>
                    <option value="wheel">Wheel</option>
                    <option value="piece">Piece</option>
                    <option value="packet">Packet</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Initial Stock quantity</label>
                  <input
                    type="number"
                    required
                    value={prodForm.stock}
                    onChange={(e) => setProdForm({ ...prodForm, stock: e.target.value })}
                    placeholder="50"
                    className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white font-mono outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Min Threshold Alert limit</label>
                  <input
                    type="number"
                    required
                    value={prodForm.minStock}
                    onChange={(e) => setProdForm({ ...prodForm, minStock: e.target.value })}
                    placeholder="10"
                    className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white font-mono outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Expiry Date limit</label>
                  <input
                    type="date"
                    required
                    value={prodForm.expiryDate}
                    onChange={(e) => setProdForm({ ...prodForm, expiryDate: e.target.value })}
                    className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white font-mono outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-900 flex justify-end gap-2 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="cursor-pointer bg-slate-900 hover:bg-slate-800 text-slate-300 py-2 px-4 rounded-lg border border-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="cursor-pointer bg-cyan-600 hover:bg-cyan-500 text-white py-2 px-5 rounded-lg shadow"
                >
                  {editingProduct ? 'Apply specs updates' : 'Register consignment'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* 2. ZONE/CATEGORY ESTABLISHMENT MODAL */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-2xl relative"
          >
            <button 
              type="button"
              onClick={() => setIsCategoryModalOpen(false)}
              className="absolute top-4 right-4 text-slate-500 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 className="text-base font-bold font-sans text-white mb-2 flex items-center gap-2">
              <FolderPlus className="h-5 w-5 text-cyan-400" />
              Establish Storage Zone Category
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Allocate target temperature profiles to restrict storage conditions securely.
            </p>

            <form onSubmit={handleCategorySubmit} className="space-y-4">
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Zone Category Description</label>
                <input
                  type="text"
                  required
                  value={catForm.name}
                  onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                  placeholder="e.g. Ultra Deep Seafood Slabs"
                  className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Designated temperature range</label>
                <input
                  type="text"
                  required
                  value={catForm.tempRange}
                  onChange={(e) => setCatForm({ ...catForm, tempRange: e.target.value })}
                  placeholder="e.g. -25°C to -35°C"
                  className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white font-mono outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Brief Description</label>
                <textarea
                  rows={2}
                  value={catForm.description}
                  onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                  placeholder="State target stored products..."
                  className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white outline-none focus:border-cyan-500 resize-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-900 flex justify-end gap-2 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="cursor-pointer bg-slate-900 hover:bg-slate-800 text-slate-300 py-2 px-4 rounded-lg border border-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="cursor-pointer bg-cyan-600 hover:bg-cyan-500 text-white py-2 px-5 rounded-lg shadow"
                >
                  Save Zone parameters
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
