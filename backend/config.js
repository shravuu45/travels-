// Local chalane ke liye apna MySQL password yahan likhiye.
// GitHub par asli password kabhi upload mat kariye; hosting par environment variables set kariye.
module.exports = {
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "travel_tourism_management",
    port: process.env.PORT || 3000,
    siteOrigin: process.env.SITE_ORIGIN || "" // jaise https://username.github.io
};