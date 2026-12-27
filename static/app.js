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
  analytics:'آنالیتیکس', clients:'کلاینت‌ها', upstreams_nav:'آپ‌استریم‌ها', blocklist_nav:'لیست مسدودسازی',
  settings_nav:'تنظیمات', nav_overview:'نمای کلی', nav_dns:'DNS', nav_system:'سیستم',
  public_dns:'سرور DNS عمومی شما', public_dns_sub:'این سرور همین حالا یک سرور DNS عمومی است؛ هر کسی می‌تواند با همین آدرس‌ها به آن وصل شود.',
  dns_address:'آدرس DNS (UDP/TCP)', doh_address:'DNS-over-HTTPS (DoH)', dot_address:'DNS-over-TLS (DoT)',
  online_svc:'آنلاین', offline_svc:'آفلاین', connect_windows:'ویندوز', connect_android:'اندروید', connect_ios:'آیفون / iOS',
  connect_windows_hint:'تنظیمات ← شبکه ← آداپتور ← IPv4 ← DNS ترجیحی را همین IP بگذارید.',
  connect_android_hint:'تنظیمات ← شبکه ← DNS خصوصی ← نام میزبان DoT را وارد کنید، یا در وای‌فای DNS را دستی همین IP بگذارید.',
  connect_ios_hint:'تنظیمات ← وای‌فای ← (i) ← پیکربندی DNS ← دستی ← همین IP را اضافه کنید.',
  queries_24:'کوئری ۲۴ ساعت', blocked_24:'مسدودشده ۲۴ ساعت', avg_latency:'میانگین تأخیر',
  unique_clients:'کلاینت یکتا', cache_size:'حجم کش', cache_hits:'برخورد کش', cache_misses:'عدم برخورد کش',
  rate_limited:'محدودشده (Rate limit)', protocol_mix:'ترکیب پروتکل‌ها', result_mix:'نتایج پاسخ',
  qtype_mix:'انواع کوئری', live_feed:'فید زندهٔ کوئری‌ها', live:'زنده', paused:'متوقف',
  upstream_health:'سلامت آپ‌استریم‌ها', blocklist_stats:'آمار لیست مسدودسازی',
  remote_domains:'دامنه‌های لیست راه‌دور', custom_domains:'دامنه‌های سفارشی', last_refresh:'آخرین به‌روزرسانی لیست',
  refresh_blocklist:'به‌روزرسانی لیست‌ها', refreshing:'در حال به‌روزرسانی…', refreshed:'لیست به‌روزرسانی شد: {x} دامنه',
  range_1h:'۱ ساعت', range_24h:'۲۴ ساعت', range_7d:'۷ روز', p95_latency:'تأخیر p95',
  total_queries:'مجموع کوئری‌ها', client_name:'نام کلاینت', enabled:'فعال', disabled:'غیرفعال',
  rate_limit_qps:'محدودیت نرخ (کوئری/ثانیه)', note:'یادداشت', edit_client:'ویرایش کلاینت',
  queries_count:'تعداد کوئری', test_upstreams:'تست آپ‌استریم‌ها', testing:'در حال تست…',
  test_results:'نتایج تست', upstream_ok:'پاسخ می‌دهد', upstream_fail:'بدون پاسخ',
  public_resolver:'ریزالور عمومی (همه بتوانند وصل شوند)', doh_public:'DoH عمومی (بدون ورود)',
  dot_enabled:'فعال بودن DoT (پورت ۸۵۳)', rate_limit_burst:'ظرفیت انفجاری محدودیت نرخ (burst)',
  blocklist_urls:'آدرس لیست‌های مسدودسازی راه‌دور (هر خط یکی)',
  cache_enabled:'فعال بودن کش', cache_max_entries:'حداکثر ورودی کش',
  cache_min_ttl:'حداقل TTL کش (ثانیه)', cache_max_ttl:'حداکثر TTL کش (ثانیه)',
  public_resolver_warn:'با فعال بودن ریزالور عمومی، هر کسی در اینترنت می‌تواند از DNS شما استفاده کند؛ محدودیت نرخ را فعال نگه دارید.',
  general_settings:'تنظیمات عمومی و عمومی‌سازی', no_data:'داده‌ای نیست', of_total:'از مجموع',
  errors:'خطاها', panel_domain:'دامنهٔ پنل',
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
  analytics:'Analytics', clients:'Clients', upstreams_nav:'Upstreams', blocklist_nav:'Blocklist',
  settings_nav:'Settings', nav_overview:'Overview', nav_dns:'DNS', nav_system:'System',
  public_dns:'Your public DNS server', public_dns_sub:'This server is already a public DNS server — anyone can connect using these addresses.',
  dns_address:'DNS address (UDP/TCP)', doh_address:'DNS-over-HTTPS (DoH)', dot_address:'DNS-over-TLS (DoT)',
  online_svc:'Online', offline_svc:'Offline', connect_windows:'Windows', connect_android:'Android', connect_ios:'iPhone / iOS',
  connect_windows_hint:'Settings → Network → adapter → IPv4 → set Preferred DNS to this IP.',
  connect_android_hint:'Settings → Network → Private DNS → enter the DoT hostname, or set DNS manually to this IP on Wi-Fi.',
  connect_ios_hint:'Settings → Wi-Fi → (i) → Configure DNS → Manual → add this IP.',
  queries_24:'Queries (24h)', blocked_24:'Blocked (24h)', avg_latency:'Avg latency',
  unique_clients:'Unique clients', cache_size:'Cache size', cache_hits:'Cache hits', cache_misses:'Cache misses',
  rate_limited:'Rate limited', protocol_mix:'Protocol mix', result_mix:'Response results',
  qtype_mix:'Query types', live_feed:'Live query feed', live:'Live', paused:'Paused',
  upstream_health:'Upstream health', blocklist_stats:'Blocklist stats',
  remote_domains:'Remote list domains', custom_domains:'Custom domains', last_refresh:'Last list refresh',
  refresh_blocklist:'Refresh lists', refreshing:'Refreshing…', refreshed:'Lists refreshed: {x} domains',
  range_1h:'1 hour', range_24h:'24 hours', range_7d:'7 days', p95_latency:'p95 latency',
  total_queries:'Total queries', client_name:'Client name', enabled:'Enabled', disabled:'Disabled',
  rate_limit_qps:'Rate limit (queries/sec)', note:'Note', edit_client:'Edit client',
  queries_count:'Queries', test_upstreams:'Test upstreams', testing:'Testing…',
  test_results:'Test results', upstream_ok:'Responding', upstream_fail:'No response',
  public_resolver:'Public resolver (anyone may connect)', doh_public:'Public DoH (no sign-in)',
  dot_enabled:'DoT enabled (port 853)', rate_limit_burst:'Rate-limit burst capacity',
  blocklist_urls:'Remote blocklist URLs (one per line)',
  cache_enabled:'Cache enabled', cache_max_entries:'Max cache entries',
  cache_min_ttl:'Min cache TTL (seconds)', cache_max_ttl:'Max cache TTL (seconds)',
  public_resolver_warn:'With the public resolver on, anyone on the internet can use your DNS — keep rate limiting enabled.',
  general_settings:'General & public access settings', no_data:'No data', of_total:'of total',
  errors:'Errors', panel_domain:'Panel domain',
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
  totpSetup: null, chartData: null, analyticsHours: 24, liveTimer: null,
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
  chart:'<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
  gauge:'<path d="M4 14a8 8 0 1 1 16 0"/><path d="M12 14l4-4"/><path d="M2 20h20"/>',
  filter:'<path d="M3 5h18l-7 8v6l-4-2v-4L3 5z"/>',
  gear:'<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>',
  wifi:'<path d="M2.5 9a15 15 0 0 1 19 0M5.5 12.5a10.5 10.5 0 0 1 13 0M8.6 16a6 6 0 0 1 6.8 0"/><circle cx="12" cy="19.4" r="1.1" fill="currentColor"/>',
  monitor:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M9 20h6M12 16v4"/>',
  phone:'<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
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
    '<div class="login-wrap"><div class="radar" aria-hidden="true"><span class="sweep"></span>' +
    '<span class="ring"></span><span class="ring"></span><span class="ring"></span><span class="ring"></span></div>' +
    '<div class="login-tools">' + prefButtons() + '</div>' +
    '<div class="login-card">' + logo() +
    '<p class="login-sub">' + esc(t('app_sub')) + '</p>' +
    '<div class="login-pills"><span class="badge ok">UDP/TCP 53</span><span class="badge ok">DoH</span>' +
    '<span class="badge ok">DoT 853</span><span class="badge info plain">' + esc(t('public_dns')) + '</span></div>' +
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
  { group: 'nav_overview' },
  { route: 'dashboard', icon: 'grid', label: 'dashboard' },
  { route: 'analytics', icon: 'chart', label: 'analytics' },
  { group: 'nav_dns' },
  { route: 'zones', icon: 'globe', label: 'zones' },
  { route: 'games', icon: 'game', label: 'games' },
  { route: 'clients', icon: 'users', label: 'clients' },
  { route: 'upstreams', icon: 'server', label: 'upstreams_nav' },
  { route: 'blocklist', icon: 'filter', label: 'blocklist_nav' },
  { route: 'resolver', icon: 'gauge', label: 'resolver' },
  { route: 'ddns', icon: 'refresh', label: 'ddns' },
  { group: 'nav_system' },
  { route: 'settings', icon: 'gear', label: 'settings_nav' },
  { route: 'users', icon: 'users', label: 'users', admin: true },
  { route: 'security', icon: 'shield', label: 'security' },
  { route: 'logs', icon: 'list', label: 'logs' },
  { route: 'tools', icon: 'wrench', label: 'tools' },
];
const VIEWS = {}; /* filled below */
function renderShell() {
  if (!state.user) return renderLogin();
  if (state.route === 'users' && !isAdmin()) state.route = 'dashboard';
  if (state.liveTimer) { clearInterval(state.liveTimer); state.liveTimer = null; }
  const nav = NAV.filter((n) => !n.admin || isAdmin()).map((n) => n.group
    ? '<div class="nav-group">' + esc(t(n.group)) + '</div>'
    : '<button type="button" class="nav-item' + (state.route === n.route ? ' active' : '') +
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
    '<span class="live-dot" aria-hidden="true"></span>' +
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
    if (state.liveTimer) { clearInterval(state.liveTimer); state.liveTimer = null; }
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
    '<span class="rank-track" style="display:block"><span class="rank-bar" style="display:block;width:' + Math.max(2, (Number(r.count) || 0) / max * 100) + '%"></span></span></span>' +
    '<b>' + num(r.count) + '</b></li>').join('') + '</ol>';
}
/* ---- chart helpers (canvas/SVG, offline-safe) ---- */
const cssVar = (name, fallback) =>
  (getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback);
