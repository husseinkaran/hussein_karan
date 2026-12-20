// Nashwan POS server — Node 22+, no external dependencies (uses built-in node:sqlite)
// Run: node server.js   →  http://localhost:3000
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const crypto = require("node:crypto");

const PORT = process.env.PORT || 3000;
const db = new DatabaseSync(process.env.DB_PATH || path.join(__dirname, "pos.db"));
db.exec(`
PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS categories(id TEXT PRIMARY KEY, name TEXT NOT NULL, icon TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS products(
  id INTEGER PRIMARY KEY AUTOINCREMENT, barcode TEXT UNIQUE, name TEXT NOT NULL,
  price INTEGER NOT NULL CHECK(price>=0), cost INTEGER DEFAULT 0, stock INTEGER NOT NULL DEFAULT 0,
  category TEXT REFERENCES categories(id), icon TEXT DEFAULT '📦', active INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS customers(
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE NOT NULL, phone TEXT DEFAULT '', balance INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS sales(
  id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT DEFAULT (datetime('now','localtime')),
  subtotal INTEGER, discount INTEGER, total INTEGER, method TEXT CHECK(method IN('cash','card','credit')),
  paid INTEGER DEFAULT 0, customer_id INTEGER REFERENCES customers(id), cashier TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS sale_items(
  id INTEGER PRIMARY KEY AUTOINCREMENT, sale_id INTEGER REFERENCES sales(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id), name TEXT, price INTEGER, cost INTEGER, qty INTEGER);
CREATE TABLE IF NOT EXISTS debt_payments(
  id INTEGER PRIMARY KEY AUTOINCREMENT, customer_id INTEGER REFERENCES customers(id),
  amount INTEGER NOT NULL, created_at TEXT DEFAULT (datetime('now','localtime')));
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
  pass TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN('admin','cashier')), active INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id INTEGER REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS held_invoices(
  id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT DEFAULT (datetime('now','localtime')), data TEXT NOT NULL);
`);

// seed demo data on first run
if (!db.prepare("SELECT COUNT(*) c FROM categories").get().c) {
  const cats = [["drinks","مشروبات","🥤"],["dairy","ألبان","🥛"],["food","مواد غذائية","📦"],["clean","منظفات","✨"],["sweets","حلويات","🍬"],["juice","عصائر","🧃"]];
  const ic = db.prepare("INSERT INTO categories VALUES(?,?,?)"); cats.forEach(c => ic.run(...c));
  const P = [["6281006442109","ماء 500 مل",250,114,"drinks","💧"],["6281006445001","بيبسي 330 مل",500,83,"drinks","🥤"],
   ["6281006445018","سفن أب 330 مل",500,70,"drinks","🥤"],["6281006445025","ميرندا برتقال 330 مل",500,65,"drinks","🍊"],
   ["6281001000011","عصير راني 1 لتر",1000,40,"juice","🧃"],["6281007000012","حليب كامل الدسم 1 لتر",1750,30,"dairy","🥛"],
   ["6281008000013","زيت نباتي 1 لتر",2250,41,"food","🫙"],["6281008000020","معجون طماطم 400 غم",750,60,"food","🥫"],
   ["7622210000014","شوكولاتة كيت كات",750,120,"sweets","🍫"],["5000159000015","شوكولاتة سنيكرز",750,65,"sweets","🍫"],
   ["5000159000022","شوكولاتة مارس",750,96,"sweets","🍫"],["5000159000039","شوكولاتة تويكس",750,95,"sweets","🍫"],
   ["6281009000017","شيبس ليز",500,80,"sweets","🥔"],["7622300000018","بسكويت أوريو",1000,25,"sweets","🍪"],
   ["7613000000019","نسكافيه كلاسيك 50غم",2250,35,"drinks","☕"],["8712100000010","شاي ليبتون 100 فتلة",2000,40,"drinks","🍵"],
   ["6281010000011","رز بسمتي 1 كغم",2250,50,"food","🍚"],["6281010000028","سكر أبيض 1 كغم",750,90,"food","🧂"],
   ["6281010000059","معكرونة 400 غم",500,110,"food","🍝"],["6281011000017","مناديل فاين 200 منديل",1250,45,"clean","🧻"],
   ["8711600000019","صابون دوف 100 غم",750,65,"clean","🧼"],["4987176000016","شامبو هيد & شولدرز",3500,25,"clean","🧴"],
   ["8001090000011","منظف برسيل 1.5 لتر",4500,20,"clean","🫧"],["8001090000035","كلور كلوروكس 1 لتر",1750,60,"clean","🧪"]];
  const ip = db.prepare("INSERT INTO products(barcode,name,price,cost,stock,category,icon) VALUES(?,?,?,?,?,?,?)");
  P.forEach(([b,n,p,s,c,i]) => ip.run(b,n,p,Math.round(p*0.8),s,c,i));
}

