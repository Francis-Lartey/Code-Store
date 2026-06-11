-- ==========================================
-- COLD STORE MANAGEMENT SYSTEM
-- Senior Architect Database Schema Design
-- Target RDBMS: MySQL 8.0+
-- ==========================================

CREATE DATABASE IF NOT EXISTS cold_store_db;
USE cold_store_db;

-- 1. Users & RBAC Table
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(50) PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  role ENUM('Admin', 'Manager', 'Salesperson') NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Categories Table with Thermal Specifications
CREATE TABLE IF NOT EXISTS categories (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  temp_range VARCHAR(50) NOT NULL -- e.g. "-18C to -22C"
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Products/Inventory Table (incorporating storage configurations & barcode indexing)
CREATE TABLE IF NOT EXISTS products (
  id VARCHAR(50) PRIMARY KEY,
  barcode VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(150) NOT NULL,
  category_id VARCHAR(50) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  cost_price DECIMAL(10, 2) NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  min_stock INT NOT NULL DEFAULT 5,
  expiry_date DATE NOT NULL,
  storage_section VARCHAR(100) NOT NULL, -- e.g. Freezer Grid A3
  unit VARCHAR(20) NOT NULL, -- e.g. Box, Piece, Kg
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Add index on barcode for high-speed scanning
CREATE INDEX idx_products_barcode ON products(barcode);
-- Add index on expiry date for background tracking
CREATE INDEX idx_products_expiry ON products(expiry_date);

-- 4. Suppliers Table
CREATE TABLE IF NOT EXISTS suppliers (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  contact_person VARCHAR(100),
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(100) NOT NULL,
  address TEXT,
  category VARCHAR(100) NOT NULL -- e.g., "Frozen Seafood"
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. Customers (Loyalty System) Table
CREATE TABLE IF NOT EXISTS customers (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(20) UNIQUE NOT NULL,
  email VARCHAR(100),
  loyalty_points INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 6. Purchases & Sourcing Ledger
CREATE TABLE IF NOT EXISTS purchase_history (
  id VARCHAR(50) PRIMARY KEY,
  supplier_id VARCHAR(50) NOT NULL,
  product_name VARCHAR(150) NOT NULL,
  quantity INT NOT NULL,
  price_per_unit DECIMAL(10, 2) NOT NULL,
  total_cost DECIMAL(10, 2) GENERATED ALWAYS AS (quantity * price_per_unit) STORED,
  date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 7. Sales Ledger (Header)
CREATE TABLE IF NOT EXISTS sales (
  id VARCHAR(50) PRIMARY KEY,
  receipt_number VARCHAR(100) UNIQUE NOT NULL,
  subtotal DECIMAL(10, 2) NOT NULL,
  discount DECIMAL(10, 2) DEFAULT 0.00,
  total DECIMAL(10, 2) NOT NULL,
  customer_id VARCHAR(50),
  loyalty_points_earned INT NOT NULL DEFAULT 0,
  payment_method ENUM('Cash', 'Card', 'Mobile_Money') NOT NULL,
  salesperson_id VARCHAR(50) NOT NULL,
  date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
  FOREIGN KEY (salesperson_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 8. Sales Items Ledger (Order Items Details)
CREATE TABLE IF NOT EXISTS sale_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sale_id VARCHAR(50) NOT NULL,
  product_id VARCHAR(50) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  quantity INT NOT NULL,
  total_price DECIMAL(10, 2) NOT NULL,
  FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 9. Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
  id VARCHAR(50) PRIMARY KEY,
  type ENUM('Low_Stock', 'Expiry_Alert', 'System') NOT NULL,
  message TEXT NOT NULL,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  is_read BOOLEAN DEFAULT FALSE,
  meta_payload JSON
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- ==========================================
-- SEED DATA PRE-POPULATION (MOCK TRIGGERS)
-- ==========================================

-- Seed categories (thermal spec set)
INSERT INTO categories (id, name, description, temp_range) VALUES
('c-deep-freezer', 'Deep Frozen Meats', 'Preservation of carcass, cuts, and processed meats.', '-18°C to -25°C'),
('c-seafood', 'Frozen Seafood', 'Storage for fish, shrimps, lobsters, and shellfish.', '-20°C to -30°C'),
('c-dairy', 'Dairy Products', 'Storage for cheeses, butter, fresh milk, and cream.', '0°C to 4°C'),
('c-vaccines', 'Pharmaceuticals', 'Temperature critical vaccine and drug packages.', '2°C to 8°C'),
('c-produce', 'Fresh Fruits & Veg', 'Controlled atmosphere rack storage.', '4°C to 8°C');

-- Seed users (Admin, Manager, Salesperson)
-- Note: Default passwords admin123, manager123, sales123 can be mapped here using standard bcrypt tags.
INSERT INTO users (id, username, name, role, email, password, created_at) VALUES
('u-admin', 'admin', 'Chief Administrator', 'Admin', 'admin@coldstore.com', '$2a$10$9H1t6S/8Q/l8L6sUp2CAn.B.pRE5iY08g6q6N1nK.o1fW2A9N4Xre', NOW()),
('u-manager', 'manager', 'Cold Store Manager', 'Manager', 'manager@coldstore.com', '$2a$10$tM9fS2J8V2u8g8S8.W8mHeC2V9pA2.6S1/s9C8V7q2A1W8Xrk3FvC', NOW()),
('u-sales', 'sales', 'Sales Associate', 'Salesperson', 'sales@coldstore.com', '$2a$10$P2S8Q/l8L6sUpe4A.B.fW2A9VpRE5iY08g6q6N1nKq2S8Q9N4Xres', NOW());
