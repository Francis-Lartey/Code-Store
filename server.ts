import express from 'express';
import path from 'path';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createServer as createViteServer } from 'vite';
import { db } from './server/db';
import { User, Product, Category, Sale, Customer, Supplier, AppNotification, PurchaseHistory } from './src/types';

const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'cold-store-secret-token-key-2026';

app.use(express.json());

// Run dynamic alerts evaluation on database startup
db.runCronAlerts();

// ==========================================
// JWT AUTH MIDDLEWARE
// ==========================================
const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) {
      return res.status(403).json({ message: 'Session expired or invalid token' });
    }
    req.user = user;
    next();
  });
};

// ROLE-BASED ACCESS CONTROL MIDDLEWARE
const authorizeRoles = (...roles: string[]) => {
  return (req: any, res: any, next: any) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Unauthorized access. Insufficient privileges.' });
    }
    next();
  };
};

// ==========================================
// 1. AUTHENTICATION SERVICE ENDPOINTS
// ==========================================

// Login Route
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }

  const users = db.getUsers();
  const user = users.find(u => u.username.toLowerCase() === username.toLowerCase());

  if (!user || !user.password) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const passwordIsValid = bcrypt.compareSync(password, user.password);
  if (!passwordIsValid) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  // Create JWT session
  const token = jwt.sign(
    { id: user.id, username: user.username, name: user.name, role: user.role, email: user.email },
    JWT_SECRET,
    { expiresIn: '24h' }
  );

  return res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      email: user.email
    }
  });
});

// Self / Profile Check
app.get('/api/auth/profile', authenticateToken, (req: any, res: any) => {
  res.json({ user: req.user });
});

// Reset Password (Auth / Admin capability)
app.post('/api/auth/reset-password', authenticateToken, (req: any, res: any) => {
  const { userId, newPassword } = req.body;
  
  // Only Admin or self can reset password
  if (req.user.role !== 'Admin' && req.user.id !== userId) {
    return res.status(403).json({ message: 'Permission denied to reset password' });
  }

  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters long' });
  }

  const users = db.getUsers();
  const userIndex = users.findIndex(u => u.id === userId);
  
  if (userIndex === -1) {
    return res.status(404).json({ message: 'User not found' });
  }

  users[userIndex].password = bcrypt.hashSync(newPassword, 10);
  db.setUsers(users);

  res.json({ message: `Password changed successfully for ${users[userIndex].username}` });
});

// Create New System User (Admin role constraint)
app.post('/api/auth/users', authenticateToken, authorizeRoles('Admin'), (req, res) => {
  const { username, password, name, role, email } = req.body;
  if (!username || !password || !name || !role || !email) {
    return res.status(400).json({ message: 'All registration parameters are required' });
  }

  const users = db.getUsers();
  if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
    return res.status(400).json({ message: 'Username is already taken' });
  }

  const newUser: User = {
    id: `u-${Date.now()}`,
    username,
    name,
    role,
    email,
    password: bcrypt.hashSync(password, 10),
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  db.setUsers(users);

  res.status(201).json({
    message: 'User created successfully',
    user: { id: newUser.id, username: newUser.username, name: newUser.name, role: newUser.role, email: newUser.email }
  });
});

// Get List of Users (Admin only)
app.get('/api/auth/users', authenticateToken, authorizeRoles('Admin'), (req, res) => {
  const users = db.getUsers().map(({ password, ...rest }) => rest);
  res.json(users);
});

// Delete User (Admin only)
app.delete('/api/auth/users/:id', authenticateToken, authorizeRoles('Admin'), (req, res) => {
  const { id } = req.params;
  if (id === 'u-admin') {
    return res.status(400).json({ message: 'Root administrator cannot be deleted' });
  }

  const users = db.getUsers();
  const filtered = users.filter(u => u.id !== id);
  
  if (users.length === filtered.length) {
    return res.status(404).json({ message: 'User not found' });
  }

  db.setUsers(filtered);
  res.json({ message: 'User deleted successfully' });
});


// ==========================================
// 2. INVENTORY MODULE ENDPOINTS
// ==========================================

// Get All Categories
app.get('/api/categories', authenticateToken, (req, res) => {
  res.json(db.getCategories());
});

// Add Category
app.post('/api/categories', authenticateToken, authorizeRoles('Admin', 'Manager'), (req, res) => {
  const { name, description, tempRange } = req.body;
  if (!name || !tempRange) {
    return res.status(400).json({ message: 'Category Name and Temperature Range are required' });
  }

  const categories = db.getCategories();
  const newCat = {
    id: `c-${name.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`,
    name,
    description: description || '',
    tempRange
  };

  categories.push(newCat);
  db.setCategories(categories);
  res.status(201).json(newCat);
});

