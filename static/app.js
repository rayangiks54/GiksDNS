'use strict';
/* GiksDNS panel — vanilla JS, same-origin JSON API, no external assets. */

/* ============================== i18n ============================== */
const I18N = {
fa: {
  app_sub:'پنل مدیریت DNS و سرورهای بازی', login:'ورود', username:'نام کاربری', password:'گذرواژه',
  totp:'کد تأیید دومرحله‌ای', totp_hint:'کد ۶ رقمی برنامهٔ احراز هویت را وارد کنید.',
  have_code:'کد دومرحله‌ای دارم', signing_in:'در حال ورود…', logout:'خروج',
  dashboard:'داشبورد', zones:'زون‌ها', games:'سرورهای بازی', resolver:'ریزالور', ddns:'DDNS',
  users:'کاربران', security:'امنیت و کلیدها', logs:'گزارش‌ها', tools:'ابزارها',
  theme:'تغییر پوسته', language:'English', menu:'منو', refresh:'تازه‌سازی',
  zones_total:'زون‌ها', records_total:'رکوردها', queries_today:'کوئری‌های امروز',
  blocked_today:'مسدودشده امروز', cache_hit:'نرخ برخورد کش', game_servers:'سرورهای بازی',
  users_total:'کاربران', queries_24h:'کوئری‌های ۲۴ ساعت اخیر', top_domains:'پرتکرارترین دامنه‌ها',
  top_clients:'فعال‌ترین کلاینت‌ها', recent_queries:'کوئری‌های اخیر', health:'سلامت سرویس‌ها',
  dns_udp:'DNS (UDP)', dns_tcp:'DNS (TCP)', panel:'پنل', db:'پایگاه داده',
  uptime:'مدت فعالیت', version:'نسخه', up:'فعال', down:'غیرفعال', unknown:'نامشخص',
  queries:'کوئری', blocked:'مسدود', time:'زمان', client:'کلاینت', domain:'دامنه', type:'نوع',
  result:'نتیجه', cache:'کش', latency:'تأخیر', hit:'برخورد', miss:'عدم برخورد', yes:'بله', no:'خیر',
  add:'افزودن', create:'ایجاد', edit:'ویرایش', save:'ذخیره', cancel:'لغو', delete:'حذف',
  search:'جستجو…', actions:'عملیات', name:'نام', empty:'موردی وجود ندارد.', loading:'در حال بارگذاری…',
  confirm_delete:'آیا از حذف «{x}» مطمئن هستید؟ این عمل برگشت‌پذیر نیست.',
  confirm_title:'تأیید حذف', saved:'ذخیره شد.', created:'ایجاد شد.', deleted:'حذف شد.', updated:'به‌روزرسانی شد.',
  copy:'کپی', copied:'کپی شد.', copy_failed:'کپی ناموفق بود؛ دستی کپی کنید.',
  zone_name:'نام زون (دامنه)', new_zone:'زون جدید', edit_zone:'ویرایش زون',
  records:'رکوردها', new_record:'رکورد جدید', edit_record:'ویرایش رکورد',
  record_name:'نام رکورد', content:'محتوا / مقدار', ttl:'TTL (ثانیه)',
  priority:'اولویت (MX/SRV)', port:'پورت (SRV)', weight:'وزن (SRV)',
  select_zone:'یک زون را برای مشاهدهٔ رکوردهایش انتخاب کنید.',
  record_count:'تعداد رکورد', created_at:'تاریخ ایجاد',
  export_json:'خروجی JSON', export_bind:'خروجی BIND', import_zone:'وارد کردن زون',
  import_hint:'فایل JSON شامل {"name": "...", "records": [...]} یا فقط آرایهٔ رکوردها.',
  file:'فایل', templates:'قالب‌های آماده', apply_template:'اعمال قالب',
  template:'قالب', tpl_website:'وب‌سایت', tpl_email:'ایمیل', tpl_minecraft:'ماینکرفت', tpl_game:'بازی (عمومی)',
  ip:'آدرس IP', hostname:'نام میزبان', mail_host:'میزبان ایمیل',
  tpl_hint:'فیلدهای لازم برای قالب انتخابی را پر کنید؛ بقیه را خالی بگذارید.',
  game_name:'نام سرور', game_type:'نوع بازی', zone:'زون', backup_ip:'IP پشتیبان',
  auto_revert:'بازگشت خودکار به IP اصلی', status:'وضعیت', current_ip:'IP فعلی',
  last_check:'آخرین بررسی', check_now:'بررسی کن', new_server:'سرور جدید', edit_server:'ویرایش سرور',
  online:'آنلاین', offline:'آفلاین', checking:'در حال بررسی…', checked:'بررسی انجام شد: {x}',
  settings:'تنظیمات ریزالور', upstreams:'سرورهای بالادستی (هر خط یکی)',
  allowed_cidrs:'CIDRهای مجاز (هر خط یکی)', blocklist_enabled:'فعال بودن لیست مسدودسازی',
  block_response:'پاسخ مسدودسازی', log_retention:'نگهداری گزارش (تعداد رکورد)',
  admin_only_save:'فقط مدیر می‌تواند این تنظیمات را ذخیره کند.',
  profiles:'پروفایل‌ها', new_profile:'پروفایل جدید', edit_profile:'ویرایش پروفایل',
  block_ads:'مسدودسازی تبلیغات', block_malware:'مسدودسازی بدافزار',
  resolver_clients:'کلاینت‌های ریزالور', new_client:'کلاینت جدید', cidr:'CIDR', profile:'پروفایل',
  no_profile:'— بدون پروفایل —', need_profile:'ابتدا یک پروفایل بسازید.',
  blocklist:'لیست مسدود/مجاز', add_domain:'افزودن دامنه', list_type:'نوع لیست',
  allow:'مجاز (Allow)', deny:'مسدود (Deny)', all:'همه',
  ddns_hosts:'میزبان‌های DDNS', new_ddns:'میزبان DDNS جدید',
  ddns_warn:'توکن و آدرس به‌روزرسانی فقط همین یک بار نمایش داده می‌شوند؛ آن‌ها را همین حالا ذخیره کنید.',
  token:'توکن', update_url:'آدرس به‌روزرسانی', last_update:'آخرین به‌روزرسانی',
  new_user:'کاربر جدید', edit_user:'ویرایش کاربر', role:'نقش',
  role_admin:'مدیر', role_operator:'اپراتور', role_viewer:'مشاهده‌گر',
  new_password_optional:'گذرواژهٔ جدید (خالی = بدون تغییر)', totp_enabled:'دومرحله‌ای فعال',
  api_keys:'کلیدهای API', new_key:'کلید جدید', key_name:'نام کلید', last_used:'آخرین استفاده',
  key_warn:'کلید فقط همین یک بار نمایش داده می‌شود؛ آن را همین حالا ذخیره کنید.',
  two_factor:'احراز هویت دومرحله‌ای (2FA)', totp_setup:'راه‌اندازی 2FA',
  totp_secret:'کلید محرمانه', otpauth_url:'آدرس otpauth (برای برنامهٔ احراز هویت)',
  totp_enable:'فعال‌سازی', totp_disable:'غیرفعال‌سازی 2FA',
  totp_setup_hint:'کلید را در برنامهٔ احراز هویت وارد کنید، سپس کد ۶ رقمی را برای فعال‌سازی بزنید.',
  totp_disable_hint:'برای غیرفعال‌سازی، گذرواژهٔ فعلی را وارد کنید.',
  queries_log:'گزارش کوئری‌ها', audit_log:'گزارش حسابرسی', limit:'تعداد',
  action:'اقدام', details:'جزئیات',
  lookup:'جستجوی DNS', lookup_name:'نام دامنه', source:'منبع', src_local:'محلی', src_upstream:'بالادستی',
  run_lookup:'اجرا', answers:'پاسخ‌ها', rcode:'کد پاسخ (RCODE)', no_answers:'پاسخی دریافت نشد.',
  backup:'پشتیبان‌گیری', backup_export:'دانلود پشتیبان', backup_restore:'بازیابی از پشتیبان',
  backup_hint:'بازیابی، داده‌های فعلی را با محتوای فایل پشتیبان جایگزین می‌کند.',
  restore_confirm:'بازیابی پشتیبان داده‌های فعلی را جایگزین می‌کند. ادامه می‌دهید؟',
  restore_done:'بازیابی انجام شد.', download_started:'دانلود آغاز شد.',
  invalid_json:'فایل JSON معتبر نیست.', pick_file:'ابتدا یک فایل انتخاب کنید.',
  required:'این فیلد الزامی است.', viewer_readonly:'نقش مشاهده‌گر فقط خواندنی است.',
  network_error:'خطای شبکه؛ اتصال به سرور برقرار نشد.',
  session_expired:'نشست منقضی شده است؛ دوباره وارد شوید.',
  close:'بستن', optional:'اختیاری', never:'هرگز',
},
en: {
  app_sub:'DNS & game-server management panel', login:'Sign in', username:'Username', password:'Password',
  totp:'Two-factor code', totp_hint:'Enter the 6-digit code from your authenticator app.',
  have_code:'I have a two-factor code', signing_in:'Signing in…', logout:'Log out',
  dashboard:'Dashboard', zones:'Zones', games:'Game Servers', resolver:'Resolver', ddns:'DDNS',
  users:'Users', security:'Security & Keys', logs:'Logs', tools:'Tools',
  theme:'Toggle theme', language:'فارسی', menu:'Menu', refresh:'Refresh',
  zones_total:'Zones', records_total:'Records', queries_today:'Queries today',
  blocked_today:'Blocked today', cache_hit:'Cache hit rate', game_servers:'Game servers',
  users_total:'Users', queries_24h:'Queries — last 24 hours', top_domains:'Top domains',
  top_clients:'Top clients', recent_queries:'Recent queries', health:'Service health',
  dns_udp:'DNS (UDP)', dns_tcp:'DNS (TCP)', panel:'Panel', db:'Database',
  uptime:'Uptime', version:'Version', up:'Up', down:'Down', unknown:'Unknown',
  queries:'Queries', blocked:'Blocked', time:'Time', client:'Client', domain:'Domain', type:'Type',
  result:'Result', cache:'Cache', latency:'Latency', hit:'Hit', miss:'Miss', yes:'Yes', no:'No',
  add:'Add', create:'Create', edit:'Edit', save:'Save', cancel:'Cancel', delete:'Delete',
  search:'Search…', actions:'Actions', name:'Name', empty:'Nothing here yet.', loading:'Loading…',
  confirm_delete:'Delete “{x}”? This cannot be undone.',
  confirm_title:'Confirm delete', saved:'Saved.', created:'Created.', deleted:'Deleted.', updated:'Updated.',
  copy:'Copy', copied:'Copied.', copy_failed:'Copy failed — copy it manually.',
  zone_name:'Zone name (domain)', new_zone:'New zone', edit_zone:'Edit zone',
  records:'Records', new_record:'New record', edit_record:'Edit record',
  record_name:'Record name', content:'Content / value', ttl:'TTL (seconds)',
  priority:'Priority (MX/SRV)', port:'Port (SRV)', weight:'Weight (SRV)',
  select_zone:'Select a zone to see its records.',
  record_count:'Records', created_at:'Created',
  export_json:'Export JSON', export_bind:'Export BIND', import_zone:'Import zone',
  import_hint:'JSON file with {"name": "...", "records": [...]} or just an array of records.',
  file:'File', templates:'Templates', apply_template:'Apply template',
  template:'Template', tpl_website:'Website', tpl_email:'Email', tpl_minecraft:'Minecraft', tpl_game:'Game (generic)',
  ip:'IP address', hostname:'Hostname', mail_host:'Mail host',
  tpl_hint:'Fill the fields your template needs; leave the rest empty.',
  game_name:'Server name', game_type:'Game type', zone:'Zone', backup_ip:'Backup IP',
  auto_revert:'Auto-revert to primary IP', status:'Status', current_ip:'Current IP',
  last_check:'Last check', check_now:'Check now', new_server:'New server', edit_server:'Edit server',
  online:'Online', offline:'Offline', checking:'Checking…', checked:'Check done: {x}',
  settings:'Resolver settings', upstreams:'Upstreams (one per line)',
  allowed_cidrs:'Allowed CIDRs (one per line)', blocklist_enabled:'Blocklist enabled',
  block_response:'Block response', log_retention:'Log retention (entries)',
  admin_only_save:'Only an admin can save these settings.',
  profiles:'Profiles', new_profile:'New profile', edit_profile:'Edit profile',
  block_ads:'Block ads', block_malware:'Block malware',
  resolver_clients:'Resolver clients', new_client:'New client', cidr:'CIDR', profile:'Profile',
  no_profile:'— No profile —', need_profile:'Create a profile first.',
  blocklist:'Allow / deny list', add_domain:'Add domain', list_type:'List type',
  allow:'Allow', deny:'Deny', all:'All',
  ddns_hosts:'DDNS hosts', new_ddns:'New DDNS host',
  ddns_warn:'The token and update URL are shown only this once — save them now.',
  token:'Token', update_url:'Update URL', last_update:'Last update',
  new_user:'New user', edit_user:'Edit user', role:'Role',
  role_admin:'Admin', role_operator:'Operator', role_viewer:'Viewer',
  new_password_optional:'New password (blank = unchanged)', totp_enabled:'2FA on',
  api_keys:'API keys', new_key:'New key', key_name:'Key name', last_used:'Last used',
  key_warn:'The key is shown only this once — save it now.',
  two_factor:'Two-factor authentication (2FA)', totp_setup:'Set up 2FA',
  totp_secret:'Secret', otpauth_url:'otpauth URL (for authenticator apps)',
  totp_enable:'Enable', totp_disable:'Disable 2FA',
  totp_setup_hint:'Add the secret to your authenticator app, then enter its 6-digit code to enable.',
  totp_disable_hint:'Enter your current password to disable 2FA.',
  queries_log:'Query log', audit_log:'Audit log', limit:'Limit',
  action:'Action', details:'Details',
  lookup:'DNS lookup', lookup_name:'Domain name', source:'Source', src_local:'Local', src_upstream:'Upstream',
  run_lookup:'Run', answers:'Answers', rcode:'RCODE', no_answers:'No answers returned.',
  backup:'Backup', backup_export:'Download backup', backup_restore:'Restore backup',
  backup_hint:'Restoring replaces current data with the backup file contents.',
  restore_confirm:'Restoring a backup replaces current data. Continue?',
  restore_done:'Restore complete.', download_started:'Download started.',
  invalid_json:'That file is not valid JSON.', pick_file:'Pick a file first.',
  required:'This field is required.', viewer_readonly:'The viewer role is read-only.',
  network_error:'Network error — could not reach the server.',
  session_expired:'Session expired — please sign in again.',
  close:'Close', optional:'optional', never:'Never',
}};

