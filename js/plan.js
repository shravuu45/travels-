// More places: name, icon, about, price per person (5 days), colours, country
[
    ["Mumbai", "🌆", "Sea face and city life", 8999],
    ["Delhi", "🏛️", "Monuments and food streets", 8499],
    ["Varanasi", "🪔", "Ghats and evening aarti", 7999],
    ["Udaipur", "⛵", "Lakes and palaces", 11499],
    ["Rishikesh", "🌉", "River rafting and yoga", 7499],
    ["Shimla", "🚂", "Toy train and hills", 10999],
    ["Darjeeling", "🍵", "Tea gardens and mountain views", 13499],
    ["Ooty", "🌿", "Cool hills and gardens", 10499],
    ["Amritsar", "🛕", "Golden Temple and food", 7999],
    ["Andaman", "🐠", "Clear water and coral", 27999],
    ["Kashmir", "🌷", "Valleys and shikara rides", 19999],
    ["Bangkok", "🛺", "Temples and markets", 42999, "Thailand"],
    ["Bali", "🌺", "Beaches and rice fields", 54999, "Indonesia"],
    ["Dubai", "🏙️", "Desert safari and towers", 59999, "UAE"],
    ["Singapore", "🦁", "Gardens and theme parks", 69999, "Singapore"],
    ["Maldives", "🐚", "Island resorts", 84999, "Maldives"]
].forEach(p => places.push([p[0], p[1], p[2], p[3], "#08786f,#ffb000", p[4] || "India"]));
places[0][5] = "Thailand";
const sights = { "Koh Nang Yuan": "Nang Yuan viewpoint|Japanese Gardens snorkeling|Sairee Beach|Mango Bay", Goa: "Calangute Beach|Fort Aguada|Old Goa churches|Dudhsagar Falls", Jaipur: "Amber Fort|City Palace|Hawa Mahal|Nahargarh Fort", Manali: "Solang Valley|Hadimba Temple|Old Manali|Atal Tunnel", Kerala: "Munnar tea gardens|Alleppey houseboat|Fort Kochi|Varkala Beach", Agra: "Taj Mahal|Agra Fort|Mehtab Bagh|Fatehpur Sikri", Ladakh: "Rest day in Leh to adjust to height|Shanti Stupa|Nubra Valley|Pangong Lake", Mumbai: "Gateway of India|Marine Drive|Elephanta Caves|Bandra", Delhi: "Red Fort|Qutub Minar|Humayun's Tomb|India Gate" };
const user = { name: "" };
const esc = s => s.replace(/[&<>"]/g, c => "&#" + c.charCodeAt(0) + ";");
const find = n => places.find(p => p[0] === n);

function showMap(n) { $("frame").src = "https://maps.google.com/maps?q=" + encodeURIComponent(n + ", " + find(n)[5]) + "&z=9&output=embed"; }

function book(n) { $("dest").value = n;
    drawPlan();
    go("plan"); }

function read() {
    const p = find($("dest").value),
        a = +$("adults").value,
        k = +$("kids").value,
        days = +$("days").value;
    const abroad = p[5] !== "India";
    const fare = { own: 0, train: 2500, flight: abroad ? 30000 : 8000 }[$("travel").value];
    const pack = p[3] * (a + k * 0.6) * (1 + (days - 5) * 0.15) * +$("hotel").value;
    const total = Math.round(pack + fare * (a + k) + +$("meals").value * (a + k) * days);
    const list = (sights[p[0]] || "City sightseeing|Local market|Nature spot|Food walk").split("|");
    const plan = Array.from({ length: days }, (_, i) => i === 0 ? "Arrive and check in" : i === days - 1 ? "Shopping and return" : list[(i - 1) % list.length]);
    return { p, a, k, days, total, plan, abroad, date: $("date").value };
}

function drawPlan() {
    const t = read();
    $("summary").innerHTML = `<h3>${t.p[1]} ${t.p[0]}, ${t.p[5]}</h3><p>${t.p[2]}</p><p>${t.a+t.k} traveller(s), ${t.days} days, ${Math.ceil((t.a+t.k)/2)} room(s)</p>` +
        t.plan.map((s, i) => `<div class="row"><span>Day ${i+1}</span><span>${s}</span></div>`).join("") +
        `<h3>Estimated total: ${rs(t.total)}</h3><p>Sample price, not a live quote.${t.abroad?" Check passport and visa rules before booking.":""}</p>`;
}
// Backend alag host karne par uska URL yahan likhiye, jaise "https://my-safar-api.example.com"
const API_URL = "";
let token = "";
async function api(url, method = "GET", body) {
    let r;
    try { r = await fetch(API_URL + "/api/" + url, { method, headers: { "Content-Type": "application/json", "x-token": token }, body: body && JSON.stringify(body) }); } catch { throw new Error("Server not running. Start the backend and open http://localhost:3000"); }
    const d = await r.json().catch(() => ({ error: "Open the site from http://localhost:3000" }));
    if (!r.ok || d.error) throw new Error(d.error);
    return d;
}
async function confirmTrip() {
    const n = $("cname").value.trim(),
        ph = $("phone").value.replace(/\D/g, "");
    if (!token) { toast("Please login or create an account first"); return go("login"); }
    if (!n || ph.length < 10 || ph.length > 15 || !$("date").value || $("date").value < $("date").min) { $("err").textContent = "Enter your name, a 10-digit mobile number and a future travel date."; return; }
    $("err").textContent = "";
    const t = read();
    try {
        await api("bookings", "POST", { place: t.p[0], date: t.date, days: t.days, people: t.a + t.k, total: t.total, name: n, phone: ph, note: $("note").value });
        await loadBookings();
        go("trips");
        toast("Booking confirmed");
    } catch (e) { $("err").textContent = e.message; }
}
async function loadBookings() { booked = await api("bookings");
    drawBookings(); }
async function cancelTrip(id) { try { await api("bookings/" + id, "DELETE");
        await loadBookings(); } catch (e) { toast(e.message); } }

function drawBookings() {
    $("bookings").innerHTML = booked.map(t => `<div class="row"><span><b>SF${t.id}</b> ${esc(t.place)}, ${t.date}, ${t.people} traveller(s): ${rs(+t.total)}</span><button onclick="cancelTrip(${t.id})">Cancel</button></div>`).join("") || "<p>No bookings yet. Use Plan trip to make one.</p>";
}
async function enter(path, body) {
    try {
        const d = await api(path, "POST", body);
        token = d.token;
        user.name = d.name;
        $("hello").textContent = "Welcome, " + d.name;
        $("msg").textContent = "You are logged in. Open Plan trip to continue.";
        $("pass").value = $("pass2").value = "";
        $("authForm").hidden = true;
        $("logoutBtn").hidden = false;
        await loadBookings();
    } catch (e) { $("msg").textContent = e.message; }
}

function login() { enter("login", { email: $("email").value.trim(), password: $("pass").value }); }

function signup() {
    const name = $("uname").value.trim();
    if (!name) return $("msg").textContent = "Enter your name to create an account.";
    if ($("pass").value !== $("pass2").value) return $("msg").textContent = "Passwords do not match.";
    enter("register", { name, email: $("email").value.trim(), password: $("pass").value });
}
let mode = "login";

function setMode(m) {
    mode = m;
    const reg = m === "register";
    $("hello").textContent = reg ? "Create account" : "Login";
    $("uname").hidden = $("pass2").hidden = !reg;
    $("pass").autocomplete = reg ? "new-password" : "current-password";
    $("submitBtn").textContent = reg ? "Register" : "Login";
    $("switchText").textContent = reg ? "Already have an account?" : "New user?";
    $("switchBtn").textContent = reg ? "Login here" : "Create account / Register";
    [
        ["tabLogin", !reg],
        ["tabRegister", reg]
    ].forEach(([id, on]) => { $(id).classList.toggle("on", on);
        $(id).setAttribute("aria-pressed", on); });
    $("msg").textContent = "";
    $("pass").value = $("pass2").value = "";
}

function logout() { api("logout", "POST").catch(() => {});
    token = "";
    user.name = "";
    booked = [];
    drawBookings();
    $("authForm").reset();
    $("authForm").hidden = false;
    $("logoutBtn").hidden = true;
    setMode("login");
    $("msg").textContent = "You are logged out."; }

$("dest").innerHTML = places.map(p => `<option>${p[0]}</option>`).join("");
$("chips").innerHTML = places.map(p => `<button onclick="showMap('${p[0]}')">${p[0]}</button>`).join("");
$("date").min = new Date().toLocaleDateString("en-CA");
["dest", "adults", "kids", "days", "hotel", "travel", "meals"].forEach(i => $(i).onchange = drawPlan);
drawPlaces();
drawBookings();
drawPlan();