// ---------- auth ----------
const hashPass = (pw, salt = crypto.randomBytes(16).toString("hex")) => salt + ":" + crypto.scryptSync(String(pw), salt, 64).toString("hex");
const checkPass = (pw, stored) => { const [salt, h] = stored.split(":"); const a = Buffer.from(h, "hex"), b = crypto.scryptSync(String(pw), salt, 64); return a.length === b.length && crypto.timingSafeEqual(a, b); };
if (!db.prepare("SELECT COUNT(*) c FROM users").get().c) {
  db.prepare("INSERT INTO users(username,name,pass,role) VALUES(?,?,?,?)").run("admin", "المدير", hashPass("admin123"), "admin");
  console.warn("⚠ Created default user admin / admin123 — change the password from the admin panel.");
}
const SESSION_MS = 12 * 3600e3;
const cookieToken = req => (req.headers.cookie || "").split(/;\s*/).map(c => c.split("=")).find(([k]) => k === "sid")?.[1];
function sessionUser(req) {
  const t = cookieToken(req); if (!t) return null;
  db.prepare("DELETE FROM sessions WHERE expires<?").run(Date.now());
  return db.prepare("SELECT u.id,u.username,u.name,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND u.active=1").get(t) || null;
}
const loginTries = new Map(); // ip -> [count, firstTs]

// migration: product image column + uploads folder
if (!db.prepare("PRAGMA table_info(products)").all().some(c => c.name === "image")) db.exec("ALTER TABLE products ADD COLUMN image TEXT");
const UPLOADS = process.env.UPLOADS_DIR || path.join(__dirname, "uploads");
fs.mkdirSync(UPLOADS, { recursive: true });

function tx(fn) { db.exec("BEGIN"); try { const r = fn(); db.exec("COMMIT"); return r; } catch (e) { db.exec("ROLLBACK"); throw e; } }
class HttpError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const int = (v, name, min = 0) => { const n = Number(v); if (!Number.isInteger(n) || n < min) throw new HttpError(400, `قيمة غير صالحة: ${name}`); return n; };

// ---------- routes ----------
const routes = [];
const route = (m, p, h, role = "admin") => routes.push({ m, re: new RegExp("^" + p.replace(/:(\w+)/g, "(?<$1>[^/]+)") + "$"), h, role });
// role: "public" = no login, "any" = cashier or admin, "admin" = admin only (default)

route("POST", "/api/login", (_, __, b, ctx) => {
  const ip = ctx.req.socket.remoteAddress, now = Date.now(), t = loginTries.get(ip);
  if (t && t[0] >= 5 && now - t[1] < 5 * 60e3) throw new HttpError(429, "محاولات كثيرة، حاول بعد 5 دقائق");
  const u = db.prepare("SELECT * FROM users WHERE username=? AND active=1").get(String(b.username||"").trim());
  if (!u || !checkPass(b.password||"", u.pass)) {
    loginTries.set(ip, t && now - t[1] < 5 * 60e3 ? [t[0] + 1, t[1]] : [1, now]);
    throw new HttpError(401, "اسم المستخدم أو كلمة المرور خطأ");
  }
  loginTries.delete(ip);
  const token = crypto.randomBytes(32).toString("hex");
  db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(token, u.id, now + SESSION_MS);
  ctx.setCookie(`sid=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_MS / 1000}`);
  return { username: u.username, name: u.name, role: u.role };
}, "public");
route("POST", "/api/logout", (_, __, ___, ctx) => { db.prepare("DELETE FROM sessions WHERE token=?").run(cookieToken(ctx.req) || ""); ctx.setCookie("sid=; Path=/; Max-Age=0"); return { ok: true }; }, "any");
route("GET", "/api/me", (_, __, ___, ctx) => ctx.user, "any");
route("POST", "/api/me/password", (_, __, b, ctx) => {
  const u = db.prepare("SELECT * FROM users WHERE id=?").get(ctx.user.id);
  if (!checkPass(b.old||"", u.pass)) throw new HttpError(400, "كلمة المرور الحالية خطأ");
  if (String(b.new||"").length < 6) throw new HttpError(400, "كلمة المرور 6 أحرف على الأقل");
  db.prepare("UPDATE users SET pass=? WHERE id=?").run(hashPass(b.new), u.id);
  db.prepare("DELETE FROM sessions WHERE user_id=? AND token<>?").run(u.id, cookieToken(ctx.req));
  return { ok: true };
}, "any");

