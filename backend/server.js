const express = require("express"),
    mysql = require("mysql2/promise"),
    crypto = require("crypto"),
    path = require("path");
const { port, siteOrigin, ...dbConfig } = require("./config");
const db = mysql.createPool({...dbConfig, dateStrings: true });
const app = express(),
    sessions = new Map();
app.use(express.json());
// Sirf website ki files serve hoti hain, backend/ aur database/ public nahi hote
const root = path.join(__dirname, "..");
for (const dir of["css", "js", "images"]) app.use("/" + dir, express.static(path.join(root, dir)));
app.get("/", (req, res) => res.sendFile(path.join(root, "index.html")));
app.get("/index.html", (req, res) => res.sendFile(path.join(root, "index.html")));

// GitHub Pages se aane wali requests allow karne ke liye (config.js me siteOrigin)
app.use("/api", (req, res, next) => {
    if (siteOrigin) res.set({ "Access-Control-Allow-Origin": siteOrigin, "Access-Control-Allow-Headers": "Content-Type, x-token", "Access-Control-Allow-Methods": "GET, POST, DELETE" });
    req.method === "OPTIONS" ? res.sendStatus(204) : next();
});

const hash = (p, salt) => crypto.scryptSync(p, salt, 32).toString("hex");
const fail = (res, msg, code = 400) => res.status(code).json({ error: msg });
const start = (res, id, name) => {
    const token = crypto.randomUUID();
    sessions.set(token, id);
    res.json({ token, name });
};
const valid = (e, p) => /^\S+@\S+\.\S+$/.test(e || "") && typeof p === "string" && p.length >= 6;

app.post("/api/register", async(req, res) => {
    const { name, email, password } = req.body;
    if (typeof name !== "string" || !name.trim() || !valid(email, password)) return fail(res, "Enter name, valid email and 6+ character password.");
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

app.post("/api/login", async(req, res) => {
    const { email, password } = req.body;
    if (!valid(email, password)) return fail(res, "Enter a valid email and password.");
    const [
        [u]
    ] = await db.execute("SELECT c.customer_id id, c.first_name name, l.salt, l.password_hash h FROM Customers c JOIN User_Logins l USING (customer_id) WHERE c.email=?", [email]);
    if (!u || hash(password, u.salt) !== u.h) return fail(res, "Wrong email or password. New user? Register first.", 401);
    start(res, u.id, u.name);
});

app.post("/api/logout", (req, res) => {
    sessions.delete(req.get("x-token"));
    res.json({});
});

// Everything below needs login
app.use("/api", (req, res, next) => {
    req.userId = sessions.get(req.get("x-token"));
    req.userId ? next() : fail(res, "Please login again.", 401);
});

app.get("/api/bookings", async(req, res) => {
    const [rows] = await db.execute("SELECT b.booking_id id, p.package_name place, b.travel_date date, b.number_of_travelers people, b.total_amount total FROM Bookings b JOIN Packages p USING (package_id) WHERE b.customer_id=? AND b.booking_status<>'Cancelled' ORDER BY b.booking_id DESC", [req.userId]);
    res.json(rows);
});

app.post("/api/bookings", async(req, res) => {
    const { place, date, days, people, total, name, phone, note } = req.body;
    if (!place || !date || !(people > 0) || !(total > 0)) return fail(res, "Booking details are incomplete.");
    const title = place + " Trip";
    let [
        [pack]
    ] = await db.execute("SELECT package_id FROM Packages WHERE package_name=?", [title]);
    if (!pack) {
        const [r] = await db.execute("INSERT INTO Packages (package_name,package_type,duration_days,price) VALUES (?,'Custom',?,?)", [title, days, total / people]);
        pack = { package_id: r.insertId };
    }
    const [
        [agent]
    ] = await db.query("SELECT agent_id FROM Agents WHERE agent_status='Active' LIMIT 1");
    await db.execute("UPDATE Customers SET phone=? WHERE customer_id=?", [phone, req.userId]);
    await db.execute("INSERT INTO Bookings (customer_id,agent_id,package_id,booking_date,travel_date,number_of_travelers,total_amount,special_request) VALUES (?,?,?,CURDATE(),?,?,?,?)", [req.userId, agent.agent_id, pack.package_id, date, people, total, `${note || ""} | Name: ${name}, Mobile: ${phone}`]);
    res.json({});
});

app.delete("/api/bookings/:id", async(req, res) => {
    await db.execute("UPDATE Bookings SET booking_status='Cancelled' WHERE booking_id=? AND customer_id=?", [req.params.id, req.userId]);
    res.json({});
});

app.use((err, req, res, next) => {
    console.error(err.message);
    fail(res, "Database error. Check the backend terminal.", 500);
});

db.query("CREATE TABLE IF NOT EXISTS User_Logins (customer_id INT PRIMARY KEY, salt CHAR(32) NOT NULL, password_hash CHAR(64) NOT NULL, FOREIGN KEY (customer_id) REFERENCES Customers(customer_id))")
    .then(() => app.listen(port, () => console.log("Open http://localhost:" + port)))
    .catch(e => {
        console.error("Database connect nahi hua:", e.message);
        process.exit(1);
    });