'use strict';
/* GiksDNS subscriber portal — simple IP registration + setup guides. No external assets. */
const I18N = {
fa: {
  title:'ثبت آی‌پی و آموزش اتصال', sub:'اینجا آی‌پی خودتان را ثبت می‌کنید تا DNS برایتان کار کند.',
  username:'نام کاربری', password:'رمز عبور', login:'ورود', signing_in:'در حال ورود…', logout:'خروج',
  your_ip:'آی‌پی فعلی شما', registered:'ثبت شده ✅', not_registered:'ثبت نشده ❌',
  register_btn:'ثبت آی‌پی من', registering:'در حال ثبت…', registered_ok:'آی‌پی شما ثبت شد ✅ حالا DNS را روی دستگاهتان بگذارید.',
  your_ips:'آی‌پی‌های ثبت‌شده شما', no_ips:'هنوز هیچ آی‌پی ثبت نکرده‌اید.', remove:'حذف',
  dns_title:'آدرس‌های DNS شما', dns_ip:'آی‌پی DNS', doh:'DNS مرورگر (DoH)', dot:'DNS خصوصی اندروید (DoT)',
  copy:'کپی', copied:'کپی شد.', copy_failed:'کپی نشد؛ دستی کپی کنید.',
  account:'حساب شما', expires:'پایان اشتراک', never:'بدون انقضا', max_ips:'حداکثر آی‌پی مجاز',
  used_ips:'آی‌پی استفاده‌شده', guides:'آموزش اتصال قدم‌به‌قدم',
  test_btn:'بررسی وضعیت من', testing:'در حال بررسی…',
  test_ok:'همه‌چیز درست است؛ آی‌پی شما ثبت شده و DNS جواب می‌دهد ✅',
  test_not_registered:'آی‌پی فعلی شما ثبت نشده است؛ اول دکمه «ثبت آی‌پی من» را بزنید.',
  recent:'آخرین درخواست‌های شما', no_recent:'هنوز درخواستی از شما دیده نشده؛ DNS را روی دستگاه بگذارید و یک سایت باز کنید.',
  err_login:'نام کاربری یا رمز اشتباه است. دوباره بررسی کنید.',
  err_max_ips:'به سقف آی‌پی مجاز رسیده‌اید؛ یکی از آی‌پی‌های قبلی را حذف کنید یا با مدیر تماس بگیرید.',
  err_bound:'این آی‌پی قبلاً برای یک حساب دیگر ثبت شده است؛ با مدیر تماس بگیرید.',
  err_expired:'اشتراک شما تمام شده است؛ با مدیر تماس بگیرید.',
  err_disabled:'حساب شما غیرفعال است؛ با مدیر تماس بگیرید.',
  err_network:'اتصال به سرور برقرار نشد؛ اینترنتتان را بررسی کنید و دوباره تلاش کنید.',
  err_generic:'یک مشکلی پیش آمد؛ دوباره تلاش کنید.',
  smart_note:'بعضی سایت‌ها و بازی‌های انتخابی از مسیر سرور ما رد می‌شوند تا بهتر باز شوند.',
  public_note:'حالت عمومی روشن است؛ حتی بدون ثبت آی‌پی هم DNS کار می‌کند، ولی ثبت کردن ضرری ندارد.',
  help_register:'با این دکمه آی‌پی فعلی اینترنت شما ثبت می‌شود تا سرور شما را بشناسد و جواب بدهد. اگر آی‌پی‌تان عوض شد، دوباره همین دکمه را بزنید.',
  help_dns:'این آدرس را در تنظیمات DNS دستگاهتان وارد کنید؛ آموزش هر دستگاه پایین همین صفحه هست.',
  usage:'مصرف شما', usage_today:'درخواست‌های امروز', usage_week:'۷ روز گذشته',
  usage_blocked:'تبلیغ مسدودشده', usage_top:'پرتکرارترین دامنه‌ها', usage_none:'هنوز مصرفی ثبت نشده است.',
  help_usage:'چند بار از DNS استفاده کرده‌اید و چند تبلیغ برایتان مسدود شده است.',
  tabs:{windows:'ویندوز',android:'اندروید',ios:'آیفون',ps:'پلی‌استیشن',xbox:'ایکس‌باکس',router:'مودم'},
},
en: {
  title:'Register your IP & setup guide', sub:'Register your IP here so the DNS works for you.',
  username:'Username', password:'Password', login:'Sign in', signing_in:'Signing in…', logout:'Log out',
  your_ip:'Your current IP', registered:'Registered ✅', not_registered:'Not registered ❌',
  register_btn:'Register my IP', registering:'Registering…', registered_ok:'Your IP is registered ✅ Now set the DNS on your device.',
  your_ips:'Your registered IPs', no_ips:'You have not registered any IP yet.', remove:'Remove',
  dns_title:'Your DNS addresses', dns_ip:'DNS IP', doh:'Browser DNS (DoH)', dot:'Android Private DNS (DoT)',
  copy:'Copy', copied:'Copied.', copy_failed:'Copy failed — copy it manually.',
  account:'Your account', expires:'Subscription ends', never:'No expiry', max_ips:'Max allowed IPs',
  used_ips:'IPs used', guides:'Step-by-step setup guides',
  test_btn:'Check my status', testing:'Checking…',
  test_ok:'All good — your IP is registered and DNS is answering ✅',
  test_not_registered:'Your current IP is not registered yet — tap “Register my IP” first.',
  recent:'Your latest requests', no_recent:'No requests seen yet — set the DNS on your device and open a website.',
  err_login:'Wrong username or password. Please check and try again.',
  err_max_ips:'You reached your IP limit — remove an old IP or contact the admin.',
  err_bound:'This IP is already registered to another account — contact the admin.',
  err_expired:'Your subscription has ended — contact the admin.',
  err_disabled:'Your account is disabled — contact the admin.',
  err_network:'Could not reach the server — check your internet and try again.',
  err_generic:'Something went wrong — please try again.',
  smart_note:'Some chosen sites and games route through our server so they open better.',
  public_note:'Public mode is on; DNS works even without registering, but registering does no harm.',
  help_register:'This registers your current internet IP so the server recognizes you. If your IP changes, tap it again.',
  help_dns:'Enter this address in your device DNS settings; guides for each device are below.',
  usage:'Your usage', usage_today:'Requests today', usage_week:'Last 7 days',
  usage_blocked:'Ads blocked', usage_top:'Top domains', usage_none:'No usage recorded yet.',
  help_usage:'How often you used the DNS and how many ads were blocked for you.',
  tabs:{windows:'Windows',android:'Android',ios:'iPhone',ps:'PlayStation',xbox:'Xbox',router:'Router'},
}};
const GUIDES = {
fa: {
windows:['دکمه <b>Start</b> را بزنید و بنویسید <b>Settings</b> و بازش کنید.','به <b>Network &amp; internet</b> بروید و روی اتصال فعلی (Wi-Fi یا Ethernet) بزنید.','گزینه <b>DNS server assignment</b> را پیدا کنید و <b>Edit</b> را بزنید.','حالت را روی <b>Manual</b> بگذارید، <b>IPv4</b> را روشن کنید.','در کادر <b>Preferred DNS</b> آی‌پی DNS بالای صفحه را وارد کنید و <b>Save</b> بزنید.','یک سایت باز کنید؛ اگر باز شد یعنی درست شده است.'],
android:['<b>تنظیمات</b> گوشی را باز کنید.','به <b>شبکه و اینترنت ← DNS خصوصی</b> بروید.','گزینه <b>نام میزبان ارائه‌دهنده DNS خصوصی</b> را انتخاب کنید.','آدرس <b>DoT</b> بالای صفحه را وارد کنید و ذخیره کنید.','اگر این گزینه را ندارید: روی وای‌فای نگه دارید ← <b>تغییر شبکه ← پیشرفته ← تنظیمات IP: ثابت</b> و در کادر DNS آی‌پی DNS را بگذارید.'],
ios:['<b>Settings</b> را باز کنید و به <b>Wi-Fi</b> بروید.','کنار اسم وای‌فای روی علامت <b>(i)</b> بزنید.','پایین بیایید و <b>Configure DNS</b> را بزنید.','حالت <b>Manual</b> را انتخاب کنید و DNSهای قبلی را حذف کنید.','<b>Add Server</b> را بزنید و آی‌پی DNS بالای صفحه را وارد کنید، بعد <b>Save</b>.'],
ps:['در پلی‌استیشن به <b>Settings ← Network ← Settings ← Set Up Internet Connection</b> بروید.','اتصال خودتان (Wi-Fi یا کابل) را انتخاب کنید و <b>Custom</b> را بزنید.','آی‌پی را <b>Automatic</b> و DHCP را <b>Do Not Specify</b> بگذارید.','در مرحله DNS گزینه <b>Manual</b> را انتخاب کنید.','در <b>Primary DNS</b> آی‌پی DNS بالای صفحه را وارد کنید و بقیه را <b>Automatic / Do Not Use</b> بگذارید.','تست اتصال را اجرا کنید؛ موفق بود یعنی تمام است.'],
xbox:['دکمه <b>Xbox</b> روی دسته را بزنید و به <b>Settings ← General ← Network settings</b> بروید.','<b>Advanced settings ← DNS settings ← Manual</b> را انتخاب کنید.','در <b>Primary IPv4 DNS</b> آی‌پی DNS بالای صفحه را وارد کنید.','ذخیره کنید و <b>Test network connection</b> را اجرا کنید.'],
router:['با مرورگر وارد صفحه مودم شوید؛ معمولاً آدرسش <b>192.168.1.1</b> است.','نام کاربری و رمز مودم را وارد کنید (روی برچسب مودم نوشته شده).','در بخش <b>LAN / DHCP</b> گزینه <b>DNS Server</b> را پیدا کنید.','آی‌پی DNS بالای صفحه را وارد و ذخیره کنید.','مودم را یک بار خاموش و روشن کنید تا همه دستگاه‌های خانه DNS جدید را بگیرند.'],
},
en: {
windows:['Press <b>Start</b>, type <b>Settings</b> and open it.','Go to <b>Network &amp; internet</b> and open your current connection (Wi-Fi or Ethernet).','Find <b>DNS server assignment</b> and click <b>Edit</b>.','Choose <b>Manual</b> and turn <b>IPv4</b> on.','In <b>Preferred DNS</b> enter the DNS IP above and click <b>Save</b>.','Open a website — if it loads, you are done.'],
android:['Open phone <b>Settings</b>.','Go to <b>Network &amp; internet → Private DNS</b>.','Choose <b>Private DNS provider hostname</b>.','Enter the <b>DoT</b> address above and save.','No such option? Long-press your Wi-Fi → <b>Modify network → Advanced → IP settings: Static</b> and put the DNS IP in the DNS field.'],
ios:['Open <b>Settings → Wi-Fi</b>.','Tap the <b>(i)</b> next to your Wi-Fi name.','Scroll down and tap <b>Configure DNS</b>.','Choose <b>Manual</b> and remove old DNS servers.','Tap <b>Add Server</b>, enter the DNS IP above, then <b>Save</b>.'],
ps:['On PlayStation go to <b>Settings → Network → Settings → Set Up Internet Connection</b>.','Pick your connection (Wi-Fi or cable) and choose <b>Custom</b>.','IP = <b>Automatic</b>, DHCP = <b>Do Not Specify</b>.','At the DNS step choose <b>Manual</b>.','In <b>Primary DNS</b> enter the DNS IP above; leave the rest <b>Automatic / Do Not Use</b>.','Run the connection test — success means done.'],
xbox:['Press the <b>Xbox</b> button and go to <b>Settings → General → Network settings</b>.','Choose <b>Advanced settings → DNS settings → Manual</b>.','In <b>Primary IPv4 DNS</b> enter the DNS IP above.','Save and run <b>Test network connection</b>.'],
router:['Open your router page in a browser — usually <b>192.168.1.1</b>.','Sign in with the router username/password (on its sticker).','In <b>LAN / DHCP</b> find <b>DNS Server</b>.','Enter the DNS IP above and save.','Restart the router once so every home device picks up the new DNS.'],
}};
let lang = 'fa';
try { lang = localStorage.getItem('giksdns_lang') === 'en' ? 'en' : 'fa'; } catch (e) { /* ignore */ }
const t = (k) => I18N[lang][k] || I18N.en[k] || k;
const esc = (v) => String(v == null ? '' : v).replace(/&/g,'&amp;').replace(/</g,'&lt;')
  .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