route("GET", "/api/users", () => db.prepare("SELECT id,username,name,role,active FROM users ORDER BY id").all());
route("POST", "/api/users", (_, __, b) => {
  const username = String(b.username||"").trim(), name = String(b.name||"").trim();
  if (!/^[\w.-]{3,30}$/.test(username)) throw new HttpError(400, "اسم مستخدم غير صالح (3 أحرف إنجليزية على الأقل)");
  if (!name) throw new HttpError(400, "الاسم مطلوب");
  if (!["admin","cashier"].includes(b.role)) throw new HttpError(400, "صلاحية غير صالحة");
  if (String(b.password||"").length < 6) throw new HttpError(400, "كلمة المرور 6 أحرف على الأقل");
  try { return { id: Number(db.prepare("INSERT INTO users(username,name,pass,role) VALUES(?,?,?,?)").run(username, name, hashPass(b.password), b.role).lastInsertRowid) }; }
  catch { throw new HttpError(409, "اسم المستخدم موجود مسبقاً"); }
});
route("PUT", "/api/users/:id", (_, p, b, ctx) => {
  const id = int(p.id,"id"), u = db.prepare("SELECT * FROM users WHERE id=?").get(id); if (!u) throw new HttpError(404, "مستخدم غير موجود");
  const role = b.role ?? u.role, active = b.active == null ? u.active : (b.active ? 1 : 0);
  if (!["admin","cashier"].includes(role)) throw new HttpError(400, "صلاحية غير صالحة");
  if (id === ctx.user.id && (role !== "admin" || !active)) throw new HttpError(400, "لا يمكنك إزالة صلاحياتك أو تعطيل حسابك");
  db.prepare("UPDATE users SET name=?,role=?,active=? WHERE id=?").run(String(b.name||u.name).trim(), role, active, id);
  if (b.password) { if (String(b.password).length < 6) throw new HttpError(400, "كلمة المرور 6 أحرف على الأقل"); db.prepare("UPDATE users SET pass=? WHERE id=?").run(hashPass(b.password), id); }
  if (!active || b.password) db.prepare("DELETE FROM sessions WHERE user_id=?").run(id);
  return { ok: true };
});

route("GET", "/api/categories", () => db.prepare("SELECT * FROM categories").all(), "any");

route("GET", "/api/products", (q) => db.prepare(
  `SELECT * FROM products WHERE active=1 AND (?='' OR name LIKE '%'||?||'%' OR barcode=?) ORDER BY id`).all(q.q||"", q.q||"", q.q||""), "any");
route("GET", "/api/products/barcode/:bc", (_, p) => db.prepare("SELECT * FROM products WHERE barcode=? AND active=1").get(p.bc) || (() => { throw new HttpError(404, "باركود غير معروف"); })(), "any");
const prodFields = b => [b.barcode || null, String(b.name||"").trim() || (() => { throw new HttpError(400, "الاسم مطلوب"); })(),
  int(b.price,"السعر"), int(b.cost||0,"الكلفة"), int(b.stock||0,"المخزون"), b.category||null, b.icon||"📦"];
