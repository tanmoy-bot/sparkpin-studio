/* ==========================================================
   data.js — catalogue, categories, coupons, reviews
   Product art uses emoji on generated gradients, so the shop
   works fully offline with no image files.
   ========================================================== */

const CURRENCY = "₹";
const FREE_SHIP_AT = 2999;
const SHIPPING_FEE = 149;
const GST_RATE = 0.18;

const CATEGORIES = [
  { id: "boards",   name: "Dev Boards",  emoji: "🧠" },
  { id: "sensors",  name: "Sensors",     emoji: "📡" },
  { id: "robotics", name: "Robotics",    emoji: "🤖" },
  { id: "power",    name: "Power",       emoji: "🔋" },
  { id: "audio",    name: "Audio",       emoji: "🎧" },
  { id: "tools",    name: "Tools",       emoji: "🛠️" },
];

/* hue drives the gradient behind each product tile */
const PRODUCTS = [
  {
    id: 1, name: "Nova UNO R4 WiFi Board", cat: "boards", price: 2499, mrp: 3199,
    rating: 4.8, reviews: 412, stock: 38, emoji: "🧠", hue: 245, badge: "hot",
    desc: "A fast 32-bit board with built-in WiFi, Bluetooth and a 12x8 LED matrix. Perfect for web-controlled rovers and IoT experiments.",
    specs: [["MCU", "RA4M1 48 MHz"], ["Wireless", "WiFi + BLE"], ["Flash", "256 KB"], ["Logic", "5 V"]],
  },
  {
    id: 2, name: "Pico Mini Microcontroller", cat: "boards", price: 549, mrp: 699,
    rating: 4.6, reviews: 980, stock: 120, emoji: "🔌", hue: 160, badge: "",
    desc: "Tiny dual-core board with programmable IO, great for learning MicroPython and building compact gadgets.",
    specs: [["MCU", "Dual Cortex-M0+"], ["RAM", "264 KB"], ["GPIO", "26 pins"], ["Logic", "3.3 V"]],
  },
  {
    id: 3, name: "Edge AI Vision Kit", cat: "boards", price: 8999, mrp: 11999,
    rating: 4.7, reviews: 203, stock: 14, emoji: "📷", hue: 285, badge: "new",
    desc: "Quad-core board with camera input and an NPU for running crop and weed detection models on the edge.",
    specs: [["CPU", "Quad-core 2 GHz"], ["NPU", "4 TOPS"], ["RAM", "4 GB"], ["Camera", "MIPI CSI"]],
  },
  {
    id: 4, name: "Lidar Distance Sensor 12 m", cat: "sensors", price: 3299, mrp: 3999,
    rating: 4.5, reviews: 156, stock: 22, emoji: "🛰️", hue: 200, badge: "",
    desc: "Compact time-of-flight lidar for obstacle avoidance and 3D room mapping, with a UART output.",
    specs: [["Range", "0.1 – 12 m"], ["Rate", "100 Hz"], ["Interface", "UART / I2C"], ["Supply", "5 V"]],
  },
  {
    id: 5, name: "Air Quality Sensor MQ-135", cat: "sensors", price: 229, mrp: 299,
    rating: 4.2, reviews: 604, stock: 260, emoji: "🌫️", hue: 30, badge: "",
    desc: "Detects ammonia, benzene, smoke and CO2. A staple for air quality monitoring projects.",
    specs: [["Detects", "NH3, CO2, benzene"], ["Output", "Analog + digital"], ["Warm-up", "20 s"], ["Supply", "5 V"]],
  },
  {
    id: 6, name: "Smoke & Gas Sensor MQ-2", cat: "sensors", price: 199, mrp: 249,
    rating: 4.3, reviews: 711, stock: 300, emoji: "🔥", hue: 12, badge: "",
    desc: "Sensitive to LPG, propane, hydrogen and smoke. Includes an adjustable threshold pot.",
    specs: [["Detects", "LPG, smoke, H2"], ["Output", "Analog + digital"], ["Pot", "Adjustable"], ["Supply", "5 V"]],
  },
  {
    id: 7, name: "Soil Moisture Probe (Rust-proof)", cat: "sensors", price: 179, mrp: 249,
    rating: 4.4, reviews: 523, stock: 180, emoji: "🌱", hue: 130, badge: "hot",
    desc: "Capacitive soil probe that resists corrosion. Ideal for smart irrigation systems.",
    specs: [["Type", "Capacitive"], ["Output", "Analog"], ["Cable", "1 m"], ["Supply", "3.3–5 V"]],
  },
  {
    id: 8, name: "DHT22 Temp & Humidity Sensor", cat: "sensors", price: 349, mrp: 449,
    rating: 4.5, reviews: 889, stock: 150, emoji: "🌡️", hue: 345, badge: "",
    desc: "Accurate digital temperature and humidity sensor with a long-term stable response.",
    specs: [["Temp", "-40 – 80 °C"], ["Humidity", "0 – 100 %"], ["Accuracy", "±0.5 °C"], ["Supply", "3.3–5 V"]],
  },
  {
    id: 9, name: "Capacitive Touch Pad Module", cat: "sensors", price: 99, mrp: 149,
    rating: 4.1, reviews: 342, stock: 400, emoji: "👆", hue: 270, badge: "",
    desc: "Single-channel touch switch with toggle and momentary modes. Replaces a mechanical button.",
    specs: [["Mode", "Toggle / momentary"], ["Output", "Digital"], ["Size", "24 × 24 mm"], ["Supply", "2–5.5 V"]],
  },
  {
    id: 10, name: "4WD Rover Chassis Kit", cat: "robotics", price: 2199, mrp: 2799,
    rating: 4.6, reviews: 377, stock: 27, emoji: "🚜", hue: 95, badge: "hot",
    desc: "Aluminium four-wheel-drive chassis with four geared motors, wheels and mounting plates.",
    specs: [["Drive", "4 × DC gear motor"], ["Material", "Aluminium"], ["Payload", "3 kg"], ["Speed", "0.6 m/s"]],
  },
  {
    id: 11, name: "L298N Dual Motor Driver", cat: "robotics", price: 189, mrp: 259,
    rating: 4.4, reviews: 1204, stock: 350, emoji: "⚙️", hue: 15, badge: "",
    desc: "Dual H-bridge driver that handles two DC motors up to 2 A each, with a 5 V regulator onboard.",
    specs: [["Channels", "2"], ["Current", "2 A / channel"], ["Voltage", "5 – 35 V"], ["Logic", "5 V"]],
  },
  {
    id: 12, name: "MG995 Metal Gear Servo", cat: "robotics", price: 449, mrp: 599,
    rating: 4.5, reviews: 668, stock: 90, emoji: "🦾", hue: 220, badge: "",
    desc: "High-torque metal gear servo for robotic arms, steering and pan-tilt mechanisms.",
    specs: [["Torque", "10 kg·cm"], ["Gear", "Metal"], ["Angle", "180°"], ["Voltage", "4.8–7.2 V"]],
  },
  {
    id: 13, name: "Pan-Tilt Camera Bracket", cat: "robotics", price: 399, mrp: 499,
    rating: 4.0, reviews: 141, stock: 64, emoji: "🎥", hue: 300, badge: "new",
    desc: "Two-axis bracket that fits two micro servos and most small camera modules.",
    specs: [["Axes", "2"], ["Fits", "SG90 / MG90"], ["Material", "ABS"], ["Weight", "42 g"]],
  },
  {
    id: 14, name: "Robotic Arm 6-DOF Kit", cat: "robotics", price: 6499, mrp: 7999,
    rating: 4.7, reviews: 98, stock: 9, emoji: "🏗️", hue: 50, badge: "new",
    desc: "Six-axis desktop arm with a gripper. Includes servos, controller shield and sample code.",
    specs: [["Axes", "6 + gripper"], ["Reach", "32 cm"], ["Servos", "6 × metal gear"], ["Control", "Serial / WiFi"]],
  },
  {
    id: 15, name: "18650 Li-ion Cell 3000 mAh", cat: "power", price: 329, mrp: 429,
    rating: 4.5, reviews: 845, stock: 210, emoji: "🔋", hue: 140, badge: "",
    desc: "High-capacity rechargeable cell with a protection circuit. The workhorse of mobile robots.",
    specs: [["Capacity", "3000 mAh"], ["Voltage", "3.7 V"], ["Discharge", "10 A"], ["Protection", "Yes"]],
  },
  {
    id: 16, name: "Dual 18650 Battery Holder", cat: "power", price: 129, mrp: 179,
    rating: 4.2, reviews: 420, stock: 280, emoji: "🪫", hue: 20, badge: "",
    desc: "Series holder with leads and an on/off switch. Delivers 7.4 V for motor and board supply.",
    specs: [["Cells", "2 × 18650"], ["Output", "7.4 V"], ["Switch", "Included"], ["Leads", "150 mm"]],
  },
  {
    id: 17, name: "Buck Converter 5 V 3 A", cat: "power", price: 159, mrp: 219,
    rating: 4.4, reviews: 502, stock: 240, emoji: "⚡", hue: 55, badge: "",
    desc: "Efficient step-down converter that powers your logic and servos cleanly from a bigger battery.",
    specs: [["Input", "6 – 36 V"], ["Output", "5 V fixed"], ["Current", "3 A"], ["Efficiency", "92 %"]],
  },
  {
    id: 18, name: "Solar Panel 6 V 2 W", cat: "power", price: 499, mrp: 649,
    rating: 4.1, reviews: 233, stock: 55, emoji: "☀️", hue: 45, badge: "",
    desc: "Compact epoxy solar panel that trickle-charges a battery pack for outdoor field robots.",
    specs: [["Power", "2 W"], ["Voltage", "6 V"], ["Size", "135 × 110 mm"], ["Type", "Polycrystalline"]],
  },
  {
    id: 19, name: "Aurora Wireless Headphones", cat: "audio", price: 3499, mrp: 4999,
    rating: 4.6, reviews: 1320, stock: 46, emoji: "🎧", hue: 255, badge: "hot",
    desc: "Active noise cancelling headphones with 40-hour battery life and low-latency mode.",
    specs: [["Driver", "40 mm"], ["Battery", "40 h"], ["ANC", "Hybrid"], ["Bluetooth", "5.3"]],
  },
  {
    id: 20, name: "Pocket Bluetooth Speaker", cat: "audio", price: 1799, mrp: 2299,
    rating: 4.3, reviews: 690, stock: 72, emoji: "🔊", hue: 190, badge: "",
    desc: "Waterproof speaker that punches above its size, with 12 hours of playtime.",
    specs: [["Output", "10 W"], ["Rating", "IPX7"], ["Battery", "12 h"], ["Bluetooth", "5.2"]],
  },
  {
    id: 21, name: "Studio USB Microphone", cat: "audio", price: 2699, mrp: 3499,
    rating: 4.5, reviews: 301, stock: 31, emoji: "🎙️", hue: 330, badge: "",
    desc: "Plug-and-play condenser mic with a cardioid pattern, ideal for recording demos and calls.",
    specs: [["Pattern", "Cardioid"], ["Sample", "24-bit / 96 kHz"], ["Connection", "USB-C"], ["Mount", "Desk stand"]],
  },
  {
    id: 22, name: "Digital Soldering Station 60 W", cat: "tools", price: 1599, mrp: 2099,
    rating: 4.6, reviews: 478, stock: 40, emoji: "🔧", hue: 5, badge: "hot",
    desc: "Temperature-controlled iron with a quick-heat ceramic element and sleep mode.",
    specs: [["Power", "60 W"], ["Range", "200 – 480 °C"], ["Heat-up", "20 s"], ["Tips", "5 included"]],
  },
  {
    id: 23, name: "Auto-ranging Multimeter", cat: "tools", price: 1299, mrp: 1699,
    rating: 4.4, reviews: 912, stock: 85, emoji: "📟", hue: 175, badge: "",
    desc: "True-RMS digital multimeter with continuity buzzer, diode test and a backlit display.",
    specs: [["Display", "6000 counts"], ["Measures", "V, A, Ω, Hz"], ["Safety", "CAT III 600 V"], ["Backlight", "Yes"]],
  },
  {
    id: 24, name: "Breadboard + Jumper Wire Combo", cat: "tools", price: 299, mrp: 399,
    rating: 4.3, reviews: 1506, stock: 500, emoji: "🧩", hue: 110, badge: "",
    desc: "830-point breadboard with 120 assorted jumper wires. The first thing every maker buys.",
    specs: [["Points", "830"], ["Wires", "120 pcs"], ["Types", "M-M, M-F, F-F"], ["Colours", "Assorted"]],
  },
];

