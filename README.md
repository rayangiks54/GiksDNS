# GiksDNS

سرور DNS خودت روی یه سرور لینوکسی، با یه پنل وب برای مدیریتش.

اولش برای گیمینگ ساختمش؛ می‌خواستم یه DNS داشته باشم که خودم کنترلش کنم،
بعضی ترافیک‌ها رو از سرور خودم رد کنه و فقط آدم‌هایی که می‌شناسم بتونن ازش
استفاده کنن. بعد کم‌کم چیزای دیگه هم بهش اضافه شد: بلاک تبلیغات، لاگ زنده،
پورتال برای کاربرا، سرور بازی، سقف حجم برای هر کاربر و بقیه. الان نسخه
0.7.0 ـه و هنوز دارم روش کار می‌کنم.

> English version is further down.

## نصب

روی یه سرور Ubuntu یا Debian که دسترسی root داری:

```bash
curl -fsSL https://raw.githubusercontent.com/rayangiks54/GiksDNS/main/install.sh | sudo bash
```

نصاب خودش Docker رو نصب می‌کنه (اگه نباشه)، پروژه رو می‌ذاره توی `/opt/giksdns`
و چند تا سؤال می‌پرسه: دامنه پنل، ایمیل برای Let's Encrypt (اختیاری) و یوزر و
پسورد ادمین. دامنه رو می‌تونی خالی بذاری؛ اون‌وقت پنل موقتاً با HTTP روی آی‌پی
سرور بالا میاد. ولی برای استفاده واقعی دامنه بذار، چون گواهی HTTPS خودکار
صادر و تمدید می‌شه و DoH و DoT هم با همون گواهی کار می‌کنن.

قبل از نصب اینا رو چک کن:

- رکورد A دامنه پنل به آی‌پی سرور اشاره کنه، وگرنه گواهی صادر نمی‌شه.
- پورت‌های زیر توی فایروال سرور و پنل ارائه‌دهنده باز باشن:

| پورت | برای چی |
|---|---|
| `53/udp` و `53/tcp` | خود DNS |
| `80/tcp` و `443/tcp` | پنل، صدور گواهی و رله SmartDNS |
| `853/tcp` | DNS-over-TLS |

اگه نصاب رو دوباره اجرا کنی، تنظیمات و داده‌هات می‌مونه و فقط آپدیت می‌شه.
`.env` دست نمی‌خوره، مگر اینکه خودت `--force` بدی.

نصب بدون سؤال و جواب هم می‌شه:

```bash
PANEL_DOMAIN=panel.example.com ACME_EMAIL=you@example.com \
ADMIN_USERNAME=admin ADMIN_PASSWORD='یه-پسورد-درست‌وحسابی' \
  sudo -E bash -c "$(curl -fsSL https://raw.githubusercontent.com/rayangiks54/GiksDNS/main/install.sh)"
```

## اولین ورود

بعد از نصب، آدرس پنل رو باز کن (همون دامنه‌ای که دادی) و با یوزر و پسورد ادمین
وارد شو. چند تا کار که همون اول پیشنهاد می‌کنم:

1. احراز هویت دومرحله‌ای رو از پروفایلت روشن کن.
2. اگه نمی‌خوای DNSت عمومی باشه، اول یه کاربر بساز و آی‌پی خودت رو ثبت کن،
   بعد حالت وایت‌لیست رو روشن کن. ترتیبش مهمه؛ وگرنه خودت هم بیرون می‌مونی.
3. یه بکاپ از پنل بگیر و یه جای امن نگهش دار.

آدرس‌هایی که به کاربرا می‌دی اینان: آی‌پی سرور برای DNS معمولی،
`https://دامنه‌پنل/dns-query` برای DoH و `دامنه‌پنل:853` برای DoT.
کاربرا خودشون از پورتال (`/portal`) وارد می‌شن، آی‌پی‌شون رو با یه کلیک ثبت
می‌کنن و آموزش اتصال برای ویندوز و موبایل و کنسول رو هم همون‌جا می‌بینن.

## دستور `giksdns` توی ترمینال

از نسخه 0.5.0 روی خود سرور هم یه منوی ترمینالی هست. کافیه بزنی:

```bash
sudo giksdns
```

یه منوی ساده باز می‌شه که از توش می‌تونی وضعیت سرویس‌ها رو ببینی، یوزر و
پسورد ادمین رو عوض کنی، کاربر بسازی و سقف حجمش رو بذاری یا مصرفش رو صفر
کنی، سرویس‌ها رو ری‌استارت کنی، لاگ‌ها رو ببینی، آپدیت کنی و بکاپ بگیری.
برای وقتی خوبه که پسورد پنل رو یادت رفته یا پنل بالا نمیاد و نمی‌خوای
درگیر دستورهای داکر بشی.

