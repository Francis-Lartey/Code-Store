import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  ShoppingCart, 
  Trash2, 
  Search, 
  UserPlus, 
  Barcode, 
  Plus, 
  Minus, 
  Receipt, 
  CalendarDays,
  Printer,
  ChevronRight,
  ShieldCheck,
  CreditCard
} from 'lucide-react';
import { Product, Customer } from '../types';

interface SalesProps {
  token: string;
  userRole: string;
}

interface SelectedCartItem {
  product: Product;
  quantity: number;
}

export default function SalesPOS({ token, userRole }: SalesProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);

  // Search filter
  const [searchQuery, setSearchQuery] = useState('');
  
  // Shopping Cart State
  const [cart, setCart] = useState<SelectedCartItem[]>([]);
  const [discount, setDiscount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Card' | 'Mobile_Money'>('Cash');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');

  // Customer Quick Register Form
  const [isNewCustModalOpen, setIsNewCustModalOpen] = useState(false);
  const [newCustForm, setNewCustForm] = useState({ name: '', phone: '', email: '' });

  // Receipt Modal State
  const [completedSale, setCompletedSale] = useState<any | null>(null);
  
  // Response alerts
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const [prodRes, custRes] = await Promise.all([
        fetch('/api/products', { headers }),
        fetch('/api/customers', { headers })
      ]);

      if (prodRes.ok && custRes.ok) {
        const prodData = await prodRes.json();
        const custData = await custRes.json();
        // filter out zero/negative stock just to make selling realistic, but let read-out remain
        setProducts(prodData);
        setCustomers(custData);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  // Add Item to cart
  const handleAddToCart = (product: Product) => {
    setErrorMsg('');
    setSuccessMsg('');
    if (product.stock <= 0) {
      setErrorMsg(`[${product.name}] is currently out of stock. Supply restocking required.`);
      return;
    }

    const existingIndex = cart.findIndex(item => item.product.id === product.id);
    if (existingIndex !== -1) {
      const newQty = cart[existingIndex].quantity + 1;
      if (newQty > product.stock) {
        setErrorMsg(`Cannot add more: Max available stock for ${product.name} is ${product.stock} units.`);
        return;
      }
      const updatedCart = [...cart];
      updatedCart[existingIndex].quantity = newQty;
      setCart(updatedCart);
    } else {
      setCart([...cart, { product, quantity: 1 }]);
    }
  };

  // Adjust quantities
  const handleUpdateQuantity = (productId: string, delta: number) => {
    setErrorMsg('');
    const idx = cart.findIndex(item => item.product.id === productId);
    if (idx === -1) return;

    const currentItem = cart[idx];
    const newQty = currentItem.quantity + delta;

    if (newQty <= 0) {
      // Remove item
      setCart(cart.filter(item => item.product.id !== productId));
    } else if (newQty > currentItem.product.stock) {
      setErrorMsg(`Insufficient stock: Only ${currentItem.product.stock} units of ${currentItem.product.name} are available.`);
    } else {
      const updatedCart = [...cart];
      updatedCart[idx].quantity = newQty;
      setCart(updatedCart);
    }
  };

  const handleRemoveFromCart = (productId: string) => {
    setCart(cart.filter(item => item.product.id !== productId));
  };

  // Quick register customer
  const handleRegisterCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!newCustForm.name || !newCustForm.phone) {
      setErrorMsg('Please specify customer name and mobile.');
      return;
    }

    try {
      const response = await fetch('/api/customers', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(newCustForm)
      });
      
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Registration failed');
      }

      setSuccessMsg(`Loyalty Profile created for ${data.name}.`);
      setIsNewCustModalOpen(false);
      setNewCustForm({ name: '', phone: '', email: '' });
      
      // Auto-select this newly created customer
      await fetchData();
      setSelectedCustomerId(data.id);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error occurred.');
    }
  };

  // Submit checkout
  const handleCheckout = async () => {
    setErrorMsg('');
    setCompletedSale(null);

    if (cart.length === 0) {
      setErrorMsg('Shopping cart is empty.');
      return;
    }

    const payload = {
      cart: cart.map(item => ({
        productId: item.product.id,
        quantity: item.quantity
      })),
      discount: Number(discount || 0),
      customerId: selectedCustomerId || null,
      paymentMethod
    };

    try {
      const response = await fetch('/api/sales', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Checkout failed.');
      }

      // Success
      setCompletedSale(data);
      setCart([]);
      setDiscount(0);
      setSelectedCustomerId('');
      setSuccessMsg(`Checkout finalized: Receipt ${data.receiptNumber}`);
      fetchData(); // reload stocks
    } catch (err: any) {
      setErrorMsg(err.message || 'Operation error occurred.');
    }
  };

  // Computations
  const subtotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  const total = Math.max(0, subtotal - Number(discount || 0));

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    p.barcode.includes(searchQuery)
  );

  const getTemperatureRange = (categoryId: string) => {
    switch (categoryId) {
      case 'c-deep-freezer': return '-18°C to -25°C';
      case 'c-seafood': return '-20°C to -30°C';
      case 'c-dairy': return '0°C to 4°C';
      case 'c-vaccines': return '2°C to 8°C';
      case 'c-produce': return '4°C to 8°C';
      default: return 'Controlled atmosphere';
    }
  };

  if (loading) {
    return (
      <div className="flex h-[40vh] items-center justify-center">
        <div className="text-center p-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-cyan-500 border-t-transparent mx-auto"></div>
          <p className="mt-4 text-xs text-slate-400">Loading checkout registers and loyalty indices...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12 min-h-[75vh]">
      {/* LEFT: POS Catalog search and product list */}
      <div className="lg:col-span-7 flex flex-col gap-4">
        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
            <Barcode className="h-4 w-4 text-cyan-400" />
            POS Terminal Register
          </h2>
          {/* Scan Barcode Field */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
              <Search className="h-4 w-4" />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search product name or barcode..."
              className="w-full text-xs pl-9 pr-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        {/* Catalog Items Grid */}
        <div className="flex-1 overflow-y-auto max-h-[550px] grid gap-3 sm:grid-cols-2 p-1">
          {filteredProducts.length > 0 ? (
            filteredProducts.map((p) => {
              const inCartItem = cart.find(item => item.product.id === p.id);
              const inCartQty = inCartItem ? inCartItem.quantity : 0;
              const remainingVirtualStock = p.stock - inCartQty;

              return (
                <div 
                  key={p.id}
                  onClick={() => handleAddToCart(p)}
                  className={`p-4 rounded-xl border bg-slate-950 text-left transition select-none flex flex-col justify-between h-40 cursor-pointer ${
                    p.stock <= 0 
                      ? 'border-slate-900 opacity-40 hover:bg-slate-950' 
                      : 'border-slate-800 hover:border-cyan-500 hover:bg-slate-900/10'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <span className="font-mono text-[9px] font-bold text-cyan-400 bg-cyan-950/40 border border-cyan-900/30 px-1.5 py-0.5 rounded shrink-0">
                        {p.barcode}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono">
                        {p.storageSection}
                      </span>
                    </div>
                    <h3 className="font-bold text-white text-xs mt-2 line-clamp-2 leading-tight">{p.name}</h3>
                  </div>

                  <div className="flex items-end justify-between mt-2">
                    <div>
                      <span className="text-[10px] text-slate-500 block">Selling Unit:</span>
                      <span className="font-serif font-bold text-sm text-white">${p.price.toFixed(2)}</span>
                    </div>

                    <div className="text-right">
                      {p.stock <= 0 ? (
                        <span className="bg-red-950 text-red-400 text-[10px] px-1.5 py-0.5 rounded font-bold">
                          OUT OF STOCK
                        </span>
                      ) : (
                        <span className={`text-[10px] rounded px-1.5 py-0.5 ${
                          remainingVirtualStock <= p.minStock 
                            ? 'bg-amber-950/70 text-amber-400 font-bold border border-amber-900/30' 
                            : 'bg-slate-900 text-slate-400'
                        }`}>
                          Stock: {remainingVirtualStock} {p.unit}s
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="sm:col-span-2 text-center py-20 text-slate-500 text-xs font-mono border border-dashed border-slate-850 rounded-xl">
              No matching products found in the database directory.
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: Selected items / shopping cart checkout ledger */}
      <div className="lg:col-span-5 flex flex-col gap-4 bg-slate-950 p-5 rounded-xl border border-slate-800">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center gap-1.5 mb-2">
            <ShoppingCart className="h-4 w-4 text-cyan-400" />
            Shopping Cart Checkout 
            {cart.length > 0 && (
              <span className="bg-cyan-500 text-slate-950 text-[10px] font-bold px-2 py-0.5 rounded-full font-mono ml-1">
                {cart.reduce((sum, i) => sum + i.quantity, 0)}
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-500">Atomic order drafting, discount management, and payment method selectors.</p>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-950/30 border border-red-900/30 rounded-xl text-red-400 text-[11px] flex gap-2">
            <span>⚠️</span>
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 bg-emerald-950/30 border border-emerald-900/30 rounded-xl text-emerald-300 text-[11px] flex gap-2">
            <span>✔️</span>
            <span>{successMsg}</span>
          </div>
        )}

        {/* Selected Items List */}
        <div className="flex-1 overflow-y-auto max-h-[250px] space-y-2 border-b border-slate-800/60 pb-3">
          {cart.length > 0 ? (
            cart.map((item) => (
              <div 
                key={item.product.id}
                className="p-2.5 rounded-lg bg-slate-900/40 border border-slate-900/60 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-slate-200 truncate leading-snug">{item.product.name}</p>
                  <p className="text-[10px] text-slate-400 mt-1 font-mono">
                    ${item.product.price.toFixed(2)} x {item.quantity} = ${(item.product.price * item.quantity).toFixed(2)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrinks-0">
                  <div className="flex items-center bg-slate-950 border border-slate-800 rounded-lg overflow-hidden">
                    <button
                      type="button"
                      onClick={() => handleUpdateQuantity(item.product.id, -1)}
                      className="cursor-pointer p-1 text-slate-400 hover:text-white"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="font-mono font-bold text-white px-2 text-[11px]">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUpdateQuantity(item.product.id, 1)}
                      className="cursor-pointer p-1 text-slate-400 hover:text-white"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveFromCart(item.product.id)}
                    className="p-1 text-slate-500 hover:text-red-400"
                    title="Remove from checkout"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-slate-600 font-mono text-[11px]">
              🛒 No items drafted. Click catalog boxes to add.
            </div>
          )}
        </div>

        {/* Customer loyalty selection / creation */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Loyalty Client Member
            </label>
            <button
              id="quick-add-customer-pos"
              type="button"
              onClick={() => setIsNewCustModalOpen(true)}
              className="cursor-pointer text-[10px] text-cyan-400 hover:text-white flex items-center gap-1 font-semibold"
            >
              <UserPlus className="h-3 w-3" /> Register Member
            </button>
          </div>

          <select
            value={selectedCustomerId}
            onChange={(e) => setSelectedCustomerId(e.target.value)}
            className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-300 outline-none focus:border-cyan-500 cursor-pointer"
          >
            <option value="">Guest Checkout (No loyalty calculation)</option>
            {customers.map(c => (
              <option key={c.id} value={c.id}>
                👤 {c.name} ({c.phone}) - Accumulated: {c.loyaltyPoints}pts
              </option>
            ))}
          </select>
        </div>

        {/* Pricing Summary Details */}
        <div className="space-y-2 py-3 border-t border-b border-slate-800/80 text-xs">
          <div className="flex justify-between text-slate-400">
            <span>Subtotal Sum</span>
            <span className="font-mono text-white">${subtotal.toFixed(2)}</span>
          </div>

          <div className="flex justify-between items-center text-slate-400">
            <span>Deductible Cash Discount ($)</span>
            <input
              type="number"
              step="1"
              min="0"
              value={discount || ''}
              onChange={(e) => setDiscount(Number(e.target.value))}
              placeholder="0.00"
              className="w-20 text-right text-xs px-2 py-0.5 bg-slate-900 border border-slate-800 rounded text-amber-400 font-bold font-mono outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex justify-between items-center text-slate-400 pt-1">
            <span>Payment Method</span>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as any)}
              className="px-2 py-0.5 text-xs bg-slate-900 border border-slate-800 rounded text-slate-300 cursor-pointer"
            >
              <option value="Cash">💵 Cold Cash</option>
              <option value="Card">💳 Credit Card</option>
              <option value="Mobile_Money">📱 Mobile Money</option>
            </select>
          </div>

          <div className="flex justify-between font-bold text-sm text-cyan-400 pt-2 border-t border-dashed border-slate-800">
            <span>Final Paid Total</span>
            <span className="font-serif">${total.toFixed(2)}</span>
          </div>

          {selectedCustomerId && total > 0 && (
            <div className="flex justify-between text-[10px] text-emerald-400 font-medium">
              <span>Loyalty Points to Earn (+10%)</span>
              <span>+{Math.floor(total / 10)} pts</span>
            </div>
          )}
        </div>

        {/* Process button */}
        <button
          id="btn-process-checkout"
          type="button"
          onClick={handleCheckout}
          disabled={cart.length === 0}
          className="w-full cursor-pointer bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 text-white font-semibold py-2.5 rounded-lg text-xs shadow-md transition active:scale-98 disabled:opacity-50"
        >
          Finalize Transaction & Dispense Receipt
        </button>

        {/* View Last Printed Receipt Button */}
        {completedSale && (
          <button
            type="button"
            onClick={() => setCompletedSale(completedSale)}
            className="w-full cursor-pointer bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 text-xs font-semibold py-1.5 rounded flex items-center justify-center gap-1.5"
          >
            <Receipt className="h-4.5 w-4.5 text-cyan-400" />
            Show Receipt details modal
          </button>
        )}
      </div>

      {/* Modal 1: NEW CUSTOMER LOYALTY REGISTRATION */}
      {isNewCustModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-2xl relative"
          >
            <h2 className="text-sm font-bold text-white mb-2">Register Loyalty Customer Profile</h2>
            <p className="text-xs text-slate-500 mb-4">Introduce phone loyalty profiles to build clientele logs.</p>

            <form onSubmit={handleRegisterCustomer} className="space-y-4">
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Customer Full Name</label>
                <input
                  type="text"
                  required
                  value={newCustForm.name}
                  onChange={(e) => setNewCustForm({ ...newCustForm, name: e.target.value })}
                  placeholder="e.g. Metro Gourmet Kitchens"
                  className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Mobile No./Phone (Unique)</label>
                <input
                  type="text"
                  required
                  value={newCustForm.phone}
                  onChange={(e) => setNewCustForm({ ...newCustForm, phone: e.target.value })}
                  placeholder="e.g. +1819304859"
                  className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white font-mono outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Email Address</label>
                <input
                  type="email"
                  value={newCustForm.email}
                  onChange={(e) => setNewCustForm({ ...newCustForm, email: e.target.value })}
                  placeholder="e.g. info@metrogourmet.com"
                  className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white outline-none focus:border-cyan-500"
                />
              </div>

              <div className="pt-4 border-t border-slate-900 flex justify-end gap-2 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setIsNewCustModalOpen(false)}
                  className="cursor-pointer bg-slate-900 hover:bg-slate-800 text-slate-300 py-2 px-4 rounded-lg border border-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="cursor-pointer bg-cyan-600 hover:bg-cyan-500 text-white py-2 px-5 rounded-lg shadow animate-pulse"
                >
                  Register Profile
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Modal 2: PRINTABLE THERMAL RECEIPT EMULATOR */}
      {completedSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-sm rounded-none border-2 border-slate-350 bg-white p-6 shadow-2xl relative text-slate-900 font-mono text-left"
            id="print-receipt-paper"
          >
            {/* Close Button */}
            <button 
              type="button"
              onClick={() => setCompletedSale(null)}
              className="absolute top-4 right-4 text-slate-500 hover:text-slate-900 font-sans text-xs underline cursor-pointer font-bold border rounded p-1 hover:bg-slate-100"
            >
              [Close Receipt Window]
            </button>

            <div className="mt-6 flex flex-col items-center border-b border-dashed border-slate-400 pb-4 text-center">
              <span className="text-xl font-extrabold tracking-tight">COLD STORE MANAGER PRO</span>
              <span className="text-[10px] text-slate-500 mt-1">INDUSTRIAL COLD ROOM LOGISTICS</span>
              <span className="text-[10px] text-slate-500">PORT ROAD, COMPLEX SHED 4A</span>
            </div>

            {/* Receipt metadata */}
            <div className="py-3 text-[11px] space-y-1 border-b border-dashed border-slate-400">
              <div className="flex justify-between">
                <span>Receipt Ref:</span>
                <span className="font-bold">{completedSale.receiptNumber}</span>
              </div>
              <div className="flex justify-between">
                <span>Timestamp:</span>
                <span>{new Date(completedSale.date).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Attended Staff:</span>
                <span>{completedSale.salespersonName} ({userRole})</span>
              </div>
              <div className="flex justify-between">
                <span>Payment Typology:</span>
                <span className="font-bold">{completedSale.paymentMethod.replace('_', ' ')}</span>
              </div>
            </div>

            {/* Items Ledger */}
            <div className="py-4 text-[11px] border-b border-dashed border-slate-400">
              <span className="font-bold text-[10px] uppercase block mb-2 tracking-wider text-slate-500 select-none">Dispensed Batches list:</span>
              <div className="space-y-2">
                {completedSale.items.map((item: any, i: number) => (
                  <div key={i}>
                    <div className="flex justify-between font-bold">
                      <span>{item.productName}</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-600">
                      <span>
                        ${item.price.toFixed(2)} x {item.quantity} Qty
                      </span>
                      <span>
                        ${item.total.toFixed(2)}
                      </span>
                    </div>
                    
                    {/* Temperature instructions specified per item */}
                    <div className="bg-slate-100 text-[9px] px-1.5 py-0.5 rounded text-slate-700 italic border border-slate-200 mt-0.5 block">
                      🌡️ Ideal Temp: {getTemperatureRange(products.find(p => p.id === item.productId)?.categoryId || 'Default')}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Total blocks */}
            <div className="py-3 text-[11px] space-y-1">
              <div className="flex justify-between">
                <span>Subtotal Sum:</span>
                <span>${completedSale.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-yellow-700">
                <span>Discounts Applied:</span>
                <span>-${completedSale.discount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold border-t border-slate-350 pt-1.5">
                <span>NET PAID CHARGES:</span>
                <span>${completedSale.total.toFixed(2)}</span>
              </div>
            </div>

            {/* Loyalty points block */}
            {completedSale.loyaltyPointsEarned > 0 && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-2 text-center rounded text-[10px] my-3">
                🎉 Loyalty points awarded this visit: <span className="font-extrabold">+{completedSale.loyaltyPointsEarned} pts</span>
              </div>
            )}

            {/* Environmental / Logistics declarations */}
            <div className="border-t border-dashed border-slate-400 pt-3 text-[9px] text-slate-500 text-center space-y-1">
              <p className="font-bold uppercase tracking-wider">Storage Environmental Tag Verified</p>
              <p>Keep frozen products in core subzero temperatures. Rotate inventory according to FIFO guidelines.</p>
              <p className="pt-2 font-bold select-none text-slate-705">Thank You For Sourcing With Us!</p>
            </div>

            {/* Simulation Print Button */}
            <div className="mt-5 pt-4 border-t border-slate-200 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="cursor-pointer bg-slate-900 text-white font-sans text-xs px-4 py-2 hover:bg-slate-800 transition flex items-center gap-1.5 font-semibold"
              >
                <Printer className="h-4 w-4" /> Print Thermal Slip
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
