'use strict';
/* GiksDNS panel — vanilla JS, same-origin JSON API, no external assets. */

/* ============================== i18n ============================== */
const I18N = {
fa: {
  app_sub:'پنل مدیریت DNS و سرورهای بازی', login:'ورود', username:'نام کاربری', password:'گذرواژه',
  totp:'کد تأیید دومرحله‌ای', totp_hint:'کد ۶ رقمی برنامهٔ احراز هویت را وارد کنید.',
  have_code:'کد دومرحله‌ای دارم', signing_in:'در حال ورود…', logout:'خروج',
  dashboard:'نمای کلی', zones:'دامنه‌های من', games:'سرورهای بازی', resolver:'پاسخ‌دهی DNS', ddns:'آی‌پی متغیر (DDNS)',
  users:'مدیران پنل', security:'امنیت ورود', logs:'گزارش‌ها', tools:'ابزار تست',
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
  analytics:'آمار و گزارش', clients:'دستگاه‌ها و شبکه‌ها', upstreams_nav:'سرورهای کمکی', blocklist_nav:'مسدودسازی تبلیغات',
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
  subscribers:'کاربران و وایت‌لیست', smart:'دامنه‌های هوشمند',
  access_mode:'چه کسانی می‌توانند از DNS استفاده کنند؟', access_public:'همه (عمومی)',
  access_whitelist:'فقط کاربران مجاز', access_public_desc:'هر کسی در اینترنت می‌تواند DNS شما را روی دستگاهش بگذارد و استفاده کند.',
  access_whitelist_desc:'فقط کاربرانی که اینجا ساخته‌اید و آی‌پی‌شان را ثبت کرده‌اند می‌توانند استفاده کنند؛ بقیه جواب نمی‌گیرند.',
  access_warn:'توجه: با روشن کردن «فقط کاربران مجاز»، هر کس که آی‌پی‌اش ثبت نشده باشد دیگر از DNS شما جواب نمی‌گیرد.',
  portal_link:'لینک ثبت آی‌پی کاربران', invite_text:'متن آماده برای ارسال به کاربر',
  copy_invite:'کپی متن دعوت', new_subscriber:'کاربر جدید', edit_subscriber:'ویرایش کاربر',
  subscriber_name:'نام کاربر (برای نمایش)', expires:'تاریخ پایان اشتراک', max_ips:'حداکثر آی‌پی',
  registered_ips:'آی‌پی‌های ثبت‌شده', no_ips:'هنوز آی‌پی ثبت نشده', register_ip:'ثبت آی‌پی',
  reset_password:'رمز جدید', queries_24_short:'درخواست ۲۴ ساعت', traffic:'ترافیک عبوری',
  never_expires:'بدون انقضا', expired:'منقضی شده', remove_ip:'حذف این آی‌پی',
  smart_master:'دامنه‌های انتخابی از سرور ما رد بشن', sni_master:'موتور عبور ترافیک روشن باشد',
  downloads_master:'دانلودها هم از سرور ما رد بشن',
  downloads_warn:'هشدار: دانلودهای بزرگ ترافیک سرور شما را زیاد مصرف می‌کنند؛ معمولاً خاموش بماند.',
  smart_categories:'دسته‌های آماده', smart_custom:'دامنه‌های انتخابی خودم',
  add_smart_domain:'افزودن دامنه هوشمند', domain_count:'دامنه', sample_domains:'نمونه دامنه‌ها',
  smart_traffic:'ترافیک عبوری از سرور شما', sni_connections:'اتصال‌های عبوری ۲۴ ساعت',
  sni_bytes:'حجم عبوری ۲۴ ساعت', top_relayed:'پرتکرارترین دامنه‌های عبوری',
  smart_traffic_desc:'این ترافیک از سرور شما رد شده است.',
  subscribers_count:'کاربران مجاز', registered_ips_count:'آی‌پی‌های ثبت‌شده',
  smart_traffic_card:'ترافیک هوشمند ۲۴ ساعت', whitelist_on_note:'حالت «فقط کاربران مجاز» روشن است؛ فقط آی‌پی‌های ثبت‌شده جواب می‌گیرند.',
  api_unavailable:'این بخش هنوز روی سرور فعال نشده است.',
  password_keep:'رمز (خالی = بدون تغییر)', username_hint:'حروف و عدد انگلیسی',
  live_log:'لاگ زنده', user:'کاربر', protocol:'راه اتصال',
  cat_normal:'معمولی', cat_blocked:'بلاک‌شده', cat_refused:'ردشده', cat_smart:'هوشمند',
  cat_cache:'کش', cat_error:'خطا', cat_sni:'عبور از سرور',
  live_connected:'متصل', live_disconnected:'قطع', live_waiting:'در حال اتصال…',
  live_pause:'توقف موقت', live_resume:'ادامه', live_autoscroll:'دنبال کردن خودکار',
  live_search:'جستجو در دامنه…', live_user_filter:'نام کاربر یا آی‌پی…',
  live_pending:'{x} رویداد جدید منتظر است', live_last_updated:'آخرین به‌روزرسانی',
  live_offline:'آفلاین', live_all:'همه', live_empty:'هنوز درخواستی ثبت نشده است.',
  live_no_match:'برای این فیلتر چیزی پیدا نشد.',
  nav_main:'اصلی', nav_users:'کاربران', nav_network:'شبکه', rewrites:'بازنویسی DNS',
  rewrite_new:'بازنویسی جدید', rewrite_edit:'ویرایش بازنویسی', rewrite_answer:'جواب دلخواه',
  rewrite_explain:'هر وقت کسی این دامنه را پرسید، به‌جای جواب واقعی همین جواب دلخواه شما داده می‌شود؛ مثلاً دامنه‌ای را به آی‌پی سرور خودتان وصل کنید.',
  policy:'قوانین', policy_title:'قوانین این کاربر', policy_cats:'چه چیزهایی برای این کاربر مسدود شود؟',
  pol_ads:'تبلیغات', pol_gambling:'قمار و شرط‌بندی', pol_adult:'محتوای بزرگسال',
  pol_social:'شبکه‌های اجتماعی', pol_gaming:'بازی‌ها', pol_streaming:'استریم و ویدیو',
  safe_search:'جستجوی امن', custom_block:'دامنه‌های مسدود اضافه (هر خط یکی)',
  custom_allow:'دامنه‌های همیشه مجاز (هر خط یکی)',
  seen_devices:'دستگاه‌های دیده‌شده', rename_hint:'اسم دلخواه برای این آی‌پی بگذارید تا در لاگ زنده با همان اسم دیده شود.',
  device_name:'اسم دستگاه', last_seen:'آخرین دیده‌شدن',
  alert_webhook:'آدرس هشدار (Webhook)', alert_test:'ارسال هشدار آزمایشی', alert_sent:'هشدار آزمایشی ارسال شد.',
  log_retention_days:'نگهداری لاگ (روز)', cache_flush:'خالی کردن کش', cache_flushed:'کش خالی شد.',
  update_available:'نسخه جدید آماده است', update_cmd:'دستور به‌روزرسانی', current_version:'نسخه فعلی',
  latest_version:'آخرین نسخه', resources:'وضعیت سرور', cpu:'پردازنده', memory:'حافظه (RAM)',
  disk:'دیسک', load_avg:'بار سیستم', history_7d:'روند ۷ روز گذشته',
  palette:'جستجوی سریع', palette_hint:'صفحه یا کاری را بنویسید… (Ctrl+K)',
  act_flush_cache:'خالی کردن کش', act_add_sub:'افزودن کاربر جدید', act_theme:'تغییر پوسته تیره/روشن',
  act_density:'حالت فشرده جدول‌ها', collapse:'جمع کردن منو', expand:'باز کردن منو',
  categories_mix:'دسته‌بندی نتیجه‌ها', used:'مصرف‌شده', of:'از',
  greet_morning:'صبح بخیر', greet_afternoon:'روز بخیر', greet_evening:'عصر بخیر', greet_night:'شب بخیر',
  dash_hello_sub:'سرور DNS شما آنلاین است و دارد جواب می‌دهد.',
  dash_hello_warn:'بعضی سرویس‌ها جواب نمی‌دهند؛ بخش سلامت را پایین صفحه ببینید.',
  quick_actions:'دسترسی سریع', server_online:'سرور آنلاین', server_check:'نیاز به بررسی',
  cli_title:'دستور giksdns روی سرور', cli_about:'درباره و منوی سرور',
  cli_hint:'روی خود سرور لینوکس کافی است بنویسید giksdns تا یک منوی ساده باز شود؛ از همان‌جا می‌توانید نام کاربری و رمز مدیر را عوض کنید، وضعیت سرویس‌ها را ببینید، آپدیت کنید یا پشتیبان بگیرید — بدون باز کردن پنل.',
  cli_copy:'کپی دستور', feat_fast:'پاسخ سریع', feat_ads:'مسدودسازی تبلیغات', feat_game:'مخصوص بازی',
  traffic_limit:'محدودیت حجم (گیگابایت)', traffic_limit_hint:'۰ یعنی نامحدود. فقط ترافیک عبوری از سرور (هوشمند) حساب می‌شود.',
  traffic_period:'بازهٔ محاسبه حجم', period_days:'{x} روز', traffic_unlimited:'نامحدود',
  traffic_remaining:'باقی‌مانده', traffic_exceeded:'حجم تمام شده', traffic_reset:'صفر کردن مصرف',
  traffic_reset_confirm:'مصرف حجم «{x}» صفر شود؟ از همین لحظه دوباره از اول حساب می‌شود.',
  traffic_reset_done:'مصرف حجم صفر شد.', traffic_top:'پرمصرف‌ترین کاربران',
  quota_warn_users:'{x} کاربر حجمشان تمام شده است', cat_quota:'حجم تمام شده',
  sort_default:'ترتیب پیش‌فرض', sort_traffic_desc:'بیشترین مصرف', sort_percent_desc:'نزدیک‌ترین به سقف حجم',
  filter_exceeded_only:'فقط حجم‌تمام‌شده‌ها', traffic_of_period:'در بازهٔ {x} روزه',
  alerts:'هشدارها', alerts_empty:'هشداری نیست؛ همه‌چیز مرتب است.', alerts_unread:'{x} هشدار خوانده‌نشده',
  mark_read:'خوانده شد', mark_all_read:'همه خوانده شد', alert_kind_quota:'تمام شدن حجم',
  alert_kind_expiry:'نزدیک انقضا', alert_kind_backup:'پشتیبان‌گیری', alert_kind_upstream:'سرور کمکی',
  alert_kind_blocklist:'لیست مسدودسازی', alert_kind_security:'امنیت', alert_kind_system:'سیستم',
  alert_kind_update:'به‌روزرسانی', alert_kind_error:'خطا', alert_kind_warning:'هشدار', alert_kind_info:'اطلاع',
  sessions:'نشست‌های ورود', sessions_empty:'نشست فعالی پیدا نشد.', session_current:'نشست فعلی شما',
  session_revoke:'قطع نشست', session_revoke_confirm:'نشست «{x}» قطع شود؟ آن دستگاه از پنل بیرون انداخته می‌شود.',
  session_revoke_current_confirm:'این نشست فعلی شماست؛ قطعش کنید خودتان هم از پنل بیرون می‌افتید. ادامه می‌دهید؟',
  session_revoked:'نشست قطع شد.', device_browser:'دستگاه / مرورگر', signed_in_at:'زمان ورود',
  bulk_create:'ساخت گروهی کاربر', bulk_count:'چند کاربر ساخته شود؟', bulk_prefix:'پیشوند نام کاربری',
  bulk_prefix_hint:'مثلاً user یعنی user1، user2 و…', bulk_expires_days:'اعتبار (روز)',
  bulk_expires_hint:'خالی یا ۰ یعنی بدون تاریخ انقضا.', bulk_hint:'همهٔ کاربران با همین تنظیم‌ها ساخته می‌شوند و برای هر کدام یک رمز جدا و تصادفی ساخته می‌شود.',
  bulk_results:'کاربران ساخته‌شده', bulk_warn:'رمزها فقط همین یک بار نمایش داده می‌شوند؛ همین حالا کپی یا دانلودشان کنید.',
  bulk_created_count:'{x} کاربر ساخته شد.', bulk_none:'کاربری ساخته نشد؛ پاسخ سرور خالی بود.',
  copy_all:'کپی همه', download_txt:'دانلود فایل متنی', download:'دانلود',
  heatmap:'شلوغ‌ترین ساعت‌های هفته', cache_stats:'حافظهٔ آماده (کش)', cache_entries:'جواب‌های نگه‌داشته‌شده',
  cache_evictions:'حذف‌شده به‌خاطر پر شدن', upstream_history:'سرعت سرورهای کمکی در گذر زمان',
  latency_min:'سریع‌ترین', latency_max:'کندترین', latency_last:'آخرین اندازه', share:'سهم',
  auto_backup:'پشتیبان‌گیری خودکار', auto_backup_hint:'سرور خودش سر وقت از تنظیمات و کاربران پشتیبان می‌گیرد تا اگر مشکلی پیش آمد، برگردید.',
  auto_backup_hours:'هر چند ساعت یک پشتیبان؟', auto_backup_keep:'چند پشتیبان آخر نگه داشته شود؟',
  auto_backup_run:'همین حالا پشتیبان بگیر', auto_backup_list:'پشتیبان‌های خودکار',
  auto_backup_empty:'هنوز پشتیبان خودکاری گرفته نشده است.', auto_backup_done:'پشتیبان خودکار گرفته شد.',
  backup_file:'فایل پشتیبان', backup_size:'حجم فایل',
  portal_settings:'صفحهٔ کاربران (پورتال)', portal_title:'عنوان صفحهٔ کاربران',
  portal_title_hint:'مثلاً «DNS گیمینگ ما»؛ بالای صفحه‌ای که کاربر می‌بیند نوشته می‌شود. خالی یعنی عنوان پیش‌فرض.',
  portal_announcement:'اطلاعیه برای کاربران',
  portal_announcement_hint:'متنی که بالای صفحهٔ کاربران نشان داده می‌شود؛ مثلاً خبر تعمیر یا تغییر. خالی یعنی بدون اطلاعیه.',
  expiring_soon:'اشتراک‌هایی که به‌زودی تمام می‌شوند', expiring_count:'{x} اشتراک به‌زودی تمام می‌شود',
  days_left:'{x} روز مانده', expires_today:'امروز تمام می‌شود', view_subscribers:'دیدن کاربران',
  act_bulk:'ساخت گروهی کاربر', act_alerts:'باز کردن هشدارها',
  wd_mon:'دوشنبه', wd_tue:'سه‌شنبه', wd_wed:'چهارشنبه', wd_thu:'پنجشنبه', wd_fri:'جمعه', wd_sat:'شنبه', wd_sun:'یکشنبه',
},
en: {
  app_sub:'DNS & game-server management panel', login:'Sign in', username:'Username', password:'Password',
  totp:'Two-factor code', totp_hint:'Enter the 6-digit code from your authenticator app.',
  have_code:'I have a two-factor code', signing_in:'Signing in…', logout:'Log out',
  dashboard:'Overview', zones:'My Domains', games:'Game Servers', resolver:'DNS Answering', ddns:'Changing IP (DDNS)',
  users:'Panel Admins', security:'Sign-in Security', logs:'Logs', tools:'Test Tools',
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
  analytics:'Stats & Reports', clients:'Devices & Networks', upstreams_nav:'Helper Servers', blocklist_nav:'Ad Blocking',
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
  subscribers:'Subscribers & Whitelist', smart:'Smart Domains',
  access_mode:'Who may use this DNS?', access_public:'Everyone (public)',
  access_whitelist:'Subscribers only', access_public_desc:'Anyone on the internet can set your DNS on their device and use it.',
  access_whitelist_desc:'Only subscribers you created here who registered their IP can use it; everyone else gets no answer.',
  access_warn:'Note: with “Subscribers only” on, anyone without a registered IP stops getting DNS answers.',
  portal_link:'Subscriber IP-registration link', invite_text:'Ready message to send a subscriber',
  copy_invite:'Copy invite text', new_subscriber:'New subscriber', edit_subscriber:'Edit subscriber',
  subscriber_name:'Display name', expires:'Subscription end date', max_ips:'Max IPs',
  registered_ips:'Registered IPs', no_ips:'No IP registered yet', register_ip:'Register IP',
  reset_password:'New password', queries_24_short:'Requests (24h)', traffic:'Relayed traffic',
  never_expires:'No expiry', expired:'Expired', remove_ip:'Remove this IP',
  smart_master:'Route chosen domains via our server', sni_master:'Traffic relay engine on',
  downloads_master:'Route downloads via our server too',
  downloads_warn:'Warning: big downloads use a lot of your server traffic; usually keep this off.',
  smart_categories:'Ready-made categories', smart_custom:'My chosen domains',
  add_smart_domain:'Add smart domain', domain_count:'domains', sample_domains:'Sample domains',
  smart_traffic:'Traffic relayed via your server', sni_connections:'Relayed connections (24h)',
  sni_bytes:'Relayed volume (24h)', top_relayed:'Top relayed domains',
  smart_traffic_desc:'This traffic passed through your server.',
  subscribers_count:'Subscribers', registered_ips_count:'Registered IPs',
  smart_traffic_card:'Smart traffic (24h)', whitelist_on_note:'“Subscribers only” mode is on; only registered IPs get answers.',
  api_unavailable:'This section is not enabled on the server yet.',
  password_keep:'Password (blank = unchanged)', username_hint:'English letters and numbers',
  live_log:'Live Log', user:'User', protocol:'Connection',
  cat_normal:'Normal', cat_blocked:'Blocked', cat_refused:'Refused', cat_smart:'Smart',
  cat_cache:'Cache', cat_error:'Error', cat_sni:'Via server',
  live_connected:'Connected', live_disconnected:'Disconnected', live_waiting:'Connecting…',
  live_pause:'Pause', live_resume:'Resume', live_autoscroll:'Auto-follow',
  live_search:'Search domain…', live_user_filter:'Username or IP…',
  live_pending:'{x} new events waiting', live_last_updated:'Last updated',
  live_offline:'Offline', live_all:'All', live_empty:'No requests yet.',
  live_no_match:'Nothing matches this filter.',
  nav_main:'Main', nav_users:'Users', nav_network:'Network', rewrites:'DNS Rewrites',
  rewrite_new:'New rewrite', rewrite_edit:'Edit rewrite', rewrite_answer:'Custom answer',
  rewrite_explain:'Whenever someone asks for this domain, they get your custom answer instead of the real one — e.g. point a domain at your own server IP.',
  policy:'Rules', policy_title:'Rules for this user', policy_cats:'What should be blocked for this user?',
  pol_ads:'Ads', pol_gambling:'Gambling', pol_adult:'Adult content',
  pol_social:'Social networks', pol_gaming:'Games', pol_streaming:'Streaming & video',
  safe_search:'Safe search', custom_block:'Extra blocked domains (one per line)',
  custom_allow:'Always-allowed domains (one per line)',
  seen_devices:'Seen devices', rename_hint:'Give this IP a friendly name so it shows with that name in the live log.',
  device_name:'Device name', last_seen:'Last seen',
  alert_webhook:'Alert webhook URL', alert_test:'Send test alert', alert_sent:'Test alert sent.',
  log_retention_days:'Keep logs (days)', cache_flush:'Flush cache', cache_flushed:'Cache flushed.',
  update_available:'A new version is available', update_cmd:'Update command', current_version:'Current version',
  latest_version:'Latest version', resources:'Server resources', cpu:'CPU', memory:'Memory (RAM)',
  disk:'Disk', load_avg:'System load', history_7d:'Last 7 days',
  palette:'Quick search', palette_hint:'Type a page or action… (Ctrl+K)',
  act_flush_cache:'Flush cache', act_add_sub:'Add a new subscriber', act_theme:'Toggle dark/light theme',
  act_density:'Compact tables', collapse:'Collapse menu', expand:'Expand menu',
  categories_mix:'Outcome categories', used:'used', of:'of',
  greet_morning:'Good morning', greet_afternoon:'Good afternoon', greet_evening:'Good evening', greet_night:'Good night',
  dash_hello_sub:'Your DNS server is online and answering.',
  dash_hello_warn:'Some services are not answering — check the health section below.',
  quick_actions:'Quick actions', server_online:'Server online', server_check:'Needs a look',
  cli_title:'The giksdns command on your server', cli_about:'About & server menu',
  cli_hint:'On the Linux server itself, just type giksdns to open a simple menu. From there you can change the admin username and password, check service status, update, or take a backup — no need to open this panel.',
  cli_copy:'Copy command', feat_fast:'Fast answers', feat_ads:'Ad blocking', feat_game:'Built for gaming',
  traffic_limit:'Traffic limit (GB)', traffic_limit_hint:'0 means unlimited. Only traffic relayed via the server (SmartDNS) counts.',
  traffic_period:'Quota period', period_days:'{x} days', traffic_unlimited:'Unlimited',
  traffic_remaining:'Remaining', traffic_exceeded:'Out of traffic', traffic_reset:'Reset usage',
  traffic_reset_confirm:'Reset traffic usage for “{x}”? Counting starts again from now.',
  traffic_reset_done:'Traffic usage reset.', traffic_top:'Top traffic users',
  quota_warn_users:'{x} user(s) are out of traffic', cat_quota:'Out of traffic',
  sort_default:'Default order', sort_traffic_desc:'Highest usage', sort_percent_desc:'Closest to limit',
  filter_exceeded_only:'Out of traffic only', traffic_of_period:'per {x} days',
  alerts:'Alerts', alerts_empty:'No alerts — everything looks fine.', alerts_unread:'{x} unread alert(s)',
  mark_read:'Mark read', mark_all_read:'Mark all read', alert_kind_quota:'Out of traffic',
  alert_kind_expiry:'Expiring soon', alert_kind_backup:'Backup', alert_kind_upstream:'Helper server',
  alert_kind_blocklist:'Blocklist', alert_kind_security:'Security', alert_kind_system:'System',
  alert_kind_update:'Update', alert_kind_error:'Error', alert_kind_warning:'Warning', alert_kind_info:'Info',
  sessions:'Sign-in sessions', sessions_empty:'No active sessions found.', session_current:'This session',
  session_revoke:'Revoke session', session_revoke_confirm:'Revoke the session for “{x}”? That device will be signed out of the panel.',
  session_revoke_current_confirm:'This is your current session — revoking it signs you out too. Continue?',
  session_revoked:'Session revoked.', device_browser:'Device / browser', signed_in_at:'Signed in',
  bulk_create:'Create users in bulk', bulk_count:'How many users?', bulk_prefix:'Username prefix',
  bulk_prefix_hint:'E.g. user makes user1, user2, …', bulk_expires_days:'Valid for (days)',
  bulk_expires_hint:'Empty or 0 means no expiry date.', bulk_hint:'All users get these settings, each with its own random password.',
  bulk_results:'Users created', bulk_warn:'Passwords are shown only this once — copy or download them now.',
  bulk_created_count:'{x} user(s) created.', bulk_none:'No users were created — the server returned an empty list.',
  copy_all:'Copy all', download_txt:'Download .txt', download:'Download',
  heatmap:'Busiest hours of the week', cache_stats:'Ready memory (cache)', cache_entries:'Answers kept',
  cache_evictions:'Dropped when full', upstream_history:'Helper-server speed over time',
  latency_min:'Fastest', latency_max:'Slowest', latency_last:'Latest', share:'Share',
  auto_backup:'Automatic backups', auto_backup_hint:'The server backs up settings and users on a schedule so you can roll back if something goes wrong.',
  auto_backup_hours:'Back up every (hours)', auto_backup_keep:'Keep how many backups?',
  auto_backup_run:'Back up now', auto_backup_list:'Automatic backups',
  auto_backup_empty:'No automatic backup yet.', auto_backup_done:'Automatic backup created.',
  backup_file:'Backup file', backup_size:'File size',
  portal_settings:'Subscriber page (portal)', portal_title:'Subscriber page title',
  portal_title_hint:'E.g. “Our gaming DNS” — shown at the top of the page subscribers see. Empty means the default title.',
  portal_announcement:'Announcement for subscribers',
  portal_announcement_hint:'Text shown at the top of the subscriber page, e.g. maintenance news. Empty means no announcement.',
  expiring_soon:'Subscriptions ending soon', expiring_count:'{x} subscription(s) ending soon',
  days_left:'{x} day(s) left', expires_today:'Ends today', view_subscribers:'View subscribers',
  act_bulk:'Create users in bulk', act_alerts:'Open alerts',
  wd_mon:'Mon', wd_tue:'Tue', wd_wed:'Wed', wd_thu:'Thu', wd_fri:'Fri', wd_sat:'Sat', wd_sun:'Sun',
}};

/* ============================== state ============================== */
const store = {
  get(k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } },
};
const state = {
  lang: store.get('giksdns_lang', 'fa') === 'en' ? 'en' : 'fa',
  theme: store.get('giksdns_theme', 'dark') === 'light' ? 'light' : 'dark',
  density: store.get('giksdns_density', 'cozy') === 'compact' ? 'compact' : 'cozy',
  collapsed: store.get('giksdns_collapsed', '0') === '1',
  user: null, csrf: null, route: 'dashboard',
  zones: [], selectedZoneId: null, records: [],
  profiles: [], logTab: 'queries', logLimit: 100, blockFilter: 'all',
  totpSetup: null, chartData: null, analyticsHours: 24, liveTimer: null,
  /* live layer (v0.3.2) */
  events: null, eventsConnected: false, eventsRetry: 0, eventsReconnectTimer: null,
  lastQueryId: null, lastSniId: null, seenQueryIds: new Set(), seenSniIds: new Set(),
  autoTimer: null, softRefreshing: false, softRefreshFailed: false, softHadFailure: false,
  viewSeq: 0, lastUpdatedAt: null, liveOnline: true, formBaseline: null,
  lastToggleAt: 0, dashboardLive: null,
  liveLog: { entries: [], pending: [], paused: false, autoScroll: true,
    filter: 'all', search: '', userFilter: '', loaded: false,
    counters: { all: 0, normal: 0, blocked: 0, refused: 0, smart: 0, cache: 0, error: 0, sni: 0, quota: 0 }, counted: new Set() },
  subSort: 'default', subExceededOnly: false,
  /* v0.7 alerts center + analytics extras cache */
  alerts: { unread: 0, items: null, open: false, loading: false, lastFetch: 0, available: true },
  anExtra: null,
};
const t = (k) => (I18N[state.lang] && I18N[state.lang][k]) || I18N.en[k] || k;
const locale = () => (state.lang === 'fa' ? 'fa-IR' : 'en-US');
const isAdmin = () => !!state.user && state.user.role === 'admin';
const canWrite = () => !!state.user && state.user.role !== 'viewer';

