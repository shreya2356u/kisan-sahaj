# Kisan Sahaj

This is my project for smart subsidy and supplement distribution for farmers. I made this because in villages, distribution of fertiliser and supplements is mostly manual. Farmers have to stand in long lines and sometimes the stock finishes before everyone gets their share. So I tried to make a small system for this problem.

## What it does

- The farmer enters his Farmer ID, land size, crop type and season.
- The system calculates how much supplement he needs (in kg).
- He can book a pickup slot, so everyone does not come at the same time.
- If the stock is less, then the quantity is divided proportionally so that everyone gets a fair share.
- After booking, a code is generated. At the time of pickup this code is checked (like QR code verification).
- One Farmer ID can book only once, so duplicate booking is not possible.
- The available stock is shown on the page and it updates after every booking.

## How I calculated the quantity

Quantity = land size (in acres) x rate for the crop x season factor

For example, for wheat I took 50 kg per acre, rice 60 kg, maize 45 kg, cotton 40 kg and vegetables 35 kg. For season, kharif is 1.1, rabi is 1.0 and zaid is 0.9.

## Tech used

HTML, CSS and JavaScript for the website. In my original project I had planned Snowflake for storing the data and Cloudinary for images/documents.

## How to run

Just open `index.html` in the browser. Nothing to install.

Live demo: https://shreya2356u.github.io/kisan-sahaj/

## Files

- `index.html` - main page
- `style.css` - design of the page
- `script.js` - booking and calculation logic

## Future work

I want to add real QR code scanning, farmer login and SMS confirmation in future.

Made by Shreya Mohanty

## QR code and headquarter dashboard (new update)

Now when a farmer books, a real QR code is generated for his booking. Inside the QR there is farmer ID, quantity in kg, crop, season, slot and booking code. At the ration pickup point, staff scans this QR (or enters the code) and the farmer gets exactly that much quantity only. The same QR cannot be used again.

I also added a headquarter/admin dashboard. It shows total stock received, total booked, total collected through QR, remaining stock and mismatch. If some stock goes out without QR scanning, then stock out will become more than QR collected quantity. In that case a red alert comes on dashboard that extra amount may have gone in black market, and headquarter can see it. There is also an alert log with time.

For demo I gave a button "Record distribution without QR" so we can test this alert.