/* Coupons: type "pct" = percentage, "flat" = rupees, "ship" = free shipping */
const COUPONS = {
  SAVE10:   { type: "pct",  value: 10, min: 0,    label: "10% off your order" },
  MAKER20:  { type: "pct",  value: 20, min: 5000, label: "20% off orders over ₹5,000" },
  FLAT300:  { type: "flat", value: 300, min: 2000, label: "₹300 off orders over ₹2,000" },
  FREESHIP: { type: "ship", value: 0,  min: 0,    label: "Free shipping" },
};

const HERO_SLIDES = [
  {
    eyebrow: "New arrival", title: "Build your first AI rover",
    text: "Boards, sensors and chassis kits hand-picked for makers. Ship in 48 hours.",
    emoji: "🚜", cta: "Shop robotics", cat: "robotics",
    grad: "linear-gradient(135deg, #3b2bd9, #8a3fd0 60%, #d34fa8)",
  },
  {
    eyebrow: "Flash sale", title: "Sensors from ₹99",
    text: "Soil, gas, temperature and touch sensors at the lowest prices of the season.",
    emoji: "📡", cta: "Shop sensors", cat: "sensors",
    grad: "linear-gradient(135deg, #00796b, #00b894 55%, #55efc4)",
  },
  {
    eyebrow: "Editor's pick", title: "Sound that moves you",
    text: "Noise-cancelling headphones, studio mics and pocket speakers, all in one place.",
    emoji: "🎧", cta: "Shop audio", cat: "audio",
    grad: "linear-gradient(135deg, #e63e6d, #ff7a59 60%, #ffb347)",
  },
];

/* Seed reviews, picked deterministically by product id */
const REVIEW_POOL = [
  { who: "Aarav S.",  stars: 5, text: "Works exactly as described. Arrived in two days and well packed." },
  { who: "Priya M.",  stars: 4, text: "Great value for money. Documentation could be a little better." },
  { who: "Rohan D.",  stars: 5, text: "Used this in my school science project and it ran flawlessly." },
  { who: "Meera K.",  stars: 4, text: "Solid build quality. Would buy again." },
  { who: "Kabir J.",  stars: 3, text: "Good, but I had to calibrate it before it gave reliable results." },
  { who: "Ananya R.", stars: 5, text: "Best purchase this month. Highly recommended for beginners." },
  { who: "Dev P.",    stars: 5, text: "Fast shipping and the product is better than the photos suggest." },
];

function getReviews(productId) {
  const out = [];
  for (let i = 0; i < 3; i++) {
    out.push(REVIEW_POOL[(productId * 3 + i * 2) % REVIEW_POOL.length]);
  }
  return out;
}

function getProduct(id) {
  return PRODUCTS.find((p) => p.id === Number(id));
}