// Get All Products
app.get('/api/products', authenticateToken, (req, res) => {
  db.runCronAlerts(); // Evaluate triggers
  res.json(db.getProducts());
});

// Get Single Product by ID
app.get('/api/products/:id', authenticateToken, (req, res) => {
  const products = db.getProducts();
  const prod = products.find(p => p.id === req.params.id);
  if (!prod) return res.status(404).json({ message: 'Product not found' });
  res.json(prod);
});

// Get Single Product by Barcode scanning
app.get('/api/products/barcode/:barcode', authenticateToken, (req, res) => {
  const products = db.getProducts();
  const prod = products.find(p => p.barcode === req.params.barcode);
  if (!prod) return res.status(404).json({ message: 'Product with this barcode not found' });
  res.json(prod);
});

// Create Product
app.post('/api/products', authenticateToken, authorizeRoles('Admin', 'Manager'), (req, res) => {
  const { name, barcode, categoryId, price, costPrice, stock, minStock, expiryDate, storageSection, unit } = req.body;
  
  if (!name || !barcode || !categoryId || price === undefined || costPrice === undefined || stock === undefined || !expiryDate || !storageSection || !unit) {
    return res.status(400).json({ message: 'All product specification parameters must be fully completed.' });
  }

  const products = db.getProducts();
  if (products.some(p => p.barcode === barcode)) {
    return res.status(400).json({ message: 'Product barcode already exists in the system.' });
  }

  const newProduct: Product = {
    id: `p-${Date.now()}`,
    barcode,
    name,
    categoryId,
    price: Number(price),
    costPrice: Number(costPrice),
    stock: Number(stock),
    minStock: Number(minStock || 5),
    expiryDate,
    storageSection,
    unit,
    createdAt: new Date().toISOString()
  };

  products.push(newProduct);
  db.setProducts(products);
  db.runCronAlerts(); // Regenerate alerts list

  res.status(201).json(newProduct);
});

// Edit Product
app.put('/api/products/:id', authenticateToken, authorizeRoles('Admin', 'Manager'), (req, res) => {
  const { id } = req.params;
  const { name, barcode, categoryId, price, costPrice, stock, minStock, expiryDate, storageSection, unit } = req.body;

  const products = db.getProducts();
  const idx = products.findIndex(p => p.id === id);
  if (idx === -1) return res.status(404).json({ message: 'Product not found' });

  // Barcode collision verification
  if (barcode && products.some(p => p.barcode === barcode && p.id !== id)) {
    return res.status(400).json({ message: 'Barcode is already assigned to another product.' });
  }

  products[idx] = {
    ...products[idx],
    name: name || products[idx].name,
    barcode: barcode || products[idx].barcode,
    categoryId: categoryId || products[idx].categoryId,
    price: price !== undefined ? Number(price) : products[idx].price,
    costPrice: costPrice !== undefined ? Number(costPrice) : products[idx].costPrice,
    stock: stock !== undefined ? Number(stock) : products[idx].stock,
    minStock: minStock !== undefined ? Number(minStock) : products[idx].minStock,
    expiryDate: expiryDate || products[idx].expiryDate,
    storageSection: storageSection || products[idx].storageSection,
    unit: unit || products[idx].unit
  };

  db.setProducts(products);
  db.runCronAlerts();

  res.json(products[idx]);
});

// Delete Product
app.delete('/api/products/:id', authenticateToken, authorizeRoles('Admin', 'Manager'), (req, res) => {
  const { id } = req.params;
  const products = db.getProducts();
  const filtered = products.filter(p => p.id !== id);

  if (products.length === filtered.length) {
    return res.status(404).json({ message: 'Product not found' });
  }

  db.setProducts(filtered);
  
  // Clean up notifications linked to deleted product
  const notifs = db.getNotifications().filter(n => n.meta?.productId !== id);
  db.setNotifications(notifs);

  res.json({ message: 'Product removed from catalog.' });
});


// ==========================================
// 3. SALES MODULE ENDPOINTS
// ==========================================

// Get Sales Logs
app.get('/api/sales', authenticateToken, (req, res) => {
  res.json(db.getSales());
});