/* ============================== state ============================== */
const store = {
  get(k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } },
};
const state = {
  lang: store.get('giksdns_lang', 'fa') === 'en' ? 'en' : 'fa',
  theme: store.get('giksdns_theme', 'dark') === 'light' ? 'light' : 'dark',
  user: null, csrf: null, route: 'dashboard',
  zones: [], selectedZoneId: null, records: [],
  profiles: [], logTab: 'queries', logLimit: 100, blockFilter: 'all',
  totpSetup: null, chartData: null,
};
const t = (k) => (I18N[state.lang] && I18N[state.lang][k]) || I18N.en[k] || k;
const locale = () => (state.lang === 'fa' ? 'fa-IR' : 'en-US');
const isAdmin = () => !!state.user && state.user.role === 'admin';
const canWrite = () => !!state.user && state.user.role !== 'viewer';

/* ============================== utils ============================== */
function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
const num = (v) => (v == null || v === '' || isNaN(Number(v)) ? '—' : Number(v).toLocaleString(locale()));
function fmtDate(v) {
  if (!v) return '—';
  const d = new Date(typeof v === 'number' && v < 1e12 ? v * 1000 : v);
  return isNaN(d) ? esc(v) : d.toLocaleString(locale());
}
function fmtUptime(s) {
  s = Number(s); if (!isFinite(s)) return '—';
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return (d ? d + 'd ' : '') + h + 'h ' + m + 'm';
}
const items = (data) => (Array.isArray(data) ? data : (data && Array.isArray(data.items) ? data.items : []));
const idVal = (v) => (/^-?\d+$/.test(String(v)) ? Number(v) : v);
const sameId = (a, b) => String(a) === String(b);
function linesToArray(v) {
  if (Array.isArray(v)) return v.map(String).map((s) => s.trim()).filter(Boolean);
  return String(v || '').split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
}
const arrayToLines = (v) => linesToArray(v).join('\n');
function optNum(v) { return v === '' || v == null ? null : Number(v); }

const ICONS = {
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z"/>',
  game:'<path d="M6 9h12a4 4 0 0 1 4 4v1a3 3 0 0 1-5.4 1.8L15 14H9l-1.6 1.8A3 3 0 0 1 2 14v-1a4 4 0 0 1 4-4z"/><path d="M7 11v4M5 13h4"/><circle cx="16.5" cy="11.5" r=".6" fill="currentColor"/><circle cx="18.5" cy="13.5" r=".6" fill="currentColor"/>',
  server:'<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><circle cx="7" cy="7.5" r="1" fill="currentColor"/><circle cx="7" cy="16.5" r="1" fill="currentColor"/>',
  refresh:'<path d="M20 12a8 8 0 1 1-2.3-5.6M20 3v5h-5"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5"/><circle cx="17.5" cy="9" r="2.6"/><path d="M16.5 15.2c2.4.3 4.3 1.9 5 4.3"/>',
  shield:'<path d="M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/>',
  wrench:'<path d="M14.7 6.3a4.5 4.5 0 0 0-6 6L3 18l3 3 5.7-5.7a4.5 4.5 0 0 0 6-6L14 13l-3-3 3.7-3.7z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon:'<path d="M20 13.5A8.5 8.5 0 1 1 10.5 4a7 7 0 0 0 9.5 9.5z"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  x:'<path d="M5 5l14 14M19 5L5 19"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  pencil:'<path d="M16.5 4.5l3 3L8 19l-4 1 1-4L16.5 4.5z"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  download:'<path d="M12 3v12M6.5 10L12 15.5 17.5 10M4 20h16"/>',
  upload:'<path d="M12 15V3M6.5 8L12 2.5 17.5 8M4 20h16"/>',
  copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  key:'<circle cx="8" cy="15" r="4.5"/><path d="M11.2 11.8L20 3M16 7l3 3"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.8-3.8"/>',
  check:'<path d="M4 12.5l5 5L20 6.5"/>',
  activity:'<path d="M3 12h4l2.5-7 4 14L16 12h5"/>',
  ban:'<circle cx="12" cy="12" r="9"/><path d="M5.5 5.5l13 13"/>',
  zap:'<path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/>',
  logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  inbox:'<path d="M3 13l3-8h12l3 8v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-6z"/><path d="M3 13h6l1.5 2h3L15 13h6"/>',
};
const icon = (name) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  (ICONS[name] || '') + '</svg>';
const logoMark = () =>
  '<span class="logo-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z"/></svg></span>';
const logo = () => '<div class="logo">' + logoMark() + '<span class="logo-name">Giks<span>DNS</span></span></div>';

/* ============================== toast / modal ============================== */
function toast(msg, kind) {
  const el = document.createElement('div');
  el.className = 'toast' + (kind ? ' ' + kind : '');
  el.textContent = msg;
  document.getElementById('toast-root').appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 250); }, 4200);
}
const toastErr = (e) => toast((e && e.message) || t('network_error'), 'error');

let modalResolve = null;
function closeModal(value) {
  document.getElementById('modal-root').innerHTML = '';
  document.removeEventListener('keydown', modalKeys);
  if (modalResolve) { const r = modalResolve; modalResolve = null; r(value); }
}
function modalKeys(e) { if (e.key === 'Escape') closeModal(null); }
function openModal(html, wide) {
  return new Promise((resolve) => {
    modalResolve = resolve;
    const root = document.getElementById('modal-root');
    root.innerHTML = '<div class="modal-overlay"><div class="modal' + (wide ? ' wide' : '') +
      '" role="dialog" aria-modal="true">' + html + '</div></div>';
    root.querySelector('.modal-overlay').addEventListener('mousedown', (e) => {
      if (e.target.classList.contains('modal-overlay')) closeModal(null);
    });
    document.addEventListener('keydown', modalKeys);
    const first = root.querySelector('input,select,textarea');
    if (first) setTimeout(() => first.focus(), 30);
  });
}
const modalHead = (title) =>
  '<div class="modal-head"><h2>' + esc(title) + '</h2>' +
  '<button type="button" class="icon-btn" data-modal-cancel aria-label="' + esc(t('close')) + '">' + icon('x') + '</button></div>';

function fieldHtml(f) {
  const req = f.required ? ' required' : '';
  const val = f.value == null ? '' : f.value;
  let control;
  if (f.type === 'select') {
    control = '<select class="input" name="' + esc(f.name) + '"' + req + '>' +
      (f.options || []).map((o) =>
        '<option value="' + esc(o.value) + '"' + (String(o.value) === String(val) ? ' selected' : '') + '>' + esc(o.label) + '</option>').join('') +
      '</select>';
  } else if (f.type === 'textarea') {
    control = '<textarea class="input" name="' + esc(f.name) + '" dir="' + (f.ltr ? 'ltr' : 'auto') + '"' + req +
      ' placeholder="' + esc(f.placeholder || '') + '">' + esc(val) + '</textarea>';
  } else if (f.type === 'checkbox') {
    return '<div class="field' + (f.full ? ' full' : '') + '"><label class="check">' +
      '<input type="checkbox" name="' + esc(f.name) + '"' + (val ? ' checked' : '') + '> ' + esc(f.label) + '</label>' +
      (f.hint ? '<div class="hint">' + esc(f.hint) + '</div>' : '') + '</div>';
  } else if (f.type === 'file') {
    control = '<input class="input" type="file" name="' + esc(f.name) + '" accept="' + esc(f.accept || '') + '"' + req + '>';
  } else {
    control = '<input class="input" type="' + esc(f.type || 'text') + '" name="' + esc(f.name) + '"' +
      ' value="' + esc(val) + '" dir="' + (f.ltr ? 'ltr' : 'auto') + '"' + req +
      (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : '') +
      (f.min != null ? ' min="' + esc(f.min) + '"' : '') +
      (f.autocomplete ? ' autocomplete="' + esc(f.autocomplete) + '"' : '') + '>';
  }
  return '<div class="field' + (f.full ? ' full' : '') + '"><label>' + esc(f.label) +
    (f.required ? ' *' : '') + '</label>' + control +
    (f.hint ? '<div class="hint">' + esc(f.hint) + '</div>' : '') + '</div>';
}

