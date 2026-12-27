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

// Language selector - English, Hindi, Bengali, Hinglish
let currentLang = 'en';
const translations = {
  hi: { 'Smart Subsidy & Supplement Distribution System':'स्मार्ट सब्सिडी और पूरक वितरण प्रणाली','📝 Book your supplement':'📝 अपना पूरक बुक करें','Farmer ID (one booking per ID)':'किसान ID (एक ID पर एक बुकिंग)','Land size (acres)':'जमीन का आकार (एकड़)','Crop type':'फसल का प्रकार','Season':'मौसम','Pickup slot':'लेने का समय','🧮 Calculate required quantity':'🧮 आवश्यक मात्रा निकालें','✅ Book & generate QR':'✅ बुक करें और QR बनाएं','📷 Ration pickup point':'📷 राशन लेने का स्थान','Verify QR & give ration':'QR जांचें और राशन दें','🏢 Headquarter / Admin dashboard':'🏢 मुख्यालय / एडमिन डैशबोर्ड' },
  bn: { 'Smart Subsidy & Supplement Distribution System':'স্মার্ট ভর্তুকি ও সম্পূরক বিতরণ ব্যবস্থা','📝 Book your supplement':'📝 আপনার সম্পূরক বুক করুন','Farmer ID (one booking per ID)':'কৃষক ID (এক ID-তে এক বুকিং)','Land size (acres)':'জমির পরিমাণ (একর)','Crop type':'ফসলের ধরন','Season':'মরসুম','Pickup slot':'নেওয়ার সময়','🧮 Calculate required quantity':'🧮 প্রয়োজনীয় পরিমাণ হিসাব করুন','✅ Book & generate QR':'✅ বুক করুন ও QR বানান','📷 Ration pickup point':'📷 রেশন নেওয়ার জায়গা','Verify QR & give ration':'QR যাচাই করে রেশন দিন','🏢 Headquarter / Admin dashboard':'🏢 প্রধান কার্যালয় / অ্যাডমিন ড্যাশবোর্ড' },
  hinglish: { 'Smart Subsidy & Supplement Distribution System':'Smart Subsidy aur Supplement Distribution System','📝 Book your supplement':'📝 Apna supplement book karo','Farmer ID (one booking per ID)':'Farmer ID (ek ID par ek booking)','Land size (acres)':'Zameen kitni hai (acre)','Crop type':'Crop ka type','Season':'Season / Mausam','Pickup slot':'Lene ka time (slot)','🧮 Calculate required quantity':'🧮 Kitna chahiye, calculate karo','✅ Book & generate QR':'✅ Book karo aur QR banao','📷 Ration pickup point':'📷 Ration lene ki jagah','Verify QR & give ration':'QR check karke ration do','🏢 Headquarter / Admin dashboard':'🏢 Headquarter / Admin dashboard' }
};
const originalTexts = [];
document.querySelectorAll('h1,h2,h3,p,label,button,small').forEach(el => { if (el.childNodes.length && el.childNodes[0].nodeType===3 && el.childNodes[0].textContent.trim()) originalTexts.push([el, el.childNodes[0].textContent]); });
const langBar = document.createElement('div'); langBar.className='lang-bar';
langBar.innerHTML = '🌐 <select id="langSelect"><option value="en">English</option><option value="hi">हिन्दी</option><option value="bn">বাংলা</option><option value="hinglish">Hinglish</option></select>';
document.body.appendChild(langBar);
document.getElementById('langSelect').addEventListener('change', e => {
  currentLang = e.target.value;
  originalTexts.forEach(([el, original]) => { const key = original.trim(); el.childNodes[0].textContent = (translations[currentLang] && translations[currentLang][key]) || original; });
});

