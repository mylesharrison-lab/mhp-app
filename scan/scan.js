// Barcode scanner for the MH Performance app (28 Dec 2026). Runs on the logo page, because the camera and the food look-up are proven here.
// The app asks for a scan and gets back one packet's details. Nothing is stored here and no client details are sent anywhere.
window.MhpScan = (function () {
  var BASE = document.currentScript.src.replace(/[^\/]*$/, ''), FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];
  var reader = null, stream = null, on = false, last = '', box = null, done = null, cv = document.createElement('canvas'), run = 0;

  function lib() { return new Promise(function (ok, no) { if (window.ZXingWASM) return ok(); var s = document.createElement('script'); s.src = BASE + 'reader.js'; s.onload = ok; s.onerror = function () { s.remove(); no(new Error('reader')); }; document.head.appendChild(s); }); }
  function warm() {
    if (reader) return reader;
    reader = (async function () {
      if ('BarcodeDetector' in window) {
        try {
          var have = await BarcodeDetector.getSupportedFormats();
          if (have.indexOf('ean_13') >= 0) { var d = new BarcodeDetector({ formats: FORMATS.filter(function (f) { return have.indexOf(f) >= 0; }) }); return async function (c) { var r = await d.detect(c); return r[0] && r[0].rawValue; }; }
        } catch (e) {}
      }
      await lib(); await ZXingWASM.prepareZXingModule({ overrides: { locateFile: function (p) { return p.slice(-5) === '.wasm' ? BASE + 'reader.wasm' : p; } }, fireImmediately: true });
      // The library's own light and dark split misreads blurry barcodes as other valid numbers (7 in 240), so split it here, two ways, and only trust a match.
      var one = async function (d, div) { var r = await ZXingWASM.readBarcodes(split(d, div), { formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE'], tryHarder: true, maxNumberOfSymbols: 1, binarizer: 'FixedThreshold' }); return r[0] && r[0].text || ''; };
      return async function (c, x) { var d = x.getImageData(0, 0, c.width, c.height), r = await one(d, 5); return r && r === await one(d, 14) ? r : ''; };
    })();
    reader.catch(function () { reader = null; });   // no signal: try again next time
    return reader;
  }
  // each pixel against the halfway point between the lightest and darkest near it, so shadows don't matter
  function split(d, div) {
    var w = d.width, h = d.height, p = d.data, B = Math.round(w / div), H = Math.max(8, Math.round(h / 12)), nx = Math.ceil(w / B), ny = Math.ceil(h / H), lo = new Float32Array(nx * ny).fill(255), hi = new Float32Array(nx * ny), y, x, q, v;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { q = (y / H | 0) * nx + (x / B | 0); v = p[(y * w + x) * 4 + 1]; if (v < lo[q]) lo[q] = v; if (v > hi[q]) hi[q] = v; }
    var m = lo.map(function (l, i) { return (l + hi[i]) / 2; }), o = new ImageData(w, h), u = o.data;
    for (y = 0; y < h; y++) { var r = Math.min(ny - 1, y / H | 0) * nx; for (x = 0; x < w; x++) { var f = x / B - .5, a = Math.max(0, Math.floor(f)), b = Math.min(nx - 1, a + 1), t = Math.min(1, Math.max(0, f - a)), i = (y * w + x) * 4; u[i] = u[i + 1] = u[i + 2] = 127 + (p[i + 1] - m[r + a] * (1 - t) - m[r + b] * t) * 4; u[i + 3] = 255; } }
    return o;
  }
  function clean(s) { s = String(s || '').replace(/\D/g, ''); return s.length === 12 ? '0' + s : s; }
  function good(s) {   // the last digit of a barcode checks the rest
    if ([8, 13].indexOf(s.length) < 0) return false;
    var n = 0; for (var i = 0; i < s.length - 1; i++) n += +s[s.length - 2 - i] * (i % 2 ? 1 : 3);
    return (10 - n % 10) % 10 === +s[s.length - 1];
  }

  var CSS = '#mhpscan{position:fixed;inset:0;z-index:5;background:#0B0B0C;color:#fff;font:17px/1.4 -apple-system,system-ui,sans-serif;display:flex;flex-direction:column;padding:max(16px,env(safe-area-inset-top)) 18px max(18px,env(safe-area-inset-bottom));box-sizing:border-box;overflow:auto}#mhpscan *{box-sizing:border-box}#mhpscan .t{display:flex;align-items:center;justify-content:space-between;gap:12px}#mhpscan h1{font-size:22px;margin:0}#mhpscan button{font:inherit;font-weight:700;border:0;border-radius:24px;min-height:48px;padding:0 20px;background:#26272B;color:#fff;cursor:pointer}#mhpscan .cam{position:relative;border-radius:24px;overflow:hidden;background:#1B1C20;aspect-ratio:4/3;margin:18px auto 14px;width:100%;max-width:520px;flex:none}#mhpscan video{width:100%;height:100%;object-fit:cover;display:block}#mhpscan .cam i{position:absolute;left:8%;right:8%;top:32%;bottom:32%;border:3px solid #fff;border-radius:16px;box-shadow:0 0 0 999px rgba(0,0,0,.4)}#mhpscan p{margin:0 0 18px;text-align:center;color:#D5D8DF;min-height:24px}#mhpscan form{margin:14px auto 0;width:100%;max-width:520px}#mhpscan label{display:block;color:#B8BCC6;font-size:15px;margin-bottom:8px}#mhpscan form div{display:flex;gap:8px}#mhpscan input{flex:1;min-width:0;font:inherit;font-size:18px;height:50px;padding:0 16px;border:0;border-radius:16px;background:#fff;color:#0B0B0C}#mhpscan form button{background:#1F5EDC}#mhpscan button:focus-visible,#mhpscan input:focus-visible{outline:3px solid #7FA6F5;outline-offset:2px}';
  function say(t) { if (box) box.querySelector('p').textContent = t; }
  function open(cb) {
    if (box) return; done = cb; run++;
    if (!document.getElementById('mhpscancss')) { var st = document.createElement('style'); st.id = 'mhpscancss'; st.textContent = CSS; document.head.appendChild(st); }
    box = document.createElement('div'); box.id = 'mhpscan'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Scan a barcode');
    box.innerHTML = '<div class="t"><h1>Scan a barcode</h1><button type="button">Cancel</button></div><div class="cam"><video playsinline muted autoplay></video><i></i></div><p role="status">Opening the camera...</p><form><label for="mhpnum">Or type the number under the barcode</label><div><input id="mhpnum" inputmode="numeric" autocomplete="off" maxlength="14"><button>Find</button></div></form>';
    box.querySelector('button').onclick = function () { finish(null); };
    box.onkeydown = function (e) { if (e.key === 'Escape') finish(null); };
    box.querySelector('form').onsubmit = function (e) { e.preventDefault(); var c = clean(box.querySelector('input').value); if (!good(c)) return say('That number is not right. Check each digit.'); found(c); };
    document.body.appendChild(box); box.querySelector('button').focus(); camera(run);
  }
  function off() { on = false; if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
  function finish(r) { var f = done; run++; off(); if (box) box.remove(); box = null; done = null; if (f) f(r); }
  async function camera(id) {
    try {
      var s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
      if (id !== run) return s.getTracks().forEach(function (t) { t.stop(); });   // closed while the phone was asking
      stream = s; var v = box.querySelector('video'); v.srcObject = s; await v.play();
    } catch (e) { if (id === run) { off(); box.querySelector('.cam').hidden = true; box.querySelector('.cam').style.display = 'none'; say(e && e.name === 'NotAllowedError' ? 'The camera is switched off for this app. Type the number instead.' : 'The camera did not open. Type the number instead.'); } return; }
    try { var read = await warm(); } catch (e) { if (id === run) say('The scanner did not load. Check your signal, or type the number.'); return; }
    if (id !== run) return; say('Point it at the barcode, about a hand\'s length away.'); last = ''; on = true; loop(read, id);
  }
  async function loop(read, id) {
    if (!on || id !== run) return;
    var v = box.querySelector('video'), w = v.videoWidth, h = v.videoHeight;
    if (w && h) {   // only the middle: quicker, and it ignores the barcode next door
      var side = Math.min(w, h * 4 / 3), sw = side * .9, sh = side * .75 * .5, k = Math.min(1, 1152 / sw); cv.width = Math.round(sw * k); cv.height = Math.round(sh * k);
      var x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(v, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, cv.width, cv.height);
      var c = ''; try { c = clean(await read(cv, x)); } catch (e) {}
      if (!on || id !== run) return;
      if (good(c)) { if (c === last) return found(c); last = c; }   // two matching reads, so a blurry misread can't get through
    }
    setTimeout(function () { loop(read, id); }, 40);
  }
  async function found(code) {
    var id = run; off(); if (navigator.vibrate) try { navigator.vibrate(40); } catch (e) {} say('Got it. Looking it up...'); box.querySelector('form button').disabled = true;
    var r = await look(code); if (id === run) finish(r);
  }
  function num(v) { return typeof v === 'number' && isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : ''; }
  async function look(code) {
    var out = { code: code, state: 'missing', name: '', k: '', p: '', c: '', f: '', serving: '' }, ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 8000);
    try {
      var r = await fetch('https://world.openfoodfacts.org/api/v2/product/' + code + '.json?fields=product_name,brands,serving_quantity,nutriments', { signal: ctl.signal });
      if (r.status !== 404 && !r.ok) throw new Error('busy');
      var d = await r.json(), p = d && d.status === 1 && d.product;
      if (p) {
        var n = p.nutriments || {}, b = String(p.brands || '').split(',')[0].trim(), m = String(p.product_name || '').trim();
        out.name = (b && m.toLowerCase().indexOf(b.toLowerCase()) < 0 ? b + ' ' + m : m).trim().slice(0, 60); out.k = num(n['energy-kcal_100g']); out.p = num(n.proteins_100g); out.c = num(n.carbohydrates_100g); out.f = num(n.fat_100g); out.serving = num(Number(p.serving_quantity)) || '';
        out.state = [out.k, out.p, out.c, out.f].indexOf('') < 0 ? 'found' : 'part';
      }
    } catch (e) { out.state = 'error'; }
    clearTimeout(t); return out;
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden && stream) finish(null); });   // never leave the camera on
  return { open: open, warm: warm, _good: good };
})();
