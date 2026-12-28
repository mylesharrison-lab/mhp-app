// Turns lock screen alerts on or off for this phone (28 Dec 2026). The app asks; this page does it, because the phone only trusts the page behind the icon.
window.MhpAlerts = (function () {
  var KEY = 'BJTqV-s9uduOHXUQpE19kFW_APlDVKoRo3IvtJTcSwuaSpIfOAexBKaY9Ij-DEw9IZmZR-VGr_xSlVo_KrYI_xc';   // the public half: safe to be here
  var ROOT = new URL('../', document.currentScript.src).href, box = null;
  function bytes(s) { return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), function (c) { return c.charCodeAt(0); }); }
  function reg() { return navigator.serviceWorker.getRegistration(ROOT).then(function (r) { return r && r.scope === ROOT ? r : null; }); }
  async function state() {
    var app = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
    if (!('PushManager' in window && 'serviceWorker' in navigator && 'Notification' in window)) return { s: /iPhone|iPad/.test(navigator.userAgent) ? (app ? 'old' : 'tab') : 'no' };
    if (Notification.permission === 'denied') return { s: 'denied' };
    var r = await reg(), sub = r && Notification.permission === 'granted' ? await r.pushManager.getSubscription() : null;
    return sub ? { s: 'on', sub: sub.toJSON() } : { s: 'ask' };
  }
  async function turnOn() {
    if (await Notification.requestPermission() !== 'granted') return { s: Notification.permission === 'denied' ? 'denied' : 'ask' };
    var r = await navigator.serviceWorker.register(ROOT + 'sw.js'); if (!r.active) await navigator.serviceWorker.ready;
    var sub = await r.pushManager.getSubscription() || await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(KEY) });
    return { s: 'on', sub: sub.toJSON() };
  }
  async function off() { var r = await reg(), sub = r && await r.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); return state(); }
  // The tap has to land on this page, not in the app inside it, or an iPhone won't ask.
  function ask(cb) {
    if (box) return; box = document.createElement('div');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Turn on alerts');
    box.style.cssText = 'position:fixed;inset:0;z-index:5;background:rgba(6,8,14,.72);display:flex;align-items:flex-end;justify-content:center;font:17px/1.45 -apple-system,system-ui,sans-serif';
    var B = 'font:inherit;font-weight:700;border:0;border-radius:26px;min-height:52px;width:100%;margin-top:10px;';
    box.innerHTML = '<div style="background:#fff;color:#0B0B0C;border-radius:28px 28px 0 0;padding:26px 22px max(22px,env(safe-area-inset-bottom));width:100%;max-width:520px;box-sizing:border-box"><div style="font-size:22px;font-weight:800">Turn on alerts</div><p role="status" style="margin:8px 0 14px;color:#4A4F5C">Your phone will ask next. Tap Allow.</p><button type="button" style="' + B + 'background:#1F5EDC;color:#fff">Continue</button><button type="button" style="' + B + 'background:#EEF0F5;color:#0B0B0C">Not now</button></div>';
    var b = box.querySelectorAll('button'), end = function (r) { if (!box) return; box.remove(); box = null; cb(r); };
    b[0].onclick = function () { b[0].disabled = true; box.querySelector('p').textContent = 'Setting up...'; turnOn().then(end, function (e) { end({ s: 'fail', m: String(e && e.message || e).slice(0, 120) }); }); };
    b[1].onclick = function () { end({ s: 'ask' }); };
    box.onkeydown = function (e) { if (e.key === 'Escape') end({ s: 'ask' }); };
    document.body.appendChild(box); b[0].focus();
  }
  return { state: state, ask: ask, off: off };
})();
