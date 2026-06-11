import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { 
  User, 
  Category, 
  Product, 
  Sale, 
  Supplier, 
  Customer, 
  PurchaseHistory, 
  AppNotification 
} from '../src/types';

const DB_FILE = path.join(process.cwd(), 'db.json');

interface Schema {
  users: User[];
  categories: Category[];
  products: Product[];
  sales: Sale[];
  suppliers: Supplier[];
  customers: Customer[];
  purchaseHistory: PurchaseHistory[];
  notifications: AppNotification[];
}

// Generate secure salt & seed passwords
const adminHash = bcrypt.hashSync('admin123', 10);
const managerHash = bcrypt.hashSync('manager123', 10);
const salesHash = bcrypt.hashSync('sales123', 10);

const DEFAULT_DB: Schema = {
  users: [
    {
      id: "u-admin",
      username: "admin",
      name: "Chief Administrator",
      role: "Admin",
      email: "admin@coldstore.com",
      password: adminHash,
      createdAt: new Date().toISOString()
    },
    {
      id: "u-manager",
      username: "manager",
      name: "Cold Store Manager",
      role: "Manager",
      email: "manager@coldstore.com",
      password: managerHash,
      createdAt: new Date().toISOString()
    },
    {
      id: "u-sales",
      username: "sales",
      name: "Sales Associate",
      role: "Salesperson",
      email: "sales@coldstore.com",
      password: salesHash,
      createdAt: new Date().toISOString()
    }
  ],
  categories: [
    { id: "c-deep-freezer", name: "Deep Frozen Meats", description: "Preservation of carcass, cuts, and processed meats.", tempRange: "-18°C to -25°C" },
    { id: "c-seafood", name: "Frozen Seafood", description: "Storage for fish, shrimps, lobsters, and shellfish.", tempRange: "-20°C to -30°C" },
    { id: "c-dairy", name: "Dairy Products", description: "Storage for cheeses, butter, fresh milk, and cream.", tempRange: "0°C to 4°C" },
    { id: "c-vaccines", name: "Pharmaceuticals", description: "Temperature critical vaccine and drug packages.", tempRange: "2°C to 8°C" },
    { id: "c-produce", name: "Fresh Fruits & Veg", description: "Controlled atmosphere rack storage.", tempRange: "4°C to 8°C" }
  ],
  products: [
    {
      id: "p-beef-ribeye",
      barcode: "715423859011",
      name: "Raw Premium Beef Ribeye Cut (15kg box)",
      categoryId: "c-deep-freezer",
      price: 185.00,
      costPrice: 120.00,
      stock: 42,
      minStock: 15,
      expiryDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10), // 180 days away
      storageSection: "Freezer Bay A - Rack 3",
      unit: "box",
      createdAt: new Date().toISOString()
    },
    {
      id: "p-norwegian-salmon",
      barcode: "931221054321",
      name: "Norwegian Whole Salmon (Pre-packed 10kg)",
      categoryId: "c-seafood",
      price: 210.00,
      costPrice: 145.00,
      stock: 8, // Low Stock alert trigger
      minStock: 10,
      expiryDate: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10), // Expiring in 8 days!
      storageSection: "Seafood Deep Freeze - Section 2",
      unit: "box",
      createdAt: new Date().toISOString()
    },
    {
      id: "p-salted-butter",
      barcode: "841234987654",
      name: "Salted Butter blocks (25kg bulk container)",
      categoryId: "c-dairy",
      price: 130.00,
      costPrice: 95.00,
      stock: 24,
      minStock: 5,
      expiryDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      storageSection: "Cold Room Dairy - Row 1",
      unit: "container",
      createdAt: new Date().toISOString()
    },
    {
      id: "p-frozen-shrimp",
      barcode: "651902834716",
      name: "Tiger Shrimps (1kg packets)",
      categoryId: "c-seafood",
      price: 22.00,
      costPrice: 14.50,
      stock: 120,
      minStock: 20,
      expiryDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10), // Expired 3 days ago!
      storageSection: "Seafood Freezer - Row C",
      unit: "packet",
      createdAt: new Date().toISOString()
    },
    {
      id: "p-cheddar-wheels",
      barcode: "501234509876",
      name: "Mature Cheddar Cheese (10kg Wheel)",
      categoryId: "c-dairy",
      price: 115.00,
      costPrice: 80.00,
      stock: 19,
      minStock: 5,
      expiryDate: new Date(Date.now() + 120 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      storageSection: "Cheese Humidifier Cabin",
      unit: "wheel",
      createdAt: new Date().toISOString()
    }
  ],
  sales: [
    {
      id: "s-rec-001",
      receiptNumber: "CS-REC-2026-0001",
      items: [
        { productId: "p-beef-ribeye", productName: "Raw Premium Beef Ribeye Cut (15kg box)", price: 185.00, quantity: 2, total: 370.00 },
        { productId: "p-cheddar-wheels", productName: "Mature Cheddar Cheese (10kg Wheel)", price: 115.00, quantity: 1, total: 115.00 }
      ],
      subtotal: 485.00,
      discount: 15.00,
      total: 470.00,
      customerId: "cust-01",
      loyaltyPointsEarned: 47,
      paymentMethod: "Card",
      salespersonId: "u-sales",
      salespersonName: "Sales Associate",
      date: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString() // 1 hour ago
    },
    {
      id: "s-rec-002",
      receiptNumber: "CS-REC-2026-0002",
      items: [
        { productId: "p-salted-butter", productName: "Salted Butter blocks (25kg bulk container)", price: 130.00, quantity: 1, total: 130.00 }
      ],
      subtotal: 130.00,
      discount: 0,
      total: 130.00,
      customerId: "cust-02",
      loyaltyPointsEarned: 13,
      paymentMethod: "Mobile_Money",
      salespersonId: "u-sales",
      salespersonName: "Sales Associate",
      date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() // Yesterday
    },
    {
      id: "s-rec-003",
      receiptNumber: "CS-REC-2026-0003",
      items: [
        { productId: "p-frozen-shrimp", productName: "Tiger Shrimps (1kg packets)", price: 22.00, quantity: 10, total: 220.00 }
      ],
      subtotal: 220.00,
      discount: 10.00,
      total: 210.00,
      customerId: undefined,
      loyaltyPointsEarned: 0,
      paymentMethod: "Cash",
      salespersonId: "u-manager",
      salespersonName: "Cold Store Manager",
      date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() // 3 days ago
    }
  ],
  suppliers: [
    {
      id: "sup-01",
      name: "Global Seafoods Ltd.",
      contactPerson: "Marcus Vance",
      phone: "+1234567890",
      email: "orders@globalseafoods.com",
      address: "Harbor View Row, Warehouse 4, Dockside",
      category: "Frozen Seafood"
    },
    {
      id: "sup-02",
      name: "Omega Angus Ranch",
      contactPerson: "Dianne Sterling",
      phone: "+1987654321",
      email: "supply@omegaangusranch.com",
      address: "71 Valley View Road, Montana",
      category: "Deep Frozen Meats"
    },
    {
      id: "sup-03",
      name: "Lakeside Dairy Co-op",
      contactPerson: "Jerry Miller",
      phone: "+1122334455",
      email: "commercial@lakesidedairy.com",
      address: "15 Milk Road, Wisconsin",
      category: "Dairy Products"
    }
  ],
  customers: [
    { id: "cust-01", name: "Alfonso Fine Foods Inc.", phone: "+18193048591", email: "alfonso@finefoods.com", loyaltyPoints: 247, createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString() },
    { id: "cust-02", name: "Metro Retail & Catering", phone: "+17180902344", email: "purchasing@metrocater.com", loyaltyPoints: 89, createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString() },
    { id: "cust-03", name: "Prestige Steakhouse Group", phone: "+15124040221", email: "kitchen@prestigebeef.org", loyaltyPoints: 612, createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString() }
  ],
  purchaseHistory: [
    { id: "p-hist-001", supplierId: "sup-02", supplierName: "Omega Angus Ranch", productName: "Raw Premium Beef Ribeye Cut (15kg box)", quantity: 50, pricePerUnit: 120.00, totalCost: 6000.00, date: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString() },
    { id: "p-hist-002", supplierId: "sup-01", supplierName: "Global Seafoods Ltd.", productName: "Norwegian Whole Salmon (Pre-packed 10kg)", quantity: 20, pricePerUnit: 145.00, totalCost: 2900.00, date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString() },
    { id: "p-hist-003", supplierId: "sup-03", supplierName: "Lakeside Dairy Co-op", productName: "Salted Butter blocks (25kg bulk container)", quantity: 30, pricePerUnit: 95.00, totalCost: 2850.00, date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() }
  ],
  notifications: [
    { id: "n-01", type: "Low_Stock", message: "Norwegian Whole Salmon is low in stock! Remaining: 8 boxes (Minimum limit: 10 boxes)", timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(), read: false, meta: { productId: "p-norwegian-salmon" } },
    { id: "n-02", type: "Expiry_Alert", message: "Tiger Shrimps (1kg packets) expired 3 days ago! Please remove immediately from Seafood Freezer - Row C.", timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), read: false, meta: { productId: "p-frozen-shrimp" } },
    { id: "n-03", type: "Expiry_Alert", message: "Norwegian Whole Salmon (Pre-packed 10kg) will expire in 8 days. Prompt action required.", timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), read: true, meta: { productId: "p-norwegian-salmon" } }
  ]
};