یه نکته: منوی ترمینال و همه خروجی‌های سمت سرور (نصاب، آپدیت، بنر ورود SSH)
از نسخه 0.6.0 کاملاً انگلیسی‌ان. دلیلش ساده‌ست: متن فارسی توی بیشتر
ترمینال‌ها برعکس و به‌هم‌ریخته نشون داده می‌شه و خوندنش عذاب بود. پنل وب و
پورتال کاربر مثل قبل فارسی و انگلیسی دارن؛ فقط سمت لینوکس انگلیسی شده.

بدون منو هم کار می‌کنه:

```bash
sudo giksdns status     # container status and panel health
sudo giksdns info       # connection info: DNS IP, DoH, DoT, panel, portal
sudo giksdns logs       # live service logs
sudo giksdns restart    # restart everything
sudo giksdns users      # users with traffic usage vs their limit
sudo giksdns quota      # change a user's traffic limit / reset usage
sudo giksdns backup     # take a backup now
sudo giksdns update     # update to the latest version
giksdns --help          # help
```

وقتی با SSH وارد سرور می‌شی هم یه بنر کوچیک می‌بینی که نسخه و آدرس پنل رو
نشون می‌ده و یادآوری می‌کنه دستور `giksdns` هست.

## چی داره

**خود سرور DNS.** هم authoritative ـه (زون و رکوردهای A و AAAA و CNAME و MX و
TXT و NS و SRV و CAA و PTR و SOA، با ایمپورت JSON و اکسپورت JSON یا فایل زون BIND) هم ریزالور.
به‌صورت پیش‌فرض عمومی کار می‌کنه، یعنی هر کسی می‌تونه DNSش رو بذاره روی آی‌پی
سرور تو. برای اینکه سوءاستفاده نشه محدودیت نرخ به‌ازای هر آی‌پی داره (پیش‌فرض
۵۰ درخواست در ثانیه)، کوئری ANY رو رد می‌کنه و جواب‌های بزرگ UDP رو می‌بره.
کش داره، از جمله کش منفی و serve-stale، و بین آپ‌استریم‌ها سریع‌ترین رو
انتخاب می‌کنه. پیش‌فرض آپ‌استریم‌ها 1.1.1.1 و 8.8.8.8 هستن و از پنل عوض می‌شن.

**وایت‌لیست و پورتال کاربر.** اگه عمومی بودن رو نمی‌خوای، حالت وایت‌لیست رو
روشن کن. اون‌وقت فقط آی‌پی‌هایی که کاربرا توی پورتال ثبت کردن (و CIDRهایی که
خودت مجاز کردی) می‌تونن ریزالو کنن؛ بقیه جواب REFUSED می‌گیرن. زون‌های خودت
همچنان برای همه جواب داده می‌شن. هر کاربر سقف تعداد آی‌پی، تاریخ انقضا و
سقف حجم ترافیک داره و مصرفش رو توی پورتال می‌بینه. آی‌پی رو یا با یه کلیک
ثبت می‌کنه یا دستی تایپ می‌کنه؛ دومی برای کنسول و روتره که مرورگر ندارن.
فقط آی‌پی عمومی قبول می‌شه و سقف تعداد آی‌پی هم مثل قبل اعمال می‌شه.
برای پورتال هم می‌تونی از تنظیمات اسم و یه متن اطلاعیه بذاری که بالای
صفحه کاربرا نشون داده بشه.

**سقف حجم برای هر کاربر.** موقع ساختن یا ویرایش کاربر می‌تونی براش سقف حجم
بذاری: چند گیگ، توی چند روز. مثلاً ۱۰۰ گیگ در ۳۰ روز اخیر؛ یعنی مصرف
همیشه روی یه بازه چرخان حساب می‌شه، نه اینکه اول ماه صفر بشه. صفر یعنی نامحدود و
پیش‌فرض هم همینه، پس کاربرای قبلی چیزی حس نمی‌کنن. چیزی که شمرده می‌شه فقط
ترافیکیه که واقعاً از سرور تو رد می‌شه، یعنی رله SmartDNS روی پورت 80 و
443، رفت و برگشت با هم. خود کوئری‌های DNS حجم حساب نمی‌شن. وقتی کاربر به
سقفش برسه، ترافیکش دیگه از سرور تو رد نمی‌شه و دامنه‌های هوشمند براش جواب
عادی می‌گیرن و مستقیم وصل می‌شن؛ ولی DNSش قطع نمی‌شه و بقیه چیزا مثل قبل
کار می‌کنه. با گذشت زمان مصرف قدیمی از بازه می‌افته بیرون و جا باز می‌شه؛
دستی هم هر وقت خواستی از پنل یا منوی `giksdns` مصرفش رو صفر می‌کنی. کاربر هم توی پورتالش یه نوار می‌بینه که
چقدر از حجمش رفته و چقدر مونده. توی آمار پنل هم معلومه کی بیشتر از همه
ترافیک از سرور رد کرده.