/* ============================== plain-language help (?) ============================== */
const HELP = {
dashboard:{fa:'نمای کلی همه‌چیز: چند نفر از DNS شما استفاده کردن، چقدر تبلیغ مسدود شده و سرور سالمه یا نه.',en:'The big picture: who used your DNS, how much was blocked, and whether the server is healthy.'},
analytics:{fa:'آمار کامل استفاده از DNS؛ مثلاً پرتکرارترین دامنه‌ها و شلوغ‌ترین ساعت‌ها.',en:'Full DNS usage statistics, like the busiest domains and hours.'},
zones:{fa:'دامنه‌هایی که خودتان صاحبشان هستید و رکوردهایشان را اینجا مدیریت می‌کنید. اگر دامنه‌ای ندارید، لازم نیست چیزی اینجا بسازید.',en:'Domains you own and their records. If you own no domain, you can ignore this.'},
games:{fa:'سرورهای بازی شما؛ پنل آنلاین بودنشان را چک می‌کند و اگر خاموش شوند، بازیکن‌ها را به آی‌پی پشتیبان می‌فرستد.',en:'Your game servers; the panel checks they are online and fails over to a backup IP if not.'},
clients:{fa:'دستگاه‌ها یا شبکه‌های خاصی که قانون جدا دارند؛ مثلاً خانه‌تان تبلیغاتش مسدود شود ولی بقیه نه.',en:'Specific devices or networks with their own rules, e.g. ad-blocking only at home.'},
upstreams_nav:{fa:'سرورهای کمکی که وقتی جواب یک دامنه را نمی‌دانیم، از آن‌ها می‌پرسیم؛ مثل 1.1.1.1 و 8.8.8.8.',en:'Helper servers we ask when we do not know an answer, like 1.1.1.1 and 8.8.8.8.'},
blocklist_nav:{fa:'لیست دامنه‌های تبلیغاتی و خطرناک که خودکار مسدود می‌شوند تا تبلیغ و بدافزار کمتر ببینید.',en:'Lists of ad and dangerous domains blocked automatically.'},
resolver:{fa:'تنظیمات اصلی پاسخ‌دهی DNS: از چه سرورهایی کمک بگیریم، تبلیغات مسدود شود یا نه و چه کسانی اجازه استفاده دارند.',en:'Main DNS answering settings: helpers, ad-blocking, and who may use it.'},
ddns:{fa:'اگر آی‌پی خانه یا سرورتان مدام عوض می‌شود، این بخش آدرس دامنه را خودکار با آی‌پی جدید به‌روز می‌کند.',en:'If your IP keeps changing, this keeps your domain pointing at the new IP automatically.'},
settings_nav:{fa:'تنظیمات کلی سرور: عمومی بودن DNS، سرعت، کش و محدودیت‌ها. اگر مطمئن نیستید، پیش‌فرض‌ها خوب‌اند.',en:'General server settings. The defaults are fine if you are unsure.'},
users:{fa:'مدیران خود پنل؛ کسانی که می‌توانند وارد همین پنل شوند. با «کاربران DNS» فرق دارد.',en:'Panel admins who can sign in here. Different from DNS subscribers.'},
security:{fa:'امنیت ورود به پنل: رمز دومرحله‌ای و کلیدهای اتصال برنامه‌های دیگر.',en:'Panel sign-in security: two-factor codes and API keys.'},
logs:{fa:'گزارش همه درخواست‌های DNS و کارهایی که در پنل انجام شده؛ برای پیدا کردن مشکل.',en:'A record of DNS requests and panel actions, useful for troubleshooting.'},
tools:{fa:'ابزار تست: یک دامنه را امتحان کنید ببینید DNS چه جوابی می‌دهد و پشتیبان بگیرید.',en:'Test tools: try a domain lookup and make backups.'},
subscribers:{fa:'کاربرانی که اجازه دارند از DNS شما استفاده کنند. هر کاربر نام کاربری و رمز دارد و آی‌پی‌اش را ثبت می‌کند.',en:'People allowed to use your DNS. Each has a username/password and registers their IP.'},
smart:{fa:'دامنه‌های انتخابی (مثل بازی‌ها یا سرویس‌های خاص) از مسیر سرور شما رد می‌شوند تا بهتر یا بدون محدودیت باز شوند؛ بقیه اینترنت عادی می‌ماند.',en:'Chosen domains route through your server so they open better; the rest stays normal.'},
livelog:{fa:'هر درخواستی که به DNS شما می‌رسد همین لحظه اینجا دیده می‌شود: چه کاربری، چه دامنه‌ای خواسته و نتیجه‌اش معمولی، بلاک‌شده، ردشده یا هوشمند بوده است.',en:'Every request to your DNS appears here instantly: which user, which domain, and whether it was normal, blocked, refused or smart.'},
live_log:{fa:'هر درخواستی که به DNS شما می‌رسد همین لحظه اینجا دیده می‌شود: چه کاربری، چه دامنه‌ای خواسته و نتیجه‌اش چه بوده است.',en:'Every request to your DNS appears here instantly: which user, which domain, and its outcome.'},
live_pause:{fa:'موقتاً نمایش رویدادهای جدید را نگه می‌دارد تا راحت بخوانید؛ رویدادها گم نمی‌شوند و با «ادامه» همه با هم می‌آیند.',en:'Temporarily holds new events so you can read; nothing is lost and Resume shows them all.'},
live_autoscroll:{fa:'روشن باشد، با آمدن درخواست جدید صفحه خودکار بالای لیست می‌ماند تا تازه‌ترین‌ها را ببینید.',en:'When on, the list stays at the top so you always see the newest requests.'},
live_filter:{fa:'فقط یک نوع نتیجه را نشان بده: معمولی یعنی جواب عادی گرفته، بلاک‌شده یعنی تبلیغ یا خطرناک بوده، ردشده یعنی اجازه نداشته و هوشمند یعنی از سرور شما رد شده است.',en:'Show one outcome only: normal = answered, blocked = ad/dangerous, refused = not allowed, smart = routed via your server.'},
live_status:{fa:'وضعیت اتصال زنده پنل به سرور؛ سبز یعنی رویدادها همان لحظه می‌رسند و صفحه‌ها خودکار تازه می‌شوند.',en:'Live connection status; green means events arrive instantly and pages refresh themselves.'},
live_search:{fa:'اسم دامنه را بنویسید تا فقط درخواست‌های همان دامنه دیده شوند.',en:'Type a domain name to see only requests for it.'},
live_user_filter:{fa:'نام کاربری اشتراک یا آی‌پی را بنویسید تا فقط درخواست‌های همان کاربر دیده شوند.',en:'Type a subscriber username or IP to see only that user’s requests.'},
access_mode:{fa:'«عمومی» یعنی هر کسی در اینترنت می‌تواند از DNS شما استفاده کند. «فقط کاربران مجاز» یعنی فقط کسانی که ساخته‌اید و آی‌پی‌شان را ثبت کرده‌اند.',en:'Public = anyone can use your DNS. Whitelist = only subscribers who registered their IP.'},
portal_link:{fa:'این لینک را برای کاربر بفرستید. آنجا با نام کاربری و رمزش وارد می‌شود، آی‌پی‌اش را با یک دکمه ثبت می‌کند و آموزش اتصال را می‌بیند.',en:'Send this link to a subscriber: they sign in, register their IP with one tap, and see setup guides.'},
invite_text:{fa:'متن آماده‌ای که می‌توانید کپی کنید و برای کاربر بفرستید؛ فقط نام کاربری و رمزش را جایگزین کنید.',en:'A ready message to copy and send; just fill in their username and password.'},
subscriber_enabled:{fa:'اگر خاموش باشد، این کاربر دیگر نمی‌تواند از DNS استفاده کند، حتی اگر آی‌پی‌اش ثبت شده باشد.',en:'When off, this subscriber cannot use the DNS even with a registered IP.'},
expires:{fa:'بعد از این تاریخ اشتراک کاربر تمام می‌شود و DNS برایش کار نمی‌کند. خالی یعنی بدون تاریخ انقضا.',en:'After this date the subscription ends. Empty means no expiry.'},
max_ips:{fa:'کاربر حداکثر چند آی‌پی (مثلاً خانه و گوشی) می‌تواند ثبت کند.',en:'How many IPs (e.g. home and phone) the subscriber may register.'},
registered_ips:{fa:'آی‌پی‌هایی که این کاربر ثبت کرده و فقط از همان‌ها می‌تواند از DNS استفاده کند.',en:'IPs this subscriber registered; only these may use the DNS.'},
traffic:{fa:'حجم اینترنتی که از مسیر سرور شما برای این کاربر رد شده است.',en:'Internet traffic relayed through your server for this subscriber.'},
smartdns_enabled:{fa:'روشن باشد، دامنه‌های انتخابی پایین به آی‌پی سرور شما وصل می‌شوند تا ترافیکشان از سرور شما رد شود.',en:'When on, chosen domains point to your server so their traffic routes through it.'},
sni_proxy_enabled:{fa:'موتور عبور ترافیک؛ بدون این، دامنه‌های هوشمند فقط آدرسشان عوض می‌شود ولی ترافیک رد نمی‌شود. برای کارکرد واقعی روشنش کنید.',en:'The traffic-relay engine. Smart domains need this on to actually pass traffic.'},
downloads_via_proxy:{fa:'اگر روشن باشد دانلودهای بزرگ هم از سرور شما رد می‌شوند و ترافیک سرور را زیاد مصرف می‌کنند. معمولاً خاموش بهتر است.',en:'When on, big downloads also relay through your server and use lots of its traffic. Usually keep off.'},
smart_category:{fa:'یک دسته آماده از دامنه‌ها (مثلاً یک بازی یا سرویس). روشنش کنید تا همه دامنه‌های آن دسته از سرور شما رد شوند.',en:'A ready-made group of domains. Turn it on to route all of them via your server.'},
custom_smart_domain:{fa:'دامنه‌ای که خودتان اضافه می‌کنید تا از سرور شما رد شود؛ مثلاً example.com. زیردامنه‌هایش هم حساب می‌شوند.',en:'A domain you add yourself to route via your server; subdomains count too.'},
sni_traffic:{fa:'این ترافیک واقعاً از سرور شما رد شده است؛ هرچه بیشتر باشد، مصرف اینترنت سرور بیشتر است.',en:'Traffic that really passed through your server; more means more server bandwidth used.'},
queries_24:{fa:'در ۲۴ ساعت گذشته چند بار از DNS شما سؤال پرسیده شده است.',en:'How many DNS questions were asked in the last 24 hours.'},
blocked_24:{fa:'چند درخواست تبلیغاتی یا خطرناک در ۲۴ ساعت گذشته مسدود شده است.',en:'Ad or dangerous requests blocked in the last 24 hours.'},
cache_hit:{fa:'چند درصد جواب‌ها از حافظه آماده (کش) داده شده‌اند؛ هرچه بالاتر، DNS سریع‌تر است.',en:'Share of answers served from ready memory (cache); higher means faster.'},
avg_latency:{fa:'میانگین زمانی که طول می‌کشد تا جواب DNS برسد؛ کمتر یعنی سریع‌تر.',en:'Average time to answer a DNS question; lower is faster.'},
unique_clients:{fa:'چند دستگاه یا آی‌پی متفاوت در ۲۴ ساعت گذشته از DNS شما استفاده کرده‌اند.',en:'How many different devices/IPs used your DNS in 24 hours.'},
zones_total:{fa:'دامنه‌های خودتان و رکوردهایشان که در پنل ساخته‌اید.',en:'Your own domains and their records in the panel.'},
game_servers:{fa:'سرورهای بازی ثبت‌شده در پنل.',en:'Game servers registered in the panel.'},
uptime:{fa:'سرور از آخرین روشن‌شدن چقدر بدون وقفه کار کرده است.',en:'How long the server has run without restarting.'},
public_dns:{fa:'آدرس‌هایی که بقیه برای وصل شدن به DNS شما لازم دارند؛ آی‌پی برای تنظیم دستی، DoH برای مرورگر و DoT برای اندروید.',en:'Addresses others need to connect: IP for manual setup, DoH for browsers, DoT for Android.'},
queries_24h:{fa:'نمودار درخواست‌های DNS در هر ساعت؛ خط سبز همه درخواست‌ها و خط قرمز مسدودشده‌ها.',en:'Hourly DNS requests; green = all, red = blocked.'},
protocol_mix:{fa:'کاربران از چه راهی وصل شده‌اند: عادی (UDP/TCP)، مرورگر (DoH) یا اندروید (DoT).',en:'How users connected: plain (UDP/TCP), browser (DoH), or Android (DoT).'},
result_mix:{fa:'نتیجه جواب‌ها؛ مثلاً موفق، دامنه پیدا نشد (NXDOMAIN) یا مسدود شد.',en:'Answer outcomes, e.g. success, not found (NXDOMAIN), or blocked.'},
qtype_mix:{fa:'نوع سؤال‌ها؛ A یعنی آی‌پی نسخه ۴ و AAAA یعنی نسخه ۶.',en:'Question types; A = IPv4 address, AAAA = IPv6 address.'},
top_domains:{fa:'دامنه‌هایی که بیشتر از همه از DNS شما پرسیده شده‌اند.',en:'Domains asked about most often.'},
top_clients:{fa:'آی‌پی‌هایی که بیشتر از همه از DNS شما استفاده کرده‌اند.',en:'IPs that used your DNS the most.'},
live_feed:{fa:'آخرین درخواست‌های DNS به‌صورت زنده؛ همان لحظه که درخواست برسد اینجا دیده می‌شود.',en:'Latest DNS requests, shown the moment they arrive.'},
upstream_health:{fa:'سرورهای کمکی چقدر سریع و سالم جواب می‌دهند؛ عدد کمتر یعنی سریع‌تر.',en:'How fast and healthy the helper servers are; lower is faster.'},
cache:{fa:'حافظه آماده جواب‌ها؛ باعث می‌شود سؤال‌های تکراری خیلی سریع جواب داده شوند.',en:'Ready memory of answers so repeated questions are answered instantly.'},
blocklist_stats:{fa:'چند دامنه تبلیغاتی و خطرناک در لیست مسدودسازی هست و آخرین بار کی به‌روز شده.',en:'How many ad/dangerous domains are listed and when it last updated.'},
health:{fa:'بخش‌های اصلی سرور روشن و سالم‌اند یا نه.',en:'Whether the main server parts are up and healthy.'},
public_resolver:{fa:'روشن باشد هر کسی در اینترنت می‌تواند از DNS شما استفاده کند. اگر فقط کاربران مجاز می‌خواهید، از صفحه «کاربران و وایت‌لیست» حالت را عوض کنید.',en:'On = anyone can use your DNS. For subscribers only, change the mode on the Whitelist page.'},
doh_public:{fa:'DNS از راه مرورگر و برنامه‌ها (DoH) بدون ورود به پنل کار کند.',en:'Allow browser/app DNS (DoH) without panel sign-in.'},
dot_enabled:{fa:'DNS خصوصی اندروید (DoT) روی پورت ۸۵۳ روشن باشد.',en:'Enable Android Private DNS (DoT) on port 853.'},
blocklist_enabled:{fa:'دامنه‌های تبلیغاتی و خطرناک خودکار مسدود شوند.',en:'Automatically block ad and dangerous domains.'},
allowed_cidrs:{fa:'بازه‌های آی‌پی که اجازه استفاده از DNS دارند؛ 0.0.0.0/0 یعنی همه. معمولاً دست نزنید و از صفحه وایت‌لیست مدیریت کنید.',en:'IP ranges allowed to use the DNS; 0.0.0.0/0 means everyone. Usually manage via the Whitelist page.'},
upstreams:{fa:'سرورهای کمکی، هر خط یکی؛ وقتی جواب را نمی‌دانیم از آن‌ها می‌پرسیم. سریع‌ترینشان خودکار انتخاب می‌شود.',en:'Helper servers, one per line; the fastest is picked automatically.'},
blocklist_urls:{fa:'آدرس لیست‌های آماده دامنه‌های تبلیغاتی که روزانه دانلود و به‌روز می‌شوند.',en:'Ready-made ad-domain lists downloaded and refreshed daily.'},
rate_limit_qps:{fa:'هر آی‌پی در هر ثانیه حداکثر چند سؤال می‌تواند بپرسد؛ جلوی سوءاستفاده و حمله را می‌گیرد.',en:'Max questions per IP per second; stops abuse and attacks.'},
rate_limit_burst:{fa:'در لحظه‌های شلوغ کوتاه، چقدر بیشتر از حد معمول اجازه داده شود تا کاربر عادی اذیت نشود.',en:'Short busy-moment allowance above the normal limit so normal users are not hurt.'},
block_response:{fa:'وقتی دامنه‌ای مسدود است چه جوابی بدهیم: «پیدا نشد» یا آی‌پی صفر.',en:'Answer for blocked domains: “not found” or a zero IP.'},
log_retention:{fa:'چند گزارش آخر نگه داشته شود؛ بیشتر یعنی حافظه بیشتر مصرف می‌شود.',en:'How many recent log entries to keep; more uses more storage.'},
cache_enabled:{fa:'جواب‌ها در حافظه آماده نگه داشته شوند تا سریع‌تر جواب بدهیم.',en:'Keep answers in ready memory for faster replies.'},
cache_max_entries:{fa:'حداکثر چند جواب در حافظه آماده نگه داشته شود.',en:'Maximum answers kept in ready memory.'},
cache_min_ttl:{fa:'جواب‌ها دست‌کم چند ثانیه در حافظه بمانند، حتی اگر خودشان زودتر منقضی شوند.',en:'Keep answers at least this many seconds.'},
cache_max_ttl:{fa:'جواب‌ها حداکثر چند ثانیه در حافظه بمانند تا کهنه نشوند.',en:'Keep answers at most this many seconds so they stay fresh.'},
name:{fa:'یک نام ساده برای اینکه بعداً راحت پیداش کنید.',en:'A simple name so you can find it later.'},
username:{fa:'نام کاربری برای ورود؛ فقط حروف و عدد انگلیسی بهتر است.',en:'Sign-in name; English letters and numbers work best.'},
password:{fa:'رمز ورود؛ یک رمز قوی و متفاوت انتخاب کنید و به کسی ندهید.',en:'Sign-in password; pick a strong, unique one.'},
role:{fa:'مدیر همه‌چیز را می‌تواند عوض کند، اپراتور کارهای روزمره را انجام می‌دهد و مشاهده‌گر فقط نگاه می‌کند.',en:'Admin can change everything, operator does daily work, viewer only looks.'},
zone_name:{fa:'نام دامنه‌ای که مال خودتان است؛ مثلاً example.com.',en:'A domain you own, e.g. example.com.'},
record_name:{fa:'بخش اول آدرس؛ @ یعنی خود دامنه و www یعنی www.example.com.',en:'The first part of the address; @ means the domain itself.'},
type:{fa:'نوع رکورد؛ A یعنی آی‌پی سرور، CNAME یعنی نام مستعار دامنه دیگر و MX یعنی ایمیل.',en:'Record type; A = server IP, CNAME = alias, MX = email.'},
content:{fa:'مقدار رکورد؛ مثلاً برای A آی‌پی سرور را بنویسید.',en:'The record value; for A, the server IP.'},
ttl:{fa:'جواب تا چند ثانیه در حافظه بقیه بماند؛ ۳۶۰۰ یعنی یک ساعت.',en:'How long others may remember this answer; 3600 = one hour.'},
priority:{fa:'برای ایمیل و بازی؛ عدد کمتر یعنی اول آن انتخاب شود.',en:'For email/game records; lower number is tried first.'},
port:{fa:'شماره پورت سرور؛ مثلاً ماینکرفت معمولاً ۲۵۵۶۵ است.',en:'Server port number; Minecraft is usually 25565.'},
weight:{fa:'بین چند سرور هم‌اولویت، کدام بیشتر انتخاب شود؛ عدد بزرگ‌تر یعنی سهم بیشتر.',en:'Among equal servers, bigger number gets more share.'},
template:{fa:'قالب آماده‌ای که رکوردهای لازم را خودکار برایتان می‌سازد.',en:'A ready template that creates the needed records for you.'},
ip:{fa:'آی‌پی سرور یا دستگاه؛ مثل 203.0.113.10.',en:'Server or device IP, e.g. 203.0.113.10.'},
hostname:{fa:'نام زیر دامنه؛ مثلاً play یعنی play.example.com.',en:'Subdomain name; e.g. play means play.example.com.'},
mail_host:{fa:'آدرس سرور ایمیل شما؛ مثل mail.example.com.',en:'Your mail server address, e.g. mail.example.com.'},
file:{fa:'فایل پشتیبان یا وارد کردن که از قبل دارید را انتخاب کنید.',en:'Pick a backup/import file you already have.'},
game_name:{fa:'نام سرور بازی برای نمایش در پنل.',en:'Game server name shown in the panel.'},
game_type:{fa:'نوع بازی تا قالب و پورت درست انتخاب شود.',en:'Game type so the right template and port are used.'},
zone:{fa:'دامنه‌ای که آدرس این سرور زیر آن ساخته می‌شود.',en:'Domain under which this server address is created.'},
backup_ip:{fa:'اگر سرور اصلی خاموش شد، بازیکن‌ها موقتاً به این آی‌پی فرستاده شوند.',en:'If the main server dies, players are sent to this IP temporarily.'},
auto_revert:{fa:'وقتی سرور اصلی دوباره روشن شد، خودکار به همان برگردیم.',en:'Automatically switch back when the main server returns.'},
block_ads:{fa:'تبلیغات برای این گروه مسدود شود.',en:'Block ads for this group.'},
block_malware:{fa:'سایت‌های خطرناک و بدافزار برای این گروه مسدود شوند.',en:'Block dangerous/malware sites for this group.'},
cidr:{fa:'بازه آی‌پی؛ مثلاً 192.168.1.0/24 یعنی همه دستگاه‌های خانه. یک آی‌پی تنها را با /32 بنویسید.',en:'IP range; 192.168.1.0/24 = whole home network. Single IP uses /32.'},
profile:{fa:'گروه قوانینی که برای این دستگاه اعمال شود؛ مثلاً خانواده یا گیمینگ.',en:'Rule group applied to this device, e.g. Family or Gaming.'},
client_name:{fa:'نام ساده این دستگاه یا شبکه؛ مثلاً خانه.',en:'Simple name for this device/network, e.g. Home.'},
enabled:{fa:'روشن باشد این قانون اعمال می‌شود؛ خاموش یعنی موقتاً نادیده گرفته شود.',en:'On = this rule applies; off = temporarily ignored.'},
note:{fa:'یادداشت برای خودتان؛ روی کارکرد اثری ندارد.',en:'A note for yourself; no effect on behavior.'},
domain:{fa:'نام دامنه؛ مثلاً ads.example.com. زیردامنه‌هایش هم حساب می‌شوند.',en:'Domain name, e.g. ads.example.com; subdomains count too.'},
list_type:{fa:'«مسدود» یعنی این دامنه باز نشود و «مجاز» یعنی همیشه باز شود، حتی اگر در لیست تبلیغات باشد.',en:'Deny = never open; Allow = always open even if listed as ads.'},
key_name:{fa:'نام کلید تا بدانید برای کدام برنامه ساخته‌اید.',en:'Key name so you know which app it is for.'},
lookup_name:{fa:'دامنه‌ای که می‌خواهید امتحان کنید DNS چه جوابی برایش می‌دهد.',en:'Domain to test what answer DNS gives.'},
source:{fa:'جواب از دامنه‌های خودتان باشد یا از سرورهای کمکی اینترنت.',en:'Answer from your own domains or from internet helpers.'},
reset_password:{fa:'رمز جدیدی برای کاربر می‌سازید؛ رمز قبلی دیگر کار نمی‌کند.',en:'Set a new password; the old one stops working.'},

rewrites:{fa:'دامنه را به جواب دلخواه خودتان وصل می‌کند؛ مثلاً example.com همیشه به آی‌پی سرور شما برود. برای همه کاربران اعمال می‌شود.',en:'Points a domain at your own answer, e.g. example.com always goes to your server IP. Applies to everyone.'},
rewrite_answer:{fa:'جوابی که داده می‌شود: برای A آی‌پی نسخه ۴، برای AAAA آی‌پی نسخه ۶ و برای CNAME اسم یک دامنه دیگر.',en:'The answer given: IPv4 for A, IPv6 for AAAA, another domain name for CNAME.'},
policy:{fa:'قانون مخصوص همین کاربر: چه دسته‌هایی برایش مسدود شود، جستجوی امن روشن باشد یا نه و دامنه‌های اضافه.',en:'Rules just for this user: which categories are blocked, safe search, and extra domains.'},
safe_search:{fa:'نتایج جستجو را برای بچه‌ها امن می‌کند؛ گوگل و بینگ و یوتیوب روی حالت امن می‌روند.',en:'Makes search results kid-safe on Google, Bing and YouTube.'},
custom_block:{fa:'دامنه‌هایی که فقط برای این کاربر مسدود شوند، هر خط یکی؛ زیردامنه‌ها هم حساب می‌شوند.',en:'Domains blocked only for this user, one per line; subdomains count too.'},
custom_allow:{fa:'دامنه‌هایی که برای این کاربر همیشه باز باشند، حتی اگر در دسته‌های مسدود باشند.',en:'Domains always allowed for this user, even if in a blocked category.'},
alert_webhook:{fa:'اگر سرور مشکلی پیدا کند به این آدرس پیام فرستاده می‌شود؛ مثلاً وب‌هوک دیسکورد یا تلگرام. خالی یعنی بدون هشدار.',en:'Alerts are sent to this URL when something breaks, e.g. a Discord webhook. Empty = no alerts.'},
log_retention_days:{fa:'لاگ درخواست‌ها چند روز نگه داشته شود؛ بعدش خودکار پاک می‌شود تا دیسک پر نشود.',en:'How many days of request logs to keep before auto-cleanup.'},
cache_flush:{fa:'حافظه آماده جواب‌ها را خالی می‌کند تا جواب‌های تازه از اینترنت گرفته شود؛ اگر جواب اشتباه می‌بینید این را بزنید.',en:'Clears ready-made answers so fresh ones are fetched; use if you see a wrong answer.'},
resources:{fa:'مصرف پردازنده، حافظه و دیسک سرور همین حالا؛ اگر نزدیک پر شدن باشد سرور کند می‌شود.',en:'Current CPU, memory and disk usage; near-full means the server slows down.'},
history_7d:{fa:'در هر روز از هفته گذشته چند درخواست آمده و چند تا مسدود شده است.',en:'Requests and blocked count for each of the last 7 days.'},
seen_devices:{fa:'آی‌پی‌هایی که از DNS شما استفاده کرده‌اند؛ برای هر کدام اسم بگذارید تا در لاگ زنده راحت بشناسیدشان.',en:'IPs that used your DNS; name each one to recognize it in the live log.'},
device_name:{fa:'اسم ساده این دستگاه، مثلاً «گوشی من» یا «خانه».',en:'A simple name for this device, e.g. “My phone” or “Home”.'},
palette:{fa:'با Ctrl+K هر صفحه یا کاری را سریع پیدا و اجرا کنید، بدون گشتن در منو.',en:'Press Ctrl+K to quickly find any page or action without hunting in menus.'},
queries_count:{fa:'این کاربر یا دستگاه در ۲۴ ساعت گذشته چند بار از DNS استفاده کرده است.',en:'How often this user/device used DNS in 24 hours.'},
traffic_limit:{fa:'برای این کاربر سقف حجم بگذارید؛ مثلاً ۵۰ یعنی در هر بازه حداکثر ۵۰ گیگ ترافیک از سرور شما برایش رد می‌شود. صفر یعنی نامحدود. فقط ترافیک عبوری از سرور (دامنه‌های هوشمند) حساب می‌شود؛ خود DNS همیشه کار می‌کند و وقتی حجم تمام شود فقط عبور ترافیک قطع می‌شود.',en:'Cap this user’s relayed traffic, e.g. 50 = at most 50 GB per period through your server. 0 means unlimited. Only relayed (SmartDNS) traffic counts; DNS itself keeps working and only relaying stops when the quota runs out.'},
traffic_period:{fa:'حجم در چه بازه‌ای حساب شود؛ بعد از پایان بازه، مصرف خودکار از اول شروع می‌شود.',en:'The window usage is counted over; when it ends, counting restarts automatically.'},
traffic_reset:{fa:'مصرف ثبت‌شده این کاربر را همین حالا صفر می‌کند تا دوباره بتواند از ترافیک عبوری استفاده کند.',en:'Clears this user’s recorded usage right now so they can use relayed traffic again.'},
top_traffic_users:{fa:'کاربرانی که بیشترین ترافیک عبوری از سرور شما را مصرف کرده‌اند.',en:'Users who consumed the most traffic relayed through your server.'},
quota_exceeded_users:{fa:'این کاربران به سقف حجمشان رسیده‌اند؛ DNS برایشان کار می‌کند ولی ترافیک هوشمندشان از سرور رد نمی‌شود تا بازه بعدی یا صفر کردن مصرف.',en:'These users hit their traffic cap; DNS still works but smart traffic no longer relays until the next period or a usage reset.'},
cli_menu:{fa:'اگر به پنل دسترسی ندارید، روی خود سرور دستور giksdns را بزنید؛ منویی باز می‌شود که از آن رمز مدیر، وضعیت سرویس و آپدیت را مدیریت می‌کنید.',en:'Locked out of the panel? Run giksdns on the server itself — a menu opens to manage the admin password, service status and updates.'},
alerts:{fa:'خبرهای مهم سرور اینجا می‌آید؛ مثلاً حجم کاربری تمام شده، اشتراکی دارد منقضی می‌شود یا پشتیبان‌گیری انجام شده. عدد روی زنگ یعنی چند هشدار را هنوز نخوانده‌اید.',en:'Important server news lands here — a user out of traffic, a subscription expiring, a backup done. The number on the bell is how many you have not read yet.'},
sessions:{fa:'دستگاه‌هایی که همین حالا وارد پنل شده‌اند. اگر دستگاه ناشناسی می‌بینید، نشستش را قطع کنید تا بیرون انداخته شود.',en:'Devices signed in to the panel right now. If you see one you do not recognize, revoke it to sign it out.'},
session_revoke:{fa:'این دستگاه را از پنل بیرون می‌اندازد؛ برای ورود دوباره باید رمز را بزند.',en:'Signs this device out of the panel; it will need the password to get back in.'},
bulk_create:{fa:'یک‌باره تعداد زیادی کاربر بسازید؛ مثلاً برای فروش یا دادن به گروهی از دوستان. برای هر کاربر رمز جدا ساخته می‌شود و همه را یکجا کپی یا دانلود می‌کنید.',en:'Create many subscribers at once, e.g. to sell or hand out to a group. Each gets its own password and you copy or download them all together.'},
bulk_count:{fa:'چند کاربر یک‌باره ساخته شود؛ بین ۱ تا ۱۰۰.',en:'How many users to create at once, between 1 and 100.'},
bulk_prefix:{fa:'اسم کاربران با این پیشوند ساخته می‌شود؛ مثلاً user یعنی user1، user2 و همین‌طور ادامه دارد. فقط حروف و عدد انگلیسی.',en:'Usernames start with this prefix: user makes user1, user2, and so on. English letters and numbers only.'},
bulk_expires_days:{fa:'اشتراک این کاربران چند روز اعتبار داشته باشد؛ خالی یا صفر یعنی بدون تاریخ انقضا.',en:'How many days these subscriptions stay valid; empty or 0 means no expiry.'},
heatmap:{fa:'در هر روز هفته و هر ساعت، چقدر درخواست DNS آمده است. خانهٔ پررنگ‌تر یعنی آن ساعت شلوغ‌تر بوده؛ برای فهمیدن ساعت اوج مصرف خوب است.',en:'How many DNS requests arrived each weekday and hour. Darker cells are busier — handy for spotting peak hours.'},
cache_stats:{fa:'حافظهٔ آمادهٔ جواب‌ها؛ هرچه درصد برخورد بالاتر باشد، جواب‌ها سریع‌تر و بدون پرسیدن از سرورهای کمکی داده می‌شوند.',en:'Ready memory of answers; a higher hit rate means faster answers without asking helper servers.'},
upstream_history:{fa:'سرورهای کمکی در گذر زمان چقدر سریع جواب داده‌اند؛ خط پایین‌تر یعنی سریع‌تر. اگر خط ناگهان بالا رفت، آن سرور کمکی کند یا خراب شده است.',en:'How fast helper servers answered over time; lower is faster. A sudden jump means that helper got slow or broke.'},
auto_backup:{fa:'سرور خودش سر وقت از همهٔ تنظیمات و کاربران پشتیبان می‌گیرد و چند پشتیبان آخر را نگه می‌دارد؛ اگر اشتباهی شد، از همین‌جا دانلود و بازیابی کنید.',en:'The server backs up all settings and users on a schedule and keeps the newest few; download and restore from here if something goes wrong.'},
auto_backup_hours:{fa:'هر چند ساعت یک پشتیبان خودکار گرفته شود؛ صفر یعنی پشتیبان‌گیری خودکار خاموش است.',en:'Take an automatic backup every this many hours; 0 turns automatic backups off.'},
auto_backup_keep:{fa:'چند پشتیبان خودکار آخر نگه داشته شود؛ قدیمی‌ترها خودکار پاک می‌شوند تا دیسک پر نشود.',en:'How many automatic backups to keep; older ones are deleted so the disk does not fill up.'},
portal_settings:{fa:'صفحه‌ای که کاربران شما می‌بینند؛ عنوان و اطلاعیه‌اش را اینجا عوض کنید.',en:'The page your subscribers see; change its title and announcement here.'},
portal_title:{fa:'عنوانی که بالای صفحهٔ کاربران نوشته می‌شود؛ مثلاً اسم سرویس شما. خالی بگذارید تا عنوان پیش‌فرض بماند.',en:'Title shown at the top of the subscriber page, e.g. your service name. Leave empty for the default.'},
portal_announcement:{fa:'پیامی که بالای صفحهٔ کاربران نشان داده می‌شود؛ برای خبرهایی مثل تعمیر سرور یا تغییر آدرس. خالی یعنی هیچ پیامی نشان داده نشود.',en:'A message shown at the top of the subscriber page, e.g. maintenance news. Empty shows nothing.'},
expiring_soon:{fa:'این اشتراک‌ها در چند روز آینده تمام می‌شوند؛ اگر می‌خواهید ادامه پیدا کنند، تاریخ پایانشان را از صفحهٔ کاربران جلو بیندازید.',en:'These subscriptions end in the next few days; extend their end date on the subscribers page to keep them going.'},
copy_all:{fa:'همهٔ نام کاربری‌ها و رمزها را یکجا کپی می‌کند تا در فایل یا پیام بچسبانید.',en:'Copies every username and password at once to paste into a file or message.'},
download_txt:{fa:'نام کاربری‌ها و رمزها را در یک فایل متنی ساده دانلود می‌کند تا نگهشان دارید.',en:'Downloads the usernames and passwords as a plain text file to keep.'},
settings:{fa:'تنظیمات اصلی پاسخ‌دهی DNS؛ اگر مطمئن نیستید، پیش‌فرض‌ها خوب‌اند و لازم نیست چیزی را عوض کنید.',en:'Main DNS answering settings; the defaults are fine if you are unsure.'},
profiles:{fa:'گروه‌های قانون آماده؛ مثلاً یک پروفایل تبلیغات را مسدود کند و پروفایل دیگر نه. بعد هر دستگاه را به یک پروفایل وصل می‌کنید.',en:'Ready-made rule groups, e.g. one blocks ads and another does not; then attach devices to a profile.'},
resolver_clients:{fa:'دستگاه‌ها یا شبکه‌هایی که قانون جدا می‌خواهند؛ آی‌پی یا بازه‌شان را با یک پروفایل وصل کنید.',en:'Devices or networks that need their own rules; link their IP or range to a profile.'},
blocklist:{fa:'دامنه‌هایی که خودتان دستی مسدود یا همیشه مجاز می‌کنید؛ جدا از لیست‌های آمادهٔ تبلیغات.',en:'Domains you block or always allow by hand, separate from the ready-made ad lists.'},
ddns_hosts:{fa:'اگر آی‌پی‌تان عوض می‌شود، اینجا یک اسم ثابت می‌سازید که همیشه به آی‌پی جدیدتان اشاره می‌کند.',en:'If your IP changes, make a fixed name here that always points at your newest IP.'},
api_keys:{fa:'کلیدهایی برای برنامه‌های دیگر تا بدون ورود به پنل به سرور وصل شوند؛ مثل کلید خانه است، به هر کسی ندهید و اگر لو رفت حذفش کنید.',en:'Keys for other apps to talk to the server without panel sign-in; treat them like house keys and delete any that leak.'},
two_factor:{fa:'یک رمز دوم از برنامهٔ احراز هویت گوشی؛ حتی اگر رمزتان لو برود، کسی بدون گوشی شما وارد پنل نمی‌شود.',en:'A second code from your phone authenticator app; even if your password leaks, nobody gets in without your phone.'},
lookup:{fa:'یک دامنه را همین‌جا امتحان کنید تا ببینید DNS شما چه جوابی می‌دهد؛ برای تست و پیدا کردن مشکل.',en:'Try a domain here to see what answer your DNS gives; handy for testing and troubleshooting.'},
backup:{fa:'همهٔ تنظیمات، کاربران و دامنه‌ها را در یک فایل دانلود کنید؛ اگر سرور خراب شد، با همان فایل همه‌چیز برمی‌گردد.',en:'Download all settings, users and domains as one file; restore from it if the server ever breaks.'},
general_settings:{fa:'تنظیمات کلی سرور: عمومی بودن DNS، سرعت، کش و صفحهٔ کاربران. پیش‌فرض‌ها برای بیشتر افراد خوب‌اند.',en:'General server settings: public access, speed, cache and the subscriber page. Defaults suit most people.'},
};
function helpText(key) {
  const h = HELP[key];
  return h ? (h[state.lang] || h.en || '') : '';
}
function help(key) {
  if (!HELP[key]) return '';
  return '<button type="button" class="help-btn" data-help="' + esc(key) + '" aria-label="?" ' +
    'aria-haspopup="true" aria-label="' + esc(helpText(key)) + '">?</button>';
}
let helpTipEl = null, helpTipFor = null, helpVia = null;
function hideHelp() {
  if (helpTipEl) helpTipEl.classList.remove('show');
  helpTipFor = null; helpVia = null;
}
function showHelp(btn) {
  const text = helpText(btn.dataset.help);
  if (!text) return;
  if (!helpTipEl) {
    helpTipEl = document.createElement('div');
    helpTipEl.className = 'help-tip';
    helpTipEl.setAttribute('role', 'tooltip');
    document.body.appendChild(helpTipEl);
  }
  helpTipEl.textContent = text;
  helpTipEl.classList.add('show');
  helpTipFor = btn;
  const r = btn.getBoundingClientRect();
  const tw = Math.min(280, window.innerWidth - 24);
  helpTipEl.style.width = tw + 'px';
  let left = r.left + r.width / 2 - tw / 2;
  left = Math.max(12, Math.min(left, window.innerWidth - tw - 12));
  helpTipEl.style.left = left + 'px';
  const th = helpTipEl.offsetHeight;
  let top = r.top - th - 10;
  if (top < 10) top = r.bottom + 10;
  helpTipEl.style.top = Math.max(10, Math.min(top, window.innerHeight - th - 10)) + 'px';
}
document.addEventListener('mouseover', (e) => {
  const b = e.target.closest && e.target.closest('.help-btn');
  if (b) { showHelp(b); helpVia = 'hover'; }
});
document.addEventListener('mouseout', (e) => {
  const b = e.target.closest && e.target.closest('.help-btn');
  if (b && helpTipFor === b) hideHelp();
});
document.addEventListener('focusin', (e) => {
  const b = e.target.closest && e.target.closest('.help-btn');
  if (b) showHelp(b);
});
document.addEventListener('focusout', (e) => {
  const b = e.target.closest && e.target.closest('.help-btn');
  if (b) hideHelp();
});
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('.help-btn');
  if (b) {
    e.preventDefault(); e.stopPropagation();
    if (helpTipFor === b && helpVia === 'click' && helpTipEl && helpTipEl.classList.contains('show')) hideHelp();
    else { showHelp(b); helpVia = 'click'; }
  } else if (!e.target.closest || !e.target.closest('.help-tip')) hideHelp();
}, true);
window.addEventListener('scroll', hideHelp, true);
window.addEventListener('resize', hideHelp);
const INTRO = {
  dashboard:{fa:'اینجا وضعیت کلی سرور و آدرس‌های اتصال به DNS را می‌بینید.',en:'Server status and DNS connection addresses at a glance.'},
  analytics:{fa:'آمار استفاده از DNS؛ چه دامنه‌هایی و چه کسانی بیشتر استفاده کرده‌اند.',en:'DNS usage statistics: busiest domains and users.'},
  zones:{fa:'دامنه‌های خودتان و رکوردهایشان را اینجا مدیریت می‌کنید.',en:'Manage your own domains and their records.'},
  games:{fa:'سرورهای بازی و آنلاین بودنشان را اینجا زیر نظر دارید.',en:'Watch your game servers and their online status.'},
  subscribers:{fa:'کاربرانی که اجازه استفاده از DNS شما را دارند؛ لینک ثبت آی‌پی را برایشان بفرستید.',en:'People allowed to use your DNS; send them the IP-registration link.'},
  smart:{fa:'انتخاب کنید ترافیک کدام سایت‌ها و بازی‌ها از سرور شما رد شود.',en:'Choose which sites and games route through your server.'},
  clients:{fa:'برای دستگاه‌ها یا شبکه‌های خاص قانون جدا بگذارید.',en:'Set separate rules for specific devices or networks.'},
  upstreams:{fa:'سرورهای کمکی که برای پیدا کردن جواب دامنه‌ها از آن‌ها می‌پرسیم.',en:'Helper servers we ask for domain answers.'},
  blocklist:{fa:'تبلیغات و سایت‌های خطرناک اینجا مسدود می‌شوند.',en:'Ads and dangerous sites are blocked here.'},
  resolver:{fa:'تنظیمات اصلی پاسخ‌دهی DNS و گروه‌های قانون.',en:'Main DNS answering settings and rule groups.'},
  ddns:{fa:'اگر آی‌پی‌تان عوض می‌شود، آدرس دامنه خودکار به‌روز می‌ماند.',en:'Keep your domain updated when your IP changes.'},
  settings:{fa:'تنظیمات کلی سرور؛ پیش‌فرض‌ها برای بیشتر افراد خوب‌اند.',en:'General settings; defaults suit most people.'},
  users:{fa:'مدیران پنل؛ کسانی که وارد همین صفحه مدیریت می‌شوند.',en:'Panel admins who sign in to this management page.'},
  security:{fa:'رمز دومرحله‌ای و کلید اتصال برنامه‌های دیگر.',en:'Two-factor codes and keys for other apps.'},
  logs:{fa:'گزارش درخواست‌های DNS و کارهای انجام‌شده در پنل.',en:'DNS request and panel activity logs.'},
  tools:{fa:'یک دامنه را تست کنید یا از تنظیمات پشتیبان بگیرید.',en:'Test a domain or back up your settings.'},
  rewrites:{fa:'دامنه‌ها را به جواب دلخواه خودتان وصل کنید؛ مثلاً یک سایت همیشه به آی‌پی سرور شما برود.',en:'Point domains at your own answer, e.g. a site always goes to your server IP.'},
  livelog:{fa:'هر کاربر همین حالا چه درخواستی زده و نتیجه‌اش چه شده؛ زنده و بدون رفرش.',en:'What each user is requesting right now and its outcome — live, no refresh.'},
};
function viewIntro(route) {
  const i = INTRO[route];
  if (!i) return '';
  return '<div class="view-intro">' + icon('activity') + '<span>' + esc(i[state.lang] || i.en) + '</span></div>';
}
const fmtBytes = (v) => {
  v = Number(v); if (!isFinite(v) || v < 0) return '—';
  const u = ['B','KB','MB','GB','TB']; let i = 0;
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
  return num(Math.round(v * 10) / 10) + ' ' + u[i];
};
const switchHtml = (attrs, on, label) =>
  '<label class="switch-wrap"><span class="switch"><input type="checkbox" ' + attrs +
  (on ? ' checked' : '') + '><span class="track"></span></span>' +
  (label ? '<span>' + esc(label) + '</span>' : '') + '</label>';

