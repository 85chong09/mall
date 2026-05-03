const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, 'data');
if (!fs.existsSync(dbPath)) {
  fs.mkdirSync(dbPath, { recursive: true });
}

const db = new sqlite3.Database(path.join(dbPath, 'mall.db'));

const initDatabase = () => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run(`
        CREATE TABLE IF NOT EXISTS categories (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          parent_id INTEGER DEFAULT 0,
          sort_order INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (parent_id) REFERENCES categories(id)
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS products (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          description TEXT,
          original_price REAL NOT NULL,
          selling_price REAL NOT NULL,
          category_id INTEGER,
          status TEXT DEFAULT 'draft',
          is_recommended INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (category_id) REFERENCES categories(id)
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS product_specs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          product_id INTEGER NOT NULL,
          spec_name TEXT NOT NULL,
          spec_value TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (product_id) REFERENCES products(id)
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS product_skus (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          product_id INTEGER NOT NULL,
          sku_code TEXT UNIQUE,
          specs TEXT NOT NULL,
          price REAL NOT NULL,
          stock INTEGER NOT NULL DEFAULT 0,
          status TEXT DEFAULT 'active',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (product_id) REFERENCES products(id)
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS product_images (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          product_id INTEGER NOT NULL,
          image_url TEXT NOT NULL,
          sort_order INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (product_id) REFERENCES products(id)
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS orders (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          order_no TEXT UNIQUE NOT NULL,
          user_id INTEGER DEFAULT 0,
          user_name TEXT,
          user_phone TEXT,
          total_amount REAL NOT NULL DEFAULT 0,
          discount_amount REAL DEFAULT 0,
          pay_amount REAL NOT NULL DEFAULT 0,
          pay_status TEXT DEFAULT 'pending',
          order_status TEXT DEFAULT 'pending',
          receiver_name TEXT NOT NULL,
          receiver_phone TEXT NOT NULL,
          receiver_address TEXT NOT NULL,
          remark TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          paid_at DATETIME
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS order_items (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          order_id INTEGER NOT NULL,
          product_id INTEGER NOT NULL,
          sku_id INTEGER,
          product_title TEXT NOT NULL,
          sku_specs TEXT,
          price REAL NOT NULL,
          quantity INTEGER NOT NULL DEFAULT 1,
          subtotal REAL NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (order_id) REFERENCES orders(id),
          FOREIGN KEY (product_id) REFERENCES products(id)
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS order_logistics (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          order_id INTEGER NOT NULL,
          logistics_company TEXT,
          tracking_number TEXT,
          status TEXT DEFAULT 'pending',
          shipped_at DATETIME,
          delivered_at DATETIME,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (order_id) REFERENCES orders(id)
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS order_tags (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          order_id INTEGER NOT NULL,
          tag_name TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (order_id) REFERENCES orders(id)
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS refunds (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          order_id INTEGER NOT NULL,
          refund_no TEXT UNIQUE NOT NULL,
          refund_type TEXT NOT NULL,
          reason TEXT NOT NULL,
          amount REAL NOT NULL,
          status TEXT DEFAULT 'pending',
          apply_time DATETIME DEFAULT CURRENT_TIMESTAMP,
          audit_time DATETIME,
          audit_remark TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (order_id) REFERENCES orders(id)
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS notices (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          type TEXT NOT NULL DEFAULT 'system_notice',
          title TEXT NOT NULL,
          content TEXT,
          is_active INTEGER DEFAULT 1,
          sort_order INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS coupons (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          type TEXT NOT NULL DEFAULT 'full_reduction',
          discount_value REAL NOT NULL DEFAULT 0,
          min_amount REAL NOT NULL DEFAULT 0,
          start_time DATETIME,
          end_time DATETIME,
          total_count INTEGER NOT NULL DEFAULT 0,
          used_count INTEGER NOT NULL DEFAULT 0,
          receive_count INTEGER NOT NULL DEFAULT 0,
          per_user_limit INTEGER NOT NULL DEFAULT 1,
          distribution_type TEXT NOT NULL DEFAULT 'public',
          status TEXT NOT NULL DEFAULT 'active',
          description TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS user_coupons (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          coupon_id INTEGER NOT NULL,
          user_id INTEGER NOT NULL,
          user_name TEXT,
          user_phone TEXT,
          status TEXT NOT NULL DEFAULT 'unused',
          received_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          used_at DATETIME,
          order_id INTEGER,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (coupon_id) REFERENCES coupons(id)
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          nickname TEXT,
          phone TEXT UNIQUE,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS user_tags (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          tag_name TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id)
        )
      `);

      db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='categories'", (err, row) => {
        if (!row) {
          const categories = [
            { name: '电子产品', parent_id: 0, sort_order: 1 },
            { name: '服装', parent_id: 0, sort_order: 2 },
            { name: '家居', parent_id: 0, sort_order: 3 },
            { name: '手机', parent_id: 1, sort_order: 1 },
            { name: '电脑', parent_id: 1, sort_order: 2 },
            { name: '男装', parent_id: 2, sort_order: 1 },
            { name: '女装', parent_id: 2, sort_order: 2 }
          ];

          const stmt = db.prepare("INSERT INTO categories (name, parent_id, sort_order) VALUES (?, ?, ?)");
          categories.forEach(cat => {
            stmt.run(cat.name, cat.parent_id, cat.sort_order);
          });
          stmt.finalize();

          const products = [
            {
              title: 'iPhone 15 Pro Max',
              description: '最新款苹果手机，A17 Pro芯片，钛金属边框',
              original_price: 9999,
              selling_price: 8999,
              category_id: 4,
              status: 'on_sale',
              is_recommended: 1
            },
            {
              title: 'MacBook Pro 14寸',
              description: 'M3 Pro芯片，专业级性能，长效续航',
              original_price: 14999,
              selling_price: 13999,
              category_id: 5,
              status: 'on_sale',
              is_recommended: 1
            },
            {
              title: '男士商务西装',
              description: '高品质面料，修身版型，适合商务场合',
              original_price: 1999,
              selling_price: 1599,
              category_id: 6,
              status: 'on_sale',
              is_recommended: 0
            }
          ];

          const productStmt = db.prepare(`
            INSERT INTO products (title, description, original_price, selling_price, category_id, status, is_recommended)
            VALUES (?, ?, ?, ?, ?, ?, ?)
          `);

          products.forEach(product => {
            productStmt.run(
              product.title,
              product.description,
              product.original_price,
              product.selling_price,
              product.category_id,
              product.status,
              product.is_recommended
            );
          });

          productStmt.finalize();

          const skus = [
            { product_id: 1, specs: '{"颜色":"黑色","尺寸":"256GB"}', price: 8999, stock: 100 },
            { product_id: 1, specs: '{"颜色":"白色","尺寸":"256GB"}', price: 8999, stock: 80 },
            { product_id: 1, specs: '{"颜色":"黑色","尺寸":"512GB"}', price: 9999, stock: 50 },
            { product_id: 2, specs: '{"颜色":"深空灰","尺寸":"14寸"}', price: 13999, stock: 30 },
            { product_id: 2, specs: '{"颜色":"银色","尺寸":"14寸"}', price: 13999, stock: 25 },
            { product_id: 3, specs: '{"颜色":"黑色","尺寸":"S"}', price: 1599, stock: 20 },
            { product_id: 3, specs: '{"颜色":"黑色","尺寸":"M"}', price: 1599, stock: 30 },
            { product_id: 3, specs: '{"颜色":"黑色","尺寸":"L"}', price: 1599, stock: 25 }
          ];

          const skuStmt = db.prepare(`
            INSERT INTO product_skus (product_id, specs, price, stock)
            VALUES (?, ?, ?, ?)
          `);

          skus.forEach(sku => {
            skuStmt.run(sku.product_id, sku.specs, sku.price, sku.stock);
          });

          skuStmt.finalize();
        }
        resolve();
      });
    });
  });
};

const run = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) {
        reject(err);
      } else {
        resolve({ lastID: this.lastID, changes: this.changes });
      }
    });
  });
};

const get = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row);
      }
    });
  });
};

const all = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
};

module.exports = {
  initDatabase,
  run,
  get,
  all,
  db
};
