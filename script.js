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

// More Indian languages - farmer can choose his own language
Object.assign(translations, {
  ta:{'📝 Book your supplement':'📝 உங்கள் உரத்தை முன்பதிவு செய்யுங்கள்','Farmer ID (one booking per ID)':'விவசாயி ID (ஒரு ID-க்கு ஒரு முன்பதிவு)','Land size (acres)':'நில அளவு (ஏக்கர்)','Crop type':'பயிர் வகை','Season':'பருவம்','Pickup slot':'பெறும் நேரம்','🧮 Calculate required quantity':'🧮 தேவையான அளவைக் கணக்கிடு','✅ Book & generate QR':'✅ முன்பதிவு செய்து QR உருவாக்கு','📷 Ration pickup point':'📷 ரேஷன் பெறும் இடம்','Verify QR & give ration':'QR சரிபார்த்து ரேஷன் கொடு'},
  te:{'📝 Book your supplement':'📝 మీ ఎరువు బుక్ చేయండి','Farmer ID (one booking per ID)':'రైతు ID (ఒక IDకి ఒక బుకింగ్)','Land size (acres)':'భూమి పరిమాణం (ఎకరాలు)','Crop type':'పంట రకం','Season':'సీజన్','Pickup slot':'తీసుకునే సమయం','🧮 Calculate required quantity':'🧮 అవసరమైన పరిమాణం లెక్కించండి','✅ Book & generate QR':'✅ బుక్ చేసి QR తయారు చేయండి','📷 Ration pickup point':'📷 రేషన్ తీసుకునే చోటు','Verify QR & give ration':'QR తనిఖీ చేసి రేషన్ ఇవ్వండి'},
  mr:{'📝 Book your supplement':'📝 तुमचे खत बुक करा','Farmer ID (one booking per ID)':'शेतकरी ID (एका ID वर एक बुकिंग)','Land size (acres)':'जमीन किती (एकर)','Crop type':'पिकाचा प्रकार','Season':'हंगाम','Pickup slot':'घेण्याची वेळ','🧮 Calculate required quantity':'🧮 किती लागेल ते मोजा','✅ Book & generate QR':'✅ बुक करा आणि QR बनवा','📷 Ration pickup point':'📷 रेशन घेण्याचे ठिकाण','Verify QR & give ration':'QR तपासून रेशन द्या'},
  gu:{'📝 Book your supplement':'📝 તમારું ખાતર બુક કરો','Farmer ID (one booking per ID)':'ખેડૂત ID (એક ID પર એક બુકિંગ)','Land size (acres)':'જમીન કેટલી (એકર)','Crop type':'પાકનો પ્રકાર','Season':'ઋતુ','Pickup slot':'લેવાનો સમય','🧮 Calculate required quantity':'🧮 કેટલું જોઈએ તે ગણો','✅ Book & generate QR':'✅ બુક કરો અને QR બનાવો','📷 Ration pickup point':'📷 રેશન લેવાની જગ્યા','Verify QR & give ration':'QR ચકાસીને રેશન આપો'},
  pa:{'📝 Book your supplement':'📝 ਆਪਣੀ ਖਾਦ ਬੁੱਕ ਕਰੋ','Farmer ID (one booking per ID)':'ਕਿਸਾਨ ID (ਇੱਕ ID ਤੇ ਇੱਕ ਬੁਕਿੰਗ)','Land size (acres)':'ਜ਼ਮੀਨ ਕਿੰਨੀ (ਏਕੜ)','Crop type':'ਫਸਲ ਦੀ ਕਿਸਮ','Season':'ਮੌਸਮ','Pickup slot':'ਲੈਣ ਦਾ ਸਮਾਂ','🧮 Calculate required quantity':'🧮 ਕਿੰਨਾ ਚਾਹੀਦਾ ਹੈ ਗਿਣੋ','✅ Book & generate QR':'✅ ਬੁੱਕ ਕਰੋ ਅਤੇ QR ਬਣਾਓ','📷 Ration pickup point':'📷 ਰਾਸ਼ਨ ਲੈਣ ਦੀ ਥਾਂ','Verify QR & give ration':'QR ਜਾਂਚ ਕੇ ਰਾਸ਼ਨ ਦਿਓ'},
  kn:{'📝 Book your supplement':'📝 ನಿಮ್ಮ ಗೊಬ್ಬರ ಕಾಯ್ದಿರಿಸಿ','Farmer ID (one booking per ID)':'ರೈತ ID (ಒಂದು IDಗೆ ಒಂದು ಬುಕಿಂಗ್)','Land size (acres)':'ಭೂಮಿ ಎಷ್ಟು (ಎಕರೆ)','Crop type':'ಬೆಳೆ ಪ್ರಕಾರ','Season':'ಋತು','Pickup slot':'ತೆಗೆದುಕೊಳ್ಳುವ ಸಮಯ','🧮 Calculate required quantity':'🧮 ಎಷ್ಟು ಬೇಕು ಲೆಕ್ಕಹಾಕಿ','✅ Book & generate QR':'✅ ಬುಕ್ ಮಾಡಿ QR ಮಾಡಿ','📷 Ration pickup point':'📷 ರೇಷನ್ ತೆಗೆದುಕೊಳ್ಳುವ ಸ್ಥಳ','Verify QR & give ration':'QR ಪರಿಶೀಲಿಸಿ ರೇಷನ್ ಕೊಡಿ'},
  ml:{'📝 Book your supplement':'📝 നിങ്ങളുടെ വളം ബുക്ക് ചെയ്യൂ','Farmer ID (one booking per ID)':'കർഷക ID (ഒരു IDക്ക് ഒരു ബുക്കിംഗ്)','Land size (acres)':'ഭൂമി എത്ര (ഏക്കർ)','Crop type':'വിളയുടെ തരം','Season':'സീസൺ','Pickup slot':'എടുക്കുന്ന സമയം','🧮 Calculate required quantity':'🧮 എത്ര വേണം കണക്കാക്കൂ','✅ Book & generate QR':'✅ ബുക്ക് ചെയ്ത് QR ഉണ്ടാക്കൂ','📷 Ration pickup point':'📷 റേഷൻ എടുക്കുന്ന സ്ഥലം','Verify QR & give ration':'QR പരിശോധിച്ച് റേഷൻ കൊടുക്കൂ'},
  or:{'📝 Book your supplement':'📝 ଆପଣଙ୍କ ସାର ବୁକ୍ କରନ୍ତୁ','Farmer ID (one booking per ID)':'ଚାଷୀ ID (ଗୋଟିଏ IDରେ ଗୋଟିଏ ବୁକିଂ)','Land size (acres)':'ଜମି କେତେ (ଏକର)','Crop type':'ଫସଲ ପ୍ରକାର','Season':'ଋତୁ','Pickup slot':'ନେବା ସମୟ','🧮 Calculate required quantity':'🧮 କେତେ ଦରକାର ହିସାବ କରନ୍ତୁ','✅ Book & generate QR':'✅ ବୁକ୍ କରି QR ବନାନ୍ତୁ','📷 Ration pickup point':'📷 ରେସନ ନେବା ସ୍ଥାନ','Verify QR & give ration':'QR ଯାଞ୍ଚ କରି ରେସନ ଦିଅନ୍ତୁ'},
  as:{'📝 Book your supplement':'📝 আপোনাৰ সাৰ বুক কৰক','Farmer ID (one booking per ID)':'কৃষক ID (এটা IDত এটা বুকিং)','Land size (acres)':'মাটি কিমান (একৰ)','Crop type':'শস্যৰ প্ৰকাৰ','Season':'ঋতু','Pickup slot':'লোৱাৰ সময়','🧮 Calculate required quantity':'🧮 কিমান লাগিব হিচাপ কৰক','✅ Book & generate QR':'✅ বুক কৰি QR বনাওক','📷 Ration pickup point':'📷 ৰেচন লোৱা ঠাই','Verify QR & give ration':'QR পৰীক্ষা কৰি ৰেচন দিয়ক'},
  ur:{'📝 Book your supplement':'📝 اپنی کھاد بک کریں','Farmer ID (one booking per ID)':'کسان ID (ایک ID پر ایک بکنگ)','Land size (acres)':'زمین کتنی (ایکڑ)','Crop type':'فصل کی قسم','Season':'موسم','Pickup slot':'لینے کا وقت','🧮 Calculate required quantity':'🧮 کتنا چاہیے حساب کریں','✅ Book & generate QR':'✅ بک کریں اور QR بنائیں','📷 Ration pickup point':'📷 راشن لینے کی جگہ','Verify QR & give ration':'QR جانچ کر راشن دیں'}
});
const greetings = { ta:'வணக்கம் விவசாயி நண்பரே! முன்பதிவு, QR, அளவு பற்றி கேளுங்கள்.', te:'నమస్కారం రైతు స్నేహితుడా! బుకింగ్, QR, పరిమాణం గురించి అడగండి.', mr:'नमस्कार शेतकरी मित्रा! बुकिंग, QR, प्रमाणाबद्दल विचारा.', gu:'નમસ્તે ખેડૂત મિત્ર! બુકિંગ, QR, જથ્થા વિશે પૂછો.', pa:'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ਕਿਸਾਨ ਵੀਰ! ਬੁਕਿੰਗ, QR, ਮਾਤਰਾ ਬਾਰੇ ਪੁੱਛੋ.', kn:'ನಮಸ್ಕಾರ ರೈತ ಮಿತ್ರ! ಬುಕಿಂಗ್, QR, ಪ್ರಮಾಣದ ಬಗ್ಗೆ ಕೇಳಿ.', ml:'നമസ്കാരം കർഷക സുഹൃത്തേ! ബുക്കിംഗ്, QR, അളവ് എന്നിവയെക്കുറിച്ച് ചോദിക്കൂ.', or:'ନମସ୍କାର ଚାଷୀ ବନ୍ଧୁ! ବୁକିଂ, QR, ପରିମାଣ ବିଷୟରେ ପଚାରନ୍ତୁ।', as:'নমস্কাৰ কৃষক বন্ধু! বুকিং, QR, পৰিমাণৰ বিষয়ে সোধক।', ur:'السلام علیکم کسان بھائی! بکنگ، QR، مقدار کے بارے میں پوچھیں۔' };
Object.keys(greetings).forEach(code => { chatAnswers[code] = Object.assign({}, chatAnswers.hi, { hello: greetings[code] }); });
const langSelectEl = document.getElementById('langSelect');
[['ta','தமிழ்'],['te','తెలుగు'],['mr','मराठी'],['gu','ગુજરાતી'],['pa','ਪੰਜਾਬੀ'],['kn','ಕನ್ನಡ'],['ml','മലയാളം'],['or','ଓଡ଼ିଆ'],['as','অসমীয়া'],['ur','اردو']].forEach(([value,label]) => { const o=document.createElement('option'); o.value=value; o.textContent=label; langSelectEl.appendChild(o); });