/* Generic form modal -> resolves values object, or null on cancel. */
async function formModal({ title, fields, submitLabel, intro, wide }) {
  const html = modalHead(title) +
    '<form id="modal-form"><div class="modal-body">' + (intro || '') +
    '<div class="form-grid">' + fields.map(fieldHtml).join('') + '</div></div>' +
    '<div class="modal-foot"><button type="button" class="btn ghost" data-modal-cancel>' + esc(t('cancel')) + '</button>' +
    '<button type="submit" class="btn primary">' + esc(submitLabel || t('save')) + '</button></div></form>';
  const promise = openModal(html, wide);
  const form = document.getElementById('modal-form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const values = {};
    fields.forEach((f) => {
      const el = form.elements[f.name];
      if (!el) return;
      if (f.type === 'checkbox') values[f.name] = el.checked;
      else if (f.type === 'file') values[f.name] = el.files && el.files[0] ? el.files[0] : null;
      else values[f.name] = el.value.trim();
    });
    closeModal(values);
  });
  wireModalCancel();
  return promise;
}
function wireModalCancel() {
  document.querySelectorAll('[data-modal-cancel]').forEach((b) =>
    b.addEventListener('click', () => closeModal(null)));
}
async function confirmModal(message, title, confirmLabel) {
  const html = modalHead(title || t('confirm_title')) +
    '<div class="modal-body"><p style="margin:0">' + esc(message) + '</p></div>' +
    '<div class="modal-foot"><button type="button" class="btn ghost" data-modal-cancel>' + esc(t('cancel')) + '</button>' +
    '<button type="button" class="btn danger" id="modal-confirm">' + esc(confirmLabel || t('delete')) + '</button></div>';
  const promise = openModal(html);
  wireModalCancel();
  document.getElementById('modal-confirm').addEventListener('click', () => closeModal(true));
  return promise;
}
const confirmDelete = (name) => confirmModal(t('confirm_delete').replace('{x}', name));

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast(t('copied'), 'success'); }
  catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast(t('copied'), 'success'); }
    catch (e2) { toast(t('copy_failed'), 'error'); }
    ta.remove();
  }
}
/* Show one-time secrets with copy buttons. rows: [{label, value}] */
async function secretModal(title, warn, rows) {
  const html = modalHead(title) + '<div class="modal-body">' +
    '<div class="warn-box">' + esc(warn) + '</div>' +
    rows.filter((r) => r.value).map((r, i) =>
      '<label class="small muted" style="font-weight:700">' + esc(r.label) + '</label>' +
      '<div class="secret-box"><code>' + esc(r.value) + '</code>' +
      '<button type="button" class="btn" data-copy-idx="' + i + '">' + icon('copy') + esc(t('copy')) + '</button></div>').join('') +
    '</div><div class="modal-foot"><button type="button" class="btn primary" data-modal-cancel>' + esc(t('close')) + '</button></div>';
  const promise = openModal(html, true);
  wireModalCancel();
  document.querySelectorAll('[data-copy-idx]').forEach((b) =>
    b.addEventListener('click', () => copyText(rows[Number(b.dataset.copyIdx)].value)));
  return promise;
}

/* ============================== API ============================== */
class ApiError extends Error {
  constructor(code, message, status) { super(message); this.code = code; this.status = status; }
}
async function api(path, opts) {
  opts = opts || {};
  const method = opts.method || 'GET';
  const headers = {};
  let body;
  if (opts.body !== undefined) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(opts.body); }
  if (method !== 'GET' && state.csrf) headers['X-CSRF-Token'] = state.csrf;
  let res;
  try {
    res = await fetch(path, { method, headers, body, credentials: 'same-origin' });
  } catch (e) { throw new ApiError('network', t('network_error'), 0); }
  const text = await res.text();
  let data = null;
  if (text) { try { data = JSON.parse(text); } catch (e) { data = null; } }
  if (!res.ok) {
    const err = (data && data.error) || {};
    if (res.status === 401 && state.user && !opts.noAuthRedirect) {
      state.user = null; state.csrf = null; renderLogin();
      toast(t('session_expired'), 'error');
    }
    throw new ApiError(err.code || 'http_' + res.status, err.message || ('HTTP ' + res.status), res.status);
  }
  return data;
}
async function download(path, filename) {
  let res;
  try { res = await fetch(path, { credentials: 'same-origin' }); }
  catch (e) { throw new ApiError('network', t('network_error'), 0); }
  if (!res.ok) {
    let msg = 'HTTP ' + res.status;
    try { const d = await res.json(); if (d && d.error && d.error.message) msg = d.error.message; } catch (e) { /* keep */ }
    throw new ApiError('http_' + res.status, msg, res.status);
  }
  const blob = await res.blob();
  const cd = res.headers.get('Content-Disposition') || '';
  const m = cd.match(/filename="?([^";]+)"?/);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = (m && m[1]) || filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast(t('download_started'), 'success');
}
async function readJsonFile(file) {
  if (!file) throw new Error(t('pick_file'));
  let parsed;
  try { parsed = JSON.parse(await file.text()); }
  catch (e) { throw new Error(t('invalid_json')); }
  return parsed;
}

/* ============================== theme / language ============================== */
function applyPrefs() {
  document.documentElement.dataset.theme = state.theme;
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === 'fa' ? 'rtl' : 'ltr';
  store.set('giksdns_theme', state.theme);
  store.set('giksdns_lang', state.lang);
}
function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  applyPrefs();
  if (state.user) renderShell(); else renderLogin();
  if (state.route === 'dashboard' && state.chartData) drawChart(state.chartData);
}
function toggleLang() {
  state.lang = state.lang === 'fa' ? 'en' : 'fa';
  applyPrefs();
  if (state.user) { renderShell(); } else { renderLogin(); }
}
const prefButtons = () =>
  '<button type="button" class="icon-btn" data-action="theme" title="' + esc(t('theme')) + '" aria-label="' + esc(t('theme')) + '">' +
  icon(state.theme === 'dark' ? 'sun' : 'moon') + '</button>' +
  '<button type="button" class="btn sm" data-action="lang">' + esc(t('language')) + '</button>';

/* ============================== login ============================== */
function renderLogin(errorMsg, showTotp) {
  document.getElementById('root').innerHTML =
    '<div class="login-wrap"><div class="login-tools">' + prefButtons() + '</div>' +
    '<div class="login-card">' + logo() +
    '<p class="login-sub">' + esc(t('app_sub')) + '</p>' +
    '<div class="login-error' + (errorMsg ? ' show' : '') + '" id="login-error">' + esc(errorMsg || '') + '</div>' +
    '<form id="login-form">' +
    '<div class="field"><label>' + esc(t('username')) + '</label>' +
    '<input class="input" name="username" autocomplete="username" required dir="ltr"></div>' +
    '<div class="field"><label>' + esc(t('password')) + '</label>' +
    '<input class="input" name="password" type="password" autocomplete="current-password" required dir="ltr"></div>' +
    '<div class="field" id="totp-field" style="display:' + (showTotp ? 'block' : 'none') + '">' +
    '<label>' + esc(t('totp')) + '</label>' +
    '<input class="input" name="totp" inputmode="numeric" autocomplete="one-time-code" dir="ltr" placeholder="123456">' +
    '<div class="hint">' + esc(t('totp_hint')) + '</div></div>' +
    (showTotp ? '' : '<button type="button" class="link-btn" id="show-totp">' + esc(t('have_code')) + '</button>') +
    '<button type="submit" class="btn primary" id="login-btn">' + esc(t('login')) + '</button>' +
    '</form></div></div>';
  wirePrefButtons();
  const showBtn = document.getElementById('show-totp');
  if (showBtn) showBtn.addEventListener('click', () => {
    document.getElementById('totp-field').style.display = 'block';
    showBtn.remove();
    document.querySelector('[name="totp"]').focus();
  });
  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const btn = document.getElementById('login-btn');
    const errBox = document.getElementById('login-error');
    const body = { username: f.username.value.trim(), password: f.password.value };
    const totpVal = f.totp.value.trim();
    if (totpVal) body.totp = totpVal;
    btn.disabled = true; btn.textContent = t('signing_in');
    try {
      const data = await api('/api/v1/auth/login', { method: 'POST', body, noAuthRedirect: true });
      state.user = data.user; state.csrf = data.csrf_token;
      state.route = 'dashboard';
      renderShell();
    } catch (err) {
      btn.disabled = false; btn.textContent = t('login');
      errBox.textContent = err.message; errBox.classList.add('show');
      if (err.code === 'totp_required') {
        document.getElementById('totp-field').style.display = 'block';
        const b = document.getElementById('show-totp'); if (b) b.remove();
        f.totp.focus();
      }
    }
  });
}
function wirePrefButtons() {
  document.querySelectorAll('[data-action="theme"]').forEach((b) => b.addEventListener('click', toggleTheme));
  document.querySelectorAll('[data-action="lang"]').forEach((b) => b.addEventListener('click', toggleLang));
}

/* ============================== shell ============================== */
const NAV = [
  { route: 'dashboard', icon: 'grid', label: 'dashboard' },
  { route: 'zones', icon: 'globe', label: 'zones' },
  { route: 'games', icon: 'game', label: 'games' },
  { route: 'resolver', icon: 'server', label: 'resolver' },
  { route: 'ddns', icon: 'refresh', label: 'ddns' },
  { route: 'users', icon: 'users', label: 'users', admin: true },
  { route: 'security', icon: 'shield', label: 'security' },
  { route: 'logs', icon: 'list', label: 'logs' },
  { route: 'tools', icon: 'wrench', label: 'tools' },
];
const VIEWS = {}; /* filled below */
function renderShell() {
  if (!state.user) return renderLogin();
  if (state.route === 'users' && !isAdmin()) state.route = 'dashboard';
  const nav = NAV.filter((n) => !n.admin || isAdmin()).map((n) =>
    '<button type="button" class="nav-item' + (state.route === n.route ? ' active' : '') +
    '" data-route="' + n.route + '">' + icon(n.icon) + esc(t(n.label)) + '</button>').join('');
  const initial = esc((state.user.username || '?').charAt(0).toUpperCase());
  document.getElementById('root').innerHTML =
    '<div class="shell">' +
    '<div class="scrim" id="scrim"></div>' +
    '<aside class="sidebar" id="sidebar">' + logo() +
    '<nav class="nav" style="margin-top:.6rem">' + nav + '</nav>' +
    '<div class="sidebar-foot"><div class="user-chip"><span class="avatar">' + initial + '</span>' +
    '<span class="who"><b class="ltr">' + esc(state.user.username) + '</b><span>' + esc(t('role_' + state.user.role) || state.user.role) + '</span></span></div>' +
    '<button type="button" class="nav-item" id="logout-btn">' + icon('logout') + esc(t('logout')) + '</button></div></aside>' +
    '<div class="main"><header class="topbar">' +
    '<button type="button" class="icon-btn menu-btn" id="menu-btn" aria-label="' + esc(t('menu')) + '">' + icon('menu') + '</button>' +
    '<h1>' + esc(t((NAV.find((n) => n.route === state.route) || {}).label || 'dashboard')) + '</h1>' +
    '<span class="spacer"></span>' +
    (canWrite() ? '' : '<span class="badge warn plain">' + esc(t('role_viewer')) + '</span>') +
    prefButtons() + '</header>' +
    '<main class="content" id="view"><div class="spinner" role="status" aria-label="' + esc(t('loading')) + '"></div></main>' +
    '</div></div>';
  wirePrefButtons();
  const sidebar = document.getElementById('sidebar');
  const scrim = document.getElementById('scrim');
  const closeMenu = () => { sidebar.classList.remove('open'); scrim.classList.remove('show'); };
  document.getElementById('menu-btn').addEventListener('click', () => {
    sidebar.classList.toggle('open'); scrim.classList.toggle('show');
  });
  scrim.addEventListener('click', closeMenu);
  document.querySelectorAll('[data-route]').forEach((b) =>
    b.addEventListener('click', () => { state.route = b.dataset.route; closeMenu(); renderShell(); }));
  document.getElementById('logout-btn').addEventListener('click', async () => {
    try { await api('/api/v1/auth/logout', { method: 'POST', body: {} }); } catch (e) { /* still log out locally */ }
    state.user = null; state.csrf = null; state.totpSetup = null;
    renderLogin();
  });
  const view = VIEWS[state.route] || VIEWS.dashboard;
  view(document.getElementById('view')).catch(toastErr);
}
const viewError = (el, e) => {
  el.innerHTML = '<div class="card"><div class="empty">' + icon('ban') + '<div>' + esc(e.message || t('network_error')) + '</div></div></div>';
};
const emptyHtml = (msg) => '<div class="empty">' + icon('inbox') + '<div>' + esc(msg || t('empty')) + '</div></div>';
const writeBtn = (html) => (canWrite() ? html : '');
function actionBtns(id, name, extra) {
  if (!canWrite()) return '';
  return '<div class="row-actions">' + (extra || '') +
    '<button type="button" class="icon-btn" data-edit="' + esc(id) + '" title="' + esc(t('edit')) + '" aria-label="' + esc(t('edit')) + ' ' + esc(name || '') + '">' + icon('pencil') + '</button>' +
    '<button type="button" class="icon-btn danger" data-del="' + esc(id) + '" title="' + esc(t('delete')) + '" aria-label="' + esc(t('delete')) + ' ' + esc(name || '') + '">' + icon('trash') + '</button></div>';
}
function wireRowActions(el, onEdit, onDelete) {
  el.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => onEdit(b.dataset.edit)));
  el.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => onDelete(b.dataset.del)));
}
function filterTable(input, tbody) {
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    tbody.querySelectorAll('tr[data-search]').forEach((tr) => {
      tr.style.display = !q || tr.dataset.search.includes(q) ? '' : 'none';
    });
  });
}