/* ---- traffic quota (v0.6) ---- */
const GB_BYTES = 1073741824;
function quotaOf(s) {
  s = s || {};
  const limitGb = Math.max(0, Number(s.traffic_limit_gb) || 0);
  const period = Number(s.traffic_period_days) || 30;
  const used = Math.max(0, Number(s.traffic_used_bytes) || 0);
  let remaining = s.traffic_remaining_bytes == null ? null
    : Math.max(0, Number(s.traffic_remaining_bytes) || 0);
  if (remaining == null && limitGb > 0) remaining = Math.max(0, limitGb * GB_BYTES - used);
  let percent = null;
  if (limitGb > 0) {
    if (remaining != null && used + remaining > 0) percent = used / (used + remaining) * 100;
    else if (s.traffic_percent != null && isFinite(Number(s.traffic_percent))) {
      percent = Number(s.traffic_percent);
      if (percent > 0 && percent <= 1) percent *= 100;
    } else percent = used / (limitGb * GB_BYTES) * 100;
  }
  const exceeded = limitGb > 0 && (!!s.quota_exceeded || (percent != null && percent >= 100));
  return { limitGb, period, used, remaining, percent, exceeded, unlimited: limitGb <= 0 };
}
function quotaBarHtml(s) {
  const q = quotaOf(s);
  if (q.unlimited) {
    return '<div class="quota-cell"><div class="quota-line"><b>' + fmtBytes(q.used) + '</b>' +
      '<span class="badge plain">' + esc(t('traffic_unlimited')) + '</span></div></div>';
  }
  const pctVal = q.percent == null ? 0 : q.percent;
  const width = Math.max(0, Math.min(100, pctVal));
  const cls = q.exceeded ? 'bad' : pctVal > 80 ? 'warn' : '';
  return '<div class="quota-cell' + (q.exceeded ? ' exceeded' : '') + '">' +
    '<div class="quota-line"><b>' + fmtBytes(q.used) + '</b><span class="muted">' + esc(t('of')) + ' ' +
    fmtBytes(q.limitGb * GB_BYTES) + '</span><span class="quota-pct">' + pct(pctVal / 100) + '</span>' +
    (q.exceeded ? '<span class="badge quota">' + esc(t('traffic_exceeded')) + '</span>' : '') + '</div>' +
    '<div class="quota-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' +
    Math.round(width) + '" aria-label="' + esc(t('traffic_limit')) + '">' +
    '<span class="quota-fill ' + cls + '" style="width:' + width + '%"></span></div>' +
    '<div class="quota-sub">' + esc(t('traffic_remaining')) + ': ' + fmtBytes(q.remaining) +
    ' · ' + esc(t('traffic_of_period').replace('{x}', num(q.period))) + '</div></div>';
}
function trafficRankList(rows) {
  rows = (rows || []).filter((r) => r && (Number(r.bytes) || 0) >= 0).slice(0, 8);
  if (!rows.length) return emptyHtml(t('no_data'));
  const max = Math.max.apply(null, rows.map((r) => Number(r.bytes) || 0).concat([1]));
  return '<ol class="rank-list">' + rows.map((r, i) =>
    '<li><span class="rank-num">' + num(i + 1) + '</span><span class="rank-main">' +
    '<span class="name" style="display:flex;align-items:center;gap:.5rem">' +
    domainAvatar(r.username || r.name || '?') +
    '<span class="mono ltr">' + esc(r.username || r.name || '—') + '</span>' +
    (r.quota_exceeded ? '<span class="badge quota">' + esc(t('traffic_exceeded')) + '</span>' : '') + '</span>' +
    '<span class="rank-track" style="display:block"><span class="rank-bar" style="display:block;width:' +
    Math.max(2, (Number(r.bytes) || 0) / max * 100) + '%"></span></span></span>' +
    '<b class="nowrap">' + fmtBytes(r.bytes) + '</b></li>').join('') + '</ol>';
}
function topTrafficCard(rows) {
  return '<div class="card"><div class="card-head"><h2>' + icon('zap') + esc(t('traffic_top')) +
    help('top_traffic_users') + '</h2></div>' + trafficRankList(rows) + '</div>';
}
function quotaWarnHtml(subs) {
  const over = (subs || []).filter((s) => quotaOf(s).exceeded);
  if (!over.length) return '';
  return '<div class="warn-box quota-warn" role="alert">' + icon('ban') + '<span><b>' +
    esc(t('quota_warn_users').replace('{x}', num(over.length))) + '</b>' +
    '<span class="mono ltr"> ' + esc(over.map((s) => s.username).filter(Boolean).join(', ')) + '</span></span>' +
    help('quota_exceeded_users') + '</div>';
}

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
  shuffle:'<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  sliders:'<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h13M21 18h-1"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="19" cy="18" r="2"/>',
  cpu:'<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="10" y="10" width="4" height="4"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  bell:'<path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9z"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/>',
  chev:'<path d="M9 5l7 7-7 7"/>',
  layers:'<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
  terminal:'<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 9l3 3-3 3M12.5 15.5H17"/>',
  user:'<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20c1-3.6 4-5.4 7.5-5.4s6.5 1.8 7.5 5.4"/>',
  spark:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/><path d="M19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z"/>',
  lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  alert:'<path d="M12 3.5L2.5 20h19L12 3.5z"/><path d="M12 10v4.2"/><circle cx="12" cy="17.3" r=".7" fill="currentColor"/>',
  calendar:'<rect x="3.5" y="5" width="17" height="16" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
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
  el.innerHTML = '<span class="toast-ic">' + icon(kind === 'error' ? 'ban' : 'check') + '</span>' +
    '<span class="toast-msg"></span><span class="toast-bar"></span>';
  el.querySelector('.toast-msg').textContent = msg;
  const troot = document.getElementById('toast-root');
  while (troot.children.length >= 4) troot.firstChild.remove();
  troot.appendChild(el);
  setTimeout(() => { el.classList.add('leaving'); setTimeout(() => el.remove(), 300); }, 4200);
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
    if (modalResolve) { const prev = modalResolve; modalResolve = null; prev(null); }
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
  const fid = 'f-' + String(f.name || '').replace(/[^a-zA-Z0-9_-]/g, '') + '-' + Math.random().toString(36).slice(2, 7);
  const req = f.required ? ' required' : '';
  const val = f.value == null ? '' : f.value;
  let control;
  if (f.type === 'select') {
    control = '<select class="input" id="' + fid + '" name="' + esc(f.name) + '"' + req + '>' +
      (f.options || []).map((o) =>
        '<option value="' + esc(o.value) + '"' + (String(o.value) === String(val) ? ' selected' : '') + '>' + esc(o.label) + '</option>').join('') +
      '</select>';
  } else if (f.type === 'textarea') {
    control = '<textarea class="input" id="' + fid + '" name="' + esc(f.name) + '" dir="' + (f.ltr ? 'ltr' : 'auto') + '"' + req +
      ' placeholder="' + esc(f.placeholder || '') + '">' + esc(val) + '</textarea>';
  } else if (f.type === 'checkbox') {
    return '<div class="field' + (f.full ? ' full' : '') + '"><label class="check">' +
      '<input type="checkbox" name="' + esc(f.name) + '"' + (val ? ' checked' : '') + '> ' + esc(f.label) + '</label>' + help(f.help || f.name) +
      (f.hint ? '<div class="hint">' + esc(f.hint) + '</div>' : '') + '</div>';
  } else if (f.type === 'file') {
    control = '<input class="input" type="file" id="' + fid + '" name="' + esc(f.name) + '" accept="' + esc(f.accept || '') + '"' + req + '>';
  } else {
    control = '<input class="input" id="' + fid + '" type="' + esc(f.type || 'text') + '" name="' + esc(f.name) + '"' +
      ' value="' + esc(val) + '" dir="' + (f.ltr ? 'ltr' : 'auto') + '"' + req +
      (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : '') +
      (f.min != null ? ' min="' + esc(f.min) + '"' : '') +
      (f.max != null ? ' max="' + esc(f.max) + '"' : '') +
      (f.step != null ? ' step="' + esc(f.step) + '"' : '') +
      (f.inputmode ? ' inputmode="' + esc(f.inputmode) + '"' : '') +
      (f.autocomplete ? ' autocomplete="' + esc(f.autocomplete) + '"' : '') + '>';
  }
  return '<div class="field' + (f.full ? ' full' : '') + '"><label for="' + fid + '">' + esc(f.label) +
    (f.required ? ' *' : '') + help(f.help || f.name) + '</label>' + control +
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
  let submitted = false;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (submitted) return;
    submitted = true;
    form.querySelectorAll('button').forEach((b) => { b.disabled = true; });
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
  const confirmBtn = document.getElementById('modal-confirm');
  confirmBtn.addEventListener('click', () => { if (confirmBtn.disabled) return; confirmBtn.disabled = true; closeModal(true); });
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
    rows.map((r, i) => ({ r, i })).filter((x) => x.r.value).map(({ r, i }) =>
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
let csrfRefreshPromise = null;
async function refreshCsrf() {
  if (csrfRefreshPromise) return csrfRefreshPromise;
  csrfRefreshPromise = (async () => {
    try {
      const res = await fetch('/api/v1/auth/me', { credentials: 'same-origin' });
      if (!res.ok) return false;
      const data = await res.text().then((tx) => { try { return JSON.parse(tx); } catch (e) { return null; } }).catch(() => null);
      if (data && data.csrf_token) { state.csrf = data.csrf_token; if (data.user) state.user = data.user; return true; }
      return false;
    } catch (e) { return false; }
    finally { setTimeout(() => { csrfRefreshPromise = null; }, 0); }
  })();
  return csrfRefreshPromise;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function api(path, opts) {
  opts = opts || {};
  const method = opts.method || 'GET';
  const attempt = async () => {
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
    return { res, data };
  };
  let { res, data } = await attempt().catch(async (e) => {
    /* transient network failure on a read: retry once */
    if (method === 'GET' && e.code === 'network') { await sleep(450); return attempt(); }
    throw e;
  });
  let err = (data && data.error) || {};
  const isCsrf = res.status === 403 && (/csrf/i.test(err.code || '') || /csrf/i.test(err.message || ''));
  if (isCsrf && path !== '/api/v1/auth/me' && await refreshCsrf()) {
    ({ res, data } = await attempt());
    err = (data && data.error) || {};
  } else if (method === 'GET' && res.status === 501) {
    /* transient 501 (proxy/backend hiccup) on a read: retry once */
    await sleep(450);
    ({ res, data } = await attempt());
    err = (data && data.error) || {};
  }
  if (!res.ok) {
    if (state.softRefreshing) state.softHadFailure = true;
    if (res.status === 401 && state.user && !opts.noAuthRedirect) {
      state.user = null; state.csrf = null; stopLiveLayer(); renderLogin();
      toast(t('session_expired'), 'error');
    }
    throw new ApiError(err.code || 'http_' + res.status, err.message || ('HTTP ' + res.status), res.status);
  }
  return data;
}
/* Disable a control while its async action runs; ignore re-entry (double-click). */
async function withBusy(el, fn) {
  if (!el || el.disabled || el.dataset.busy) return;
  el.dataset.busy = '1';
  const wasDisabled = el.disabled;
  el.disabled = true; el.setAttribute('aria-busy', 'true'); el.classList.add('busy');
  try { return await fn(); }
  finally {
    delete el.dataset.busy;
    if (el.isConnected) { el.disabled = wasDisabled; el.removeAttribute('aria-busy'); el.classList.remove('busy'); }
  }
}
/* Guard a form against double-submit; returns false if already submitting. */
function claimSubmit(form) {
  if (!form || form.dataset.busy) return false;
  form.dataset.busy = '1';
  form.querySelectorAll('button[type="submit"],input[type="submit"]').forEach((b) => { b.disabled = true; b.classList.add('busy'); });
  setTimeout(() => {
    if (!form.isConnected) return;
    delete form.dataset.busy;
    form.querySelectorAll('button[type="submit"],input[type="submit"]').forEach((b) => { b.disabled = false; b.classList.remove('busy'); });
  }, 1600);
  return true;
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


/* ============================== live layer (SSE + auto-refresh) ============================== */
const LIVE_CATEGORIES = ['normal', 'blocked', 'refused', 'smart', 'cache', 'error', 'sni', 'quota'];
function queryCategory(q) {
  if (!q) return 'normal';
  const rawResult = String(q.result || '').toUpperCase();
  if (/QUOTA/.test(rawResult) || q.quota_exceeded === true ||
      String(q.category || '').toLowerCase() === 'quota') return 'quota';
  if (q.kind === 'sni' || q.category === 'sni') return 'sni';
  const cat = String(q.category || '').toLowerCase();
  if (LIVE_CATEGORIES.includes(cat)) return cat;
  const result = String(q.result || '').toUpperCase();
  if (q.blocked || result === 'BLOCKED') return 'blocked';
  if (/REFUSED|WHITELIST/.test(result)) return 'refused';
  if (result === 'SMART') return 'smart';
  if (q.cache_hit || result === 'CACHE') return 'cache';
  if (/SERVFAIL|FORMERR|ERROR|TIMEOUT/.test(result)) return 'error';
  return 'normal';
}
function liveUserOf(row) {
  return row.client_name || row.subscriber_name || row.username || row.client_ip || '—';
}
const AVATAR_COLORS = ['#5865f2','#4752c4','#7280ff','#8b9bff','#80848e','#b5bac1'];
function domainAvatar(domain) {
  const d = String(domain || '?').replace(/^www\./, '');
  let h = 0; for (let i = 0; i < d.length; i++) h = (h * 31 + d.charCodeAt(i)) >>> 0;
  const c = AVATAR_COLORS[h % AVATAR_COLORS.length];
  return '<span class="dom-avatar" style="background:' + c + '22;color:' + c + ';border-color:' + c + '55" aria-hidden="true">' +
    esc((d.charAt(0) || '?').toUpperCase()) + '</span>';
}
function fmtTimeOnly(v) {
  if (!v) return '—';
  const d = new Date(typeof v === 'number' && v < 1e12 ? v * 1000 : v);
  return isNaN(d) ? esc(v) : d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
function categoryBadge(cat, result) {
  const cls = { normal: 'ok', blocked: 'bad', refused: 'refused', smart: 'smart',
    cache: 'cache', error: 'error-cat', sni: 'sni', quota: 'quota' }[cat] || 'info plain';
  const title = result && String(result).toUpperCase() !== cat.toUpperCase()
    ? ' title="' + esc(result) + '"' : '';
  return '<span class="badge ' + cls + '"' + title + '>' + esc(t('cat_' + cat)) + '</span>';
}
function liveRowHtml(row, highlight) {
  const cat = queryCategory(row);
  const isSni = row.kind === 'sni' || cat === 'sni' || cat === 'quota';
  const user = liveUserOf(row);
  const ip = row.client_ip || '';
  const domain = isSni ? (row.domain || row.qname) : row.qname;
  const type = isSni ? 'TCP' : (row.qtype || '—');
  const proto = isSni ? 'SNI' : String(row.protocol || 'udp').toUpperCase();
  const latency = isSni
    ? fmtBytes((Number(row.bytes_up) || 0) + (Number(row.bytes_down) || 0))
    : (row.latency_ms == null ? '—' : num(Math.round(Number(row.latency_ms) * 10) / 10) + ' ms');
  const search = (user + ' ' + ip + ' ' + (domain || '') + ' ' + (row.result || '')).toLowerCase();
  return '<tr class="live-row cat-' + cat + (highlight ? ' new-row' : '') + '"' +
    ' data-live-id="' + esc((row.kind || 'query') + ':' + row.id) + '"' +
    ' data-search="' + esc(search) + '">' +
    '<td class="nowrap" title="' + esc(fmtDate(row.ts)) + '">' + fmtTimeOnly(row.ts) + '</td>' +
    '<td class="live-user"><b>' + esc(user) + '</b>' +
      (ip && ip !== user ? '<span class="mono ltr">' + esc(ip) + '</span>' : '') + '</td>' +
    '<td class="live-domain"><span class="dom-cell">' + domainAvatar(domain) +
      '<span class="mono ltr">' + esc(domain || '—') + '</span></span></td>' +
    '<td><span class="tag">' + esc(type) + '</span></td>' +
    '<td><span class="tag">' + esc(proto) + '</span></td>' +
    '<td>' + categoryBadge(cat, row.result) + '</td>' +
    '<td class="nowrap">' + esc(latency) + '</td></tr>';
}
function liveTableHead() {
  return '<thead><tr>' + [t('time'), t('user'), t('domain'), t('type'), t('protocol'), t('status'), t('latency')]
    .map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead>';
}
function pruneSeen(set) {
  while (set.size > 3000) set.delete(set.values().next().value);
}
function markUpdated() {
  state.lastUpdatedAt = Date.now();
  updateLiveStatus();
}
function updateLiveStatus() {
  const online = state.eventsConnected;
  document.querySelectorAll('[data-live-status]').forEach((el) => {
    el.classList.toggle('online', online);
    el.classList.toggle('offline', !online);
    const label = el.querySelector('[data-live-label]');
    if (label) label.textContent = online ? t('live_connected')
      : (state.user ? t('live_disconnected') : t('live_offline'));
    const upd = el.querySelector('[data-live-updated]');
    if (upd) upd.textContent = state.lastUpdatedAt
      ? t('live_last_updated') + ' ' + fmtTimeOnly(state.lastUpdatedAt / 1000) : '';
  });
  const badge = document.getElementById('live-badge');
  if (badge && state.route === 'dashboard') {
    badge.textContent = online ? t('live') : t('live_disconnected');
    badge.className = 'badge ' + (online ? 'ok' : 'warn');
  }
}
function stopLiveEvents() {
  if (state.eventsReconnectTimer) { clearTimeout(state.eventsReconnectTimer); state.eventsReconnectTimer = null; }
  if (state.events) { try { state.events.close(); } catch (e) { /* ignore */ } state.events = null; }
  state.eventsConnected = false;
  updateLiveStatus();
}
function stopLiveLayer() {
  if (state.alerts) state.alerts.open = false;
  stopLiveEvents();
  if (state.autoTimer) { clearInterval(state.autoTimer); state.autoTimer = null; }
}
function scheduleEventsReconnect() {
  if (!state.user || state.eventsReconnectTimer) return;
  const delay = Math.min(30000, 1000 * Math.pow(2, Math.min(state.eventsRetry, 5)));
  state.eventsRetry += 1;
  state.eventsReconnectTimer = setTimeout(() => {
    state.eventsReconnectTimer = null;
    startLiveEvents();
  }, delay);
}
function startLiveEvents() {
  if (!state.user || state.events || typeof EventSource === 'undefined') {
    if (typeof EventSource === 'undefined') { state.eventsConnected = false; updateLiveStatus(); }
    return;
  }
  const params = new URLSearchParams();
  if (state.lastQueryId != null) params.set('last_query_id', state.lastQueryId);
  if (state.lastSniId != null) params.set('last_sni_id', state.lastSniId);
  const url = '/api/v1/events' + (params.toString() ? '?' + params.toString() : '');
  let source;
  try { source = new EventSource(url); } catch (e) { scheduleEventsReconnect(); return; }
  if (!source || typeof source.addEventListener !== 'function') { scheduleEventsReconnect(); return; }
  state.events = source;
  const parse = (e) => { try { return JSON.parse(e.data); } catch (err) { return null; } };
  source.onopen = () => {
    if (state.events !== source) return;
    state.eventsConnected = true;
    state.eventsRetry = 0;
    state.liveOnline = true;
    markUpdated();
  };
  source.addEventListener('hello', (e) => {
    const data = parse(e) || {};
    /* On first connect, adopt the server's cursors. On reconnect, keep ours
       so replayed events are not skipped; dedupe handles overlap. */
    if (state.lastQueryId == null && data.last_query_id != null) state.lastQueryId = Number(data.last_query_id);
    if (state.lastSniId == null && data.last_sni_id != null) state.lastSniId = Number(data.last_sni_id);
    state.eventsConnected = true;
    state.eventsRetry = 0;
    markUpdated();
  });
  source.addEventListener('query', (e) => {
    const data = parse(e);
    if (data) handleQueryEvent(data);
  });
  source.addEventListener('sni', (e) => {
    const data = parse(e);
    if (data) handleSniEvent(data);
  });
  source.onmessage = (e) => {
    const data = parse(e);
    if (!data) return;
    if (data.type === 'query' || data.qname) handleQueryEvent(data);
    else if (data.type === 'sni' || data.domain) handleSniEvent(data);
  };
  source.onerror = () => {
    if (state.events !== source) return;
    state.eventsConnected = false;
    updateLiveStatus();
    try { source.close(); } catch (e) { /* ignore */ }
    if (state.events === source) state.events = null;
    /* If the session died, stop instead of reconnect-looping. */
    fetch('/api/v1/auth/me', { credentials: 'same-origin' }).then((res) => {
      if (res.status === 401 && state.user) {
        state.user = null; state.csrf = null;
        stopLiveLayer();
        renderLogin();
        toast(t('session_expired'), 'error');
      } else scheduleEventsReconnect();
    }).catch(() => scheduleEventsReconnect());
  };
}
function countLiveEntry(entry) {
  const ll = state.liveLog;
  const cat = queryCategory(entry);
  ll.counters.all += 1;
  if (ll.counters[cat] != null) ll.counters[cat] += 1;
}
function liveEntryMatches(entry) {
  const ll = state.liveLog;
  const cat = queryCategory(entry);
  if (ll.filter !== 'all' && cat !== ll.filter) return false;
  if (entry.kind === 'sni' && cat !== 'quota' && ll.filter !== 'all') return false;
  const hay = ((entry.subscriber_name || '') + ' ' + (entry.username || '') + ' ' +
    (entry.client_ip || '') + ' ' + (entry.qname || entry.domain || '') + ' ' +
    (entry.result || '')).toLowerCase();
  if (ll.search && !hay.includes(ll.search.toLowerCase())) return false;
  if (ll.userFilter && !hay.includes(ll.userFilter.toLowerCase())) return false;
  return true;
}
function sortLiveEntries() {
  state.liveLog.entries.sort((a, b) =>
    ((Number(b.ts) || 0) - (Number(a.ts) || 0)) || ((Number(b.id) || 0) - (Number(a.id) || 0)));
}
function addLiveEntry(entry, counted) {
  const ll = state.liveLog;
  if (counted) countLiveEntry(entry);
  if (ll.paused && state.route === 'livelog') {
    ll.pending.unshift(entry);
    ll.pending = ll.pending.slice(0, 300);
    updateLiveLogChrome();
    return;
  }
  ll.entries.unshift(entry);
  sortLiveEntries();
  ll.entries = ll.entries.slice(0, 300);
  if (state.route === 'livelog') prependLiveLogRow(entry);
}
function updateLiveLogChrome() {
  const ll = state.liveLog;
  document.querySelectorAll('[data-live-count]').forEach((el) => {
    el.textContent = num(ll.counters[el.dataset.liveCount] || 0);
  });
  const pending = document.getElementById('live-pending');
  if (pending) {
    pending.textContent = ll.pending.length
      ? t('live_pending').replace('{x}', num(ll.pending.length)) : '';
    pending.style.display = ll.pending.length ? '' : 'none';
  }
  const pauseBtn = document.getElementById('live-pause-btn');
  if (pauseBtn) pauseBtn.textContent = ll.paused ? t('live_resume') : t('live_pause');
  updateLiveStatus();
}
function renderLiveLogRows() {
  const tbody = document.getElementById('live-log-body');
  if (!tbody) return;
  const rows = state.liveLog.entries.filter(liveEntryMatches).slice(0, 300);
  tbody.innerHTML = rows.length
    ? rows.map((r) => liveRowHtml(r)).join('')
    : '<tr><td colspan="7"><div class="empty">' + esc(state.liveLog.entries.length ? t('live_no_match') : t('live_empty')) + '</div></td></tr>';
  updateLiveLogChrome();
}
function prependLiveLogRow(entry) {
  const tbody = document.getElementById('live-log-body');
  if (!tbody) { updateLiveLogChrome(); return; }
  if (!liveEntryMatches(entry)) { updateLiveLogChrome(); return; }
  const empty = tbody.querySelector('td[colspan]');
  if (empty) tbody.innerHTML = '';
  tbody.insertAdjacentHTML('afterbegin', liveRowHtml(entry, true));
  while (tbody.rows.length > 300) tbody.deleteRow(-1);
  const wrap = document.getElementById('live-log-wrap');
  if (wrap && state.liveLog.autoScroll) wrap.scrollTop = 0;
  updateLiveLogChrome();
}
function setKpi(key, text) {
  const el = document.querySelector('[data-kpi="' + key + '"]');
  if (el) el.textContent = text;
}
function handleQueryEvent(q) {
  const id = q.id != null ? Number(q.id) : null;
  if (id != null) {
    if (state.seenQueryIds.has(id)) return;
    state.seenQueryIds.add(id); pruneSeen(state.seenQueryIds);
    if (state.lastQueryId == null || id > state.lastQueryId) state.lastQueryId = id;
  }
  const entry = Object.assign({ kind: 'query' }, q, { category: queryCategory(q) });
  if (id != null) state.liveLog.counted.add('query:' + id);
  addLiveEntry(entry, true);
  markUpdated();
  /* dashboard: prepend feed row + bump KPI counters, no rerender */
  if (state.route === 'dashboard') {
    const tbody = document.getElementById('dash-feed-body');
    if (tbody) {
      const empty = tbody.querySelector('td[colspan]');
      if (empty) tbody.innerHTML = '';
      tbody.insertAdjacentHTML('afterbegin', liveRowHtml(entry, true));
      while (tbody.rows.length > 12) tbody.deleteRow(-1);
    }
    const dl = state.dashboardLive;
    if (dl) {
      dl.queries += 1;
      if (entry.category === 'blocked') dl.blocked += 1;
      dl.cacheTotal += 1;
      if (entry.cache_hit || entry.category === 'cache') dl.cacheHits += 1;
      if (entry.latency_ms != null && isFinite(Number(entry.latency_ms))) {
        dl.latencySum += Number(entry.latency_ms); dl.latencyCount += 1;
      }
      setKpi('queries', num(dl.queries));
      setKpi('blocked', num(dl.blocked));
      if (dl.cacheTotal) setKpi('cache', pct(dl.cacheHits / dl.cacheTotal));
      if (dl.latencyCount) setKpi('latency', num(Math.round(dl.latencySum / dl.latencyCount)) + ' ms');
    }
  }
}
function handleSniEvent(ev) {
  const id = ev.id != null ? Number(ev.id) : null;
  if (id != null) {
    if (state.seenSniIds.has(id)) return;
    state.seenSniIds.add(id); pruneSeen(state.seenSniIds);
    if (state.lastSniId == null || id > state.lastSniId) state.lastSniId = id;
  }
  const entry = Object.assign({ kind: 'sni' }, ev, { category: queryCategory(ev) });
  if (id != null) state.liveLog.counted.add('sni:' + id);
  addLiveEntry(entry, true);
  markUpdated();
  if (state.route === 'dashboard' && state.dashboardLive) {
    state.dashboardLive.sniBytes += (Number(ev.bytes_up) || 0) + (Number(ev.bytes_down) || 0);
    setKpi('sni_bytes', fmtBytes(state.dashboardLive.sniBytes));
  }
}
/* ---- soft auto-refresh: update the current view in place ---- */
function controlKey(el, index) {
  return el.id || ((el.name || el.type || 'control') + ':' + index);
}
function captureViewState(el) {
  const controls = {};
  el.querySelectorAll('input,select,textarea').forEach((c, i) => {
    if (c.type === 'file' || c.readOnly) return;
    controls[controlKey(c, i)] = {
      value: c.value, checked: c.checked,
      selStart: c.selectionStart, selEnd: c.selectionEnd,
      focused: document.activeElement === c,
    };
  });
  const scrolls = {};
  el.querySelectorAll('.live-feed,.table-wrap,[data-preserve-scroll]').forEach((n, i) => {
    scrolls[n.id || ('scroll:' + i)] = { top: n.scrollTop, left: n.scrollLeft };
  });
  return { controls, scrolls, winY: window.scrollY, winX: window.scrollX };
}
function restoreViewState(el, snap) {
  if (!snap) return;
  el.querySelectorAll('input,select,textarea').forEach((c, i) => {
    const saved = snap.controls[controlKey(c, i)];
    if (!saved || c.type === 'file' || c.readOnly) return;
    if (c.type === 'checkbox' || c.type === 'radio') c.checked = saved.checked;
    else if (c.value !== saved.value) {
      c.value = saved.value;
      /* re-apply client-side search/filter handlers */
      if (c.type === 'search' || /search/i.test(c.id || '')) {
        c.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
    if (saved.focused && document.activeElement !== c) {
      try {
        c.focus({ preventScroll: true });
        if (saved.selStart != null && c.setSelectionRange) c.setSelectionRange(saved.selStart, saved.selEnd);
      } catch (e) { /* ignore */ }
    }
  });
  el.querySelectorAll('.live-feed,.table-wrap,[data-preserve-scroll]').forEach((n, i) => {
    const saved = snap.scrolls[n.id || ('scroll:' + i)];
    if (saved) { n.scrollTop = saved.top; n.scrollLeft = saved.left; }
  });
  window.scrollTo(snap.winX, snap.winY);
}
function captureFormBaseline(el) {
  const base = {};
  el.querySelectorAll('form input,form select,form textarea').forEach((c, i) => {
    if (c.type === 'file' || c.readOnly) return;
    base[controlKey(c, i)] = (c.type === 'checkbox' || c.type === 'radio') ? c.checked : c.value;
  });
  state.formBaseline = base;
}
function formIsDirty(el) {
  if (!state.formBaseline) return false;
  let dirty = false;
  el.querySelectorAll('form input,form select,form textarea').forEach((c, i) => {
    if (dirty || c.type === 'file' || c.readOnly) return;
    const key = controlKey(c, i);
    if (!(key in state.formBaseline)) return;
    const now = (c.type === 'checkbox' || c.type === 'radio') ? c.checked : c.value;
    if (String(now) !== String(state.formBaseline[key])) dirty = true;
  });
  return dirty;
}
function softRefreshBlocked(el) {
  if (!state.user || document.hidden || state.softRefreshing) return true;
  if (state.route === 'livelog') return true; /* SSE-driven, never rerender */
  const modal = document.getElementById('modal-root');
  if (modal && modal.children.length) return true;
  const active = document.activeElement;
  if (active && el.contains(active) &&
      /^(INPUT|SELECT|TEXTAREA)$/.test(active.tagName)) return true;
  if (el.querySelector('[data-busy],.busy')) return true;
  if (Date.now() - state.lastToggleAt < 2500) return true;
  if (formIsDirty(el)) return true;
  return false;
}
async function softRefreshView() {
  const el = document.getElementById('view');
  if (!el || softRefreshBlocked(el)) return;
  const route = state.route;
  const snap = captureViewState(el);
  state.softRefreshing = true;
  state.softRefreshFailed = false;
  state.softHadFailure = false;
  try {
    await (VIEWS[route] || VIEWS.dashboard)(el);
    if (!el.isConnected || state.route !== route) return;
    if (state.softRefreshFailed) {
      /* viewError kept the old DOM; just flag offline */
      state.liveOnline = false;
      updateLiveStatus();
      return;
    }
    restoreViewState(el, snap);
    captureFormBaseline(el);
    state.liveOnline = !state.softHadFailure;
    markUpdated();
  } catch (e) {
    state.liveOnline = false;
    updateLiveStatus();
  } finally {
    state.softRefreshing = false;
  }
}
function startAutoRefresh() {
  if (state.autoTimer || !state.user) return;
  state.autoTimer = setInterval(() => { softRefreshView(); refreshAlerts(); }, 8000);
}
document.addEventListener('change', (e) => {
  const c = e.target;
  if (c && c.type === 'checkbox') {
    state.lastToggleAt = Date.now();
    /* standalone toggles (smart/subscriber) save immediately: not "dirty" */
    if (!c.closest('form') && state.formBaseline) {
      const el = document.getElementById('view');
      if (el) {
        el.querySelectorAll('form input').forEach((x, i) => {
          if (x === c) state.formBaseline[controlKey(x, i)] = c.checked;
        });
      }
    }
  }
}, true);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && state.user) {
    startLiveEvents();
    softRefreshView();
  }
  updateLiveStatus();
});

/* ============================== theme / language ============================== */
function applyPrefs() {
  document.documentElement.dataset.theme = state.theme;
  /* single fixed palette (v0.6.1): drop any saved accent choice */
  delete document.documentElement.dataset.accent;
  try { localStorage.removeItem('giksdns_accent'); } catch (e) { /* ignore */ }
  document.documentElement.dataset.density = state.density;
  store.set('giksdns_density', state.density);
  store.set('giksdns_collapsed', state.collapsed ? '1' : '0');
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
  stopLiveLayer();
  document.getElementById('root').innerHTML =
    '<div class="login-wrap"><div class="radar" aria-hidden="true"><span class="sweep"></span>' +
    '<span class="ring"></span><span class="ring"></span><span class="ring"></span><span class="ring"></span></div>' +
    '<div class="login-tools">' + prefButtons() + '</div>' +
    '<div class="login-card">' + logo() +
    '<p class="login-sub">' + esc(t('app_sub')) + '</p>' +
    '<div class="login-pills"><span class="badge ok">UDP/TCP 53</span><span class="badge ok">DoH</span>' +
    '<span class="badge ok">DoT 853</span><span class="badge info plain">' + esc(t('public_dns')) + '</span></div>' +
    '<div class="login-feats"><span>' + icon('zap') + esc(t('feat_fast')) + '</span>' +
    '<span>' + icon('ban') + esc(t('feat_ads')) + '</span>' +
    '<span>' + icon('game') + esc(t('feat_game')) + '</span></div>' +
    '<div class="login-error' + (errorMsg ? ' show' : '') + '" id="login-error">' + esc(errorMsg || '') + '</div>' +
    '<form id="login-form">' +
    '<div class="field"><label>' + esc(t('username')) + '</label>' +
    '<span class="input-icon">' + icon('user') +
    '<input class="input" name="username" autocomplete="username" required dir="ltr" placeholder="admin"></span></div>' +
    '<div class="field"><label>' + esc(t('password')) + '</label>' +
    '<span class="input-icon">' + icon('lock') +
    '<input class="input" name="password" type="password" autocomplete="current-password" required dir="ltr" placeholder="••••••••"></span></div>' +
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
    if (btn.disabled) return;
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
  { group: 'nav_main' },
  { route: 'dashboard', icon: 'grid', label: 'dashboard' },
  { route: 'analytics', icon: 'chart', label: 'analytics' },
  { route: 'livelog', icon: 'activity', label: 'live_log' },
  { group: 'nav_users' },
  { route: 'subscribers', icon: 'users', label: 'subscribers' },
  { route: 'clients', icon: 'monitor', label: 'clients' },
  { route: 'users', icon: 'shield', label: 'users', admin: true },
  { group: 'nav_network' },
  { route: 'zones', icon: 'globe', label: 'zones' },
  { route: 'games', icon: 'game', label: 'games' },
  { route: 'smart', icon: 'zap', label: 'smart' },
  { route: 'rewrites', icon: 'shuffle', label: 'rewrites' },
  { route: 'upstreams', icon: 'server', label: 'upstreams_nav' },
  { route: 'blocklist', icon: 'filter', label: 'blocklist_nav' },
  { route: 'resolver', icon: 'gauge', label: 'resolver' },
  { route: 'ddns', icon: 'refresh', label: 'ddns' },
  { group: 'nav_system' },
  { route: 'settings', icon: 'gear', label: 'settings_nav' },
  { route: 'security', icon: 'lock', label: 'security' },
  { route: 'logs', icon: 'list', label: 'logs' },
  { route: 'tools', icon: 'wrench', label: 'tools' },
];
const goRoute = (route) => { state.route = route; renderShell(); };
async function flushCache() {
  try { await api('/api/v1/system/cache/flush', { method: 'POST', body: {} }); toast(t('cache_flushed'), 'success'); }
  catch (e) { toastErr(e); }
}
/* ---- command palette (Ctrl+K) ---- */
let paletteOpen = false;
function closePalette() {
  paletteOpen = false;
  const el = document.getElementById('palette-root');
  if (el) el.remove();
}
function openPalette() {
  if (!state.user || paletteOpen) return;
  paletteOpen = true;
  const actions = NAV.filter((n) => n.route && (!n.admin || isAdmin())).map((n) => ({
    icon: n.icon, label: t(n.label), run: () => goRoute(n.route),
  })).concat([
    { icon: 'zap', label: t('act_flush_cache'), run: flushCache },
    { icon: 'plus', label: t('act_add_sub'), run: () => { goRoute('subscribers');
        setTimeout(() => { const b = document.getElementById('new-sub'); if (b) b.click(); }, 450); } },
    { icon: 'users', label: t('act_bulk'), run: () => { goRoute('subscribers');
        setTimeout(() => { const b = document.getElementById('bulk-sub'); if (b) b.click(); }, 450); } },
    { icon: 'bell', label: t('act_alerts'), run: () => openAlerts() },
    { icon: 'activity', label: t('live_log'), run: () => goRoute('livelog') },
    { icon: 'sun', label: t('act_theme'), run: toggleTheme },
    { icon: 'layers', label: t('act_density'), run: () => {
        state.density = state.density === 'compact' ? 'cozy' : 'compact'; applyPrefs(); } },
  ]);
  const root = document.createElement('div');
  root.id = 'palette-root';
  root.innerHTML = '<div class="palette-overlay"><div class="palette" role="dialog" aria-modal="true">' +
    '<div class="palette-search">' + icon('search') +
    '<input id="palette-input" type="text" placeholder="' + esc(t('palette_hint')) + '" autocomplete="off">' +
    '<kbd>Esc</kbd></div><div class="palette-list" id="palette-list"></div></div></div>';
  document.body.appendChild(root);
  const input = root.querySelector('#palette-input');
  const list = root.querySelector('#palette-list');
  let shown = actions, sel = 0;
  const renderList = () => {
    list.innerHTML = shown.length ? shown.map((a, i) =>
      '<button type="button" class="palette-item' + (i === sel ? ' sel' : '') + '" data-pal="' + i + '">' +
      icon(a.icon) + '<span>' + esc(a.label) + '</span></button>').join('')
      : '<div class="empty small">' + esc(t('live_no_match')) + '</div>';
    list.querySelectorAll('[data-pal]').forEach((b) => b.addEventListener('click', () => {
      const a = shown[Number(b.dataset.pal)]; closePalette(); if (a) a.run();
    }));
  };
  renderList();
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    shown = actions.filter((a) => a.label.toLowerCase().includes(q));
    sel = 0; renderList();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, shown.length - 1); renderList(); const s1 = list.querySelector('.sel'); if (s1) s1.scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); renderList(); const s2 = list.querySelector('.sel'); if (s2) s2.scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter') { e.preventDefault(); const a = shown[sel]; closePalette(); if (a) a.run(); }
    else if (e.key === 'Escape') closePalette();
  });
  root.querySelector('.palette-overlay').addEventListener('mousedown', (e) => {
    if (e.target.classList.contains('palette-overlay')) closePalette();
  });
  setTimeout(() => input.focus(), 30);
}
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k') {
    e.preventDefault();
    if (paletteOpen) closePalette(); else openPalette();
  }
});
const VIEWS = {}; /* filled below */
function renderShell() {
  if (!state.user) return renderLogin();
  if (state.route === 'users' && !isAdmin()) state.route = 'dashboard';
  const nav = NAV.filter((n) => !n.admin || isAdmin()).map((n) => n.group
    ? '<div class="nav-group">' + esc(t(n.group)) + '</div>'
    : '<div class="nav-row"><button type="button" class="nav-item' + (state.route === n.route ? ' active' : '') +
      '" data-route="' + n.route + '" title="' + esc(t(n.label)) + '">' + icon(n.icon) +
      '<span class="nav-label">' + esc(t(n.label)) + '</span></button>' + help(n.route) + '</div>').join('');
  const initial = esc((state.user.username || '?').charAt(0).toUpperCase());
  const curNav = NAV.find((n) => n.route === state.route) || {};
  let curGroup = '';
  for (const n of NAV) { if (n.group) curGroup = n.group; if (n.route === state.route) break; }
  document.getElementById('root').innerHTML =
    '<div class="shell' + (state.collapsed ? ' collapsed' : '') + '">' +
    '<div class="scrim" id="scrim"></div>' +
    '<aside class="sidebar" id="sidebar">' + logo() +
    '<nav class="nav" style="margin-top:.6rem">' + nav + '</nav>' +
    '<div class="sidebar-foot"><div class="user-chip"><span class="avatar">' + initial + '</span>' +
    '<span class="who"><b class="ltr">' + esc(state.user.username) + '</b><span>' + esc(t('role_' + state.user.role) || state.user.role) + '</span></span></div>' +
    '<button type="button" class="nav-item" id="logout-btn">' + icon('logout') + '<span class="nav-label">' + esc(t('logout')) + '</span></button>' +
    '<button type="button" class="nav-item collapse-btn" id="collapse-btn" title="' + esc(t(state.collapsed ? 'expand' : 'collapse')) + '">' +
    icon('chev') + '<span class="nav-label">' + esc(t(state.collapsed ? 'expand' : 'collapse')) + '</span></button></div></aside>' +
    '<div class="main"><header class="topbar">' +
    '<button type="button" class="icon-btn menu-btn" id="menu-btn" aria-label="' + esc(t('menu')) + '">' + icon('menu') + '</button>' +
    '<span class="page-ic" aria-hidden="true">' + icon(curNav.icon || 'grid') + '</span>' +
    '<span class="page-title"><span class="crumb">' + esc(t(curGroup || 'nav_main')) +
    ' <span class="crumb-sep">/</span> GiksDNS</span>' +
    '<h1>' + esc(t(curNav.label || 'dashboard')) + '</h1></span>' +
    '<span class="live-status" data-live-status>' +
    '<span class="live-dot" aria-hidden="true"></span>' +
    '<span class="live-status-text"><b data-live-label>' + esc(t('live')) + '</b>' +
    '<span class="live-updated" data-live-updated></span></span>' + help('live_status') + '</span>' +
    '<span class="spacer"></span>' +
    (canWrite() ? '' : '<span class="badge warn plain">' + esc(t('role_viewer')) + '</span>') +
    alertsWrapHtml() +
    '<button type="button" class="palette-btn" id="palette-btn" title="' + esc(t('palette')) + '">' + icon('search') +
    '<span>' + esc(t('palette')) + '</span><kbd>Ctrl K</kbd></button>' +
    prefButtons() + '</header>' +
    '<main class="content view-enter">' + viewIntro(state.route) +
    '<div id="view">' + skeletonHtml() + '</div></main>' +
    '</div>' +
    '<nav class="bottom-nav">' +
    [['dashboard','grid'],['livelog','activity'],['subscribers','users'],['smart','zap'],['settings','gear']]
      .map((n) => '<button type="button" class="bn-item' + (state.route === n[0] ? ' active' : '') +
        '" data-route="' + n[0] + '">' + icon(n[1]) + '<span>' + esc(t((NAV.find((x) => x.route === n[0]) || {}).label || n[0])) + '</span></button>').join('') +
    '</nav></div>';
  wirePrefButtons();
  wireAlerts();
  refreshAlerts();
  const cb = document.getElementById('collapse-btn');
  if (cb) cb.addEventListener('click', () => { state.collapsed = !state.collapsed; applyPrefs(); renderShell(); });
  const pb = document.getElementById('palette-btn');
  if (pb) pb.addEventListener('click', openPalette);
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
    stopLiveLayer();
    renderLogin();
  });
  startLiveEvents();
  startAutoRefresh();
  updateLiveStatus();
  const view = VIEWS[state.route] || VIEWS.dashboard;
  const viewEl = document.getElementById('view');
  const seq = ++state.viewSeq;
  const route = state.route;
  view(viewEl).then(() => {
    if (seq !== state.viewSeq || state.route !== route || !viewEl.isConnected) return;
    captureFormBaseline(viewEl);
    markUpdated();
  }).catch(toastErr);
}
const viewError = (el, e) => {
  if (state.softRefreshing && el.innerHTML && !el.querySelector('.spinner') && !el.querySelector('.skeleton-wrap')) {
    state.softRefreshFailed = true; /* keep previous data + listeners */
    return;
  }
  el.innerHTML = '<div class="card"><div class="empty">' + icon('ban') + '<div>' + esc(e.message || t('network_error')) + '</div></div></div>';
};
const emptyHtml = (msg, actionHtml) => '<div class="empty">' + icon('inbox') + '<div>' +
  esc(msg || t('empty')) + '</div>' + (actionHtml || '') + '</div>';
