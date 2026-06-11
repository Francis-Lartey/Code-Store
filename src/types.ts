/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'Admin' | 'Manager' | 'Salesperson';

export interface User {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  password?: string;
  email: string;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  tempRange: string; // e.g., "-18°C to -22°C"
}

export interface Product {
  id: string;
  barcode: string;
  name: string;
  categoryId: string;
  price: number;
  costPrice: number; // For profit reports
  stock: number;
  minStock: number; // For low stock alerts
  expiryDate: string; // ISO format (YYYY-MM-DD)
  storageSection: string; // Freezer Row A, Cold Room B, etc.
  unit: string; // e.g. "kg", "box", "packet"
  createdAt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Sale {
  id: string;
  receiptNumber: string;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  total: number;
  customerId?: string; // Optional customer index
  loyaltyPointsEarned: number;
  paymentMethod: 'Cash' | 'Card' | 'Mobile_Money';
  salespersonId: string;
  salespersonName: string;
  date: string; // ISO string
}

export interface SaleItem {
  productId: string;
  productName: string;
  price: number;
  quantity: number;
  total: number;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  category: string; // Type of cold store goods supplied (e.g., Seafood, Meat, Dairy)
}

export interface PurchaseHistory {
  id: string;
  supplierId: string;
  supplierName: string;
  productName: string;
  quantity: number;
  pricePerUnit: number;
  totalCost: number;
  date: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  loyaltyPoints: number;
  createdAt: string;
}

export interface DashboardStats {
  totalSalesToday: number;
  totalSalesMonth: number;
  totalProfitToday: number;
  totalProfitMonth: number;
  lowStockCount: number;
  expiredCount: number;
  expiringSoonCount: number; // Less than 14 days
  totalCustomers: number;
}

export interface AppNotification {
  id: string;
  type: 'Low_Stock' | 'Expiry_Alert' | 'System';
  message: string;
  timestamp: string;
  read: boolean;
  meta?: any; // Extra payload
}