/* ============================== dashboard ============================== */
function statusBadge(v) {
  if (v === true || v === 'up' || v === 'ok' || v === 'online' || v === 'healthy')
    return '<span class="badge ok">' + esc(t('up')) + '</span>';
  if (v === false || v === 'down' || v === 'error' || v === 'offline')
    return '<span class="badge bad">' + esc(t('down')) + '</span>';
  return '<span class="badge warn">' + esc(v == null ? t('unknown') : v) + '</span>';
}
function queriesTable(rows) {
  if (!rows || !rows.length) return emptyHtml();
  return '<div class="table-wrap"><table><thead><tr>' +
    [t('time'), t('client'), t('domain'), t('type'), t('result'), t('cache'), t('latency')]
      .map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
    rows.map((q) => '<tr>' +
      '<td class="nowrap">' + fmtDate(q.ts) + '</td>' +
      '<td class="mono ltr">' + esc(q.client_ip) + '</td>' +
      '<td class="mono ltr">' + esc(q.qname) + '</td>' +
      '<td><span class="tag">' + esc(q.qtype) + '</span></td>' +
      '<td>' + (q.blocked
        ? '<span class="badge bad">' + esc(t('blocked')) + '</span>'
        : '<span class="badge info plain">' + esc(q.result || '—') + '</span>') + '</td>' +
      '<td>' + (q.cache_hit ? '<span class="badge ok">' + esc(t('hit')) + '</span>' : '<span class="muted">' + esc(t('miss')) + '</span>') + '</td>' +
      '<td class="nowrap">' + (q.latency_ms == null ? '—' : num(q.latency_ms) + ' ms') + '</td></tr>').join('') +
    '</tbody></table></div>';
}
function rankList(rows, keyName) {
  if (!rows || !rows.length) return emptyHtml();
  const max = Math.max.apply(null, rows.map((r) => Number(r.count) || 0).concat([1]));
  return '<ol class="rank-list">' + rows.slice(0, 8).map((r, i) =>
    '<li><span class="rank-num">' + num(i + 1) + '</span><span class="rank-main">' +
    '<span class="name mono ltr" style="display:block">' + esc(r[keyName]) + '</span>' +
    '<span class="rank-bar" style="display:block;width:' + Math.max(2, (Number(r.count) || 0) / max * 100) + '%"></span></span>' +
    '<b>' + num(r.count) + '</b></li>').join('') + '</ol>';
}
VIEWS.dashboard = async (el) => {
  let d;
  try { d = await api('/api/v1/dashboard'); } catch (e) { return viewError(el, e); }
  const tot = d.totals || {}, health = d.health || {}, sys = d.system || {};
  const hitRate = tot.cache_hit_rate == null ? '—'
    : num(Math.round((Number(tot.cache_hit_rate) <= 1 ? Number(tot.cache_hit_rate) * 100 : Number(tot.cache_hit_rate)) * 10) / 10) +
      (state.lang === 'fa' ? '٪' : '%');
  const stats = [
    ['globe', t('zones_total'), num(tot.zones)],
    ['list', t('records_total'), num(tot.records)],
    ['activity', t('queries_today'), num(tot.queries_today)],
    ['ban', t('blocked_today'), num(tot.blocked_today)],
    ['zap', t('cache_hit'), hitRate],
    ['game', t('game_servers'), num(tot.game_servers)],
    ['users', t('users_total'), num(tot.users)],
  ];
  el.innerHTML =
    '<div class="toolbar"><span class="spacer"></span>' +
    '<button type="button" class="btn sm" id="dash-refresh">' + icon('refresh') + esc(t('refresh')) + '</button></div>' +
    '<div class="stats">' + stats.map((s) =>
      '<div class="stat"><div class="label">' + icon(s[0]) + esc(s[1]) + '</div><div class="value">' + esc(s[2]) + '</div></div>').join('') + '</div>' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('queries_24h')) + '</h2></div>' +
    '<div class="chart-box"><canvas id="qchart" height="240"></canvas><div class="chart-tip" id="chart-tip"></div></div>' +
    '<div class="legend"><span><i style="background:var(--accent)"></i>' + esc(t('queries')) + '</span>' +
    '<span><i style="background:var(--danger)"></i>' + esc(t('blocked')) + '</span></div></div>' +
    '<div class="grid cols-2">' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('top_domains')) + '</h2></div>' + rankList(d.top_domains, 'qname') + '</div>' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('top_clients')) + '</h2></div>' + rankList(d.top_clients, 'client_ip') + '</div></div>' +
    '<div class="grid cols-2">' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('health')) + '</h2></div><div class="health-grid">' +
    [['dns_udp', health.dns_udp], ['dns_tcp', health.dns_tcp], ['panel', health.panel], ['db', health.db]]
      .map((h) => '<div class="health-item"><div class="k">' + esc(t(h[0])) + '</div>' + statusBadge(h[1]) + '</div>').join('') +
    '</div><dl class="kv" style="margin-top:1rem"><dt>' + esc(t('uptime')) + '</dt><dd class="ltr">' + esc(fmtUptime(sys.uptime_seconds)) + '</dd>' +
    '<dt>' + esc(t('version')) + '</dt><dd class="mono ltr">' + esc(sys.version || '—') + '</dd></dl></div>' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('recent_queries')) + '</h2></div>' + queriesTable(d.recent_queries) + '</div></div>';
  document.getElementById('dash-refresh').addEventListener('click', () => renderShell());
  state.chartData = d.queries_24h || [];
  drawChart(state.chartData);
};
function drawChart(rows) {
  const canvas = document.getElementById('qchart');
  if (!canvas) return;
  const tip = document.getElementById('chart-tip');
  const css = getComputedStyle(document.documentElement);
  const cAccent = css.getPropertyValue('--accent').trim() || '#2dd4bf';
  const cDanger = css.getPropertyValue('--danger').trim() || '#fb7185';
  const cGrid = css.getPropertyValue('--border-soft').trim() || '#243152';
  const cText = css.getPropertyValue('--muted').trim() || '#94a3c4';
  const render = () => {
    const w = canvas.clientWidth, h = 240, dpr = window.devicePixelRatio || 1;
    if (!w) return;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr); ctx.clearRect(0, 0, w, h);
    const padL = 44, padR = 10, padT = 14, padB = 28;
    const iw = w - padL - padR, ih = h - padT - padB;
    const max = Math.max.apply(null, rows.map((r) => Number(r.count) || 0).concat([1]));
    ctx.font = '11px system-ui'; ctx.fillStyle = cText;
    for (let i = 0; i <= 4; i++) {
      const y = padT + ih - (ih * i / 4);
      ctx.strokeStyle = cGrid; ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + iw, y); ctx.stroke();
      ctx.textAlign = 'right'; ctx.fillText(String(Math.round(max * i / 4)), padL - 6, y + 4);
    }
    if (!rows.length) {
      ctx.textAlign = 'center'; ctx.fillText(t('empty'), padL + iw / 2, padT + ih / 2);
      return;
    }
    const slot = iw / rows.length, bw = Math.max(2, Math.min(26, slot * 0.62));
    rows.forEach((r, i) => {
      const x = padL + slot * i + (slot - bw) / 2;
      const bh = ih * (Number(r.count) || 0) / max;
      const blockedH = ih * (Number(r.blocked) || 0) / max;
      ctx.fillStyle = cAccent;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, padT + ih - bh, bw, bh, [3, 3, 0, 0]); else ctx.rect(x, padT + ih - bh, bw, bh);
      ctx.fill();
      if (blockedH > 0) { ctx.fillStyle = cDanger; ctx.fillRect(x, padT + ih - blockedH, bw, blockedH); }
      if (rows.length <= 24 && (i % Math.ceil(rows.length / 12) === 0)) {
        ctx.fillStyle = cText; ctx.textAlign = 'center';
        const label = typeof r.hour === 'string' && r.hour.includes('T')
          ? new Date(r.hour).toLocaleTimeString(locale(), { hour: '2-digit' })
          : String(r.hour);
        ctx.fillText(label, x + bw / 2, h - 8);
      }
    });
    canvas._geom = { padL, slot, padT, ih };
  };
  render();
  canvas.onmousemove = (e) => {
    if (!rows.length || !canvas._geom) return;
    const rect = canvas.getBoundingClientRect();
    const i = Math.floor((e.clientX - rect.left - canvas._geom.padL) / canvas._geom.slot);
    if (i < 0 || i >= rows.length) { tip.style.display = 'none'; return; }
    const r = rows[i];
    tip.textContent = String(r.hour) + ' — ' + t('queries') + ': ' + num(r.count) + ' · ' + t('blocked') + ': ' + num(r.blocked);
    tip.style.left = (canvas._geom.padL + canvas._geom.slot * (i + 0.5)) + 'px';
    tip.style.top = '30px'; tip.style.display = 'block';
  };
  canvas.onmouseleave = () => { tip.style.display = 'none'; };
  if (!drawChart._resizeWired) {
    drawChart._resizeWired = true;
    window.addEventListener('resize', () => { if (state.route === 'dashboard' && state.chartData) drawChart(state.chartData); });
  }
}

/* ============================== zones & records ============================== */
const RECORD_TYPES = ['A', 'AAAA', 'CNAME', 'MX', 'TXT', 'SRV', 'NS', 'PTR', 'CAA', 'SOA'];
async function loadZones() {
  state.zones = items(await api('/api/v1/zones'));
  return state.zones;
}
const zoneOptions = (selected) => state.zones.map((z) =>
  ({ value: z.id, label: z.name, _sel: sameId(z.id, selected) }));