const skeletonHtml = () =>
  '<div class="skeleton-wrap" role="status" aria-label="' + esc(t('loading')) + '">' +
  '<div class="stats">' + '<div class="skeleton sk-stat"></div>'.repeat(4) + '</div>' +
  '<div class="skeleton sk-card"></div><div class="skeleton sk-card short"></div></div>';
const writeBtn = (html) => (canWrite() ? html : '');
function actionBtns(id, name, extra) {
  if (!canWrite()) return '';
  return '<div class="row-actions">' + (extra || '') +
    '<button type="button" class="icon-btn" data-edit="' + esc(id) + '" title="' + esc(t('edit')) + '" aria-label="' + esc(t('edit')) + ' ' + esc(name || '') + '">' + icon('pencil') + '</button>' +
    '<button type="button" class="icon-btn danger" data-del="' + esc(id) + '" title="' + esc(t('delete')) + '" aria-label="' + esc(t('delete')) + ' ' + esc(name || '') + '">' + icon('trash') + '</button></div>';
}
function wireRowActions(el, onEdit, onDelete) {
  el.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => onEdit(b.dataset.edit)));
  el.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => withBusy(b, () => onDelete(b.dataset.del))));
}
function filterTable(input, tbody) {
  if (!input || !tbody) return;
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
  return '<div class="table-wrap"><table>' + liveTableHead() + '<tbody>' +
    rows.map((q) => liveRowHtml(Object.assign({ kind: 'query' }, q))).join('') +
    '</tbody></table></div>';
}
function rankList(rows, keyName) {
  if (!rows || !rows.length) return emptyHtml();
  const max = Math.max.apply(null, rows.map((r) => Number(r.count) || 0).concat([1]));
  return '<ol class="rank-list">' + rows.slice(0, 8).map((r, i) =>
    '<li><span class="rank-num">' + num(i + 1) + '</span><span class="rank-main">' +
    '<span class="name" style="display:flex;align-items:center;gap:.5rem">' +
    (keyName === 'qname' ? domainAvatar(r[keyName]) : '') +
    '<span class="mono ltr">' + esc(r[keyName]) + '</span></span>' +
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
  const gid = 'sg' + Math.random().toString(36).slice(2, 8);
  const last = pts.split(' ').pop().split(',');
  return '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true">' +
    '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="' + color + '" stop-opacity=".38"/>' +
    '<stop offset="1" stop-color="' + color + '" stop-opacity="0"/></linearGradient></defs>' +
    '<polygon points="0,' + h + ' ' + pts + ' ' + w + ',' + h + '" fill="url(#' + gid + ')"/>' +
    '<polyline points="' + pts + '" fill="none" stroke="' + color + '" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>' +
    '<circle cx="' + last[0] + '" cy="' + last[1] + '" r="3" fill="' + color + '" stroke="rgba(255,255,255,.85)" stroke-width="1.4"/></svg>';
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
const DONUT_COLORS = ['#5865f2', '#8b9bff', '#4752c4', '#b5bac1', '#7280ff', '#80848e', '#3c45a5'];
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
    ctx.strokeStyle = cssVar('--surface4', '#2b2d31'); ctx.lineWidth = rO - rI; ctx.stroke();
    return;
  }
  let ang = -Math.PI / 2;
  const gap = rows.length > 1 ? 0.035 : 0;
  rows.forEach((r, i) => {
    const frac = (Number(r.count) || 0) / total;
    if (!frac) return;
    const end = ang + frac * Math.PI * 2;
    const a0 = ang + gap / 2, a1 = Math.max(a0, end - gap / 2);
    ctx.beginPath();
    ctx.arc(cx, cy, rO, a0, a1); ctx.arc(cx, cy, rI, a1, a0, true); ctx.closePath();
    ctx.fillStyle = DONUT_COLORS[i % DONUT_COLORS.length];
    ctx.shadowColor = DONUT_COLORS[i % DONUT_COLORS.length]; ctx.shadowBlur = 9;
    ctx.fill(); ctx.shadowBlur = 0;
    ang = end;
  });
}
function donutCard(title, rows, centerLabel, helpKey) {
  rows = (rows || []).filter((r) => Number(r.count) > 0);
  const total = rows.reduce((a, r) => a + Number(r.count), 0);
  const id = 'donut-' + Math.random().toString(36).slice(2, 8);
  const html = '<div class="card"><div class="card-head"><h2>' + esc(title) + (helpKey ? help(helpKey) : '') + '</h2></div>' +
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
function barsCard(title, rows, kindOf, helpKey) {
  rows = (rows || []).slice(0, 8);
  const max = Math.max.apply(null, rows.map((r) => Number(r.count) || 0).concat([1]));
  return '<div class="card"><div class="card-head"><h2>' + esc(title) + (helpKey ? help(helpKey) : '') + '</h2></div>' +
    (rows.length
      ? '<div class="bar-rows">' + rows.map((r) =>
          '<div class="bar-row"><span class="bar-name mono ltr">' + esc(r.name) + '</span>' +
          '<span class="bar-track"><span class="bar-fill ' + (kindOf ? kindOf(r) : '') +
          '" style="display:block;width:' + Math.max(2, (Number(r.count) || 0) / max * 100) + '%"></span></span>' +
          '<b>' + num(r.count) + '</b></div>').join('') + '</div>'
      : emptyHtml(t('no_data'))) + '</div>';
}
function gaugeHtml(value01, label) {
  const gid = 'gaugeGrad' + Math.random().toString(36).slice(2, 8);
  const v = Math.max(0, Math.min(1, Number(value01) || 0));
  const r = 54, c = 2 * Math.PI * r;
  return '<div class="gauge-ring"><svg viewBox="0 0 128 128">' +
    '<circle cx="64" cy="64" r="' + r + '" fill="none" stroke="' + cssVar('--surface4', '#2b2d31') + '" stroke-width="11"/>' +
    '<circle cx="64" cy="64" r="' + r + '" fill="none" stroke="url(#' + gid + ')" stroke-width="11" stroke-linecap="round" ' +
    'stroke-dasharray="' + (c * v).toFixed(1) + ' ' + c.toFixed(1) + '"/>' +
    '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#4752c4"/><stop offset="1" stop-color="#8b9bff"/></linearGradient></defs></svg>' +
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
  return '<section class="hero"><h2><span class="live-dot"></span>' + esc(t('public_dns')) + help('public_dns') + '</h2>' +
    '<p class="hero-sub">' + esc(sys.access_mode === 'whitelist' ? t('whitelist_on_note') : t('public_dns_sub')) + '</p>' +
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


/* ---- system resources / update banner (v0.4) ---- */
function resNorm(r) {
  if (!r) return null;
  const numOr = (...vals) => { for (const v of vals) if (v != null && isFinite(Number(v))) return Number(v); return null; };
  const part = (o, pctKeys) => {
    if (o == null) return { pct: null, used: null, total: null };
    if (typeof o === 'number') return { pct: o, used: null, total: null };
    const used = numOr(o.used_bytes, o.used, o.used_mb != null ? o.used_mb * 1048576 : null);
    const total = numOr(o.total_bytes, o.total, o.total_mb != null ? o.total_mb * 1048576 : null);
    let pc = numOr(...pctKeys.map((k) => o[k]));
    if (pc == null && used != null && total) pc = used / total * 100;
    return { pct: pc, used, total };
  };
  return {
    cpu: numOr(r.cpu_percent, r.cpu && r.cpu.percent, typeof r.cpu === 'number' ? r.cpu : null),
    mem: part(r.memory || r.mem || r.ram, ['percent', 'pct', 'used_percent']),
    disk: part(r.disk, ['percent', 'pct', 'used_percent']),
    load: numOr(Array.isArray(r.load_avg) ? r.load_avg[0] : r.load_avg, r.load),
    uptime: numOr(r.uptime_s, r.uptime_seconds, r.uptime),
  };
}
function resBar(label, pc, detail) {
  const v = pc == null ? null : Math.max(0, Math.min(100, pc));
  const cls = v == null ? '' : v > 90 ? 'bad' : v > 75 ? 'mid' : '';
  return '<div class="res-row"><div class="res-head"><span>' + esc(label) + '</span><b>' +
    (v == null ? '—' : pct(v / 100)) + '</b></div>' +
    '<div class="lat-track"><div class="lat-fill ' + cls + '" style="width:' + (v || 0) + '%"></div></div>' +
    (detail ? '<div class="small muted">' + esc(detail) + '</div>' : '') + '</div>';
}
function resourcesCard(res) {
  const r = resNorm(res);
  if (!r) return '';
  const detail = (x) => (x.used != null && x.total != null)
    ? fmtBytes(x.used) + ' ' + t('of') + ' ' + fmtBytes(x.total) : '';
  return '<div class="card"><div class="card-head"><h2>' + icon('cpu') + esc(t('resources')) + help('resources') + '</h2></div>' +
    resBar(t('cpu'), r.cpu, r.load != null ? t('load_avg') + ': ' + num(Math.round(r.load * 100) / 100) : '') +
    resBar(t('memory'), r.mem.pct, detail(r.mem)) +
    resBar(t('disk'), r.disk.pct, detail(r.disk)) +
    (r.uptime != null ? '<dl class="kv" style="margin-top:.6rem"><dt>' + esc(t('uptime')) + '</dt><dd>' +
      esc(fmtUptime(r.uptime)) + '</dd></dl>' : '') + '</div>';
}
function updateBanner(upd) {
  if (!upd || !upd.update_available) return '';
  const cmd = upd.update_command || 'cd /opt/giksdns && sudo bash update.sh';
  return '<div class="update-banner">' + icon('download') +
    '<div class="ub-main"><b>' + esc(t('update_available')) + '</b>' +
    '<span class="small">' + esc(t('current_version')) + ': <span class="mono ltr">' + esc(upd.current_version || upd.current || '—') +
    '</span> ← ' + esc(t('latest_version')) + ': <span class="mono ltr">' + esc(upd.latest_version || upd.latest || '—') + '</span></span>' +
    '<code class="mono ltr ub-cmd">' + esc(cmd) + '</code></div>' +
    '<button type="button" class="btn sm" data-copy-val="' + esc(cmd) + '">' + icon('copy') + esc(t('copy')) + '</button></div>';
}
const fetchQuiet = (url) => api(url).catch(() => null);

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
  let smart = null;
  try { smart = await api('/api/v1/smart'); } catch (e) { smart = null; }
  const [resources, updateInfo, subsData] = await Promise.all([
    fetchQuiet('/api/v1/system/resources'), fetchQuiet('/api/v1/system/update-check'),
    fetchQuiet('/api/v1/subscribers'),
  ]);
  const dashSubs = items(subsData);
  if (d.unread_alerts != null) setAlertsUnread(unreadCountOf(d.unread_alerts));
  const expiring = expiringInfo(d, dashSubs);
  const quotaOver = dashSubs.filter((x) => quotaOf(x).exceeded);
  const topTraffic = (an && an.top_traffic_users) || dashSubs
    .map((x) => ({ username: x.username, bytes: quotaOf(x).used, quota_exceeded: quotaOf(x).exceeded }))
    .filter((x) => x.bytes > 0).sort((a, b) => b.bytes - a.bytes);
  const tot = d.totals || {}, health = d.health || {};
  sys = sys || {};
  const hourly = (an && an.hourly && an.hourly.length ? an.hourly : d.queries_24h) || [];
  const aTot = (an && an.totals) || {};
  const cache = sys.cache || {};
  const hitRate = cache.hit_rate != null ? cache.hit_rate : tot.cache_hit_rate;
  const kpiHelp = ['queries_24','blocked_24','cache_hit','avg_latency','unique_clients','zones_total','game_servers','uptime'];
  const kpis = [
    ['activity', t('queries_24'), num(aTot.queries != null ? aTot.queries : tot.queries_today),
      sparkline(hourly, 'count', '#5865f2'), deltaHtml(hourly, 'count'), 'queries'],
    ['ban', t('blocked_24'), num(aTot.blocked != null ? aTot.blocked : tot.blocked_today),
      sparkline(hourly, 'blocked', '#f23f43'), deltaHtml(hourly, 'blocked'), 'blocked'],
    ['zap', t('cache_hit'), pct(hitRate),
      hourly.some((r) => Number(r.cache_hits) > 0) ? sparkline(hourly, 'cache_hits', '#8b9bff') : '', '', 'cache'],
    ['gauge', t('avg_latency'),
      (aTot.avg_latency_ms != null ? num(Math.round(aTot.avg_latency_ms)) + ' ms' : '—'),
      hourly.some((r) => Number(r.avg_latency_ms) > 0) ? sparkline(hourly, 'avg_latency_ms', '#b5bac1') : '', '', 'latency'],
    ['users', t('unique_clients'), num(aTot.unique_clients), '', '', 'unique'],
    ['globe', t('zones_total') + ' / ' + t('records_total'),
      num(tot.zones) + ' / ' + num(tot.records), '', '', ''],
    ['game', t('game_servers'), num(tot.game_servers), '', '', ''],
    ['refresh', t('uptime'), fmtUptime(sys.uptime_s != null ? sys.uptime_s : sys.uptime_seconds), '', '', ''],
  ];
  /* base counters that SSE events bump in place between soft refreshes */
  const baseQueries = Number(aTot.queries != null ? aTot.queries : tot.queries_today) || 0;
  const hitRatio = hitRate == null ? null : (Number(hitRate) <= 1 ? Number(hitRate) : Number(hitRate) / 100);
  state.dashboardLive = {
    queries: baseQueries,
    blocked: Number(aTot.blocked != null ? aTot.blocked : tot.blocked_today) || 0,
    cacheTotal: baseQueries,
    cacheHits: hitRatio == null ? 0 : Math.round(hitRatio * baseQueries),
    latencySum: (Number(aTot.avg_latency_ms) || 0) * baseQueries,
    latencyCount: aTot.avg_latency_ms != null ? baseQueries : 0,
    sniBytes: Number(smart && smart.stats ? smart.stats.sni_bytes_24h : 0) || 0,
  };
  (d.recent_queries || []).forEach((q) => {
    if (q && q.id != null) state.seenQueryIds.add(Number(q.id));
  });
  const proto = donutCard(t('protocol_mix'), an && an.by_protocol, null, 'protocol_mix');
  const catDonut = donutCard(t('categories_mix'),
    (an && (an.by_category || an.by_result)) || [], null, 'result_mix');
  const bl = sys.blocklist || {};
  const hour = new Date().getHours();
  const greetKey = hour < 5 ? 'greet_night' : hour < 12 ? 'greet_morning'
    : hour < 17 ? 'greet_afternoon' : hour < 21 ? 'greet_evening' : 'greet_night';
  const svcDown = ['dns_udp', 'dns_tcp', 'panel', 'db'].some((k) =>
    health[k] === false || health[k] === 'down' || health[k] === 'error' || health[k] === 'offline');
  el.innerHTML =
    '<section class="dash-hero"><div class="dash-hero-main">' +
    '<h2>' + esc(t(greetKey)) + (state.user && state.user.username
      ? (state.lang === 'fa' ? '، ' : ', ') + '<span class="ltr">' + esc(state.user.username) + '</span>' : '') + ' 👋</h2>' +
    '<p>' + esc(t(svcDown ? 'dash_hello_warn' : 'dash_hello_sub')) + '</p>' +
    '<div class="dash-chips"><span class="pill' + (svcDown ? ' off' : '') + '"><i></i>' +
    esc(t(svcDown ? 'server_check' : 'server_online')) + '</span>' +
    '<span class="pill"><i></i>' + esc(t(sys.access_mode === 'whitelist' ? 'access_whitelist' : 'access_public')) + '</span>' +
    (sys.version ? '<span class="pill plain mono ltr">v' + esc(String(sys.version).replace(/^v/, '')) + '</span>' : '') +
    (quotaOver.length
      ? '<button type="button" class="pill quota-chip" data-quick="subscribers"><i></i>' +
        esc(t('quota_warn_users').replace('{x}', num(quotaOver.length))) + '</button>'
      : '') +
    (state.alerts.unread > 0
      ? '<button type="button" class="pill alert-chip" data-open-alerts><i></i>' +
        esc(t('alerts_unread').replace('{x}', num(state.alerts.unread))) + '</button>'
      : '') +
    (expiring.count > 0
      ? '<button type="button" class="pill expiring-chip" data-quick="subscribers"><i></i>' +
        esc(t('expiring_count').replace('{x}', num(expiring.count))) + '</button>'
      : '') +
    '</div></div>' +
    '<div class="dash-quick"><span class="dash-quick-label">' + esc(t('quick_actions')) + help('palette') + '</span>' +
    '<div class="dash-quick-btns">' +
    '<button type="button" class="btn sm primary" data-quick="livelog">' + icon('activity') + esc(t('live_log')) + '</button>' +
    '<button type="button" class="btn sm" data-quick="subscribers">' + icon('plus') + esc(t('act_add_sub')) + '</button>' +
    '<button type="button" class="btn sm" data-quick="smart">' + icon('zap') + esc(t('smart')) + '</button>' +
    '<button type="button" class="btn sm" id="dash-flush">' + icon('refresh') + esc(t('act_flush_cache')) + '</button>' +
    '<button type="button" class="btn sm" id="dash-refresh">' + icon('refresh') + esc(t('refresh')) + '</button>' +
    '</div></div></section>' +
    updateBanner(updateInfo) + heroCard(sys, health) +
    '<div class="stats access-stats">' +
    '<div class="stat"><div class="label"><span class="kpi-ic hue-0">' + icon('shield') + '</span>' + esc(t('access_mode')) + help('access_mode') + '</div>' +
    '<div class="value small-value">' + esc(t(sys.access_mode === 'whitelist' ? 'access_whitelist' : 'access_public')) + '</div></div>' +
    '<div class="stat"><div class="label"><span class="kpi-ic hue-0">' + icon('users') + '</span>' + esc(t('subscribers_count')) + help('subscribers') + '</div>' +
    '<div class="value">' + num(sys.subscribers_count) + '</div></div>' +
    '<div class="stat"><div class="label"><span class="kpi-ic hue-0">' + icon('wifi') + '</span>' + esc(t('registered_ips_count')) + help('registered_ips') + '</div>' +
    '<div class="value">' + num(sys.registered_ips_count) + '</div></div>' +
    '<div class="stat"><div class="label"><span class="kpi-ic hue-0">' + icon('zap') + '</span>' + esc(t('smart_traffic_card')) + help('sni_traffic') + '</div>' +
    '<div class="value"><span data-kpi="sni_bytes">' + fmtBytes(smart && smart.stats ? smart.stats.sni_bytes_24h : null) + '</span></div></div>' +
    '<div class="stat stat-link" data-open-alerts role="button" tabindex="0"><div class="label"><span class="kpi-ic hue-0">' + icon('bell') + '</span>' + esc(t('alerts')) + help('alerts') + '</div>' +
    '<div class="value">' + num(state.alerts.unread) + '</div></div>' +
    '<div class="stat stat-link" data-quick="subscribers" role="button" tabindex="0"><div class="label"><span class="kpi-ic hue-0">' + icon('calendar') + '</span>' + esc(t('expiring_soon')) + help('expiring_soon') + '</div>' +
    '<div class="value">' + num(expiring.count) + '</div></div></div>' +
    quotaWarnHtml(dashSubs) + expiringCardHtml(expiring) +
    '<div class="stats">' + kpis.map((s, ki) =>
      '<div class="stat"><div class="label"><span class="kpi-ic hue-0">' + icon(s[0]) + '</span>' + esc(s[1]) + help(kpiHelp[ki]) + '</div>' +
      '<div class="value"><span' + (s[5] ? ' data-kpi="' + s[5] + '"' : '') + '>' + esc(s[2]) + '</span>' + s[4] + '</div>' + s[3] + '</div>').join('') + '</div>' +
    '<div class="grid cols-32">' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('queries_24h')) + help('queries_24h') + '</h2></div>' +
    '<div class="chart-box"><canvas id="qchart" height="248"></canvas><div class="chart-tip" id="chart-tip"></div></div>' +
    '<div class="legend"><span><i style="background:var(--accent);color:var(--accent)"></i>' + esc(t('queries')) + '</span>' +
    '<span><i style="background:var(--danger);color:var(--danger)"></i>' + esc(t('blocked')) + '</span></div></div>' +
    proto.html + '</div>' +
    '<div class="grid cols-2">' + catDonut.html + (resourcesCard(resources) || barsCard(t('qtype_mix'), an && an.by_qtype, null, 'qtype_mix')) + '</div>' +
    '<div class="grid cols-2">' +
    barsCard(t('result_mix'), an && an.by_result,
      (r) => /block|nxdomain|refused|servfail/i.test(r.name) ? 'bad' : '', 'result_mix') +
    barsCard(t('qtype_mix'), an && an.by_qtype, null, 'qtype_mix') + '</div>' +
    '<div class="grid cols-3">' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('top_domains')) + help('top_domains') + '</h2></div>' +
    rankList((an && an.top_domains) || d.top_domains, 'qname') + '</div>' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('top_clients')) + help('top_clients') + '</h2></div>' +
    rankList((an && an.top_clients) || d.top_clients, 'client_ip') + '</div>' +
    topTrafficCard(topTraffic) + '</div>' +
    '<div class="section-title">' + icon('activity') + esc(t('live_feed')) +
    '<span class="badge ok" id="live-badge">' + esc(t('live')) + '</span></div>' +
    '<div class="card"><div class="live-feed" id="live-feed" data-preserve-scroll>' +
    '<div class="table-wrap"><table>' + liveTableHead() + '<tbody id="dash-feed-body">' +
    ((d.recent_queries || []).length
      ? d.recent_queries.slice(0, 12).map((q) => liveRowHtml(Object.assign({ kind: 'query' }, q))).join('')
      : '<tr><td colspan="7"><div class="empty">' + esc(t('live_empty')) + '</div></td></tr>') +
    '</tbody></table></div></div></div>' +
    '<div class="section-title">' + icon('server') + esc(t('upstream_health')) + help('upstream_health') + '</div>' +
    '<div class="card">' + upstreamCards(sys.upstreams) + '</div>' +
    '<div class="grid cols-3">' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('cache')) + help('cache') + '</h2></div><div class="gauge">' +
    gaugeHtml(hitRate == null ? 0 : (Number(hitRate) <= 1 ? Number(hitRate) : Number(hitRate) / 100), t('cache_hit')) +
    '<dl class="kv"><dt>' + esc(t('cache_size')) + '</dt><dd>' + num(cache.size) + '</dd>' +
    '<dt>' + esc(t('cache_hits')) + '</dt><dd>' + num(cache.hits) + '</dd>' +
    '<dt>' + esc(t('cache_misses')) + '</dt><dd>' + num(cache.misses) + '</dd></dl></div></div>' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('blocklist_stats')) + help('blocklist_stats') + '</h2></div>' +
    '<dl class="kv"><dt>' + esc(t('remote_domains')) + '</dt><dd>' + num(bl.remote_count) + '</dd>' +
    '<dt>' + esc(t('custom_domains')) + '</dt><dd>' + num(bl.custom_count) + '</dd>' +
    '<dt>' + esc(t('last_refresh')) + '</dt><dd>' + fmtDate(bl.last_update) + '</dd>' +
    '<dt>' + esc(t('rate_limited')) + '</dt><dd>' + num(sys.rate_limited) + '</dd></dl></div>' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('health')) + help('health') + '</h2></div><div class="health-grid">' +
    [['dns_udp', health.dns_udp], ['dns_tcp', health.dns_tcp], ['panel', health.panel], ['db', health.db]]
      .map((h) => '<div class="health-item"><div class="k">' + esc(t(h[0])) + '</div>' + statusBadge(h[1]) + '</div>').join('') +
    '</div><dl class="kv" style="margin-top:1rem"><dt>' + esc(t('version')) + '</dt><dd class="mono ltr">' +
    esc(sys.version || '—') + '</dd><dt>' + esc(t('panel_domain')) + '</dt><dd class="mono ltr">' +
    esc(sys.panel_domain || '—') + '</dd></dl></div></div>';
  document.getElementById('dash-refresh').addEventListener('click', () => renderShell());
  el.querySelectorAll('[data-quick]').forEach((b) =>
    b.addEventListener('click', () => goRoute(b.dataset.quick)));
  el.querySelectorAll('[data-open-alerts]').forEach((b) => {
    b.addEventListener('click', () => openAlerts());
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openAlerts(); } });
  });
  const dashFlush = document.getElementById('dash-flush');
  if (dashFlush) dashFlush.addEventListener('click', () => withBusy(dashFlush, flushCache));
  wireCopyVals(el);
  proto.mount(); catDonut.mount();
  state.chartData = hourly;
  drawChart(hourly);
};
function drawChart(rows) {
  const canvas = document.getElementById('qchart');
  if (!canvas) return;
  const tip = document.getElementById('chart-tip');
  const cAccent = cssVar('--accent', '#5865f2');
  const cAccent3 = cssVar('--accent3', '#8b9bff');
  const cDanger = cssVar('--danger', '#f23f43');
  const cGrid = cssVar('--border-soft', 'rgba(94,143,94,.22)');
  const cText = cssVar('--muted', '#b5bac1');
  const labelOf = (r) => {
    const v = r.hour != null ? r.hour : r.ts;
    if (v == null) return '';
    const d = new Date(typeof v === 'number' && v < 1e12 ? v * 1000 : v);
    return isNaN(d) ? String(v) : d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
  };
  let hoverIdx = -1;
  const render = () => {
    const w = canvas.clientWidth, h = 248, dpr = window.devicePixelRatio || 1;
    if (!w) return;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr); ctx.clearRect(0, 0, w, h);
    const padL = 46, padR = 12, padT = 16, padB = 30;
    const iw = w - padL - padR, ih = h - padT - padB;
    const max = Math.max.apply(null, rows.map((r) => Math.max(0, Number(r.count) || 0)).concat([1]));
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
    const Y = (v) => padT + ih - ih * Math.max(0, Number(v) || 0) / max;
    const smoothPath = (key) => {
      ctx.beginPath();
      if (rows.length < 3) {
        rows.forEach((r, i) => { if (i === 0) ctx.moveTo(X(i), Y(r[key])); else ctx.lineTo(X(i), Y(r[key])); });
        return;
      }
      ctx.moveTo(X(0), Y(rows[0][key]));
      for (let i = 0; i < rows.length - 1; i++) {
        const mx = (X(i) + X(i + 1)) / 2, my = (Y(rows[i][key]) + Y(rows[i + 1][key])) / 2;
        ctx.quadraticCurveTo(X(i), Y(rows[i][key]), mx, my);
      }
      ctx.lineTo(X(rows.length - 1), Y(rows[rows.length - 1][key]));
    };
    const area = (key, stroke, fillTop) => {
      smoothPath(key);
      const grad = ctx.createLinearGradient(0, padT, 0, padT + ih);
      grad.addColorStop(0, fillTop); grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.lineTo(X(rows.length - 1), padT + ih); ctx.lineTo(X(0), padT + ih); ctx.closePath();
      ctx.fillStyle = grad; ctx.fill(); ctx.restore();
      smoothPath(key);
      ctx.strokeStyle = stroke; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.shadowColor = stroke; ctx.shadowBlur = 7; ctx.stroke(); ctx.shadowBlur = 0;
      rows.forEach((r, i) => {
        ctx.beginPath(); ctx.arc(X(i), Y(r[key]), 2.6, 0, Math.PI * 2);
        ctx.fillStyle = stroke; ctx.fill();
      });
    };
    area('count', cAccent, cAccent + '66');
    if (rows.some((r) => Number(r.blocked) > 0)) area('blocked', cDanger, cDanger + '44');
    const step = Math.max(1, Math.ceil(rows.length / 10));
    ctx.fillStyle = cText; ctx.textAlign = 'center';
    rows.forEach((r, i) => { if (i % step === 0) ctx.fillText(labelOf(r), X(i), h - 9); });
    if (hoverIdx >= 0 && hoverIdx < rows.length) {
      const hx = X(hoverIdx);
      ctx.save();
      ctx.strokeStyle = cAccent3; ctx.globalAlpha = .55; ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(hx, padT); ctx.lineTo(hx, padT + ih); ctx.stroke();
      ctx.setLineDash([]); ctx.globalAlpha = 1;
      [['count', cAccent], ['blocked', cDanger]].forEach((pair) => {
        ctx.beginPath(); ctx.arc(hx, Y(rows[hoverIdx][pair[0]]), 5, 0, Math.PI * 2);
        ctx.fillStyle = pair[1]; ctx.shadowColor = pair[1]; ctx.shadowBlur = 10; ctx.fill();
        ctx.shadowBlur = 0; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      });
      ctx.restore();
    }
    canvas._geom = { padL, iw, X, Y };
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
    if (i !== hoverIdx) { hoverIdx = i; render(); }
    tip.textContent = labelOf(r) + ' — ' + t('queries') + ': ' + num(r.count) +
      ' · ' + t('blocked') + ': ' + num(r.blocked);
    tip.style.left = Math.max(70, Math.min(canvas._geom.X(i), canvas.clientWidth - 70)) + 'px';
    tip.style.top = Math.max(30, canvas._geom.Y(r.count) - 8) + 'px';
    tip.style.display = 'block';
  };
  canvas.onmouseleave = () => { tip.style.display = 'none'; hoverIdx = -1; render(); };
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
    '<div class="card"><div class="card-head"><h2>' + esc(t('zones')) + help('zones') + '</h2><span class="spacer"></span>' +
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
    '<div class="card"><div class="card-head"><h2>' + esc(t('games')) + help('games') + '</h2><span class="spacer"></span>' +
    '<button type="button" class="btn sm" id="games-refresh">' + icon('refresh') + esc(t('refresh')) + '</button>' +
    writeBtn('<button type="button" class="btn sm primary" id="game-new">' + icon('plus') + esc(t('new_server')) + '</button>') +
    '</div><div class="toolbar"><input class="input" id="game-search" type="search" placeholder="' + esc(t('search')) + '"></div>' +
    (servers.length
      ? '<div class="table-wrap"><table><thead><tr>' +
        [t('name'), t('game_type'), t('hostname'), t('current_ip'), t('status'), t('latency'), t('last_check'), '']
          .map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody id="game-tbody">' +
        servers.map((s) =>
          '<tr data-search="' + esc(((s.name || '') + ' ' + (s.hostname || '') + ' ' + (s.current_ip || s.ip || '')).toLowerCase()) + '">' +
          '<td><b>' + esc(s.name || '—') + '</b></td><td><span class="tag">' + esc(s.game_type || '—') + '</span></td>' +
          '<td class="mono ltr">' + esc(s.hostname || '—') + (s.port ? ':' + esc(s.port) : '') + '</td>' +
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
    '<div class="card"><div class="card-head"><h2>' + esc(t('settings')) + help('settings') + '</h2>' +
    (isAdmin() ? '' : '<span class="sub">' + esc(t('admin_only_save')) + '</span>') + '</div>' +
    '<form id="settings-form">' + settingsFieldsHtml(settings, resolverSys) + (isAdmin()
      ? '<button type="submit" class="btn primary">' + icon('check') + esc(t('save')) + '</button>'
      : '<button type="submit" class="btn primary" disabled title="' + esc(t('admin_only_save')) + '">' + esc(t('save')) + '</button>') +
    '</form></div>' +
    /* profiles */
    '<div class="card"><div class="card-head"><h2>' + esc(t('profiles')) + help('profiles') + '</h2><span class="spacer"></span>' +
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
    '<div class="card"><div class="card-head"><h2>' + esc(t('resolver_clients')) + help('resolver_clients') + '</h2><span class="spacer"></span>' +
    writeBtn('<button type="button" class="btn sm primary" id="client-new">' + icon('plus') + esc(t('new_client')) + '</button>') + '</div>' +
    (clients.length
      ? '<div class="table-wrap"><table><thead><tr><th>' + esc(t('client_name')) + '</th><th>' + esc(t('cidr')) + '</th><th>' + esc(t('profile')) + '</th><th>' + esc(t('status')) + '</th><th></th></tr></thead><tbody>' +
        clients.map((c) => '<tr><td><b>' + esc(c.name || '—') + '</b></td><td class="mono ltr">' + esc(c.cidr) + '</td><td>' + esc(c.profile_name || profileName(c.profile_id)) + '</td>' +
          '<td>' + (c.enabled === false ? '<span class="badge bad">' + esc(t('disabled')) + '</span>' : '<span class="badge ok">' + esc(t('enabled')) + '</span>') + '</td>' +
          '<td>' + (canWrite() ? '<div class="row-actions"><button type="button" class="icon-btn danger" data-client-del="' + esc(c.id) + '" title="' + esc(t('delete')) + '">' + icon('trash') + '</button></div>' : '') +
          '</td></tr>').join('') + '</tbody></table></div>'
      : emptyHtml()) + '</div>' +
    /* blocklist */
    '<div class="card"><div class="card-head"><h2>' + esc(t('blocklist')) + help('blocklist') + '</h2><span class="spacer"></span>' +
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
    if (!claimSubmit(e.target)) return;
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
    '<div class="card"><div class="card-head"><h2>' + esc(t('ddns_hosts')) + help('ddns_hosts') + '</h2><span class="spacer"></span>' +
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
    '<div class="card"><div class="card-head"><h2>' + esc(t('users')) + help('users') + '</h2><span class="spacer"></span>' +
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
  let keys, sessionsData;
  const prevFailSec = state.softHadFailure;
  try {
    [keys, sessionsData] = await Promise.all([
      api('/api/v1/api-keys').then(items), fetchQuiet('/api/v1/sessions')]);
    if (sessionsData == null) state.softHadFailure = prevFailSec;
  } catch (e) { return viewError(el, e); }
  const setup = state.totpSetup;
  el.innerHTML =
    '<div class="card"><div class="card-head"><h2>' + esc(t('api_keys')) + help('api_keys') + '</h2><span class="spacer"></span>' +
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
      : emptyHtml()) + '</div>' + sessionsCardHtml(sessionsData) +
    '<div class="card"><div class="card-head"><h2>' + esc(t('two_factor')) + help('two_factor') + '</h2>' +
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

  wireSessions(el, sessionsData);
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
    if (!claimSubmit(e.target)) return;
    try {
      await api('/api/v1/auth/totp/enable', { method: 'POST', body: { code: e.target.code.value.trim() } });
      state.totpSetup = null;
      if (state.user) state.user.totp_enabled = true;
      toast(t('updated'), 'success'); renderShell();
    } catch (err) { toastErr(err); }
  });
  document.getElementById('totp-disable-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!claimSubmit(e.target)) return;
    try {
      await api('/api/v1/auth/totp/disable', { method: 'POST', body: { password: e.target.password.value } });
      state.totpSetup = null;
      if (state.user) state.user.totp_enabled = false;
      toast(t('updated'), 'success'); renderShell();
    } catch (err) { toastErr(err); }
  });
};