// Create Sale (Checkout Shopping Cart)
app.post('/api/sales', authenticateToken, (req: any, res: any) => {
  const { cart, discount, customerId, paymentMethod } = req.body;

  if (!cart || !Array.isArray(cart) || cart.length === 0) {
    return res.status(400).json({ message: 'Checkout cart is empty or format is invalid.' });
  }

  const products = db.getProducts();
  const customers = db.getCustomers();
  const sales = db.getSales();

  // 1. Verify Stock availability for all items first
  for (const item of cart) {
    const prod = products.find(p => p.id === item.productId);
    if (!prod) {
      return res.status(404).json({ message: `Product reference ${item.productId} not found.` });
    }
    if (prod.stock < item.quantity) {
      return res.status(400).json({ message: `Insufficient product item stock: [${prod.name}] currently has ${prod.stock} left (Requested: ${item.quantity}).` });
    }
  }

  // 2. Process Checkout
  const saleItems = [];
  let subtotal = 0;

  for (const item of cart) {
    const prod = products.find(p => p.id === item.productId)!;
    // Deduct stock
    prod.stock -= item.quantity;
    
    const rowTotal = prod.price * item.quantity;
    subtotal += rowTotal;

    saleItems.push({
      productId: prod.id,
      productName: prod.name,
      price: prod.price,
      quantity: item.quantity,
      total: rowTotal
    });
  }

  const actualDiscount = Number(discount || 0);
  const total = Math.max(0, subtotal - actualDiscount);

  // 3. Loyalty Integration
  let pointsEarned = 0;
  if (customerId) {
    const customer = customers.find(c => c.id === customerId);
    if (customer) {
      // 1 point per $10 spent
      pointsEarned = Math.floor(total / 10);
      customer.loyaltyPoints += pointsEarned;
    }
  }

  const receiptNumber = `CS-REC-2026-${String(sales.length + 1).padStart(4, '0')}`;
  
  const newSale: Sale = {
    id: `s-rec-${Date.now()}`,
    receiptNumber,
    items: saleItems,
    subtotal,
    discount: actualDiscount,
    total,
    customerId,
    loyaltyPointsEarned: pointsEarned,
    paymentMethod,
    salespersonId: req.user.id,
    salespersonName: req.user.name,
    date: new Date().toISOString()
  };

  // Persists changes
  sales.unshift(newSale); // New sales first
  db.setSales(sales);
  db.setProducts(products); // Saved with deducted stock levels
  if (customerId) {
    db.setCustomers(customers);
  }

  // Fire stock alert triggers instantly
  db.runCronAlerts();

  res.status(201).json(newSale);
});


// ==========================================
// 4. SUPPLIER MODULE ENDPOINTS
// ==========================================

app.get('/api/suppliers', authenticateToken, (req, res) => {
  res.json(db.getSuppliers());
});

app.post('/api/suppliers', authenticateToken, authorizeRoles('Admin', 'Manager'), (req, res) => {
  const { name, contactPerson, phone, email, address, category } = req.body;
  if (!name || !phone || !email || !category) {
    return res.status(400).json({ message: 'Sourcing Supplier Name, phone, email, and category type are required' });
  }

  const suppliers = db.getSuppliers();
  const newSupplier: Supplier = {
    id: `sup-${Date.now()}`,
    name,
    contactPerson: contactPerson || '',
    phone,
    email,
    address: address || '',
    category
  };

  suppliers.push(newSupplier);
  db.setSuppliers(suppliers);
  res.status(201).json(newSupplier);
});

// Edit Supplier
app.put('/api/suppliers/:id', authenticateToken, authorizeRoles('Admin', 'Manager'), (req, res) => {
  const { id } = req.params;
  const { name, contactPerson, phone, email, address, category } = req.body;

  const suppliers = db.getSuppliers();
  const idx = suppliers.findIndex(s => s.id === id);
  if (idx === -1) return res.status(404).json({ message: 'Supplier not found' });

  suppliers[idx] = {
    ...suppliers[idx],
    name: name || suppliers[idx].name,
    contactPerson: contactPerson !== undefined ? contactPerson : suppliers[idx].contactPerson,
    phone: phone || suppliers[idx].phone,
    email: email || suppliers[idx].email,
    address: address !== undefined ? address : suppliers[idx].address,
    category: category || suppliers[idx].category
  };

  db.setSuppliers(suppliers);
  res.json(suppliers[idx]);
});

// Delete Supplier
app.delete('/api/suppliers/:id', authenticateToken, authorizeRoles('Admin', 'Manager'), (req, res) => {
  const { id } = req.params;
  const suppliers = db.getSuppliers();
  const filtered = suppliers.filter(s => s.id !== id);

  if (suppliers.length === filtered.length) {
    return res.status(404).json({ message: 'Supplier not found' });
  }

  db.setSuppliers(filtered);
  res.json({ message: 'Supplier profile deleted from file logs.' });
});