// Voice assistant - speak question and listen to answer
const speechLang = { en:'en-IN', hi:'hi-IN', bn:'bn-IN', hinglish:'hi-IN', ta:'ta-IN', te:'te-IN', mr:'mr-IN', gu:'gu-IN', pa:'pa-IN', kn:'kn-IN', ml:'ml-IN', or:'or-IN', as:'as-IN', ur:'ur-IN' };
let speakerOn = false;
const micBtn = document.createElement('button'); micBtn.type='button'; micBtn.textContent='🎤'; micBtn.title='Speak your question';
const speakerBtn = document.createElement('button'); speakerBtn.type='button'; speakerBtn.textContent='🔇'; speakerBtn.title='Listen to answer'; speakerBtn.style.cssText='float:right;background:rgba(255,255,255,.25);border:none;border-radius:50%;width:36px;height:36px;cursor:pointer;font-size:1rem;';
document.querySelector('.chat-head').appendChild(speakerBtn);
document.getElementById('chatForm').insertBefore(micBtn, document.getElementById('chatInput'));
function speakText(text) {
  if (!('speechSynthesis' in window)) { addChat('Sorry, voice is not supported in this browser. Please read the answer.','bot'); return; }
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = speechLang[currentLang] || 'en-IN'; utterance.rate = 0.95;
  speechSynthesis.speak(utterance);
}
speakerBtn.addEventListener('click', () => {
  speakerOn = !speakerOn; speakerBtn.textContent = speakerOn ? '🔊' : '🔇';
  if (speakerOn) {
    const bots = document.querySelectorAll('.chat-msg.bot');
    speakText(bots.length ? bots[bots.length-1].textContent : chatAnswers[currentLang].hello);
  } else if ('speechSynthesis' in window) speechSynthesis.cancel();
});
// speak new bot answers when speaker is on
new MutationObserver(mutations => {
  if (!speakerOn) return;
  mutations.forEach(m => m.addedNodes.forEach(node => { if (node.classList && node.classList.contains('bot')) speakText(node.textContent); }));
}).observe(document.getElementById('chatBody'), { childList:true });
micBtn.addEventListener('click', () => {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) { addChat('Sorry, voice input is not supported in this browser. Please type your question. / इस ब्राउज़र में आवाज़ से पूछना उपलब्ध नहीं है।','bot'); return; }
  const recognition = new Recognition();
  recognition.lang = speechLang[currentLang] || 'en-IN';
  recognition.interimResults = false;
  micBtn.textContent = '🔴';
  recognition.onresult = event => {
    const spoken = event.results[0][0].transcript;
    document.getElementById('chatInput').value = spoken;
    document.getElementById('chatForm').requestSubmit();
  };
  recognition.onerror = () => addChat('Could not hear clearly. Please try again or type your question.','bot');
  recognition.onend = () => { micBtn.textContent = '🎤'; };
  recognition.start();
});