/* ============================== live log ============================== */
VIEWS.livelog = async (el) => {
  const ll = state.liveLog;
  const filters = ['all', 'normal', 'blocked', 'refused', 'smart', 'quota'];
  const counterCats = ['all', 'normal', 'blocked', 'refused', 'smart', 'cache', 'error', 'sni', 'quota'];
  el.innerHTML =
    '<div class="card live-log-card"><div class="card-head"><h2>' + esc(t('live_log')) + help('live_log') + '</h2>' +
    '<span class="live-status" data-live-status><span class="live-dot" aria-hidden="true"></span>' +
    '<span class="live-status-text"><b data-live-label>' + esc(t('live_waiting')) + '</b>' +
    '<span class="live-updated" data-live-updated></span></span>' + help('live_status') + '</span>' +
    '<span class="spacer"></span>' +
    '<span class="badge warn" id="live-pending" style="display:none"></span>' +
    '<button type="button" class="btn sm" id="live-pause-btn">' +
    esc(ll.paused ? t('live_resume') : t('live_pause')) + '</button>' + help('live_pause') +
    '<label class="check live-autoscroll"><input type="checkbox" id="live-autoscroll"' +
    (ll.autoScroll ? ' checked' : '') + '> ' + esc(t('live_autoscroll')) + '</label>' + help('live_autoscroll') +
    '</div>' +
    '<div class="live-counters">' + counterCats.map((cat) =>
      '<button type="button" class="live-counter cat-' + cat +
      (ll.filter === cat || (cat === 'all' && ll.filter === 'all') ? ' active' : '') +
      '" data-live-filter="' + cat + '"><span>' +
      esc(cat === 'all' ? t('live_all') : t('cat_' + cat)) + '</span>' +
      '<b data-live-count="' + cat + '">' + num(ll.counters[cat] || 0) + '</b></button>').join('') +
    help('live_filter') + '</div>' +
    '<div class="toolbar live-toolbar"><span class="tabs">' + filters.map((f) =>
      '<button type="button" class="tab' + (ll.filter === f ? ' active' : '') +
      '" data-live-filter="' + f + '">' + esc(f === 'all' ? t('live_all') : t('cat_' + f)) + '</button>').join('') +
    '</span>' +
    '<input class="input" id="live-search" type="search" placeholder="' + esc(t('live_search')) +
    '" value="' + esc(ll.search) + '">' + help('live_search') +
    '<input class="input" id="live-user-filter" type="search" placeholder="' + esc(t('live_user_filter')) +
    '" value="' + esc(ll.userFilter) + '">' + help('live_user_filter') +
    '</div>' +
    '<div class="table-wrap live-log-wrap" id="live-log-wrap"><table>' + liveTableHead() +
    '<tbody id="live-log-body"></tbody></table></div></div>';
  renderLiveLogRows();
  updateLiveStatus();

  let fetchSeq = 0;
  const loadInitial = async () => {
    const seq = ++fetchSeq;
    const params = new URLSearchParams({ limit: '100' });
    if (ll.filter !== 'all' && ll.filter !== 'quota' && ll.filter !== 'sni') params.set('category', ll.filter);
    if (ll.search) params.set('q', ll.search);
    const cursorBefore = state.lastQueryId;
    try {
      const rows = items(await api('/api/v1/queries?' + params.toString()));
      if (seq !== fetchSeq || state.route !== 'livelog') return;
      const existing = new Set(ll.entries.map((e) => (e.kind || 'query') + ':' + e.id));
      rows.forEach((q) => {
        const entry = Object.assign({ kind: 'query' }, q, { category: queryCategory(q) });
        const key = 'query:' + entry.id;
        if (entry.id != null && state.lastQueryId == null) state.lastQueryId = Number(entry.id);
        if (!existing.has(key)) {
          ll.entries.push(entry);
          existing.add(key);
          /* Count first-load rows and genuinely new rows; older rows pulled
             in by a category/search filter do not inflate the counters. */
          if (!ll.counted.has(key) &&
              (!ll.loaded || cursorBefore == null || Number(entry.id) > cursorBefore)) {
            ll.counted.add(key);
            countLiveEntry(entry);
          }
        }
        if (entry.id != null) state.seenQueryIds.add(Number(entry.id));
      });
      sortLiveEntries();
      ll.entries = ll.entries.slice(0, 300);
      ll.loaded = true;
      renderLiveLogRows();
      markUpdated();
    } catch (e) {
      if (state.route === 'livelog') { state.liveOnline = false; updateLiveStatus(); }
    }
  };
  let searchTimer = null;
  const queueLoad = () => {
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(loadInitial, 400);
  };
  el.querySelectorAll('[data-live-filter]').forEach((b) => b.addEventListener('click', () => {
    ll.filter = b.dataset.liveFilter;
    el.querySelectorAll('[data-live-filter]').forEach((x) =>
      x.classList.toggle('active', x.dataset.liveFilter === ll.filter));
    renderLiveLogRows();
    loadInitial();
  }));
  const search = document.getElementById('live-search');
  search.addEventListener('input', () => {
    ll.search = search.value.trim();
    renderLiveLogRows();
    queueLoad();
  });
  const userFilter = document.getElementById('live-user-filter');
  userFilter.addEventListener('input', () => {
    ll.userFilter = userFilter.value.trim();
    renderLiveLogRows();
  });
  document.getElementById('live-pause-btn').addEventListener('click', () => {
    ll.paused = !ll.paused;
    if (!ll.paused && ll.pending.length) {
      ll.entries = ll.pending.concat(ll.entries);
      ll.pending = [];
      sortLiveEntries();
      ll.entries = ll.entries.slice(0, 300);
      renderLiveLogRows();
      const wrap = document.getElementById('live-log-wrap');
      if (wrap && ll.autoScroll) wrap.scrollTop = 0;
    }
    updateLiveLogChrome();
  });
  document.getElementById('live-autoscroll').addEventListener('change', (e) => {
    ll.autoScroll = e.target.checked;
    if (ll.autoScroll) {
      const wrap = document.getElementById('live-log-wrap');
      if (wrap) wrap.scrollTop = 0;
    }
  });
  await loadInitial();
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
    '<div class="card"><div class="card-head"><h2>' + esc(t('logs')) + help('logs') + '</h2><span class="spacer"></span>' +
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
  let autoBackups = null, toolSettings = null;
  if (isAdmin()) {
    const prevFailTools = state.softHadFailure;
    [autoBackups, toolSettings] = await Promise.all([
      fetchQuiet('/api/v1/backup/auto'), fetchQuiet('/api/v1/settings')]);
    state.softHadFailure = prevFailTools;
  }
  el.innerHTML =
    '<div class="card"><div class="card-head"><h2>' + esc(t('lookup')) + help('lookup') + '</h2></div>' +
    '<form id="lookup-form"><div class="form-grid">' +
    fieldHtml({ name: 'name', label: t('lookup_name'), required: true, ltr: true, placeholder: 'example.com' }) +
    fieldHtml({ name: 'type', label: t('type'), type: 'select', value: 'A', options: RECORD_TYPES.map((x) => ({ value: x, label: x })) }) +
    fieldHtml({ name: 'source', label: t('source'), type: 'select', value: 'local',
      options: [{ value: 'local', label: t('src_local') }, { value: 'upstream', label: t('src_upstream') }] }) +
    '</div><button type="submit" class="btn primary" id="lookup-btn">' + icon('search') + esc(t('run_lookup')) + '</button></form>' +
    '<div id="lookup-result" style="margin-top:1.2rem"></div></div>' +
    (isAdmin()
      ? '<div class="card"><div class="card-head"><h2>' + esc(t('backup')) + help('backup') + '</h2>' +
        '<span class="sub">' + esc(t('backup_hint')) + '</span></div>' +
        '<div class="toolbar" style="margin-bottom:0">' +
        '<button type="button" class="btn" id="backup-export">' + icon('download') + esc(t('backup_export')) + '</button>' +
        '<label class="btn" for="backup-file" style="cursor:pointer">' + icon('upload') + esc(t('backup_restore')) + '</label>' +
        '<input type="file" id="backup-file" accept=".json,application/json" hidden></div></div>' +
        autoBackupCardHtml(autoBackups, toolSettings)
      : '');
  document.getElementById('lookup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!claimSubmit(e.target)) return;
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
    wireAutoBackup(el, toolSettings);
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
  let an = null, sys = null, subsData = null;
  try {
    [an, sys, subsData] = await Promise.all([
      api('/api/v1/analytics?hours=' + hours).catch(() => null),
      api('/api/v1/system').catch(() => null),
      fetchQuiet('/api/v1/subscribers'),
    ]);
  } catch (e) { return viewError(el, e); }
  if (!an) {
    if (state.softRefreshing) return viewError(el, new Error(t('network_error')));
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
  const proto = donutCard(t('protocol_mix'), an.by_protocol, null, 'protocol_mix');
  const [histData, extra] = await Promise.all([
    fetchQuiet('/api/v1/analytics/history?days=7'), fetchAnalyticsExtra()]);
  let hist = (histData && (Array.isArray(histData.days) ? histData.days : histData.history || items(histData))) || [];
  if (hist.length && hist[0] && hist[0].hour_ts != null) {
    const byDay = {};
    hist.forEach((r) => {
      const d = new Date(Number(r.hour_ts) * 1000);
      const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      byDay[key] = byDay[key] || { date: key, queries: 0, blocked: 0 };
      byDay[key].queries += Number(r.total) || 0;
      byDay[key].blocked += Number(r.blocked) || 0;
    });
    hist = Object.keys(byDay).sort().slice(-7).map((k) => byDay[k]);
  }
  const histMax = Math.max.apply(null, hist.map((r) => Number(r.queries != null ? r.queries : r.count) || 0).concat([1]));
  const histCard = hist.length
    ? '<div class="card"><div class="card-head"><h2>' + esc(t('history_7d')) + help('history_7d') + '</h2></div>' +
      '<div class="hist-chart">' + hist.map((r) => {
        const q = Number(r.queries != null ? r.queries : r.count) || 0;
        const b = Number(r.blocked) || 0;
        const label = r.date || r.day || (r.ts ? fmtDate(r.ts).split(' ')[0] : '');
        return '<div class="hist-col" title="' + esc(label) + ' — ' + esc(t('queries')) + ': ' + num(q) +
          ' · ' + esc(t('blocked')) + ': ' + num(b) + '">' +
          '<span class="hist-val">' + num(q) + '</span>' +
          '<span class="hist-track"><span class="hist-bar" style="height:' + Math.max(2, q / histMax * 100) + '%">' +
          (b ? '<span class="hist-blocked" style="height:' + Math.min(100, b / Math.max(q, 1) * 100) + '%"></span>' : '') +
          '</span></span><span class="hist-label">' + esc(String(label).slice(5) || label) + '</span></div>';
      }).join('') + '</div>' +
      '<div class="legend"><span><i style="background:var(--accent);color:var(--accent)"></i>' + esc(t('queries')) + '</span>' +
      '<span><i style="background:var(--danger);color:var(--danger)"></i>' + esc(t('blocked')) + '</span></div></div>'
    : '';
  el.innerHTML =
    '<div class="toolbar"><span class="tabs">' + rangeTabs + '</span><span class="spacer"></span>' +
    '<button type="button" class="btn sm" id="an-refresh">' + icon('refresh') + esc(t('refresh')) + '</button></div>' +
    '<div class="stats">' + kpis.map((s) =>
      '<div class="stat"><div class="label">' + icon(s[0]) + esc(s[1]) + '</div>' +
      '<div class="value">' + esc(s[2]) + '</div></div>').join('') + '</div>' +
    '<div class="grid cols-32">' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('queries_24h')) + help('queries_24h') + '</h2></div>' +
    '<div class="chart-box"><canvas id="qchart" height="248"></canvas><div class="chart-tip" id="chart-tip"></div></div>' +
    '<div class="legend"><span><i style="background:var(--accent);color:var(--accent)"></i>' + esc(t('queries')) + '</span>' +
    '<span><i style="background:var(--danger);color:var(--danger)"></i>' + esc(t('blocked')) + '</span></div></div>' +
    proto.html + '</div>' + histCard + analyticsExtraHtml(extra, an, sys) +
    '<div class="grid cols-2">' +
    barsCard(t('result_mix'), an.by_result,
      (r) => /block|nxdomain|refused|servfail/i.test(r.name) ? 'bad' : '') +
    barsCard(t('qtype_mix'), an.by_qtype, null, 'qtype_mix') + '</div>' +
    quotaWarnHtml(items(subsData)) +
    '<div class="grid cols-2">' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('top_clients')) + help('top_clients') + '</h2></div>' +
    rankList(an.top_clients, 'client_ip') + '</div>' +
    topTrafficCard(an.top_traffic_users || items(subsData)
      .map((x) => ({ username: x.username, bytes: quotaOf(x).used, quota_exceeded: quotaOf(x).exceeded }))
      .filter((x) => x.bytes > 0).sort((a, b) => b.bytes - a.bytes)) + '</div>' +
    (sys && sys.upstreams
      ? '<div class="section-title">' + icon('server') + esc(t('upstream_health')) + help('upstream_health') + '</div>' +
        '<div class="card">' + upstreamCards(sys.upstreams) + '</div>'
      : '');
  el.querySelectorAll('[data-range]').forEach((b) => b.addEventListener('click', () => {
    state.analyticsHours = Number(b.dataset.range); renderShell();
  }));
  document.getElementById('an-refresh').addEventListener('click', () => { state.anExtra = null; renderShell(); });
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
  let clients, profiles, an, seen = [];
  try {
    [clients, profiles, an] = await Promise.all([
      api('/api/v1/resolver-clients').then(items),
      api('/api/v1/profiles').then(items).catch(() => []),
      api('/api/v1/analytics?hours=24').catch(() => null),
    ]);
  const seenRaw = await fetchQuiet('/api/v1/clients');
  seen = seenRaw ? items(seenRaw) : ((an && an.top_clients) || []).map((r) => ({
    ip: r.client_ip, name: r.client_name || r.name || '', queries: r.count,
  }));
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
    '<div class="card"><div class="card-head"><h2>' + esc(t('resolver_clients')) + help('resolver_clients') + '</h2><span class="spacer"></span>' +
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
      : emptyHtml()) + '</div>' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('seen_devices')) + help('seen_devices') + '</h2></div>' +
    '<p class="small muted">' + esc(t('rename_hint')) + '</p>' +
    (seen.length
      ? '<div class="table-wrap"><table><thead><tr>' +
        [t('ip'), t('device_name'), t('queries_count'), t('last_seen'), '']
          .map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
        seen.map((c) => {
          const ip = c.ip || c.client_ip || '';
          return '<tr><td class="mono ltr"><b>' + esc(ip) + '</b></td>' +
            '<td><input class="input sm rename-input" data-rename-ip="' + esc(ip) + '" value="' +
            esc(c.client_name || c.name || '') + '" placeholder="' + esc(t('device_name')) + '"' +
            (canWrite() ? '' : ' disabled') + '></td>' +
            '<td>' + num(c.queries != null ? c.queries : c.count) + '</td>' +
            '<td class="nowrap">' + fmtDate(c.last_seen) + '</td>' +
            '<td>' + (canWrite()
              ? '<button type="button" class="btn sm" data-rename-save="' + esc(ip) + '">' + esc(t('save')) + '</button>' : '') +
            '</td></tr>';
        }).join('') + '</tbody></table></div>'
      : emptyHtml()) + '</div>';
  el.querySelectorAll('[data-rename-save]').forEach((b) => b.addEventListener('click', () => {
    const input = el.querySelector('[data-rename-ip="' + (window.CSS && CSS.escape ? CSS.escape(b.dataset.renameSave) : b.dataset.renameSave) + '"]');
    withBusy(b, async () => {
      try {
        await api('/api/v1/clients/' + encodeURIComponent(b.dataset.renameSave) + '/name',
          { method: 'PUT', body: { name: input ? input.value.trim() : '' } });
        toast(t('saved'), 'success');
      } catch (e) { toastErr(e); }
    });
  }));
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
    '<div class="section-title" style="margin-top:0">' + icon('server') + esc(t('upstream_health')) + help('upstream_health') + '</div>' +
    '<div class="card">' + upstreamCards(sys && sys.upstreams) + '</div>' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('upstreams_nav')) + help('upstreams_nav') + '</h2>' +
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
    if (!claimSubmit(e.target)) return;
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
    '<div class="card"><div class="card-head"><h2>' + esc(t('blocklist_stats')) + help('blocklist_stats') + '</h2><span class="spacer"></span>' +
    writeBtn('<button type="button" class="btn sm primary" id="block-refresh">' + icon('refresh') +
      esc(t('refresh_blocklist')) + '</button>') + '</div>' +
    (linesToArray(settings.blocklist_urls).length
      ? '<div class="bar-rows">' + linesToArray(settings.blocklist_urls).map((u) =>
          '<div class="mono ltr small" style="word-break:break-all">' + esc(u) + '</div>').join('') + '</div>'
      : '<p class="muted" style="margin:0">' + esc(t('no_data')) + '</p>') + '</div>' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('blocklist')) + help('blocklist') + '</h2><span class="spacer"></span>' +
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
function settingsFieldsHtml(settings, sys, opts) {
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
    fieldHtml({ name: 'alert_webhook_url', label: t('alert_webhook'), ltr: true, full: true, help: 'alert_webhook',
      value: settings.alert_webhook_url || '', placeholder: 'https://discord.com/api/webhooks/…' }) +
    fieldHtml({ name: 'log_retention_days', label: t('log_retention_days'), type: 'number', ltr: true, min: 0,
      help: 'log_retention_days',
      value: settings.log_retention_days != null ? settings.log_retention_days : '' }) +
    (opts && opts.portal
      ? '<div class="form-section full"><h3 class="sub-head">' + icon('users') + esc(t('portal_settings')) +
        help('portal_settings') + '</h3></div>' +
        fieldHtml({ name: 'portal_title', label: t('portal_title'), help: 'portal_title', full: true,
          hint: t('portal_title_hint'), value: settings.portal_title || '' }) +
        fieldHtml({ name: 'portal_announcement', label: t('portal_announcement'), type: 'textarea',
          help: 'portal_announcement', full: true, hint: t('portal_announcement_hint'),
          value: settings.portal_announcement || '' })
      : '') +
    '</div>';
}
function readSettingsForm(f, base) {
  const g = (n) => (f.elements && f.elements.namedItem(n)) || f[n] || null;
  const val = (n) => { const el = g(n); return el ? el.value : ''; };
  const chk = (n) => { const el = g(n); return !!(el && el.checked); };
  const body = Object.assign({}, base || {}, {
    upstreams: linesToArray(val('upstreams')),
    allowed_cidrs: linesToArray(val('allowed_cidrs')),
    blocklist_urls: linesToArray(val('blocklist_urls')),
    blocklist_enabled: chk('blocklist_enabled'),
    public_resolver: chk('public_resolver'),
    doh_public: chk('doh_public'),
    dot_enabled: chk('dot_enabled'),
    block_response: val('block_response'),
    log_retention: optNum(val('log_retention')),
    rate_limit_qps: optNum(val('rate_limit_qps')),
    rate_limit_burst: optNum(val('rate_limit_burst')),
    cache_enabled: chk('cache_enabled'),
    cache_max_entries: optNum(val('cache_max_entries')),
    cache_min_ttl: optNum(val('cache_min_ttl')),
    cache_max_ttl: optNum(val('cache_max_ttl')),
    alert_webhook_url: g('alert_webhook_url') ? val('alert_webhook_url').trim() : undefined,
    log_retention_days: g('log_retention_days') ? optNum(val('log_retention_days')) : undefined,
    portal_title: g('portal_title') ? val('portal_title').trim() : undefined,
    portal_announcement: g('portal_announcement') ? val('portal_announcement').trim() : undefined,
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
  const [resources, updateInfo] = await Promise.all([
    fetchQuiet('/api/v1/system/resources'), fetchQuiet('/api/v1/system/update-check'),
  ]);
  el.innerHTML =
    updateBanner(updateInfo) +
    (sys ? heroCard(sys, {}) : '') +
    ('<div class="grid cols-2">' + (resourcesCard(resources) || '') +
      '<div class="card"><div class="card-head"><h2>' + icon('bell') + esc(t('alert_webhook')) + help('alert_webhook') + '</h2></div>' +
      '<p class="small muted">' + esc(helpText('alert_webhook')) + '</p>' +
      '<div class="toolbar" style="margin:0">' +
      '<button type="button" class="btn" id="alert-test">' + icon('bell') + esc(t('alert_test')) + '</button>' +
      '<button type="button" class="btn" id="cache-flush">' + icon('zap') + esc(t('cache_flush')) + help('cache_flush') + '</button>' +
      '</div></div></div>') +
    '<div class="card cli-card"><div class="card-head"><h2>' + icon('terminal') + esc(t('cli_about')) + help('cli_menu') + '</h2>' +
    '<span class="spacer"></span><span class="badge info plain mono ltr">' + esc(t('version')) + ' ' +
    esc(String((sys && sys.version) || (updateInfo && (updateInfo.current || updateInfo.current_version)) || '0.5.0').replace(/^v/, 'v')) + '</span></div>' +
    '<h3 class="cli-title">' + esc(t('cli_title')) + help('cli_menu') + '</h3>' +
    '<p class="small muted" style="margin:.2rem 0 .9rem">' + esc(t('cli_hint')) + '</p>' +
    '<div class="cli-cmd"><code class="mono ltr">$ giksdns</code>' +
    '<button type="button" class="btn sm" data-copy-val="giksdns">' + icon('copy') + esc(t('cli_copy')) + '</button></div></div>' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('general_settings')) + help('general_settings') + '</h2>' +
    (isAdmin() ? '' : '<span class="sub">' + esc(t('admin_only_save')) + '</span>') + '</div>' +
    '<form id="settings-form">' + settingsFieldsHtml(settings, sys, { portal: true }) +
    (isAdmin()
      ? '<button type="submit" class="btn primary">' + icon('check') + esc(t('save')) + '</button>'
      : '<button type="submit" class="btn primary" disabled title="' + esc(t('admin_only_save')) + '">' + esc(t('save')) + '</button>') +
    '</form></div>';
  wireCopyVals(el);
  const at = document.getElementById('alert-test');
  if (at) at.addEventListener('click', () => withBusy(at, async () => {
    try { await api('/api/v1/settings/alert-test', { method: 'POST', body: {} }); toast(t('alert_sent'), 'success'); }
    catch (e) { toastErr(e); }
  }));
  const cf = document.getElementById('cache-flush');
  if (cf) cf.addEventListener('click', () => withBusy(cf, flushCache));
  document.getElementById('settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!claimSubmit(e.target)) return;
    if (!isAdmin()) return;
    try {
      await api('/api/v1/settings', { method: 'PUT', body: readSettingsForm(e.target, settings) });
      toast(t('saved'), 'success'); renderShell();
    } catch (err) { toastErr(err); }
  });
};