**SmartDNS.** این بخش اصلی ماجراست. یه سری دسته آماده هست: گیمینگ،
پلی‌استیشن و ایکس‌باکس، دیسکورد و توییچ، موزیک و ویدیو، هوش مصنوعی،
برنامه‌نویسی، شبکه‌های اجتماعی، سرویس‌های گوگل و دانلود بازی. هر دسته رو
خودت روشن و خاموش می‌کنی و دامنه دلخواه هم می‌تونی اضافه کنی. وقتی یه کاربر
مجاز دامنه هوشمند رو صدا می‌زنه، جواب DNS آی‌پی سرور توئه و اتصالش روی
پورت 80 یا 443 از سرور تو رد می‌شه و می‌رسه به سرور اصلی. دانلود بازی جدا
گیت داره و پیش‌فرض خاموشه، چون دانلود سنگین ترافیک سرورت رو می‌خوره.
همین ترافیک رله‌شده‌ست که توی سقف حجم کاربرا شمرده می‌شه.

**لاگ زنده.** توی پنل می‌بینی هر کاربر چی درخواست زده و چی شده: معمولی،
بلاک‌شده، ردشده، هوشمند یا از کش. همه صفحه‌های پنل هم زنده به‌روز می‌شن و
لازم نیست رفرش کنی.

**قانون برای هر کاربر.** برای هر مشترک جدا می‌تونی دسته‌هایی رو ببندی
(تبلیغات، قمار، بزرگسال، اجتماعی، گیمینگ، استریم)، جستجوی امن روشن کنی و
لیست بلاک و مجاز دستی بدی. لیست مجاز همیشه برنده‌ست.

**بازنویسی DNS.** یه دامنه رو مستقیم به آی‌پی یا دامنه‌ای که می‌خوای وصل کن،
بدون اینکه زون بسازی.

**بلاک‌لیست.** لیست تبلیغات و دامنه‌های مخرب از اینترنت گرفته و خودکار
به‌روز می‌شه (پیش‌فرض StevenBlack). لیست دستی خودت رو هم داری.

**DoH و DoT.** روی `/dns-query` و پورت 853، با همون گواهی دامنه پنل.
پیش‌فرض عمومین و مثل بقیه مسیرها تابع وایت‌لیست و محدودیت نرخن.

**سرورهای بازی.** سرور بازی تعریف می‌کنی، سلامتش دوره‌ای چک می‌شه و اگه
افتاد، رکوردش خودکار می‌ره روی آی‌پی پشتیبان و وقتی برگشت، برمی‌گرده.

**مدیریت راحت‌تر.** کاربر رو می‌تونی گروهی بسازی، نشست‌های فعال پنل رو
می‌بینی و هر کدوم رو خواستی قطع می‌کنی، و یه مرکز هشدار با زنگوله بالای
پنل هست که اتفاق‌های مهم رو جمع می‌کنه: فیل‌اور، خطای بلاک‌لیست، حجم
رو به اتمام و اشتراک نزدیک به انقضا. کاربرایی که اشتراکشون نزدیکه تموم
بشه توی داشبورد هم میان تا غافلگیر نشی. آمار هم کامل‌تر شده: پرتکرارترین
دامنه‌ها، نقشه حرارتی ساعت‌های شلوغ، وضعیت کش و تاریخچه تأخیر
آپ‌استریم‌ها.

**بقیه‌اش.** DDNS با توکن، اسم‌گذاری دستگاه‌ها تا توی لاگ معلوم باشه کیه،
آمار و نمودار، مصرف CPU و رم و دیسک سرور توی داشبورد، هشدار وب‌هوک برای
فیل‌اور، خطای بلاک‌لیست و نزدیک شدن یا تموم شدن سقف حجم کاربرا، بکاپ و ری‌استور JSON و بکاپ خودکار زمان‌بندی‌شده با نگهداری چند نسخه آخر و دانلود از پنل، کاربران پنل با نقش‌های
admin و operator و viewer، کلید API و یه REST API کامل زیر `/api/v1`
(مستنداتش توی [docs/API.md](docs/API.md) هست). پنل فارسی و انگلیسی داره،
یه تم دارک و یه تم لایت (همین دو تا، رنگ‌بندی جدا نداره)، و با Ctrl+K می‌تونی سریع بین صفحه‌ها بپری. ظاهر پنل توی 0.7.0 یه بازطراحی حسابی دید؛ چیدمان و نمودارها خواناتر شدن، مخصوصاً روی موبایل.