const pct = (v) => {
  if (v == null || isNaN(Number(v))) return '—';
  const n = Number(v) <= 1 ? Number(v) * 100 : Number(v);
  return num(Math.round(n * 10) / 10) + (state.lang === 'fa' ? '٪' : '%');
};
function sparkline(rows, key, color) {
  const vals = (rows || []).map((r) => Number(r[key]) || 0);
  if (vals.length < 2) return '';
  const max = Math.max.apply(null, vals.concat([1]));
  const w = 160, h = 30;
  const pts = vals.map((v, i) =>
    (i / (vals.length - 1) * w).toFixed(1) + ',' + (h - 3 - (v / max) * (h - 7)).toFixed(1)).join(' ');
  return '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true">' +
    '<polygon points="0,' + h + ' ' + pts + ' ' + w + ',' + h + '" fill="' + color + '" opacity="0.16"/>' +
    '<polyline points="' + pts + '" fill="none" stroke="' + color + '" stroke-width="2" stroke-linejoin="round"/></svg>';
}
function deltaHtml(rows, key) {
  const vals = (rows || []).map((r) => Number(r[key]) || 0);
  if (vals.length < 4) return '';
  const half = Math.floor(vals.length / 2);
  const a = vals.slice(0, half).reduce((x, y) => x + y, 0);
  const b = vals.slice(half).reduce((x, y) => x + y, 0);
  if (!a) return '';
  const d = Math.round((b - a) / a * 100);
  return '<span class="delta ' + (d >= 0 ? 'up' : 'down') + '">' + (d >= 0 ? '▲ ' : '▼ ') + num(Math.abs(d)) +
    (state.lang === 'fa' ? '٪' : '%') + '</span>';
}
const DONUT_COLORS = ['#9acd32', '#5f9e4d', '#c6e265', '#3f6d33', '#e3c565', '#8fc7a8', '#f08a6b'];
function drawDonut(canvas, rows) {
  if (!canvas) return;
  const size = 172, dpr = window.devicePixelRatio || 1;
  canvas.width = size * dpr; canvas.height = size * dpr;
  const ctx = canvas.getContext('2d'); ctx.scale(dpr, dpr);
  const total = rows.reduce((a, r) => a + (Number(r.count) || 0), 0);
  const cx = size / 2, cy = size / 2, rO = 78, rI = 54;
  ctx.clearRect(0, 0, size, size);
  if (!total) {
    ctx.beginPath(); ctx.arc(cx, cy, (rO + rI) / 2, 0, Math.PI * 2);
    ctx.strokeStyle = cssVar('--surface4', '#27492f'); ctx.lineWidth = rO - rI; ctx.stroke();
    return;
  }
  let ang = -Math.PI / 2;
  rows.forEach((r, i) => {
    const frac = (Number(r.count) || 0) / total;
    if (!frac) return;
    const end = ang + frac * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx, cy, rO, ang, end); ctx.arc(cx, cy, rI, end, ang, true); ctx.closePath();
    ctx.fillStyle = DONUT_COLORS[i % DONUT_COLORS.length]; ctx.fill();
    ang = end;
  });
}
function donutCard(title, rows, centerLabel) {
  rows = (rows || []).filter((r) => Number(r.count) > 0);
  const total = rows.reduce((a, r) => a + Number(r.count), 0);
  const id = 'donut-' + Math.random().toString(36).slice(2, 8);
  const html = '<div class="card"><div class="card-head"><h2>' + esc(title) + '</h2></div>' +
    (rows.length
      ? '<div class="donut-wrap"><div class="donut-box"><canvas id="' + id + '"></canvas>' +
        '<div class="donut-center"><b>' + num(total) + '</b><span>' + esc(centerLabel || t('total_queries')) + '</span></div></div>' +
        '<div class="legend" style="flex-direction:column;gap:.45rem;margin-top:0">' +
        rows.map((r, i) => '<span><i style="background:' + DONUT_COLORS[i % DONUT_COLORS.length] +
          ';color:' + DONUT_COLORS[i % DONUT_COLORS.length] + '"></i><span class="mono ltr">' + esc(r.name) + '</span> — <b>' +
          num(r.count) + '</b> <span class="muted">(' + pct(total ? r.count / total : 0) + ')</span></span>').join('') +
        '</div></div>'
      : emptyHtml(t('no_data'))) + '</div>';
  return { html, mount: () => drawDonut(document.getElementById(id), rows) };
}
function barsCard(title, rows, kindOf) {
  rows = (rows || []).slice(0, 8);
  const max = Math.max.apply(null, rows.map((r) => Number(r.count) || 0).concat([1]));
  return '<div class="card"><div class="card-head"><h2>' + esc(title) + '</h2></div>' +
    (rows.length
      ? '<div class="bar-rows">' + rows.map((r) =>
          '<div class="bar-row"><span class="bar-name mono ltr">' + esc(r.name) + '</span>' +
          '<span class="bar-track"><span class="bar-fill ' + (kindOf ? kindOf(r) : '') +
          '" style="display:block;width:' + Math.max(2, (Number(r.count) || 0) / max * 100) + '%"></span></span>' +
          '<b>' + num(r.count) + '</b></div>').join('') + '</div>'
      : emptyHtml(t('no_data'))) + '</div>';
}
function gaugeHtml(value01, label) {
  const v = Math.max(0, Math.min(1, Number(value01) || 0));
  const r = 54, c = 2 * Math.PI * r;
  return '<div class="gauge-ring"><svg viewBox="0 0 128 128">' +
    '<circle cx="64" cy="64" r="' + r + '" fill="none" stroke="' + cssVar('--surface4', '#27492f') + '" stroke-width="11"/>' +
    '<circle cx="64" cy="64" r="' + r + '" fill="none" stroke="url(#gaugeGrad)" stroke-width="11" stroke-linecap="round" ' +
    'stroke-dasharray="' + (c * v).toFixed(1) + ' ' + c.toFixed(1) + '"/>' +
    '<defs><linearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#5f9e4d"/><stop offset="1" stop-color="#c6e265"/></linearGradient></defs></svg>' +
    '<div class="gauge-center"><b>' + pct(v) + '</b><span>' + esc(label) + '</span></div></div>';
}
function upstreamCards(upstreams) {
  if (!upstreams || !upstreams.length) return emptyHtml(t('no_data'));
  return '<div class="grid cols-2" style="gap:.9rem">' + upstreams.map((u) => {
    const lat = u.latency_ms == null ? null : Number(u.latency_ms);
    const w = lat == null ? 0 : Math.max(4, Math.min(100, lat / 3));
    const cls = lat == null ? 'slow' : lat < 60 ? '' : lat < 160 ? 'mid' : 'slow';
    return '<div class="upstream-card"><div class="upstream-head">' +
      '<span class="mono ltr"><b>' + esc(u.ip) + '</b></span><span class="spacer"></span>' +
      (u.ok === false
        ? '<span class="badge bad">' + esc(t('upstream_fail')) + '</span>'
        : '<span class="badge ok">' + esc(t('upstream_ok')) + '</span>') +
      '<b class="nowrap">' + (lat == null ? '—' : num(Math.round(lat)) + ' ms') + '</b></div>' +
      '<div class="lat-track"><div class="lat-fill ' + cls + '" style="width:' + w + '%"></div></div>' +
      '<div class="small muted" style="margin-top:.5rem">' + esc(t('queries')) + ': ' + num(u.queries) +
      ' · ' + esc(t('errors')) + ': ' + num(u.errors) + '</div></div>';
  }).join('') + '</div>';
}
function heroCard(sys, health) {
  sys = sys || {}; health = health || {};
  const ip = sys.public_ip || '—';
  const doh = sys.doh_url || (sys.panel_domain ? 'https://' + sys.panel_domain + '/dns-query' : '—');
  const dot = sys.dot_host ? sys.dot_host + ':853' : (sys.panel_domain ? sys.panel_domain + ':853' : '—');
  const pill = (label, on) =>
    '<span class="pill' + (on ? '' : ' off') + '"><i></i>' + esc(label) + ' · ' + esc(on ? t('online_svc') : t('offline_svc')) + '</span>';
  const box = (iconName, label, value, big) =>
    '<div class="connect-box"><div class="k">' + icon(iconName) + esc(label) + '</div>' +
    '<div class="connect-row"><span class="connect-val ' + (big ? 'big' : 'med') + '">' + esc(value) + '</span>' +
    (value && value !== '—'
      ? '<button type="button" class="copy-btn" data-copy-val="' + esc(value) + '">' + icon('copy') + esc(t('copy')) + '</button>'
      : '') + '</div></div>';
  return '<section class="hero"><h2><span class="live-dot"></span>' + esc(t('public_dns')) + '</h2>' +
    '<p class="hero-sub">' + esc(t('public_dns_sub')) + '</p>' +
    '<div class="hero-grid">' +
    box('wifi', t('dns_address'), ip, true) +
    box('lock', t('doh_address'), doh, false) +
    box('shield', t('dot_address'), dot, false) +
    '</div><div class="proto-pills">' +
    pill('UDP 53', health.dns_udp !== false && health.dns_udp !== 'down') +
    pill('TCP 53', health.dns_tcp !== false && health.dns_tcp !== 'down') +
    pill('DoH', sys.doh_public !== false) +
    pill('DoT 853', sys.dot_enabled !== false) +
    (sys.public_resolver ? pill(t('public_resolver'), true) : '') +
    '</div><div class="hero-steps">' +
    [['monitor', 'connect_windows', 'connect_windows_hint'],
     ['phone', 'connect_android', 'connect_android_hint'],
     ['phone', 'connect_ios', 'connect_ios_hint']].map((s) =>
      '<div class="hero-step"><b>' + icon(s[0]) + esc(t(s[1])) + '</b>' + esc(t(s[2])) + '</div>').join('') +
    '</div></section>';
}
function wireCopyVals(el) {
  el.querySelectorAll('[data-copy-val]').forEach((b) =>
    b.addEventListener('click', () => copyText(b.dataset.copyVal)));
}