// Purchase history ledger (Admin & Manager)
app.get('/api/purchases', authenticateToken, authorizeRoles('Admin', 'Manager'), (req, res) => {
  res.json(db.getPurchaseHistory());
});

app.post('/api/purchases', authenticateToken, authorizeRoles('Admin', 'Manager'), (req, res) => {
  const { supplierId, productName, quantity, pricePerUnit } = req.body;
  if (!supplierId || !productName || !quantity || !pricePerUnit) {
    return res.status(400).json({ message: 'Missing parameters for Purchase Ledger entry' });
  }

  const suppliers = db.getSuppliers();
  const matchedSup = suppliers.find(s => s.id === supplierId);
  if (!matchedSup) return res.status(404).json({ message: 'Selected Supplier not valid' });

  const pHist = db.getPurchaseHistory();
  const newPurchase: PurchaseHistory = {
    id: `p-hist-${Date.now()}`,
    supplierId,
    supplierName: matchedSup.name,
    productName,
    quantity: Number(quantity),
    pricePerUnit: Number(pricePerUnit),
    totalCost: Number(quantity) * Number(pricePerUnit),
    date: new Date().toISOString()
  };

  pHist.unshift(newPurchase);
  db.setPurchaseHistory(pHist);

  // Also check if product exists. If product exists, automatically re-stock it!
  const products = db.getProducts();
  const mProduct = products.find(p => p.name.toLowerCase().trim() === productName.toLowerCase().trim());
  if (mProduct) {
    mProduct.stock += Number(quantity);
    db.setProducts(products);
    db.runCronAlerts();
  }

  res.status(201).json(newPurchase);
});


// ==========================================
// 5. CUSTOMER MODULE ENDPOINTS
// ==========================================

app.get('/api/customers', authenticateToken, (req, res) => {
  res.json(db.getCustomers());
});

app.post('/api/customers', authenticateToken, (req, res) => {
  const { name, phone, email } = req.body;
  if (!name || !phone) {
    return res.status(400).json({ message: 'Customer name and phone number are required.' });
  }

  const customers = db.getCustomers();
  if (customers.some(c => c.phone === phone)) {
    return res.status(400).json({ message: 'A loyalty customer with this phone number already exists.' });
  }

  const newCust: Customer = {
    id: `cust-${Date.now()}`,
    name,
    phone,
    email: email || '',
    loyaltyPoints: 0,
    createdAt: new Date().toISOString()
  };

  customers.push(newCust);
  db.setCustomers(customers);

  res.status(201).json(newCust);
});

// Edit Customer Details
app.put('/api/customers/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { name, phone, email, loyaltyPoints } = req.body;

  const customers = db.getCustomers();
  const idx = customers.findIndex(c => c.id === id);
  if (idx === -1) return res.status(404).json({ message: 'Customer not found' });

  if (phone && customers.some(c => c.phone === phone && c.id !== id)) {
    return res.status(400).json({ message: 'Phone number already assigned to another customer.' });
  }

  customers[idx] = {
    ...customers[idx],
    name: name || customers[idx].name,
    phone: phone || customers[idx].phone,
    email: email !== undefined ? email : customers[idx].email,
    loyaltyPoints: loyaltyPoints !== undefined ? Number(loyaltyPoints) : customers[idx].loyaltyPoints
  };

  db.setCustomers(customers);
  res.json(customers[idx]);
});

// Delete Customer loyalty profile
app.delete('/api/customers/:id', authenticateToken, authorizeRoles('Admin', 'Manager'), (req, res) => {
  const { id } = req.params;
  const customers = db.getCustomers();
  const filtered = customers.filter(c => c.id !== id);

  if (customers.length === filtered.length) {
    return res.status(404).json({ message: 'Customer profile not found' });
  }

  db.setCustomers(filtered);
  res.json({ message: 'Loyalty member profile removed.' });
});


// ==========================================
// 6. DETAILED ANALYTIC & REPORTING MODULE
// ==========================================