/* ============================== subscribers & whitelist ============================== */
const portalUrlOf = (sys) => (sys && sys.portal_url) ||
  (location.origin + '/portal');
function inviteText(portalUrl, dnsIp) {
  if (state.lang === 'en') return 'Hi! Your DNS is ready.\n1) Open this link: ' + portalUrl +
    '\n2) Sign in — username: <username>  password: <password>' +
    '\n3) Tap “Register my IP”.\n4) Set your device DNS to: ' + (dnsIp || '<DNS IP>') +
    '\nSetup guides for Windows/Android/iPhone/console are inside the link.';
  return 'سلام! DNS شما آماده است.\n۱) این لینک را باز کنید: ' + portalUrl +
    '\n۲) وارد شوید — نام کاربری: <نام کاربری>  رمز: <رمز>' +
    '\n۳) دکمه «ثبت آی‌پی من» را بزنید.\n۴) DNS دستگاهتان را روی این آی‌پی بگذارید: ' + (dnsIp || '<آی‌پی DNS>') +
    '\nآموزش قدم‌به‌قدم ویندوز، اندروید، آیفون و کنسول داخل همان لینک هست.';
}
const subIps = (s) => (Array.isArray(s.ips) ? s.ips : (Array.isArray(s.registered_ips) ? s.registered_ips : []));
const ipText = (x) => (typeof x === 'string' ? x : (x.ip || x.address || ''));
const ipId = (x) => (typeof x === 'string' ? x : (x.id != null ? x.id : ipText(x)));
function expiryHtml(s) {
  const v = s.expires_at != null ? s.expires_at : s.expires;
  if (!v) return '<span class="muted">' + esc(t('never_expires')) + '</span>';
  const d = new Date(typeof v === 'number' && v < 1e12 ? v * 1000 : v);
  if (isNaN(d)) return esc(v);
  const past = d.getTime() < Date.now();
  return (past ? '<span class="badge bad">' + esc(t('expired')) + '</span> ' : '') +
    '<span class="nowrap">' + esc(d.toLocaleDateString(locale())) + '</span>';
}
async function subscriberModal(s) {
  const expVal = (() => {
    const v = s && (s.expires_at != null ? s.expires_at : s.expires);
    if (!v) return '';
    const d = new Date(typeof v === 'number' && v < 1e12 ? v * 1000 : v);
    return isNaN(d) ? '' : d.toISOString().slice(0, 10);
  })();
  const v = await formModal({
    title: s ? t('edit_subscriber') : t('new_subscriber'),
    fields: [
      { name: 'username', label: t('username'), required: true, ltr: true, value: s ? s.username : '', hint: t('username_hint') },
      { name: 'password', label: s ? t('password_keep') : t('password'), type: 'password', required: !s, ltr: true, autocomplete: 'new-password' },
      { name: 'name', label: t('subscriber_name'), value: s ? (s.name || '') : '' },
      { name: 'expires', label: t('expires'), type: 'date', ltr: true, value: expVal },
      { name: 'max_ips', label: t('max_ips'), type: 'number', ltr: true, min: 1, value: s && s.max_ips != null ? s.max_ips : 2 },
      { name: 'traffic_limit_gb', label: t('traffic_limit'), type: 'number', ltr: true, min: 0, step: 'any',
        inputmode: 'decimal', help: 'traffic_limit', hint: t('traffic_limit_hint'),
        value: s && s.traffic_limit_gb != null ? s.traffic_limit_gb : 0 },
      { name: 'traffic_period_days', label: t('traffic_period'), type: 'select', help: 'traffic_period',
        value: s && s.traffic_period_days != null ? s.traffic_period_days : 30,
        options: [7, 30, 90].map((d) => ({ value: d, label: t('period_days').replace('{x}', num(d)) })) },
      { name: 'note', label: t('note'), full: true, value: s ? (s.note || '') : '' },
      { name: 'enabled', label: t('enabled'), type: 'checkbox', value: s ? s.enabled !== false : true, full: true },
    ],
  });
  if (!v) return;
  const body = {
    username: v.username, name: v.name || null, enabled: !!v.enabled,
    expires: v.expires || null, expires_at: v.expires || null,
    max_ips: optNum(v.max_ips), note: v.note || null,
    traffic_limit_gb: Math.max(0, Number(v.traffic_limit_gb) || 0),
    traffic_period_days: Number(v.traffic_period_days) || 30,
  };
  if (v.password) body.password = v.password;
  try {
    if (s) await api('/api/v1/subscribers/' + encodeURIComponent(s.id), { method: 'PUT', body });
    else await api('/api/v1/subscribers', { method: 'POST', body });
    toast(t('saved'), 'success'); renderShell();
  } catch (e) { toastErr(e); }
}