// Assistant chatbot - simple rule based answers
const chatAnswers = {
  en: { hello:'Hello farmer friend! Ask me how to book, QR use, quantity, slot or pickup.', book:'To book: enter Farmer ID, land size, crop, season and pickup slot, then press Book & generate QR. One Farmer ID can book only once.', qr:'After booking you get a QR code. Show it at the ration pickup point. Staff scans it and gives exactly the quantity written in the QR. It works only once.', quantity:'Quantity is calculated from land size, crop type and season. Example: 2 acres wheat in kharif is about 110 kg.', slot:'Choose a pickup slot like 09:00-11:00 so everyone does not come at the same time. Come in your slot time.', pickup:'At pickup, show your QR code or booking code. Staff will verify and give your ration.', fallback:'I can help with booking, QR, quantity, slot and pickup. Please ask in simple words.' },
  hi: { hello:'नमस्ते किसान भाई! बुकिंग, QR, मात्रा, समय या राशन लेने के बारे में पूछें।', book:'बुकिंग के लिए किसान ID, जमीन, फसल, मौसम और समय भरें, फिर बुक करें बटन दबाएं। एक ID पर एक ही बुकिंग होगी।', qr:'बुकिंग के बाद QR कोड मिलेगा। राशन लेने की जगह पर दिखाएं। कर्मचारी स्कैन करके QR में लिखी मात्रा ही देगा। यह एक बार ही चलेगा।', quantity:'मात्रा जमीन, फसल और मौसम से निकलती है। जैसे 2 एकड़ गेहूं खरीफ में लगभग 110 kg।', slot:'09:00-11:00 जैसा समय चुनें ताकि सब एक साथ न आएं। अपने समय पर आएं।', pickup:'राशन लेते समय QR कोड या बुकिंग कोड दिखाएं। कर्मचारी जांच करके राशन देगा।', fallback:'मैं बुकिंग, QR, मात्रा, समय और राशन के बारे में बता सकता हूं। सरल शब्दों में पूछें।' },
  bn: { hello:'নমস্কার কৃষক বন্ধু! বুকিং, QR, পরিমাণ, সময় বা রেশন নেওয়া সম্পর্কে জিজ্ঞাসা করুন।', book:'বুকিংয়ের জন্য কৃষক ID, জমি, ফসল, মরসুম ও সময় দিন, তারপর বুক বোতাম টিপুন। এক ID-তে এক বুকিং।', qr:'বুকিংয়ের পর QR কোড পাবেন। রেশন নেওয়ার জায়গায় দেখান। কর্মী স্ক্যান করে QR-এ লেখা পরিমাণই দেবেন। এটি একবারই চলবে।', quantity:'পরিমাণ জমি, ফসল ও মরসুম থেকে হিসাব হয়। যেমন 2 একর গম খরিফে প্রায় 110 kg।', slot:'09:00-11:00-এর মতো সময় বেছে নিন যাতে সবাই একসাথে না আসে। নিজের সময়ে আসুন।', pickup:'রেশন নেওয়ার সময় QR কোড বা বুকিং কোড দেখান। কর্মী যাচাই করে রেশন দেবেন।', fallback:'আমি বুকিং, QR, পরিমাণ, সময় ও রেশন সম্পর্কে বলতে পারি। সহজ কথায় জিজ্ঞাসা করুন।' },
  hinglish: { hello:'Namaste kisan bhai! Booking, QR, quantity, slot ya pickup ke baare me puchho.', book:'Booking ke liye Farmer ID, zameen, crop, season aur slot bharo, phir Book button dabao. Ek ID par ek hi booking hogi.', qr:'Booking ke baad QR code milega. Ration lene ki jagah par dikhao. Staff scan karke QR me likhi quantity hi dega. Ye ek baar hi chalega.', quantity:'Quantity zameen, crop aur season se nikalti hai. Jaise 2 acre gehu kharif me lagbhag 110 kg.', slot:'09:00-11:00 jaisa slot chuno taaki sab ek saath na aaye. Apne time par aao.', pickup:'Ration lete time QR code ya booking code dikhao. Staff check karke ration dega.', fallback:'Main booking, QR, quantity, slot aur pickup ke baare me bata sakta hu. Simple words me puchho.' }
};
const chatFab = document.createElement('button'); chatFab.className='chat-fab'; chatFab.textContent='💬'; document.body.appendChild(chatFab);
const chatPanel = document.createElement('div'); chatPanel.className='chat-panel';
chatPanel.innerHTML = '<div class="chat-head">🤖 Farmer Assistant</div><div class="chat-body" id="chatBody"></div><form class="chat-form" id="chatForm"><input id="chatInput" placeholder="Type your question..."><button>Send</button></form>';
document.body.appendChild(chatPanel);
function addChat(text, who) { const d=document.createElement('div'); d.className='chat-msg '+who; d.textContent=text; const b=document.getElementById('chatBody'); b.appendChild(d); b.scrollTop=b.scrollHeight; }
chatFab.addEventListener('click', () => { chatPanel.classList.toggle('open'); if (!document.getElementById('chatBody').children.length) addChat(chatAnswers[currentLang].hello,'bot'); });
document.getElementById('chatForm').addEventListener('submit', e => {
  e.preventDefault(); const input=document.getElementById('chatInput'); const q=input.value.trim(); if(!q) return;
  addChat(q,'user'); input.value=''; const s=q.toLowerCase(); const a=chatAnswers[currentLang];
  let reply=a.fallback;
  if (/qr|code|कोड|কোড/.test(s)) reply=a.qr;
  else if (/book|बुक|বুক/.test(s)) reply=a.book;
  else if (/quantity|kg|how much|मात्रा|পরিমাণ|kitna/.test(s)) reply=a.quantity;
  else if (/slot|time|समय|সময়/.test(s)) reply=a.slot;
  else if (/pickup|ration|राशन|রেশন/.test(s)) reply=a.pickup;
  else if (/hi|hello|namaste|नमस्ते|নমস্কার/.test(s)) reply=a.hello;
  setTimeout(() => addChat(reply,'bot'), 350);
});
