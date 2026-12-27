// Kisan Sahaj - Smart Subsidy & Supplement Distribution System
let stockKg = 1000;
const bookings = new Map();
const cropRate = { wheat: 50, rice: 60, maize: 45, cotton: 40, vegetables: 35 };
const seasonFactor = { kharif: 1.1, rabi: 1.0, zaid: 0.9 };

function requiredQuantity(land, crop, season) {
  return Math.round(land * cropRate[crop] * seasonFactor[season]);
}
function proportionalAllocation(requested, totalDemand, available) {
  if (totalDemand <= available) return requested;
  return Math.floor(requested * available / totalDemand);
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
function updateStock() {
  document.getElementById('stock').textContent = stockKg;
  document.getElementById('bookedCount').textContent = bookings.size;
}
document.getElementById('calcBtn').addEventListener('click', () => {
  const f = readForm();
  if (!f.land || f.land <= 0) { toast('Please enter a valid land size.', 'error'); return; }
  const qty = requiredQuantity(f.land, f.crop, f.season);
  show('Required quantity for ' + f.land + ' acre(s) of ' + f.crop + ' in ' + f.season + ': <strong>' + qty + ' kg</strong>');
  toast('Quantity calculated: ' + qty + ' kg');
});
document.getElementById('bookBtn').addEventListener('click', () => {
  const f = readForm();
  if (!f.farmerId) { toast('Please enter your Farmer ID.', 'error'); return; }
  if (!f.land || f.land <= 0) { toast('Please enter a valid land size.', 'error'); return; }
  if (bookings.has(f.farmerId)) { toast('This Farmer ID already has a booking.', 'error'); show('Duplicate booking blocked: one booking per Farmer ID.'); return; }
  if (stockKg <= 0) { toast('Sorry, stock is finished.', 'error'); return; }
  const requested = requiredQuantity(f.land, f.crop, f.season);
  const allocated = proportionalAllocation(requested, requested, stockKg);
  const code = 'KS-' + f.farmerId + '-' + Math.random().toString(36).slice(2, 8).toUpperCase();
  bookings.set(f.farmerId, { farmerId: f.farmerId, slot: f.slot, requested: requested, allocated: allocated, code: code, collected: false });
  stockKg -= allocated;
  updateStock();
  show('<div class="qr-box"><div class="qr-pattern">▦</div><strong>' + code + '</strong><br>Allocated: <strong>' + allocated + ' kg</strong> (requested ' + requested + ' kg)<br>Pickup slot: ' + f.slot + '<br>Show this code at pickup for QR verification.</div>');
  toast('Booking confirmed for ' + f.farmerId);
});
document.getElementById('verifyBtn').addEventListener('click', () => {
  const code = document.getElementById('verifyCode').value.trim().toUpperCase();
  const out = document.getElementById('verifyResult');
  for (const b of bookings.values()) {
    if (b.code === code) {
      if (b.collected) { out.textContent = 'Already collected. This code cannot be reused.'; toast('Code already used.', 'error'); return; }
      b.collected = true;
      out.textContent = 'Verified: ' + b.allocated + ' kg for ' + b.farmerId + ', slot ' + b.slot + '. Marked as collected.';
      toast('Pickup verified successfully.');
      return;
    }
  }
  out.textContent = 'Invalid code. Please check and try again.';
  toast('Invalid verification code.', 'error');
});
updateStock();