VIEWS.zones = async (el) => {
  try { await loadZones(); } catch (e) { return viewError(el, e); }
  if (state.selectedZoneId != null && !state.zones.some((z) => sameId(z.id, state.selectedZoneId)))
    state.selectedZoneId = null;
  if (state.selectedZoneId == null && state.zones.length) state.selectedZoneId = state.zones[0].id;
  el.innerHTML =
    '<div class="card"><div class="card-head"><h2>' + esc(t('zones')) + '</h2><span class="spacer"></span>' +
    writeBtn('<button type="button" class="btn sm" id="zone-import">' + icon('upload') + esc(t('import_zone')) + '</button>' +
      '<button type="button" class="btn sm primary" id="zone-new">' + icon('plus') + esc(t('new_zone')) + '</button>') +
    '</div><div class="toolbar"><input class="input" id="zone-search" type="search" placeholder="' + esc(t('search')) + '"></div>' +
    '<div id="zone-list"></div></div><div id="zone-detail"></div>';
  renderZoneList(el);
  await renderZoneDetail(el);
  filterTable(document.getElementById('zone-search'), document.getElementById('zone-list'));
  if (canWrite()) {
    document.getElementById('zone-new').addEventListener('click', async () => {
      const v = await formModal({
        title: t('new_zone'), submitLabel: t('create'),
        fields: [{ name: 'name', label: t('zone_name'), required: true, ltr: true, placeholder: 'example.com', full: true }],
      });
      if (!v) return;
      try {
        const z = await api('/api/v1/zones', { method: 'POST', body: { name: v.name } });
        toast(t('created'), 'success');
        if (z && z.id != null) state.selectedZoneId = z.id;
        renderShell();
      } catch (e) { toastErr(e); }
    });
    document.getElementById('zone-import').addEventListener('click', async () => {
      const v = await formModal({
        title: t('import_zone'), submitLabel: t('import_zone'),
        intro: '<div class="info-box">' + esc(t('import_hint')) + '</div>',
        fields: [
          { name: 'name', label: t('zone_name') + ' (' + t('optional') + ')', ltr: true, placeholder: 'example.com', full: true },
          { name: 'file', label: t('file') + ' (JSON)', type: 'file', accept: '.json,application/json', required: true, full: true },
        ],
      });
      if (!v) return;
      try {
        const parsed = await readJsonFile(v.file);
        const records = Array.isArray(parsed) ? parsed
          : (parsed.records || (parsed.zone && parsed.zone.records) || null);
        const name = v.name || parsed.name || (parsed.zone && parsed.zone.name);
        if (!name || !Array.isArray(records)) throw new Error(t('invalid_json'));
        const z = await api('/api/v1/zones/import', { method: 'POST', body: { name, records } });
        toast(t('created'), 'success');
        if (z && z.id != null) state.selectedZoneId = z.id;
        renderShell();
      } catch (e) { toastErr(e); }
    });
  }
};
function renderZoneList(el) {
  const box = document.getElementById('zone-list');
  if (!state.zones.length) { box.innerHTML = emptyHtml(); return; }
  box.innerHTML = '<div class="table-wrap"><table><thead><tr><th>' + esc(t('name')) + '</th><th>' +
    esc(t('record_count')) + '</th><th>' + esc(t('created_at')) + '</th><th></th></tr></thead><tbody>' +
    state.zones.map((z) =>
      '<tr data-search="' + esc(String(z.name).toLowerCase()) + '" data-zone-row="' + esc(z.id) + '"' +
      (sameId(z.id, state.selectedZoneId) ? ' class="selected"' : '') + ' style="cursor:pointer">' +
      '<td class="mono ltr"><b>' + esc(z.name) + '</b></td>' +
      '<td>' + num(z.record_count != null ? z.record_count : (Array.isArray(z.records) ? z.records.length : null)) + '</td>' +
      '<td class="nowrap">' + fmtDate(z.created_at) + '</td>' +
      '<td>' + actionBtns(z.id, z.name) + '</td></tr>').join('') + '</tbody></table></div>';
  box.querySelectorAll('[data-zone-row]').forEach((tr) =>
    tr.addEventListener('click', async (e) => {
      if (e.target.closest('button')) return;
      state.selectedZoneId = idVal(tr.dataset.zoneRow);
      renderZoneList(el);
      await renderZoneDetail(el);
    }));
  wireRowActions(box,
    async (id) => {
      const z = state.zones.find((x) => sameId(x.id, id)); if (!z) return;
      const v = await formModal({
        title: t('edit_zone'), submitLabel: t('save'),
        fields: [{ name: 'name', label: t('zone_name'), required: true, ltr: true, value: z.name, full: true }],
      });
      if (!v) return;
      try {
        await api('/api/v1/zones/' + encodeURIComponent(id), { method: 'PUT', body: { name: v.name } });
        toast(t('updated'), 'success'); renderShell();
      } catch (e) { toastErr(e); }
    },
    async (id) => {
      const z = state.zones.find((x) => sameId(x.id, id)); if (!z) return;
      if (!(await confirmDelete(z.name))) return;
      try {
        await api('/api/v1/zones/' + encodeURIComponent(id), { method: 'DELETE' });
        if (sameId(state.selectedZoneId, id)) state.selectedZoneId = null;
        toast(t('deleted'), 'success'); renderShell();
      } catch (e) { toastErr(e); }
    });
}
async function renderZoneDetail(el) {
  const box = document.getElementById('zone-detail');
  if (!box) return;
  const zone = state.zones.find((z) => sameId(z.id, state.selectedZoneId));
  if (!zone) { box.innerHTML = '<div class="card">' + emptyHtml(t('select_zone')) + '</div>'; return; }
  box.innerHTML = '<div class="card"><div class="spinner"></div></div>';
  try {
    state.records = items(await api('/api/v1/zones/' + encodeURIComponent(zone.id) + '/records'));
  } catch (e) { box.innerHTML = '<div class="card">' + emptyHtml(e.message) + '</div>'; return; }
  box.innerHTML =
    '<div class="card"><div class="card-head"><h2>' + esc(t('records')) + ' — <span class="mono ltr">' + esc(zone.name) + '</span></h2>' +
    '<span class="spacer"></span>' +
    '<button type="button" class="btn sm" id="exp-json">' + icon('download') + esc(t('export_json')) + '</button>' +
    '<button type="button" class="btn sm" id="exp-bind">' + icon('download') + esc(t('export_bind')) + '</button>' +
    writeBtn('<button type="button" class="btn sm" id="zone-template">' + icon('zap') + esc(t('templates')) + '</button>' +
      '<button type="button" class="btn sm primary" id="rec-new">' + icon('plus') + esc(t('new_record')) + '</button>') +
    '</div><div class="toolbar"><input class="input" id="rec-search" type="search" placeholder="' + esc(t('search')) + '"></div>' +
    '<div id="rec-list"></div></div>';
  renderRecordList(el, zone);
  filterTable(document.getElementById('rec-search'), document.getElementById('rec-list'));
  document.getElementById('exp-json').addEventListener('click', () =>
    download('/api/v1/zones/' + encodeURIComponent(zone.id) + '/export?format=json', zone.name + '.json').catch(toastErr));
  document.getElementById('exp-bind').addEventListener('click', () =>
    download('/api/v1/zones/' + encodeURIComponent(zone.id) + '/export?format=bind', zone.name + '.zone').catch(toastErr));
  if (!canWrite()) return;
  document.getElementById('rec-new').addEventListener('click', () => recordModal(el, zone, null));
  document.getElementById('zone-template').addEventListener('click', async () => {
    const v = await formModal({
      title: t('templates'), submitLabel: t('apply_template'),
      intro: '<div class="info-box">' + esc(t('tpl_hint')) + '</div>',
      fields: [
        { name: 'template', label: t('template'), type: 'select', required: true, full: true, options: [
          { value: 'website', label: t('tpl_website') }, { value: 'email', label: t('tpl_email') },
          { value: 'minecraft', label: t('tpl_minecraft') }, { value: 'game', label: t('tpl_game') }] },
        { name: 'ip', label: t('ip'), ltr: true, placeholder: '203.0.113.10' },
        { name: 'hostname', label: t('hostname'), ltr: true, placeholder: 'play' },
        { name: 'port', label: t('port'), type: 'number', ltr: true, placeholder: '25565' },
        { name: 'mail_host', label: t('mail_host'), ltr: true, placeholder: 'mail.example.com' },
      ],
    });
    if (!v) return;
    const body = { template: v.template };
    if (v.ip) body.ip = v.ip;
    if (v.hostname) body.hostname = v.hostname;
    if (v.port) body.port = Number(v.port);
    if (v.mail_host) body.mail_host = v.mail_host;
    try {
      await api('/api/v1/zones/' + encodeURIComponent(zone.id) + '/templates', { method: 'POST', body });
      toast(t('created'), 'success');
      await renderZoneDetail(el);
    } catch (e) { toastErr(e); }
  });
}
function renderRecordList(el, zone) {
  const box = document.getElementById('rec-list');
  if (!state.records.length) { box.innerHTML = emptyHtml(); return; }
  box.innerHTML = '<div class="table-wrap"><table><thead><tr>' +
    [t('name'), t('type'), t('content'), 'TTL', t('priority'), t('port'), '']
      .map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
    state.records.map((r) =>
      '<tr data-search="' + esc((r.name + ' ' + r.type + ' ' + r.content).toLowerCase()) + '">' +
      '<td class="mono ltr">' + esc(r.name) + '</td>' +
      '<td><span class="tag">' + esc(r.type) + '</span></td>' +
      '<td class="mono ltr" style="word-break:break-all">' + esc(r.content) + '</td>' +
      '<td>' + num(r.ttl) + '</td><td>' + num(r.priority) + '</td><td>' + num(r.port) + '</td>' +
      '<td>' + actionBtns(r.id, r.name) + '</td></tr>').join('') + '</tbody></table></div>';
  wireRowActions(box,
    (id) => recordModal(el, zone, state.records.find((r) => sameId(r.id, id))),
    async (id) => {
      const r = state.records.find((x) => sameId(x.id, id)); if (!r) return;
      if (!(await confirmDelete(r.type + ' ' + r.name))) return;
      try {
        await api('/api/v1/records/' + encodeURIComponent(id), { method: 'DELETE' });
        toast(t('deleted'), 'success'); await renderZoneDetail(el);
      } catch (e) { toastErr(e); }
    });
}
async function recordModal(el, zone, rec) {
  const v = await formModal({
    title: rec ? t('edit_record') : t('new_record'), submitLabel: rec ? t('save') : t('create'),
    fields: [
      { name: 'name', label: t('record_name'), required: true, ltr: true, value: rec ? rec.name : '@', placeholder: '@ / www / play' },
      { name: 'type', label: t('type'), type: 'select', required: true, value: rec ? rec.type : 'A',
        options: RECORD_TYPES.map((x) => ({ value: x, label: x })) },
      { name: 'content', label: t('content'), required: true, ltr: true, full: true, value: rec ? rec.content : '', placeholder: '203.0.113.10' },
      { name: 'ttl', label: t('ttl'), type: 'number', ltr: true, min: 1, value: rec && rec.ttl != null ? rec.ttl : 3600 },
      { name: 'priority', label: t('priority'), type: 'number', ltr: true, value: rec && rec.priority != null ? rec.priority : '' },
      { name: 'port', label: t('port'), type: 'number', ltr: true, value: rec && rec.port != null ? rec.port : '' },
      { name: 'weight', label: t('weight'), type: 'number', ltr: true, value: rec && rec.weight != null ? rec.weight : '' },
    ],
  });
  if (!v) return;
  const body = { name: v.name, type: v.type, content: v.content, ttl: optNum(v.ttl) };
  if (v.priority !== '') body.priority = Number(v.priority);
  if (v.port !== '') body.port = Number(v.port);
  if (v.weight !== '') body.weight = Number(v.weight);
  try {
    if (rec) await api('/api/v1/records/' + encodeURIComponent(rec.id), { method: 'PUT', body });
    else await api('/api/v1/zones/' + encodeURIComponent(zone.id) + '/records', { method: 'POST', body });
    toast(rec ? t('updated') : t('created'), 'success');
    await renderZoneDetail(el);
  } catch (e) { toastErr(e); }
}

