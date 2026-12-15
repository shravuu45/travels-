const express = require("express");
const mysql = require("mysql2/promise");
const crypto = require("crypto");

const app = express();

app.use(express.json());

let db;
let ready;

async function getDB() {
    if (!db) {
        db = mysql.createPool({
            host: process.env.DB_HOST || "localhost",
            port: Number(process.env.DB_PORT || 3306),
            user: process.env.DB_USER || "root",
            password: process.env.DB_PASSWORD || "",
            database: process.env.DB_NAME || "travel_tourism_management",
            ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: true } : undefined,
            waitForConnections: true,
            connectionLimit: 5
        });
    }

    return db;
}

async function ensureSchema() {
    if (!ready) {
        ready = (async() => {
            const connection = await getDB();

            await connection.query(`
                CREATE TABLE IF NOT EXISTS users (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    name VARCHAR(100) NOT NULL,
                    email VARCHAR(150) NOT NULL UNIQUE,
                    password VARCHAR(255) NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            `);
        })().catch(error => {
            ready = null;
            throw error;
        });
    }

    return ready;
}

function createToken(user) {
    const secret = process.env.SESSION_SECRET || "development-secret-change-this";
    const payload = Buffer.from(JSON.stringify({
        id: user.id,
        email: user.email,
        exp: Date.now() + 7 * 24 * 60 * 60 * 1000
    })).toString("base64url");

    const signature = crypto
        .createHmac("sha256", secret)
        .update(payload)
        .digest("base64url");

    return `${payload}.${signature}`;
}

function verifyToken(token) {
    try {
        const secret = process.env.SESSION_SECRET || "development-secret-change-this";
        const [payload, signature] = token.split(".");

        if (!payload || !signature) return null;

        const expected = crypto
            .createHmac("sha256", secret)
            .update(payload)
            .digest("base64url");

        const a = Buffer.from(signature);
        const b = Buffer.from(expected);

        if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
            return null;
        }

        const user = JSON.parse(
            Buffer.from(payload, "base64url").toString()
        );

        if (user.exp < Date.now()) return null;

        return user;
    } catch {
        return null;
    }
}

function auth(req, res, next) {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ?
        header.slice(7) :
        "";

    const user = verifyToken(token);

    if (!user) {
        return res.status(401).json({
            success: false,
            message: "Please login again."
        });
    }

    req.user = user;
    next();
}

function valid(email, password) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
        typeof password === "string" &&
        password.length >= 6;
}

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "Safar Travel API is running"
    });
});

app.post("/api/register", async(req, res) => {
    try {
        await ensureSchema();

        const { name, email, password } = req.body;

        if (typeof name !== "string" || !name.trim() || !valid(email, password)) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid name, email and password (minimum 6 characters)."
            });
        }

        const connection = await getDB();

        const hashedPassword = crypto
            .createHash("sha256")
            .update(password)
            .digest("hex");

        await connection.query(
            "INSERT INTO users (name, email, password) VALUES (?, ?, ?)", [name.trim(), email.toLowerCase(), hashedPassword]
        );

        res.status(201).json({
            success: true,
            message: "Registration successful."
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Email already registered."
            });
        }

        console.error("Register error:", error);
        res.status(500).json({
            success: false,
            message: "Registration failed."
        });
    }
});

app.post("/api/login", async(req, res) => {
    try {
        await ensureSchema();

        const { email, password } = req.body;

        if (!valid(email, password)) {
            return res.status(400).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const connection = await getDB();

        const [rows] = await connection.query(
            "SELECT id, name, email, password FROM users WHERE email = ?", [email.toLowerCase()]
        );

        const hashedPassword = crypto
            .createHash("sha256")
            .update(password)
            .digest("hex");

        if (!rows.length || rows[0].password !== hashedPassword) {
            return res.status(401).json({
                success: false,
                message: "Incorrect email or password."
            });
        }

        const user = rows[0];

        res.json({
            success: true,
            message: "Login successful.",
            token: createToken(user),
            user: {
                id: user.id,
                name: user.name,
                email: user.email
            }
        });
    } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({
            success: false,
            message: "Login failed."
        });
    }
});

app.get("/api/data", auth, async(req, res) => {
    try {
        const connection = await getDB();

        const [packages] = await connection.query(
            "SELECT * FROM Packages"
        );

        res.json({
            success: true,
            user: req.user,
            packages
        });
    } catch (error) {
        console.error("Data error:", error);
        res.status(500).json({
            success: false,
            message: "Could not load travel data."
        });
    }
});

app.use((error, req, res, next) => {
    console.error("API error:", error);
    res.status(500).json({
        success: false,
        message: "Internal server error."
    });
});

module.exports = app;