VIEWS.dashboard = async (el) => {
  let d;
  try { d = await api('/api/v1/dashboard'); } catch (e) { return viewError(el, e); }
  let sys = d.system || null, an = d.analytics || null;
  if (!sys || !sys.public_ip) {
    try { sys = Object.assign({}, sys || {}, await api('/api/v1/system')); } catch (e) { sys = sys || {}; }
  }
  if (!an) {
    try { an = await api('/api/v1/analytics?hours=24'); } catch (e) { an = null; }
  }
  const tot = d.totals || {}, health = d.health || {};
  sys = sys || {};
  const hourly = (an && an.hourly && an.hourly.length ? an.hourly : d.queries_24h) || [];
  const aTot = (an && an.totals) || {};
  const cache = sys.cache || {};
  const hitRate = cache.hit_rate != null ? cache.hit_rate : tot.cache_hit_rate;
  const kpis = [
    ['activity', t('queries_24'), num(aTot.queries != null ? aTot.queries : tot.queries_today),
      sparkline(hourly, 'count', '#9acd32'), deltaHtml(hourly, 'count')],
    ['ban', t('blocked_24'), num(aTot.blocked != null ? aTot.blocked : tot.blocked_today),
      sparkline(hourly, 'blocked', '#f08a6b'), deltaHtml(hourly, 'blocked')],
    ['zap', t('cache_hit'), pct(hitRate), '', ''],
    ['gauge', t('avg_latency'),
      (aTot.avg_latency_ms != null ? num(Math.round(aTot.avg_latency_ms)) + ' ms' : '—'), '', ''],
    ['users', t('unique_clients'), num(aTot.unique_clients), '', ''],
    ['globe', t('zones_total') + ' / ' + t('records_total'),
      num(tot.zones) + ' / ' + num(tot.records), '', ''],
    ['game', t('game_servers'), num(tot.game_servers), '', ''],
    ['refresh', t('uptime'), fmtUptime(sys.uptime_s != null ? sys.uptime_s : sys.uptime_seconds), '', ''],
  ];
  const proto = donutCard(t('protocol_mix'), an && an.by_protocol);
  const bl = sys.blocklist || {};
  el.innerHTML =
    '<div class="toolbar"><span class="badge ok">' + esc(t('live')) + '</span><span class="spacer"></span>' +
    '<button type="button" class="btn sm" id="dash-refresh">' + icon('refresh') + esc(t('refresh')) + '</button></div>' +
    heroCard(sys, health) +
    '<div class="stats">' + kpis.map((s) =>
      '<div class="stat"><div class="label">' + icon(s[0]) + esc(s[1]) + '</div>' +
      '<div class="value">' + esc(s[2]) + s[4] + '</div>' + s[3] + '</div>').join('') + '</div>' +
    '<div class="grid cols-32">' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('queries_24h')) + '</h2></div>' +
    '<div class="chart-box"><canvas id="qchart" height="248"></canvas><div class="chart-tip" id="chart-tip"></div></div>' +
    '<div class="legend"><span><i style="background:var(--accent);color:var(--accent)"></i>' + esc(t('queries')) + '</span>' +
    '<span><i style="background:var(--danger);color:var(--danger)"></i>' + esc(t('blocked')) + '</span></div></div>' +
    proto.html + '</div>' +
    '<div class="grid cols-2">' +
    barsCard(t('result_mix'), an && an.by_result,
      (r) => /block|nxdomain|refused|servfail/i.test(r.name) ? 'bad' : '') +
    barsCard(t('qtype_mix'), an && an.by_qtype) + '</div>' +
    '<div class="grid cols-2">' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('top_domains')) + '</h2></div>' +
    rankList((an && an.top_domains) || d.top_domains, 'qname') + '</div>' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('top_clients')) + '</h2></div>' +
    rankList((an && an.top_clients) || d.top_clients, 'client_ip') + '</div></div>' +
    '<div class="section-title">' + icon('activity') + esc(t('live_feed')) +
    '<span class="badge ok" id="live-badge">' + esc(t('live')) + '</span></div>' +
    '<div class="card"><div class="live-feed" id="live-feed">' + queriesTable(d.recent_queries) + '</div></div>' +
    '<div class="section-title">' + icon('server') + esc(t('upstream_health')) + '</div>' +
    '<div class="card">' + upstreamCards(sys.upstreams) + '</div>' +
    '<div class="grid cols-3">' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('cache')) + '</h2></div><div class="gauge">' +
    gaugeHtml(hitRate == null ? 0 : (Number(hitRate) <= 1 ? Number(hitRate) : Number(hitRate) / 100), t('cache_hit')) +
    '<dl class="kv"><dt>' + esc(t('cache_size')) + '</dt><dd>' + num(cache.size) + '</dd>' +
    '<dt>' + esc(t('cache_hits')) + '</dt><dd>' + num(cache.hits) + '</dd>' +
    '<dt>' + esc(t('cache_misses')) + '</dt><dd>' + num(cache.misses) + '</dd></dl></div></div>' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('blocklist_stats')) + '</h2></div>' +
    '<dl class="kv"><dt>' + esc(t('remote_domains')) + '</dt><dd>' + num(bl.remote_count) + '</dd>' +
    '<dt>' + esc(t('custom_domains')) + '</dt><dd>' + num(bl.custom_count) + '</dd>' +
    '<dt>' + esc(t('last_refresh')) + '</dt><dd>' + fmtDate(bl.last_update) + '</dd>' +
    '<dt>' + esc(t('rate_limited')) + '</dt><dd>' + num(sys.rate_limited) + '</dd></dl></div>' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('health')) + '</h2></div><div class="health-grid">' +
    [['dns_udp', health.dns_udp], ['dns_tcp', health.dns_tcp], ['panel', health.panel], ['db', health.db]]
      .map((h) => '<div class="health-item"><div class="k">' + esc(t(h[0])) + '</div>' + statusBadge(h[1]) + '</div>').join('') +
    '</div><dl class="kv" style="margin-top:1rem"><dt>' + esc(t('version')) + '</dt><dd class="mono ltr">' +
    esc(sys.version || '—') + '</dd><dt>' + esc(t('panel_domain')) + '</dt><dd class="mono ltr">' +
    esc(sys.panel_domain || '—') + '</dd></dl></div></div>';
  document.getElementById('dash-refresh').addEventListener('click', () => renderShell());
  wireCopyVals(el);
  proto.mount();
  state.chartData = hourly;
  drawChart(hourly);
  /* live feed: refresh every 5s, pause while tab hidden */
  let lastTop = d.recent_queries && d.recent_queries[0]
    ? JSON.stringify(d.recent_queries[0]) : '';
  if (state.liveTimer) clearInterval(state.liveTimer);
  state.liveTimer = setInterval(async () => {
    const badge = document.getElementById('live-badge');
    if (document.hidden) {
      if (badge) { badge.textContent = t('paused'); badge.className = 'badge warn'; }
      return;
    }
    if (badge) { badge.textContent = t('live'); badge.className = 'badge ok'; }
    try {
      const rows = items(await api('/api/v1/queries?limit=12'));
      const feed = document.getElementById('live-feed');
      if (!feed || state.route !== 'dashboard') return;
      const top = rows[0] ? JSON.stringify(rows[0]) : '';
      if (top !== lastTop) {
        lastTop = top;
        feed.innerHTML = queriesTable(rows);
        const first = feed.querySelector('tbody tr');
        if (first) first.classList.add('new-row');
      }
    } catch (e) { /* keep last feed */ }
  }, 5000);
};
function drawChart(rows) {
  const canvas = document.getElementById('qchart');
  if (!canvas) return;
  const tip = document.getElementById('chart-tip');
  const cAccent = cssVar('--accent', '#9acd32');
  const cAccent3 = cssVar('--accent3', '#c6e265');
  const cDanger = cssVar('--danger', '#f08a6b');
  const cGrid = cssVar('--border-soft', 'rgba(94,143,94,.22)');
  const cText = cssVar('--muted', '#a7bfa0');
  const labelOf = (r) => {
    const v = r.hour != null ? r.hour : r.ts;
    if (v == null) return '';
    const d = new Date(typeof v === 'number' && v < 1e12 ? v * 1000 : v);
    return isNaN(d) ? String(v) : d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
  };
  const render = () => {
    const w = canvas.clientWidth, h = 248, dpr = window.devicePixelRatio || 1;
    if (!w) return;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr); ctx.clearRect(0, 0, w, h);
    const padL = 46, padR = 12, padT = 16, padB = 30;
    const iw = w - padL - padR, ih = h - padT - padB;
    const max = Math.max.apply(null, rows.map((r) => Number(r.count) || 0).concat([1]));
    ctx.font = '11px system-ui'; ctx.fillStyle = cText;
    for (let i = 0; i <= 4; i++) {
      const y = padT + ih - (ih * i / 4);
      ctx.strokeStyle = cGrid; ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + iw, y); ctx.stroke();
      ctx.textAlign = 'right'; ctx.fillText(String(Math.round(max * i / 4)), padL - 7, y + 4);
    }
    if (!rows.length) {
      ctx.textAlign = 'center'; ctx.fillText(t('no_data'), padL + iw / 2, padT + ih / 2);
      return;
    }
    const X = (i) => padL + (rows.length === 1 ? iw / 2 : iw * i / (rows.length - 1));
    const Y = (v) => padT + ih - ih * (Number(v) || 0) / max;
    const area = (key, stroke, fillTop) => {
      ctx.beginPath();
      rows.forEach((r, i) => { if (i === 0) ctx.moveTo(X(i), Y(r[key])); else ctx.lineTo(X(i), Y(r[key])); });
      const grad = ctx.createLinearGradient(0, padT, 0, padT + ih);
      grad.addColorStop(0, fillTop); grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.lineTo(X(rows.length - 1), padT + ih); ctx.lineTo(X(0), padT + ih); ctx.closePath();
      ctx.fillStyle = grad; ctx.fill(); ctx.restore();
      ctx.beginPath();
      rows.forEach((r, i) => { if (i === 0) ctx.moveTo(X(i), Y(r[key])); else ctx.lineTo(X(i), Y(r[key])); });
      ctx.strokeStyle = stroke; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.shadowColor = stroke; ctx.shadowBlur = 7; ctx.stroke(); ctx.shadowBlur = 0;
      rows.forEach((r, i) => {
        ctx.beginPath(); ctx.arc(X(i), Y(r[key]), 2.6, 0, Math.PI * 2);
        ctx.fillStyle = stroke; ctx.fill();
      });
    };
    area('count', cAccent, 'rgba(154,205,50,.34)');
    if (rows.some((r) => Number(r.blocked) > 0)) area('blocked', cDanger, 'rgba(240,138,107,.3)');
    const step = Math.max(1, Math.ceil(rows.length / 10));
    ctx.fillStyle = cText; ctx.textAlign = 'center';
    rows.forEach((r, i) => { if (i % step === 0) ctx.fillText(labelOf(r), X(i), h - 9); });
    canvas._geom = { padL, iw, X };
    canvas._accent3 = cAccent3;
  };
  render();
  canvas.onmousemove = (e) => {
    if (!rows.length || !canvas._geom) return;
    const rect = canvas.getBoundingClientRect();
    const rel = (e.clientX - rect.left - canvas._geom.padL) / canvas._geom.iw;
    const i = Math.round(rel * (rows.length - 1));
    if (i < 0 || i >= rows.length) { tip.style.display = 'none'; return; }
    const r = rows[i];
    tip.textContent = labelOf(r) + ' — ' + t('queries') + ': ' + num(r.count) +
      ' · ' + t('blocked') + ': ' + num(r.blocked);
    tip.style.left = canvas._geom.X(i) + 'px';
    tip.style.top = '34px'; tip.style.display = 'block';
  };
  canvas.onmouseleave = () => { tip.style.display = 'none'; };
  if (!drawChart._resizeWired) {
    drawChart._resizeWired = true;
    window.addEventListener('resize', () => {
      if (state.chartData && document.getElementById('qchart')) drawChart(state.chartData);
    });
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
    let sysInfo;
    [settings, profiles, clients, blocklist, sysInfo] = await Promise.all([
      api('/api/v1/settings').catch(() => ({})),
      api('/api/v1/profiles').then(items),
      api('/api/v1/resolver-clients').then(items),
      api('/api/v1/blocklist').then(items),
      api('/api/v1/system').catch(() => null),
    ]);
    var resolverSys = sysInfo;
  } catch (e) { return viewError(el, e); }
  state.profiles = profiles;
  const profileName = (id) => {
    const p = profiles.find((x) => sameId(x.id, id));
    return p ? p.name : (id == null ? '—' : '#' + id);
  };
  const filteredBlock = blocklist.filter((b) => state.blockFilter === 'all' || b.list_type === state.blockFilter);

  el.innerHTML =
    /* settings */
    '<div class="card"><div class="card-head"><h2>' + esc(t('settings')) + '</h2>' +
    (isAdmin() ? '' : '<span class="sub">' + esc(t('admin_only_save')) + '</span>') + '</div>' +
    '<form id="settings-form">' + settingsFieldsHtml(settings, resolverSys) + (isAdmin()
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
      ? '<div class="table-wrap"><table><thead><tr><th>' + esc(t('client_name')) + '</th><th>' + esc(t('cidr')) + '</th><th>' + esc(t('profile')) + '</th><th>' + esc(t('status')) + '</th><th></th></tr></thead><tbody>' +
        clients.map((c) => '<tr><td><b>' + esc(c.name || '—') + '</b></td><td class="mono ltr">' + esc(c.cidr) + '</td><td>' + esc(c.profile_name || profileName(c.profile_id)) + '</td>' +
          '<td>' + (c.enabled === false ? '<span class="badge bad">' + esc(t('disabled')) + '</span>' : '<span class="badge ok">' + esc(t('enabled')) + '</span>') + '</td>' +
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
    const body = readSettingsForm(f, settings);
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
  document.getElementById('client-new').addEventListener('click', () => {
    if (!profiles.length) { toast(t('need_profile'), 'error'); return; }
    clientModal(null, profiles);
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

/* ============================== analytics ============================== */
VIEWS.analytics = async (el) => {
  const hours = state.analyticsHours || 24;
  let an = null, sys = null;
  try {
    [an, sys] = await Promise.all([
      api('/api/v1/analytics?hours=' + hours).catch(() => null),
      api('/api/v1/system').catch(() => null),
    ]);
  } catch (e) { return viewError(el, e); }
  if (!an) {
    el.innerHTML = '<div class="card">' + emptyHtml(t('no_data')) + '</div>';
    return;
  }
  const tot = an.totals || {}, lat = an.latency || {};
  const rangeTabs = [[1, 'range_1h'], [24, 'range_24h'], [168, 'range_7d']].map((r) =>
    '<button type="button" class="tab' + (hours === r[0] ? ' active' : '') + '" data-range="' + r[0] + '">' +
    esc(t(r[1])) + '</button>').join('');
  const kpis = [
    ['activity', t('total_queries'), num(tot.queries)],
    ['ban', t('blocked'), num(tot.blocked) +
      (tot.queries ? ' (' + pct(tot.blocked / tot.queries) + ')' : '')],
    ['zap', t('cache_hits'), num(tot.cache_hits)],
    ['users', t('unique_clients'), num(tot.unique_clients)],
    ['gauge', t('avg_latency'), tot.avg_latency_ms != null ? num(Math.round(tot.avg_latency_ms)) + ' ms'
      : (lat.avg != null ? num(Math.round(lat.avg)) + ' ms' : '—')],
    ['gauge', t('p95_latency'), lat.p95 != null ? num(Math.round(lat.p95)) + ' ms' : '—'],
  ];
  const proto = donutCard(t('protocol_mix'), an.by_protocol);
  el.innerHTML =
    '<div class="toolbar"><span class="tabs">' + rangeTabs + '</span><span class="spacer"></span>' +
    '<button type="button" class="btn sm" id="an-refresh">' + icon('refresh') + esc(t('refresh')) + '</button></div>' +
    '<div class="stats">' + kpis.map((s) =>
      '<div class="stat"><div class="label">' + icon(s[0]) + esc(s[1]) + '</div>' +
      '<div class="value">' + esc(s[2]) + '</div></div>').join('') + '</div>' +
    '<div class="grid cols-32">' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('queries_24h')) + '</h2></div>' +
    '<div class="chart-box"><canvas id="qchart" height="248"></canvas><div class="chart-tip" id="chart-tip"></div></div>' +
    '<div class="legend"><span><i style="background:var(--accent);color:var(--accent)"></i>' + esc(t('queries')) + '</span>' +
    '<span><i style="background:var(--danger);color:var(--danger)"></i>' + esc(t('blocked')) + '</span></div></div>' +
    proto.html + '</div>' +
    '<div class="grid cols-2">' +
    barsCard(t('result_mix'), an.by_result,
      (r) => /block|nxdomain|refused|servfail/i.test(r.name) ? 'bad' : '') +
    barsCard(t('qtype_mix'), an.by_qtype) + '</div>' +
    '<div class="grid cols-2">' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('top_domains')) + '</h2></div>' +
    rankList(an.top_domains, 'qname') + '</div>' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('top_clients')) + '</h2></div>' +
    rankList(an.top_clients, 'client_ip') + '</div></div>' +
    (sys && sys.upstreams
      ? '<div class="section-title">' + icon('server') + esc(t('upstream_health')) + '</div>' +
        '<div class="card">' + upstreamCards(sys.upstreams) + '</div>'
      : '');
  el.querySelectorAll('[data-range]').forEach((b) => b.addEventListener('click', () => {
    state.analyticsHours = Number(b.dataset.range); renderShell();
  }));
  document.getElementById('an-refresh').addEventListener('click', () => renderShell());
  proto.mount();
  state.chartData = an.hourly || [];
  drawChart(state.chartData);
};

/* ============================== clients ============================== */
async function clientModal(c, profiles) {
  const v = await formModal({
    title: c ? t('edit_client') : t('new_client'), submitLabel: c ? t('save') : t('create'), wide: true,
    fields: [
      { name: 'name', label: t('client_name') + ' (' + t('optional') + ')', value: c ? (c.name || '') : '', placeholder: 'Home / Office' },
      { name: 'cidr', label: t('cidr'), required: true, ltr: true, value: c ? c.cidr : '', placeholder: '192.168.1.0/24' },
      { name: 'profile_id', label: t('profile'), type: 'select', required: true, value: c ? c.profile_id : '',
        options: profiles.map((p) => ({ value: p.id, label: p.name })) },
      { name: 'rate_limit_qps', label: t('rate_limit_qps') + ' (' + t('optional') + ')', type: 'number', ltr: true, min: 0,
        value: c && c.rate_limit_qps != null ? c.rate_limit_qps : '' },
      { name: 'note', label: t('note') + ' (' + t('optional') + ')', full: true, value: c ? (c.note || '') : '' },
      { name: 'enabled', label: t('enabled'), type: 'checkbox', value: c ? c.enabled !== false : true, full: true },
    ],
  });
  if (!v) return;
  const body = {
    name: v.name || null, cidr: v.cidr, profile_id: idVal(v.profile_id),
    rate_limit_qps: optNum(v.rate_limit_qps), note: v.note || null, enabled: v.enabled,
  };
  try {
    if (c) await api('/api/v1/resolver-clients/' + encodeURIComponent(c.id), { method: 'PUT', body });
    else await api('/api/v1/resolver-clients', { method: 'POST', body });
    toast(c ? t('updated') : t('created'), 'success'); renderShell();
  } catch (e) { toastErr(e); }
}
VIEWS.clients = async (el) => {
  let clients, profiles, an;
  try {
    [clients, profiles, an] = await Promise.all([
      api('/api/v1/resolver-clients').then(items),
      api('/api/v1/profiles').then(items).catch(() => []),
      api('/api/v1/analytics?hours=24').catch(() => null),
    ]);
  } catch (e) { return viewError(el, e); }
  state.profiles = profiles;
  const profileName = (id) => {
    const p = profiles.find((x) => sameId(x.id, id));
    return p ? p.name : (id == null ? '—' : '#' + id);
  };
  const counts = {};
  ((an && an.top_clients) || []).forEach((r) => { counts[r.client_ip] = r.count; });
  const countFor = (c) => {
    if (c.queries != null) return c.queries;
    if (c.query_count != null) return c.query_count;
    const ip = String(c.cidr || '').split('/')[0];
    return counts[ip] != null ? counts[ip] : null;
  };
  el.innerHTML =
    '<div class="card"><div class="card-head"><h2>' + esc(t('resolver_clients')) + '</h2><span class="spacer"></span>' +
    '<button type="button" class="btn sm" id="clients-refresh">' + icon('refresh') + esc(t('refresh')) + '</button>' +
    writeBtn('<button type="button" class="btn sm primary" id="client-new">' + icon('plus') + esc(t('new_client')) + '</button>') +
    '</div><div class="toolbar"><input class="input" id="client-search" type="search" placeholder="' + esc(t('search')) + '"></div>' +
    (clients.length
      ? '<div class="table-wrap"><table><thead><tr>' +
        [t('client_name'), t('cidr'), t('profile'), t('status'), t('rate_limit_qps'), t('queries_count'), t('note'), '']
          .map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
        clients.map((c) =>
          '<tr data-search="' + esc(((c.name || '') + ' ' + c.cidr + ' ' + (c.note || '')).toLowerCase()) + '">' +
          '<td><b>' + esc(c.name || '—') + '</b></td>' +
          '<td class="mono ltr">' + esc(c.cidr) + '</td>' +
          '<td>' + esc(c.profile_name || profileName(c.profile_id)) + '</td>' +
          '<td>' + (c.enabled === false
            ? '<span class="badge bad">' + esc(t('disabled')) + '</span>'
            : '<span class="badge ok">' + esc(t('enabled')) + '</span>') + '</td>' +
          '<td>' + num(c.rate_limit_qps) + '</td>' +
          '<td>' + num(countFor(c)) + '</td>' +
          '<td>' + esc(c.note || '—') + '</td>' +
          '<td>' + actionBtns(c.id, c.name || c.cidr) + '</td></tr>').join('') +
        '</tbody></table></div>'
      : emptyHtml()) + '</div>';
  filterTable(document.getElementById('client-search'), el);
  document.getElementById('clients-refresh').addEventListener('click', () => renderShell());
  if (!canWrite()) return;
  document.getElementById('client-new').addEventListener('click', () => {
    if (!profiles.length) { toast(t('need_profile'), 'error'); return; }
    clientModal(null, profiles);
  });
  wireRowActions(el,
    (id) => clientModal(clients.find((c) => sameId(c.id, id)), profiles),
    async (id) => {
      const c = clients.find((x) => sameId(x.id, id)); if (!c) return;
      if (!(await confirmDelete(c.name || c.cidr))) return;
      try {
        await api('/api/v1/resolver-clients/' + encodeURIComponent(id), { method: 'DELETE' });
        toast(t('deleted'), 'success'); renderShell();
      } catch (e) { toastErr(e); }
    });
};

/* ============================== upstreams ============================== */
VIEWS.upstreams = async (el) => {
  let settings, sys;
  try {
    [settings, sys] = await Promise.all([
      api('/api/v1/settings').catch(() => ({})),
      api('/api/v1/system').catch(() => null),
    ]);
  } catch (e) { return viewError(el, e); }
  el.innerHTML =
    '<div class="section-title" style="margin-top:0">' + icon('server') + esc(t('upstream_health')) + '</div>' +
    '<div class="card">' + upstreamCards(sys && sys.upstreams) + '</div>' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('upstreams_nav')) + '</h2>' +
    (isAdmin() ? '' : '<span class="sub">' + esc(t('admin_only_save')) + '</span>') + '</div>' +
    '<form id="upstreams-form"><div class="form-grid">' +
    fieldHtml({ name: 'upstreams', label: t('upstreams'), type: 'textarea', ltr: true, full: true,
      value: arrayToLines(settings.upstreams), placeholder: '1.1.1.1\n8.8.8.8\n9.9.9.9' }) +
    '</div><div class="toolbar" style="margin-bottom:0">' +
    '<button type="button" class="btn" id="upstreams-test">' + icon('activity') + esc(t('test_upstreams')) + '</button>' +
    (isAdmin()
      ? '<button type="submit" class="btn primary">' + icon('check') + esc(t('save')) + '</button>'
      : '<button type="submit" class="btn primary" disabled>' + esc(t('save')) + '</button>') +
    '</div></form><div id="upstreams-result" style="margin-top:1.2rem"></div></div>';
  document.getElementById('upstreams-test').addEventListener('click', async (e) => {
    const btn = e.currentTarget, out = document.getElementById('upstreams-result');
    const list = linesToArray(document.querySelector('[name="upstreams"]').value);
    if (!list.length) { toast(t('required'), 'error'); return; }
    btn.disabled = true; btn.textContent = t('testing');
    out.innerHTML = '<div class="spinner"></div>';
    try {
      const data = await api('/api/v1/upstreams/test', { method: 'POST', body: { upstreams: list } });
      const results = (data && data.results) || items(data);
      out.innerHTML = '<h3 style="margin:.2rem 0 .8rem">' + esc(t('test_results')) + '</h3>' +
        upstreamCards(results.map((r) => ({
          ip: r.ip, ok: r.ok, latency_ms: r.latency_ms, queries: r.queries, errors: r.errors,
        })));
    } catch (err) {
      out.innerHTML = emptyHtml(err.message); toastErr(err);
    } finally {
      btn.disabled = false;
      btn.innerHTML = icon('activity') + esc(t('test_upstreams'));
    }
  });
  document.getElementById('upstreams-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!isAdmin()) return;
    const body = Object.assign({}, settings, {
      upstreams: linesToArray(e.target.upstreams.value),
    });
    try {
      await api('/api/v1/settings', { method: 'PUT', body });
      toast(t('saved'), 'success'); renderShell();
    } catch (err) { toastErr(err); }
  });
};