let me = null, guideTab = 'windows', usage = null;
const num = (v) => (v == null || isNaN(Number(v)) ? '—' : Number(v).toLocaleString(lang === 'fa' ? 'fa-IR' : 'en-US'));
function usageCard() {
  if (!usage) return '';
  const today = usage.today || {};
  const week = usage.last_7_days || usage.week || usage.last7days || {};
  const top = usage.top_domains || usage.top || [];
  const stat = (label, val) => '<div class="usage-stat"><b>' + num(val) + '</b><span>' + esc(label) + '</span></div>';
  return '<div class="card usage-card"><h2>' + esc(t('usage')) + helpBtn('help_usage') + '</h2>' +
    '<div class="usage-grid">' +
    stat(t('usage_today'), today.queries != null ? today.queries : today.count) +
    stat(t('usage_week'), week.queries != null ? week.queries : week.count) +
    stat(t('usage_blocked'), (today.blocked || 0) + (week.blocked && week !== today ? 0 : 0) || today.blocked) +
    '</div>' +
    (top.length
      ? '<h3 class="usage-top-title">' + esc(t('usage_top')) + '</h3>' + top.slice(0, 5).map((r) => {
          const name = r.qname || r.domain || r.name || r;
          const count = r.count != null ? r.count : r.queries;
          const max = Math.max.apply(null, top.map((x) => Number(x.count != null ? x.count : x.queries) || 0).concat([1]));
          return '<div class="usage-row"><span class="mono">' + esc(name) + '</span>' +
            '<span class="usage-track"><span class="usage-bar" style="width:' +
            Math.max(3, (Number(count) || 0) / max * 100) + '%"></span></span><b>' + num(count) + '</b></div>';
        }).join('')
      : '<p class="muted small">' + esc(t('usage_none')) + '</p>') + '</div>';
}
function toast(msg, kind) {
  const el = document.createElement('div');
  el.className = 'toast' + (kind ? ' ' + kind : '');
  el.innerHTML = '<span class="toast-msg"></span><span class="toast-bar"></span>';
  el.querySelector('.toast-msg').textContent = msg;
  document.getElementById('toast-root').appendChild(el);
  setTimeout(() => { el.classList.add('leaving'); setTimeout(() => el.remove(), 300); }, 4500);
}
const svgIc = (paths) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast(t('copied')); }
  catch (e) {
    const ta = document.createElement('textarea'); ta.value = text;
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast(t('copied')); }
    catch (e2) { toast(t('copy_failed'), 'error'); }
    ta.remove();
  }
}
class ApiError extends Error { constructor(code, status) { super(code); this.code = code; this.status = status; } }
async function api(path, opts) {
  opts = opts || {};
  const method = opts.method || 'GET';
  const attempt = async () => {
    const headers = {}; let body;
    if (opts.body !== undefined) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(opts.body); }
    let res;
    try { res = await fetch(path, { method, headers, body, credentials: 'same-origin' }); }
    catch (e) { throw new ApiError('network', 0); }
    let data = null;
    const text = await res.text();
    if (text) { try { data = JSON.parse(text); } catch (e) { data = null; } }
    return { res, data };
  };
  let out;
  try { out = await attempt(); }
  catch (e) {
    if (method === 'GET' && e.code === 'network') {
      await new Promise((r) => setTimeout(r, 450));
      out = await attempt();
    } else throw e;
  }
  if (method === 'GET' && out.res.status === 501) {
    await new Promise((r) => setTimeout(r, 450));
    out = await attempt();
  }
  if (!out.res.ok) throw new ApiError((out.data && out.data.error && out.data.error.code) || ('http_' + out.res.status), out.res.status);
  return out.data;
}
function plainError(e, context) {
  if (!e) return t('err_generic');
  if (e.code === 'network') return t('err_network');
  if (e.status === 409 || /bound|another|conflict/i.test(e.code)) return t('err_bound');
  if (/max|limit/i.test(e.code)) return t('err_max_ips');
  if (/expired/i.test(e.code)) return t('err_expired');
  if (/disabled|inactive/i.test(e.code)) return t('err_disabled');
  if (context === 'login' && (e.status === 401 || e.status === 403)) return t('err_login');
  return t('err_generic');
}
const logo = () => '<div class="logo"><span class="logo-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z"/></svg></span>Giks<span>DNS</span></div>';
const helpBtn = (key) => '<button type="button" class="help-btn" data-help="' + esc(key) + '" aria-label="?">?</button>';
let tipEl = null;
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('.help-btn');
  if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'help-tip'; document.body.appendChild(tipEl); }
  if (b) {
    e.preventDefault();
    tipEl.textContent = t(b.dataset.help);
    tipEl.classList.add('show');
    const r = b.getBoundingClientRect();
    const w = Math.min(280, window.innerWidth - 24);
    tipEl.style.width = w + 'px';
    tipEl.style.left = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 12)) + 'px';
    tipEl.style.top = (r.bottom + 10) + 'px';
  } else tipEl.classList.remove('show');
});
function shell(inner) {
  try { document.documentElement.dataset.accent = localStorage.getItem('giksdns_accent') || 'blurple'; } catch (e) { /* ignore */ }
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
  document.title = 'GiksDNS — ' + t('title');
  document.getElementById('root').innerHTML =
    '<div class="wrap"><div class="top">' + logo() + '<span class="spacer"></span>' +
    '<button type="button" class="btn sm" id="theme-btn" aria-label="theme">' +
    (document.documentElement.dataset.theme === 'light' ? '🌙' : '☀️') + '</button>' +
    '<button type="button" class="btn sm" id="lang-btn">' + (lang === 'fa' ? 'English' : 'فارسی') + '</button>' +
    (me ? '<button type="button" class="btn sm" id="logout-btn">' + esc(t('logout')) + '</button>' : '') +
    '</div>' + inner + '</div>';
  document.getElementById('theme-btn').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('giksdns_theme', next); } catch (e) { /* ignore */ }
    if (me) renderMe(); else renderLogin();
  });
  document.getElementById('lang-btn').addEventListener('click', () => {
    lang = lang === 'fa' ? 'en' : 'fa';
    try { localStorage.setItem('giksdns_lang', lang); } catch (e) { /* ignore */ }
    if (me) renderMe(); else renderLogin();
  });
  const lo = document.getElementById('logout-btn');
  if (lo) lo.addEventListener('click', async () => {
    try { await api('/api/v1/portal/logout', { method: 'POST', body: {} }); } catch (e) { /* ignore */ }
    me = null; renderLogin();
  });
}
function renderLogin(errorMsg) {
  shell('<div class="card"><h2>' + esc(t('title')) + '</h2><p class="muted">' + esc(t('sub')) + '</p>' +
    '<div class="error' + (errorMsg ? ' show' : '') + '">' + esc(errorMsg || '') + '</div>' +
    '<form id="login-form"><div class="field"><label>' + esc(t('username')) + '</label>' +
    '<span class="input-icon">' + svgIc('<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20c1-3.6 4-5.4 7.5-5.4s6.5 1.8 7.5 5.4"/>') +
    '<input class="input" name="username" autocomplete="username" required dir="ltr" placeholder="username"></span></div>' +
    '<div class="field"><label>' + esc(t('password')) + '</label>' +
    '<span class="input-icon">' + svgIc('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>') +
    '<input class="input" name="password" type="password" autocomplete="current-password" required dir="ltr" placeholder="••••••••"></span></div>' +
    '<button type="submit" class="btn primary big" id="login-btn">' + esc(t('login')) + '</button></form></div>');
  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target, btn = document.getElementById('login-btn');
    if (btn.disabled) return;
    btn.disabled = true; btn.textContent = t('signing_in');
    try {
      await api('/api/v1/portal/login', { method: 'POST',
        body: { username: f.username.value.trim(), password: f.password.value } });
      await loadMe();
    } catch (err) { renderLogin(plainError(err, 'login')); }
  });
}
const ipText = (x) => (typeof x === 'string' ? x : (x.ip || x.address || ''));
const ipId = (x) => (typeof x === 'string' ? x : (x.id != null ? x.id : ipText(x)));
function fmtExpiry(v) {
  if (!v) return t('never');
  const d = new Date(typeof v === 'number' && v < 1e12 ? v * 1000 : v);
  return isNaN(d) ? String(v) : d.toLocaleDateString(lang === 'fa' ? 'fa-IR' : 'en-US');
}
function renderMe() {
  const sub = me.subscriber || {};
  const dns = me.dns || {};
  const ips = me.ips || sub.ips || [];
  const addr = (label, value) => value
    ? '<div class="addr"><span class="k">' + esc(label) + '</span><span class="v">' + esc(value) + '</span>' +
      '<button type="button" class="btn sm" data-copy="' + esc(value) + '">' + esc(t('copy')) + '</button></div>' : '';
  const tabs = Object.keys(I18N[lang].tabs).map((k) =>
    '<button type="button" class="tab' + (guideTab === k ? ' active' : '') + '" data-guide="' + k + '">' +
    esc(I18N[lang].tabs[k]) + '</button>').join('');
  shell(
    '<div class="card status-card ' + (me.ip_registered ? 'is-ok' : 'is-bad') + '"><div class="status-ring"><div class="status-icon">' + (me.ip_registered ? '✅' : '❌') + '</div></div>' +
    '<div class="muted">' + esc(t('your_ip')) + '</div>' +
    '<div class="status-ip">' + esc(me.current_ip || '—') + '</div>' +
    '<span class="badge ' + (me.ip_registered ? 'ok' : 'bad') + '">' +
    esc(me.ip_registered ? t('registered') : t('not_registered')) + '</span>' +
    (me.access_mode === 'public' ? '<p class="small muted">' + esc(t('public_note')) + '</p>' : '') +
    '<div style="margin-top:1.1rem;display:flex;align-items:center;gap:.4rem"><button type="button" class="btn primary big" id="register-btn" style="flex:1">' +
    esc(t('register_btn')) + '</button>' + helpBtn('help_register') + '</div></div>' +
    usageCard() +
    '<div class="card"><h2>' + esc(t('dns_title')) + helpBtn('help_dns') + '</h2>' +
    addr(t('dns_ip'), dns.ipv4 || dns.ip) + addr(t('doh'), dns.doh_url) + addr(t('dot'), dns.dot_host) +
    (me.smartdns_enabled ? '<p class="small muted">' + esc(t('smart_note')) + '</p>' : '') + '</div>' +
    '<div class="card"><h2>' + esc(t('your_ips')) + '</h2>' +
    (ips.length ? ips.map((x) =>
      '<div class="ip-row"><span class="mono">' + esc(ipText(x)) + '</span>' +
      (ipText(x) === me.current_ip ? '<span class="badge ok">' + esc(t('your_ip')) + '</span>' : '') +
      '<button type="button" class="chip-x" data-del-ip="' + esc(ipId(x)) + '">' + esc(t('remove')) + '</button></div>').join('')
      : '<p class="muted">' + esc(t('no_ips')) + '</p>') + '</div>' +
    '<div class="card"><h2>' + esc(t('account')) + '</h2><dl class="kv">' +
    '<dt>' + esc(t('username')) + '</dt><dd class="mono ltr">' + esc(sub.username || '—') + '</dd>' +
    (sub.name ? '<dt>' + esc(t('account')) + '</dt><dd>' + esc(sub.name) + '</dd>' : '') +
    '<dt>' + esc(t('expires')) + '</dt><dd>' + esc(fmtExpiry(sub.expires_at != null ? sub.expires_at : sub.expires)) + '</dd>' +
    '<dt>' + esc(t('max_ips')) + '</dt><dd>' + esc(sub.max_ips != null ? sub.max_ips : '—') + '</dd>' +
    '<dt>' + esc(t('used_ips')) + '</dt><dd>' + ips.length + '</dd></dl>' +
    '<div style="margin-top:1rem"><button type="button" class="btn" id="status-btn">' + esc(t('test_btn')) + '</button>' +
    '<div id="status-out" style="margin-top:.8rem"></div></div></div>' +
    '<div class="card"><h2>' + esc(t('guides')) + '</h2><div class="tabs">' + tabs + '</div>' +
    '<ol class="steps">' + (GUIDES[lang][guideTab] || []).map((s) => '<li>' + s + '</li>').join('') + '</ol></div>');
  document.querySelectorAll('[data-copy]').forEach((b) =>
    b.addEventListener('click', () => copyText(b.dataset.copy)));
  document.querySelectorAll('[data-guide]').forEach((b) =>
    b.addEventListener('click', () => { guideTab = b.dataset.guide; renderMe(); }));
  document.getElementById('register-btn').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    if (btn.disabled) return;
    btn.disabled = true; btn.textContent = t('registering');
    try {
      await api('/api/v1/portal/register-ip', { method: 'POST', body: {} });
      toast(t('registered_ok'));
      await loadMe();
    } catch (err) { btn.disabled = false; btn.textContent = t('register_btn'); toast(plainError(err), 'error'); }
  });
  document.querySelectorAll('[data-del-ip]').forEach((b) =>
    b.addEventListener('click', async () => {
      if (b.disabled) return;
      b.disabled = true;
      try {
        await api('/api/v1/portal/ips/' + encodeURIComponent(b.dataset.delIp), { method: 'DELETE' });
        await loadMe();
      } catch (err) { b.disabled = false; toast(plainError(err), 'error'); }
    }));
  document.getElementById('status-btn').addEventListener('click', async (e) => {
    const btn = e.currentTarget, out = document.getElementById('status-out');
    if (btn.disabled) return;
    btn.disabled = true; btn.textContent = t('testing');
    try {
      const st = await api('/api/v1/portal/status');
      const registered = st.ip_registered != null ? st.ip_registered : st.registered;
      const recent = st.recent_queries || st.recent || [];
      out.innerHTML = '<span class="badge ' + (registered ? 'ok' : 'warn') + '">' +
        esc(registered ? t('test_ok') : t('test_not_registered')) + '</span>' +
        '<h3 style="margin:1rem 0 .4rem">' + esc(t('recent')) + '</h3>' +
        (recent.length
          ? recent.slice(0, 8).map((q) =>
              '<div class="ip-row"><span class="mono">' + esc(q.qname || q.domain || q) + '</span>' +
              '<span class="muted small">' + esc(q.qtype || '') + '</span></div>').join('')
          : '<p class="muted small">' + esc(t('no_recent')) + '</p>');
    } catch (err) { out.innerHTML = '<span class="badge bad">' + esc(plainError(err)) + '</span>'; }
    btn.disabled = false; btn.textContent = t('test_btn');
  });
}
async function loadMe() {
  me = await api('/api/v1/portal/me');
  try { usage = await api('/api/v1/portal/api/usage'); } catch (e) { usage = null; }
  renderMe();
}
(async function init() {
  document.getElementById('root').innerHTML = '<div class="spinner" role="status"></div>';
  try { await loadMe(); }
  catch (e) { me = null; renderLogin(); }
})();