route("POST", "/api/products", (_, __, b) => {
  try { return { id: Number(db.prepare("INSERT INTO products(barcode,name,price,cost,stock,category,icon) VALUES(?,?,?,?,?,?,?)").run(...prodFields(b)).lastInsertRowid) }; }
  catch (e) { if (/UNIQUE/.test(e.message)) throw new HttpError(409, "الباركود مستخدم مسبقاً"); throw e; } });
route("PUT", "/api/products/:id", (_, p, b) => {
  try { db.prepare("UPDATE products SET barcode=?,name=?,price=?,cost=?,stock=?,category=?,icon=? WHERE id=?").run(...prodFields(b), int(p.id,"id")); return { ok: true }; }
  catch (e) { if (/UNIQUE/.test(e.message)) throw new HttpError(409, "الباركود مستخدم مسبقاً"); throw e; } });
// image upload as data URL (png/jpeg/webp, max 2 MB)
route("POST", "/api/products/:id/image", (_, p, b) => {
  const id = int(p.id,"id"), prod = db.prepare("SELECT * FROM products WHERE id=?").get(id);
  if (!prod) throw new HttpError(404, "منتج غير موجود");
  const m = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(b.dataUrl||""));
  if (!m) throw new HttpError(400, "الصورة يجب أن تكون PNG أو JPG أو WEBP");
  const buf = Buffer.from(m[2], "base64"); if (buf.length > 2 * 1024 * 1024) throw new HttpError(413, "حجم الصورة أكبر من 2MB");
  const name = `p${id}-${crypto.randomBytes(6).toString("hex")}.${m[1] === "jpeg" ? "jpg" : m[1]}`;
  fs.writeFileSync(path.join(UPLOADS, name), buf);
  if (prod.image) fs.rm(path.join(UPLOADS, path.basename(prod.image)), () => {});
  db.prepare("UPDATE products SET image=? WHERE id=?").run("/uploads/" + name, id);
  return { image: "/uploads/" + name };
});
route("DELETE", "/api/products/:id/image", (_, p) => {
  const id = int(p.id,"id"), prod = db.prepare("SELECT image FROM products WHERE id=?").get(id);
  if (prod?.image) fs.rm(path.join(UPLOADS, path.basename(prod.image)), () => {});
  db.prepare("UPDATE products SET image=NULL WHERE id=?").run(id); return { ok: true };
});
route("DELETE", "/api/products/:id", (_, p) => { db.prepare("UPDATE products SET active=0 WHERE id=?").run(int(p.id,"id")); return { ok: true }; });

route("GET", "/api/customers", () => db.prepare("SELECT * FROM customers ORDER BY balance DESC, name").all(), "any");
route("POST", "/api/customers", (_, __, b) => {
  const name = String(b.name||"").trim(); if (!name) throw new HttpError(400, "الاسم مطلوب");
  try { return { id: Number(db.prepare("INSERT INTO customers(name,phone) VALUES(?,?)").run(name, b.phone||"").lastInsertRowid) }; }
  catch { throw new HttpError(409, "الزبون موجود مسبقاً"); } });
route("POST", "/api/customers/:id/pay", (_, p, b) => tx(() => {
  const id = int(p.id,"id"), amt = int(b.amount,"المبلغ",1);
  const c = db.prepare("SELECT * FROM customers WHERE id=?").get(id); if (!c) throw new HttpError(404, "زبون غير موجود");
  if (amt > c.balance) throw new HttpError(400, "المبلغ أكبر من الدين");
  db.prepare("UPDATE customers SET balance=balance-? WHERE id=?").run(amt, id);
  db.prepare("INSERT INTO debt_payments(customer_id,amount) VALUES(?,?)").run(id, amt);
  return { balance: c.balance - amt }; }));
route("GET", "/api/customers/:id/statement", (_, p) => {
  const id = int(p.id,"id");
  return { customer: db.prepare("SELECT * FROM customers WHERE id=?").get(id),
    sales: db.prepare("SELECT id,created_at,total FROM sales WHERE customer_id=? AND method='credit' ORDER BY id DESC").all(id),
    payments: db.prepare("SELECT * FROM debt_payments WHERE customer_id=? ORDER BY id DESC").all(id) }; });