const POLICY_CATS = ['ads', 'gambling', 'adult', 'social', 'gaming', 'streaming'];
function policyOf(s) {
  const p = (s && s.policy) || {};
  const cats = p.categories || p || {};
  const blockedCats = Array.isArray(p.block_categories) ? p.block_categories : [];
  const get = (k) => blockedCats.includes(k) || !!(cats[k] != null ? cats[k] : cats['block_' + k]);
  const out = { categories: {}, safe_search: !!(p.safe_search != null ? p.safe_search : p.safeSearch),
    custom_block: linesToArray(p.custom_block || p.block_domains || []),
    custom_allow: linesToArray(p.custom_allow || p.allow_domains || []) };
  POLICY_CATS.forEach((k) => { out.categories[k] = get(k); });
  return out;
}
async function policyModal(s) {
  const pol = policyOf(s);
  const catRow = (k) =>
    '<div class="master-row"><div class="master-main"><b>' + esc(t('pol_' + k)) + '</b></div>' +
    switchHtml('data-pol-cat="' + k + '"', pol.categories[k]) + '</div>';
  const html = modalHead(t('policy_title') + ' — ' + (s.username || '')) +
    '<form id="policy-form"><div class="modal-body">' +
    '<p class="small muted" style="margin-top:0">' + esc(helpText('policy')) + '</p>' +
    '<h3 class="sub-head">' + esc(t('policy_cats')) + help('policy') + '</h3>' +
    POLICY_CATS.map(catRow).join('') +
    '<div class="master-row"><div class="master-main"><b>' + esc(t('safe_search')) + help('safe_search') + '</b>' +
    '<span class="small muted">' + esc(helpText('safe_search')) + '</span></div>' +
    switchHtml('name="safe_search"', pol.safe_search) + '</div>' +
    '<div class="form-grid" style="margin-top:1rem">' +
    fieldHtml({ name: 'custom_block', label: t('custom_block'), type: 'textarea', ltr: true,
      value: pol.custom_block.join('\n'), placeholder: 'example.com' }) +
    fieldHtml({ name: 'custom_allow', label: t('custom_allow'), type: 'textarea', ltr: true,
      value: pol.custom_allow.join('\n'), placeholder: 'example.com' }) +
    '</div></div>' +
    '<div class="modal-foot"><button type="button" class="btn ghost" data-modal-cancel>' + esc(t('cancel')) + '</button>' +
    '<button type="submit" class="btn primary">' + esc(t('save')) + '</button></div></form>';
  const promise = openModal(html, true);
  wireModalCancel();
  const form = document.getElementById('policy-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!claimSubmit(form)) return;
    const categories = {};
    form.querySelectorAll('[data-pol-cat]').forEach((c) => { categories[c.dataset.polCat] = c.checked; });
    const body = { block_categories: Object.keys(categories).filter((k) => categories[k]), categories,
      safe_search: form.querySelector('[name="safe_search"]').checked,
      custom_block: linesToArray(form.querySelector('[name="custom_block"]').value),
      custom_allow: linesToArray(form.querySelector('[name="custom_allow"]').value) };
    try {
      await api('/api/v1/subscribers/' + encodeURIComponent(s.id) + '/policy', { method: 'PUT', body });
      toast(t('saved'), 'success'); closeModal(true); renderShell();
    } catch (err) { toastErr(err); }
  });
  return promise;
}
VIEWS.subscribers = async (el) => {
  let sys = {}, smart = null, subs;
  try { sys = await api('/api/v1/system'); } catch (e) { sys = {}; }
  try { smart = await api('/api/v1/smart'); } catch (e) { smart = null; }
  try { subs = items(await api('/api/v1/subscribers')); }
  catch (e) {
    if (state.softRefreshing) return viewError(el, e);
    subs = null;
  }
  const mode = (smart && smart.settings && smart.settings.access_mode) || sys.access_mode || 'public';
  const subsView = (() => {
    if (!subs) return subs;
    let list = subs.slice();
    if (state.subExceededOnly) list = list.filter((x) => quotaOf(x).exceeded);
    if (state.subSort === 'traffic') list.sort((a, b) => quotaOf(b).used - quotaOf(a).used);
    else if (state.subSort === 'percent') {
      list.sort((a, b) => (quotaOf(b).percent == null ? -1 : quotaOf(b).percent) -
        (quotaOf(a).percent == null ? -1 : quotaOf(a).percent));
    }
    return list;
  })();
  const portalUrl = portalUrlOf(sys);
  const modeCard = (value, title, desc) =>
    '<button type="button" class="mode-card' + (mode === value ? ' active' : '') + '" data-mode="' + value + '"' +
    (canWrite() ? '' : ' disabled') + '><b>' + esc(title) + '</b><span>' + esc(desc) + '</span>' +
    (mode === value ? '<span class="badge ok">' + esc(t('enabled')) + '</span>' : '') + '</button>';
  el.innerHTML =
    '<div class="card"><div class="card-head"><h2>' + esc(t('access_mode')) + help('access_mode') + '</h2></div>' +
    '<div class="mode-grid">' +
    modeCard('public', t('access_public'), t('access_public_desc')) +
    modeCard('whitelist', t('access_whitelist'), t('access_whitelist_desc')) +
    '</div>' + (mode === 'whitelist' ? '<div class="warn-box" style="margin-top:1rem">' + esc(t('access_warn')) + '</div>' : '') + '</div>' +
    '<div class="grid cols-2">' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('portal_link')) + help('portal_link') + '</h2></div>' +
    '<div class="secret-box"><code>' + esc(portalUrl) + '</code>' +
    '<button type="button" class="btn" data-copy-val="' + esc(portalUrl) + '">' + icon('copy') + esc(t('copy')) + '</button></div>' +
    '<p class="small muted">' + esc(helpText('portal_link')) + '</p></div>' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('invite_text')) + help('invite_text') + '</h2></div>' +
    '<textarea class="input invite-box" id="invite-text" readonly>' + esc(inviteText(portalUrl, sys.public_ip)) + '</textarea>' +
    '<div class="toolbar" style="margin:.7rem 0 0"><button type="button" class="btn primary" id="copy-invite">' +
    icon('copy') + esc(t('copy_invite')) + '</button></div></div></div>' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('subscribers')) + help('subscribers') + '</h2><span class="spacer"></span>' +
    writeBtn('<button type="button" class="btn sm" id="bulk-sub">' + icon('users') + esc(t('bulk_create')) + '</button>') +
    help('bulk_create') +
    writeBtn('<button type="button" class="btn primary sm" id="new-sub">' + icon('plus') + esc(t('new_subscriber')) + '</button>') +
    '</div>' + quotaWarnHtml(subs) +
    (subs && subs.length
      ? '<div class="toolbar sub-toolbar"><input class="input" id="sub-search" type="search" placeholder="' +
        esc(t('search')) + '">' +
        '<select class="input" id="sub-sort" aria-label="' + esc(t('traffic_top')) + '">' +
        [['default', 'sort_default'], ['traffic', 'sort_traffic_desc'], ['percent', 'sort_percent_desc']]
          .map((o) => '<option value="' + o[0] + '"' + (state.subSort === o[0] ? ' selected' : '') + '>' +
            esc(t(o[1])) + '</option>').join('') + '</select>' +
        '<label class="check"><input type="checkbox" id="sub-exceeded-only"' +
        (state.subExceededOnly ? ' checked' : '') + '> ' + esc(t('filter_exceeded_only')) + '</label></div>'
      : '') +
    (subs === null
      ? emptyHtml(t('api_unavailable'))
      : !subs.length ? emptyHtml()
      : !subsView.length ? emptyHtml(t('live_no_match'))
      : '<div class="table-wrap"><table><thead><tr>' +
        [t('username'), t('name'), t('enabled'), t('expires'), t('max_ips'), t('registered_ips'),
         t('queries_24_short'), t('traffic_limit'), t('actions')]
          .map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
        subsView.map((s) => {
          const ips = subIps(s);
          return '<tr data-search="' + esc(((s.username || '') + ' ' + (s.name || '') + ' ' +
            subIps(s).map(ipText).join(' ')).toLowerCase()) + '">' +
            '<td class="mono ltr"><b>' + esc(s.username) + '</b></td>' +
            '<td>' + esc(s.name || '—') + '</td>' +
            '<td>' + switchHtml('data-sub-enabled="' + esc(s.id) + '"' + (canWrite() ? '' : ' disabled'), s.enabled !== false) + '</td>' +
            '<td>' + expiryHtml(s) + '</td>' +
            '<td>' + num(s.max_ips) + '</td>' +
            '<td>' + (ips.length
              ? '<span class="chip-row">' + ips.map((x) =>
                  '<span class="ip-chip"><span class="mono ltr">' + esc(ipText(x)) + '</span>' +
                  (canWrite() ? '<button type="button" class="chip-x" data-del-ip="' + esc(s.id) + '|' + esc(ipId(x)) +
                    '" title="' + esc(t('remove_ip')) + '" aria-label="' + esc(t('remove_ip')) + '">×</button>' : '') +
                  '</span>').join('') + '</span>'
              : '<span class="muted small">' + esc(t('no_ips')) + '</span>') + '</td>' +
            '<td>' + num(s.queries_24h != null ? s.queries_24h : s.queries) + '</td>' +
            '<td class="quota-td">' + quotaBarHtml(s) + '</td>' +
            '<td>' + (canWrite()
              ? '<div class="row-actions">' +
                ((quotaOf(s).limitGb > 0 || quotaOf(s).used > 0)
                  ? '<button type="button" class="icon-btn" data-reset-traffic="' + esc(s.id) + '" title="' +
                    esc(t('traffic_reset')) + '" aria-label="' + esc(t('traffic_reset')) + '">' + icon('refresh') + '</button>'
                  : '') +
                '<button type="button" class="btn sm" data-policy="' + esc(s.id) + '">' + icon('sliders') + esc(t('policy')) + '</button>' +
                '<button type="button" class="icon-btn" data-reset-pw="' + esc(s.id) + '" title="' + esc(t('reset_password')) + '">' + icon('key') + '</button>' +
                '<button type="button" class="icon-btn" data-edit="' + esc(s.id) + '" title="' + esc(t('edit')) + '">' + icon('pencil') + '</button>' +
                '<button type="button" class="icon-btn danger" data-del="' + esc(s.id) + '" title="' + esc(t('delete')) + '">' + icon('trash') + '</button></div>'
              : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>') +
    '</div>';
  wireCopyVals(el);
  const ci = document.getElementById('copy-invite');
  if (ci) ci.addEventListener('click', () => copyText(document.getElementById('invite-text').value));
  el.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.mode === mode) return;
    withBusy(b, async () => {
      if (b.dataset.mode === 'whitelist' &&
          !(await confirmModal(t('access_warn'), t('access_whitelist'), t('enabled')))) return;
      try {
        await api('/api/v1/smart/settings', { method: 'PUT', body: { access_mode: b.dataset.mode } });
        toast(t('saved'), 'success'); renderShell();
      } catch (e) { toastErr(e); }
    });
  }));
  const ns = document.getElementById('new-sub');
  if (ns) ns.addEventListener('click', () => subscriberModal(null));
  const bs = document.getElementById('bulk-sub');
  if (bs) bs.addEventListener('click', () => bulkSubscriberModal());
  filterTable(document.getElementById('sub-search'), el);
  const subSort = document.getElementById('sub-sort');
  if (subSort) subSort.addEventListener('change', () => { state.subSort = subSort.value; renderShell(); });
  const subExc = document.getElementById('sub-exceeded-only');
  if (subExc) subExc.addEventListener('change', () => { state.subExceededOnly = subExc.checked; renderShell(); });
  if (!subs) return;
  el.querySelectorAll('[data-reset-traffic]').forEach((b) => b.addEventListener('click', async () => {
    const s = subs.find((x) => sameId(x.id, b.dataset.resetTraffic));
    if (!(await confirmModal(
      t('traffic_reset_confirm').replace('{x}', s ? s.username : b.dataset.resetTraffic),
      t('traffic_reset'), t('traffic_reset')))) return;
    await withBusy(b, async () => {
      try {
        await api('/api/v1/subscribers/' + encodeURIComponent(b.dataset.resetTraffic) + '/traffic/reset',
          { method: 'POST', body: {} });
        toast(t('traffic_reset_done'), 'success'); renderShell();
      } catch (e) { toastErr(e); }
    });
  }));
  el.querySelectorAll('[data-sub-enabled]').forEach((c) => c.addEventListener('change', () => {
    const wanted = c.checked;
    withBusy(c, async () => {
      try {
        await api('/api/v1/subscribers/' + encodeURIComponent(c.dataset.subEnabled),
          { method: 'PUT', body: { enabled: wanted } });
        toast(t('saved'), 'success');
      } catch (e) { c.checked = !wanted; toastErr(e); }
    });
  }));
  el.querySelectorAll('[data-del-ip]').forEach((b) => b.addEventListener('click', async () => {
    const parts = b.dataset.delIp.split('|');
    if (b.disabled) return;
    if (!(await confirmDelete(parts[1]))) return;
    b.disabled = true;
    try {
      await api('/api/v1/subscribers/' + encodeURIComponent(parts[0]) + '/ips/' + encodeURIComponent(parts[1]),
        { method: 'DELETE' });
      toast(t('deleted'), 'success'); renderShell();
    } catch (e) { b.disabled = false; toastErr(e); }
  }));
  el.querySelectorAll('[data-policy]').forEach((b) => b.addEventListener('click', () => {
    const s = subs.find((x) => sameId(x.id, b.dataset.policy));
    if (s) policyModal(s);
  }));
  el.querySelectorAll('[data-reset-pw]').forEach((b) => b.addEventListener('click', async () => {
    const s = subs.find((x) => sameId(x.id, b.dataset.resetPw));
    const v = await formModal({
      title: t('reset_password') + ' — ' + (s ? s.username : ''),
      fields: [{ name: 'password', label: t('password'), type: 'password', required: true, ltr: true, autocomplete: 'new-password', full: true }],
    });
    if (!v) return;
    try {
      await api('/api/v1/subscribers/' + encodeURIComponent(b.dataset.resetPw) + '/reset-password',
        { method: 'POST', body: { password: v.password } });
      toast(t('saved'), 'success');
    } catch (e) { toastErr(e); }
  }));
  wireRowActions(el,
    (id) => subscriberModal(subs.find((x) => sameId(x.id, id))),
    async (id) => {
      const s = subs.find((x) => sameId(x.id, id));
      if (!(await confirmDelete(s ? s.username : id))) return;
      try {
        await api('/api/v1/subscribers/' + encodeURIComponent(id), { method: 'DELETE' });
        toast(t('deleted'), 'success'); renderShell();
      } catch (e) { toastErr(e); }
    });
};


/* ============================== DNS rewrites ============================== */
async function rewriteModal(r) {
  const v = await formModal({
    title: r ? t('rewrite_edit') : t('rewrite_new'),
    submitLabel: r ? t('save') : t('create'),
    intro: '<p class="small muted" style="margin:0 0 1rem">' + esc(t('rewrite_explain')) + '</p>',
    fields: [
      { name: 'domain', label: t('domain'), required: true, ltr: true, value: r ? r.domain : '', placeholder: 'example.com' },
      { name: 'type', label: t('type'), type: 'select', required: true, value: r ? (r.qtype || r.type || 'A') : 'A',
        options: ['A', 'AAAA', 'CNAME'].map((x) => ({ value: x, label: x })) },
      { name: 'answer', label: t('rewrite_answer'), required: true, ltr: true, help: 'rewrite_answer',
        value: r ? r.answer : '', placeholder: '203.0.113.10' },
      { name: 'note', label: t('note') + ' (' + t('optional') + ')', full: true, value: r ? (r.note || '') : '' },
      { name: 'enabled', label: t('enabled'), type: 'checkbox', value: r ? r.enabled !== false : true, full: true },
    ],
  });
  if (!v) return;
  const body = { domain: v.domain.trim().toLowerCase(), qtype: v.type, answer: v.answer.trim(),
    note: v.note || null, enabled: !!v.enabled };
  try {
    if (r) await api('/api/v1/rewrites/' + encodeURIComponent(r.id), { method: 'PUT', body });
    else await api('/api/v1/rewrites', { method: 'POST', body });
    toast(r ? t('updated') : t('created'), 'success'); renderShell();
  } catch (e) { toastErr(e); }
}
VIEWS.rewrites = async (el) => {
  let rows;
  try { rows = items(await api('/api/v1/rewrites')); }
  catch (e) { return viewError(el, e); }
  el.innerHTML =
    '<div class="card"><div class="card-head"><h2>' + esc(t('rewrites')) + help('rewrites') + '</h2><span class="spacer"></span>' +
    writeBtn('<button type="button" class="btn sm primary" id="rewrite-new">' + icon('plus') + esc(t('rewrite_new')) + '</button>') +
    '</div><p class="small muted">' + esc(t('rewrite_explain')) + '</p>' +
    '<div class="toolbar"><input class="input" id="rewrite-search" type="search" placeholder="' + esc(t('search')) + '"></div>' +
    (rows.length
      ? '<div class="table-wrap"><table><thead><tr>' +
        [t('domain'), t('type'), t('rewrite_answer'), t('enabled'), t('note'), '']
          .map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
        rows.map((r) =>
          '<tr data-search="' + esc(((r.domain || '') + ' ' + (r.answer || '') + ' ' + (r.note || '')).toLowerCase()) + '">' +
          '<td><span class="dom-cell">' + domainAvatar(r.domain) + '<b class="mono ltr">' + esc(r.domain) + '</b></span></td>' +
          '<td><span class="tag">' + esc(r.qtype || r.type || 'A') + '</span></td>' +
          '<td class="mono ltr">' + esc(r.answer) + '</td>' +
          '<td>' + switchHtml('data-rewrite-enabled="' + esc(r.id) + '"' + (canWrite() ? '' : ' disabled'), r.enabled !== false) + '</td>' +
          '<td>' + esc(r.note || '—') + '</td>' +
          '<td>' + actionBtns(r.id, r.domain) + '</td></tr>').join('') +
        '</tbody></table></div>'
      : emptyHtml(null, writeBtn('<button type="button" class="btn primary sm" id="rewrite-new2">' +
          icon('plus') + esc(t('rewrite_new')) + '</button>'))) + '</div>';
  filterTable(document.getElementById('rewrite-search'), el);
  ['rewrite-new', 'rewrite-new2'].forEach((id) => {
    const b = document.getElementById(id);
    if (b) b.addEventListener('click', () => rewriteModal(null));
  });
  el.querySelectorAll('[data-rewrite-enabled]').forEach((c) => c.addEventListener('change', () => {
    const wanted = c.checked;
    const r = rows.find((x) => sameId(x.id, c.dataset.rewriteEnabled));
    withBusy(c, async () => {
      try {
        await api('/api/v1/rewrites/' + encodeURIComponent(c.dataset.rewriteEnabled),
          { method: 'PUT', body: Object.assign({}, r, { enabled: wanted }) });
        toast(t('saved'), 'success');
      } catch (e) { c.checked = !wanted; toastErr(e); }
    });
  }));
  wireRowActions(el,
    (id) => rewriteModal(rows.find((x) => sameId(x.id, id))),
    async (id) => {
      const r = rows.find((x) => sameId(x.id, id));
      if (!(await confirmDelete(r ? r.domain : id))) return;
      try {
        await api('/api/v1/rewrites/' + encodeURIComponent(id), { method: 'DELETE' });
        toast(t('deleted'), 'success'); renderShell();
      } catch (e) { toastErr(e); }
    });
};

/* ============================== smart domains ============================== */
VIEWS.smart = async (el) => {
  let data = null;
  try { data = await api('/api/v1/smart'); } catch (e) { data = null; }
  if (!data) {
    if (state.softRefreshing) return viewError(el, new Error(t('api_unavailable')));
    el.innerHTML = '<div class="card">' + emptyHtml(t('api_unavailable')) + '</div>'; return;
  }
  const st = data.settings || {};
  const cats = data.categories || [];
  const custom = data.custom_domains || [];
  const stats = data.stats || {};
  const master = (key, labelKey, helpKey, warn) =>
    '<div class="master-row"><div class="master-main"><b>' + esc(t(labelKey)) + help(helpKey) + '</b>' +
    '<span class="small muted">' + esc(helpText(helpKey)) + '</span>' +
    (warn ? '<span class="small warn-text">' + esc(t(warn)) + '</span>' : '') + '</div>' +
    switchHtml('data-smart-master="' + key + '"' + (canWrite() ? '' : ' disabled'), !!st[key]) + '</div>';
  el.innerHTML =
    '<div class="card"><div class="card-head"><h2>' + esc(t('smart')) + help('smart') + '</h2></div>' +
    master('smartdns_enabled', 'smart_master', 'smartdns_enabled') +
    master('sni_proxy_enabled', 'sni_master', 'sni_proxy_enabled') +
    master('downloads_via_proxy', 'downloads_master', 'downloads_via_proxy', 'downloads_warn') +
    '</div>' +
    '<div class="section-title">' + icon('grid') + esc(t('smart_categories')) + help('smart_category') + '</div>' +
    (cats.length
      ? '<div class="grid cols-3">' + cats.map((c) =>
          '<div class="card cat-card"><div class="cat-head"><b>' +
          esc(state.lang === 'fa' ? (c.name_fa || c.name_en || c.key) : (c.name_en || c.name_fa || c.key)) + '</b>' +
          help('smart_category') + '<span class="spacer"></span>' +
          switchHtml('data-smart-cat="' + esc(c.key) + '"' + (canWrite() ? '' : ' disabled'), !!c.enabled) + '</div>' +
          '<div class="small muted">' + num(c.domain_count) + ' ' + esc(t('domain_count')) + '</div>' +
          ((c.sample_domains || []).length
            ? '<div class="chip-row" style="margin-top:.6rem">' + c.sample_domains.slice(0, 6).map((d) =>
                '<span class="ip-chip mono ltr">' + esc(d) + '</span>').join('') + '</div>'
            : '') + '</div>').join('') + '</div>'
      : '<div class="card">' + emptyHtml() + '</div>') +
    '<div class="card"><div class="card-head"><h2>' + esc(t('smart_custom')) + help('custom_smart_domain') + '</h2></div>' +
    (canWrite()
      ? '<form id="smart-add" class="inline-form"><input class="input mono" name="domain" dir="ltr" required placeholder="example.com">' +
        '<button type="submit" class="btn primary">' + icon('plus') + esc(t('add_smart_domain')) + '</button></form>'
      : '') +
    (custom.length
      ? '<div class="table-wrap" style="margin-top:1rem"><table><thead><tr><th>' + esc(t('domain')) + '</th><th>' +
        esc(t('enabled')) + '</th><th>' + esc(t('actions')) + '</th></tr></thead><tbody>' +
        custom.map((d) => '<tr><td class="mono ltr">' + esc(d.domain || d.name) + '</td>' +
          '<td>' + switchHtml('data-smart-domain="' + esc(d.id) + '"' + (canWrite() ? '' : ' disabled'), d.enabled !== false) + '</td>' +
          '<td>' + (canWrite()
            ? '<button type="button" class="icon-btn danger" data-del-smart="' + esc(d.id) + '" title="' + esc(t('delete')) + '">' + icon('trash') + '</button>'
            : '') + '</td></tr>').join('') +
        '</tbody></table></div>'
      : '<p class="muted small" style="margin-top:1rem">' + esc(t('empty')) + '</p>') +
    '</div>' +
    '<div class="card"><div class="card-head"><h2>' + esc(t('smart_traffic')) + help('sni_traffic') + '</h2></div>' +
    '<p class="small muted">' + esc(t('smart_traffic_desc')) + '</p>' +
    '<div class="stats" style="margin-bottom:1rem">' +
    '<div class="stat"><div class="label">' + icon('activity') + esc(t('sni_connections')) + help('sni_traffic') + '</div>' +
    '<div class="value">' + num(stats.sni_connections_24h) + '</div></div>' +
    '<div class="stat"><div class="label">' + icon('zap') + esc(t('sni_bytes')) + help('traffic') + '</div>' +
    '<div class="value">' + fmtBytes(stats.sni_bytes_24h) + '</div></div></div>' +
    '<h3 class="sub-head">' + esc(t('top_relayed')) + '</h3>' +
    rankList((stats.top_sni_domains || []).map((r) => ({ qname: r.domain || r.qname || r.name, count: r.count })), 'qname') +
    '</div>';
  const putSettings = async (c, body, wanted) => {
    await withBusy(c, async () => {
      try {
        await api('/api/v1/smart/settings', { method: 'PUT', body });
        toast(t('saved'), 'success');
      } catch (e) { c.checked = !wanted; toastErr(e); }
    });
  };
  el.querySelectorAll('[data-smart-master]').forEach((c) => c.addEventListener('change', () => {
    const body = {}; body[c.dataset.smartMaster] = c.checked;
    putSettings(c, body, c.checked);
  }));
  el.querySelectorAll('[data-smart-cat]').forEach((c) => c.addEventListener('change', () => {
    const catsBody = {}; catsBody[c.dataset.smartCat] = c.checked;
    putSettings(c, { categories: catsBody }, c.checked);
  }));
  const addForm = document.getElementById('smart-add');
  if (addForm) addForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!claimSubmit(addForm)) return;
    const domain = addForm.domain.value.trim().toLowerCase();
    if (!domain) return;
    try {
      await api('/api/v1/smart/domains', { method: 'POST', body: { domain, enabled: true } });
      toast(t('created'), 'success'); renderShell();
    } catch (err) { toastErr(err); }
  });
  el.querySelectorAll('[data-smart-domain]').forEach((c) => c.addEventListener('change', () => {
    const wanted = c.checked;
    withBusy(c, async () => {
      try {
        await api('/api/v1/smart/domains/' + encodeURIComponent(c.dataset.smartDomain),
          { method: 'PUT', body: { enabled: wanted } });
        toast(t('saved'), 'success');
      } catch (e) { c.checked = !wanted; toastErr(e); }
    });
  }));
  el.querySelectorAll('[data-del-smart]').forEach((b) => b.addEventListener('click', async () => {
    const d = custom.find((x) => sameId(x.id, b.dataset.delSmart));
    if (!(await confirmDelete(d ? (d.domain || d.name) : b.dataset.delSmart))) return;
    try {
      await api('/api/v1/smart/domains/' + encodeURIComponent(b.dataset.delSmart), { method: 'DELETE' });
      toast(t('deleted'), 'success'); renderShell();
    } catch (e) { toastErr(e); }
  }));
};



/* ============================== v0.7: alerts, sessions, bulk, analytics+ ============================== */
/* Defensive normalizers: the v0.7 backend contract may vary in field names
   and envelope shapes; everything below tolerates missing/empty data. */
function asList(data, keys) {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== 'object') return [];
  const ks = keys || ['items', 'results', 'data', 'list'];
  for (const k of ks) if (Array.isArray(data[k])) return data[k];
  return [];
}
function pickField(o, keys) {
  if (!o || typeof o !== 'object') return null;
  for (const k of keys) if (o[k] != null && o[k] !== '') return o[k];
  return null;
}
function safeNum(v, dflt) {
  const n = Number(v);
  return isFinite(n) ? n : (dflt == null ? 0 : dflt);
}
function textOf(v) {
  if (v == null) return '';
  if (typeof v === 'object') return textOf(v.message || v.title || v.text || v.name || '');
  return String(v);
}
function relTime(v) {
  if (!v) return '—';
  const d = new Date(typeof v === 'number' && v < 1e12 ? v * 1000 : v);
  if (isNaN(d)) return esc(textOf(v));
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins >= 0 && mins < 1) return state.lang === 'fa' ? 'همین حالا' : 'just now';
  if (mins >= 1 && mins < 60) return num(mins) + (state.lang === 'fa' ? ' دقیقه پیش' : ' min ago');
  const hrs = Math.floor(mins / 60);
  if (hrs >= 1 && hrs < 24) return num(hrs) + (state.lang === 'fa' ? ' ساعت پیش' : ' h ago');
  const days = Math.floor(hrs / 24);
  if (days >= 1 && days < 30) return num(days) + (state.lang === 'fa' ? ' روز پیش' : ' d ago');
  return fmtDate(v);
}

/* ---- alerts center ---- */
function alertNorm(a) {
  a = (a && typeof a === 'object') ? a : { message: textOf(a) };
  let read = pickField(a, ['read', 'is_read', 'seen', 'is_seen']);
  if (read == null && a.unread != null) read = !a.unread;
  return {
    id: pickField(a, ['id', 'alert_id']),
    kind: textOf(pickField(a, ['kind', 'type', 'category', 'level', 'severity']) || 'info'),
    message: textOf(pickField(a, ['message', 'title', 'text', 'detail', 'details', 'body'])),
    created_at: pickField(a, ['created_at', 'ts', 'time', 'timestamp', 'created', 'at']),
    read: !!read,
  };
}
function unreadCountOf(v) {
  if (Array.isArray(v)) return v.filter((a) => !alertNorm(a).read).length;
  if (v && typeof v === 'object') {
    const n = pickField(v, ['unread', 'unread_count', 'count', 'total']);
    if (n != null) return Math.max(0, safeNum(n));
    return asList(v, ['alerts', 'items']).filter((a) => !alertNorm(a).read).length;
  }
  return Math.max(0, safeNum(v));
}
function alertKindLabel(kind) {
  const k = String(kind || '').toLowerCase();
  const map = [
    [/quota|traffic/, 'alert_kind_quota'], [/expir/, 'alert_kind_expiry'],
    [/backup/, 'alert_kind_backup'], [/upstream|failover|helper/, 'alert_kind_upstream'],
    [/blocklist/, 'alert_kind_blocklist'], [/secur|login|auth/, 'alert_kind_security'],
    [/update|version/, 'alert_kind_update'], [/error|fail|down|critical/, 'alert_kind_error'],
    [/warn/, 'alert_kind_warning'], [/info|notice/, 'alert_kind_info'],
  ];
  for (const pair of map) if (pair[0].test(k)) return t(pair[1]);
  return k ? k.replace(/[_-]+/g, ' ') : t('alert_kind_info');
}
function alertKindClass(kind) {
  const k = String(kind || '').toLowerCase();
  if (/error|fail|down|critical|quota/.test(k)) return 'bad';
  if (/warn|expir|upstream|blocklist/.test(k)) return 'warn';
  if (/backup|update|info|notice|ok|success/.test(k)) return 'ok';
  return 'info';
}
function alertsWrapHtml() {
  const n = state.alerts.unread;
  return '<div class="alerts-wrap" id="alerts-wrap">' +
    '<button type="button" class="icon-btn alerts-btn" id="alerts-btn" aria-haspopup="true" ' +
    'aria-expanded="' + (state.alerts.open ? 'true' : 'false') + '" title="' + esc(t('alerts')) +
    '" aria-label="' + esc(t('alerts')) + (n ? ' — ' + esc(t('alerts_unread').replace('{x}', num(n))) : '') + '">' +
    icon('bell') +
    '<span class="alerts-badge" id="alerts-badge"' + (n > 0 ? '' : ' hidden') + '>' +
    esc(n > 99 ? '99+' : num(n)) + '</span></button>' +
    '<div class="alerts-panel" id="alerts-panel" role="menu"' + (state.alerts.open ? '' : ' hidden') + '></div></div>';
}
function renderAlertsPanel() {
  const panel = document.getElementById('alerts-panel');
  if (!panel) return;
  const st = state.alerts;
  panel.hidden = !st.open;
  const btn = document.getElementById('alerts-btn');
  if (btn) btn.setAttribute('aria-expanded', st.open ? 'true' : 'false');
  if (!st.open) return;
  const list = st.items;
  let body;
  if (list == null) {
    body = '<div class="alerts-empty"><div class="skeleton sk-alert"></div><div class="skeleton sk-alert"></div></div>';
  } else if (!list.length) {
    body = '<div class="empty alerts-empty">' + icon('bell') + '<div>' + esc(t('alerts_empty')) + '</div></div>';
  } else {
    body = '<div class="alerts-list" data-preserve-scroll>' + list.map((a) =>
      '<div class="alert-item' + (a.read ? '' : ' unread') + '">' +
      '<span class="alert-ic ' + alertKindClass(a.kind) + '">' + icon('alert') + '</span>' +
      '<span class="alert-main"><span class="alert-top"><span class="badge ' + alertKindClass(a.kind) +
      ' plain">' + esc(alertKindLabel(a.kind)) + '</span>' +
      '<span class="alert-time" title="' + esc(fmtDate(a.created_at)) + '">' + relTime(a.created_at) + '</span></span>' +
      '<span class="alert-msg">' + esc(a.message || '—') + '</span></span>' +
      (!a.read && canWrite() && a.id != null
        ? '<button type="button" class="icon-btn sm alert-read" data-alert-read="' + esc(a.id) +
          '" title="' + esc(t('mark_read')) + '" aria-label="' + esc(t('mark_read')) + '">' + icon('check') + '</button>'
        : '') +
      '</div>').join('') + '</div>';
  }
  panel.innerHTML =
    '<span class="alerts-head"><b>' + icon('bell') + esc(t('alerts')) + help('alerts') + '</b>' +
    (st.unread > 0 ? '<span class="badge warn plain">' + esc(num(st.unread)) + '</span>' : '') +
    '<span class="spacer"></span>' +
    (canWrite() && st.unread > 0
      ? '<button type="button" class="btn sm ghost" id="alerts-read-all">' + icon('check') + esc(t('mark_all_read')) + '</button>'
      : '') + '</span>' + body;
  panel.querySelectorAll('[data-alert-read]').forEach((b) =>
    b.addEventListener('click', () => withBusy(b, () => markAlertRead(b.dataset.alertRead))));
  const all = panel.querySelector('#alerts-read-all');
  if (all) all.addEventListener('click', () => withBusy(all, markAllAlertsRead));
}
function updateAlertsBadge(pulse) {
  const badge = document.getElementById('alerts-badge');
  if (!badge) return;
  const n = state.alerts.unread;
  badge.hidden = !(n > 0);
  badge.textContent = n > 99 ? '99+' : num(n);
  if (pulse && n > 0) {
    badge.classList.remove('pulse');
    void badge.offsetWidth;
    badge.classList.add('pulse');
  }
}
function setAlertsUnread(n) {
  const prev = state.alerts.unread;
  state.alerts.unread = Math.max(0, safeNum(n));
  updateAlertsBadge(state.alerts.unread > prev);
}
async function refreshAlerts(force) {
  const st = state.alerts;
  if (!state.user || st.loading || document.hidden) return;
  if (!force && Date.now() - st.lastFetch < 6000) return;
  st.loading = true;
  const prevFail = state.softHadFailure;
  try {
    const data = await api('/api/v1/alerts?limit=30');
    st.available = true;
    st.items = asList(data, ['alerts', 'items', 'results', 'data']).map(alertNorm);
    const serverUnread = (data && !Array.isArray(data))
      ? pickField(data, ['unread', 'unread_count', 'unread_alerts']) : null;
    setAlertsUnread(serverUnread != null ? serverUnread
      : st.items.filter((a) => !a.read).length);
    st.lastFetch = Date.now();
    renderAlertsPanel();
  } catch (e) {
    /* endpoint may not exist yet on older backends: stay quiet, keep badge */
    st.available = false;
    state.softHadFailure = prevFail; /* optional endpoint: never flag the panel offline */
    if (st.items == null) st.items = [];
    st.lastFetch = Date.now();
    renderAlertsPanel();
  } finally { st.loading = false; }
}
function openAlerts() {
  if (!document.getElementById('alerts-btn')) return;
  state.alerts.open = true;
  renderAlertsPanel();
  refreshAlerts(true);
}
function closeAlerts() {
  if (!state.alerts.open) return;
  state.alerts.open = false;
  renderAlertsPanel();
}
function wireAlerts() {
  const btn = document.getElementById('alerts-btn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    if (state.alerts.open) closeAlerts(); else openAlerts();
  });
  renderAlertsPanel();
  updateAlertsBadge(false);
}
document.addEventListener('click', (e) => {
  if (!state.alerts.open) return;
  if (e.target.closest && e.target.closest('#alerts-wrap')) return;
  closeAlerts();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeAlerts();
});
async function markAlertRead(id) {
  const st = state.alerts;
  const item = (st.items || []).find((a) => sameId(a.id, id));
  if (item && !item.read) { item.read = true; setAlertsUnread(st.unread - 1); renderAlertsPanel(); }
  try {
    await api('/api/v1/alerts/' + encodeURIComponent(id) + '/read', { method: 'POST', body: {} });
  } catch (e) { toastErr(e); refreshAlerts(true); }
}
async function markAllAlertsRead() {
  const st = state.alerts;
  (st.items || []).forEach((a) => { a.read = true; });
  setAlertsUnread(0);
  renderAlertsPanel();
  try {
    await api('/api/v1/alerts/read-all', { method: 'POST', body: {} });
  } catch (e) { toastErr(e); refreshAlerts(true); }
}