## SmartDNS و وایت‌لیست دقیقاً چطور کار می‌کنن

راستش رو بگم که بعداً غافلگیر نشی:

- رله فقط اتصال‌های TCP روی پورت 80 و 443 رو رد می‌کنه. مقصد رو از SNI
  (توی TLS) یا هدر Host (توی HTTP) می‌فهمه و ترافیک رو همون‌طور که هست
  می‌فرسته جلو؛ TLS رو باز نمی‌کنه و نمی‌تونه هم ببینه توش چیه.
- ترافیک UDP بازی از سرور تو رد نمی‌شه و مستقیم می‌ره. یعنی SmartDNS برای
  لاگین، استور، چت و دانلود و این‌جور چیزهاست، نه برای خود گیم‌پلی.
- جواب هوشمند فقط به کلاینت مجاز داده می‌شه. بقیه جواب عادی می‌گیرن یا توی
  حالت وایت‌لیست اصلاً رد می‌شن.
- برای اینکه جواب هوشمند درست باشه، آی‌پی عمومی سرور باید درست ثبت شده
  باشه. نصاب خودش پیداش می‌کنه و توی `.env` می‌نویسه (`GIKSDNS_PUBLIC_IP`).
- از وقتی برنامه پورت 443 رو گرفته، HTTP/3 نداریم و پنل با HTTP/2 کار می‌کنه.
  عملاً فرقی حس نمی‌کنی، ولی گفتم بدونی.
- DNSSEC و کلاستر چندسروره هنوز نیستن. توی نقشه راهن، ولی قول تاریخ نمی‌دم.

## آپدیت، حذف و بکاپ

آپدیت از پنل خبرش میاد؛ خودش رو این‌طوری می‌زنی:

```bash
sudo giksdns update
# یا دستی:
cd /opt/giksdns && sudo bash update.sh
```

داده‌ها توی ولیوم داکر (`giksdns-data`) می‌مونن و `.env` دست نمی‌خوره.

حذف:

```bash
cd /opt/giksdns && sudo bash uninstall.sh          # کانتینرها می‌رن، داده می‌مونه
cd /opt/giksdns && sudo bash uninstall.sh --purge  # همه‌چیز پاک می‌شه
```

بکاپ از داخل پنل گرفته می‌شه (خروجی JSON) و همون‌جا هم برمی‌گرده. بکاپ
خودکار هم هست: از پنل می‌گی هر چند ساعت یه بکاپ بگیره و چند تای آخر رو
نگه داره، قدیمی‌ها خودشون پاک می‌شن و هر کدوم رو می‌تونی دانلود کنی. از
ترمینال هم با `sudo giksdns backup` یه آرشیو از دیتابیس و `.env` می‌گیری
که می‌ره توی `/root/giksdns-backups`. قبل از آپدیت‌های بزرگ یه دونه بگیر،
ضرر نداره.

## تنظیمات محیطی

بیشتر چیزا از پنل تنظیم می‌شن. فایل `/opt/giksdns/.env` فقط اینای اصلی رو داره:

| متغیر | چیه |
|---|---|
| `PANEL_DOMAIN` | دامنه پنل، مثل `panel.example.com` |
| `GIKSDNS_PANEL_DOMAIN` | همون دامنه پنل برای خود برنامه؛ نصاب پرش می‌کنه |
| `CADDYFILE` | کدوم فایل تنظیم Caddy استفاده بشه؛ نصاب انتخابش می‌کنه، دستش نزن |
| `ACME_EMAIL` | ایمیل اطلاع‌رسانی Let's Encrypt، اختیاری |
| `GIKSDNS_ADMIN_USERNAME` | یوزر ادمین اولیه |
| `GIKSDNS_ADMIN_PASSWORD` | پسورد ادمین اولیه؛ فقط موقع ساخت حساب اول استفاده می‌شه |
| `GIKSDNS_SECRET` | کلید امضای سشن‌ها؛ فقط اجرای اول رو باهاش شروع می‌کنه و بعدش مقدار ذخیره‌شده توی دیتابیس ملاکه، پس عوض کردنش توی `.env` به‌تنهایی لاگین‌ها رو نمی‌پرونه |
| `GIKSDNS_PUBLIC_IP` | آی‌پی عمومی سرور، نصاب خودش پرش می‌کنه |
| `GIKSDNS_INSTALL_DIR` | مسیر نصب، پیش‌فرض `/opt/giksdns`؛ این یکی توی `.env` نیست، موقع اجرای نصاب یا آپدیت می‌دی |