app.get('/api/reports/summary', authenticateToken, (req, res) => {
  const p = db.getProducts();
  const s = db.getSales();
  const c = db.getCustomers();

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const currentMonthStr = now.toISOString().slice(0, 7); // "YYYY-MM"

  let totalSalesToday = 0;
  let totalSalesMonth = 0;
  let totalProfitToday = 0;
  let totalProfitMonth = 0;

  // Track product profit reference to prevent index rechecks
  const prodCostMap = new Map(p.map(prod => [prod.id, prod.costPrice]));

  s.forEach((sale) => {
    const saleDateStr = sale.date.slice(0, 10);
    const saleMonthStr = sale.date.slice(0, 7);

    // Calculate individual profit for this transaction
    let transactionProfit = 0;
    sale.items.forEach(item => {
      const costPrice = prodCostMap.get(item.productId) || (item.price * 0.7); // default 30% margin if deleted product
      const itemProfit = (item.price - costPrice) * item.quantity;
      transactionProfit += itemProfit;
    });

    // Discount reduces overall sale yield and profit margin
    transactionProfit = Math.max(0, transactionProfit - sale.discount);

    if (saleDateStr === todayStr) {
      totalSalesToday += sale.total;
      totalProfitToday += transactionProfit;
    }

    if (saleMonthStr === currentMonthStr) {
      totalSalesMonth += sale.total;
      totalProfitMonth += transactionProfit;
    }
  });

  const lowStockCount = p.filter(prod => prod.stock <= prod.minStock).length;
  const expiredCount = p.filter(prod => new Date(prod.expiryDate) <= now).length;
  const expiringSoonCount = p.filter(prod => {
    const exp = new Date(prod.expiryDate);
    const fourteenDaysAway = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
    return exp > now && exp <= fourteenDaysAway;
  }).length;

  res.json({
    totalSalesToday,
    totalSalesMonth,
    totalProfitToday,
    totalProfitMonth,
    lowStockCount,
    expiredCount,
    expiringSoonCount,
    totalCustomers: c.length
  });
});

// Analytical series endpoint for charts (Sales & Profit of past 7 days)
app.get('/api/reports/charts/weekly', authenticateToken, (req, res) => {
  const sales = db.getSales();
  const products = db.getProducts();
  const costMap = new Map(products.map(p => [p.id, p.costPrice]));

  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    days.push({
      dateStr: d.toISOString().slice(0, 10),
      dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
      sales: 0,
      profit: 0
    });
  }

  sales.forEach(sale => {
    const saleDate = sale.date.slice(0,10);
    const blockIndex = days.findIndex(d => d.dateStr === saleDate);
    if (blockIndex !== -1) {
      days[blockIndex].sales += sale.total;

      let transactionProfit = 0;
      sale.items.forEach(item => {
        const costPrice = costMap.get(item.productId) || (item.price * 0.7);
        transactionProfit += (item.price - costPrice) * item.quantity;
      });
      transactionProfit = Math.max(0, transactionProfit - sale.discount);
      days[blockIndex].profit += transactionProfit;
    }
  });

  res.json(days);
});


// ==========================================
// 7. NOTIFICATIONS MODULE (ALERTS, WHATSAPP)
// ==========================================

// Get Notifications
app.get('/api/notifications', authenticateToken, (req, res) => {
  res.json(db.getNotifications());
});

// Dismiss / Read individual Notification
app.put('/api/notifications/:id/read', authenticateToken, (req, res) => {
  const notifs = db.getNotifications();
  const idx = notifs.findIndex(n => n.id === req.params.id);
  if (idx !== -1) {
    notifs[idx].read = true;
    db.setNotifications(notifs);
  }
  res.json({ success: true });
});

// Dismiss All
app.post('/api/notifications/read-all', authenticateToken, (req, res) => {
  const notifs = db.getNotifications().map(n => ({ ...n, read: true }));
  db.setNotifications(notifs);
  res.json({ success: true });
});

// Simulation of WhatsApp Notification Dispatch for alerts
app.post('/api/notifications/whatsapp', authenticateToken, authorizeRoles('Admin', 'Manager'), (req, res) => {
  const { phone, message } = req.body;
  if (!phone || !message) {
    return res.status(400).json({ message: 'Destination phone number and dispatch message are required.' });
  }

  // Simulator logger
  console.log(`\n--- WHATSAPP NOTIFICATION DISPATCHED ---`);
  console.log(`To: ${phone}`);
  console.log(`Body: ${message}`);
  console.log(`Status: DISPATCHED SUCCESSFULLY (API STATUS 200 OK)`);
  console.log(`-----------------------------------------\n`);

  res.json({
    success: true,
    message: 'WhatsApp notification dispatched to staff successfully (Simulator API Mode).',
    dispatchedTo: phone,
    payload: message,
    timestamp: new Date().toISOString()
  });
});


// ==========================================
// VITE AND INDEX SERVING SYSTEM
// ==========================================

const startServer = async () => {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    // Production client serving
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cold Store Backend running on host 0.0.0.0, port ${PORT}`);
  });
};

startServer().catch(err => {
  console.error("Failed to start full-stack server application:", err);
});