/* ---- expiring subscribers (dashboard) ---- */
function expiryDaysLeft(s) {
  const dl = pickField(s, ['days_left', 'expires_in_days', 'days_remaining']);
  if (dl != null && isFinite(Number(dl))) return Math.round(Number(dl));
  const v = pickField(s, ['expires_at', 'expires', 'expiry', 'expire_at', 'ends_at']);
  if (!v) return null;
  const d = new Date(typeof v === 'number' && v < 1e12 ? v * 1000 : v);
  if (isNaN(d)) return null;
  return Math.ceil((d.getTime() - Date.now()) / 86400000);
}
function expiringInfo(dash, subs) {
  dash = dash || {};
  let raw = dash.expiring_subscribers;
  if (raw == null) raw = dash.expiring;
  if (raw == null && dash.totals) raw = dash.totals.expiring_subscribers;
  const computed = (subs || []).map((s) => ({
    username: textOf(pickField(s, ['username', 'name'])),
    expires: pickField(s, ['expires_at', 'expires']),
    daysLeft: expiryDaysLeft(s),
  })).filter((x) => x.daysLeft != null && x.daysLeft <= 7 && x.daysLeft >= -30)
    .sort((a, b) => a.daysLeft - b.daysLeft);
  if (Array.isArray(raw)) {
    const list = raw.map((s) => (s && typeof s === 'object') ? {
      username: textOf(pickField(s, ['username', 'name'])),
      expires: pickField(s, ['expires_at', 'expires', 'expiry']),
      daysLeft: expiryDaysLeft(s),
    } : { username: textOf(s), expires: null, daysLeft: null })
      .sort((a, b) => (a.daysLeft == null ? 99 : a.daysLeft) - (b.daysLeft == null ? 99 : b.daysLeft));
    return { list, count: list.length };
  }
  if (raw && typeof raw === 'object') {
    const list = asList(raw, ['items', 'list', 'subscribers']);
    if (list.length) return expiringInfo({ expiring_subscribers: list }, subs);
    const c = pickField(raw, ['count', 'total']);
    if (c != null) return { list: computed, count: Math.max(0, safeNum(c)) };
  }
  if (raw != null && isFinite(Number(raw))) {
    return { list: computed, count: Math.max(0, safeNum(raw)) };
  }
  return { list: computed, count: computed.length };
}
function expiringCardHtml(info) {
  if (!info || !info.count) return '';
  const rows = (info.list || []).slice(0, 6);
  return '<div class="card expiring-card"><div class="card-head"><h2>' + icon('calendar') +
    esc(t('expiring_soon')) + help('expiring_soon') + '</h2>' +
    '<span class="badge warn plain">' + esc(num(info.count)) + '</span><span class="spacer"></span>' +
    '<button type="button" class="btn sm" data-quick="subscribers">' + esc(t('view_subscribers')) + '</button></div>' +
    (rows.length
      ? '<div class="expiring-list">' + rows.map((r) => {
          const dl = r.daysLeft;
          const badge = dl == null ? ''
            : dl < 0 ? '<span class="badge bad">' + esc(t('expired')) + '</span>'
            : dl === 0 ? '<span class="badge bad">' + esc(t('expires_today')) + '</span>'
            : '<span class="badge ' + (dl <= 2 ? 'bad' : 'warn') + '">' +
              esc(t('days_left').replace('{x}', num(dl))) + '</span>';
          return '<div class="expiring-row">' + domainAvatar(r.username || '?') +
            '<span class="mono ltr expiring-name">' + esc(r.username || '—') + '</span>' +
            (r.expires ? '<span class="muted small nowrap">' + fmtDate(r.expires) + '</span>' : '') +
            '<span class="spacer"></span>' + badge + '</div>';
        }).join('') + '</div>'
      : '<p class="small muted" style="margin:0">' +
        esc(t('expiring_count').replace('{x}', num(info.count))) + '</p>') + '</div>';
}

/* ---- sessions (security page) ---- */
function sessionNorm(s) {
  s = (s && typeof s === 'object') ? s : {};
  return {
    id: pickField(s, ['id', 'session_id', 'token_id']),
    username: textOf(pickField(s, ['username', 'user', 'name', 'admin'])),
    ip: textOf(pickField(s, ['ip', 'ip_address', 'remote_addr', 'client_ip', 'address'])),
    ua: textOf(pickField(s, ['user_agent', 'ua', 'device', 'browser', 'agent'])),
    created_at: pickField(s, ['created_at', 'created', 'login_at', 'signed_in_at', 'started_at', 'ts']),
    last_seen: pickField(s, ['last_seen', 'last_seen_at', 'last_active', 'last_activity', 'updated_at', 'seen_at']),
    current: !!(s.current || s.is_current || s.this_session || s.self || s.is_self),
  };
}
function sessionsList(data) {
  return asList(data, ['sessions', 'items', 'results', 'data']).map(sessionNorm);
}
function sessionsCardHtml(data) {
  const head = '<div class="card"><div class="card-head"><h2>' + icon('monitor') + esc(t('sessions')) +
    help('sessions') + '</h2></div>';
  if (data == null) return head + emptyHtml(t('api_unavailable')) + '</div>';
  const rows = sessionsList(data);
  if (!rows.length) return head + emptyHtml(t('sessions_empty')) + '</div>';
  return head + '<div class="table-wrap"><table><thead><tr>' +
    [t('username'), t('ip'), t('device_browser'), t('signed_in_at'), t('last_seen'), t('status'), '']
      .map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' +
    rows.map((s) => '<tr' + (s.current ? ' class="session-current"' : '') + '>' +
      '<td><span class="dom-cell">' + domainAvatar(s.username || '?') +
      '<b class="mono ltr">' + esc(s.username || '—') + '</b></span></td>' +
      '<td class="mono ltr nowrap">' + esc(s.ip || '—') + '</td>' +
      '<td class="ua-cell" title="' + esc(s.ua) + '">' + esc(s.ua || '—') + '</td>' +
      '<td class="nowrap">' + fmtDate(s.created_at) + '</td>' +
      '<td class="nowrap">' + (s.last_seen ? relTime(s.last_seen) : '—') + '</td>' +
      '<td>' + (s.current ? '<span class="badge ok">' + esc(t('session_current')) + '</span>' : '') + '</td>' +
      '<td>' + (canWrite() && s.id != null
        ? '<div class="row-actions"><button type="button" class="btn sm danger" data-revoke-session="' +
          esc(s.id) + '">' + icon('logout') + esc(t('session_revoke')) + '</button>' + help('session_revoke') + '</div>'
        : '') + '</td></tr>').join('') +
    '</tbody></table></div></div>';
}
function wireSessions(el, data) {
  const rows = sessionsList(data);
  el.querySelectorAll('[data-revoke-session]').forEach((b) =>
    b.addEventListener('click', async () => {
      const s = rows.find((x) => sameId(x.id, b.dataset.revokeSession));
      const ok = await confirmModal(
        s && s.current ? t('session_revoke_current_confirm')
          : t('session_revoke_confirm').replace('{x}', (s && (s.username || s.ip)) || b.dataset.revokeSession),
        t('session_revoke'), t('session_revoke'));
      if (!ok) return;
      await withBusy(b, async () => {
        try {
          await api('/api/v1/sessions/' + encodeURIComponent(b.dataset.revokeSession), { method: 'DELETE' });
          toast(t('session_revoked'), 'success');
          if (s && s.current) {
            state.user = null; state.csrf = null; stopLiveLayer(); renderLogin();
          } else renderShell();
        } catch (e) { toastErr(e); }
      });
    }));
}

/* ---- bulk subscriber create ---- */
async function bulkSubscriberModal() {
  const v = await formModal({
    title: t('bulk_create'), submitLabel: t('create'), wide: true,
    intro: '<p class="small muted" style="margin:0 0 1rem">' + esc(t('bulk_hint')) + '</p>',
    fields: [
      { name: 'count', label: t('bulk_count'), type: 'number', ltr: true, min: 1, max: 100,
        required: true, value: 10, help: 'bulk_count' },
      { name: 'prefix', label: t('bulk_prefix'), ltr: true, value: 'user',
        hint: t('bulk_prefix_hint'), help: 'bulk_prefix', placeholder: 'user' },
      { name: 'expires_days', label: t('bulk_expires_days'), type: 'number', ltr: true, min: 0,
        value: 30, hint: t('bulk_expires_hint'), help: 'bulk_expires_days' },
      { name: 'max_ips', label: t('max_ips'), type: 'number', ltr: true, min: 1, value: 2 },
      { name: 'traffic_limit_gb', label: t('traffic_limit'), type: 'number', ltr: true, min: 0,
        step: 'any', inputmode: 'decimal', help: 'traffic_limit', hint: t('traffic_limit_hint'), value: 0 },
      { name: 'traffic_period_days', label: t('traffic_period'), type: 'select', help: 'traffic_period',
        value: 30, options: [7, 30, 90].map((d) => ({ value: d, label: t('period_days').replace('{x}', num(d)) })) },
      { name: 'note', label: t('note'), full: true, value: '' },
    ],
  });
  if (!v) return;
  const count = Math.floor(Number(v.count));
  if (!isFinite(count) || count < 1 || count > 100) { toast(t('required'), 'error'); return; }
  const expDays = v.expires_days === '' ? 0 : Math.floor(Number(v.expires_days));
  const body = {
    count,
    prefix: (v.prefix || 'user').trim() || 'user',
    expires_days: expDays > 0 ? expDays : null,
    max_ips: Math.max(1, Math.floor(Number(v.max_ips)) || 2),
    traffic_limit_gb: Math.max(0, Number(v.traffic_limit_gb) || 0),
    traffic_period_days: Number(v.traffic_period_days) || 30,
    note: v.note ? v.note : null,
  };
  let data;
  try {
    data = await api('/api/v1/subscribers/bulk', { method: 'POST', body });
  } catch (e) { toastErr(e); return; }
  const created = asList(data, ['created', 'subscribers', 'items', 'results', 'data'])
    .map((r) => (r && typeof r === 'object') ? {
      username: textOf(pickField(r, ['username', 'user', 'name'])),
      password: textOf(pickField(r, ['password', 'pass', 'secret'])),
    } : { username: textOf(r), password: '' })
    .filter((r) => r.username);
  await bulkResultsModal(created);
  renderShell();
}
async function bulkResultsModal(created) {
  const lines = created.map((r) => r.username + '\t' + r.password).join('\n');
  const html = modalHead(t('bulk_results')) + '<div class="modal-body">' +
    (created.length
      ? '<div class="warn-box">' + esc(t('bulk_warn')) + '</div>' +
        '<p class="small muted" style="margin-top:0">' +
        esc(t('bulk_created_count').replace('{x}', num(created.length))) + '</p>' +
        '<div class="table-wrap bulk-table" data-preserve-scroll><table><thead><tr><th>' +
        esc(t('username')) + '</th><th>' + esc(t('password')) + '</th><th></th></tr></thead><tbody>' +
        created.map((r, i) => '<tr><td class="mono ltr"><b>' + esc(r.username) + '</b></td>' +
          '<td class="mono ltr">' + esc(r.password || '—') + '</td>' +
          '<td><div class="row-actions"><button type="button" class="icon-btn" data-bulk-copy="' + i +
          '" title="' + esc(t('copy')) + '" aria-label="' + esc(t('copy')) + '">' + icon('copy') +
          '</button></div></td></tr>').join('') +
        '</tbody></table></div>'
      : emptyHtml(t('bulk_none'))) +
    '</div><div class="modal-foot">' +
    (created.length
      ? '<button type="button" class="btn" id="bulk-copy-all">' + icon('copy') + esc(t('copy_all')) + '</button>' + help('copy_all') +
        '<button type="button" class="btn" id="bulk-download">' + icon('download') + esc(t('download_txt')) + '</button>' + help('download_txt')
      : '') +
    '<button type="button" class="btn primary" data-modal-cancel>' + esc(t('close')) + '</button></div>';
  const promise = openModal(html, true);
  wireModalCancel();
  document.querySelectorAll('[data-bulk-copy]').forEach((b) =>
    b.addEventListener('click', () => {
      const r = created[Number(b.dataset.bulkCopy)];
      if (r) copyText(r.username + '\t' + r.password);
    }));
  const copyAll = document.getElementById('bulk-copy-all');
  if (copyAll) copyAll.addEventListener('click', () => copyText(lines));
  const dl = document.getElementById('bulk-download');
  if (dl) dl.addEventListener('click', () => {
    try {
      const blob = new Blob([lines + '\n'], { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'giksdns-users.txt';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => { try { URL.revokeObjectURL(a.href); } catch (e) { /* ignore */ } }, 4000);
      toast(t('download_started'), 'success');
    } catch (e) { toast(t('copy_failed'), 'error'); }
  });
  return promise;
}

/* ---- analytics extras: top domains / heatmap / cache / upstream history ---- */
async function fetchAnalyticsExtra() {
  const cached = state.anExtra;
  if (cached && Date.now() - cached.at < 20000) return cached;
  const prevFail = state.softHadFailure;
  const [top, heat, cache, upHist] = await Promise.all([
    fetchQuiet('/api/v1/analytics/top-domains'),
    fetchQuiet('/api/v1/analytics/heatmap'),
    fetchQuiet('/api/v1/system/cache'),
    fetchQuiet('/api/v1/upstreams/history'),
  ]);
  state.softHadFailure = prevFail; /* optional extras: never flag the panel offline */
  state.anExtra = { at: Date.now(), top, heat, cache, upHist };
  return state.anExtra;
}
function topDomainRows(data, fallback) {
  let rows = [];
  if (data && !Array.isArray(data) && typeof data === 'object' &&
      !asList(data, ['domains', 'top_domains', 'items', 'results', 'data']).length) {
    /* map shape: { "example.com": 123, ... } */
    rows = Object.keys(data)
      .filter((k) => isFinite(Number(data[k])))
      .map((k) => ({ domain: k, count: safeNum(data[k]) }));
  } else {
    rows = asList(data, ['domains', 'top_domains', 'items', 'results', 'data'])
      .map((r) => (r && typeof r === 'object') ? {
        domain: textOf(pickField(r, ['domain', 'qname', 'name', 'host', 'hostname'])),
        count: safeNum(pickField(r, ['count', 'queries', 'hits', 'total', 'value', 'n'])),
      } : { domain: textOf(r), count: 0 });
  }
  rows = rows.filter((r) => r.domain && r.count > 0)
    .sort((a, b) => b.count - a.count).slice(0, 10);
  if (!rows.length && fallback) return topDomainRows(fallback, null);
  return rows;
}
function topDomainsCard(data, fallback) {
  const rows = topDomainRows(data, fallback);
  const total = rows.reduce((a, r) => a + r.count, 0);
  const max = Math.max.apply(null, rows.map((r) => r.count).concat([1]));
  return '<div class="card"><div class="card-head"><h2>' + icon('chart') + esc(t('top_domains')) +
    help('top_domains') + '</h2></div>' +
    (rows.length
      ? '<div class="td-rows">' + rows.map((r, i) =>
          '<div class="td-row"><span class="rank-num">' + num(i + 1) + '</span>' +
          domainAvatar(r.domain) +
          '<span class="td-main"><span class="mono ltr td-name" title="' + esc(r.domain) + '">' +
          esc(r.domain) + '</span>' +
          '<span class="rank-track"><span class="rank-bar" style="display:block;width:' +
          Math.max(2, r.count / max * 100) + '%"></span></span></span>' +
          '<span class="td-val"><b>' + num(r.count) + '</b><span class="muted small">' +
          esc(t('share')) + ' ' + pct(total ? r.count / total : 0) + '</span></span></div>').join('') + '</div>'
      : emptyHtml(t('no_data'))) + '</div>';
}
function heatmapGrid(data) {
  const grid = Array.from({ length: 7 }, () => new Array(24).fill(0));
  let labels = null, any = false;
  const put = (d, h, v) => {
    d = Math.floor(Number(d)); h = Math.floor(Number(h));
    if (d >= 0 && d < 7 && h >= 0 && h < 24 && isFinite(Number(v))) {
      grid[d][h] = safeNum(v); if (Number(v) > 0) any = true;
    }
  };
  const matrix = Array.isArray(data) ? data
    : asList(data, ['heatmap', 'grid', 'matrix', 'data', 'days', 'rows', 'items']);
  if (data && !Array.isArray(data) && Array.isArray(data.day_labels)) labels = data.day_labels;
  if (data && !Array.isArray(data) && Array.isArray(data.labels)) labels = data.labels;
  matrix.forEach((row, di) => {
    if (Array.isArray(row)) { row.forEach((v, h) => put(di, h, v)); return; }
    if (!row || typeof row !== 'object') return;
    const hours = pickField(row, ['hours', 'values', 'counts', 'data']);
    if (Array.isArray(hours)) {
      const d = pickField(row, ['day', 'weekday', 'dow', 'day_index']);
      hours.forEach((v, h) => put(d != null ? d : di, h, v));
      return;
    }
    const d = pickField(row, ['day', 'weekday', 'dow', 'day_index']);
    const h = pickField(row, ['hour', 'h']);
    if (d != null && h != null) {
      put(d, h, pickField(row, ['count', 'queries', 'total', 'value', 'n']));
    }
  });
  return { grid, labels, any };
}
function heatmapCard(data) {
  const hm = heatmapGrid(data);
  const dayKeys = ['wd_mon', 'wd_tue', 'wd_wed', 'wd_thu', 'wd_fri', 'wd_sat', 'wd_sun'];
  const max = Math.max.apply(null, hm.grid.flat().concat([1]));
  const cell = (d, h) => {
    const v = hm.grid[d][h];
    const a = v > 0 ? (0.12 + 0.88 * Math.sqrt(v / max)).toFixed(2) : 0;
    const label = (hm.labels && hm.labels[d] ? textOf(hm.labels[d]) : t(dayKeys[d])) +
      ' ' + num(h) + ':00 — ' + t('queries') + ': ' + num(v);
    return '<span class="hm-cell" title="' + esc(label) + '" style="--hm-a:' + a + '"></span>';
  };
  return '<div class="card"><div class="card-head"><h2>' + icon('activity') + esc(t('heatmap')) +
    help('heatmap') + '</h2></div>' +
    (hm.any
      ? '<div class="hm-wrap"><div class="hm-grid" dir="ltr">' +
        '<span class="hm-corner"></span>' +
        Array.from({ length: 24 }, (_, h) =>
          '<span class="hm-hour">' + (h % 6 === 0 ? num(h) : '') + '</span>').join('') +
        hm.grid.map((row, d) =>
          '<span class="hm-day">' + esc(hm.labels && hm.labels[d] ? textOf(hm.labels[d]) : t(dayKeys[d])) + '</span>' +
          row.map((_, h) => cell(d, h)).join('')).join('') +
        '</div><div class="hm-legend"><span>' + esc(t('no_data')) + '</span>' +
        '<span class="hm-scale"></span><span>' + num(max) + '</span></div></div>'
      : emptyHtml(t('no_data'))) + '</div>';
}
function cacheNorm(data, sysCache) {
  const src = (data && typeof data === 'object' && Object.keys(data).length) ? data : (sysCache || {});
  const inner = (src.cache && typeof src.cache === 'object') ? src.cache : src;
  let rate = pickField(inner, ['hit_rate', 'hit_ratio', 'rate', 'hit_percent', 'hit_pct']);
  const hits = pickField(inner, ['hits', 'hit_count', 'cache_hits']);
  const misses = pickField(inner, ['misses', 'miss_count', 'cache_misses']);
  if (rate == null && hits != null && misses != null && (safeNum(hits) + safeNum(misses)) > 0) {
    rate = safeNum(hits) / (safeNum(hits) + safeNum(misses));
  }
  if (rate != null) { rate = safeNum(rate); if (rate > 1) rate /= 100; }
  return {
    rate,
    hits, misses,
    size: pickField(inner, ['size', 'entries', 'current_size', 'count', 'items']),
    max: pickField(inner, ['max_entries', 'capacity', 'max_size', 'limit']),
    evictions: pickField(inner, ['evictions', 'evicted', 'dropped']),
  };
}
function cacheCard(data, sys) {
  const c = cacheNorm(data, sys && sys.cache);
  const has = c.rate != null || c.hits != null || c.size != null;
  return '<div class="card"><div class="card-head"><h2>' + icon('zap') + esc(t('cache_stats')) +
    help('cache_stats') + '</h2></div>' +
    (has
      ? '<div class="gauge">' + gaugeHtml(c.rate == null ? 0 : c.rate, t('cache_hit')) +
        '<dl class="kv"><dt>' + esc(t('cache_hits')) + '</dt><dd>' + num(c.hits) + '</dd>' +
        '<dt>' + esc(t('cache_misses')) + '</dt><dd>' + num(c.misses) + '</dd>' +
        '<dt>' + esc(t('cache_entries')) + '</dt><dd>' + num(c.size) +
        (c.max != null ? ' <span class="muted">/ ' + num(c.max) + '</span>' : '') + '</dd>' +
        (c.evictions != null
          ? '<dt>' + esc(t('cache_evictions')) + '</dt><dd>' + num(c.evictions) + '</dd>' : '') +
        '</dl></div>' +
        (c.size != null && c.max != null && safeNum(c.max) > 0
          ? '<div class="lat-track" style="margin-top:.9rem"><div class="lat-fill" style="width:' +
            Math.max(0, Math.min(100, safeNum(c.size) / safeNum(c.max) * 100)) + '%"></div></div>'
          : '')
      : emptyHtml(t('no_data'))) + '</div>';
}
function upstreamSeries(data) {
  const point = (p) => {
    if (typeof p === 'number') return { ts: null, v: p };
    if (!p || typeof p !== 'object') return null;
    const v = pickField(p, ['latency_ms', 'avg_latency_ms', 'latency', 'ms', 'value', 'avg_ms', 'p95_ms']);
    if (v == null || !isFinite(Number(v))) return null;
    return { ts: pickField(p, ['ts', 'time', 'timestamp', 'hour', 'at', 'bucket']), v: safeNum(v) };
  };
  const toSeries = (name, arr) => ({
    name: textOf(name),
    points: (Array.isArray(arr) ? arr : []).map(point).filter(Boolean),
  });
  let series = [];
  if (Array.isArray(data)) {
    if (data.length && data[0] && typeof data[0] === 'object' &&
        (Array.isArray(data[0].points) || Array.isArray(data[0].history) || Array.isArray(data[0].series))) {
      series = data.map((u) => toSeries(
        pickField(u, ['ip', 'name', 'upstream', 'address']),
        u.points || u.history || u.series));
    } else {
      /* flat points, maybe tagged per upstream */
      const byName = {};
      data.forEach((p) => {
        const name = (p && typeof p === 'object')
          ? textOf(pickField(p, ['ip', 'upstream', 'name', 'address']) || '') : '';
        (byName[name] = byName[name] || []).push(p);
      });
      series = Object.keys(byName).map((n) => toSeries(n, byName[n]));
    }
  } else if (data && typeof data === 'object') {
    const list = asList(data, ['upstreams', 'series', 'history', 'points', 'items', 'data']);
    if (list.length && list[0] && typeof list[0] === 'object' &&
        (Array.isArray(list[0].points) || Array.isArray(list[0].history) || Array.isArray(list[0].series))) {
      series = list.map((u) => toSeries(
        pickField(u, ['ip', 'name', 'upstream', 'address']),
        u.points || u.history || u.series));
    } else if (list.length) {
      series = upstreamSeries(list);
    } else {
      series = Object.keys(data)
        .filter((k) => Array.isArray(data[k]))
        .map((k) => toSeries(k, data[k]));
    }
  }
  return series.filter((s) => s.points.length).slice(0, 4);
}
function upstreamHistoryCard(data) {
  const series = upstreamSeries(data);
  const head = '<div class="card"><div class="card-head"><h2>' + icon('server') +
    esc(t('upstream_history')) + help('upstream_history') + '</h2></div>';
  if (!series.length) return head + emptyHtml(t('no_data')) + '</div>';
  const colors = ['#5865f2', '#8b9bff', '#23a55a', '#f0b232'];
  const all = series.flatMap((s) => s.points.map((p) => p.v));
  const maxV = Math.max.apply(null, all.concat([1])) * 1.15;
  const minV = Math.min.apply(null, all);
  const W = 640, H = 190, padL = 8, padR = 8, padT = 12, padB = 22;
  const iw = W - padL - padR, ih = H - padT - padB;
  const line = (s, ci) => {
    const pts = s.points.map((p, i) => {
      const x = padL + (s.points.length === 1 ? iw / 2 : iw * i / (s.points.length - 1));
      const y = padT + ih - (p.v / maxV) * ih;
      return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
    const gid = 'uh' + ci + Math.random().toString(36).slice(2, 7);
    return (ci === 0
      ? '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="' + colors[0] + '" stop-opacity=".35"/>' +
        '<stop offset="1" stop-color="' + colors[0] + '" stop-opacity="0"/></linearGradient></defs>' +
        '<polygon points="' + padL + ',' + (padT + ih) + ' ' + pts + ' ' + (padL + iw) + ',' +
        (padT + ih) + '" fill="url(#' + gid + ')"/>'
      : '') +
      '<polyline points="' + pts + '" fill="none" stroke="' + colors[ci % colors.length] +
      '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>';
  };
  const first = series[0].points[0], lastP = series[0].points[series[0].points.length - 1];
  const timeLabel = (p) => {
    if (!p || p.ts == null) return '';
    const d = new Date(typeof p.ts === 'number' && p.ts < 1e12 ? p.ts * 1000 : p.ts);
    return isNaN(d) ? textOf(p.ts)
      : d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
  };
  return head +
    '<div class="uh-chart" dir="ltr"><svg viewBox="0 0 ' + W + ' ' + H +
    '" preserveAspectRatio="none" role="img" aria-label="' + esc(t('upstream_history')) + '">' +
    [0.25, 0.5, 0.75, 1].map((f) =>
      '<line x1="' + padL + '" x2="' + (padL + iw) + '" y1="' + (padT + ih * f) +
      '" y2="' + (padT + ih * f) + '" class="uh-grid"/>').join('') +
    series.map(line).join('') + '</svg>' +
    '<div class="uh-axis"><span>' + esc(timeLabel(first)) + '</span><span>' +
    esc(timeLabel(lastP)) + '</span></div></div>' +
    '<div class="legend">' + series.map((s, i) =>
      '<span><i style="background:' + colors[i % colors.length] + ';color:' + colors[i % colors.length] +
      '"></i><span class="mono ltr">' + esc(s.name || t('upstreams_nav')) + '</span> — <b>' +
      num(Math.round(s.points[s.points.length - 1].v)) + ' ms</b></span>').join('') + '</div>' +
    '<dl class="kv" style="margin-top:.8rem"><dt>' + esc(t('latency_min')) + '</dt><dd>' +
    num(Math.round(minV)) + ' ms</dd><dt>' + esc(t('avg_latency')) + '</dt><dd>' +
    num(Math.round(all.reduce((a, b) => a + b, 0) / all.length)) + ' ms</dd>' +
    '<dt>' + esc(t('latency_max')) + '</dt><dd>' + num(Math.round(Math.max.apply(null, all))) +
    ' ms</dd></dl></div>';
}
function analyticsExtraHtml(extra, an, sys) {
  extra = extra || {};
  return '<div class="grid cols-2">' + topDomainsCard(extra.top, an && an.top_domains) +
    cacheCard(extra.cache, sys) + '</div>' +
    '<div class="grid cols-32">' + heatmapCard(extra.heat) +
    upstreamHistoryCard(extra.upHist) + '</div>';
}

/* ---- auto-backup (tools / backup page) ---- */
function autoBackupList(data) {
  return asList(data, ['backups', 'items', 'files', 'results', 'data']).map((b) => {
    if (typeof b === 'string') return { name: b, size: null, created_at: null };
    b = (b && typeof b === 'object') ? b : {};
    return {
      name: textOf(pickField(b, ['name', 'filename', 'file', 'path'])),
      size: pickField(b, ['size', 'size_bytes', 'bytes']),
      created_at: pickField(b, ['created_at', 'modified', 'mtime', 'time', 'ts', 'created']),
    };
  }).filter((b) => b.name);
}
function autoBackupCardHtml(data, settings) {
  settings = settings || {};
  const hours = settings.auto_backup_hours != null ? settings.auto_backup_hours
    : (data && !Array.isArray(data) ? pickField(data, ['auto_backup_hours', 'interval_hours', 'hours']) : null);
  const keep = settings.auto_backup_keep != null ? settings.auto_backup_keep
    : (data && !Array.isArray(data) ? pickField(data, ['auto_backup_keep', 'keep']) : null);
  const rows = autoBackupList(data);
  return '<div class="card"><div class="card-head"><h2>' + icon('refresh') + esc(t('auto_backup')) +
    help('auto_backup') + '</h2><span class="sub">' + esc(t('auto_backup_hint')) + '</span></div>' +
    '<form id="auto-backup-form"><div class="form-grid">' +
    fieldHtml({ name: 'auto_backup_hours', label: t('auto_backup_hours'), type: 'number', ltr: true,
      min: 0, help: 'auto_backup_hours', value: hours != null ? hours : '' }) +
    fieldHtml({ name: 'auto_backup_keep', label: t('auto_backup_keep'), type: 'number', ltr: true,
      min: 0, help: 'auto_backup_keep', value: keep != null ? keep : '' }) +
    '</div><div class="toolbar" style="margin-bottom:0">' +
    '<button type="submit" class="btn primary">' + icon('check') + esc(t('save')) + '</button>' +
    '<button type="button" class="btn" id="auto-backup-run">' + icon('download') +
    esc(t('auto_backup_run')) + '</button></div></form>' +
    '<h3 class="sub-head">' + esc(t('auto_backup_list')) + '</h3>' +
    (data == null ? emptyHtml(t('api_unavailable'))
      : !rows.length ? emptyHtml(t('auto_backup_empty'))
      : '<div class="table-wrap"><table><thead><tr><th>' + esc(t('backup_file')) + '</th><th>' +
        esc(t('created_at')) + '</th><th>' + esc(t('backup_size')) + '</th><th></th></tr></thead><tbody>' +
        rows.map((b) => '<tr><td class="mono ltr">' + esc(b.name) + '</td>' +
          '<td class="nowrap">' + fmtDate(b.created_at) + '</td>' +
          '<td class="nowrap">' + (b.size != null ? fmtBytes(b.size) : '—') + '</td>' +
          '<td><div class="row-actions"><button type="button" class="btn sm" data-auto-dl="' +
          esc(b.name) + '">' + icon('download') + esc(t('download')) + '</button></div></td></tr>').join('') +
        '</tbody></table></div>') + '</div>';
}
function wireAutoBackup(el, settings) {
  const form = document.getElementById('auto-backup-form');
  if (form) form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!claimSubmit(form)) return;
    let base = settings;
    if (!base) base = await fetchQuiet('/api/v1/settings');
    if (!base) { toast(t('network_error'), 'error'); return; }
    try {
      await api('/api/v1/settings', { method: 'PUT', body: Object.assign({}, base, {
        auto_backup_hours: optNum(form.elements.namedItem('auto_backup_hours').value),
        auto_backup_keep: optNum(form.elements.namedItem('auto_backup_keep').value),
      }) });
      toast(t('saved'), 'success'); renderShell();
    } catch (err) { toastErr(err); }
  });
  const run = document.getElementById('auto-backup-run');
  if (run) run.addEventListener('click', () => withBusy(run, async () => {
    try {
      await api('/api/v1/backup/auto/run', { method: 'POST', body: {} });
      toast(t('auto_backup_done'), 'success'); renderShell();
    } catch (err) { toastErr(err); }
  }));
  el.querySelectorAll('[data-auto-dl]').forEach((b) =>
    b.addEventListener('click', () => withBusy(b, () =>
      download('/api/v1/backup/auto/' + encodeURIComponent(b.dataset.autoDl), b.dataset.autoDl)
        .catch(toastErr))));
}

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
