module.exports = {
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "travel_tourism_management",
    port: process.env.PORT || 3000,
    siteOrigin: process.env.SITE_ORIGIN || ""
};