/* ============================== game servers ============================== */
VIEWS.games = async (el) => {
  let servers;
  try {
    servers = items(await api('/api/v1/game-servers'));
    if (canWrite()) await loadZones().catch(() => { state.zones = []; });
  } catch (e) { return viewError(el, e); }
  const statusOf = (s) => {
    const v = String(s.status || '').toLowerCase();
    if (v === 'online' || v === 'up' || v === 'ok') return '<span class="badge ok">' + esc(t('online')) + '</span>';
    if (v === 'offline' || v === 'down' || v === 'error') return '<span class="badge bad">' + esc(t('offline')) + '</span>';
    return '<span class="badge warn">' + esc(s.status || t('unknown')) + '</span>';
  };
  el.innerHTML =
    '<div class="card"><div class="card-head"><h2>' + esc(t('games')) + '</h2><span class="spacer"></span>' +
    '<button type="button" class="btn sm" id="games-refresh">' + icon('refresh') + esc(t('refresh')) + '</button>' +
    writeBtn('<button type="button" class="btn sm primary" id="game-new">' + icon('plus') + esc(t('new_server')) + '</button>') +
    '</div><div class="toolbar"><input class="input" id="game-search" type="search" placeholder="' + esc(t('search')) + '"></div>' +
    (servers.length
      ? '<div class="table-wrap"><table><thead><tr>' +
        [t('name'), t('game_type'), t('hostname'), t('current_ip'), t('status'), t('latency'), t('last_check'), '']
          .map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody id="game-tbody">' +
        servers.map((s) =>
          '<tr data-search="' + esc((s.name + ' ' + s.hostname + ' ' + (s.current_ip || s.ip || '')).toLowerCase()) + '">' +
          '<td><b>' + esc(s.name) + '</b></td><td><span class="tag">' + esc(s.game_type) + '</span></td>' +
          '<td class="mono ltr">' + esc(s.hostname) + (s.port ? ':' + esc(s.port) : '') + '</td>' +
          '<td class="mono ltr">' + esc(s.current_ip || s.ip || '—') +
          (s.backup_ip ? '<div class="small muted">' + esc(t('backup_ip')) + ': ' + esc(s.backup_ip) + '</div>' : '') + '</td>' +
          '<td>' + statusOf(s) + '</td>' +
          '<td class="nowrap">' + (s.latency_ms == null ? '—' : num(s.latency_ms) + ' ms') + '</td>' +
          '<td class="nowrap">' + fmtDate(s.last_check) + '</td>' +
          '<td>' + (canWrite()
            ? actionBtns(s.id, s.name,
              '<button type="button" class="btn sm" data-check="' + esc(s.id) + '">' + icon('activity') + esc(t('check_now')) + '</button>')
            : '') + '</td></tr>').join('') + '</tbody></table></div>'
      : emptyHtml()) + '</div>';
  filterTable(document.getElementById('game-search'), el);
  document.getElementById('games-refresh').addEventListener('click', () => renderShell());
  if (!canWrite()) return;
  document.getElementById('game-new').addEventListener('click', () => gameModal(null));
  wireRowActions(el,
    (id) => gameModal(servers.find((s) => sameId(s.id, id))),
    async (id) => {
      const s = servers.find((x) => sameId(x.id, id)); if (!s) return;
      if (!(await confirmDelete(s.name))) return;
      try {
        await api('/api/v1/game-servers/' + encodeURIComponent(id), { method: 'DELETE' });
        toast(t('deleted'), 'success'); renderShell();
      } catch (e) { toastErr(e); }
    });
  el.querySelectorAll('[data-check]').forEach((b) => b.addEventListener('click', async () => {
    b.disabled = true; b.textContent = t('checking');
    try {
      const updated = await api('/api/v1/game-servers/' + encodeURIComponent(b.dataset.check) + '/check',
        { method: 'POST', body: {} });
      const s = (updated && (updated.item || updated.server)) || updated || {};
      toast(t('checked').replace('{x}', s.status || t('unknown')), 'success');
      renderShell();
    } catch (e) { toastErr(e); b.disabled = false; b.textContent = t('check_now'); }
  }));
};
async function gameModal(s) {
  if (!state.zones.length) { try { await loadZones(); } catch (e) { /* shown below */ } }
  const v = await formModal({
    title: s ? t('edit_server') : t('new_server'), submitLabel: s ? t('save') : t('create'), wide: true,
    fields: [
      { name: 'name', label: t('game_name'), required: true, value: s ? s.name : '', placeholder: 'Survival' },
      { name: 'game_type', label: t('game_type'), type: 'select', required: true, value: s ? s.game_type : 'minecraft',
        options: [{ value: 'minecraft', label: 'Minecraft' }, { value: 'fivem', label: 'FiveM' }, { value: 'generic', label: t('tpl_game') }] },
      { name: 'zone_id', label: t('zone'), type: 'select', required: true, value: s ? s.zone_id : '',
        options: state.zones.map((z) => ({ value: z.id, label: z.name })) },
      { name: 'hostname', label: t('hostname'), required: true, ltr: true, value: s ? s.hostname : '', placeholder: 'play' },
      { name: 'ip', label: t('ip'), required: true, ltr: true, value: s ? s.ip : '', placeholder: '203.0.113.10' },
      { name: 'port', label: t('port'), type: 'number', ltr: true, value: s && s.port != null ? s.port : 25565 },
      { name: 'backup_ip', label: t('backup_ip') + ' (' + t('optional') + ')', ltr: true, value: s ? (s.backup_ip || '') : '' },
      { name: 'auto_revert', label: t('auto_revert'), type: 'checkbox', value: s ? !!s.auto_revert : true, full: true },
    ],
  });
  if (!v) return;
  const body = {
    name: v.name, game_type: v.game_type, zone_id: idVal(v.zone_id), hostname: v.hostname,
    ip: v.ip, port: optNum(v.port), backup_ip: v.backup_ip || null, auto_revert: v.auto_revert,
  };
  try {
    if (s) await api('/api/v1/game-servers/' + encodeURIComponent(s.id), { method: 'PUT', body });
    else await api('/api/v1/game-servers', { method: 'POST', body });
    toast(s ? t('updated') : t('created'), 'success'); renderShell();
  } catch (e) { toastErr(e); }
}

/* ============================== resolver ============================== */
VIEWS.resolver = async (el) => {
  let settings, profiles, clients, blocklist;
  try {
    [settings, profiles, clients, blocklist] = await Promise.all([
      api('/api/v1/settings').catch(() => ({})),
      api('/api/v1/profiles').then(items),
      api('/api/v1/resolver-clients').then(items),
      api('/api/v1/blocklist').then(items),
    ]);
  } catch (e) { return viewError(el, e); }
  state.profiles = profiles;
  const profileName = (id) => {
    const p = profiles.find((x) => sameId(x.id, id));
    return p ? p.name : (id == null ? '—' : '#' + id);
  };
  const blockOptions = ['nxdomain', 'zero'];
  const curBlock = settings.block_response || 'nxdomain';
  if (!blockOptions.includes(curBlock)) blockOptions.unshift(curBlock);
  const filteredBlock = blocklist.filter((b) => state.blockFilter === 'all' || b.list_type === state.blockFilter);

  el.innerHTML =
    /* settings */
    '<div class="card"><div class="card-head"><h2>' + esc(t('settings')) + '</h2>' +
    (isAdmin() ? '' : '<span class="sub">' + esc(t('admin_only_save')) + '</span>') + '</div>' +
    '<form id="settings-form"><div class="form-grid">' +
    fieldHtml({ name: 'upstreams', label: t('upstreams'), type: 'textarea', ltr: true, value: arrayToLines(settings.upstreams), placeholder: '1.1.1.1\n8.8.8.8' }) +
    fieldHtml({ name: 'allowed_cidrs', label: t('allowed_cidrs'), type: 'textarea', ltr: true, value: arrayToLines(settings.allowed_cidrs), placeholder: '0.0.0.0/0' }) +
    fieldHtml({ name: 'block_response', label: t('block_response'), type: 'select', value: curBlock,
      options: blockOptions.map((o) => ({ value: o, label: o })) }) +
    fieldHtml({ name: 'log_retention', label: t('log_retention'), type: 'number', ltr: true, min: 0,
      value: settings.log_retention != null ? settings.log_retention : '' }) +
    fieldHtml({ name: 'blocklist_enabled', label: t('blocklist_enabled'), type: 'checkbox', value: !!settings.blocklist_enabled, full: true }) +
    '</div>' + (isAdmin()
      ? '<button type="submit" class="btn primary">' + icon('check') + esc(t('save')) + '</button>'
      : '<button type="submit" class="btn primary" disabled title="' + esc(t('admin_only_save')) + '">' + esc(t('save')) + '</button>') +
    '</form></div>' +
    /* profiles */
    '<div class="card"><div class="card-head"><h2>' + esc(t('profiles')) + '</h2><span class="spacer"></span>' +
    writeBtn('<button type="button" class="btn sm primary" id="profile-new">' + icon('plus') + esc(t('new_profile')) + '</button>') + '</div>' +
    (profiles.length
      ? '<div class="table-wrap"><table><thead><tr><th>' + esc(t('name')) + '</th><th>' + esc(t('upstreams')) + '</th><th>' +
        esc(t('block_ads')) + '</th><th>' + esc(t('block_malware')) + '</th><th></th></tr></thead><tbody>' +
        profiles.map((p) => '<tr><td><b>' + esc(p.name) + '</b></td>' +
          '<td class="mono ltr">' + esc(linesToArray(p.upstreams).join(', ') || '—') + '</td>' +
          '<td>' + (p.block_ads ? '<span class="badge ok">' + esc(t('yes')) + '</span>' : '<span class="muted">' + esc(t('no')) + '</span>') + '</td>' +
          '<td>' + (p.block_malware ? '<span class="badge ok">' + esc(t('yes')) + '</span>' : '<span class="muted">' + esc(t('no')) + '</span>') + '</td>' +
          '<td>' + actionBtns(p.id, p.name) + '</td></tr>').join('') + '</tbody></table></div>'
      : emptyHtml()) + '</div>' +
    /* clients */
    '<div class="card"><div class="card-head"><h2>' + esc(t('resolver_clients')) + '</h2><span class="spacer"></span>' +
    writeBtn('<button type="button" class="btn sm primary" id="client-new">' + icon('plus') + esc(t('new_client')) + '</button>') + '</div>' +
    (clients.length
      ? '<div class="table-wrap"><table><thead><tr><th>' + esc(t('cidr')) + '</th><th>' + esc(t('profile')) + '</th><th></th></tr></thead><tbody>' +
        clients.map((c) => '<tr><td class="mono ltr">' + esc(c.cidr) + '</td><td>' + esc(c.profile_name || profileName(c.profile_id)) + '</td>' +
          '<td>' + (canWrite() ? '<div class="row-actions"><button type="button" class="icon-btn danger" data-client-del="' + esc(c.id) + '" title="' + esc(t('delete')) + '">' + icon('trash') + '</button></div>' : '') +
          '</td></tr>').join('') + '</tbody></table></div>'
      : emptyHtml()) + '</div>' +
    /* blocklist */
    '<div class="card"><div class="card-head"><h2>' + esc(t('blocklist')) + '</h2><span class="spacer"></span>' +
    '<span class="tabs">' + ['all', 'deny', 'allow'].map((f) =>
      '<button type="button" class="tab' + (state.blockFilter === f ? ' active' : '') + '" data-block-filter="' + f + '">' +
      esc(f === 'all' ? t('all') : t(f)) + '</button>').join('') + '</span>' +
    writeBtn('<button type="button" class="btn sm primary" id="block-new">' + icon('plus') + esc(t('add_domain')) + '</button>') + '</div>' +
    '<div class="toolbar"><input class="input" id="block-search" type="search" placeholder="' + esc(t('search')) + '"></div>' +
    (filteredBlock.length
      ? '<div class="table-wrap"><table><thead><tr><th>' + esc(t('domain')) + '</th><th>' + esc(t('list_type')) + '</th><th></th></tr></thead><tbody id="block-tbody">' +
        filteredBlock.map((b) => '<tr data-search="' + esc(String(b.domain).toLowerCase()) + '">' +
          '<td class="mono ltr">' + esc(b.domain) + '</td>' +
          '<td>' + (b.list_type === 'allow'
            ? '<span class="badge ok">' + esc(t('allow')) + '</span>'
            : '<span class="badge bad">' + esc(t('deny')) + '</span>') + '</td>' +
          '<td>' + (canWrite() ? '<div class="row-actions"><button type="button" class="icon-btn danger" data-block-del="' + esc(b.id) + '" title="' + esc(t('delete')) + '">' + icon('trash') + '</button></div>' : '') +
          '</td></tr>').join('') + '</tbody></table></div>'
      : emptyHtml()) + '</div>';

  /* settings save (admin only) */
  document.getElementById('settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!isAdmin()) return;
    const f = e.target;
    const body = {
      upstreams: linesToArray(f.upstreams.value),
      allowed_cidrs: linesToArray(f.allowed_cidrs.value),
      blocklist_enabled: f.blocklist_enabled.checked,
      block_response: f.block_response.value,
      log_retention: optNum(f.log_retention.value),
    };
    try {
      await api('/api/v1/settings', { method: 'PUT', body });
      toast(t('saved'), 'success');
    } catch (err) { toastErr(err); }
  });
  el.querySelectorAll('[data-block-filter]').forEach((b) =>
    b.addEventListener('click', () => { state.blockFilter = b.dataset.blockFilter; renderShell(); }));
  const bs = document.getElementById('block-search');
  if (bs) filterTable(bs, el);
  if (!canWrite()) return;

  document.getElementById('profile-new').addEventListener('click', () => profileModal(null));
  wireRowActions(el,
    (id) => profileModal(profiles.find((p) => sameId(p.id, id))),
    async (id) => {
      const p = profiles.find((x) => sameId(x.id, id)); if (!p) return;
      if (!(await confirmDelete(p.name))) return;
      try {
        await api('/api/v1/profiles/' + encodeURIComponent(id), { method: 'DELETE' });
        toast(t('deleted'), 'success'); renderShell();
      } catch (e) { toastErr(e); }
    });
  document.getElementById('client-new').addEventListener('click', async () => {
    if (!profiles.length) { toast(t('need_profile'), 'error'); return; }
    const v = await formModal({
      title: t('new_client'), submitLabel: t('create'),
      fields: [
        { name: 'cidr', label: t('cidr'), required: true, ltr: true, placeholder: '192.168.1.0/24' },
        { name: 'profile_id', label: t('profile'), type: 'select', required: true,
          options: profiles.map((p) => ({ value: p.id, label: p.name })) },
      ],
    });
    if (!v) return;
    try {
      await api('/api/v1/resolver-clients', { method: 'POST', body: { cidr: v.cidr, profile_id: idVal(v.profile_id) } });
      toast(t('created'), 'success'); renderShell();
    } catch (e) { toastErr(e); }
  });
  el.querySelectorAll('[data-client-del]').forEach((b) => b.addEventListener('click', async () => {
    const c = clients.find((x) => sameId(x.id, b.dataset.clientDel)); if (!c) return;
    if (!(await confirmDelete(c.cidr))) return;
    try {
      await api('/api/v1/resolver-clients/' + encodeURIComponent(c.id), { method: 'DELETE' });
      toast(t('deleted'), 'success'); renderShell();
    } catch (e) { toastErr(e); }
  }));
  document.getElementById('block-new').addEventListener('click', async () => {
    const v = await formModal({
      title: t('add_domain'), submitLabel: t('add'),
      fields: [
        { name: 'domain', label: t('domain'), required: true, ltr: true, placeholder: 'ads.example.com' },
        { name: 'list_type', label: t('list_type'), type: 'select', required: true,
          value: state.blockFilter === 'allow' ? 'allow' : 'deny',
          options: [{ value: 'deny', label: t('deny') }, { value: 'allow', label: t('allow') }] },
      ],
    });
    if (!v) return;
    try {
      await api('/api/v1/blocklist', { method: 'POST', body: { domain: v.domain, list_type: v.list_type } });
      toast(t('created'), 'success'); renderShell();
    } catch (e) { toastErr(e); }
  });
  el.querySelectorAll('[data-block-del]').forEach((b) => b.addEventListener('click', async () => {
    const item = blocklist.find((x) => sameId(x.id, b.dataset.blockDel)); if (!item) return;
    if (!(await confirmDelete(item.domain))) return;
    try {
      await api('/api/v1/blocklist/' + encodeURIComponent(item.id), { method: 'DELETE' });
      toast(t('deleted'), 'success'); renderShell();
    } catch (e) { toastErr(e); }
  }));
};
async function profileModal(p) {
  const v = await formModal({
    title: p ? t('edit_profile') : t('new_profile'), submitLabel: p ? t('save') : t('create'),
    fields: [
      { name: 'name', label: t('name'), required: true, full: true, value: p ? p.name : '' },
      { name: 'upstreams', label: t('upstreams'), type: 'textarea', ltr: true, full: true,
        value: p ? arrayToLines(p.upstreams) : '', placeholder: '1.1.1.1\n9.9.9.9' },
      { name: 'block_ads', label: t('block_ads'), type: 'checkbox', value: p ? !!p.block_ads : true },
      { name: 'block_malware', label: t('block_malware'), type: 'checkbox', value: p ? !!p.block_malware : true },
    ],
  });
  if (!v) return;
  const body = { name: v.name, upstreams: linesToArray(v.upstreams), block_ads: v.block_ads, block_malware: v.block_malware };
  try {
    if (p) await api('/api/v1/profiles/' + encodeURIComponent(p.id), { method: 'PUT', body });
    else await api('/api/v1/profiles', { method: 'POST', body });
    toast(p ? t('updated') : t('created'), 'success'); renderShell();
  } catch (e) { toastErr(e); }
}