`.env` رو هیچ‌وقت کامیت نکن. دسترسیش 600 ـه و دلیلی داره.

## سؤال‌های پرتکرار

**نصب روی پورت 53 گیر کرد.** معمولاً کار systemd-resolved ـه که روی
`127.0.0.53` گوش می‌ده. نصاب خودش فقط همون stub listener رو خاموش می‌کنه و
ریزالور خود سرور سالم می‌مونه. اگه باز هم گیر کرد، ببین کی پورت رو گرفته:
`sudo ss -lunp | grep :53`. اگه نمی‌خوای نصاب دست به resolved بزنه، با
`GIKSDNS_SKIP_RESOLVED_FIX=1` اجراش کن و خودت درستش کن.

**پنل بالا میاد ولی HTTPS نمی‌گیره.** تقریباً همیشه دامنه به سرور اشاره
نمی‌کنه. رکورد A رو چک کن و صبر کن پخش بشه. پورت‌های 80 و 443 هم باید از
بیرون باز باشن، وگرنه Let's Encrypt نمی‌تونه دامنه رو تأیید کنه.

**پسورد ادمین رو یادم رفته.** روی سرور بزن `sudo giksdns` و از منو پسورد رو
عوض کن. لازم نیست دیتابیس رو دست بزنی.

**وایت‌لیست رو روشن کردم و همه بیرون موندن.** یعنی کاربرا آی‌پی‌شون رو ثبت
نکردن، یا آی‌پی‌شون عوض شده. از پنل خاموشش کن، بذار ثبت کنن، بعد دوباره
روشن کن. خودت هم قبلش آی‌پی‌ت رو ثبت کن.

**DNS جواب نمی‌ده ولی پنل کار می‌کنه.** اول پورت 53 رو توی فایروال ارائه‌دهنده
چک کن؛ خیلی وقتا اونجا بسته‌ست و روی خود سرور همه‌چی درسته. بعد ببین وایت‌لیست
روشن نیست و آی‌پی‌ت ثبت شده. لاگ زنده پنل دقیقاً می‌گه درخواستت رسیده و
رد شده یا اصلاً نرسیده.

**کاربر می‌گه دیگه از سرور رد نمی‌شه ولی DNS کار می‌کنه.** به احتمال زیاد
سقف حجمش تموم شده. توی پنل کنار اسمش مصرفش رو می‌بینی و خودش هم توی
پورتالش نوار حجم رو می‌بینه. یا سقفش رو بیشتر کن یا مصرفش رو صفر کن؛
DNS معمولی و بقیه سرویس‌ها توی این مدت قطع نشده بودن، فقط رله SmartDNS
براش وایساده بود.

**چرا منوی سرور انگلیسیه؟** چون فارسی توی ترمینال برعکس نشون داده می‌شه.
از نسخه 0.6.0 همه‌چیز سمت لینوکس (منو، نصاب، بنر SSH) انگلیسیه. پنل و
پورتال فارسی دارن و اونا سر جاشونن.

**سرورم کوچیکه، می‌کشه؟** خود برنامه سبکه و فقط با کتابخانه استاندارد پایتون
نوشته شده. روی سرور ۱ گیگ رم هم راحت کار می‌کنه. چیزی که ترافیک می‌خوره
رله SmartDNS ـه، مخصوصاً اگه دانلود رو از پروکسی رد کنی.

## امنیت

چند تا نکته که بهتره بدونی:

- ریزالور عمومی یعنی هر کسی می‌تونه از DNS سرورت استفاده کنه. محدودیت نرخ و
  بقیه محافظ‌ها هستن، ولی اگه لازمش نداری وایت‌لیست رو روشن کن و خیال خودت
  رو راحت کن.
- پنل رو بدون دامنه و با HTTP نذار بمونه؛ اون حالت فقط برای راه‌اندازی اولیه‌ست.
- پسورد ادمین قوی بذار و دومرحله‌ای رو روشن کن. کلیدهای API رو هم مثل پسورد
  نگه دار؛ موقع ساخت فقط یه بار نشون داده می‌شن.
- بکاپ پنل رو جایی نگه دار که دست بقیه بهش نرسه. توش تنظیمات و کاربراته،
  با هش پسوردها و راز دومرحله‌ای و هش کلیدهای API. مثل خود پسورد باهاش رفتار کن.

## توسعه

فقط Python 3.12 به بالا لازم داری، هیچ وابستگی خارجی نداره:

```bash
GIKSDNS_ADMIN_USERNAME=admin \
GIKSDNS_ADMIN_PASSWORD='dev-password' \
GIKSDNS_SECRET='dev-secret' \
GIKSDNS_DB=./giksdns.db \
GIKSDNS_HTTP_PORT=8080 \
GIKSDNS_DNS_PORT=5353 \
python3 -m app.main
```

