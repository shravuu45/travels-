# Vercel par deploy

1. Free hosted MySQL banaiye (TiDB Cloud Serverless ya Aiven). Vercel par MySQL nahi chalta.
2. Uske SQL editor me database/travel_tourism_hosted.sql poori paste karke ek baar Run kariye.
3. Ye repo GitHub par upload kariye (ye folder repo ka root ho).
4. vercel.com > Add New > Project > repo import. Framework Preset: Other. Build settings mat badliye.
5. Environment Variables daaliye (.env.example dekhiye): DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, DB_SSL=true, SESSION_SECRET
6. Deploy. Phir https://APNA-APP.vercel.app/api/health kholiye: {"ok":true} aana chahiye.