/* ============================== blocklist ============================== */
VIEWS.blocklist = async (el) => {
  let blocklist, sys, settings;
  try {
    [blocklist, sys, settings] = await Promise.all([
      api('/api/v1/blocklist').then(items),
      api('/api/v1/system').catch(() => null),
      api('/api/v1/settings').catch(() => ({})),
    ]);
  } catch (e) { return viewError(el, e); }
  const bl = (sys && sys.blocklist) || {};
  const filtered = blocklist.filter((b) => state.blockFilter === 'all' || b.list_type === state.blockFilter);
  el.innerHTML =
    '<div class="stats">' +
    [['filter', t('remote_domains'), num(bl.remote_count)],
     ['list', t('custom_domains'), num(bl.custom_count != null ? bl.custom_count : blocklist.length)],
     ['refresh', t('last_refresh'), fmtDate(bl.last_update)],
     ['shield', t('blocklist_enabled'), settings.blocklist_enabled ? t('yes') : t('no')]].map((s) =>
      '<div class="stat"><div class="label">' + icon(s[0]) + esc(s[1]) + '</div>' +
      '<div class="value" style="font-size:1.35rem">' + esc(s[2]) + '</div></div>').join('') + '</div>' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('blocklist_stats')) + '</h2><span class="spacer"></span>' +
    writeBtn('<button type="button" class="btn sm primary" id="block-refresh">' + icon('refresh') +
      esc(t('refresh_blocklist')) + '</button>') + '</div>' +
    (linesToArray(settings.blocklist_urls).length
      ? '<div class="bar-rows">' + linesToArray(settings.blocklist_urls).map((u) =>
          '<div class="mono ltr small" style="word-break:break-all">' + esc(u) + '</div>').join('') + '</div>'
      : '<p class="muted" style="margin:0">' + esc(t('no_data')) + '</p>') + '</div>' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('blocklist')) + '</h2><span class="spacer"></span>' +
    '<span class="tabs">' + ['all', 'deny', 'allow'].map((f) =>
      '<button type="button" class="tab' + (state.blockFilter === f ? ' active' : '') + '" data-block-filter="' + f + '">' +
      esc(f === 'all' ? t('all') : t(f)) + '</button>').join('') + '</span>' +
    writeBtn('<button type="button" class="btn sm primary" id="block-new">' + icon('plus') + esc(t('add_domain')) + '</button>') +
    '</div><div class="toolbar"><input class="input" id="block-search" type="search" placeholder="' + esc(t('search')) + '"></div>' +
    (filtered.length
      ? '<div class="table-wrap"><table><thead><tr><th>' + esc(t('domain')) + '</th><th>' + esc(t('list_type')) +
        '</th><th></th></tr></thead><tbody>' +
        filtered.map((b) => '<tr data-search="' + esc(String(b.domain).toLowerCase()) + '">' +
          '<td class="mono ltr">' + esc(b.domain) + '</td>' +
          '<td>' + (b.list_type === 'allow'
            ? '<span class="badge ok">' + esc(t('allow')) + '</span>'
            : '<span class="badge bad">' + esc(t('deny')) + '</span>') + '</td>' +
          '<td>' + (canWrite()
            ? '<div class="row-actions"><button type="button" class="icon-btn danger" data-block-del="' + esc(b.id) +
              '" title="' + esc(t('delete')) + '">' + icon('trash') + '</button></div>'
            : '') + '</td></tr>').join('') + '</tbody></table></div>'
      : emptyHtml()) + '</div>';
  el.querySelectorAll('[data-block-filter]').forEach((b) =>
    b.addEventListener('click', () => { state.blockFilter = b.dataset.blockFilter; renderShell(); }));
  filterTable(document.getElementById('block-search'), el);
  if (!canWrite()) return;
  document.getElementById('block-refresh').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true; btn.textContent = t('refreshing');
    try {
      const data = await api('/api/v1/blocklist/refresh', { method: 'POST', body: {} });
      const count = data && (data.count != null ? data.count : data.remote_count);
      toast(t('refreshed').replace('{x}', num(count)), 'success');
      renderShell();
    } catch (err) {
      toastErr(err); btn.disabled = false;
      btn.innerHTML = icon('refresh') + esc(t('refresh_blocklist'));
    }
  });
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
    } catch (err) { toastErr(err); }
  });
  el.querySelectorAll('[data-block-del]').forEach((b) => b.addEventListener('click', async () => {
    const item = blocklist.find((x) => sameId(x.id, b.dataset.blockDel)); if (!item) return;
    if (!(await confirmDelete(item.domain))) return;
    try {
      await api('/api/v1/blocklist/' + encodeURIComponent(item.id), { method: 'DELETE' });
      toast(t('deleted'), 'success'); renderShell();
    } catch (err) { toastErr(err); }
  }));
};