تست‌ها:

```bash
python3 -m unittest discover -s tests -v
```

## مجوز

MIT. فایل [LICENSE](LICENSE) رو ببین.

---

# GiksDNS (English)

Your own DNS server on a Linux box, with a web panel to run it.

I built this for gaming first. I wanted a DNS I control, where some traffic
goes through my own server and only people I know can use it. Then it grew:
ad blocking, a live log, a portal for users, game servers, that sort of
thing, per-user traffic limits included. Current version is 0.7.0 and
I'm still working on it.

## Install

On an Ubuntu or Debian server where you have root:

```bash
curl -fsSL https://raw.githubusercontent.com/rayangiks54/GiksDNS/main/install.sh | sudo bash
```

The installer puts Docker on the box if it's missing, clones the project
into `/opt/giksdns` and asks a few questions: panel domain, an email for
Let's Encrypt (optional), and the admin username and password. You can
leave the domain empty and the panel comes up over plain HTTP on the server
IP, but for real use give it a domain. The HTTPS certificate is issued and
renewed on its own, and DoH and DoT use the same cert.

Before you run it, check two things:

- The panel domain's A record points at this server, or the certificate
  won't be issued.
- These ports are open in the server firewall and in your provider's panel:

| Port | What for |
|---|---|
| `53/udp` and `53/tcp` | DNS itself |
| `80/tcp` and `443/tcp` | panel, certificate issuance, SmartDNS relay |
| `853/tcp` | DNS-over-TLS |

Running the installer again updates in place. Your settings and data stay,
and `.env` is left alone unless you pass `--force`.

Non-interactive install works too:

```bash
PANEL_DOMAIN=panel.example.com ACME_EMAIL=you@example.com \
ADMIN_USERNAME=admin ADMIN_PASSWORD='a-proper-password' \
  sudo -E bash -c "$(curl -fsSL https://raw.githubusercontent.com/rayangiks54/GiksDNS/main/install.sh)"
```

## First login

Open the panel address and sign in with the admin account you just made.
A few things worth doing right away:

1. Turn on two-factor auth in your profile.
2. If you don't want a public resolver, create a user and register your
   own IP first, then switch whitelist mode on. Order matters, otherwise
   you lock yourself out too.
3. Take a backup from the panel and keep it somewhere safe.

The addresses you hand out: the server IP for plain DNS,
`https://your-panel-domain/dns-query` for DoH and `your-panel-domain:853`
for DoT. Users sign in at `/portal`, register their IP in one click, and
find setup guides for Windows, phones and consoles there.

## The `giksdns` command

Since 0.5.0 there's a small terminal menu on the server itself:

```bash
sudo giksdns
```

From there you can check service status, change the admin username and
password, create users and set or reset their traffic limit, restart
things, watch the logs, update and take a backup. Handy when you've
forgotten the panel password or the panel won't come up and you don't feel
like poking at Docker commands.

One thing to know: the terminal menu and everything else on the server
side (installer, update script, SSH banner) is in English only since
0.6.0. Persian text renders reversed and mangled in most terminals, and
reading it was painful. The web panel and the user portal still have
Persian and English; only the Linux side went English-only.

It also works without the menu:

```bash
sudo giksdns status     # container status and panel health
sudo giksdns info       # connection info: DNS IP, DoH, DoT, panel, portal
sudo giksdns logs       # live service logs
sudo giksdns restart    # restart everything
sudo giksdns users      # users with traffic usage vs their limit
sudo giksdns quota      # change a user's traffic limit / reset usage
sudo giksdns backup     # take a backup now
sudo giksdns update     # update to the latest version
giksdns --help          # help
```

When you SSH into the server you also get a short banner with the version
and panel address, and a reminder that the `giksdns` command exists.

## What's in it

**The DNS server itself.** It's authoritative (zones with A, AAAA, CNAME,
MX, TXT, NS, SRV, CAA, PTR and SOA records, JSON import and JSON or BIND zone export) and a
recursive resolver. By default it's public, meaning anyone can point their
DNS at your server IP. To keep that from being abused there's a per-IP rate
limit (50 queries a second by default), ANY queries are refused and big
UDP answers get truncated. There's a cache, including negative caching and
serve-stale, and it races the upstreams and uses the fastest. Upstreams
default to 1.1.1.1 and 8.8.8.8 and can be changed in the panel.

