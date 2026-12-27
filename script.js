// Kisan Sahaj - booking, QR code and headquarter dashboard
const stockReceived = 1000; // total stock received at centre (kg)
let stockKg = stockReceived; // remaining stock
let totalBooked = 0; // kg booked by farmers
let totalCollected = 0; // kg given after QR scan
let extraWithoutQr = 0; // kg given without QR (demo for black market check)
const bookings = new Map(); // farmerId -> booking
const cropRate = { wheat: 50, rice: 60, maize: 45, cotton: 40, vegetables: 35 };
const seasonFactor = { kharif: 1.1, rabi: 1.0, zaid: 0.9 };

function requiredQuantity(land, crop, season) {
  return Math.round(land * cropRate[crop] * seasonFactor[season]);
}
function readForm() {
  return {
    farmerId: document.getElementById('farmerId').value.trim().toUpperCase(),
    land: parseFloat(document.getElementById('land').value),
    crop: document.getElementById('crop').value,
    season: document.getElementById('season').value,
    slot: document.getElementById('slot').value
  };
}
function toast(message, type) {
  const t = document.getElementById('toast');
  t.textContent = message;
  t.className = 'toast show ' + (type || 'success');
  setTimeout(() => { t.className = 'toast'; }, 3500);
}
function show(html) { document.getElementById('result').innerHTML = html; }

// update all numbers on page and check for mismatch
function updateDashboard() {
  const stockOut = totalCollected + extraWithoutQr;
  const mismatch = stockOut - totalCollected; // extra gone without QR
  document.getElementById('stock').textContent = stockKg;
  document.getElementById('bookedCount').textContent = bookings.size;
  document.getElementById('dashReceived').textContent = stockReceived;
  document.getElementById('dashBooked').textContent = totalBooked;
  document.getElementById('dashCollected').textContent = totalCollected;
  document.getElementById('dashRemaining').textContent = stockKg;
  document.getElementById('dashOut').textContent = stockOut;
  document.getElementById('dashMismatch').textContent = mismatch;
  const alertBox = document.getElementById('alertBox');
  if (mismatch > 0 || totalCollected > totalBooked) {
    alertBox.className = 'alert danger';
    alertBox.innerHTML = '🚨 <strong>BLACK MARKET ALERT:</strong> ' + mismatch + ' kg extra stock has gone out without QR collection. Stock out (' + stockOut + ' kg) is more than QR collected (' + totalCollected + ' kg). This extra amount may have gone in black. Headquarter can see this mismatch.';
  } else {
    alertBox.className = 'alert ok';
    alertBox.textContent = '✅ No mismatch. Stock is matching with QR collection.';
  }
}
function addAlertLog(message) {
  const log = document.getElementById('alertLog');
  if (log.firstChild && log.firstChild.textContent === 'No alerts yet.') log.innerHTML = '';
  const item = document.createElement('li');
  item.textContent = new Date().toLocaleString() + ' - ' + message;
  log.prepend(item);
}

document.getElementById('calcBtn').addEventListener('click', () => {
  const f = readForm();
  if (!f.land || f.land <= 0) { toast('Please enter a valid land size.', 'error'); return; }
  const qty = requiredQuantity(f.land, f.crop, f.season);
  show('Required quantity for ' + f.land + ' acre(s) of ' + f.crop + ' in ' + f.season + ': <strong>' + qty + ' kg</strong>');
});

document.getElementById('bookBtn').addEventListener('click', () => {
  const f = readForm();
  if (!f.farmerId) { toast('Please enter your Farmer ID.', 'error'); return; }
  if (!f.land || f.land <= 0) { toast('Please enter a valid land size.', 'error'); return; }
  if (bookings.has(f.farmerId)) { toast('This Farmer ID already has a booking.', 'error'); return; }
  if (stockKg <= 0) { toast('Sorry, stock is finished.', 'error'); return; }
  const requested = requiredQuantity(f.land, f.crop, f.season);
  const allocated = Math.min(requested, stockKg);
  const code = 'KS-' + f.farmerId + '-' + Math.random().toString(36).slice(2, 8).toUpperCase();
  const booking = { farmerId: f.farmerId, quantityKg: allocated, crop: f.crop, season: f.season, slot: f.slot, bookingCode: code, collected: false };
  bookings.set(f.farmerId, booking);
  totalBooked += allocated;
  stockKg -= allocated;
  // QR contains all booking details
  const qrText = JSON.stringify({ farmerId: booking.farmerId, quantityKg: booking.quantityKg, crop: booking.crop, season: booking.season, slot: booking.slot, bookingCode: booking.bookingCode });
  show('<div class="qr-box"><div id="qrcode"></div><strong>' + code + '</strong><br>Farmer: ' + f.farmerId + ' | Quantity: <strong>' + allocated + ' kg</strong><br>Crop: ' + f.crop + ' | Season: ' + f.season + ' | Slot: ' + f.slot + '<br>Show this QR code at the ration pickup point.</div>');
  // make real QR code image
  if (window.QRCode) {
    new QRCode(document.getElementById('qrcode'), { text: qrText, width: 180, height: 180 });
  } else {
    document.getElementById('qrcode').textContent = qrText;
  }
  updateDashboard();
  toast('Booking confirmed. QR generated for ' + f.farmerId);
});

// staff scans QR or enters code at pickup point
document.getElementById('verifyBtn').addEventListener('click', () => {
  let input = document.getElementById('verifyCode').value.trim();
  const out = document.getElementById('verifyResult');
  let code = input.toUpperCase();
  try { const parsed = JSON.parse(input); if (parsed.bookingCode) code = parsed.bookingCode.toUpperCase(); } catch (e) { /* plain code entered */ }
  for (const b of bookings.values()) {
    if (b.bookingCode === code) {
      if (b.collected) { out.textContent = 'Already collected. This QR cannot be used again.'; toast('QR already used.', 'error'); return; }
      b.collected = true;
      totalCollected += b.quantityKg;
      out.innerHTML = '✅ QR verified. Give exactly <strong>' + b.quantityKg + ' kg</strong> to farmer ' + b.farmerId + ' (' + b.crop + ', ' + b.season + ', slot ' + b.slot + '). Marked as collected.';
      updateDashboard();
      toast('Ration given: ' + b.quantityKg + ' kg');
      return;
    }
  }
  out.textContent = 'Invalid QR / booking code. Please check again.';
  toast('Invalid QR code.', 'error');
});

// demo button - extra distribution without QR, for headquarter alert demo
document.getElementById('extraBtn').addEventListener('click', () => {
  const extra = parseFloat(document.getElementById('extraKg').value);
  if (!extra || extra <= 0) { toast('Enter extra quantity in kg.', 'error'); return; }
  if (extra > stockKg) { toast('Not enough remaining stock.', 'error'); return; }
  extraWithoutQr += extra;
  stockKg -= extra;
  addAlertLog(extra + ' kg distributed WITHOUT QR. Total mismatch is now ' + extraWithoutQr + ' kg. Possible black market leakage.');
  updateDashboard();
  toast('Alert: ' + extra + ' kg gone without QR!', 'error');
});

updateDashboard();
