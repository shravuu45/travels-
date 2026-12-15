Safar - kaise chalayein
1. Node.js (18+) aur MySQL install kariye.
2. MySQL Workbench me database/travel_tourism.sql ek baar Run kariye.
   (Agar aapne apni script pehle hi chala li hai, to is step ko chhod dijiye.)
3. backend/config.js me apna MySQL password likhiye.
4. Terminal: cd backend   then   npm install   then   npm start
5. Browser me http://localhost:3000 kholiye (index.html par double-click nahi).

Database me save hota hai: registration (Customers + User_Logins), booking aur cancel (Bookings, Packages).
Demo hi hai: food order, payment, destination list. Total browser me calculate hota hai.

GitHub Pages par deploy karna
1. Is folder ke andar ki saari files repository ke root me upload kariye (index.html sabse upar ho).
2. Repository > Settings > Pages > "Deploy from a branch" > main, /(root) > Save.
3. GitHub Pages sirf website chalata hai. Login aur booking ke liye backend aur MySQL alag host kariye,
   phir js/plan.js me API_URL aur hosting par SITE_ORIGIN (jaise https://username.github.io) set kariye.