**Whitelist and the user portal.** If you don't want it public, turn on
whitelist mode. Then only IPs users registered in the portal (plus CIDRs
you allow yourself) can resolve; everyone else gets REFUSED. Your own zones
still answer for everybody. Each user has an IP limit, an optional expiry
date and a traffic limit, and can see their usage in the portal. They can
register their IP with one click or type one in by hand — the manual option
is for consoles and routers with no browser. Only public IPs are accepted
and the per-user IP limit still applies. You can also give the portal a
title and an announcement text from settings; it shows at the top of every
user's portal page.

**Traffic limit per user.** When you create or edit a user you can cap how
much traffic they may route through your server: a number of GB over a
number of days, say 100 GB in the last 30 days. It's a rolling window,
not a counter that resets on the first of the month. Zero means unlimited, and that's
the default, so existing users won't notice anything. Only traffic that
actually passes through your server counts, meaning the SmartDNS relay on
ports 80 and 443, up and down together. Plain DNS queries don't count.
When a user hits the cap, their traffic stops going through your server
and smart domains resolve normally and connect direct; their DNS keeps
working and nothing else changes. Old usage falls out of the window as
time passes, and you can reset it by hand any time from the panel or the
`giksdns` menu. Users see a usage bar in their portal showing how much
they've used and how much is left, and the panel analytics show who routed
the most traffic through the server.

**SmartDNS.** This is the main thing. There are preset categories: gaming,
PlayStation/Xbox, Discord/Twitch, music/video, AI, developer tools, social,
Google services and game downloads. You toggle each one and can add your
own domains. When an authorized user looks up a smart domain, the DNS
answer is your server's IP and their connection on port 80 or 443 goes
through your server to the real origin. Game downloads have their own
toggle and it's off by default, because downloads eat your traffic.
That relayed traffic is exactly what the per-user traffic limit counts.

**Live log.** The panel shows what each user asked for and what happened:
normal, blocked, refused, smart or from cache. Every page updates live, no
refreshing needed.

**Rules per user.** For each subscriber you can block categories (ads,
gambling, adult, social, gaming, streaming), turn on safe search, and keep
your own block and allow lists. The allow list always wins.

**DNS rewrites.** Point a domain straight at an IP or another domain,
without creating a zone.

**Blocklist.** Ad and malware domains are fetched from the internet and
refreshed automatically (StevenBlack by default). You also have your own
manual list.

**DoH and DoT.** On `/dns-query` and port 853, using the panel domain's
certificate. Public by default, and whitelist and rate limits apply the
same as everywhere else.

**Game servers.** Define a game server, it gets health-checked regularly,
and if it goes down its record moves to a backup IP and comes back when it
recovers.

**Easier day-to-day management.** You can create subscribers in bulk, see
the panel's active sessions and revoke any of them, and there's an alerts
centre — a bell at the top of the panel collecting the things that matter:
failovers, blocklist errors, users running out of traffic, subscriptions
about to expire. Subscribers nearing expiry also show up on the dashboard
so nobody surprises you. Analytics got deeper too: top domains, a heatmap
of busy hours, cache stats and upstream latency history.

