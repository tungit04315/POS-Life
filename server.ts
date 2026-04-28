import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import Database from "better-sqlite3";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Initialize SQLite database
const dbDir = path.join(process.cwd(), "data");
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir);
}
const db = new Database(path.join(dbDir, "app.db"));
db.pragma("journal_mode = WAL");

// Database setup tables
const initDB = () => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE,
      name TEXT NOT NULL,
      category TEXT,
      unit TEXT,
      buy_price REAL DEFAULT 0,
      sell_price REAL DEFAULT 0,
      stock INTEGER DEFAULT 0,
      image TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT,
      address TEXT,
      debt REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER,
      total_amount REAL NOT NULL,
      discount REAL DEFAULT 0,
      amount_paid REAL NOT NULL,
      payment_methods TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(customer_id) REFERENCES customers(id)
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      price REAL NOT NULL,
      FOREIGN KEY(order_id) REFERENCES orders(id),
      FOREIGN KEY(product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY DEFAULT 1,
      bank_id TEXT,
      account_no TEXT,
      account_name TEXT,
      store_name TEXT,
      store_address TEXT,
      store_phone TEXT
    );
    INSERT OR IGNORE INTO settings (id) VALUES (1);
  `);
  
  try {
    db.exec(`ALTER TABLE orders ADD COLUMN payment_methods TEXT;`);
  } catch (e) {
    // Column might already exist, ignore
  }
};
initDB();

// --- API ROUTES ---

// Settings
app.get("/api/settings", (req, res) => {
  const settings = db.prepare("SELECT * FROM settings WHERE id = 1").get();
  res.json(settings || {});
});

app.put("/api/settings", (req, res) => {
  const { bank_id, account_no, account_name, store_name, store_address, store_phone } = req.body;
  try {
    const stmt = db.prepare(
      "UPDATE settings SET bank_id = ?, account_no = ?, account_name = ?, store_name = ?, store_address = ?, store_phone = ? WHERE id = 1"
    );
    stmt.run(bank_id, account_no, account_name, store_name, store_address, store_phone);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Products
app.get("/api/products", (req, res) => {
  const products = db.prepare("SELECT * FROM products").all();
  res.json(products);
});

app.post("/api/products", (req, res) => {
  let { code, name, category, unit, buy_price, sell_price, stock, image } = req.body;
  try {
    if (!code || code.trim() === "") {
        // Find latest code matching SPxxxxx
        const existingCodes = db.prepare("SELECT code FROM products WHERE code LIKE 'SP%'").all() as {code: string}[];
        const spCodes = existingCodes
          .map(p => p.code)
          .map(c => parseInt(c.replace(/^SP/i, ''), 10))
          .filter(n => !isNaN(n));
        const maxCode = spCodes.length > 0 ? Math.max(...spCodes) : 0;
        code = `SP${String(maxCode + 1).padStart(5, '0')}`;
    }

    const stmt = db.prepare(
      "INSERT INTO products (code, name, category, unit, buy_price, sell_price, stock, image) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    );
    const result = stmt.run(code, name, category, unit, buy_price, sell_price, stock, image);
    res.json({ id: result.lastInsertRowid });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.put("/api/products/:id", (req, res) => {
  const { code, name, category, unit, buy_price, sell_price, stock, image } = req.body;
  const { id } = req.params;
  try {
    const stmt = db.prepare(
      "UPDATE products SET code = ?, name = ?, category = ?, unit = ?, buy_price = ?, sell_price = ?, stock = ?, image = ? WHERE id = ?"
    );
    stmt.run(code, name, category, unit, buy_price, sell_price, stock, image, id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.delete("/api/products/:id", (req, res) => {
  try {
    db.prepare("DELETE FROM products WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Customers
app.get("/api/customers", (req, res) => {
  const customers = db.prepare("SELECT * FROM customers").all();
  res.json(customers);
});

app.post("/api/customers", (req, res) => {
  const { name, phone, address } = req.body;
  try {
    const stmt = db.prepare("INSERT INTO customers (name, phone, address) VALUES (?, ?, ?)");
    const result = stmt.run(name, phone, address);
    res.json({ id: result.lastInsertRowid });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Orders (POS Checkout)
app.post("/api/orders", (req, res) => {
  const { customer_id, total_amount, discount, amount_paid, payment_methods, items } = req.body;
  
  const processOrder = db.transaction(() => {
    // 1. Create order
    const orderStmt = db.prepare(
      "INSERT INTO orders (customer_id, total_amount, discount, amount_paid, payment_methods) VALUES (?, ?, ?, ?, ?)"
    );
    const orderResult = orderStmt.run(
      customer_id || null, 
      total_amount, 
      discount, 
      amount_paid,
      payment_methods ? JSON.stringify(payment_methods) : null
    );
    const orderId = orderResult.lastInsertRowid;

    // 2. Add order items & update stock
    const itemStmt = db.prepare(
      "INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)"
    );
    const updateStockStmt = db.prepare(
      "UPDATE products SET stock = stock - ? WHERE id = ?"
    );

    for (const item of items) {
      itemStmt.run(orderId, item.product_id, item.quantity, item.price);
      updateStockStmt.run(item.quantity, item.product_id);
    }

    // 3. Update customer debt if amount_paid < total_amount - discount
    if (customer_id) {
      const finalAmount = total_amount - discount;
      if (amount_paid < finalAmount) {
        const debtIncrease = finalAmount - amount_paid;
        db.prepare("UPDATE customers SET debt = debt + ? WHERE id = ?").run(debtIncrease, customer_id);
      }
    }

    return orderId;
  });

  try {
    const orderId = processOrder();
    res.json({ success: true, order_id: orderId });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.get("/api/dashboard", (req, res) => {
  const totalProducts = db.prepare("SELECT COUNT(*) as count FROM products").get() as {count: number};
  const totalCustomers = db.prepare("SELECT COUNT(*) as count FROM customers").get() as {count: number};
  const todayRevenue = db.prepare("SELECT SUM(amount_paid) as revenue FROM orders WHERE date(created_at) = date('now')").get() as {revenue: number};
  const totalDebt = db.prepare("SELECT SUM(debt) as debt FROM customers").get() as {debt: number};

  res.json({
    totalProducts: totalProducts.count,
    totalCustomers: totalCustomers.count,
    todayRevenue: todayRevenue.revenue || 0,
    totalDebt: totalDebt.debt || 0
  });
});

// Setup Vite & Static Files
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // eslint-disable-next-line
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
