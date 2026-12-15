// Vercel serverless entry. All /api/* requests are rewritten here (see vercel.json).
const express = require("express");
const mysql = require("mysql2/promise");
const crypto = require("crypto");

const {
    DB_HOST = "localhost", DB_PORT = "3306", DB_USER = "root", DB_PASSWORD = "",
        DB_NAME = "travel_tourism_management", DB_SSL = "true", SESSION_SECRET
} = process.env;

// Hosted MySQL (TiDB Cloud, Aiven, etc.) needs SSL. Set DB_SSL=false only for local MySQL.
const db = mysql.createPool({
    host: DB_HOST,
    port: +DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    ssl: DB_SSL === "false" ? undefined : { minVersion: "TLSv1.2", rejectUnauthorized: true },
    dateStrings: true,
    connectionLimit: 5,
    waitForConnections: true,
    enableKeepAlive: true
});

const app = express();
app.use(express.json());

// ---- Stateless login tokens (serverless has no shared memory, so no sessions Map) ----
const secret = SESSION_SECRET || "dev-only-secret-change-me";
const sign = payload => crypto.createHmac("sha256", secret).update(payload).digest("hex");
const makeToken = id => { const p = id + "." + (Date.now() + 7 * 864e5); return p + "." + sign(p); };
const readToken = t => {
    const [id, exp, sig] = (t || "").split(".");
    if (!id || !exp || !sig || sig.length !== 64) return null;
    const ok = crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(sign(id + "." + exp)));
    return ok && Date.now() < +exp ? +id : null;
};

const hash = (p, salt) => crypto.scryptSync(p, salt, 32).toString("hex");
const fail = (res, msg, code = 400) => res.status(code).json({ error: msg });
const start = (res, id, name) => res.json({ token: makeToken(id), name });
const valid = (e, p) => /^\S+@\S+\.\S+$/.test(e || "") && typeof p === "string" && p.length >= 6;

// Create the login table once per warm instance
let ready;
const ensureSchema = (req, res, next) => {
    ready || = db.query("CREATE TABLE IF NOT EXISTS User_Logins (customer_id INT PRIMARY KEY, salt CHAR(32) NOT NULL, password_hash CHAR(64) NOT NULL, FOREIGN KEY (customer_id) REFERENCES Customers(customer_id))")
        .catch(e => { ready = null; throw e; });
    ready.then(() => next(), next);
};

app.get("/api/health", (req, res) => res.json({ ok: true }));

app.post("/api/register", ensureSchema, async(req, res) => {
    const { name, email, password } = req.body || {};
    if (!name ? .trim() || !valid(email, password)) return fail(res, "Enter name, valid email and 6+ character password.");
    const [first, ...rest] = name.trim().split(/\s+/), salt = crypto.randomBytes(16).toString("hex");
    const con = await db.getConnection();
    try {
        await con.beginTransaction();
        const [r] = await con.execute("INSERT INTO Customers (first_name,last_name,email,registration_date) VALUES (?,?,?,CURDATE())", [first, rest.join(" "), email]);
        await con.execute("INSERT INTO User_Logins VALUES (?,?,?)", [r.insertId, salt, hash(password, salt)]);
        await con.commit();
        start(res, r.insertId, first);
    } catch (e) {
        await con.rollback();
        if (e.code !== "ER_DUP_ENTRY") throw e;
        fail(res, "This email is already registered.");
    } finally { con.release(); }
});

app.post("/api/login", ensureSchema, async(req, res) => {
    const { email, password } = req.body || {};
    if (!valid(email, password)) return fail(res, "Enter a valid email and password.");
    const [
        [u]
    ] = await db.execute("SELECT c.customer_id id, c.first_name name, l.salt, l.password_hash h FROM Customers c JOIN User_Logins l USING (customer_id) WHERE c.email=?", [email]);
    if (!u || hash(password, u.salt) !== u.h) return fail(res, "Wrong email or password. New user? Register first.", 401);
    start(res, u.id, u.name);
});

app.post("/api/logout", (req, res) => res.json({})); // token is stateless; client just forgets it

// Everything below needs login
app.use("/api", (req, res, next) => {
    req.userId = readToken(req.get("x-token"));
    req.userId ? next() : fail(res, "Please login again.", 401);
});

app.get("/api/bookings", async(req, res) => {
    const [rows] = await db.execute("SELECT b.booking_id id, p.package_name place, b.travel_date date, b.number_of_travelers people, b.total_amount total FROM Bookings b JOIN Packages p USING (package_id) WHERE b.customer_id=? AND b.booking_status<>'Cancelled' ORDER BY b.booking_id DESC", [req.userId]);
    res.json(rows);
});

app.post("/api/bookings", async(req, res) => {
    const { place, date, days, people, total, name, phone, note } = req.body || {};
    if (!place || !date || !(people > 0) || !(total > 0)) return fail(res, "Booking details are incomplete.");
    const title = place + " Trip";
    let [
        [pack]
    ] = await db.execute("SELECT package_id FROM Packages WHERE package_name=?", [title]);
    if (!pack) {
        const [r] = await db.execute("INSERT INTO Packages (package_name,package_type,duration_days,price) VALUES (?,'Custom',?,?)", [title, days || null, total / people]);
        pack = { package_id: r.insertId };
    }
    const [
        [agent]
    ] = await db.query("SELECT agent_id FROM Agents WHERE agent_status='Active' LIMIT 1");
    if (!agent) return fail(res, "No active agent available. Please try later.", 503);
    await db.execute("UPDATE Customers SET phone=? WHERE customer_id=?", [phone, req.userId]);
    await db.execute("INSERT INTO Bookings (customer_id,agent_id,package_id,booking_date,travel_date,number_of_travelers,total_amount,special_request) VALUES (?,?,?,CURDATE(),?,?,?,?)", [req.userId, agent.agent_id, pack.package_id, date, people, total, `${note || ""} | Name: ${name}, Mobile: ${phone}`]);
    res.json({});
});

app.delete("/api/bookings/:id", async(req, res) => {
    await db.execute("UPDATE Bookings SET booking_status='Cancelled' WHERE booking_id=? AND customer_id=?", [req.params.id, req.userId]);
    res.json({});
});

app.use((err, req, res, next) => { console.error(err);
    fail(res, "Database error. Check Vercel function logs and DB environment variables.", 500); });

module.exports = app;