// Checkout: prices and stock are read from the DB, never trusted from the client
route("POST", "/api/sales", (_, __, b, ctx) => tx(() => {
  if (!Array.isArray(b.items) || !b.items.length) throw new HttpError(400, "السلة فارغة");
  const method = b.method; if (!["cash","card","credit"].includes(method)) throw new HttpError(400, "طريقة دفع غير صالحة");
  const getP = db.prepare("SELECT * FROM products WHERE id=? AND active=1");
  const lines = b.items.map(i => { const p = getP.get(int(i.id,"id")); const q = int(i.qty,"الكمية",1);
    if (!p) throw new HttpError(404, "منتج غير موجود"); if (q > p.stock) throw new HttpError(409, `المخزون غير كافٍ: ${p.name}`); return { p, q }; });
  const subtotal = lines.reduce((s, l) => s + l.p.price * l.q, 0);
  const d = Number(b.discount) || 0;
  const discount = Math.round(b.discountType === "pct" ? subtotal * Math.min(Math.max(d,0),100) / 100 : Math.min(Math.max(d,0), subtotal));
  const total = subtotal - discount;
  let customerId = null, paid = 0;
  if (method === "credit") {
    const name = String(b.customer||"").trim(); if (!name) throw new HttpError(400, "اسم الزبون مطلوب للآجل");
    db.prepare("INSERT OR IGNORE INTO customers(name) VALUES(?)").run(name);
    customerId = db.prepare("SELECT id FROM customers WHERE name=?").get(name).id;
    db.prepare("UPDATE customers SET balance=balance+? WHERE id=?").run(total, customerId);
  } else if (method === "cash") {
    paid = b.paid == null || b.paid === "" ? total : int(b.paid,"المستلم");
    if (paid < total) throw new HttpError(400, "المبلغ المستلم أقل من الإجمالي");
  } else paid = total;
  const saleId = Number(db.prepare("INSERT INTO sales(subtotal,discount,total,method,paid,customer_id,cashier) VALUES(?,?,?,?,?,?,?)")
    .run(subtotal, discount, total, method, paid, customerId, ctx.user.name).lastInsertRowid);
  const ii = db.prepare("INSERT INTO sale_items(sale_id,product_id,name,price,cost,qty) VALUES(?,?,?,?,?,?)");
  const us = db.prepare("UPDATE products SET stock=stock-? WHERE id=?");
  lines.forEach(({ p, q }) => { ii.run(saleId, p.id, p.name, p.price, p.cost, q); us.run(q, p.id); });
  return getSale(saleId);
}), "any");
function getSale(id) {
  const s = db.prepare("SELECT s.*, c.name customer, c.balance customer_balance FROM sales s LEFT JOIN customers c ON c.id=s.customer_id WHERE s.id=?").get(id);
  if (!s) throw new HttpError(404, "فاتورة غير موجودة");
  s.items = db.prepare("SELECT * FROM sale_items WHERE sale_id=?").all(id); return s;
}
route("GET", "/api/sales", (q) => db.prepare(`SELECT s.*, c.name customer FROM sales s LEFT JOIN customers c ON c.id=s.customer_id
  WHERE date(s.created_at) BETWEEN ? AND ? ORDER BY s.id DESC`).all(q.from || "0000-01-01", q.to || "9999-12-31"));
route("GET", "/api/sales/:id", (_, p) => getSale(int(p.id,"id")));
route("POST", "/api/sales/:id/refund", (_, p) => tx(() => {
  const s = getSale(int(p.id,"id"));
  s.items.forEach(i => db.prepare("UPDATE products SET stock=stock+? WHERE id=?").run(i.qty, i.product_id));
  if (s.method === "credit") db.prepare("UPDATE customers SET balance=MAX(0,balance-?) WHERE id=?").run(s.total, s.customer_id);
  db.prepare("DELETE FROM sales WHERE id=?").run(s.id); return { ok: true }; }));