/* ============================== DDNS ============================== */
VIEWS.ddns = async (el) => {
  let hosts;
  try {
    hosts = items(await api('/api/v1/ddns-hosts'));
    if (canWrite()) await loadZones().catch(() => { state.zones = []; });
  } catch (e) { return viewError(el, e); }
  const zoneName = (id) => {
    const z = state.zones.find((x) => sameId(x.id, id));
    return z ? z.name : (id == null ? '—' : '#' + id);
  };
  el.innerHTML =
    '<div class="card"><div class="card-head"><h2>' + esc(t('ddns_hosts')) + '</h2><span class="spacer"></span>' +
    '<button type="button" class="btn sm" id="ddns-refresh">' + icon('refresh') + esc(t('refresh')) + '</button>' +
    writeBtn('<button type="button" class="btn sm primary" id="ddns-new">' + icon('plus') + esc(t('new_ddns')) + '</button>') + '</div>' +
    (hosts.length
      ? '<div class="table-wrap"><table><thead><tr><th>' + esc(t('hostname')) + '</th><th>' + esc(t('zone')) + '</th><th>' +
        esc(t('current_ip')) + '</th><th>' + esc(t('last_update')) + '</th><th></th></tr></thead><tbody>' +
        hosts.map((h) => '<tr><td class="mono ltr"><b>' + esc(h.hostname) + '</b></td>' +
          '<td class="mono ltr">' + esc(h.zone_name || zoneName(h.zone_id)) + '</td>' +
          '<td class="mono ltr">' + esc(h.current_ip || h.ip || '—') + '</td>' +
          '<td class="nowrap">' + fmtDate(h.updated_at || h.last_update) + '</td>' +
          '<td>' + (canWrite()
            ? '<div class="row-actions">' +
              (h.update_url ? '<button type="button" class="icon-btn" data-copy-url="' + esc(h.id) + '" title="' + esc(t('copy')) + ' ' + esc(t('update_url')) + '">' + icon('copy') + '</button>' : '') +
              '<button type="button" class="icon-btn danger" data-del="' + esc(h.id) + '" title="' + esc(t('delete')) + '">' + icon('trash') + '</button></div>'
            : '') + '</td></tr>').join('') + '</tbody></table></div>'
      : emptyHtml()) + '</div>';
  document.getElementById('ddns-refresh').addEventListener('click', () => renderShell());
  if (!canWrite()) return;
  el.querySelectorAll('[data-copy-url]').forEach((b) => b.addEventListener('click', () => {
    const h = hosts.find((x) => sameId(x.id, b.dataset.copyUrl));
    if (h && h.update_url) copyText(h.update_url);
  }));
  el.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
    const h = hosts.find((x) => sameId(x.id, b.dataset.del)); if (!h) return;
    if (!(await confirmDelete(h.hostname))) return;
    try {
      await api('/api/v1/ddns-hosts/' + encodeURIComponent(h.id), { method: 'DELETE' });
      toast(t('deleted'), 'success'); renderShell();
    } catch (e) { toastErr(e); }
  }));
  document.getElementById('ddns-new').addEventListener('click', async () => {
    if (!state.zones.length) { try { await loadZones(); } catch (e) { toastErr(e); return; } }
    const v = await formModal({
      title: t('new_ddns'), submitLabel: t('create'),
      fields: [
        { name: 'zone_id', label: t('zone'), type: 'select', required: true,
          options: state.zones.map((z) => ({ value: z.id, label: z.name })) },
        { name: 'hostname', label: t('hostname'), required: true, ltr: true, placeholder: 'home' },
      ],
    });
    if (!v) return;
    try {
      const data = await api('/api/v1/ddns-hosts', {
        method: 'POST', body: { zone_id: idVal(v.zone_id), hostname: v.hostname },
      });
      const host = (data && (data.host || data.item)) || data || {};
      const token = (data && data.token) || host.token;
      const updateUrl = (data && data.update_url) || host.update_url;
      toast(t('created'), 'success');
      if (token || updateUrl) {
        await secretModal(t('new_ddns'), t('ddns_warn'), [
          { label: t('token'), value: token },
          { label: t('update_url'), value: updateUrl },
        ]);
      }
      renderShell();
    } catch (e) { toastErr(e); }
  });
};

/* ============================== users (admin) ============================== */
VIEWS.users = async (el) => {
  if (!isAdmin()) { state.route = 'dashboard'; return renderShell(); }
  let users;
  try { users = items(await api('/api/v1/users')); } catch (e) { return viewError(el, e); }
  el.innerHTML =
    '<div class="card"><div class="card-head"><h2>' + esc(t('users')) + '</h2><span class="spacer"></span>' +
    '<button type="button" class="btn sm primary" id="user-new">' + icon('plus') + esc(t('new_user')) + '</button></div>' +
    (users.length
      ? '<div class="table-wrap"><table><thead><tr><th>' + esc(t('username')) + '</th><th>' + esc(t('role')) + '</th><th>' +
        esc(t('two_factor')) + '</th><th>' + esc(t('created_at')) + '</th><th></th></tr></thead><tbody>' +
        users.map((u) => '<tr><td class="mono ltr"><b>' + esc(u.username) + '</b></td>' +
          '<td><span class="badge ' + (u.role === 'admin' ? 'info' : 'plain') + '">' + esc(t('role_' + u.role) || u.role) + '</span></td>' +
          '<td>' + (u.totp_enabled ? '<span class="badge ok">' + esc(t('totp_enabled')) + '</span>' : '<span class="muted">—</span>') + '</td>' +
          '<td class="nowrap">' + fmtDate(u.created_at) + '</td>' +
          '<td><div class="row-actions">' +
          '<button type="button" class="icon-btn" data-edit="' + esc(u.id) + '" title="' + esc(t('edit')) + '">' + icon('pencil') + '</button>' +
          (state.user && sameId(u.id, state.user.id)
            ? ''
            : '<button type="button" class="icon-btn danger" data-del="' + esc(u.id) + '" title="' + esc(t('delete')) + '">' + icon('trash') + '</button>') +
          '</div></td></tr>').join('') + '</tbody></table></div>'
      : emptyHtml()) + '</div>';
  const roleOptions = ['admin', 'operator', 'viewer'].map((r) => ({ value: r, label: t('role_' + r) }));
  document.getElementById('user-new').addEventListener('click', async () => {
    const v = await formModal({
      title: t('new_user'), submitLabel: t('create'),
      fields: [
        { name: 'username', label: t('username'), required: true, ltr: true, autocomplete: 'off' },
        { name: 'password', label: t('password'), type: 'password', required: true, ltr: true, autocomplete: 'new-password' },
        { name: 'role', label: t('role'), type: 'select', required: true, value: 'operator', options: roleOptions, full: true },
      ],
    });
    if (!v) return;
    try {
      await api('/api/v1/users', { method: 'POST', body: { username: v.username, password: v.password, role: v.role } });
      toast(t('created'), 'success'); renderShell();
    } catch (e) { toastErr(e); }
  });
  wireRowActions(el,
    async (id) => {
      const u = users.find((x) => sameId(x.id, id)); if (!u) return;
      const v = await formModal({
        title: t('edit_user') + ' — ' + u.username, submitLabel: t('save'),
        fields: [
          { name: 'role', label: t('role'), type: 'select', required: true, value: u.role, options: roleOptions, full: true },
          { name: 'password', label: t('new_password_optional'), type: 'password', ltr: true, full: true, autocomplete: 'new-password' },
        ],
      });
      if (!v) return;
      const body = { role: v.role };
      if (v.password) body.password = v.password;
      try {
        await api('/api/v1/users/' + encodeURIComponent(id), { method: 'PUT', body });
        toast(t('updated'), 'success'); renderShell();
      } catch (e) { toastErr(e); }
    },
    async (id) => {
      const u = users.find((x) => sameId(x.id, id)); if (!u) return;
      if (!(await confirmDelete(u.username))) return;
      try {
        await api('/api/v1/users/' + encodeURIComponent(id), { method: 'DELETE' });
        toast(t('deleted'), 'success'); renderShell();
      } catch (e) { toastErr(e); }
    });
};