/* ============================== settings ============================== */
function settingsFieldsHtml(settings, sys) {
  settings = settings || {}; sys = sys || {};
  const pick = (key, dflt) => (settings[key] != null ? settings[key]
    : (sys[key] != null ? sys[key] : dflt));
  const blockOptions = ['nxdomain', 'zero'];
  const curBlock = settings.block_response || 'nxdomain';
  if (!blockOptions.includes(curBlock)) blockOptions.unshift(curBlock);
  return '<div class="warn-box">' + esc(t('public_resolver_warn')) + '</div>' +
    '<div class="form-grid">' +
    fieldHtml({ name: 'public_resolver', label: t('public_resolver'), type: 'checkbox', value: !!pick('public_resolver', true) }) +
    fieldHtml({ name: 'doh_public', label: t('doh_public'), type: 'checkbox', value: !!pick('doh_public', true) }) +
    fieldHtml({ name: 'dot_enabled', label: t('dot_enabled'), type: 'checkbox', value: pick('dot_enabled', true) !== false }) +
    fieldHtml({ name: 'blocklist_enabled', label: t('blocklist_enabled'), type: 'checkbox', value: !!settings.blocklist_enabled }) +
    fieldHtml({ name: 'allowed_cidrs', label: t('allowed_cidrs'), type: 'textarea', ltr: true,
      value: arrayToLines(settings.allowed_cidrs), placeholder: '0.0.0.0/0\n::/0' }) +
    fieldHtml({ name: 'upstreams', label: t('upstreams'), type: 'textarea', ltr: true,
      value: arrayToLines(settings.upstreams), placeholder: '1.1.1.1\n8.8.8.8' }) +
    fieldHtml({ name: 'blocklist_urls', label: t('blocklist_urls'), type: 'textarea', ltr: true, full: true,
      value: arrayToLines(settings.blocklist_urls), placeholder: 'https://example.com/hosts.txt' }) +
    fieldHtml({ name: 'rate_limit_qps', label: t('rate_limit_qps'), type: 'number', ltr: true, min: 0,
      value: settings.rate_limit_qps != null ? settings.rate_limit_qps : '' }) +
    fieldHtml({ name: 'rate_limit_burst', label: t('rate_limit_burst'), type: 'number', ltr: true, min: 0,
      value: settings.rate_limit_burst != null ? settings.rate_limit_burst : '' }) +
    fieldHtml({ name: 'block_response', label: t('block_response'), type: 'select', value: curBlock,
      options: blockOptions.map((o) => ({ value: o, label: o })) }) +
    fieldHtml({ name: 'log_retention', label: t('log_retention'), type: 'number', ltr: true, min: 0,
      value: settings.log_retention != null ? settings.log_retention : '' }) +
    fieldHtml({ name: 'cache_enabled', label: t('cache_enabled'), type: 'checkbox',
      value: settings.cache_enabled !== false }) +
    fieldHtml({ name: 'cache_max_entries', label: t('cache_max_entries'), type: 'number', ltr: true, min: 0,
      value: settings.cache_max_entries != null ? settings.cache_max_entries : '' }) +
    fieldHtml({ name: 'cache_min_ttl', label: t('cache_min_ttl'), type: 'number', ltr: true, min: 0,
      value: settings.cache_min_ttl != null ? settings.cache_min_ttl : '' }) +
    fieldHtml({ name: 'cache_max_ttl', label: t('cache_max_ttl'), type: 'number', ltr: true, min: 0,
      value: settings.cache_max_ttl != null ? settings.cache_max_ttl : '' }) +
    '</div>';
}
function readSettingsForm(f, base) {
  const body = Object.assign({}, base || {}, {
    upstreams: linesToArray(f.upstreams.value),
    allowed_cidrs: linesToArray(f.allowed_cidrs.value),
    blocklist_urls: linesToArray(f.blocklist_urls.value),
    blocklist_enabled: f.blocklist_enabled.checked,
    public_resolver: f.public_resolver.checked,
    doh_public: f.doh_public.checked,
    dot_enabled: f.dot_enabled.checked,
    block_response: f.block_response.value,
    log_retention: optNum(f.log_retention.value),
    rate_limit_qps: optNum(f.rate_limit_qps.value),
    rate_limit_burst: optNum(f.rate_limit_burst.value),
    cache_enabled: f.cache_enabled.checked,
    cache_max_entries: optNum(f.cache_max_entries.value),
    cache_min_ttl: optNum(f.cache_min_ttl.value),
    cache_max_ttl: optNum(f.cache_max_ttl.value),
  });
  return body;
}
VIEWS.settings = async (el) => {
  let settings, sys;
  try {
    [settings, sys] = await Promise.all([
      api('/api/v1/settings').catch(() => ({})),
      api('/api/v1/system').catch(() => null),
    ]);
  } catch (e) { return viewError(el, e); }
  el.innerHTML =
    (sys ? heroCard(sys, {}) : '') +
    '<div class="card"><div class="card-head"><h2>' + esc(t('general_settings')) + '</h2>' +
    (isAdmin() ? '' : '<span class="sub">' + esc(t('admin_only_save')) + '</span>') + '</div>' +
    '<form id="settings-form">' + settingsFieldsHtml(settings, sys) +
    (isAdmin()
      ? '<button type="submit" class="btn primary">' + icon('check') + esc(t('save')) + '</button>'
      : '<button type="submit" class="btn primary" disabled title="' + esc(t('admin_only_save')) + '">' + esc(t('save')) + '</button>') +
    '</form></div>';
  wireCopyVals(el);
  document.getElementById('settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!isAdmin()) return;
    try {
      await api('/api/v1/settings', { method: 'PUT', body: readSettingsForm(e.target, settings) });
      toast(t('saved'), 'success'); renderShell();
    } catch (err) { toastErr(err); }
  });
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