route("GET", "/api/held", () => db.prepare("SELECT * FROM held_invoices ORDER BY id DESC").all().map(h => ({ ...h, data: JSON.parse(h.data) })), "any");
route("POST", "/api/held", (_, __, b) => ({ id: Number(db.prepare("INSERT INTO held_invoices(data) VALUES(?)").run(JSON.stringify(b)).lastInsertRowid) }), "any");
route("DELETE", "/api/held/:id", (_, p) => { db.prepare("DELETE FROM held_invoices WHERE id=?").run(int(p.id,"id")); return { ok: true }; }, "any");

route("GET", "/api/reports/summary", (q) => {
  const from = q.from || new Date().toISOString().slice(0,10), to = q.to || from;
  const w = "date(s.created_at) BETWEEN ? AND ?";
  return {
    from, to,
    totals: db.prepare(`SELECT COUNT(*) count, COALESCE(SUM(total),0) total, COALESCE(SUM(discount),0) discount,
      COALESCE(SUM(CASE method WHEN 'cash' THEN total END),0) cash, COALESCE(SUM(CASE method WHEN 'card' THEN total END),0) card,
      COALESCE(SUM(CASE method WHEN 'credit' THEN total END),0) credit FROM sales s WHERE ${w}`).get(from, to),
    profit: db.prepare(`SELECT COALESCE(SUM((i.price-i.cost)*i.qty),0) - COALESCE((SELECT SUM(discount) FROM sales s WHERE ${w}),0) p
      FROM sale_items i JOIN sales s ON s.id=i.sale_id WHERE ${w}`).get(from, to, from, to).p,
    top: db.prepare(`SELECT i.name, SUM(i.qty) qty, SUM(i.price*i.qty) total FROM sale_items i JOIN sales s ON s.id=i.sale_id
      WHERE ${w} GROUP BY i.product_id ORDER BY qty DESC LIMIT 10`).all(from, to),
    lowStock: db.prepare("SELECT id,name,stock FROM products WHERE active=1 AND stock<=10 ORDER BY stock").all(),
    debtTotal: db.prepare("SELECT COALESCE(SUM(balance),0) t FROM customers").get().t,
  };
});

// ---------- server ----------
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png" };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname.startsWith("/api/")) {
    const r = routes.find(r => r.m === req.method && r.re.test(url.pathname));
    const send = (code, obj) => { res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" }); res.end(JSON.stringify(obj)); };
    if (!r) return send(404, { error: "غير موجود" });
    const user = sessionUser(req);
    if (r.role !== "public" && !user) return send(401, { error: "يجب تسجيل الدخول" });
    if (r.role === "admin" && user.role !== "admin") return send(403, { error: "هذه العملية للمدير فقط" });
    const ctx = { req, user, setCookie: c => res.setHeader("Set-Cookie", c) };
    try {
      let body = {};
      if (req.method === "POST" || req.method === "PUT") {
        let raw = ""; for await (const c of req) { raw += c; if (raw.length > 3e6) throw new HttpError(413, "طلب كبير"); }
        body = raw ? JSON.parse(raw) : {};
      }
      send(200, r.h(Object.fromEntries(url.searchParams), url.pathname.match(r.re).groups || {}, body, ctx));
    } catch (e) { send(e.code || (e instanceof SyntaxError ? 400 : 500), { error: e.code ? e.message : "خطأ في الخادم" }); if (!e.code) console.error(e); }
    return;
  }
  // page guards: cashier screen needs login, admin page needs admin role
  const page = url.pathname === "/" ? "/index.html" : url.pathname;
  if (page === "/index.html" || page === "/admin.html") {
    const u = sessionUser(req);
    if (!u) { res.writeHead(302, { Location: "/login.html" }); return res.end(); }
    if (page === "/admin.html" && u.role !== "admin") { res.writeHead(302, { Location: "/" }); return res.end(); }
  }
  const isUpload = url.pathname.startsWith("/uploads/");
  const root = isUpload ? UPLOADS : path.join(__dirname, "public");
  const file = isUpload ? path.join(UPLOADS, path.basename(url.pathname)) : path.join(root, url.pathname === "/" ? "index.html" : path.normalize(url.pathname));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => { if (err) { res.writeHead(404); return res.end("Not found"); }
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" }); res.end(data); });
});
server.listen(PORT, () => console.log(`Nashwan POS running → http://localhost:${PORT}`));
