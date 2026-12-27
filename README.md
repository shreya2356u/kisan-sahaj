# 🌾 Kisan Sahaj — Smart Subsidy & Supplement Distribution System

A web application that helps distribute government subsidies and agricultural supplements to farmers **fairly, transparently and without fraud**.

## 📌 Problem

Manual distribution of fertilisers and supplements often leads to long queues, unequal allocation, duplicate claims and no way to verify who collected what.

## ✨ Features

- **Smart quantity calculation** — required supplement (kg) is calculated from land size, crop type and season.
- **Slot booking** — farmers choose a pickup time slot, avoiding crowds.
- **Proportional allocation** — when stock is limited, every farmer receives a fair share proportional to their need.
- **QR-code verification concept** — each booking receives a unique verification code, checked at pickup and marked as collected so it cannot be reused.
- **Anti-fraud checks** — one booking per Farmer ID and a live stock counter that updates with every booking.
- **Professional UI** — gradient hero with live stats (stock, farmers booked, slots), cards, toast notifications and a QR-style code box. Fully responsive.

## 🧮 How the calculation works

```
Required quantity (kg) = Land size (acres) x Crop rate (kg/acre) x Season factor
```

| Crop | Rate (kg/acre) |
|---|---|
| Wheat | 50 |
| Rice | 60 |
| Maize | 45 |
| Cotton | 40 |
| Vegetables | 35 |

Season factor: Kharif = 1.1, Rabi = 1.0, Zaid = 0.9.

## 🛠️ Tech Stack

- **Frontend:** HTML, CSS, JavaScript
- **Original project stack:** Snowflake (data warehouse) and Cloudinary (media management) were part of the original design for storing farmer/distribution data and document images.

## ▶️ How to Run

1. Clone this repository.
2. Open `index.html` in any web browser. No installation is needed.
3. Enter a Farmer ID, land size, crop, season and slot, then click **Calculate** or **Book slot**.

## 📁 Project Structure

```
kisan-sahaj/
├── index.html   # Page structure
├── style.css    # Styling (gradient hero, cards, toast, QR box)
├── script.js    # Calculation, booking, allocation, verification logic
└── README.md
```

## 🚀 Future Scope

- Real QR-code generation and scanning
- Farmer login with Aadhaar-based verification
- Admin dashboard with distribution reports
- SMS notifications for booking confirmation

## 👩‍💻 Author

**Shreya Mohanty** — B.Tech CSE (AI & ML) Student