**The rest.** DDNS with tokens, naming devices so the log tells you who is
who, stats and charts, server CPU/RAM/disk in the dashboard, a webhook for
failover, blocklist errors and users nearing or hitting their traffic cap, JSON backup and restore plus scheduled auto-backups that keep the last few copies and can be downloaded from the panel, panel users with
admin/operator/viewer roles, API keys and a full REST API under `/api/v1`
(docs in [docs/API.md](docs/API.md)). The panel is in Persian and English,
with one dark theme and one light theme (that's it, no colour variants),
and Ctrl+K jumps between pages. The panel got a proper visual overhaul in 0.7.0 — cleaner layout and more readable charts, especially on mobile.

## How SmartDNS and whitelist actually work

Being straight about the limits so nothing surprises you later:

- The relay only handles TCP connections on ports 80 and 443. It reads the
  destination from SNI (TLS) or the Host header (HTTP) and passes the
  traffic through as-is. It never decrypts TLS and can't see inside it.
- Game UDP traffic doesn't go through your server; it goes direct. So
  SmartDNS helps with logins, stores, chat and downloads, not gameplay
  itself.
- Smart answers only go to authorized clients. Everyone else gets a normal
  answer, or is refused outright in whitelist mode.
- Smart answers need the server's public IP recorded correctly. The
  installer detects it and writes it to `.env` (`GIKSDNS_PUBLIC_IP`).
- Since the app took over port 443 there's no HTTP/3; the panel runs on
  HTTP/2. You won't feel a difference, just so you know.
- No DNSSEC and no multi-server clustering yet. They're on the list, but
  I'm not promising dates.

## Update, uninstall, backup

The panel tells you when a new version is out. Updating is:

```bash
sudo giksdns update
# or by hand:
cd /opt/giksdns && sudo bash update.sh
```

Data lives in the Docker volume (`giksdns-data`) and `.env` is untouched.

Uninstall:

```bash
cd /opt/giksdns && sudo bash uninstall.sh          # containers go, data stays
cd /opt/giksdns && sudo bash uninstall.sh --purge  # deletes everything
```

Backups are taken from the panel as a JSON export and restored the same
way. There's also scheduled auto-backup: tell the panel how often to take
one and how many recent copies to keep, older ones are deleted on their
own, and any of them can be downloaded. From the terminal, `sudo giksdns backup` also saves an archive of the
database and `.env` into `/root/giksdns-backups`. Grab one before big
updates; it costs nothing.

## Environment settings

Most things are set in the panel. `/opt/giksdns/.env` only holds the basics:

| Variable | What it is |
|---|---|
| `PANEL_DOMAIN` | panel domain, e.g. `panel.example.com` |
| `GIKSDNS_PANEL_DOMAIN` | same panel domain, for the app itself; the installer fills it in |
| `CADDYFILE` | which Caddy config to use; the installer picks it, leave it alone |
| `ACME_EMAIL` | Let's Encrypt notice email, optional |
| `GIKSDNS_ADMIN_USERNAME` | initial admin username |
| `GIKSDNS_ADMIN_PASSWORD` | initial admin password, only used when the account is first created |
| `GIKSDNS_SECRET` | session signing key; it only seeds the first run, after that the value stored in the database wins, so editing it in `.env` alone won't log anyone out |
| `GIKSDNS_PUBLIC_IP` | the server's public IP, filled in by the installer |
| `GIKSDNS_INSTALL_DIR` | install path, default `/opt/giksdns`; this one isn't in `.env`, you pass it when running the installer or updater |

Never commit `.env`. It's chmod 600 for a reason.

## FAQ

**Install got stuck on port 53.** Usually that's systemd-resolved listening
on `127.0.0.53`. The installer disables just that stub listener and leaves
the server's own resolver working. If it still fails, see who's holding the
port: `sudo ss -lunp | grep :53`. If you don't want the installer touching
resolved at all, run it with `GIKSDNS_SKIP_RESOLVED_FIX=1` and sort it out
yourself.

**Panel loads but HTTPS never comes up.** Almost always the domain doesn't
point at the server yet. Check the A record and give it time to propagate.
Ports 80 and 443 also need to be reachable from outside, or Let's Encrypt
can't verify the domain.

**I forgot the admin password.** Run `sudo giksdns` on the server and change
it from the menu. No need to touch the database.

**I turned on whitelist and locked everyone out.** That means users haven't
registered their IPs, or their IPs changed. Turn it off in the panel, let
them register, then turn it back on. Register your own IP first.

**DNS doesn't answer but the panel works.** Check port 53 in your provider's
firewall first; it's often closed there while everything on the server
looks fine. Then check whitelist mode and whether your IP is registered.
The live log tells you whether your query arrived and was refused, or never
arrived at all.

**A user says traffic stopped going through the server, but DNS works.**
They've probably hit their traffic limit. You can see their usage next to
their name in the panel, and they see the usage bar in their portal.
Raise the limit or reset their usage. Plain DNS was never cut off, only
the SmartDNS relay stopped for them.

**Why is the server menu in English?** Because Persian renders reversed in
terminals. Since 0.6.0 everything on the Linux side (menu, installer, SSH
banner) is English-only. The panel and portal still have Persian.

**My server is small. Will it cope?** The app itself is light and written
with only the Python standard library. It runs fine on a 1 GB RAM box. What
eats traffic is the SmartDNS relay, especially if you route downloads
through it.

## Security notes

- A public resolver means anyone can use your server's DNS. The rate limit
  and other guards are there, but if you don't need it public, turn on
  whitelist mode and stop thinking about it.
- Don't leave the panel running without a domain over plain HTTP. That mode
  is for first setup only.
- Use a strong admin password and turn on two-factor auth. Treat API keys
  like passwords; they're shown once when created.
- Keep panel backups somewhere private. They contain your settings and
  users, password hashes, TOTP secrets and API-key hashes included.
  Treat a backup file like a password.

## Development

You only need Python 3.12 or newer. No external dependencies:

```bash
GIKSDNS_ADMIN_USERNAME=admin \
GIKSDNS_ADMIN_PASSWORD='dev-password' \
GIKSDNS_SECRET='dev-secret' \
GIKSDNS_DB=./giksdns.db \
GIKSDNS_HTTP_PORT=8080 \
GIKSDNS_DNS_PORT=5353 \
python3 -m app.main
```

Tests:

```bash
python3 -m unittest discover -s tests -v
```

## License

MIT. See [LICENSE](LICENSE).