class DBManager {
  private data: Schema;

  constructor() {
    this.data = DEFAULT_DB;
    this.init();
  }

  private init() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const fileContent = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(fileContent);
        // Ensure standard fields exist
        this.data.users = this.data.users || DEFAULT_DB.users;
        this.data.categories = this.data.categories || DEFAULT_DB.categories;
        this.data.products = this.data.products || DEFAULT_DB.products;
        this.data.sales = this.data.sales || DEFAULT_DB.sales;
        this.data.suppliers = this.data.suppliers || DEFAULT_DB.suppliers;
        this.data.customers = this.data.customers || DEFAULT_DB.customers;
        this.data.purchaseHistory = this.data.purchaseHistory || DEFAULT_DB.purchaseHistory;
        this.data.notifications = this.data.notifications || DEFAULT_DB.notifications;
      } else {
        this.save();
      }
    } catch (error) {
      console.error("Database reading error (resetting to seed data):", error);
      this.save();
    }
  }

  public save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (error) {
      console.error("Database writing error:", error);
    }
  }

  // Getters
  public getUsers(): User[] { return this.data.users; }
  public getCategories(): Category[] { return this.data.categories; }
  public getProducts(): Product[] { return this.data.products; }
  public getSales(): Sale[] { return this.data.sales; }
  public getSuppliers(): Supplier[] { return this.data.suppliers; }
  public getCustomers(): Customer[] { return this.data.customers; }
  public getPurchaseHistory(): PurchaseHistory[] { return this.data.purchaseHistory; }
  public getNotifications(): AppNotification[] { return this.data.notifications; }

  // Setters
  public setUsers(users: User[]) { this.data.users = users; this.save(); }
  public setCategories(categories: Category[]) { this.data.categories = categories; this.save(); }
  public setProducts(products: Product[]) { this.data.products = products; this.save(); }
  public setSales(sales: Sale[]) { this.data.sales = sales; this.save(); }
  public setSuppliers(suppliers: Supplier[]) { this.data.suppliers = suppliers; this.save(); }
  public setCustomers(customers: Customer[]) { this.data.customers = customers; this.save(); }
  public setPurchaseHistory(pHist: PurchaseHistory[]) { this.data.purchaseHistory = pHist; this.save(); }
  public setNotifications(notifs: AppNotification[]) { this.data.notifications = notifs; this.save(); }

  // Check for expired and low stock items and automatically append alert notifications
  public runCronAlerts() {
    const products = this.getProducts();
    const notifications = [...this.getNotifications()];
    let changed = false;

    const now = new Date();
    const fourteenDaysAway = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    for (const prod of products) {
      const expDate = new Date(prod.expiryDate);
      
      // Expiry checks
      if (expDate <= now) {
        const msg = `${prod.name} expired on ${prod.expiryDate}! Please clean up from ${prod.storageSection}.`;
        const exists = notifications.some(n => n.type === 'Expiry_Alert' && n.meta?.productId === prod.id && n.message.includes('expired on'));
        if (!exists) {
          notifications.unshift({
            id: `n-exp-${prod.id}-${Date.now()}`,
            type: 'Expiry_Alert',
            message: msg,
            timestamp: new Date().toISOString(),
            read: false,
            meta: { productId: prod.id }
          });
          changed = true;
        }
      } else if (expDate <= fourteenDaysAway) {
        const msg = `${prod.name} is expiring soon on ${prod.expiryDate} in ${prod.storageSection}.`;
        const exists = notifications.some(n => n.type === 'Expiry_Alert' && n.meta?.productId === prod.id && n.message.includes('expiring soon'));
        if (!exists) {
          notifications.unshift({
            id: `n-near-${prod.id}-${Date.now()}`,
            type: 'Expiry_Alert',
            message: msg,
            timestamp: new Date().toISOString(),
            read: false,
            meta: { productId: prod.id }
          });
          changed = true;
        }
      }

      // Low Stock checks
      if (prod.stock <= prod.minStock) {
        const msg = `${prod.name} is critically low in stock! Remaining: ${prod.stock} ${prod.unit}s (Level threshold: ${prod.minStock}).`;
        // Only trigger new alert if count doesn't match
        const existingNotif = notifications.find(n => n.type === 'Low_Stock' && n.meta?.productId === prod.id);
        if (!existingNotif || !existingNotif.message.includes(`Remaining: ${prod.stock}`)) {
          // Remove old alert for this product's low stock to avoid duplication
          const filteredNotifs = notifications.filter(n => !(n.type === 'Low_Stock' && n.meta?.productId === prod.id));
          filteredNotifs.unshift({
            id: `n-stock-${prod.id}-${Date.now()}`,
            type: 'Low_Stock',
            message: msg,
            timestamp: new Date().toISOString(),
            read: false,
            meta: { productId: prod.id }
          });
          this.data.notifications = filteredNotifs;
          changed = true;
        }
      }
    }

    if (changed) {
      this.save();
    }
  }
}

export const db = new DBManager();
