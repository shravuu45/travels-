// Vercel serverless entry point
const express = require("express");
const mysql = require("mysql2/promise");
const crypto = require("crypto");

const {
    DB_HOST = "localhost",
        DB_PORT = "3306",
        DB_USER = "root",
        DB_PASSWORD = "",
        DB_NAME = "travel_tourism_management",
        DB_SSL = "true",
        SESSION_SECRET
} = process.env;

// MySQL connection pool
const db = mysql.createPool({
    host: DB_HOST,
    port: Number(DB_PORT),
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    ssl: DB_SSL === "false" ?
        undefined :
        { minVersion: "TLSv1.2", rejectUnauthorized: true },
    dateStrings: true,
    connectionLimit: 5,
    waitForConnections: true,
    enableKeepAlive: true
});

const app = express();
app.use(express.json());

// Stateless authentication
const secret = SESSION_SECRET || "dev-only-secret-change-me";

const sign = payload =>
    crypto.createHmac("sha256", secret)
    .update(payload)
    .digest("hex");

const makeToken = id => {
    const payload = id + "." + (Date.now() + 7 * 864e5);
    return payload + "." + sign(payload);
};

const readToken = token => {
    const [id, exp, signature] = (token || "").split(".");

    if (!id ||
        !exp ||
        !/^[a-f0-9]{64}$/i.test(signature || "")
    ) {
        return null;
    }

    const expected = sign(id + "." + exp);

    const validSignature = crypto.timingSafeEqual(
        Buffer.from(signature, "hex"),
        Buffer.from(expected, "hex")
    );

    return validSignature && Date.now() < Number(exp) ?
        Number(id) :
        null;
};

const hash = (password, salt) =>
    crypto.scryptSync(password, salt, 32).toString("hex");

const fail = (res, message, code = 400) =>
    res.status(code).json({ error: message });

const start = (res, id, name) =>
    res.json({ token: makeToken(id), name });

const valid = (email, password) =>
    /^\S+@\S+\.\S+$/.test(email || "") &&
    typeof password === "string" &&
    password.length >= 6;

// Create login table once per warm instance
let ready;

const ensureSchema = (req, res, next) => {
    ready || = db.query(`
        CREATE TABLE IF NOT EXISTS User_Logins (
            customer_id INT PRIMARY KEY,
            salt CHAR(32) NOT NULL,
            password_hash CHAR(64) NOT NULL,
            FOREIGN KEY (customer_id)
                REFERENCES Customers(customer_id)
        )
    `).catch(error => {
        ready = null;
        throw error;
    });

    ready.then(() => next(), next);
};

// Health check
app.get("/api/health", (req, res) => {
    res.json({ ok: true });
});

// Register
app.post("/api/register", ensureSchema, async(req, res) => {
    const { name, email, password } = req.body || {};

    if (!name || !name.trim() || !valid(email, password)) {
        return fail(
            res,
            "Enter name, valid email and 6+ character password."
        );
    }

    const [first, ...rest] = name.trim().split(/\s+/);
    const salt = crypto.randomBytes(16).toString("hex");

    const con = await db.getConnection();

    try {
        await con.beginTransaction();

        const [result] = await con.execute(
            `INSERT INTO Customers
            (first_name, last_name, email, registration_date)
            VALUES (?, ?, ?, CURDATE())`, [first, rest.join(" "), email]
        );

        await con.execute(
            "INSERT INTO User_Logins VALUES (?, ?, ?)", [result.insertId, salt, hash(password, salt)]
        );

        await con.commit();

        start(res, result.insertId, first);

    } catch (error) {
        await con.rollback();

        if (error.code === "ER_DUP_ENTRY") {
            return fail(res, "This email is already registered.");
        }

        throw error;

    } finally {
        con.release();
    }
});

// Login
app.post("/api/login", ensureSchema, async(req, res) => {
    const { email, password } = req.body || {};

    if (!valid(email, password)) {
        return fail(res, "Enter a valid email and password.");
    }

    const [
        [user]
    ] = await db.execute(
        `SELECT
            c.customer_id AS id,
            c.first_name AS name,
            l.salt,
            l.password_hash AS h
         FROM Customers c
         JOIN User_Logins l USING (customer_id)
         WHERE c.email = ?`, [email]
    );

    if (!user || hash(password, user.salt) !== user.h) {
        return fail(
            res,
            "Wrong email or password. New user? Register first.",
            401
        );
    }

    start(res, user.id, user.name);
});

// Logout
app.post("/api/logout", (req, res) => {
    res.json({});
});

// Authentication middleware
app.use("/api", (req, res, next) => {
    req.userId = readToken(req.get("x-token"));

    if (req.userId) {
        return next();
    }

    return fail(res, "Please login again.", 401);
});

// Get bookings
app.get("/api/bookings", async(req, res) => {
    const [rows] = await db.execute(
        `SELECT
            b.booking_id AS id,
            p.package_name AS place,
            b.travel_date AS date,
            b.number_of_travelers AS people,
            b.total_amount AS total
         FROM Bookings b
         JOIN Packages p USING (package_id)
         WHERE b.customer_id = ?
         AND b.booking_status <> 'Cancelled'
         ORDER BY b.booking_id DESC`, [req.userId]
    );

    res.json(rows);
});

// Create booking
app.post("/api/bookings", async(req, res) => {
    const {
        place,
        date,
        days,
        people,
        total,
        name,
        phone,
        note
    } = req.body || {};

    if (!place || !date || !(people > 0) || !(total > 0)) {
        return fail(res, "Booking details are incomplete.");
    }

    const title = place + " Trip";

    let [
        [pack]
    ] = await db.execute(
        "SELECT package_id FROM Packages WHERE package_name = ?", [title]
    );

    if (!pack) {
        const [result] = await db.execute(
            `INSERT INTO Packages
            (package_name, package_type, duration_days, price)
            VALUES (?, 'Custom', ?, ?)`, [title, days || null, total / people]
        );

        pack = { package_id: result.insertId };
    }

    const [
        [agent]
    ] = await db.query(
        "SELECT agent_id FROM Agents WHERE agent_status = 'Active' LIMIT 1"
    );

    if (!agent) {
        return fail(res, "No active agent available. Please try later.", 503);
    }

    await db.execute(
        "UPDATE Customers SET phone = ? WHERE customer_id = ?", [phone, req.userId]
    );

    await db.execute(
        `INSERT INTO Bookings
        (customer_id, agent_id, package_id, booking_date,
         travel_date, number_of_travelers, total_amount, special_request)
        VALUES (?, ?, ?, CURDATE(), ?, ?, ?, ?)`, [
            req.userId,
            agent.agent_id,
            pack.package_id,
            date,
            people,
            total,
            `${note || ""} | Name: ${name}, Mobile: ${phone}`
        ]
    );

    res.json({});
});

// Cancel booking
app.delete("/api/bookings/:id", async(req, res) => {
    await db.execute(
        `UPDATE Bookings
         SET booking_status = 'Cancelled'
         WHERE booking_id = ? AND customer_id = ?`, [req.params.id, req.userId]
    );

    res.json({});
});

// Error handler
app.use((error, req, res, next) => {
    console.error(error);

    fail(
        res,
        "Database error. Check Vercel function logs and DB environment variables.",
        500
    );
});

module.exports = app;