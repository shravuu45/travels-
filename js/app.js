const $ = id => document.getElementById(id);
const places = [
    ["Koh Nang Yuan", "🏝️", "Thailand island, pier and viewpoint", 64999, "#08786f,#59c3e0"],
    ["Goa", "🏖️", "Beaches, forts and seafood", 12999, "#0fa3a3,#ffd166"],
    ["Jaipur", "🏰", "Palaces and colourful bazaars", 9999, "#e8436f,#ffb000"],
    ["Manali", "🏔️", "Snow peaks and pine valleys", 14499, "#3a6ea5,#cfe8ff"],
    ["Kerala", "🛶", "Backwaters and houseboats", 16999, "#1b7f4b,#b7e4a0"],
    ["Agra", "🕌", "Home of the Taj Mahal", 6999, "#8e6cc0,#ffc6d9"],
    ["Ladakh", "🏍️", "High passes and blue lakes", 21999, "#2b2a6f,#59c3e0"]
];
const foods = [
    ["Veg thali", "🍛", 180],
    ["Masala dosa", "🥞", 120],
    ["Sandwich", "🥪", 90],
    ["Pizza", "🍕", 250],
    ["Masala chai", "☕", 30],
    ["Fresh juice", "🧃", 70]
];
let cart = {},
    booked = [];
const rs = n => "₹" + n.toLocaleString("en-IN");

function toast(t) { $("toast").textContent = t;
    $("toast").style.display = "block";
    clearTimeout(toast.t);
    toast.t = setTimeout(() => $("toast").style.display = "none", 2000); }

function go(p) {
    document.querySelectorAll(".page").forEach(s => s.classList.toggle("on", s.id === p));
    document.querySelectorAll("nav button").forEach(b => b.classList.toggle("on", b.dataset.p === p));
    if (p === "map" && !$("frame").src) showMap("Goa");
    scrollTo(0, 0);
}

function showMap(n) { $("frame").src = "https://maps.google.com/maps?q=" + encodeURIComponent(n + (n === "Koh Nang Yuan" ? ", Thailand" : ", India")) + "&z=9&output=embed"; }

function drawPlaces() {
    const q = $("search").value.toLowerCase();
    $("placeList").innerHTML = places.filter(p => p[0].toLowerCase().includes(q)).map(p =>
            `<div class="card"><div class="pic" style="background:${p[0]==="Koh Nang Yuan"?"url(images/pier.png) center/cover":`linear-gradient(135deg,${p[4]})`}">${p[0]==="Koh Nang Yuan"?"":p[1]}</div><div class="body"><h3>${p[0]}</h3><p>${p[2]}</p><b>${rs(p[3])} per person</b><button onclick="book('${p[0]}')">Plan trip</button><button onclick="showMap('${p[0]}');go('map')">View map</button></div></div>`).join("") || "<p>No place found. Try Goa or Jaipur.</p>";
}
function book(n){ booked.push(places.find(p=>p[0]===n)); drawBookings(); toast(n+" booked"); }
function cancelTrip(i){ booked.splice(i,1); drawBookings(); }
function drawBookings(){
 $("bookings").innerHTML = booked.map((p,i)=>`<div class="row"><span>${p[1]} ${p[0]}, ${rs(p[3])}</span><button onclick="cancelTrip(${i})">Cancel</button></div>`).join("") || "<p>No bookings yet. Choose a trip from Destinations.</p>";
}
function add(i,d){ cart[i]=(cart[i]||0)+d; if(cart[i]<1) delete cart[i]; drawCart(); }
function drawCart(){
 let total=0;
 const rows=Object.entries(cart).map(([i,q])=>{ const f=foods[i]; total+=f[2]*q;
 return `<div class="row"><span>${f[0]} × ${q}</span><span>${rs(f[2]*q)} <button onclick="add(${i},-1)" aria-label="Remove one">−</button></span></div>`; }).join("");
 $("cart").innerHTML = rows ? rows+`<div class="row"><b>Total</b><b>${rs(total)}</b></div>` : "<p>Your cart is empty.</p>";
}
function order(){ if(!Object.keys(cart).length) return toast("Add some food first"); cart={}; drawCart(); toast("Order placed"); }
function login(){
 const e=$("email").value.trim();
 if(!/^\S+@\S+\.\S+$/.test(e) || $("pass").value.length<6){ $("msg").textContent="Enter a valid email and a password of 6 or more characters."; return; }
 $("hello").textContent="Welcome, "+e.split("@")[0]; $("msg").textContent="You are logged in."; $("pass").value="";
}

$("chips").innerHTML = places.map(p=>`<button onclick="showMap('${p[0]}')">${p[0]}</button>`).join("");
$("foodList").innerHTML = foods.map((f,i)=>`<div class="card"><div class="pic" style="background:linear-gradient(135deg,#ffb000,#e8436f)">${f[1]}</div><div class="body"><h3>${f[0]}</h3><b>${rs(f[2])}</b><button onclick="add(${i},1)">Add to cart</button></div></div>`).join("");
document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>go(b.dataset.p));
drawPlaces(); drawCart(); drawBookings(); go("home");