/* ============================== security: API keys + 2FA ============================== */
VIEWS.security = async (el) => {
  let keys;
  try { keys = items(await api('/api/v1/api-keys')); } catch (e) { return viewError(el, e); }
  const setup = state.totpSetup;
  el.innerHTML =
    '<div class="card"><div class="card-head"><h2>' + esc(t('api_keys')) + '</h2><span class="spacer"></span>' +
    writeBtn('<button type="button" class="btn sm primary" id="key-new">' + icon('plus') + esc(t('new_key')) + '</button>') + '</div>' +
    (keys.length
      ? '<div class="table-wrap"><table><thead><tr><th>' + esc(t('key_name')) + '</th><th>' + esc(t('created_at')) + '</th><th>' +
        esc(t('last_used')) + '</th><th></th></tr></thead><tbody>' +
        keys.map((k) => '<tr><td><b>' + esc(k.name) + '</b>' +
          (k.prefix ? ' <span class="mono muted ltr">' + esc(k.prefix) + '…</span>' : '') + '</td>' +
          '<td class="nowrap">' + fmtDate(k.created_at) + '</td>' +
          '<td class="nowrap">' + (k.last_used_at || k.last_used ? fmtDate(k.last_used_at || k.last_used) : esc(t('never'))) + '</td>' +
          '<td>' + (canWrite()
            ? '<div class="row-actions"><button type="button" class="icon-btn danger" data-del="' + esc(k.id) + '" title="' + esc(t('delete')) + '">' + icon('trash') + '</button></div>'
            : '') + '</td></tr>').join('') + '</tbody></table></div>'
      : emptyHtml()) + '</div>' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('two_factor')) + '</h2>' +
    (state.user.totp_enabled ? '<span class="badge ok">' + esc(t('totp_enabled')) + '</span>' : '') + '</div>' +
    (setup
      ? '<div class="info-box">' + esc(t('totp_setup_hint')) + '</div>' +
        '<label class="small muted" style="font-weight:700">' + esc(t('totp_secret')) + '</label>' +
        '<div class="secret-box"><code>' + esc(setup.secret) + '</code>' +
        '<button type="button" class="btn" id="copy-secret">' + icon('copy') + esc(t('copy')) + '</button></div>' +
        (setup.otpauth_url
          ? '<label class="small muted" style="font-weight:700">' + esc(t('otpauth_url')) + '</label>' +
            '<div class="secret-box"><code>' + esc(setup.otpauth_url) + '</code>' +
            '<button type="button" class="btn" id="copy-otpauth">' + icon('copy') + esc(t('copy')) + '</button></div>'
          : '') +
        '<form id="totp-enable-form"><div class="field" style="max-width:260px"><label>' + esc(t('totp')) + '</label>' +
        '<input class="input" name="code" inputmode="numeric" autocomplete="one-time-code" dir="ltr" required placeholder="123456"></div>' +
        '<button type="submit" class="btn primary">' + icon('shield') + esc(t('totp_enable')) + '</button></form>'
      : '<div class="toolbar" style="margin-bottom:0">' +
        '<button type="button" class="btn primary" id="totp-setup-btn">' + icon('shield') + esc(t('totp_setup')) + '</button></div>') +
    '<hr style="border:none;border-top:1px solid var(--border-soft);margin:1.4rem 0">' +
    '<form id="totp-disable-form"><div class="field" style="max-width:320px"><label>' + esc(t('password')) + '</label>' +
    '<input class="input" name="password" type="password" autocomplete="current-password" dir="ltr" required>' +
    '<div class="hint">' + esc(t('totp_disable_hint')) + '</div></div>' +
    '<button type="submit" class="btn danger">' + esc(t('totp_disable')) + '</button></form></div>';

  if (canWrite()) {
    document.getElementById('key-new').addEventListener('click', async () => {
      const v = await formModal({
        title: t('new_key'), submitLabel: t('create'),
        fields: [{ name: 'name', label: t('key_name'), required: true, full: true }],
      });
      if (!v) return;
      try {
        const data = await api('/api/v1/api-keys', { method: 'POST', body: { name: v.name } });
        const key = data && (data.key || data.api_key || (data.item && data.item.key));
        toast(t('created'), 'success');
        if (key) await secretModal(t('new_key'), t('key_warn'), [{ label: t('api_keys'), value: key }]);
        renderShell();
      } catch (e) { toastErr(e); }
    });
    el.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
      const k = keys.find((x) => sameId(x.id, b.dataset.del)); if (!k) return;
      if (!(await confirmDelete(k.name))) return;
      try {
        await api('/api/v1/api-keys/' + encodeURIComponent(k.id), { method: 'DELETE' });
        toast(t('deleted'), 'success'); renderShell();
      } catch (e) { toastErr(e); }
    }));
  }
  const setupBtn = document.getElementById('totp-setup-btn');
  if (setupBtn) setupBtn.addEventListener('click', async () => {
    setupBtn.disabled = true;
    try {
      state.totpSetup = await api('/api/v1/auth/totp/setup', { method: 'POST', body: {} });
      renderShell();
    } catch (e) { toastErr(e); setupBtn.disabled = false; }
  });
  const copySecret = document.getElementById('copy-secret');
  if (copySecret) copySecret.addEventListener('click', () => copyText(state.totpSetup.secret));
  const copyOtp = document.getElementById('copy-otpauth');
  if (copyOtp) copyOtp.addEventListener('click', () => copyText(state.totpSetup.otpauth_url));
  const enableForm = document.getElementById('totp-enable-form');
  if (enableForm) enableForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/v1/auth/totp/enable', { method: 'POST', body: { code: e.target.code.value.trim() } });
      state.totpSetup = null;
      if (state.user) state.user.totp_enabled = true;
      toast(t('updated'), 'success'); renderShell();
    } catch (err) { toastErr(err); }
  });
  document.getElementById('totp-disable-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/v1/auth/totp/disable', { method: 'POST', body: { password: e.target.password.value } });
      state.totpSetup = null;
      if (state.user) state.user.totp_enabled = false;
      toast(t('updated'), 'success'); renderShell();
    } catch (err) { toastErr(err); }
  });
};

/* ============================== logs ============================== */
VIEWS.logs = async (el) => {
  const tab = state.logTab;
  let rows;
  try {
    rows = items(await api('/api/v1/' + (tab === 'audit' ? 'audit' : 'queries') + '?limit=' + state.logLimit));
  } catch (e) { return viewError(el, e); }
  const body = tab === 'audit'
    ? (rows.length
      ? '<div class="table-wrap"><table><thead><tr><th>' + esc(t('time')) + '</th><th>' + esc(t('username')) + '</th><th>' +
        esc(t('action')) + '</th><th>' + esc(t('details')) + '</th><th>IP</th></tr></thead><tbody>' +
        rows.map((r) => '<tr data-search="' + esc(((r.username || '') + ' ' + (r.action || '') + ' ' + (r.details || '')).toLowerCase()) + '">' +
          '<td class="nowrap">' + fmtDate(r.ts) + '</td><td class="mono ltr">' + esc(r.username) + '</td>' +
          '<td><span class="tag">' + esc(r.action) + '</span></td>' +
          '<td style="word-break:break-word">' + esc(typeof r.details === 'object' && r.details ? JSON.stringify(r.details) : r.details) + '</td>' +
          '<td class="mono ltr">' + esc(r.ip) + '</td></tr>').join('') + '</tbody></table></div>'
      : emptyHtml())
    : queriesTable(rows);
  el.innerHTML =
    '<div class="card"><div class="card-head"><h2>' + esc(t('logs')) + '</h2><span class="spacer"></span>' +
    '<span class="tabs">' +
    '<button type="button" class="tab' + (tab === 'queries' ? ' active' : '') + '" data-log-tab="queries">' + esc(t('queries_log')) + '</button>' +
    '<button type="button" class="tab' + (tab === 'audit' ? ' active' : '') + '" data-log-tab="audit">' + esc(t('audit_log')) + '</button></span>' +
    '<label class="small muted">' + esc(t('limit')) + ' <select class="input" id="log-limit" style="width:auto;display:inline-block;padding:.35rem .6rem">' +
    [50, 100, 500].map((n) => '<option value="' + n + '"' + (state.logLimit === n ? ' selected' : '') + '>' + num(n) + '</option>').join('') +
    '</select></label>' +
    '<button type="button" class="btn sm" id="logs-refresh">' + icon('refresh') + esc(t('refresh')) + '</button></div>' +
    (tab === 'audit' ? '<div class="toolbar"><input class="input" id="log-search" type="search" placeholder="' + esc(t('search')) + '"></div>' : '') +
    body + '</div>';
  el.querySelectorAll('[data-log-tab]').forEach((b) =>
    b.addEventListener('click', () => { state.logTab = b.dataset.logTab; renderShell(); }));
  document.getElementById('log-limit').addEventListener('change', (e) => {
    state.logLimit = Number(e.target.value); renderShell();
  });
  document.getElementById('logs-refresh').addEventListener('click', () => renderShell());
  const ls = document.getElementById('log-search');
  if (ls) filterTable(ls, el);
};

/* ============================== tools ============================== */
VIEWS.tools = async (el) => {
  el.innerHTML =
    '<div class="card"><div class="card-head"><h2>' + esc(t('lookup')) + '</h2></div>' +
    '<form id="lookup-form"><div class="form-grid">' +
    fieldHtml({ name: 'name', label: t('lookup_name'), required: true, ltr: true, placeholder: 'example.com' }) +
    fieldHtml({ name: 'type', label: t('type'), type: 'select', value: 'A', options: RECORD_TYPES.map((x) => ({ value: x, label: x })) }) +
    fieldHtml({ name: 'source', label: t('source'), type: 'select', value: 'local',
      options: [{ value: 'local', label: t('src_local') }, { value: 'upstream', label: t('src_upstream') }] }) +
    '</div><button type="submit" class="btn primary" id="lookup-btn">' + icon('search') + esc(t('run_lookup')) + '</button></form>' +
    '<div id="lookup-result" style="margin-top:1.2rem"></div></div>' +
    (isAdmin()
      ? '<div class="card"><div class="card-head"><h2>' + esc(t('backup')) + '</h2>' +
        '<span class="sub">' + esc(t('backup_hint')) + '</span></div>' +
        '<div class="toolbar" style="margin-bottom:0">' +
        '<button type="button" class="btn" id="backup-export">' + icon('download') + esc(t('backup_export')) + '</button>' +
        '<label class="btn" for="backup-file" style="cursor:pointer">' + icon('upload') + esc(t('backup_restore')) + '</label>' +
        '<input type="file" id="backup-file" accept=".json,application/json" hidden></div></div>'
      : '');
  document.getElementById('lookup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target, btn = document.getElementById('lookup-btn');
    const out = document.getElementById('lookup-result');
    btn.disabled = true;
    out.innerHTML = '<div class="spinner"></div>';
    try {
      const data = await api('/api/v1/tools/lookup', {
        method: 'POST',
        body: { name: f.name.value.trim(), type: f.type.value, source: f.source.value },
      });
      const answers = (data && data.answers) || [];
      out.innerHTML =
        '<div class="toolbar"><span class="badge info plain">' + esc(t('rcode')) + ': ' + esc(data.rcode != null ? data.rcode : '—') + '</span>' +
        '<span class="badge plain">' + esc(t('latency')) + ': ' + (data.latency_ms == null ? '—' : num(data.latency_ms) + ' ms') + '</span></div>' +
        (answers.length
          ? '<div class="table-wrap"><table><thead><tr><th>' + esc(t('name')) + '</th><th>' + esc(t('type')) + '</th><th>TTL</th><th>' +
            esc(t('content')) + '</th></tr></thead><tbody>' +
            answers.map((a) => '<tr><td class="mono ltr">' + esc(a.name) + '</td>' +
              '<td><span class="tag">' + esc(a.type) + '</span></td><td>' + num(a.ttl) + '</td>' +
              '<td class="mono ltr" style="word-break:break-all">' + esc(a.content) + '</td></tr>').join('') +
            '</tbody></table></div>'
          : emptyHtml(t('no_answers')));
    } catch (err) {
      out.innerHTML = emptyHtml(err.message);
      toastErr(err);
    } finally { btn.disabled = false; }
  });
  if (isAdmin()) {
    document.getElementById('backup-export').addEventListener('click', () =>
      download('/api/v1/backup/export', 'giksdns-backup.json').catch(toastErr));
    document.getElementById('backup-file').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      let parsed;
      try { parsed = await readJsonFile(file); } catch (err) { toastErr(err); return; }
      const ok = await confirmModal(t('restore_confirm'), t('backup_restore'), t('backup_restore'));
      if (!ok) return;
      try {
        const backup = parsed && parsed.backup ? parsed.backup : parsed;
        await api('/api/v1/backup/restore', { method: 'POST', body: { backup } });
        toast(t('restore_done'), 'success');
      } catch (err) { toastErr(err); }
    });
  }
};

/* ============================== init ============================== */
(async function init() {
  applyPrefs();
  document.getElementById('root').innerHTML = '<div class="spinner" role="status"></div>';
  try {
    const data = await api('/api/v1/auth/me', { noAuthRedirect: true });
    state.user = data.user; state.csrf = data.csrf_token;
    renderShell();
  } catch (e) {
    renderLogin();
  }
})();
