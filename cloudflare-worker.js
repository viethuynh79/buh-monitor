/**
 * HUB News — Cloudflare Workers Telegram Bot & 5-Minute Auto-Push Cron
 * 7 official portals of Ho Chi Minh University of Banking (HUB), Online HUB Priority #1.
 */

const BOT_BRAND = "HUB News";

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const VN_OFFSET = 7 * 3600 * 1000;
const PAGE_SIZE = 5;
const CACHE_TTL_SEC = 60;
const ONLINE_CACHE_TTL_SEC = 45;
const DETAIL_CACHE_TTL_SEC = 600;
const SUBSCRIBERS_CACHE_TTL_SEC = 60;
const SNAPSHOT_WRITE_INTERVAL_MS = 10 * 60 * 1000;
const SNAPSHOT_SWR_MAX_AGE_MS = 15 * 60 * 1000;
const SNAPSHOT_BG_REFRESH_MS = 3 * 60 * 1000;
const FETCH_CONCURRENCY = 4;
const LINE = "────────────";

const ONLINE_HOME = "https://online.hub.edu.vn/";
const ONLINE_ALT = "https://online.hub.edu.vn/Default.aspx";
const ONLINE_GRID_TARGET = "ctl00$ContentPlaceHolder1$ctl00$ctl00$ctl00$ctl00$grvNewsgroup";

const HTML_ENTITIES = {
  nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'",
  acirc: "â", Acirc: "Â", ecirc: "ê", Ecirc: "Ê", ocirc: "ô", Ocirc: "Ô",
  aacute: "á", Aacute: "Á", agrave: "à", Agrave: "À",
  eacute: "é", Eacute: "É", egrave: "è", Egrave: "È",
  iacute: "í", Iacute: "Í", igrave: "ì", Igrave: "Ì",
  oacute: "ó", Oacute: "Ó", ograve: "ò", Ograve: "Ò",
  uacute: "ú", Uacute: "Ú", ugrave: "ù", Ugrave: "Ù",
};
const ENTITY_RE = /&(?:#(\d+)|#x([0-9a-f]+)|([a-zA-Z]+));/g;
const TAG_RE = /<[^>]+>/g;
const WS_RE = /\s+/g;
const ACCENT_RE = /[\u0300-\u036f]/g;
const TITLE_PREFIX_RE = /^(?:thong\s+bao|tb)\s*(?:so\s+\S+\s*)?(?:ngay\s+\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\s*)?(?:v\/v|ve\s+viec)?\s*/;
const NON_ALNUM_RE = /[^a-z0-9]+/g;
const DEADLINE_RE = /(?:hạn\s+cuối|trước\s+ngày|đến\s+hết\s+ngày|chậm\s+nhất|hạn\s+nộp|thời\s+hạn|từ\s+ngày\s+\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?\s+đến(?:\s+hết)?\s+ngày)[^.\n;]{0,65}?(?<!\d)\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?(?!\d)/i;

const AUTHOR_NAME = "Huynh Viet";
const AUTHOR_FB_URL = "https://www.facebook.com/profile.php?id=61591547874181";
const SCHEDULE_GUIDE_VIDEO_URL = "https://github.com/viethuynh79/buh-monitor/releases/download/v1.2.0/HUB-News-Huong-Dan-Lich-Hoc-Telegram-1080p60.mp4";
const SCHEDULE_RESULT_PHOTO_URL = "https://github.com/viethuynh79/buh-monitor/releases/download/v1.2.0/HUB-News-Lich-Hoc-Ket-Qua.jpg";
const SCHEDULE_GUIDE_VIDEO_KV_KEY = "media:sched_guide_video_id_v1";
const SCHEDULE_RESULT_PHOTO_KV_KEY = "media:sched_result_photo_id_v1";

const SOURCES = [
  {
    key: "online",
    code: "onl",
    name: "Online HUB",
    short: "Online HUB",
    emoji: "🏛️",
    type: "asp_grid",
    url: ONLINE_HOME,
    base: "https://online.hub.edu.vn",
    section: "",
    priority: 1,
  },
  {
    key: "ktdbcl",
    code: "kt",
    name: "Phòng Khảo thí & ĐBCL",
    short: "Khảo thí & ĐBCL",
    emoji: "📝",
    type: "dnn_notif",
    url: "https://phongktdbcl.hub.edu.vn/thong-bao",
    base: "https://phongktdbcl.hub.edu.vn",
    section: "thong-bao",
    priority: 2,
  },
  {
    key: "daotao",
    code: "dt",
    name: "Phòng Đào tạo",
    short: "Phòng Đào tạo",
    emoji: "🎓",
    type: "dnn_notif",
    url: "https://phongdaotao.hub.edu.vn/thong-bao",
    base: "https://phongdaotao.hub.edu.vn",
    section: "thong-bao",
    priority: 3,
  },
  {
    key: "daotao_news",
    code: "dtn",
    name: "Đào tạo · Tin & Thực tập",
    short: "Đào tạo (Tin)",
    emoji: "📰",
    type: "dnn_pdt_home",
    url: "https://phongdaotao.hub.edu.vn/",
    base: "https://phongdaotao.hub.edu.vn",
    section: "tin-tuc-su-kien",
    priority: 4,
  },
  {
    key: "scc",
    code: "scc",
    name: "Trung tâm SV (SCC)",
    short: "Trung tâm SV",
    emoji: "🤝",
    type: "dnn_news",
    url: "https://scc.hub.edu.vn/thong-bao",
    base: "https://scc.hub.edu.vn",
    section: "thong-bao",
    priority: 5,
  },
  {
    key: "hub",
    code: "hub",
    name: "Cổng Chính HUB",
    short: "Cổng Chính HUB",
    emoji: "🏫",
    type: "dnn_notif",
    url: "https://hub.edu.vn/thong-bao",
    base: "https://hub.edu.vn",
    section: "thong-bao",
    priority: 6,
  },
  {
    key: "ketoan",
    code: "ktc",
    name: "Tài chính - Kế toán",
    short: "Tài chính - KT",
    emoji: "💰",
    type: "dnn_notif",
    url: "https://phongketoan.hub.edu.vn/thong-bao",
    base: "https://phongketoan.hub.edu.vn",
    section: "thong-bao",
    priority: 7,
  },
];

const SOURCE_BY_KEY = Object.fromEntries(SOURCES.map((s) => [s.key, s]));

const DETAIL_ROUTES = {
  onl: { source: "online",      base: "https://online.hub.edu.vn",      section: "" },
  kt:  { source: "ktdbcl",      base: "https://phongktdbcl.hub.edu.vn", section: "thong-bao" },
  dt:  { source: "daotao",      base: "https://phongdaotao.hub.edu.vn", section: "thong-bao" },
  dtn: { source: "daotao_news", base: "https://phongdaotao.hub.edu.vn", section: "tin-tuc-su-kien" },
  dtt: { source: "daotao_news", base: "https://phongdaotao.hub.edu.vn", section: "xet-tot-nghiep" },
  scc: { source: "scc",         base: "https://scc.hub.edu.vn",         section: "thong-bao" },
  hub: { source: "hub",         base: "https://hub.edu.vn",             section: "thong-bao" },
  ktc: { source: "ketoan",      base: "https://phongketoan.hub.edu.vn", section: "thong-bao" },
};

const TOPICS = {
  exam:    { icon: "📝", label: "Lịch thi & Khảo thí",  tag: "#LichThi" },
  tuition: { icon: "💰", label: "Học phí & Tài chính",  tag: "#HocPhi" },
  scholar: { icon: "🏆", label: "Học bổng & Giải thưởng", tag: "#HocBong" },
  grad:    { icon: "🎓", label: "Tốt nghiệp & Thực tập", tag: "#TotNghiep" },
  reg:     { icon: "📋", label: "Đào tạo & Học phần",   tag: "#DaoTao" },
  student: { icon: "🤝", label: "Sinh viên & Sự kiện",  tag: "#SinhVien" },
  urgent:  { icon: "🚨", label: "Khẩn & Lưu ý",         tag: "#KhanCap" },
  general: { icon: "📌", label: "Thông báo HUB",        tag: "#ThongBaoHUB" },
};

const BOT_COMMANDS = [
  { command: "menu",    description: "Bảng điều khiển chính" },
  { command: "latest",  description: "Tin mới nhất (7 cổng HUB)" },
  { command: "online",  description: "Online HUB (HUB Portal)" },
  { command: "lichhoc", description: "Lịch học cá nhân & nhắc giờ (.htm)" },
  { command: "homnay",  description: "Lịch học hôm nay & ngày mai" },
  { command: "full7d",  description: "Thông báo 7 ngày gần nhất" },
  { command: "full30d", description: "Thông báo 30 ngày gần nhất" },
  { command: "find",    description: "Tìm kiếm không dấu" },
  { command: "thi",     description: "Lịch thi & Khảo thí" },
  { command: "daotao",  description: "Phòng Đào tạo" },
  { command: "scc",     description: "Trung tâm Sinh viên (SCC)" },
  { command: "hocphi",  description: "Học phí & Tài chính" },
  { command: "hocbong", description: "Học bổng & Khen thưởng" },
  { command: "digest",  description: "Tổng hợp theo chủ đề" },
  { command: "portals", description: "Tiện ích sinh viên HUB" },
  { command: "status",  description: "Trạng thái 7 cổng HUB" },
  { command: "notify",  description: "Bật / Tắt thông báo tự động" },
  { command: "clear",   description: "Dọn lịch sử trò chuyện" },
  { command: "author",  description: "Thông tin tác giả" },
  { command: "help",    description: "Hướng dẫn nhanh" },
];

const GROUP_BOT_COMMANDS = [
  ...BOT_COMMANDS.filter((c) => c.command !== "clear" && c.command !== "lichhoc" && c.command !== "homnay"),
  { command: "settopic", description: "Ghim chủ đề (Topic) nhận tin nhóm" },
];

const KNOWN_COMMANDS = new Set([
  "/start", "/menu", "/latest", "/online", "/update", "/full7d", "/full30d",
  "/lichhoc", "/tkb", "/homnay", "/ngaymai",
  "/find", "/thi", "/daotao", "/scc", "/hocphi", "/hocbong", "/digest",
  "/portals", "/links", "/status", "/notify", "/bat", "/tat", "/settopic",
  "/clear", "/author", "/about", "/help", "/admin", "/broadcast", "/bc",
  "/bc!", "/bcg", "/tb", "/testpush",
]);

const QUICK_SEARCH_CHIPS = [
  { label: "📝 lịch thi",    kw: "lich thi" },
  { label: "🏆 học bổng",    kw: "hoc bong" },
  { label: "💰 học phí",     kw: "hoc phi" },
  { label: "🎓 tốt nghiệp",  kw: "tot nghiep" },
  { label: "💼 thực tập",    kw: "thuc tap" },
  { label: "🏠 ngoại trú",   kw: "ngoai tru" },
  { label: "🔎 phúc khảo",   kw: "phuc khao" },
  { label: "📋 đăng ký",     kw: "dang ky" },
  { label: "🇬🇧 tiếng Anh",  kw: "tieng anh" },
];

function log(...args) {
  console.log(...args);
}

// ---------------------------------------------------------------- Text & Helpers

function decodeEntities(s) {
  const str = String(s || "");
  if (!str.includes("&")) return str;
  return str.replace(ENTITY_RE, (m, dec, hex, named) => {
    if (dec) return String.fromCodePoint(+dec);
    if (hex) return String.fromCodePoint(parseInt(hex, 16));
    const v = HTML_ENTITIES[named] ?? HTML_ENTITIES[named.toLowerCase()];
    return v !== undefined ? v : m;
  });
}

function cleanText(raw) {
  const s = String(raw || "");
  const noTags = s.includes("<") ? s.replace(TAG_RE, " ") : s;
  return decodeEntities(noTags).replace(WS_RE, " ").trim();
}

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function stripAccents(s) {
  return String(s || "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .normalize("NFD")
    .replace(ACCENT_RE, "");
}

function truncateUtf8(str, maxBytes) {
  const enc = new TextEncoder();
  let out = "";
  let bytes = 0;
  for (const ch of String(str || "")) {
    const b = enc.encode(ch).length;
    if (bytes + b > maxBytes) break;
    out += ch;
    bytes += b;
  }
  return out;
}

function normalizeTitleKey(title, preNorm = "") {
  let s = preNorm || stripAccents(title).toLowerCase();
  s = s.replace(TITLE_PREFIX_RE, "");
  return s.replace(NON_ALNUM_RE, " ").trim();
}

function parseDate(s) {
  const m = String(s || "").trim().match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
  if (!m) return null;
  const d = new Date(Date.UTC(+m[3], +m[2] - 1, +m[1]));
  return isNaN(d.getTime()) ? null : d;
}

function fmtDate(d) {
  return (
    String(d.getUTCDate()).padStart(2, "0") + "/" +
    String(d.getUTCMonth() + 1).padStart(2, "0") + "/" +
    d.getUTCFullYear()
  );
}

function vnToday() {
  const now = new Date(Date.now() + VN_OFFSET);
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function vnNowLabel() {
  const now = new Date(Date.now() + VN_OFFSET);
  const hh = String(now.getUTCHours()).padStart(2, "0");
  const mm = String(now.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm} · ${fmtDate(now)}`;
}

function vnTimeOnly() {
  const now = new Date(Date.now() + VN_OFFSET);
  return `${String(now.getUTCHours()).padStart(2, "0")}:${String(now.getUTCMinutes()).padStart(2, "0")}`;
}

const URGENT_KWS = [
  "huy hoc phan", "canh bao", "han cuoi", "khan", "bo sung",
  "vi pham", "vang thi", "kiem do", "tam ngung", "lua dao",
  "bat buoc", "thoi hoc",
];
const EXAM_KWS = [
  "lich thi", "phuc khao", "vang thi", "xoa diem", "diem i",
  "exam.hub", "quy che thi", "danh gia nang luc", "thi ket thuc",
  "khao thi", "bang diem",
];
const TUITION_KWS = [
  "hoc phi", "mien, giam", "mien giam", "cong no", "le phi",
  "ho tro chi phi", "tro cap xa hoi", "thu phi",
];
const SCHOLAR_KWS = [
  "hoc bong", "khen thuong", "sinh vien 5 tot", "tuyen duong",
  "cuoc thi", "giai thuong", "finhack",
];
const GRAD_KWS = [
  "tot nghiep", "thuc tap", "khoa luan", "do an", "phat bang",
  "in bang", "trao bang", "chuan dau ra", "van bang",
];
const REG_KWS = [
  "dang ky", "hoc phan", "huy hoc phan", "thoi khoa bieu",
  "ke hoach", "tin chi", "hoc ghep", "gia han", "canh bao hoc vu",
  "thoi hoc", "cam nang", "ren luyen",
];
const STUDENT_KWS = [
  "ngoai tru", "the sinh vien", "tham quan", "kien tap", "huy dong",
  "toa dam", "hoi thao", "tuyen dung", "viec lam", "doan", "tu van", "thu moi",
];

function hasAny(str, kws) {
  for (let i = 0; i < kws.length; i++) {
    if (str.includes(kws[i])) return true;
  }
  return false;
}

function isUrgentTitle(title, preNorm = "") {
  const s = preNorm || stripAccents(title).toLowerCase();
  return hasAny(s, URGENT_KWS);
}

function classifyItem(title, sourceKey = "", preNorm = "") {
  if (sourceKey === "ktdbcl") return { key: "exam", ...TOPICS.exam };
  if (sourceKey === "ketoan") return { key: "tuition", ...TOPICS.tuition };
  const s = preNorm || stripAccents(title).toLowerCase();
  if (hasAny(s, EXAM_KWS)) return { key: "exam", ...TOPICS.exam };
  if (hasAny(s, TUITION_KWS)) return { key: "tuition", ...TOPICS.tuition };
  if (hasAny(s, SCHOLAR_KWS)) return { key: "scholar", ...TOPICS.scholar };
  if (hasAny(s, GRAD_KWS)) return { key: "grad", ...TOPICS.grad };
  if (hasAny(s, REG_KWS)) return { key: "reg", ...TOPICS.reg };
  if (sourceKey === "scc" || hasAny(s, STUDENT_KWS)) return { key: "student", ...TOPICS.student };
  return { key: "general", ...TOPICS.general };
}

function extractDeadline(text) {
  if (!text) return "";
  const m = text.match(DEADLINE_RE);
  return m ? m[0].replace(WS_RE, " ").trim().slice(0, 95) : "";
}

function prettyFileName(url, idx) {
  try {
    const raw = decodeURIComponent(url.split("/").pop() || "").split("?")[0];
    const clean = raw
      .replace(/^\d{10,}-?\d*[a-z]*-?/i, "")
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (clean.length >= 5) {
      return clean.length > 30 ? clean.slice(0, 27) + "..." : clean;
    }
  } catch (_) {}
  return `Tài liệu #${idx + 1}`;
}

// ---------------------------------------------------------------- HTTP & Edge Cache

async function runPool(items, concurrency, worker) {
  const results = new Array(items.length);
  let nextIdx = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (nextIdx < items.length) {
      const idx = nextIdx++;
      results[idx] = await worker(items[idx], idx);
    }
  });
  await Promise.all(runners);
  return results;
}

async function fetchHTML(url, formData = null, cookie = "", timeoutMs = 6000, retries = 1) {
  const headers = {
    "User-Agent": UA,
    "Accept": "text/html,application/xhtml+xml,*/*;q=0.8",
    "Accept-Language": "vi-VN,vi;q=0.9,en;q=0.8",
    "Accept-Encoding": "gzip, deflate, br",
  };
  if (cookie) headers["Cookie"] = cookie;
  const baseOpts = { headers };
  if (formData) {
    baseOpts.method = "POST";
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    baseOpts.body = new URLSearchParams(formData).toString();
  }

  let lastErr = null;
  for (let attempt = 1; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const targetUrl = (attempt > 1 && url === ONLINE_HOME && !formData) ? ONLINE_ALT : url;
      const res = await fetch(targetUrl, { ...baseOpts, signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) {
        try { if (res.body) await res.body.cancel(); } catch (_) {}
        throw new Error("HTTP " + res.status);
      }
      const sc = res.headers.get("set-cookie") || "";
      const sess = sc ? sc.split(";")[0].trim() : "";
      const text = await res.text();
      return { html: text, cookie: sess, url: res.url };
    } catch (e) {
      clearTimeout(timer);
      lastErr = e && e.name === "AbortError" ? new Error(`Timeout ${timeoutMs}ms`) : e;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 250 * attempt));
      }
    }
  }
  throw lastErr;
}

async function deleteEdgeCache(cacheKey) {
  try {
    if (typeof caches !== "undefined" && caches.default) {
      const fakeUrl = new Request("https://hub-cache.internal/" + encodeURIComponent(cacheKey));
      await caches.default.delete(fakeUrl);
    }
  } catch (_) {}
}

async function cachedJson(cacheKey, fetcher, bypassCache = false, ttlSec = CACHE_TTL_SEC) {
  const fakeUrl = new Request("https://hub-cache.internal/" + encodeURIComponent(cacheKey));
  try {
    if (!bypassCache && typeof caches !== "undefined" && caches.default) {
      const hit = await caches.default.match(fakeUrl);
      if (hit) return await hit.json();
    }
  } catch (_) {}

  const data = await fetcher();

  try {
    if (typeof caches !== "undefined" && caches.default) {
      const resp = new Response(JSON.stringify(data), {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": `public, max-age=${ttlSec}`,
        },
      });
      await caches.default.put(fakeUrl, resp);
    }
  } catch (_) {}
  return data;
}

// ---------------------------------------------------------------- Parsers

function getHiddenFields(html) {
  const fields = {};
  const re = /<input[^>]+type="hidden"[^>]*>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const tag = m[0];
    const nm = tag.match(/name="([^"]+)"/i);
    const vm = tag.match(/value="([^"]*)"/i);
    if (nm) fields[nm[1]] = vm ? decodeEntities(vm[1]) : "";
  }
  return fields;
}

const ONL_LINK_RE = /^(\d+)"[^>]*>([\s\S]*?)<\/a>/;
const ONL_DATE_RE = /class="inputdate"[^>]*>(\d{1,2}\/\d{1,2}\/\d{4})</;
const DNN_NOTIF_DAY_RE = /<span class="day">(\d{1,2})<\/span>\s*<span class="month-year">(\d{1,2})\.(\d{4})<\/span>/;
const DNN_NEWS_DATE_RE = /<p class="news-date">(\d{1,2}\/\d{1,2}\/\d{4})<\/p>/;
const DNN_LINK_RE = /<h3 class="news-title">\s*<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/;

function parseOnlineItems(html) {
  const firstIdx = html.indexOf('title="Messages.aspx?ID=');
  if (firstIdx < 0) return [];
  const lastIdx = html.lastIndexOf('title="Messages.aspx?ID=');
  const chunk = html.slice(firstIdx, Math.min(html.length, lastIdx + 1600));
  const parts = chunk.split('title="Messages.aspx?ID=');
  const items = [];
  const seen = new Set();
  for (let i = 1; i < parts.length; i++) {
    const seg = parts[i];
    const lm = ONL_LINK_RE.exec(seg);
    if (!lm) continue;
    const dm = ONL_DATE_RE.exec(seg);
    if (!dm) continue;
    const id = lm[1];
    if (seen.has(id)) continue;
    const title = cleanText(lm[2]);
    const dt = parseDate(dm[1]);
    if (title && dt) {
      seen.add(id);
      items.push({
        id,
        source: "online",
        code: "onl",
        title,
        date: fmtDate(dt),
        ts: dt.getTime(),
        url: `https://online.hub.edu.vn/Messages.aspx?id=${id}`,
      });
    }
  }
  return items;
}

function extractDnnId(href) {
  const m = String(href || "").match(/-(\d+)\.html/);
  return m ? m[1] : String(Math.abs(href.split("").reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) | 0, 0)));
}

function parseDnnNotif(html, src) {
  let chunk = html;
  const start = html.indexOf('<div class="notification-list mt-8">');
  if (start >= 0) {
    const end = html.indexOf("</section>", start);
    chunk = end > start ? html.slice(start, end) : html.slice(start);
  }
  const parts = chunk.split('<div class="notification-item">');
  const items = [];
  const seen = new Set();
  for (let i = 1; i < parts.length; i++) {
    const seg = parts[i];
    const dm = DNN_NOTIF_DAY_RE.exec(seg);
    if (!dm) continue;
    const lm = DNN_LINK_RE.exec(seg);
    if (!lm) continue;
    let href = decodeEntities(lm[1]).trim();
    if (href.startsWith("/")) href = src.base + href;
    const id = extractDnnId(href);
    if (seen.has(id)) continue;
    const title = cleanText(lm[2]);
    const dt = parseDate(`${dm[1].padStart(2, "0")}/${dm[2].padStart(2, "0")}/${dm[3]}`);
    if (title && dt) {
      seen.add(id);
      items.push({
        id,
        source: src.key,
        code: src.code,
        title,
        date: fmtDate(dt),
        ts: dt.getTime(),
        url: href,
      });
    }
  }
  return items;
}

function parseDnnNews(html, src) {
  let chunk = html;
  if (src.type !== "dnn_pdt_home") {
    const start = html.indexOf('<div class="news-list mt-8">');
    if (start >= 0) {
      const end = html.indexOf("</section>", start);
      chunk = end > start ? html.slice(start, end) : html.slice(start);
    }
  }
  const parts = chunk.split('<div class="news-item">');
  const items = [];
  const seen = new Set();
  for (let i = 1; i < parts.length; i++) {
    const seg = parts[i];
    const dm = DNN_NEWS_DATE_RE.exec(seg);
    if (!dm) continue;
    const lm = DNN_LINK_RE.exec(seg);
    if (!lm) continue;
    let href = decodeEntities(lm[1]).trim();
    if (href.startsWith("/")) href = src.base + href;
    const id = extractDnnId(href);
    if (seen.has(id)) continue;
    const title = cleanText(lm[2]);
    const dt = parseDate(dm[1]);
    if (title && dt) {
      seen.add(id);
      let code = src.code;
      if (src.key === "daotao_news" && href.includes("/xet-tot-nghiep/")) code = "dtt";
      items.push({
        id,
        source: src.key,
        code,
        title,
        date: fmtDate(dt),
        ts: dt.getTime(),
        url: href,
      });
    }
  }
  return items;
}

async function putEdgeCache(cacheKey, data, ttlSec) {
  try {
    if (typeof caches !== "undefined" && caches.default) {
      const fakeUrl = new Request("https://hub-cache.internal/" + encodeURIComponent(cacheKey));
      await caches.default.put(
        fakeUrl,
        new Response(JSON.stringify(data), {
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": `public, max-age=${ttlSec}`,
          },
        })
      );
    }
  } catch (_) {}
}

async function getEdgeCache(cacheKey) {
  try {
    if (typeof caches !== "undefined" && caches.default) {
      const fakeUrl = new Request("https://hub-cache.internal/" + encodeURIComponent(cacheKey));
      const hit = await caches.default.match(fakeUrl);
      if (hit) return await hit.json();
    }
  } catch (_) {}
  return null;
}

async function loadHubSnapshot(env) {
  if (!env || !env.SUBSCRIBERS_KV) return null;
  const edgeSnap = await getEdgeCache("kv_hub_snapshot_v1");
  if (edgeSnap && edgeSnap.bySource) return edgeSnap;
  try {
    const snap = await env.SUBSCRIBERS_KV.get("cache:hub_snapshot_v1", { type: "json" });
    if (snap && snap.bySource) {
      await putEdgeCache("kv_hub_snapshot_v1", snap, 45);
      return snap;
    }
    // Tương thích ngược với cache:online_lkg cũ nếu cron mới chưa chạy nhịp đầu
    const legacy = await env.SUBSCRIBERS_KV.get("cache:online_lkg", { type: "json" }).catch(() => null);
    if (legacy && Array.isArray(legacy.items) && legacy.items.length) {
      return { savedAt: legacy.savedAt || 0, fetchedAt: vnNowLabel(), bySource: { online: legacy.items }, health: [] };
    }
  } catch (_) {}
  return null;
}

async function isSnapshotWarm(env) {
  const snap = await loadHubSnapshot(env);
  if (!snap || !snap.savedAt) return false;
  const age = Date.now() - snap.savedAt;
  return age <= SNAPSHOT_SWR_MAX_AGE_MS && Object.keys(snap.bySource || {}).length >= 5;
}

function snapshotFingerprint(bySource) {
  return SOURCES.map((s) => {
    const arr = (bySource && bySource[s.key]) || [];
    return `${s.key}:${arr.slice(0, 5).map((x) => x.id).join(",")}`;
  }).join("|");
}

async function saveHubSnapshot(env, freshBySource, freshHealth, forceWrite = false) {
  if (!env || !env.SUBSCRIBERS_KV) return;
  try {
    const prev = await env.SUBSCRIBERS_KV.get("cache:hub_snapshot_v1", { type: "json" }).catch(() => null);
    const mergedBySource = {};
    const mergedHealth = [];
    const prevHealthMap = new Map(((prev && prev.health) || []).map((h) => [h.key, h]));

    for (const s of SOURCES) {
      const freshItems = (freshBySource && freshBySource[s.key]) || [];
      const freshH = (freshHealth || []).find((h) => h.key === s.key);
      if (freshItems.length > 0) {
        mergedBySource[s.key] = freshItems.slice(0, 22);
        mergedHealth.push(freshH || {
          key: s.key,
          ok: true,
          fallback: false,
          ms: 0,
          count: freshItems.length,
          latestDate: freshItems[0].date,
          error: "",
        });
      } else if (prev && prev.bySource && Array.isArray(prev.bySource[s.key]) && prev.bySource[s.key].length) {
        // Giữ nguyên dữ liệu LKG của từng cổng khi cổng đó tạm chậm/timeout
        mergedBySource[s.key] = prev.bySource[s.key];
        const ph = prevHealthMap.get(s.key);
        mergedHealth.push({
          key: s.key,
          ok: true,
          fallback: true,
          ms: freshH ? freshH.ms : 0,
          count: prev.bySource[s.key].length,
          latestDate: prev.bySource[s.key][0].date || (ph && ph.latestDate) || "—",
          error: "Bản đệm nhanh",
        });
      } else {
        mergedBySource[s.key] = [];
        mergedHealth.push(freshH || { key: s.key, ok: false, fallback: false, ms: 0, count: 0, latestDate: "—", error: "Chưa có dữ liệu" });
      }
    }

    const prevFp = prev ? snapshotFingerprint(prev.bySource) : "";
    const curFp = snapshotFingerprint(mergedBySource);
    const ageMs = prev && prev.savedAt ? Date.now() - prev.savedAt : 9e9;
    const snap = {
      savedAt: Date.now(),
      fetchedAt: vnNowLabel(),
      bySource: mergedBySource,
      health: mergedHealth,
    };

    await putEdgeCache("kv_hub_snapshot_v1", snap, 45);
    // Chỉ ghi KV khi có tin mới đổi ID, ép ghi, hoặc quá 10 phút (~144 lượt ghi/ngày, <15% hạn mức miễn phí)
    if (forceWrite || prevFp !== curFp || ageMs >= SNAPSHOT_WRITE_INTERVAL_MS) {
      await env.SUBSCRIBERS_KV.put("cache:hub_snapshot_v1", JSON.stringify(snap));
    }
  } catch (e) {
    log("saveHubSnapshot error", e);
  }
}

async function fetchSource(src, onlinePages = 1, env = null, cronMode = false) {
  const t0 = Date.now();
  const isOnline = src.key === "online";
  const timeoutMs = isOnline ? (cronMode ? 9000 : 4500) : (cronMode ? 6500 : 5000);
  const retries = isOnline ? 2 : (cronMode ? 2 : 1);
  try {
    const first = await fetchHTML(src.url, null, "", timeoutMs, retries);
    let items = [];
    if (src.type === "asp_grid") {
      items = parseOnlineItems(first.html);
      // Bỏ qua giải mã __VIEWSTATE 50KB khi chỉ cần 1 trang (tiết kiệm mạnh CPU Worker!)
      if (onlinePages > 1 && items.length) {
        let fields = getHiddenFields(first.html);
        for (let p = 2; p <= onlinePages; p++) {
          try {
            const next = await fetchHTML(
              ONLINE_HOME,
              Object.assign({}, fields, {
                __EVENTTARGET: ONLINE_GRID_TARGET,
                __EVENTARGUMENT: "Page$" + p,
              }),
              first.cookie,
              5000,
              1
            );
            fields = getHiddenFields(next.html);
            const pItems = parseOnlineItems(next.html);
            if (!pItems.length) break;
            items = items.concat(pItems);
          } catch (_) {
            break;
          }
        }
      }
    } else if (src.type === "dnn_notif") {
      items = parseDnnNotif(first.html, src);
    } else {
      items = parseDnnNews(first.html, src);
    }
    items.sort((a, b) => b.ts - a.ts);
    return { key: src.key, ok: true, ms: Date.now() - t0, items, fallback: false };
  } catch (e) {
    if (env) {
      const snap = await loadHubSnapshot(env);
      const lkg = snap && snap.bySource && snap.bySource[src.key];
      if (Array.isArray(lkg) && lkg.length) {
        return {
          key: src.key,
          ok: true,
          fallback: true,
          ms: Date.now() - t0,
          error: "Bản đệm nhanh",
          items: lkg,
        };
      }
    }
    return { key: src.key, ok: false, fallback: false, ms: Date.now() - t0, error: String(e.message || e), items: [] };
  }
}

async function refreshAllLive(onlinePages, env) {
  const resList = await runPool(SOURCES, FETCH_CONCURRENCY, (s) =>
    fetchSource(s, s.key === "online" ? onlinePages : 1, env, false)
  );
  const bySource = {};
  const health = [];
  for (const r of resList) {
    bySource[r.key] = r.items;
    health.push({
      key: r.key,
      ok: r.ok,
      fallback: Boolean(r.fallback),
      ms: r.ms,
      count: r.items.length,
      latestDate: r.items[0] ? r.items[0].date : "—",
      error: r.error || "",
    });
  }
  const result = { bySource, health, fetchedAt: vnNowLabel() };
  if (onlinePages === 1 && env) {
    const freshLive = {};
    for (const r of resList) {
      if (r.ok && !r.fallback && r.items.length) freshLive[r.key] = r.items;
    }
    if (Object.keys(freshLive).length > 0) {
      await saveHubSnapshot(env, freshLive, health, false);
    }
  }
  return result;
}

async function fetchAllSources(onlinePages = 1, bypassCache = false, env = null, ctx = null) {
  const key = `all_sources_v4_p${onlinePages}`;

  // 1) Tầng nhanh nhất: Edge Cache -> Unified 7-Portal KV Snapshot (<50ms cho toàn bộ lệnh!)
  if (!bypassCache) {
    const edgeHit = await getEdgeCache(key);
    if (edgeHit && edgeHit.bySource) return edgeHit;

    if (onlinePages === 1 && env) {
      const snap = await loadHubSnapshot(env);
      const age = snap && snap.savedAt ? Date.now() - snap.savedAt : 9e9;
      if (snap && age <= SNAPSHOT_SWR_MAX_AGE_MS && Object.keys(snap.bySource || {}).length >= 5) {
        if (age >= SNAPSHOT_BG_REFRESH_MS && ctx && typeof ctx.waitUntil === "function") {
          ctx.waitUntil(
            refreshAllLive(1, env)
              .then((fresh) => putEdgeCache(key, fresh, CACHE_TTL_SEC))
              .catch(() => {})
          );
        }
        return { bySource: snap.bySource, health: snap.health || [], fetchedAt: snap.fetchedAt || vnNowLabel() };
      }
    }
  }

  // 2) Tải trực tiếp với concurrency giới hạn 4 kết nối
  const data = await refreshAllLive(onlinePages, env);
  await putEdgeCache(key, data, CACHE_TTL_SEC);
  return data;
}

async function fetchSingleSourceCached(sourceKey, onlinePages = 1, bypassCache = false, env = null, ctx = null) {
  const src = SOURCE_BY_KEY[sourceKey];
  if (!src) return [];
  const key = `src_v4_${sourceKey}_p${onlinePages}`;
  const ttl = sourceKey === "online" ? ONLINE_CACHE_TTL_SEC : CACHE_TTL_SEC;

  if (onlinePages === 1 && !bypassCache) {
    const edgeHit = await getEdgeCache(key);
    if (edgeHit && edgeHit.length) return edgeHit;
    const snap = await loadHubSnapshot(env);
    const age = snap && snap.savedAt ? Date.now() - snap.savedAt : 9e9;
    const snapItems = snap && snap.bySource && snap.bySource[sourceKey];
    if (Array.isArray(snapItems) && snapItems.length && age <= SNAPSHOT_SWR_MAX_AGE_MS) {
      if (age >= SNAPSHOT_BG_REFRESH_MS && ctx && typeof ctx.waitUntil === "function") {
        ctx.waitUntil(
          fetchSource(src, 1, env, false)
            .then(async (r) => {
              if (r.ok && !r.fallback && r.items.length) {
                await putEdgeCache(key, r.items, ttl);
                await saveHubSnapshot(env, { [sourceKey]: r.items }, [{
                  key: sourceKey, ok: true, fallback: false, ms: r.ms,
                  count: r.items.length, latestDate: r.items[0].date, error: "",
                }], false);
              }
            })
            .catch(() => {})
        );
      }
      return snapItems;
    }
  }

  const r = await fetchSource(src, onlinePages, env, false);
  const sorted = r.items.sort((a, b) => b.ts - a.ts);
  if (sorted.length) {
    await putEdgeCache(key, sorted, ttl);
    if (onlinePages === 1 && !r.fallback && env) {
      await saveHubSnapshot(env, { [sourceKey]: sorted }, [{
        key: sourceKey, ok: true, fallback: false, ms: r.ms,
        count: sorted.length, latestDate: sorted[0].date, error: "",
      }], false);
    }
  }
  return sorted;
}

function mergeAndDedupe(bySource, days = null) {
  let cutoffTs = null;
  if (days !== null) {
    const c = vnToday();
    c.setUTCDate(c.getUTCDate() - days);
    cutoffTs = c.getTime();
  }
  const orderedKeys = [...SOURCES].sort((a, b) => a.priority - b.priority).map((s) => s.key);
  const byFp = new Map();
  const out = [];
  const FOURTEEN_DAYS_MS = 14 * 86400 * 1000;

  for (const k of orderedKeys) {
    for (const it of (bySource[k] || [])) {
      if (cutoffTs !== null && it.ts < cutoffTs) continue;
      const fp = normalizeTitleKey(it.title);
      if (fp && byFp.has(fp)) {
        const ex = byFp.get(fp);
        if (ex.source !== k && Math.abs(it.ts - ex.ts) <= FOURTEEN_DAYS_MS) {
          if (!ex.alsoIn.includes(k)) ex.alsoIn.push(k);
          if (it.ts > ex.ts) {
            ex.ts = it.ts;
            ex.date = it.date;
          }
          continue;
        }
      }
      const copy = { ...it, alsoIn: [] };
      if (fp && !byFp.has(fp)) byFp.set(fp, copy);
      out.push(copy);
    }
  }
  out.sort((a, b) => {
    if (b.ts !== a.ts) return b.ts - a.ts;
    const pa = (SOURCE_BY_KEY[a.source] || { priority: 99 }).priority;
    const pb = (SOURCE_BY_KEY[b.source] || { priority: 99 }).priority;
    return pa - pb;
  });
  return out;
}

// ---------------------------------------------------------------- Instant Detail & PDF Reader

async function fetchArticleDetailUncached(code, id) {
  const route = DETAIL_ROUTES[code];
  if (!route) throw new Error("Mã nguồn không hợp lệ");
  const src = SOURCE_BY_KEY[route.source];

  if (code === "onl") {
    const msgUrl = `https://online.hub.edu.vn/Messages.aspx?id=${id}`;
    const c1 = new AbortController();
    const t1 = setTimeout(() => c1.abort(), 6000);
    let r1;
    try {
      r1 = await fetch(msgUrl, {
        redirect: "manual",
        signal: c1.signal,
        headers: {
          "User-Agent": UA,
          "Accept-Language": "vi-VN,vi;q=0.9,en;q=0.8",
          "Accept-Encoding": "gzip, deflate, br",
        },
      });
    } finally {
      clearTimeout(t1);
    }
    const sc = r1.headers.get("set-cookie") || "";
    const cookie = sc ? sc.split(";")[0].trim() : "";
    let dHtml = "";
    if (r1.status >= 300 && r1.status < 400) {
      try { if (r1.body) await r1.body.cancel(); } catch (_) {}
      const loc = r1.headers.get("location") || ONLINE_HOME;
      const nextUrl = loc.startsWith("http") ? loc : new URL(loc, ONLINE_HOME).href;
      const r2 = await fetchHTML(nextUrl, null, cookie, 6500, 1);
      dHtml = r2.html;
    } else {
      dHtml = await r1.text();
    }

    const mSub = dHtml.match(/id="[^"]*lblMessageSubject"[^>]*>([\s\S]*?)<\/span>/i);
    const mDate = dHtml.match(/id="[^"]*lblDate"[^>]*>([\s\S]*?)<\/span>/i);
    const mSender = dHtml.match(/id="[^"]*lblSenderName"[^>]*>([\s\S]*?)<\/span>/i);
    const mBody = dHtml.match(/id="[^"]*lblMessageBody"[^>]*>([\s\S]*?)<\/span>/i);

    const title = mSub ? cleanText(mSub[1]) : `Thông báo #${id}`;
    const date = mDate ? cleanText(mDate[1]) : "—";
    const sender = mSender ? cleanText(mSender[1]) : "";
    const bodyHtml = mBody ? mBody[1] : "";

    const pdfs = [];
    const extraLinks = [];
    const linkRe = /<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
    let lm;
    while ((lm = linkRe.exec(bodyHtml)) !== null) {
      let href = decodeEntities(lm[1]).trim();
      const label = cleanText(lm[2]) || "Xem chi tiết";
      if (!href || href.startsWith("javascript:") || href.startsWith("#")) continue;
      if (href.startsWith("/")) href = "https://online.hub.edu.vn" + href;
      if (/\.(?:pdf|docx?|xlsx?|zip|rar)(?:\?|$)/i.test(href)) {
        if (!pdfs.includes(href)) pdfs.push(href);
      } else if (/^https?:\/\//i.test(href) && !extraLinks.some((x) => x.url === href)) {
        extraLinks.push({ url: href, label: label.slice(0, 32) });
      }
    }
    const bodyText = cleanText(bodyHtml);
    return {
      source: "online",
      sourceName: src.name,
      sourceEmoji: src.emoji,
      title,
      date,
      sender,
      url: msgUrl,
      webUrl: msgUrl,
      bodyText,
      deadline: extractDeadline(title + " " + bodyText),
      pdfs,
      downloads: [],
      extraLinks,
    };
  }

  // DNN CMS portals (*.hub.edu.vn)
  const shortUrl = `${route.base}/${route.section}/x-${id}.html`;
  const resp = await fetchHTML(shortUrl);
  const html = resp.html;

  const mCanon = html.match(/<link[^>]+rel=['"]canonical['"][^>]+href=['"]([^'"]+)['"]/i) ||
                 html.match(/<meta[^>]+property=['"]og:url['"][^>]+content=['"]([^'"]+)['"]/i);
  const canonicalUrl = mCanon ? decodeEntities(mCanon[1]).trim() : shortUrl;

  const mTitle = html.match(/<h1[^>]*class="[^"]*news-detail-title[^"]*"[^>]*>([\s\S]*?)<\/h1>/i) ||
                 html.match(/<meta[^>]+property=['"]og:title['"][^>]+content=['"]([^'"]+)['"]/i);
  const title = mTitle ? cleanText(mTitle[1]) : `Thông báo #${id}`;

  let date = "—";
  const mPub = html.match(/article:published_time['"][^>]+content=['"](\d{4})-(\d{2})-(\d{2})/i);
  if (mPub) date = `${mPub[3]}/${mPub[2]}/${mPub[1]}`;

  const fcMatch = html.match(/<div class="full-content">([\s\S]*?)<div class="(?:attach|news-tags|social|share|box-new-notification)/i);
  const bodyHtml = fcMatch ? fcMatch[1] : "";

  const pdfs = [];
  const pdfRe = /(https?:\/\/[^\s"'<>]+\.(?:pdf|docx?|xlsx?|zip|rar))/gi;
  let pm;
  while ((pm = pdfRe.exec(bodyHtml)) !== null) {
    const u = decodeEntities(pm[1]);
    if (!pdfs.includes(u)) pdfs.push(u);
  }

  const downloads = [];
  const dlRe = /download\(["']([^"']+)["']\)/g;
  let dm;
  while ((dm = dlRe.exec(html)) !== null) {
    const u = `${route.base}/taifiledinhkem/tai-file-${dm[1]}`;
    if (!downloads.includes(u)) downloads.push(u);
  }

  const cleanedHtml = bodyHtml
    .replace(/<div class="attach"[\s\S]*$/i, "")
    .replace(/<table[^>]*filedinhkem_table[\s\S]*?<\/table>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n");
  const bodyText = decodeEntities(cleanedHtml.replace(/<[^>]+>/g, " "))
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .replace(/\bFile đính kèm\b[\s\S]*$/i, "")
    .trim();

  return {
    source: route.source,
    sourceName: src.name,
    sourceEmoji: src.emoji,
    title,
    date,
    sender: "",
    url: canonicalUrl,
    webUrl: canonicalUrl,
    bodyText,
    deadline: extractDeadline(title + " " + bodyText),
    pdfs,
    downloads,
    extraLinks: [],
  };
}

async function fetchArticleDetail(code, id, bypassCache = false) {
  return await cachedJson(
    `detail_v3_${code}_${id}`,
    () => fetchArticleDetailUncached(code, id),
    bypassCache,
    DETAIL_CACHE_TTL_SEC
  );
}

// ---------------------------------------------------------------- Telegram API Wrappers

async function tgApi(env, method, payload) {
  const url = `https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({ ok: false, description: "Invalid JSON" }));
  if (!data.ok && !String(data.description || "").includes("message is not modified")) {
    log("tgApi error", method, data.description);
  }
  return data;
}

async function sendMsg(env, chatId, text, replyMarkup = null, extra = {}) {
  const payload = Object.assign(
    {
      chat_id: chatId,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    },
    extra
  );
  if (!payload.message_thread_id) delete payload.message_thread_id;
  if (replyMarkup) payload.reply_markup = replyMarkup;
  return await tgApi(env, "sendMessage", payload);
}

async function editMsg(env, chatId, messageId, text, replyMarkup = null) {
  const payload = {
    chat_id: chatId,
    message_id: messageId,
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
  };
  if (replyMarkup) payload.reply_markup = replyMarkup;
  const r = await tgApi(env, "editMessageText", payload);
  if (!r.ok && !String(r.description || "").includes("message is not modified")) {
    return await sendMsg(env, chatId, text, replyMarkup);
  }
  return r;
}

async function answerCb(env, callbackQueryId, text = "", showAlert = false) {
  return await tgApi(env, "answerCallbackQuery", {
    callback_query_id: callbackQueryId,
    text,
    show_alert: showAlert,
  });
}

async function sendPhotoMsg(env, chatId, photoFileId, caption, replyMarkup = null, extra = {}) {
  const payload = Object.assign(
    {
      chat_id: chatId,
      photo: photoFileId,
      caption: String(caption || "").slice(0, 1020),
      parse_mode: "HTML",
    },
    extra
  );
  if (!payload.message_thread_id) delete payload.message_thread_id;
  if (replyMarkup) payload.reply_markup = replyMarkup;
  return await tgApi(env, "sendPhoto", payload);
}

async function sendPhotoMultipart(env, chatId, photoUrl, caption, replyMarkup = null, extra = {}) {
  try {
    const resp = await fetch(photoUrl, { redirect: "follow", headers: { "User-Agent": UA } });
    if (!resp.ok) return { ok: false, description: `Photo download HTTP ${resp.status}` };
    const blob = new Blob([await resp.arrayBuffer()], { type: "image/jpeg" });
    const form = new FormData();
    form.append("chat_id", String(chatId));
    form.append("photo", blob, "HUB-News-Lich-Hoc-Ket-Qua.jpg");
    form.append("caption", String(caption || "").slice(0, 1020));
    form.append("parse_mode", "HTML");
    if (extra && extra.message_thread_id) form.append("message_thread_id", String(extra.message_thread_id));
    if (replyMarkup) form.append("reply_markup", JSON.stringify(replyMarkup));
    const tgRes = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendPhoto`, {
      method: "POST",
      body: form,
    });
    return await tgRes.json().catch(() => ({ ok: false, description: "Invalid JSON" }));
  } catch (e) {
    return { ok: false, description: String((e && e.message) || e) };
  }
}

async function sendVideoMsg(env, chatId, video, caption = "", replyMarkup = null, extra = {}) {
  const payload = Object.assign(
    {
      chat_id: chatId,
      video,
      caption: String(caption || "").slice(0, 1020),
      parse_mode: "HTML",
      supports_streaming: true,
      width: 1920,
      height: 1080,
      duration: 34,
    },
    extra
  );
  if (!payload.message_thread_id) delete payload.message_thread_id;
  if (replyMarkup) payload.reply_markup = replyMarkup;
  return await tgApi(env, "sendVideo", payload);
}

async function sendVideoMultipart(env, chatId, videoUrl, caption = "", replyMarkup = null, extra = {}) {
  try {
    const resp = await fetch(videoUrl, { redirect: "follow", headers: { "User-Agent": UA } });
    if (!resp.ok) return { ok: false, description: `Video download HTTP ${resp.status}` };
    const blob = new Blob([await resp.arrayBuffer()], { type: "video/mp4" });
    const form = new FormData();
    form.append("chat_id", String(chatId));
    form.append("video", blob, "HUB-News-Huong-Dan-Lich-Hoc.mp4");
    form.append("caption", String(caption || "").slice(0, 1020));
    form.append("parse_mode", "HTML");
    form.append("supports_streaming", "true");
    form.append("width", "1920");
    form.append("height", "1080");
    form.append("duration", "34");
    if (extra && extra.message_thread_id) form.append("message_thread_id", String(extra.message_thread_id));
    if (replyMarkup) form.append("reply_markup", JSON.stringify(replyMarkup));
    const tgRes = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendVideo`, {
      method: "POST",
      body: form,
    });
    return await tgRes.json().catch(() => ({ ok: false, description: "Invalid JSON" }));
  } catch (e) {
    return { ok: false, description: String((e && e.message) || e) };
  }
}

function scheduleGuideVideoCaption() {
  return [
    "🎬 <b>Video hướng dẫn: Lịch học cá nhân (12 tiếng &amp; 1 tiếng)</b>",
    "Xem nhanh 6 bước tải tệp <code>Print_.htm</code> từ Online HUB và gửi vào BOT.",
    "⚠️ <b>Lưu ý bước cuối:</b> Sau khi nạp xong, nhớ bấm <b>📚 Tất cả môn</b> kiểm tra đủ lịch và giữ <b>Nhắc giờ: Đang bật</b> để BOT không bỏ sót thông báo.",
  ].join("\n");
}

async function sendScheduleGuideVideo(env, chatId, extra = {}) {
  if (!env || !env.BOT_TOKEN || !chatId) return { ok: false, description: "Missing env/chatId" };
  const caption = scheduleGuideVideoCaption();
  let cachedId = "";
  try {
    const edgeHit = await getEdgeCache("sched_guide_video_id_v1");
    if (edgeHit && typeof edgeHit.fileId === "string" && edgeHit.fileId) {
      cachedId = edgeHit.fileId;
    } else if (env.SUBSCRIBERS_KV) {
      cachedId = String((await env.SUBSCRIBERS_KV.get(SCHEDULE_GUIDE_VIDEO_KV_KEY).catch(() => "")) || "").trim();
      if (cachedId) await putEdgeCache("sched_guide_video_id_v1", { fileId: cachedId }, 3600);
    }
  } catch (_) {}

  if (cachedId) {
    const rCached = await sendVideoMsg(env, chatId, cachedId, caption, null, extra);
    if (rCached && rCached.ok) return rCached;
  }

  let r = await sendVideoMsg(env, chatId, SCHEDULE_GUIDE_VIDEO_URL, caption, null, extra);
  if (!r || !r.ok) {
    r = await sendVideoMultipart(env, chatId, SCHEDULE_GUIDE_VIDEO_URL, caption, null, extra);
  }
  const newFileId = r && r.ok && r.result && r.result.video && r.result.video.file_id;
  if (newFileId) {
    await putEdgeCache("sched_guide_video_id_v1", { fileId: newFileId }, 3600);
    if (env.SUBSCRIBERS_KV) {
      await env.SUBSCRIBERS_KV.put(SCHEDULE_GUIDE_VIDEO_KV_KEY, String(newFileId)).catch(() => {});
    }
  }
  return r;
}

function buildScheduleFeatureAnnouncementCaption() {
  return [
    "📣 <b>TÍNH NĂNG MỚI · LỊCH HỌC CÁ NHÂN</b>",
    LINE,
    `<b>${BOT_BRAND}</b> vừa ra mắt chức năng <b>Lịch học cá nhân</b> — tự động nhắc riêng từng sinh viên trước <b>12 tiếng</b> và <b>1 tiếng</b> trước giờ vào lớp (Ca Sáng <b>07:00</b> · Ca Chiều <b>13:00</b>).`,
    "",
    "<b>Cách sử dụng nhanh (4 bước):</b>",
    "1. Đăng nhập <b>Online HUB</b> → mục <b>Thời khóa biểu - Lịch thi</b>.",
    "2. Chọn đúng học kỳ → bấm <b>In thời khóa biểu</b> → bấm <b>Cancel</b> đóng hộp thoại in.",
    "3. Chuột phải chọn <b>Save as (Ctrl+S)</b> lưu tệp <code>Print_.htm</code>.",
    "4. Gửi trực tiếp tệp <code>Print_.htm</code> vào tin nhắn riêng với <b>@viethubnews_bot</b>.",
    "",
    "⚠️ <b>LƯU Ý BƯỚC CUỐI BẮT BUỘC:</b>",
    "Sau khi nạp xong, hãy bấm nút <b>📚 Tất cả môn</b> để kiểm tra đầy đủ tất cả các môn học và đảm bảo <b>Nhắc giờ: Đang bật</b> — nếu quên bước này mà thiếu môn hoặc tắt nhắc thì BOT sẽ không thông báo!",
    "",
    "👇 Ảnh trên là kết quả thực tế. Bấm nút bên dưới để mở ngay kèm video hướng dẫn chi tiết.",
  ].join("\n");
}

function buildScheduleFeatureAnnouncementPlain() {
  return [
    "TÍNH NĂNG MỚI: LỊCH HỌC CÁ NHÂN (NHẮC TRƯỚC 12 TIẾNG & 1 TIẾNG)",
    "HUB News vừa ra mắt chức năng Lịch học cá nhân — tự động nhắc riêng từng sinh viên trước 12 tiếng và 1 tiếng trước giờ vào lớp (Ca Sáng 07:00, Ca Chiều 13:00).",
    "Cách sử dụng: (1) Đăng nhập Online HUB → Thời khóa biểu - Lịch thi; (2) Chọn đúng học kỳ → bấm In thời khóa biểu → bấm Cancel đóng hộp thoại in; (3) Chuột phải chọn Save as (Ctrl+S) lưu tệp Print_.htm; (4) Gửi tệp Print_.htm vào chat riêng với @viethubnews_bot hoặc nhập trong ứng dụng HUB News.",
    "LƯU Ý BƯỚC CUỐI BẮT BUỘC: Sau khi nạp xong, nhớ bấm Tất cả môn để kiểm tra đầy đủ danh sách môn học và đảm bảo Nhắc giờ đang bật — nếu quên bước này mà thiếu môn hoặc tắt nhắc thì BOT sẽ không thông báo!",
  ].join("\n\n");
}

async function runScheduleFeatureAnnouncement(env, opts = {}) {
  if (!opts.skipRecord) {
    await recordAdminAnnouncement(env, {
      text: buildScheduleFeatureAnnouncementPlain(),
      urgent: false,
    });
  }
  const users = await listAllSubscribers(env, true);
  const targets = users.filter((u) => u.subscribed !== false && !u.blocked);
  const botMeta = await getBotMeta(env);
  const botUsername = (botMeta && botMeta.username) || "viethubnews_bot";
  const caption = buildScheduleFeatureAnnouncementCaption();

  const privateMarkup = {
    inline_keyboard: [
      [{ text: "⏰ Mở Lịch học cá nhân", callback_data: "sched:home" }],
      [
        { text: "🎬 Xem video hướng dẫn", callback_data: "sched:video" },
        { text: "📌 Menu", callback_data: "m:home" },
      ],
    ],
  };
  const groupMarkup = {
    inline_keyboard: [
      [{ text: "⏰ Mở chat riêng cài Lịch học", url: `https://t.me/${botUsername}?start=lichhoc` }],
      [{ text: "📌 Menu", callback_data: "m:home" }],
    ],
  };

  let photoSource = "";
  if (env && env.SUBSCRIBERS_KV) {
    photoSource = String((await env.SUBSCRIBERS_KV.get(SCHEDULE_RESULT_PHOTO_KV_KEY).catch(() => "")) || "").trim();
  }
  if (!photoSource) photoSource = SCHEDULE_RESULT_PHOTO_URL;

  let sent = 0;
  let blocked = 0;
  let failed = 0;
  let photoCached = Boolean(photoSource && !photoSource.startsWith("http"));

  const sendOne = async (u) => {
    const markup = isGroupRecord(u) ? groupMarkup : privateMarkup;
    let res = await deliverToTarget(env, u, caption, markup, photoSource);
    if (res.status === "failed" && photoSource.startsWith("http")) {
      const extra = u.threadId ? { message_thread_id: u.threadId } : {};
      const rMp = await sendPhotoMultipart(env, u.id, SCHEDULE_RESULT_PHOTO_URL, caption, markup, extra);
      if (rMp && rMp.ok) res = { status: "sent", res: rMp };
    }
    if (res.status === "sent") {
      sent += 1;
      if (!photoCached && res.res && res.res.result && Array.isArray(res.res.result.photo) && res.res.result.photo.length) {
        const fid = res.res.result.photo[res.res.result.photo.length - 1].file_id;
        if (fid) {
          photoSource = fid;
          photoCached = true;
          if (env && env.SUBSCRIBERS_KV) {
            await env.SUBSCRIBERS_KV.put(SCHEDULE_RESULT_PHOTO_KV_KEY, String(fid)).catch(() => {});
          }
        }
      }
    } else if (res.status === "blocked") {
      blocked += 1;
    } else {
      failed += 1;
    }
  };

  // Gửi mục tiêu đầu tiên trước để lấy photo file_id cache cho toàn bộ các đợt sau
  if (targets.length > 0 && !photoCached) {
    await sendOne(targets[0]);
  }
  const rest = targets.length > 0 && (sent + blocked + failed === 1) ? targets.slice(1) : targets;
  for (let i = 0; i < rest.length; i += 20) {
    const batch = rest.slice(i, i + 20);
    await Promise.all(batch.map((u) => sendOne(u)));
  }

  return {
    ok: true,
    total: targets.length,
    sent,
    blocked,
    failed,
    photoCached,
    recorded: !opts.skipRecord,
  };
}

function buildScheduleVideoBroadcastCaption() {
  return [
    "🎬 <b>VIDEO HƯỚNG DẪN · LỊCH HỌC CÁ NHÂN</b>",
    LINE,
    `Xem nhanh 33 giây hướng dẫn chi tiết cách tải tệp <code>Print_.htm</code> từ <b>Online HUB</b> và cài đặt nhắc lịch học tự động trước <b>12 tiếng</b> và <b>1 tiếng</b> (Ca Sáng <b>07:00</b> · Ca Chiều <b>13:00</b>).`,
    "",
    "⚠️ <b>LƯU Ý BƯỚC CUỐI BẮT BUỘC:</b>",
    "Sau khi gửi tệp <code>Print_.htm</code> vào chat riêng với <b>@viethubnews_bot</b>, nhớ bấm nút <b>📚 Tất cả môn</b> kiểm tra đầy đủ danh sách môn học và giữ trạng thái <b>Nhắc giờ: Đang bật</b> — nếu quên bước này mà thiếu môn hoặc tắt nhắc thì BOT sẽ không thông báo!",
    "",
    "👇 Bấm nút bên dưới để mở ngay chức năng <b>Lịch học cá nhân</b>.",
  ].join("\n");
}

async function runScheduleVideoBroadcast(env) {
  const users = await listAllSubscribers(env, true);
  const targets = users.filter((u) => u.subscribed !== false && !u.blocked);
  const botMeta = await getBotMeta(env);
  const botUsername = (botMeta && botMeta.username) || "viethubnews_bot";
  const caption = buildScheduleVideoBroadcastCaption();

  const privateMarkup = {
    inline_keyboard: [
      [{ text: "⏰ Mở Lịch học cá nhân", callback_data: "sched:home" }],
      [{ text: "📌 Menu", callback_data: "m:home" }],
    ],
  };
  const groupMarkup = {
    inline_keyboard: [
      [{ text: "⏰ Mở chat riêng cài Lịch học", url: `https://t.me/${botUsername}?start=lichhoc` }],
      [{ text: "📌 Menu", callback_data: "m:home" }],
    ],
  };

  let videoSource = "";
  if (env && env.SUBSCRIBERS_KV) {
    videoSource = String((await env.SUBSCRIBERS_KV.get(SCHEDULE_GUIDE_VIDEO_KV_KEY).catch(() => "")) || "").trim();
  }
  let videoCached = Boolean(videoSource && !videoSource.startsWith("http"));
  if (!videoSource) videoSource = SCHEDULE_GUIDE_VIDEO_URL;

  let sent = 0;
  let blocked = 0;
  let failed = 0;
  let lastError = "";

  const sendVideoToTarget = async (u) => {
    const markup = isGroupRecord(u) ? groupMarkup : privateMarkup;
    const extra = u.threadId ? { message_thread_id: u.threadId } : {};
    let r = await sendVideoMsg(env, u.id, videoSource, caption, markup, extra);
    if ((!r || !r.ok) && videoSource.startsWith("http")) {
      r = await sendVideoMultipart(env, u.id, SCHEDULE_GUIDE_VIDEO_URL, caption, markup, extra);
    }
    if (r && r.ok) {
      sent += 1;
      const fid = r.result && r.result.video && r.result.video.file_id;
      if (!videoCached && fid) {
        videoSource = String(fid);
        videoCached = true;
        await putEdgeCache("sched_guide_video_id_v1", { fileId: videoSource }, 3600);
        if (env && env.SUBSCRIBERS_KV) {
          await env.SUBSCRIBERS_KV.put(SCHEDULE_GUIDE_VIDEO_KV_KEY, videoSource).catch(() => {});
        }
      }
      return;
    }

    const desc = String((r && r.description) || "").toLowerCase();
    const migrateId = r && r.parameters && r.parameters.migrate_to_chat_id;
    if (migrateId) {
      await migrateSubscriberChat(env, u.id, migrateId, u.name || "");
      const rMig = await sendVideoMsg(env, String(migrateId), videoSource, caption, markup);
      if (rMig && rMig.ok) { sent += 1; return; }
    }
    if (u.threadId && (desc.includes("thread not found") || desc.includes("topic_closed") || desc.includes("topic closed"))) {
      await setGroupTopic(env, u.id, null);
      const rFb = await sendVideoMsg(env, u.id, videoSource, caption, markup);
      if (rFb && rFb.ok) { sent += 1; return; }
    }
    if (
      desc.includes("blocked") ||
      desc.includes("deactivated") ||
      desc.includes("chat not found") ||
      desc.includes("kicked") ||
      desc.includes("not a member") ||
      desc.includes("upgraded to a supergroup")
    ) {
      await setUserSubscription(env, u.id, false, true);
      blocked += 1;
      return;
    }
    failed += 1;
    lastError = String((r && r.description) || "sendVideo failed");
  };

  // Gửi tuần tự cho đến khi cache được video file_id (thường ngay mục tiêu đầu tiên), sau đó gửi song song tức thì
  let idx = 0;
  while (idx < targets.length && !videoCached) {
    await sendVideoToTarget(targets[idx]);
    idx += 1;
  }
  const rest = targets.slice(idx);
  for (let i = 0; i < rest.length; i += 15) {
    const batch = rest.slice(i, i + 15);
    await Promise.all(batch.map((u) => sendVideoToTarget(u)));
  }

  return {
    ok: true,
    total: targets.length,
    sent,
    blocked,
    failed,
    videoCached,
    lastError,
  };
}

function isGroupChat(chat) {
  return Boolean(chat && (chat.type === "group" || chat.type === "supergroup"));
}

function isGroupRecord(u) {
  return Boolean(u && (u.type === "group" || u.type === "supergroup"));
}

async function getBotMeta(env, refresh = false) {
  if (!refresh) {
    const edge = await getEdgeCache("bot_meta_v1");
    if (edge && edge.username) return edge;
    if (env && env.SUBSCRIBERS_KV) {
      const stored = await env.SUBSCRIBERS_KV.get("cfg:bot_meta", { type: "json" }).catch(() => null);
      if (stored && stored.username) {
        await putEdgeCache("bot_meta_v1", stored, 300);
        return stored;
      }
    }
  }
  if (!env || !env.BOT_TOKEN) return { id: "", username: "" };
  const me = await tgApi(env, "getMe", {});
  if (me && me.ok && me.result) {
    const meta = {
      id: String(me.result.id || ""),
      username: String(me.result.username || ""),
      canJoinGroups: Boolean(me.result.can_join_groups),
      canReadAllGroupMessages: Boolean(me.result.can_read_all_group_messages),
    };
    await putEdgeCache("bot_meta_v1", meta, 300);
    if (env.SUBSCRIBERS_KV) {
      await env.SUBSCRIBERS_KV.put("cfg:bot_meta", JSON.stringify(meta)).catch(() => {});
    }
    return meta;
  }
  return { id: "", username: "" };
}

async function canManageGroup(env, chat, userId) {
  if (!isGroupChat(chat)) return true;
  if (!userId) return false;
  if (await isAdminUser(env, userId)) return true;
  if (chat.all_members_are_administrators) return true;
  const r = await tgApi(env, "getChatMember", { chat_id: chat.id, user_id: userId });
  const st = r && r.ok && r.result && r.result.status;
  return st === "creator" || st === "administrator";
}

// ---------------------------------------------------------------- Subscribers & Admin (Cloudflare KV)

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function getEnvAdminIds(env) {
  const raw = String((env && env.ADMIN_CHAT_ID) || "").trim();
  return raw ? raw.split(",").map((s) => s.trim()).filter(Boolean) : [];
}

async function getAdminIds(env) {
  const set = new Set(getEnvAdminIds(env));
  if (env && env.SUBSCRIBERS_KV) {
    try {
      const stored = await env.SUBSCRIBERS_KV.get("cfg:admins", { type: "json" });
      if (Array.isArray(stored)) stored.forEach((id) => set.add(String(id)));
    } catch (_) {}
  }
  return Array.from(set);
}

async function isAdminUser(env, userId) {
  if (!userId) return false;
  const admins = await getAdminIds(env);
  return admins.includes(String(userId));
}

async function claimAdminWithPin(env, userId, pin) {
  if (!env || !env.SUBSCRIBERS_KV || !env.ADMIN_SETUP_PIN) return { ok: false, reason: "no_pin" };
  const existing = await env.SUBSCRIBERS_KV.get("cfg:admins", { type: "json" }).catch(() => null);
  if (Array.isArray(existing) && existing.length > 0) {
    return { ok: false, reason: "already_claimed" };
  }
  if (String(pin || "").trim() !== String(env.ADMIN_SETUP_PIN).trim()) {
    return { ok: false, reason: "wrong_pin" };
  }
  await env.SUBSCRIBERS_KV.put("cfg:admins", JSON.stringify([String(userId)]));
  return { ok: true };
}

async function trackSubscriber(env, chat, fromUser = null, forceActivate = false) {
  if (!env || !env.SUBSCRIBERS_KV || !chat || !chat.id) return null;
  const id = String(chat.id);
  const key = `u:${id}`;
  const nowIso = new Date().toISOString();
  const group = isGroupChat(chat);
  const fullName = group
    ? (String(chat.title || "").trim() || `Nhóm ${id}`)
    : (
        [chat.first_name || (fromUser && fromUser.first_name), chat.last_name || (fromUser && fromUser.last_name)]
          .filter(Boolean)
          .join(" ")
          .trim() || chat.title || `User ${id}`
      );
  const username = group
    ? (chat.username || "")
    : (chat.username || (fromUser && fromUser.username) || "");

  try {
    const existing = await env.SUBSCRIBERS_KV.get(key, { type: "json" });
    if (existing) {
      const ageMs = existing.lastSeen ? Date.now() - Date.parse(existing.lastSeen) : 9e9;
      const needsUpdate =
        forceActivate ||
        existing.blocked ||
        existing.name !== fullName ||
        existing.username !== username ||
        (chat.type && existing.type !== chat.type) ||
        ageMs > 6 * 3600 * 1000;
      if (!needsUpdate) return existing;
      const updated = {
        ...existing,
        name: fullName,
        username,
        type: chat.type || existing.type || "private",
        subscribed: forceActivate ? true : (existing.blocked ? true : existing.subscribed !== false),
        blocked: false,
        lastSeen: nowIso,
      };
      await env.SUBSCRIBERS_KV.put(key, JSON.stringify(updated));
      await deleteEdgeCache("subscribers_list_v1");
      return updated;
    }
    const created = {
      id,
      type: chat.type || "private",
      name: fullName,
      username,
      subscribed: true,
      blocked: false,
      threadId: null,
      joinedAt: nowIso,
      lastSeen: nowIso,
    };
    await env.SUBSCRIBERS_KV.put(key, JSON.stringify(created));
    await deleteEdgeCache("subscribers_list_v1");
    return created;
  } catch (e) {
    log("trackSubscriber error", e);
    return null;
  }
}

async function migrateSubscriberChat(env, oldChatId, newChatId, title = "") {
  if (!env || !env.SUBSCRIBERS_KV || !oldChatId || !newChatId) return null;
  const oldKey = `u:${oldChatId}`;
  const newKey = `u:${newChatId}`;
  try {
    const existing = await env.SUBSCRIBERS_KV.get(oldKey, { type: "json" }).catch(() => null);
    const nowIso = new Date().toISOString();
    const migrated = {
      ...(existing || {}),
      id: String(newChatId),
      type: "supergroup",
      name: String(title || (existing && existing.name) || `Nhóm ${newChatId}`).trim(),
      subscribed: existing ? existing.subscribed !== false : true,
      blocked: false,
      joinedAt: (existing && existing.joinedAt) || nowIso,
      lastSeen: nowIso,
    };
    await env.SUBSCRIBERS_KV.put(newKey, JSON.stringify(migrated));
    if (String(oldChatId) !== String(newChatId)) {
      await env.SUBSCRIBERS_KV.delete(oldKey).catch(() => {});
    }
    await deleteEdgeCache("subscribers_list_v1");
    return migrated;
  } catch (e) {
    log("migrateSubscriberChat error", e);
    return null;
  }
}

async function setGroupTopic(env, chatId, threadId) {
  if (!env || !env.SUBSCRIBERS_KV || !chatId) return null;
  const key = `u:${chatId}`;
  try {
    const existing = (await env.SUBSCRIBERS_KV.get(key, { type: "json" }).catch(() => null)) || {
      id: String(chatId),
      type: "supergroup",
      name: `Nhóm ${chatId}`,
      username: "",
      subscribed: true,
      blocked: false,
      joinedAt: new Date().toISOString(),
    };
    const updated = {
      ...existing,
      threadId: threadId ? Number(threadId) : null,
      lastSeen: new Date().toISOString(),
    };
    await env.SUBSCRIBERS_KV.put(key, JSON.stringify(updated));
    await deleteEdgeCache("subscribers_list_v1");
    return updated;
  } catch (e) {
    log("setGroupTopic error", e);
    return null;
  }
}

async function setUserSubscription(env, chatId, subscribed, blocked = false) {
  if (!env || !env.SUBSCRIBERS_KV) return null;
  const key = `u:${chatId}`;
  try {
    const existing = (await env.SUBSCRIBERS_KV.get(key, { type: "json" })) || {
      id: String(chatId),
      type: "private",
      name: `User ${chatId}`,
      username: "",
      joinedAt: new Date().toISOString(),
    };
    const updated = {
      ...existing,
      subscribed: Boolean(subscribed),
      blocked: Boolean(blocked),
      lastSeen: new Date().toISOString(),
    };
    await env.SUBSCRIBERS_KV.put(key, JSON.stringify(updated));
    await deleteEdgeCache("subscribers_list_v1");
    return updated;
  } catch (e) {
    log("setUserSubscription error", e);
    return null;
  }
}

async function listAllSubscribers(env, bypassCache = false) {
  if (!env || !env.SUBSCRIBERS_KV) return [];
  return await cachedJson(
    "subscribers_list_v1",
    async () => {
      const keys = [];
      let cursor = undefined;
      for (let guard = 0; guard < 20; guard++) {
        const res = await env.SUBSCRIBERS_KV.list({ prefix: "u:", cursor });
        for (const k of (res.keys || [])) keys.push(k.name);
        if (res.list_complete || !res.cursor) break;
        cursor = res.cursor;
      }
      const users = [];
      for (let i = 0; i < keys.length; i += 25) {
        const batch = await Promise.all(
          keys.slice(i, i + 25).map((k) => env.SUBSCRIBERS_KV.get(k, { type: "json" }).catch(() => null))
        );
        for (const u of batch) {
          if (u && u.id) users.push(u);
        }
      }
      users.sort((a, b) => String(b.joinedAt || "").localeCompare(String(a.joinedAt || "")));
      return users;
    },
    bypassCache,
    SUBSCRIBERS_CACHE_TTL_SEC
  );
}

function formatBroadcastPayload(bodyText, urgent = false) {
  const header = urgent
    ? "🚨 <b>THÔNG BÁO KHẨN</b>"
    : "📣 <b>THÔNG BÁO TỪ QUẢN TRỊ VIÊN</b>";
  return [
    header,
    LINE,
    escapeHtml(bodyText),
    "",
    `<code>${vnNowLabel()}</code> · Admin ${AUTHOR_NAME}`,
  ].join("\n");
}

async function deliverToTarget(env, target, text, markup = null, photoFileId = "") {
  const extra = target.threadId ? { message_thread_id: target.threadId } : {};
  let r = photoFileId
    ? await sendPhotoMsg(env, target.id, photoFileId, text, markup, extra)
    : await sendMsg(env, target.id, text, markup, extra);
  if (r && r.ok) return { status: "sent", res: r };

  const desc = String((r && r.description) || "").toLowerCase();
  const migrateId = r && r.parameters && r.parameters.migrate_to_chat_id;
  if (migrateId) {
    await migrateSubscriberChat(env, target.id, migrateId, target.name || "");
    const rMig = photoFileId
      ? await sendPhotoMsg(env, String(migrateId), photoFileId, text, markup)
      : await sendMsg(env, String(migrateId), text, markup);
    return rMig && rMig.ok ? { status: "sent", res: rMig } : { status: "failed", res: rMig };
  }

  if (target.threadId && (desc.includes("thread not found") || desc.includes("topic_closed") || desc.includes("topic closed"))) {
    await setGroupTopic(env, target.id, null);
    const rFallback = photoFileId
      ? await sendPhotoMsg(env, target.id, photoFileId, text, markup)
      : await sendMsg(env, target.id, text, markup);
    if (rFallback && rFallback.ok) return { status: "sent", res: rFallback };
  }

  if (
    desc.includes("blocked") ||
    desc.includes("deactivated") ||
    desc.includes("chat not found") ||
    desc.includes("kicked") ||
    desc.includes("not a member") ||
    desc.includes("upgraded to a supergroup")
  ) {
    await setUserSubscription(env, target.id, false, true);
    return { status: "blocked", res: r };
  }
  return { status: "failed", res: r };
}

async function loadAdminAnnouncements(env) {
  if (!env || !env.SUBSCRIBERS_KV) return [];
  const edgeHit = await getEdgeCache("api_announcements_v1");
  if (Array.isArray(edgeHit)) return edgeHit;
  try {
    const list = await env.SUBSCRIBERS_KV.get("state:broadcasts_v1", { type: "json" });
    const safe = Array.isArray(list) ? list : [];
    await putEdgeCache("api_announcements_v1", safe, 30);
    return safe;
  } catch (_) {
    return [];
  }
}

async function recordAdminAnnouncement(env, draft) {
  if (!env || !env.SUBSCRIBERS_KV || !draft) return;
  const text = String(draft.text || "").trim();
  if (!text) return;
  try {
    const prev = (await env.SUBSCRIBERS_KV.get("state:broadcasts_v1", { type: "json" }).catch(() => null)) || [];
    const entry = {
      id: `bc_${Date.now()}`,
      text,
      urgent: Boolean(draft.urgent),
      createdAt: Date.now(),
      label: vnNowLabel(),
      author: AUTHOR_NAME,
    };
    const next = [entry, ...(Array.isArray(prev) ? prev : [])].slice(0, 20);
    await env.SUBSCRIBERS_KV.put("state:broadcasts_v1", JSON.stringify(next));
    await putEdgeCache("api_announcements_v1", next, 30);
  } catch (e) {
    log("recordAdminAnnouncement error", e);
  }
}

async function executeBroadcast(env, draft) {
  if (!draft || !draft.groupsOnly) {
    await recordAdminAnnouncement(env, draft);
  }
  const users = await listAllSubscribers(env);
  const onlyGroups = Boolean(draft && draft.groupsOnly);
  const targets = users.filter(
    (u) => u.subscribed !== false && !u.blocked && (!onlyGroups || isGroupRecord(u))
  );
  const formatted = formatBroadcastPayload(draft.text || "", Boolean(draft.urgent));
  const markup = {
    inline_keyboard: [[
      { text: "📌 Menu", callback_data: "m:home" },
      { text: "🔕 Tắt TB", callback_data: "user:notify_off" },
    ]],
  };

  let sent = 0;
  let blocked = 0;
  let failed = 0;

  for (let i = 0; i < targets.length; i += 20) {
    const batch = targets.slice(i, i + 20);
    await Promise.all(
      batch.map(async (u) => {
        const res = await deliverToTarget(env, u, formatted, markup, draft.photoFileId || "");
        if (res.status === "sent") sent += 1;
        else if (res.status === "blocked") blocked += 1;
        else failed += 1;
      })
    );
  }
  return { total: targets.length, sent, blocked, failed };
}

async function adminHomeView(env, adminId) {
  const users = await listAllSubscribers(env, true);
  const groups = users.filter((u) => isGroupRecord(u));
  const privates = users.filter((u) => !isGroupRecord(u));
  const activeGroups = groups.filter((u) => u.subscribed !== false && !u.blocked).length;
  const activePrivates = privates.filter((u) => u.subscribed !== false && !u.blocked).length;
  const active = activeGroups + activePrivates;
  const muted = users.length - active;
  const lastScan = env.SUBSCRIBERS_KV
    ? await env.SUBSCRIBERS_KV.get("state:last_scan", { type: "json" }).catch(() => null)
    : null;
  const scanMs = lastScan && lastScan.ms ? ` · ${lastScan.ms}ms` : "";
  const scanLine = lastScan
    ? `⚡ Tự động 5p: ${lastScan.okCount}/${lastScan.totalSources} cổng (<code>${lastScan.at}</code>${scanMs})`
    : "⚡ Tự động 5p: Cloudflare Cron";

  const textLines = [
    `<b>Quản trị · ${BOT_BRAND}</b>`,
    LINE,
    `👤 ${AUTHOR_NAME} · <code>${escapeHtml(adminId)}</code>`,
    `👥 Tổng: <b>${users.length}</b> (👤 ${privates.length} cá nhân · 👥 ${groups.length} nhóm)`,
    `🔔 Nhận tin: <b>${active}</b> (👤 ${activePrivates} · 👥 ${activeGroups}) · 🔕 ${muted}`,
    scanLine,
  ];
  if (lastScan && Array.isArray(lastScan.failed) && lastScan.failed.length) {
    textLines.push(`⚠️ Chậm/Lỗi: <code>${escapeHtml(lastScan.failed.slice(0, 3).join(", "))}</code>`);
  }
  textLines.push("", "Lệnh nhanh: <code>/bc nội dung</code> · <code>/bc! gửi ngay</code> · <code>/bcg chỉ nhóm</code>");
  const text = textLines.join("\n");

  const markup = {
    inline_keyboard: [
      [{ text: `📢 Phát thông báo (${active})`, callback_data: "adm:bc_ask" }],
      [
        { text: "🚨 Báo khẩn", callback_data: "adm:bc_urgent_ask" },
        { text: "🔄 Quét ngay", callback_data: "adm:scan_now" },
      ],
      [
        { text: `👥 Nhóm (${groups.length})`, callback_data: "adm:users:grp:1" },
        { text: `👤 Tất cả (${users.length})`, callback_data: "adm:users:all:1" },
      ],
      [
        { text: "🧪 Test Admin", callback_data: "adm:test_self" },
        { text: "🔄 Làm mới", callback_data: "adm:home" },
      ],
      [{ text: "⬅️ Menu", callback_data: "m:home" }],
    ],
  };
  return { text, markup };
}

// ---------------------------------------------------------------- Real-time 5-Minute Auto-Scanner (Cloudflare Cron)

function buildAutoPushCard(item, extraSources = [], detail = null) {
  const norm = stripAccents(item.title).toLowerCase();
  const cat = classifyItem(item.title, item.source, norm);
  const urgent = isUrgentTitle(item.title, norm);
  const src = SOURCE_BY_KEY[item.source] || { emoji: "🏛️", name: item.source, short: item.source };
  const headIcon = urgent ? "🚨" : cat.icon;

  const badges = ["<b>TIN MỚI</b>", `<code>${cat.tag}</code>`];
  if (urgent) badges.push("<b>LƯU Ý</b>");

  const srcNames = [`${src.emoji} ${src.name}`];
  for (const es of (extraSources || [])) {
    const cfg = SOURCE_BY_KEY[es];
    if (cfg && es !== item.source) srcNames.push(`${cfg.emoji} ${cfg.short}`);
  }

  const lines = [
    `${headIcon} <b>${escapeHtml(item.title)}</b>`,
    badges.join(" · "),
    LINE,
    `Nguồn: ${escapeHtml(srcNames.join(" · "))}`,
    `Ngày: <code>${escapeHtml(item.date)}</code>`,
  ];

  const pdfs = (detail && detail.pdfs) || [];
  const downloads = (detail && detail.downloads) || [];
  const extraLinks = (detail && detail.extraLinks) || [];
  if (detail && detail.sender) lines.push(`Đơn vị: ${escapeHtml(detail.sender)}`);
  if (detail && detail.deadline) lines.push(`Hạn: <b>${escapeHtml(detail.deadline)}</b>`);

  const attParts = [];
  if (pdfs.length) attParts.push(`${pdfs.length} PDF`);
  if (downloads.length) attParts.push(`${downloads.length} tệp`);
  if (attParts.length) lines.push(`Đính kèm: ${attParts.join(" · ")}`);

  const bodyText = (detail && detail.bodyText) || "";
  if (bodyText.length > 30 && !bodyText.toLowerCase().startsWith("sinh viên xem") && !bodyText.toLowerCase().startsWith("sv xem chi tiết")) {
    const preview = bodyText.length > 170 ? bodyText.slice(0, 167) + "..." : bodyText;
    lines.push("", escapeHtml(preview));
  }

  const kb = [];
  const cbView = `v:${item.code}:${item.id}`;
  if (new TextEncoder().encode(cbView).length <= 64) {
    kb.push([{
      text: (pdfs.length || downloads.length) ? "📄 Xem chi tiết & PDF" : "📄 Đọc nhanh",
      callback_data: cbView,
    }]);
  }
  const row2 = [];
  if (pdfs.length) {
    row2.push({ text: "📥 Mở PDF", url: pdfs[0] });
  } else if (downloads.length) {
    row2.push({ text: "📦 Tải tệp", url: downloads[0] });
  } else if (extraLinks.length) {
    row2.push({ text: "🔗 Chi tiết", url: extraLinks[0].url });
  } else {
    row2.push({ text: `${src.emoji} ${src.short}`, callback_data: `src:${item.source}:1` });
  }
  row2.push({ text: "🌐 Mở web", url: item.url });
  kb.push(row2);

  kb.push([
    item.source === "online"
      ? { text: "🔥 Tất cả cổng", callback_data: "list:all:latest:1" }
      : { text: "🏛️ Online HUB", callback_data: "src:online:1" },
    { text: "📌 Menu", callback_data: "m:home" },
  ]);
  return { text: lines.join("\n"), markup: { inline_keyboard: kb } };
}

async function runAutoMonitorCron(env, forceRecordScan = false) {
  if (!env || !env.BOT_TOKEN || !env.SUBSCRIBERS_KV) {
    return { ok: false, reason: "Missing BOT_TOKEN or SUBSCRIBERS_KV" };
  }

  const t0 = Date.now();
  // Giới hạn tối đa 4 kết nối song song (tránh vượt ngưỡng 6 socket của Cloudflare Workers & tránh nghẽn WAF trường)
  const resList = await runPool(SOURCES, FETCH_CONCURRENCY, (s) => fetchSource(s, 1, null, true));

  const bySource = {};
  const health = [];
  const failed = [];
  let okCount = 0;
  let onlineOk = false;
  for (const r of resList) {
    bySource[r.key] = r.items;
    health.push({
      key: r.key,
      ok: r.ok,
      fallback: false,
      ms: r.ms,
      count: r.items.length,
      latestDate: r.items[0] ? r.items[0].date : "—",
      error: r.error || "",
    });
    if (r.ok && r.items.length > 0) {
      okCount += 1;
      if (r.key === "online") onlineOk = true;
    } else {
      failed.push(`${r.key}:${String(r.error || "empty").slice(0, 18)}`);
    }
  }

  if (okCount > 0) {
    await saveHubSnapshot(env, bySource, health, forceRecordScan);
  }

  const prevState = (await env.SUBSCRIBERS_KV.get("state:seen_v1", { type: "json" }).catch(() => null)) || {
    sources: {},
    seenTitles: {},
  };
  const sourcesState = prevState.sources || {};
  const seenTitles = prevState.seenTitles || {};
  const todayIso = new Date(Date.now() + VN_OFFSET).toISOString().slice(0, 10);

  // Dọn cổng đã gỡ bỏ và seenTitles quá 21 ngày
  let stateChanged = false;
  const activeKeys = new Set(SOURCES.map((s) => s.key));
  for (const sk of Object.keys(sourcesState)) {
    if (!activeKeys.has(sk)) {
      delete sourcesState[sk];
      stateChanged = true;
    }
  }
  const cutoffIso = new Date(Date.now() + VN_OFFSET - 21 * 86400 * 1000).toISOString().slice(0, 10);
  for (const fp of Object.keys(seenTitles)) {
    if (!seenTitles[fp] || String(seenTitles[fp].at || "") < cutoffIso) {
      delete seenTitles[fp];
      stateChanged = true;
    }
  }

  const orderedKeys = [...SOURCES].sort((a, b) => a.priority - b.priority).map((s) => s.key);
  const candidates = [];

  for (const skey of orderedKeys) {
    const items = bySource[skey] || [];
    if (!items.length) continue;
    const srcSeen = sourcesState[skey];
    if (!srcSeen || Object.keys(srcSeen).length === 0) {
      sourcesState[skey] = Object.fromEntries(items.map((it) => [it.id, it.date]));
      for (const it of items) {
        const fp = normalizeTitleKey(it.title);
        if (fp && !seenTitles[fp]) seenTitles[fp] = { source: skey, at: todayIso };
      }
      stateChanged = true;
      continue;
    }
    for (const it of items) {
      if (!srcSeen[it.id]) {
        candidates.push(it);
      }
    }
  }

  // Khử trùng chéo cổng (Online HUB #1 ưu tiên giữ làm tin chính)
  const batchByFp = new Map();
  const toNotify = [];
  for (const it of candidates) {
    const fp = normalizeTitleKey(it.title);
    if (fp && seenTitles[fp]) {
      sourcesState[it.source][it.id] = it.date;
      stateChanged = true;
      continue;
    }
    if (fp && batchByFp.has(fp)) {
      const primary = batchByFp.get(fp);
      primary.extraSources.push(it.source);
      primary.allRefs.push([it.source, it.id, it.date]);
      continue;
    }
    const entry = { item: it, fp, extraSources: [], allRefs: [[it.source, it.id, it.date]] };
    if (fp) batchByFp.set(fp, entry);
    toNotify.push(entry);
  }

  let pushedNotices = 0;
  let totalDelivered = 0;
  if (toNotify.length > 0) {
    const users = await listAllSubscribers(env);
    const adminIds = await getAdminIds(env);
    const targetMap = new Map();
    for (const u of users) {
      if (u.subscribed !== false && !u.blocked) {
        targetMap.set(String(u.id), u);
      }
    }
    for (const id of adminIds) {
      const sid = String(id);
      if (!targetMap.has(sid)) targetMap.set(sid, { id: sid, type: "private", threadId: null });
    }
    const targets = Array.from(targetMap.values());

    for (const entry of toNotify.reverse().slice(0, 5)) {
      const it = entry.item;
      let detail = null;
      try {
        detail = await fetchArticleDetail(it.code, it.id, true);
      } catch (_) {}
      const card = buildAutoPushCard(it, entry.extraSources, detail);

      let sentThis = 0;
      for (let i = 0; i < targets.length; i += 20) {
        const chunk = targets.slice(i, i + 20);
        await Promise.all(
          chunk.map(async (target) => {
            const res = await deliverToTarget(env, target, card.text, card.markup);
            if (res.status === "sent") sentThis += 1;
          })
        );
      }
      if (sentThis > 0 || targets.length === 0) {
        for (const [sk, sid, sdate] of entry.allRefs) {
          sourcesState[sk][sid] = sdate;
        }
        if (entry.fp) seenTitles[entry.fp] = { source: it.source, at: todayIso };
        pushedNotices += 1;
        totalDelivered += sentThis;
        stateChanged = true;
      }
    }
  }

  if (stateChanged) {
    for (const sk of Object.keys(sourcesState)) {
      const entries = Object.entries(sourcesState[sk]);
      if (entries.length > 120) {
        entries.sort((a, b) => {
          const da = parseDate(a[1]);
          const db = parseDate(b[1]);
          return (db ? db.getTime() : 0) - (da ? da.getTime() : 0);
        });
        sourcesState[sk] = Object.fromEntries(entries.slice(0, 120));
      }
    }
    await env.SUBSCRIBERS_KV.put("state:seen_v1", JSON.stringify({ sources: sourcesState, seenTitles }));
  }

  const scanMs = Date.now() - t0;
  const prevScan = await env.SUBSCRIBERS_KV.get("state:last_scan", { type: "json" }).catch(() => null);
  const scanAgeMs = prevScan && prevScan.ts ? Date.now() - prevScan.ts : 9e9;
  const healthChanged = !prevScan || prevScan.okCount !== okCount || prevScan.onlineOk !== onlineOk;
  if (forceRecordScan || pushedNotices > 0 || healthChanged || scanAgeMs > 30 * 60 * 1000) {
    await env.SUBSCRIBERS_KV.put(
      "state:last_scan",
      JSON.stringify({
        ts: Date.now(),
        at: vnNowLabel(),
        ms: scanMs,
        okCount,
        totalSources: SOURCES.length,
        onlineOk,
        pushedNotices,
        failed: failed.slice(0, 4),
      })
    );
  }

  return { ok: true, ms: scanMs, okCount, totalSources: SOURCES.length, onlineOk, pushedNotices, totalDelivered, failed };
}

async function adminUsersView(env, page = 1, filter = "all") {
  const allUsers = await listAllSubscribers(env);
  const users =
    filter === "grp" ? allUsers.filter((u) => isGroupRecord(u))
    : filter === "priv" ? allUsers.filter((u) => !isGroupRecord(u))
    : allUsers;
  const perPage = 10;
  const totalPages = Math.max(1, Math.ceil(users.length / perPage));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const slice = users.slice((safePage - 1) * perPage, safePage * perPage);

  const heading =
    filter === "grp" ? "Nhóm lớp Telegram"
    : filter === "priv" ? "Người dùng cá nhân"
    : "Người dùng & Nhóm";

  const lines = [
    `<b>${heading}</b>`,
    `Trang ${safePage}/${totalPages} · ${users.length} mục tiêu`,
    LINE,
  ];

  if (!slice.length) {
    lines.push("\nChưa có dữ liệu.");
  } else {
    slice.forEach((u, idx) => {
      const n = (safePage - 1) * perPage + idx + 1;
      const st = u.blocked ? "🚫" : (u.subscribed === false ? "🔕" : "🔔");
      const kind = isGroupRecord(u) ? "👥 " : "👤 ";
      const uname = u.username ? ` @${escapeHtml(u.username)}` : "";
      const topic = u.threadId ? ` · #${u.threadId}` : "";
      const joined = u.joinedAt ? String(u.joinedAt).slice(0, 10) : "—";
      lines.push(`<b>${n}.</b> ${st} ${kind}<b>${escapeHtml(u.name)}</b>${uname}`);
      lines.push(`   <code>${escapeHtml(u.id)}</code>${topic} · ${joined}`);
    });
  }

  const kb = [];
  kb.push([
    { text: filter === "all" ? "● Tất cả" : "Tất cả", callback_data: "adm:users:all:1" },
    { text: filter === "grp" ? "● Nhóm" : "Nhóm", callback_data: "adm:users:grp:1" },
    { text: filter === "priv" ? "● Cá nhân" : "Cá nhân", callback_data: "adm:users:priv:1" },
  ]);
  if (totalPages > 1) {
    const nav = [];
    if (safePage > 1) nav.push({ text: "‹ Trước", callback_data: `adm:users:${filter}:${safePage - 1}` });
    nav.push({ text: `${safePage}/${totalPages}`, callback_data: "noop" });
    if (safePage < totalPages) nav.push({ text: "Sau ›", callback_data: `adm:users:${filter}:${safePage + 1}` });
    kb.push(nav);
  }
  kb.push([
    { text: "🔄 Làm mới", callback_data: `adm:users:${filter}:${safePage}` },
    { text: "⬅️ Admin", callback_data: "adm:home" },
  ]);
  return { text: lines.join("\n"), markup: { inline_keyboard: kb } };
}

async function userNotifyView(env, chatId, isGroup = false) {
  let sub = true;
  let threadId = null;
  if (env && env.SUBSCRIBERS_KV) {
    const u = await env.SUBSCRIBERS_KV.get(`u:${chatId}`, { type: "json" }).catch(() => null);
    if (u && u.subscribed === false) sub = false;
    if (u && u.threadId) threadId = u.threadId;
  }
  const lines = [
    isGroup ? "<b>Thông báo tự động của nhóm</b>" : "<b>Thông báo tự động</b>",
    LINE,
    `Trạng thái: ${sub ? "🟢 <b>Đang bật</b>" : "🔕 <b>Đang tắt</b>"}`,
  ];
  if (isGroup) {
    lines.push(
      threadId
        ? `Chủ đề nhận tin: <code>#${threadId}</code> (gõ <code>/settopic off</code> để gỡ)`
        : "Kênh nhận tin: Kênh chính (dùng <code>/settopic</code> trong Topic để ghim)"
    );
    lines.push("Chỉ Quản trị viên nhóm mới thay đổi được cài đặt này.");
  }

  const markup = {
    inline_keyboard: [
      [
        sub
          ? { text: "🔕 Tắt thông báo", callback_data: "user:notify_off" }
          : { text: "🔔 Bật thông báo", callback_data: "user:notify_on" },
      ],
      [{ text: "⬅️ Menu", callback_data: "m:home" }],
    ],
  };
  return { text: lines.join("\n"), markup };
}

async function clearChatHistory(env, chatId, upToMsgId, count = 100) {
  const safeCount = Math.min(Math.max(10, count || 100), 300);
  const startId = Math.max(1, upToMsgId - safeCount + 1);
  // Telegram deleteMessages bắt buộc message_ids tăng dần nghiêm ngặt
  const batches = [];
  for (let end = upToMsgId; end >= startId; end -= 100) {
    const beg = Math.max(startId, end - 99);
    const ids = [];
    for (let id = beg; id <= end; id++) ids.push(id);
    batches.push(ids);
  }
  let anyOk = false;
  for (const ids of batches) {
    const r = await tgApi(env, "deleteMessages", {
      chat_id: chatId,
      message_ids: ids,
    });
    if (r && r.ok) anyOk = true;
  }
  if (!anyOk) {
    const fallbackStart = Math.max(1, upToMsgId - 29);
    const jobs = [];
    for (let id = upToMsgId; id >= fallbackStart; id--) {
      jobs.push(tgApi(env, "deleteMessage", { chat_id: chatId, message_id: id }));
    }
    await Promise.all(jobs);
  }
}

// ---------------------------------------------------------------- Minimalist Views & Keyboards

function mainMenuView(opts = {}) {
  const isGroup = Boolean(opts && opts.isGroup);
  const botUsername = String((opts && opts.botUsername) || "viethubnews_bot").trim();
  const text = [
    `<b>${BOT_BRAND}</b>`,
    LINE,
    `🟢 Trực tuyến · <code>${vnNowLabel()}</code>`,
    `🆕 <b>Cập nhật mới:</b> Lịch học cá nhân — tự nhắc trước <b>12 tiếng</b> &amp; <b>1 tiếng</b>`,
    `Tác giả: <a href="${AUTHOR_FB_URL}">${AUTHOR_NAME}</a>`,
  ].join("\n");

  const scheduleHeroRow = isGroup
    ? [{ text: "🆕 ⏰ Lịch học cá nhân · MỚI ✨", url: `https://t.me/${botUsername}?start=lichhoc` }]
    : [{ text: "🆕 ⏰ Lịch học cá nhân · MỚI ✨", callback_data: "sched:home" }];

  const keyboard = [
    scheduleHeroRow,
    [{ text: "🔥 Tất cả cổng · Mới nhất", callback_data: "list:all:latest:1" }],
    [
      { text: "🏛️ Online HUB (#1)", callback_data: "src:online:1" },
      { text: "🏢 Các Cổng HUB", callback_data: "m:portals" },
    ],
    [
      { text: "📅 7 ngày", callback_data: "list:all:7:1" },
      { text: "🗓️ 30 ngày", callback_data: "list:all:30:1" },
    ],
    [
      { text: "🏷️ Chủ đề", callback_data: "m:topics" },
      { text: "🔎 Tìm kiếm", callback_data: "m:search" },
    ],
    [
      { text: "📰 Tổng hợp", callback_data: "digest:7" },
      { text: "🔗 Tiện ích", callback_data: "m:links" },
    ],
    [
      { text: "📊 Trạng thái", callback_data: "status" },
      { text: "👤 Tác giả", callback_data: "m:author" },
    ],
    isGroup
      ? [
          { text: "❓ Trợ giúp", callback_data: "m:help" },
          { text: "🔔 Thông báo", callback_data: "user:notify_view" },
        ]
      : [
          { text: "🔔 Thông báo", callback_data: "user:notify_view" },
          { text: "🧹 Dọn chat", callback_data: "clear:ask" },
        ],
  ];

  if (!isGroup) {
    const bottomRow = [{ text: "❓ Trợ giúp", callback_data: "m:help" }];
    if (botUsername) {
      bottomRow.push({ text: "➕ Thêm vào nhóm lớp", url: `https://t.me/${botUsername}?startgroup=hubnews` });
    }
    keyboard.push(bottomRow);
  }

  return { text, markup: { inline_keyboard: keyboard } };
}

function authorView() {
  const text = [
    "<b>Tác giả</b>",
    LINE,
    `👤 <b>${AUTHOR_NAME}</b>`,
    `🤖 ${BOT_BRAND} · Tự động cập nhật thông báo HUB 24/7`,
  ].join("\n");

  const markup = {
    inline_keyboard: [
      [{ text: `📘 Facebook · ${AUTHOR_NAME}`, url: AUTHOR_FB_URL }],
      [{ text: "⬅️ Menu", callback_data: "m:home" }],
    ],
  };
  return { text, markup };
}

function portalsMenuView() {
  const text = [
    "<b>Cổng thông tin HUB</b>",
    LINE,
    "7 nguồn chính thức · Tự động cập nhật 5 phút/lần",
  ].join("\n");

  const markup = {
    inline_keyboard: [
      [{ text: "🔥 Tất cả cổng HUB · Mới nhất", callback_data: "list:all:latest:1" }],
      [{ text: "🏛️ Online HUB · Ưu tiên #1", callback_data: "src:online:1" }],
      [
        { text: "📝 Khảo thí & ĐBCL", callback_data: "src:ktdbcl:1" },
        { text: "🎓 Phòng Đào tạo", callback_data: "src:daotao:1" },
      ],
      [
        { text: "📰 Đào tạo · Tin tức", callback_data: "src:daotao_news:1" },
        { text: "🤝 Trung tâm SV", callback_data: "src:scc:1" },
      ],
      [
        { text: "🏫 Cổng Chính HUB", callback_data: "src:hub:1" },
        { text: "💰 Tài chính - KT", callback_data: "src:ketoan:1" },
      ],
      [{ text: "⬅️ Menu", callback_data: "m:home" }],
    ],
  };
  return { text, markup };
}

function topicsMenuView() {
  const text = [
    "<b>Chủ đề thông báo</b>",
    LINE,
    "Chọn nhóm nội dung cần lọc",
  ].join("\n");

  const markup = {
    inline_keyboard: [
      [
        { text: "🚨 Khẩn & Lưu ý", callback_data: "tp:urgent:1" },
        { text: "📝 Lịch thi", callback_data: "tp:exam:1" },
      ],
      [
        { text: "💰 Học phí", callback_data: "tp:tuition:1" },
        { text: "🏆 Học bổng", callback_data: "tp:scholar:1" },
      ],
      [
        { text: "🎓 Tốt nghiệp", callback_data: "tp:grad:1" },
        { text: "📋 Đào tạo", callback_data: "tp:reg:1" },
      ],
      [
        { text: "🤝 Sinh viên", callback_data: "tp:student:1" },
        { text: "⬅️ Menu", callback_data: "m:home" },
      ],
    ],
  };
  return { text, markup };
}

function searchMenuView() {
  const text = [
    "<b>Tìm kiếm nhanh</b>",
    LINE,
    "Hỗ trợ không dấu · Nhắn trực tiếp từ khoá vào chat",
  ].join("\n");

  const rows = [];
  for (let i = 0; i < QUICK_SEARCH_CHIPS.length; i += 3) {
    rows.push(
      QUICK_SEARCH_CHIPS.slice(i, i + 3).map((c) => ({
        text: c.label,
        callback_data: `q:${c.kw}:1`,
      }))
    );
  }
  rows.push([
    { text: "⌨️ Nhập từ khoá", callback_data: "m:search_ask" },
    { text: "⬅️ Menu", callback_data: "m:home" },
  ]);
  return { text, markup: { inline_keyboard: rows } };
}

function quickLinksView() {
  const text = [
    "<b>Tiện ích sinh viên HUB</b>",
    LINE,
    "Truy cập nhanh hệ thống học tập &amp; đào tạo",
  ].join("\n");

  const markup = {
    inline_keyboard: [
      [
        { text: "🏛️ Online HUB", url: "https://online.hub.edu.vn/" },
        { text: "📚 LMS HUB", url: "https://lms.hub.edu.vn/" },
      ],
      [
        { text: "📝 Đăng ký tín chỉ", url: "https://dangkytinchi.hub.edu.vn/" },
        { text: "🎓 eStudent", url: "https://estudent.hub.edu.vn/" },
      ],
      [
        { text: "📝 Phòng Khảo thí", url: "https://phongktdbcl.hub.edu.vn/thong-bao" },
        { text: "🎓 Phòng Đào tạo", url: "https://phongdaotao.hub.edu.vn/" },
      ],
      [
        { text: "🤝 Trung tâm SV", url: "https://scc.hub.edu.vn/thong-bao" },
        { text: "💰 Tài chính - KT", url: "https://phongketoan.hub.edu.vn/thong-bao" },
      ],
      [
        { text: "📖 Thư viện HUB", url: "https://library.hub.edu.vn/" },
        { text: "📜 Tra cứu văn bằng", url: "https://hub.edu.vn/tra-cuu-van-bang" },
      ],
      [{ text: "⬅️ Menu", callback_data: "m:home" }],
    ],
  };
  return { text, markup };
}

function helpView(opts = {}) {
  const isGroup = Boolean(opts && opts.isGroup);
  const botUsername = String((opts && opts.botUsername) || "").trim();
  const text = [
    "<b>Hướng dẫn nhanh</b>",
    LINE,
    "• Tự động gửi tin mới từ 7 cổng HUB mỗi 5 phút",
    "• Nhắn trực tiếp từ khoá không dấu để tìm kiếm (hoặc <code>/find từ khoá</code>)",
    "• Bấm số <b>1–5</b> dưới danh sách để đọc nhanh &amp; tải PDF",
    "• Nhóm lớp: mời BOT vào nhóm để tự nhận tin · Quản trị dùng <code>/notify</code>, <code>/bat</code>, <code>/tat</code>, <code>/settopic</code>",
    "",
    "<b>Lệnh nhanh</b>",
    "<code>/latest</code> · Tin mới toàn HUB",
    "<code>/online</code> · Online HUB (Portal)",
    "<code>/full7d</code> · <code>/full30d</code> · Theo thời gian",
    "<code>/thi</code> · <code>/daotao</code> · <code>/scc</code> · <code>/hocphi</code> · <code>/hocbong</code>",
    "<code>/digest</code> · <code>/status</code> · <code>/notify</code>" + (isGroup ? " · <code>/settopic</code>" : " · <code>/clear</code>"),
  ].join("\n");

  const kb = [
    [
      { text: "🔥 Tất cả cổng", callback_data: "list:all:latest:1" },
      { text: "⬅️ Menu", callback_data: "m:home" },
    ],
  ];
  if (!isGroup && botUsername) {
    kb.unshift([{ text: "➕ Thêm vào nhóm lớp", url: `https://t.me/${botUsername}?startgroup=hubnews` }]);
  }
  return { text, markup: { inline_keyboard: kb } };
}

function buildPaginatedListView(title, items, page, baseCbPrefix, extra = {}) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const slice = items.slice(start, start + PAGE_SIZE);
  const currentCb = `${baseCbPrefix}:${safePage}`;

  const lines = [
    `<b>${escapeHtml(title)}</b>`,
    `Trang ${safePage}/${totalPages} · ${total} tin · <code>${vnTimeOnly()}</code>`,
    LINE,
  ];

  if (!slice.length) {
    lines.push("\nChưa có thông báo phù hợp.");
  } else {
    slice.forEach((it, idx) => {
      const num = start + idx + 1;
      const src = SOURCE_BY_KEY[it.source] || { emoji: "📌", short: it.source };
      const norm = stripAccents(it.title).toLowerCase();
      const cat = classifyItem(it.title, it.source, norm);
      const icon = isUrgentTitle(it.title, norm) ? "🚨" : cat.icon;
      const shortTitle = it.title.length > 100 ? it.title.slice(0, 97) + "..." : it.title;
      const also = it.alsoIn && it.alsoIn.length ? ` · +${it.alsoIn.length}` : "";

      lines.push("");
      lines.push(`<b>${num}.</b> ${icon} <a href="${escapeHtml(it.url)}">${escapeHtml(shortTitle)}</a>`);
      lines.push(`   ${escapeHtml(src.short)} · <code>${escapeHtml(it.date)}</code>${also}`);
    });
  }

  const keyboard = [];

  if (slice.length) {
    const numRow = slice.map((it, idx) => {
      let cb = `v:${it.code}:${it.id}:${currentCb}`;
      if (new TextEncoder().encode(cb).length > 64) {
        cb = `v:${it.code}:${it.id}`;
      }
      return { text: `📄 ${start + idx + 1}`, callback_data: cb };
    });
    keyboard.push(numRow);
  }

  if (totalPages > 1) {
    const nav = [];
    if (safePage > 1) {
      nav.push({ text: "‹ Trước", callback_data: `${baseCbPrefix}:${safePage - 1}` });
    }
    nav.push({ text: `${safePage}/${totalPages}`, callback_data: "noop" });
    if (safePage < totalPages) {
      nav.push({ text: "Sau ›", callback_data: `${baseCbPrefix}:${safePage + 1}` });
    }
    keyboard.push(nav);
  }

  const actionRow = [];
  if (extra.webUrl) {
    actionRow.push({ text: "🌐 Web", url: extra.webUrl });
  }
  const refreshCb = `rf:${baseCbPrefix}:${safePage}`;
  if (new TextEncoder().encode(refreshCb).length <= 64) {
    actionRow.push({ text: "🔄 Mới", callback_data: refreshCb });
  }
  actionRow.push({ text: "📌 Menu", callback_data: "m:home" });
  keyboard.push(actionRow);

  if (extra.siblingCb && extra.siblingLabel) {
    keyboard.push([{ text: extra.siblingLabel, callback_data: extra.siblingCb }]);
  }

  if (extra.backCb && extra.backLabel) {
    keyboard.push([{ text: extra.backLabel, callback_data: extra.backCb }]);
  }

  return { text: lines.join("\n"), markup: { inline_keyboard: keyboard } };
}

function buildDetailView(detail, backCb = "m:home") {
  const norm = stripAccents(detail.title).toLowerCase();
  const cat = classifyItem(detail.title, detail.source, norm);
  const urgent = isUrgentTitle(detail.title, norm);
  const icon = urgent ? "🚨" : cat.icon;

  const lines = [
    `${icon} <b>${escapeHtml(detail.title)}</b>`,
    `<code>${cat.tag}</code>${urgent ? " · <b>LƯU Ý</b>" : ""}`,
    LINE,
    `Nguồn: ${detail.sourceEmoji} ${escapeHtml(detail.sourceName)}`,
    `Ngày: <code>${escapeHtml(detail.date)}</code>`,
  ];

  if (detail.sender) lines.push(`Đơn vị: ${escapeHtml(detail.sender)}`);
  if (detail.deadline) lines.push(`Hạn: <b>${escapeHtml(detail.deadline)}</b>`);

  const totalAtt = detail.pdfs.length + detail.downloads.length;
  if (totalAtt > 0) lines.push(`Đính kèm: ${totalAtt} tệp`);

  if (detail.bodyText && detail.bodyText.length > 20) {
    const trimmed = detail.bodyText.length > 1400 ? detail.bodyText.slice(0, 1397) + "..." : detail.bodyText;
    lines.push("", escapeHtml(trimmed));
  } else if (totalAtt > 0) {
    lines.push("", "Nội dung đính kèm trong tệp bên dưới.");
  }

  const keyboard = [];
  detail.pdfs.slice(0, 5).forEach((pdfUrl, idx) => {
    const label = detail.pdfs.length === 1
      ? `📥 PDF · ${prettyFileName(pdfUrl, idx)}`
      : `📥 PDF ${idx + 1} · ${prettyFileName(pdfUrl, idx)}`;
    keyboard.push([{ text: label, url: pdfUrl }]);
  });

  detail.downloads.slice(0, 3).forEach((dlUrl, idx) => {
    keyboard.push([{ text: `📦 Tải tệp #${idx + 1}`, url: dlUrl }]);
  });

  (detail.extraLinks || []).slice(0, 3).forEach((lk, idx) => {
    const lbl = lk.label && !/^tại đây$/i.test(lk.label) ? lk.label : `Liên kết #${idx + 1}`;
    keyboard.push([{ text: `🔗 ${lbl}`, url: lk.url }]);
  });

  keyboard.push([
    { text: "🌐 Bài gốc", url: detail.webUrl },
    { text: `${detail.sourceEmoji} Xem cổng`, callback_data: `src:${detail.source}:1` },
  ]);

  const backRow = [];
  if (backCb && backCb !== "m:home") {
    backRow.push({ text: "⬅️ Quay lại", callback_data: backCb });
  }
  backRow.push({ text: "📌 Menu", callback_data: "m:home" });
  keyboard.push(backRow);

  return { text: lines.join("\n"), markup: { inline_keyboard: keyboard } };
}

function buildDigestView(allItems, days) {
  const buckets = {
    exam: [],
    tuition: [],
    scholar: [],
    grad: [],
    reg: [],
    student: [],
    general: [],
  };

  for (const it of allItems) {
    const cat = classifyItem(it.title, it.source);
    (buckets[cat.key] || buckets.general).push(it);
  }

  const lines = [
    `<b>Tổng hợp ${days} ngày</b>`,
    `<code>${vnNowLabel()}</code> · ${allItems.length} thông báo`,
    LINE,
  ];

  if (!allItems.length) {
    lines.push("\nChưa có thông báo mới.");
  } else {
    const sections = [
      { key: "exam",    head: "📝 <b>Lịch thi &amp; Khảo thí</b>" },
      { key: "tuition", head: "💰 <b>Học phí &amp; Tài chính</b>" },
      { key: "scholar", head: "🏆 <b>Học bổng</b>" },
      { key: "grad",    head: "🎓 <b>Tốt nghiệp &amp; Thực tập</b>" },
      { key: "reg",     head: "📋 <b>Đào tạo &amp; Học phần</b>" },
      { key: "student", head: "🤝 <b>Sinh viên</b>" },
    ];

    for (const sec of sections) {
      const list = buckets[sec.key];
      if (!list.length) continue;
      lines.push("", `${sec.head} (${list.length})`);
      list.slice(0, 3).forEach((it) => {
        const shortT = it.title.length > 76 ? it.title.slice(0, 73) + "..." : it.title;
        lines.push(`• <code>${it.date.slice(0, 5)}</code> <a href="${escapeHtml(it.url)}">${escapeHtml(shortT)}</a>`);
      });
    }
  }

  const markup = {
    inline_keyboard: [
      [
        { text: days === 7 ? "● 7 ngày" : "7 ngày", callback_data: "digest:7" },
        { text: days === 30 ? "● 30 ngày" : "30 ngày", callback_data: "digest:30" },
      ],
      [
        { text: "📋 Xem tất cả", callback_data: `list:all:${days}:1` },
        { text: "⬅️ Menu", callback_data: "m:home" },
      ],
    ],
  };
  return { text: lines.join("\n"), markup };
}

function buildStatusView(data) {
  const okCount = data.health.filter((h) => h.ok).length;
  const totalItems = data.health.reduce((s, h) => s + h.count, 0);
  const lines = [
    "<b>Trạng thái hệ thống</b>",
    `<code>${data.fetchedAt}</code> · ${okCount}/${data.health.length} cổng · ${totalItems} tin`,
    LINE,
  ];

  for (const h of data.health) {
    const src = SOURCE_BY_KEY[h.key];
    if (!src) continue;
    const dot = h.ok ? (h.fallback ? "🟡" : "🟢") : "🔴";
    const info = h.ok
      ? (h.fallback ? `${h.count} tin · đệm nhanh` : `${h.count} tin · <code>${h.latestDate}</code> · ${h.ms}ms`)
      : escapeHtml(h.error.slice(0, 32));
    lines.push(`${dot} <b>${escapeHtml(src.short)}</b> · ${info}`);
  }

  const markup = {
    inline_keyboard: [
      [
        { text: "🔄 Kiểm tra lại", callback_data: "rf:status" },
        { text: "🔥 Tất cả cổng", callback_data: "list:all:latest:1" },
      ],
      [{ text: "⬅️ Menu", callback_data: "m:home" }],
    ],
  };
  return { text: lines.join("\n"), markup };
}

// ---------------------------------------------------------------- Action Router

async function renderRoute(routeStr, bypassCache = false, env = null, ctx = null, viewOpts = {}) {
  if (routeStr.startsWith("rf:")) {
    return await renderRoute(routeStr.slice(3), true, env, ctx, viewOpts);
  }

  if (routeStr === "m:home") return mainMenuView(viewOpts);
  if (routeStr === "m:portals") return portalsMenuView();
  if (routeStr === "m:topics") return topicsMenuView();
  if (routeStr === "m:search") return searchMenuView();
  if (routeStr === "m:links") return quickLinksView();
  if (routeStr === "m:author") return authorView();
  if (routeStr === "m:help") return helpView(viewOpts);

  if (routeStr === "status") {
    const data = await fetchAllSources(1, true, env, ctx);
    return buildStatusView(data);
  }

  if (routeStr.startsWith("digest:")) {
    const days = parseInt(routeStr.split(":")[1], 10) || 7;
    const data = await fetchAllSources(days >= 30 ? 3 : 1, bypassCache, env, ctx);
    const merged = mergeAndDedupe(data.bySource, days);
    return buildDigestView(merged, days);
  }

  if (routeStr.startsWith("list:all:")) {
    const parts = routeStr.split(":");
    const mode = parts[2];
    const page = parseInt(parts[3], 10) || 1;
    const onlinePages = mode === "30" ? 3 : 1;
    const data = await fetchAllSources(onlinePages, bypassCache, env, ctx);
    const days = mode === "latest" ? null : parseInt(mode, 10);
    let items = mergeAndDedupe(data.bySource, days);
    if (mode === "latest") items = items.slice(0, 30);
    const header =
      mode === "latest"
        ? "🔥 Tin mới nhất · HUB"
        : `📅 Thông báo ${days} ngày`;
    return buildPaginatedListView(header, items, page, `list:all:${mode}`);
  }

  if (routeStr.startsWith("src:")) {
    const parts = routeStr.split(":");
    const skey = parts[1];
    const page = parseInt(parts[2], 10) || 1;
    const src = SOURCE_BY_KEY[skey];
    if (!src) return mainMenuView(viewOpts);

    // Tối ưu tốc độ Online HUB: trang 1–2 chỉ tải 1 trang (10 tin, nhanh gấp 3–5 lần), trang 3+ mới mở rộng
    const onlinePagesNeeded = skey === "online" ? (page <= 2 ? 1 : 3) : 1;
    const items = await fetchSingleSourceCached(skey, onlinePagesNeeded, bypassCache, env, ctx);
    const siblingMap = {
      online: { cb: "src:online:3", label: "📚 Tải thêm tin cũ hơn (30 tin)" },
      daotao: { cb: "src:daotao_news:1", label: "📰 Đào tạo · Tin & Thực tập" },
      daotao_news: { cb: "src:daotao:1", label: "🎓 Phòng Đào tạo · Thông báo" },
    };
    const sibling = (skey === "online" && page >= 3) ? null : siblingMap[skey];
    return buildPaginatedListView(`${src.emoji} ${src.name}`, items, page, `src:${skey}`, {
      webUrl: src.url,
      siblingCb: sibling ? sibling.cb : "",
      siblingLabel: sibling ? sibling.label : "",
      backCb: "m:portals",
      backLabel: "⬅️ Chọn cổng khác",
    });
  }

  if (routeStr.startsWith("tp:")) {
    const parts = routeStr.split(":");
    const tpKey = parts[1];
    const page = parseInt(parts[2], 10) || 1;
    const tp = TOPICS[tpKey] || TOPICS.general;
    const data = await fetchAllSources(1, bypassCache, env, ctx);
    const all = mergeAndDedupe(data.bySource, null);
    const filtered = tpKey === "urgent"
      ? all.filter((it) => isUrgentTitle(it.title))
      : all.filter((it) => classifyItem(it.title, it.source).key === tpKey);
    return buildPaginatedListView(`${tp.icon} ${tp.label}`, filtered.slice(0, 40), page, `tp:${tpKey}`, {
      backCb: "m:topics",
      backLabel: "⬅️ Chủ đề khác",
    });
  }

  if (routeStr.startsWith("q:")) {
    const lastColon = routeStr.lastIndexOf(":");
    const kw = routeStr.slice(2, lastColon);
    const page = parseInt(routeStr.slice(lastColon + 1), 10) || 1;
    const data = await fetchAllSources(2, bypassCache, env, ctx);
    const all = mergeAndDedupe(data.bySource, null);
    const kwNorm = stripAccents(kw).toLowerCase().trim();
    const found = all.filter((it) => stripAccents(it.title).toLowerCase().includes(kwNorm));
    return buildPaginatedListView(`🔎 "${kw}"`, found.slice(0, 40), page, `q:${kw}`, {
      backCb: "m:search",
      backLabel: "⬅️ Tìm từ khoá khác",
    });
  }

  if (routeStr.startsWith("v:")) {
    const parts = routeStr.split(":");
    const code = parts[1];
    const id = parts[2];
    const backCb = parts.length > 3 ? parts.slice(3).join(":") : "m:home";
    const detail = await fetchArticleDetail(code, id, bypassCache);
    return buildDetailView(detail, backCb);
  }

  return mainMenuView(viewOpts);
}

// ---------------------------------------------------------------- Update Processors

async function handleMyChatMember(mcm, env) {
  const chat = mcm && mcm.chat;
  if (!chat || !isGroupChat(chat)) return;

  const oldSt = (mcm.old_chat_member && mcm.old_chat_member.status) || "";
  const newSt = (mcm.new_chat_member && mcm.new_chat_member.status) || "";
  const joined = (newSt === "member" || newSt === "administrator") && (oldSt === "left" || oldSt === "kicked" || !oldSt);
  const removed = newSt === "left" || newSt === "kicked";

  if (joined) {
    await trackSubscriber(env, chat, mcm.from, true);
    const meta = await getBotMeta(env);
    const mentionTip = meta && meta.username ? ` (hoặc <code>/latest@${escapeHtml(meta.username)}</code>)` : "";
    const welcome = [
      `<b>${BOT_BRAND} · Đã tham gia nhóm</b>`,
      LINE,
      "🟢 Tự động báo tin mới từ 7 cổng HUB mỗi 5 phút",
      `• Lệnh nhanh: <code>/menu</code> · <code>/latest</code> · <code>/online</code> · <code>/find</code>${mentionTip}`,
      "• Quản trị nhóm dùng <code>/notify</code>, <code>/bat</code>, <code>/tat</code> để bật/tắt tin tự động",
      "• Nhóm bật Chủ đề (Topics): gõ <code>/settopic</code> trong chủ đề muốn nhận tin",
    ].join("\n");
    await sendMsg(env, chat.id, welcome, {
      inline_keyboard: [
        [{ text: "🔥 Tất cả cổng · Mới nhất", callback_data: "list:all:latest:1" }],
        [
          { text: "🏛️ Online HUB (#1)", callback_data: "src:online:1" },
          { text: "📌 Mở Menu", callback_data: "m:home" },
        ],
      ],
    });
    return;
  }

  if (removed) {
    await setUserSubscription(env, chat.id, false, true);
  }
}

async function handleMessage(msg, env, ctx = null) {
  const chatId = msg.chat && msg.chat.id;
  if (!chatId) return;

  // Chuyển đổi tự động khi nhóm thường nâng cấp lên Supergroup
  if (msg.migrate_to_chat_id) {
    await migrateSubscriberChat(env, chatId, msg.migrate_to_chat_id, msg.chat.title || "");
    return;
  }

  const fromId = (msg.from && msg.from.id) || chatId;
  const text = (msg.text || msg.caption || "").trim();
  const photoFileId = msg.photo && msg.photo.length ? msg.photo[msg.photo.length - 1].file_id : "";

  // Xử lý người dùng tải trực tiếp tệp lịch học .htm / .html
  if (msg.document) {
    await trackSubscriber(env, msg.chat, msg.from, false);
    const handled = await handleScheduleDocumentUpload(msg, env);
    if (handled) return;
  }

  if (!text && !photoFileId) return;

  const isPrivate = msg.chat.type === "private";
  const isGroup = isGroupChat(msg.chat);
  const threadExtra = isGroup && msg.message_thread_id ? { message_thread_id: msg.message_thread_id } : {};

  const isCommand = text.startsWith("/");
  const rawToken = isCommand ? text.split(/\s+/)[0] : "";
  const atIdx = rawToken.indexOf("@");
  const cmd = isCommand ? (atIdx >= 0 ? rawToken.slice(0, atIdx) : rawToken).toLowerCase() : "";
  const targetBot = atIdx >= 0 ? rawToken.slice(atIdx + 1).toLowerCase() : "";
  const arg = isCommand ? text.slice(rawToken.length).trim() : text;

  const replyText = (msg.reply_to_message && msg.reply_to_message.text) || "";
  const isReplyBroadcast = isPrivate && replyText.includes("Soạn thông báo phát sóng");
  const isReplyToSearch = Boolean(replyText && replyText.includes("Nhập từ khoá"));

  // Bỏ qua tin nhắn thường trong nhóm và bỏ qua lệnh dành cho BOT khác
  if (!isCommand && !isPrivate && !isReplyToSearch) return;
  if (isCommand && isGroup && !KNOWN_COMMANDS.has(cmd)) return;

  const botMeta = await getBotMeta(env);
  if (isCommand && isGroup && targetBot && botMeta.username && targetBot !== botMeta.username.toLowerCase()) {
    return;
  }

  const viewOpts = { isGroup, botUsername: botMeta.username || "" };
  await trackSubscriber(env, msg.chat, msg.from, cmd === "/start" && isPrivate);

  // 1) Admin ForceReply broadcast draft (private only)
  if (isReplyBroadcast && (await isAdminUser(env, fromId))) {
    const urgent = replyText.includes("KHẨN");
    const draft = { text, photoFileId, urgent, groupsOnly: false, createdAt: Date.now() };
    if (env.SUBSCRIBERS_KV) {
      await env.SUBSCRIBERS_KV.put(`draft:${fromId}`, JSON.stringify(draft), { expirationTtl: 900 });
    }
    const users = await listAllSubscribers(env);
    const activeUsers = users.filter((u) => u.subscribed !== false && !u.blocked);
    const activeGrps = activeUsers.filter((u) => isGroupRecord(u)).length;
    const activePrivs = activeUsers.length - activeGrps;
    const preview = formatBroadcastPayload(text, urgent);
    const confirmKb = {
      inline_keyboard: [
        [{ text: `✅ Gửi ngay (${activeUsers.length} mục tiêu)`, callback_data: "adm:bc_send" }],
        [
          { text: "🧪 Thử riêng", callback_data: "adm:bc_preview" },
          { text: "❌ Huỷ", callback_data: "adm:bc_cancel" },
        ],
      ],
    };
    if (photoFileId) {
      await sendPhotoMsg(env, chatId, photoFileId, preview, confirmKb);
    } else {
      await sendMsg(
        env,
        chatId,
        `<b>Xem trước (👤 ${activePrivs} · 👥 ${activeGrps} nhóm)</b>\n\n` + preview,
        confirmKb
      );
    }
    return;
  }

  // 2) Admin commands (chỉ dùng trong chat riêng để bảo mật thông tin quản trị)
  if (cmd === "/admin" || cmd === "/broadcast" || cmd === "/bc" || cmd === "/tb" || cmd === "/bc!" || cmd === "/bcg" || cmd === "/testpush") {
    if (!isPrivate) {
      if (await isAdminUser(env, fromId)) {
        await sendMsg(env, chatId, "🔒 Lệnh quản trị chỉ dùng trong tin nhắn riêng với BOT.", null, threadExtra);
      }
      return;
    }
  }

  if (cmd === "/admin") {
    if (arg && !(await isAdminUser(env, fromId))) {
      const claim = await claimAdminWithPin(env, fromId, arg);
      if (claim.ok) {
        const v = await adminHomeView(env, fromId);
        await sendMsg(env, chatId, "✅ <b>Đã xác thực Admin.</b>\n\n" + v.text, v.markup);
        return;
      }
      await sendMsg(env, chatId, "⛔ Mã xác thực không hợp lệ.");
      return;
    }
    if (!(await isAdminUser(env, fromId))) {
      await sendMsg(env, chatId, "⛔ Không có quyền truy cập.");
      return;
    }
    const v = await adminHomeView(env, fromId);
    await sendMsg(env, chatId, v.text, v.markup);
    return;
  }

  if (cmd === "/broadcast" || cmd === "/bc" || cmd === "/tb" || cmd === "/bc!" || cmd === "/bcg") {
    if (!(await isAdminUser(env, fromId))) {
      await sendMsg(env, chatId, "⛔ Chỉ Admin có quyền phát thông báo.");
      return;
    }
    if (!arg && !photoFileId) {
      await sendMsg(
        env,
        chatId,
        "<b>Phát thông báo</b>\n" + LINE + "\n" +
        "• <code>/bc nội dung</code> — Xem trước rồi gửi tất cả\n" +
        "• <code>/bc! nội dung</code> — Gửi trực tiếp ngay tất cả\n" +
        "• <code>/bcg nội dung</code> — Chỉ gửi tới các nhóm lớp\n" +
        "• Gửi ảnh kèm chú thích <code>/bc ...</code>"
      );
      return;
    }
    const groupsOnly = cmd === "/bcg";
    const draft = { text: arg, photoFileId, urgent: false, groupsOnly, createdAt: Date.now() };
    if (cmd === "/bc!") {
      const waitMsg = await sendMsg(env, chatId, "⏳ Đang gửi thông báo...");
      const stat = await executeBroadcast(env, draft);
      const report = [
        "✅ <b>Đã phát sóng</b>",
        LINE,
        `Thành công: <b>${stat.sent}/${stat.total}</b> · Chặn: ${stat.blocked} · Lỗi: ${stat.failed}`,
        `<code>${vnNowLabel()}</code>`,
      ].join("\n");
      const mid = waitMsg && waitMsg.result && waitMsg.result.message_id;
      if (mid) {
        await editMsg(env, chatId, mid, report, { inline_keyboard: [[{ text: "⬅️ Admin", callback_data: "adm:home" }]] });
      } else {
        await sendMsg(env, chatId, report);
      }
      return;
    }

    if (env.SUBSCRIBERS_KV) {
      await env.SUBSCRIBERS_KV.put(`draft:${fromId}`, JSON.stringify(draft), { expirationTtl: 900 });
    }
    const users = await listAllSubscribers(env);
    const activeUsers = users.filter((u) => u.subscribed !== false && !u.blocked && (!groupsOnly || isGroupRecord(u)));
    const activeGrps = activeUsers.filter((u) => isGroupRecord(u)).length;
    const activePrivs = activeUsers.length - activeGrps;
    const scopeLabel = groupsOnly
      ? `👥 ${activeGrps} nhóm`
      : `👤 ${activePrivs} · 👥 ${activeGrps} nhóm`;
    const preview = formatBroadcastPayload(arg, false);
    const confirmKb = {
      inline_keyboard: [
        [{ text: `✅ Gửi ngay (${activeUsers.length} mục tiêu)`, callback_data: "adm:bc_send" }],
        [
          { text: "🧪 Thử riêng", callback_data: "adm:bc_preview" },
          { text: "❌ Huỷ", callback_data: "adm:bc_cancel" },
        ],
      ],
    };
    if (photoFileId) {
      await sendPhotoMsg(env, chatId, photoFileId, preview, confirmKb);
    } else {
      await sendMsg(env, chatId, `<b>Xem trước (${scopeLabel})</b>\n\n` + preview, confirmKb);
    }
    return;
  }

  if (cmd === "/testpush") {
    if (!(await isAdminUser(env, fromId))) {
      await sendMsg(env, chatId, "⛔ Chỉ dành cho Admin.");
      return;
    }
    const preview = formatBroadcastPayload(`Kiểm tra thông báo tức thì từ ${BOT_BRAND}.`, false);
    await sendMsg(env, chatId, preview, { inline_keyboard: [[{ text: "⬅️ Admin", callback_data: "adm:home" }]] });
    return;
  }

  // 3) User & Group settings / static views
  if (cmd === "/notify") {
    const v = await userNotifyView(env, chatId, isGroup);
    await sendMsg(env, chatId, v.text, v.markup, threadExtra);
    return;
  }
  if (cmd === "/lichhoc" || cmd === "/tkb" || cmd === "/homnay" || cmd === "/ngaymai") {
    if (isGroup) {
      await sendMsg(
        env,
        chatId,
        "🔒 Lịch học cá nhân là dữ liệu riêng tư — vui lòng nhắn riêng với BOT (<code>/lichhoc</code> hoặc gửi tệp <code>.htm</code>).",
        null,
        threadExtra
      );
      return;
    }
    const rec = await loadUserSchedule(env, chatId);
    const mode = (cmd === "/homnay" || cmd === "/ngaymai") ? "today" : "home";
    if (mode === "home") {
      await sendScheduleGuideVideo(env, chatId);
    }
    const v = scheduleHomeView(rec, mode);
    await sendMsg(env, chatId, v.text, v.markup);
    return;
  }
  if (cmd === "/bat" || cmd === "/tat") {
    if (isGroup && !(await canManageGroup(env, msg.chat, fromId))) {
      await sendMsg(env, chatId, "⛔ Chỉ Quản trị viên nhóm mới bật/tắt thông báo của nhóm.", null, threadExtra);
      return;
    }
    const enable = cmd === "/bat";
    await setUserSubscription(env, chatId, enable, false);
    const v = await userNotifyView(env, chatId, isGroup);
    await sendMsg(env, chatId, v.text, v.markup, threadExtra);
    return;
  }
  if (cmd === "/settopic") {
    if (!isGroup) {
      await sendMsg(env, chatId, "ℹ️ Lệnh <code>/settopic</code> chỉ dùng trong Nhóm Telegram có bật Chủ đề (Topics).");
      return;
    }
    if (!(await canManageGroup(env, msg.chat, fromId))) {
      await sendMsg(env, chatId, "⛔ Chỉ Quản trị viên nhóm mới cài đặt được chủ đề nhận tin.", null, threadExtra);
      return;
    }
    const reset = arg.toLowerCase() === "off" || arg.toLowerCase() === "reset";
    if (reset || !msg.message_thread_id) {
      await setGroupTopic(env, chatId, null);
      await sendMsg(
        env,
        chatId,
        "✅ <b>Đã đặt kênh chính của nhóm</b> làm nơi nhận thông báo tự động từ 7 cổng HUB.",
        null,
        threadExtra
      );
      return;
    }
    await setGroupTopic(env, chatId, msg.message_thread_id);
    await sendMsg(
      env,
      chatId,
      `✅ <b>Đã ghim chủ đề này (<code>#${msg.message_thread_id}</code>)</b> làm nơi nhận thông báo tự động của nhóm.`,
      null,
      threadExtra
    );
    return;
  }
  if (cmd === "/start" || cmd === "/menu") {
    if (cmd === "/start" && isPrivate && /^lichhoc$/i.test(arg)) {
      const rec = await loadUserSchedule(env, chatId);
      await sendScheduleGuideVideo(env, chatId);
      const v = scheduleHomeView(rec, "home");
      await sendMsg(env, chatId, v.text, v.markup);
      return;
    }
    const v = mainMenuView(viewOpts);
    await sendMsg(env, chatId, v.text, v.markup, threadExtra);
    return;
  }
  if (cmd === "/help") {
    const v = helpView(viewOpts);
    await sendMsg(env, chatId, v.text, v.markup, threadExtra);
    return;
  }
  if (cmd === "/portals" || cmd === "/links") {
    const v = quickLinksView();
    await sendMsg(env, chatId, v.text, v.markup, threadExtra);
    return;
  }
  if (cmd === "/author" || cmd === "/about") {
    const v = authorView();
    await sendMsg(env, chatId, v.text, v.markup, threadExtra);
    return;
  }
  if (cmd === "/clear") {
    if (isGroup) {
      await sendMsg(
        env,
        chatId,
        "ℹ️ Tính năng dọn chat chỉ dùng trong tin nhắn riêng để bảo vệ lịch sử của nhóm.",
        null,
        threadExtra
      );
      return;
    }
    const reqCount = parseInt(arg, 10) || 100;
    await clearChatHistory(env, chatId, msg.message_id, reqCount);
    await sendMsg(
      env,
      chatId,
      "🧹 <b>Đã dọn lịch sử gần đây.</b>\n(Telegram giới hạn xoá tin trong 48 giờ)",
      {
        inline_keyboard: [[
          { text: "📌 Menu", callback_data: "m:home" },
          { text: "🗑️ Ẩn", callback_data: "del:self" },
        ]],
      }
    );
    return;
  }

  // 4) Live routes
  let route = null;
  let loadingText = "⏳ Đang tải...";

  if (cmd === "/online") {
    route = "src:online:1";
    loadingText = "🏛️ Đang tải Online HUB...";
  } else if (cmd === "/latest") {
    route = "list:all:latest:1";
    loadingText = "⚡ Đang tải tin mới nhất...";
  } else if (cmd === "/update") {
    route = "rf:list:all:latest:1";
    loadingText = "⚡ Đang cập nhật trực tiếp 7 cổng HUB...";
  } else if (cmd === "/full7d") {
    route = "list:all:7:1";
    loadingText = "📅 Đang tải tin 7 ngày...";
  } else if (cmd === "/full30d") {
    route = "list:all:30:1";
    loadingText = "🗓️ Đang tải tin 30 ngày...";
  } else if (cmd === "/thi") {
    route = "tp:exam:1";
    loadingText = "📝 Đang tải Lịch thi...";
  } else if (cmd === "/daotao") {
    route = "src:daotao:1";
    loadingText = "🎓 Đang tải Phòng Đào tạo...";
  } else if (cmd === "/scc") {
    route = "src:scc:1";
    loadingText = "🤝 Đang tải Trung tâm SV...";
  } else if (cmd === "/hocphi") {
    route = "tp:tuition:1";
    loadingText = "💰 Đang tải Học phí...";
  } else if (cmd === "/hocbong") {
    route = "tp:scholar:1";
    loadingText = "🏆 Đang tải Học bổng...";
  } else if (cmd === "/digest") {
    route = "digest:7";
    loadingText = "📰 Đang tổng hợp...";
  } else if (cmd === "/status") {
    route = "rf:status";
    loadingText = "📊 Đang kiểm tra 7 cổng HUB...";
  } else if (cmd === "/find" || !isCommand) {
    const kw = arg.trim();
    if (!kw) {
      const v = searchMenuView();
      await sendMsg(env, chatId, v.text, v.markup, threadExtra);
      return;
    }
    const safeKw = truncateUtf8(kw.replace(/:/g, " "), 36).trim();
    route = `q:${safeKw}:1`;
    loadingText = `🔎 Đang tìm "<b>${escapeHtml(safeKw)}</b>"...`;
  } else {
    if (!isPrivate) return;
    const v = mainMenuView(viewOpts);
    await sendMsg(env, chatId, v.text, v.markup);
    return;
  }

  // Tuyến đọc nhanh qua Snapshot/Edge Cache gửi thẳng trong 1 lệnh Telegram (không nhấp nháy loading)
  const needsLoading = route.startsWith("rf:") || route === "list:all:30:1" || !(await isSnapshotWarm(env));
  let msgId = null;
  if (needsLoading) {
    const sent = await sendMsg(env, chatId, loadingText, null, threadExtra);
    msgId = sent && sent.result && sent.result.message_id;
  }

  try {
    const view = await renderRoute(route, false, env, ctx, viewOpts);
    if (msgId) {
      await editMsg(env, chatId, msgId, view.text, view.markup);
    } else {
      await sendMsg(env, chatId, view.text, view.markup, threadExtra);
    }
  } catch (e) {
    log("handleMessage route error", route, e);
    const errText = `⚠️ Không thể kết nối HUB: <code>${escapeHtml(e.message || e)}</code>`;
    const fallbackKb = { inline_keyboard: [[{ text: "📌 Menu", callback_data: "m:home" }]] };
    if (msgId) {
      await editMsg(env, chatId, msgId, errText, fallbackKb);
    } else {
      await sendMsg(env, chatId, errText, fallbackKb, threadExtra);
    }
  }
}

async function handleCallback(cb, env, ctx = null) {
  const data = cb.data || "";
  const msg = cb.message;
  const chatId = msg && msg.chat && msg.chat.id;
  const fromId = (cb.from && cb.from.id) || chatId;
  const messageId = msg && msg.message_id;
  const isGroup = isGroupChat(msg && msg.chat);
  const threadExtra = isGroup && msg && msg.message_thread_id ? { message_thread_id: msg.message_thread_id } : {};

  if (msg && msg.chat) {
    await trackSubscriber(env, msg.chat, cb.from, false);
  }

  if (data === "noop") {
    await answerCb(env, cb.id);
    return;
  }

  // Personal Class Schedule callbacks (private chat only)
  if (data.startsWith("sched:")) {
    if (isGroup) {
      await answerCb(env, cb.id, "🔒 Vui lòng quản lý lịch học trong tin nhắn riêng.", true);
      return;
    }
    if (data === "sched:home") {
      await answerCb(env, cb.id, "Đang mở Lịch học cá nhân...");
      const rec = await loadUserSchedule(env, chatId);
      await sendScheduleGuideVideo(env, chatId);
      const v = scheduleHomeView(rec, "home");
      if (chatId) await sendMsg(env, chatId, v.text, v.markup);
      return;
    }
    if (data === "sched:back" || data === "sched:today" || data === "sched:all") {
      await answerCb(env, cb.id);
      const rec = await loadUserSchedule(env, chatId);
      const mode = data === "sched:back" ? "home" : data.split(":")[1];
      const v = scheduleHomeView(rec, mode);
      if (chatId && messageId) await editMsg(env, chatId, messageId, v.text, v.markup);
      return;
    }
    if (data === "sched:video") {
      await answerCb(env, cb.id, "Đang gửi video hướng dẫn...");
      if (chatId) await sendScheduleGuideVideo(env, chatId);
      return;
    }
    if (data === "sched:on" || data === "sched:off") {
      const enable = data === "sched:on";
      const rec = await loadUserSchedule(env, chatId);
      if (rec) {
        rec.enabled = enable;
        await saveUserSchedule(env, chatId, rec);
      }
      await answerCb(env, cb.id, enable ? "Đã bật nhắc lịch học" : "Đã tắt nhắc lịch học");
      const v = scheduleHomeView(rec, "home");
      if (chatId && messageId) await editMsg(env, chatId, messageId, v.text, v.markup);
      return;
    }
    if (data === "sched:test") {
      await answerCb(env, cb.id, "Đang gửi thử nhắc lịch...");
      const rec = await loadUserSchedule(env, chatId);
      const occs = rec && rec.classes ? generateUpcomingOccurrences(rec.classes, Date.now(), 60, 1) : [];
      const sample = occs[0] || {
        courseCode: "HUB101",
        courseName: "Lớp học mẫu",
        dayLabel: "Thứ 2",
        dateLabel: fmtDate(vnToday()),
        sessionLabel: "Ca Sáng",
        timeLabel: "07:00",
        room: "A005",
        campus: "TĐ (Thủ Đức)",
        note: "Mẫu thông báo trước 12 tiếng & 1 tiếng",
      };
      const c12 = buildScheduleReminderCard(sample, "12h");
      const c1 = buildScheduleReminderCard(sample, "1h");
      await sendMsg(env, chatId, c12.text, c12.markup);
      await sendMsg(env, chatId, c1.text, c1.markup);
      return;
    }
    if (data === "sched:clear_ask") {
      await answerCb(env, cb.id);
      if (chatId && messageId) {
        await editMsg(
          env,
          chatId,
          messageId,
          "<b>Xoá lịch học cá nhân?</b>\n" + LINE + "\nToàn bộ danh sách môn học và lịch nhắc 12h/1h của bạn sẽ bị gỡ.",
          {
            inline_keyboard: [[
              { text: "🗑️ Xác nhận xoá", callback_data: "sched:clear_confirm" },
              { text: "⬅️ Quay lại", callback_data: "sched:back" },
            ]],
          }
        );
      }
      return;
    }
    if (data === "sched:clear_confirm") {
      await deleteUserSchedule(env, chatId);
      await answerCb(env, cb.id, "Đã xoá lịch học");
      const v = scheduleHomeView(null, "home");
      if (chatId && messageId) await editMsg(env, chatId, messageId, v.text, v.markup);
      return;
    }
    return;
  }

  if (data === "user:notify_view") {
    await answerCb(env, cb.id);
    if (chatId && messageId) {
      const v = await userNotifyView(env, chatId, isGroup);
      await editMsg(env, chatId, messageId, v.text, v.markup);
    }
    return;
  }

  if (data === "user:notify_on" || data === "user:notify_off") {
    if (isGroup && !(await canManageGroup(env, msg.chat, fromId))) {
      await answerCb(env, cb.id, "⛔ Chỉ Quản trị viên nhóm mới thay đổi được cài đặt này.", true);
      return;
    }
    const enable = data === "user:notify_on";
    await setUserSubscription(env, chatId, enable, false);
    await answerCb(env, cb.id, enable ? "Đã bật thông báo" : "Đã tắt thông báo");
    if (chatId && messageId) {
      const v = await userNotifyView(env, chatId, isGroup);
      await editMsg(env, chatId, messageId, v.text, v.markup);
    }
    return;
  }

  // Admin callbacks
  if (data.startsWith("adm:")) {
    if (isGroup) {
      await answerCb(env, cb.id, "🔒 Vui lòng mở Admin trong tin nhắn riêng.", true);
      return;
    }
    if (!(await isAdminUser(env, fromId))) {
      await answerCb(env, cb.id, "⛔ Chỉ dành cho Admin", true);
      return;
    }
    if (data === "adm:home") {
      await answerCb(env, cb.id);
      const v = await adminHomeView(env, fromId);
      await editMsg(env, chatId, messageId, v.text, v.markup);
      return;
    }
    if (data.startsWith("adm:users:")) {
      const parts = data.split(":");
      const hasFilter = parts.length >= 4;
      const filter = hasFilter ? parts[2] : "all";
      const page = parseInt(hasFilter ? parts[3] : parts[2], 10) || 1;
      await answerCb(env, cb.id);
      const v = await adminUsersView(env, page, filter);
      await editMsg(env, chatId, messageId, v.text, v.markup);
      return;
    }
    if (data === "adm:bc_ask" || data === "adm:bc_urgent_ask") {
      const isUrgent = data === "adm:bc_urgent_ask";
      await answerCb(env, cb.id);
      await sendMsg(
        env,
        chatId,
        (isUrgent ? "🚨 <b>Soạn thông báo phát sóng KHẨN</b>\n" : "📢 <b>Soạn thông báo phát sóng</b>\n") +
        "Trả lời tin này bằng văn bản hoặc ảnh kèm chú thích.",
        { force_reply: true, input_field_placeholder: "Nhập nội dung thông báo..." }
      );
      return;
    }
    if (data === "adm:bc_preview") {
      const draft = env.SUBSCRIBERS_KV ? await env.SUBSCRIBERS_KV.get(`draft:${fromId}`, { type: "json" }) : null;
      if (!draft) {
        await answerCb(env, cb.id, "Bản nháp đã hết hạn.", true);
        return;
      }
      await answerCb(env, cb.id, "Đang gửi thử...");
      const formatted = formatBroadcastPayload(draft.text || "", Boolean(draft.urgent));
      if (draft.photoFileId) {
        await sendPhotoMsg(env, chatId, draft.photoFileId, formatted);
      } else {
        await sendMsg(env, chatId, formatted);
      }
      return;
    }
    if (data === "adm:bc_cancel") {
      if (env.SUBSCRIBERS_KV) await env.SUBSCRIBERS_KV.delete(`draft:${fromId}`);
      await answerCb(env, cb.id, "Đã huỷ");
      const v = await adminHomeView(env, fromId);
      if (msg && msg.photo) {
        await tgApi(env, "deleteMessage", { chat_id: chatId, message_id: messageId });
        await sendMsg(env, chatId, v.text, v.markup);
      } else {
        await editMsg(env, chatId, messageId, v.text, v.markup);
      }
      return;
    }
    if (data === "adm:bc_send") {
      const draft = env.SUBSCRIBERS_KV ? await env.SUBSCRIBERS_KV.get(`draft:${fromId}`, { type: "json" }) : null;
      if (!draft) {
        await answerCb(env, cb.id, "Bản nháp đã hết hạn.", true);
        return;
      }
      await answerCb(env, cb.id, "Đang phát sóng...");
      if (env.SUBSCRIBERS_KV) await env.SUBSCRIBERS_KV.delete(`draft:${fromId}`);
      let statusMid = messageId;
      if (msg && msg.photo) {
        const sentWait = await sendMsg(env, chatId, "⏳ Đang gửi thông báo...");
        statusMid = sentWait && sentWait.result && sentWait.result.message_id;
      } else {
        await editMsg(env, chatId, messageId, "⏳ Đang gửi thông báo...");
      }
      const stat = await executeBroadcast(env, draft);
      const report = [
        "✅ <b>Đã phát sóng</b>",
        LINE,
        `Thành công: <b>${stat.sent}/${stat.total}</b> · Chặn: ${stat.blocked} · Lỗi: ${stat.failed}`,
        `<code>${vnNowLabel()}</code>`,
      ].join("\n");
      const doneKb = { inline_keyboard: [[{ text: "⬅️ Admin", callback_data: "adm:home" }]] };
      if (statusMid) {
        await editMsg(env, chatId, statusMid, report, doneKb);
      } else {
        await sendMsg(env, chatId, report, doneKb);
      }
      return;
    }
    if (data === "adm:test_self") {
      await answerCb(env, cb.id, "Đang gửi thử...");
      const preview = formatBroadcastPayload(`Kiểm tra thông báo tức thì từ ${BOT_BRAND}.`, false);
      await sendMsg(env, chatId, preview);
      return;
    }
    if (data === "adm:scan_now") {
      await answerCb(env, cb.id, "Đang quét 7 cổng HUB...");
      await editMsg(env, chatId, messageId, "⏳ Đang quét 7 cổng HUB (ưu tiên Online HUB #1)...");
      const res = await runAutoMonitorCron(env, true);
      const reportLines = [
        "✅ <b>Quét hoàn tất</b>",
        LINE,
        `Online HUB (#1): ${res.onlineOk ? "🟢 Trực tuyến" : "🟡 Tạm chậm"}`,
        `Phản hồi: <b>${res.okCount}/${res.totalSources}</b> cổng · <code>${res.ms || 0}ms</code>`,
        `Tin mới đẩy: <b>${res.pushedNotices}</b> (${res.totalDelivered} lượt gửi)`,
      ];
      if (res.failed && res.failed.length) {
        reportLines.push(`⚠️ Chậm/Lỗi: <code>${escapeHtml(res.failed.slice(0, 3).join(", "))}</code>`);
      }
      reportLines.push(`<code>${vnNowLabel()}</code>`);
      await editMsg(env, chatId, messageId, reportLines.join("\n"), {
        inline_keyboard: [[{ text: "⬅️ Admin", callback_data: "adm:home" }]],
      });
      return;
    }
    return;
  }

  if (data === "del:self") {
    await answerCb(env, cb.id);
    if (chatId && messageId) {
      await tgApi(env, "deleteMessage", { chat_id: chatId, message_id: messageId });
    }
    return;
  }

  if (data === "clear:ask") {
    if (isGroup) {
      await answerCb(env, cb.id, "Chỉ dùng trong chat riêng để bảo vệ lịch sử nhóm.", true);
      return;
    }
    await answerCb(env, cb.id);
    if (chatId && messageId) {
      await editMsg(
        env,
        chatId,
        messageId,
        "<b>Dọn lịch sử chat</b>\n" + LINE + "\nChọn số tin gần nhất muốn xoá (trong 48 giờ):",
        {
          inline_keyboard: [
            [
              { text: "🧹 100 tin", callback_data: "clear:run:100" },
              { text: "🔥 300 tin", callback_data: "clear:run:300" },
            ],
            [{ text: "⬅️ Menu", callback_data: "m:home" }],
          ],
        }
      );
    }
    return;
  }

  if (data.startsWith("clear:run:")) {
    if (isGroup) {
      await answerCb(env, cb.id, "Chỉ dùng trong chat riêng.", true);
      return;
    }
    const count = parseInt(data.split(":")[2], 10) || 100;
    await answerCb(env, cb.id, "Đang dọn...");
    if (chatId && messageId) {
      await clearChatHistory(env, chatId, messageId, count);
      await sendMsg(
        env,
        chatId,
        "🧹 <b>Đã dọn lịch sử gần đây.</b>\n(Telegram giới hạn xoá tin trong 48 giờ)",
        {
          inline_keyboard: [[
            { text: "📌 Menu", callback_data: "m:home" },
            { text: "🗑️ Ẩn", callback_data: "del:self" },
          ]],
        }
      );
    }
    return;
  }

  if (data === "m:search_ask") {
    await answerCb(env, cb.id);
    if (chatId) {
      await sendMsg(
        env,
        chatId,
        "🔎 <b>Nhập từ khoá cần tìm</b> (không cần dấu):",
        { force_reply: true, selective: isGroup, input_field_placeholder: "VD: hoc bong, lich thi, hoc phi..." },
        threadExtra
      );
    }
    return;
  }

  const toast =
    data.startsWith("v:") ? "Đang mở bài viết..."
    : data.startsWith("rf:") ? "Đang cập nhật..."
    : data === "status" ? "Đang kiểm tra 7 cổng..."
    : data.startsWith("m:") ? ""
    : "Đang tải...";
  await answerCb(env, cb.id, toast);

  if (!chatId || !messageId) return;

  try {
    const botMeta = (data === "m:home" || data === "m:help") ? await getBotMeta(env) : { username: "" };
    const view = await renderRoute(data, false, env, ctx, { isGroup, botUsername: botMeta.username || "" });
    await editMsg(env, chatId, messageId, view.text, view.markup);
  } catch (e) {
    log("handleCallback error", data, e);
    const errText = `⚠️ Không thể tải: <code>${escapeHtml(e.message || e)}</code>`;
    await editMsg(env, chatId, messageId, errText, {
      inline_keyboard: [
        [
          { text: "🔄 Thử lại", callback_data: data },
          { text: "📌 Menu", callback_data: "m:home" },
        ],
      ],
    });
  }
}

async function handleInlineQuery(iq, env, ctx = null) {
  const q = (iq.query || "").trim();
  try {
    const data = await fetchAllSources(1, false, env, ctx);
    let items = mergeAndDedupe(data.bySource, null);
    if (q) {
      const qn = stripAccents(q).toLowerCase();
      items = items.filter((it) => stripAccents(it.title).toLowerCase().includes(qn));
    }
    const results = items.slice(0, 15).map((it) => {
      const src = SOURCE_BY_KEY[it.source] || { emoji: "📌", name: it.source, short: it.source };
      const cat = classifyItem(it.title, it.source);
      const cardText = [
        `${cat.icon} <b>${escapeHtml(it.title)}</b>`,
        LINE,
        `Nguồn: ${src.emoji} ${escapeHtml(src.name)}`,
        `Ngày: <code>${escapeHtml(it.date)}</code> · <code>${cat.tag}</code>`,
      ].join("\n");
      return {
        type: "article",
        id: `${it.code}_${it.id}`.slice(0, 60),
        title: `${cat.icon} ${it.title.slice(0, 90)}`,
        description: `${src.short} · ${it.date}`,
        input_message_content: {
          message_text: cardText,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        },
        reply_markup: {
          inline_keyboard: [[{ text: "🌐 Mở bài viết", url: it.url }]],
        },
      };
    });

    await tgApi(env, "answerInlineQuery", {
      inline_query_id: iq.id,
      results,
      cache_time: 120,
      is_personal: false,
    });
  } catch (e) {
    log("inlineQuery error", e);
  }
}

async function processUpdate(update, env, ctx = null) {
  if (update.my_chat_member) {
    await handleMyChatMember(update.my_chat_member, env);
  } else if (update.callback_query) {
    await handleCallback(update.callback_query, env, ctx);
  } else if (update.message) {
    await handleMessage(update.message, env, ctx);
  } else if (update.inline_query) {
    await handleInlineQuery(update.inline_query, env, ctx);
  }
}

// ---------------------------------------------------------------- Auto-Setup Endpoint

async function handleSetup(request, env) {
  const url = new URL(request.url);
  if (env.SETUP_SECRET && url.searchParams.get("key") !== env.SETUP_SECRET) {
    return new Response("Forbidden", { status: 403 });
  }
  if (!env.BOT_TOKEN) {
    return new Response("Missing BOT_TOKEN", { status: 500 });
  }
  const webhookUrl = `${url.origin}/webhook`;
  const [rHook, rCmds, rGroupCmds, rMenu, rName, meta] = await Promise.all([
    tgApi(env, "setWebhook", {
      url: webhookUrl,
      allowed_updates: ["message", "callback_query", "inline_query", "my_chat_member"],
      drop_pending_updates: false,
    }),
    tgApi(env, "setMyCommands", { commands: BOT_COMMANDS }),
    tgApi(env, "setMyCommands", {
      commands: GROUP_BOT_COMMANDS,
      scope: { type: "all_group_chats" },
    }),
    tgApi(env, "setChatMenuButton", { menu_button: { type: "commands" } }),
    tgApi(env, "setMyName", { name: BOT_BRAND }),
    getBotMeta(env, true),
  ]);

  return new Response(
    JSON.stringify(
      {
        status: rHook.ok && rCmds.ok && rGroupCmds.ok && rMenu.ok ? "ALL_OK" : "PARTIAL_ERROR",
        bot_name: BOT_BRAND,
        bot_username: meta.username || "",
        can_join_groups: Boolean(meta.canJoinGroups),
        can_read_all_group_messages: Boolean(meta.canReadAllGroupMessages),
        add_to_group_url: meta.username ? `https://t.me/${meta.username}?startgroup=hubnews` : "",
        webhook_url: webhookUrl,
        setWebhook: rHook,
        setMyCommands: rCmds,
        setGroupCommands: rGroupCmds,
        setChatMenuButton: rMenu,
        setMyName: rName,
      },
      null,
      2
    ),
    { headers: { "Content-Type": "application/json; charset=utf-8" } }
  );
}

// ---------------------------------------------------------------- Android & Mobile JSON API

function apiJsonResponse(payload, status = 200, maxAgeSec = 30) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Cache-Control": maxAgeSec > 0 ? `public, max-age=${maxAgeSec}` : "no-store",
    },
  });
}

function serializeSourceMeta(s) {
  return {
    key: s.key,
    code: s.code,
    name: s.name,
    shortName: s.short,
    emoji: s.emoji,
    url: s.url,
    priority: s.priority,
  };
}

function enrichApiItem(it) {
  const src = SOURCE_BY_KEY[it.source] || { emoji: "📌", name: it.source, short: it.source, priority: 99 };
  const norm = stripAccents(it.title).toLowerCase();
  const cat = classifyItem(it.title, it.source, norm);
  const urgent = isUrgentTitle(it.title, norm);
  return {
    uid: `${it.code}:${it.id}`,
    id: String(it.id),
    code: String(it.code),
    source: String(it.source),
    sourceName: src.name,
    sourceShort: src.short,
    sourceEmoji: src.emoji,
    priority: src.priority,
    title: it.title,
    date: it.date,
    ts: it.ts || 0,
    url: it.url,
    topicKey: cat.key,
    topicLabel: cat.label,
    topicTag: cat.tag,
    urgent,
    alsoIn: Array.isArray(it.alsoIn) ? it.alsoIn : [],
  };
}

async function handleApiNews(url, env, ctx) {
  const sourceParam = (url.searchParams.get("source") || "all").trim().toLowerCase();
  const topicParam = (url.searchParams.get("topic") || "all").trim().toLowerCase();
  const daysRaw = parseInt(url.searchParams.get("days") || "", 10);
  const days = Number.isFinite(daysRaw) && daysRaw > 0 ? Math.min(daysRaw, 90) : null;
  const q = (url.searchParams.get("q") || "").trim();
  const limitRaw = parseInt(url.searchParams.get("limit") || "80", 10);
  const limit = Math.min(Math.max(1, Number.isFinite(limitRaw) ? limitRaw : 80), 150);
  const refresh = url.searchParams.get("refresh") === "1";

  const onlinePages = days && days >= 30 ? 3 : (q ? 2 : 1);
  const [data, announcements] = await Promise.all([
    fetchAllSources(onlinePages, refresh, env, ctx),
    loadAdminAnnouncements(env),
  ]);

  let items;
  if (sourceParam !== "all" && SOURCE_BY_KEY[sourceParam]) {
    let rawList = (data.bySource && data.bySource[sourceParam]) || [];
    if (days !== null) {
      const c = vnToday();
      c.setUTCDate(c.getUTCDate() - days);
      rawList = rawList.filter((it) => it.ts >= c.getTime());
    }
    items = rawList.map((it) => ({ ...it, alsoIn: [] }));
  } else {
    items = mergeAndDedupe(data.bySource || {}, days);
  }

  let enriched = items.map(enrichApiItem);

  if (topicParam && topicParam !== "all") {
    enriched = topicParam === "urgent"
      ? enriched.filter((it) => it.urgent)
      : enriched.filter((it) => it.topicKey === topicParam);
  }

  if (q) {
    const qn = stripAccents(q).toLowerCase();
    enriched = enriched.filter((it) => stripAccents(it.title).toLowerCase().includes(qn));
  }

  const snap = await loadHubSnapshot(env);
  return apiJsonResponse({
    ok: true,
    brand: BOT_BRAND,
    fetchedAt: data.fetchedAt || vnNowLabel(),
    savedAt: (snap && snap.savedAt) || Date.now(),
    author: { name: AUTHOR_NAME, fbUrl: AUTHOR_FB_URL },
    sources: SOURCES.map(serializeSourceMeta),
    health: data.health || [],
    announcements: announcements.slice(0, 5),
    total: enriched.length,
    items: enriched.slice(0, limit),
  }, 200, refresh ? 0 : 30);
}

async function handleApiDetail(url) {
  const code = (url.searchParams.get("code") || "").trim().toLowerCase();
  const id = (url.searchParams.get("id") || "").trim();
  const refresh = url.searchParams.get("refresh") === "1";
  if (!code || !id || !DETAIL_ROUTES[code]) {
    return apiJsonResponse({ ok: false, error: "Tham số code/id không hợp lệ" }, 400, 0);
  }
  try {
    const detail = await fetchArticleDetail(code, id, refresh);
    const norm = stripAccents(detail.title).toLowerCase();
    const cat = classifyItem(detail.title, detail.source, norm);
    const urgent = isUrgentTitle(detail.title, norm);
    return apiJsonResponse({
      ok: true,
      detail: {
        code,
        id,
        ...detail,
        topicKey: cat.key,
        topicLabel: cat.label,
        topicTag: cat.tag,
        urgent,
      },
    }, 200, refresh ? 0 : 300);
  } catch (e) {
    return apiJsonResponse({ ok: false, error: String((e && e.message) || e) }, 502, 0);
  }
}

async function handleApiStatus(url, env, ctx) {
  const live = url.searchParams.get("live") === "1";
  const data = await fetchAllSources(1, live, env, ctx);
  const health = data.health || [];
  const okCount = health.filter((h) => h.ok).length;
  const totalItems = health.reduce((s, h) => s + (h.count || 0), 0);
  return apiJsonResponse({
    ok: true,
    brand: BOT_BRAND,
    fetchedAt: data.fetchedAt || vnNowLabel(),
    okCount,
    totalSources: SOURCES.length,
    totalItems,
    sources: SOURCES.map(serializeSourceMeta),
    health,
  }, 200, live ? 0 : 30);
}

// ---------------------------------------------------------------- Personal Class Schedule (.htm Parser & 12h/1h Reminders)

const SCHEDULE_MORNING_HOUR = 7;
const SCHEDULE_MORNING_MIN = 0;
const SCHEDULE_AFTERNOON_HOUR = 13;
const SCHEDULE_AFTERNOON_MIN = 0;
const SCHEDULE_EVENING_HOUR = 18;
const SCHEDULE_EVENING_MIN = 0;

function vnDayLabel(dayOfWeek) {
  if (dayOfWeek === 8) return "Chủ nhật";
  if (dayOfWeek >= 2 && dayOfWeek <= 7) return `Thứ ${dayOfWeek}`;
  return "—";
}

function jsUtcDayToVnDay(jsDay) {
  return jsDay === 0 ? 8 : jsDay + 1;
}

function isoDateFromParts(y, m, d) {
  if (!y || !m || !d || m < 1 || m > 12 || d < 1 || d > 31) return "";
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function vnDisplayDateFromIso(iso) {
  const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso || "—");
}

function vnDayFromIso(iso) {
  const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return 0;
  const dt = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return isNaN(dt.getTime()) ? 0 : jsUtcDayToVnDay(dt.getUTCDay());
}

function detectDocumentYear(rawHtml) {
  const headText = cleanText(String(rawHtml || "").slice(0, 6000));
  const years = [...headText.matchAll(/\b(202[4-9]|203\d)\b/g)].map((m) => parseInt(m[1], 10));
  if (years.length) return Math.max(...years);
  return new Date(Date.now() + VN_OFFSET).getUTCFullYear();
}

function parseVnDayOfWeek(text, allowBareNumber = false) {
  const norm = stripAccents(text).toLowerCase();
  if (/\b(?:chu\s*nhat|cn)\b/.test(norm)) return 8;
  if (/\b(?:thu\s*hai|thu\s*2|t2)\b/.test(norm)) return 2;
  if (/\b(?:thu\s*ba|thu\s*3|t3)\b/.test(norm)) return 3;
  if (/\b(?:thu\s*tu|thu\s*4|t4)\b/.test(norm)) return 4;
  if (/\b(?:thu\s*nam|thu\s*5|t5)\b/.test(norm)) return 5;
  if (/\b(?:thu\s*sau|thu\s*6|t6)\b/.test(norm)) return 6;
  if (/\b(?:thu\s*bay|thu\s*7|t7)\b/.test(norm)) return 7;
  if (allowBareNumber) {
    const bare = norm.trim().match(/^([2-8])$/);
    if (bare) return parseInt(bare[1], 10);
  }
  return 0;
}

function normalizeHubText(str) {
  return String(str || "")
    .replace(/\u00D0/g, "Đ")
    .replace(/\u00F0/g, "đ")
    .replace(WS_RE, " ")
    .trim();
}

function formatHubCampus(rawCampus) {
  const s = normalizeHubText(rawCampus);
  if (!s) return "";
  if (/36\s*(?:TTĐ|Tôn\s*Thất\s*Đạm)/i.test(s)) return "Q1 · 36 Tôn Thất Đạm";
  if (/56\s*Hoàng\s*Diệu|Thủ\s*Đức|\bTĐ\b/i.test(s)) return "Thủ Đức · 56 Hoàng Diệu 2";
  if (/Hàm\s*Nghi/i.test(s)) return "Q1 · Hàm Nghi";
  if (/online/i.test(s)) return "Học Online";
  return s;
}

function extractBalancedHtmlTables(html) {
  const src = String(html || "");
  const tokenRe = /<(\/?)table\b[^>]*>/gi;
  const stack = [];
  const results = [];
  let m;
  while ((m = tokenRe.exec(src)) !== null) {
    if (!m[1]) {
      stack.push({ start: m.index, depth: stack.length });
    } else if (stack.length > 0) {
      const open = stack.pop();
      results.push({
        html: src.slice(open.start, tokenRe.lastIndex),
        depth: open.depth,
        start: open.start,
      });
    }
  }
  // Ưu tiên bảng trong cùng (lá) trước bảng bọc ngoài để tránh bảng layout che mất grvHocphandangky!
  results.sort((a, b) => (b.depth - a.depth) || (a.start - b.start));
  return results.map((r) => r.html);
}

function detectSessionAndTime(text, fallbackSession = "morning") {
  const norm = stripAccents(text).toLowerCase();

  // Kiểm tra giờ bắt đầu tường minh dạng 7H00 - 11h05, 13H00 - 17h05, 18:00...
  const explicitTime = norm.match(/\b(\d{1,2})\s*[:hg]\s*(\d{2})\b/);
  if (explicitTime) {
    const h = parseInt(explicitTime[1], 10);
    if (h >= 6 && h < 12) {
      return { session: "morning", sessionLabel: "Ca Sáng", startHour: SCHEDULE_MORNING_HOUR, startMinute: SCHEDULE_MORNING_MIN };
    }
    if (h >= 12 && h < 17) {
      return { session: "afternoon", sessionLabel: "Ca Chiều", startHour: SCHEDULE_AFTERNOON_HOUR, startMinute: SCHEDULE_AFTERNOON_MIN };
    }
    if (h >= 17 && h <= 22) {
      return { session: "evening", sessionLabel: "Ca Tối", startHour: SCHEDULE_EVENING_HOUR, startMinute: SCHEDULE_EVENING_MIN };
    }
  }

  // Kiểm tra buổi/ca rõ ràng (Sáng = 07:00, Chiều = 13:00 theo quy ước HUB)
  const hasMorningWord = /\b(?:ca\s*s(?:ang)?\b|buoi\s*sang|\bsang\b|0?7[:hg]00|0?6[:hg]30)/.test(norm);
  const hasAfternoonWord = /\b(?:ca\s*c\d?\b|ca\s*chieu|buoi\s*chieu|\bchieu\b|13[:hg]00|12[:hg]30)/.test(norm);
  const hasEveningWord = /\b(?:ca\s*t(?:oi)?\b|buoi\s*toi|\btoi\b|18[:hg]00|17[:hg]45)/.test(norm);

  // Kiểm tra tiết học (Tiết 1-5 -> Sáng 07:00, Tiết 6-10 -> Chiều 13:00, Tiết 11+ -> Tối 18:00)
  const periodMatch = norm.match(/\b(?:tiet|t)\s*[:.]?\s*(\d{1,2})\s*(?:[-–—>]|den|to)\s*(\d{1,2})/) ||
                      norm.match(/\btiet\s*[:.]?\s*(\d{1,2})\b/);
  if (periodMatch) {
    const startP = parseInt(periodMatch[1], 10);
    if (startP >= 1 && startP <= 5) {
      return { session: "morning", sessionLabel: "Ca Sáng", startHour: SCHEDULE_MORNING_HOUR, startMinute: SCHEDULE_MORNING_MIN };
    }
    if (startP >= 6 && startP <= 10) {
      return { session: "afternoon", sessionLabel: "Ca Chiều", startHour: SCHEDULE_AFTERNOON_HOUR, startMinute: SCHEDULE_AFTERNOON_MIN };
    }
    if (startP >= 11 && startP <= 16) {
      return { session: "evening", sessionLabel: "Ca Tối", startHour: SCHEDULE_EVENING_HOUR, startMinute: SCHEDULE_EVENING_MIN };
    }
  }

  if (hasAfternoonWord && !hasMorningWord) {
    return { session: "afternoon", sessionLabel: "Ca Chiều", startHour: SCHEDULE_AFTERNOON_HOUR, startMinute: SCHEDULE_AFTERNOON_MIN };
  }
  if (hasMorningWord) {
    return { session: "morning", sessionLabel: "Ca Sáng", startHour: SCHEDULE_MORNING_HOUR, startMinute: SCHEDULE_MORNING_MIN };
  }
  if (hasEveningWord) {
    return { session: "evening", sessionLabel: "Ca Tối", startHour: SCHEDULE_EVENING_HOUR, startMinute: SCHEDULE_EVENING_MIN };
  }

  if (fallbackSession === "afternoon") {
    return { session: "afternoon", sessionLabel: "Ca Chiều", startHour: SCHEDULE_AFTERNOON_HOUR, startMinute: SCHEDULE_AFTERNOON_MIN };
  }
  if (fallbackSession === "evening") {
    return { session: "evening", sessionLabel: "Ca Tối", startHour: SCHEDULE_EVENING_HOUR, startMinute: SCHEDULE_EVENING_MIN };
  }
  return { session: "morning", sessionLabel: "Ca Sáng", startHour: SCHEDULE_MORNING_HOUR, startMinute: SCHEDULE_MORNING_MIN };
}

function parseDateRangeFromText(text, defaultYear) {
  const s = String(text || "");
  // Dạng đầy đủ: DD/MM/YYYY - DD/MM/YYYY hoặc DD/MM – DD/MM/YYYY hoặc DD/MM – DD/MM
  const rangeRe = /(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{4}))?\s*(?:[-–—~]|->|đến)\s*(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{4}))?/i;
  const rm = s.match(rangeRe);
  if (rm) {
    const d1 = parseInt(rm[1], 10), m1 = parseInt(rm[2], 10);
    const d2 = parseInt(rm[4], 10), m2 = parseInt(rm[5], 10);
    let y2 = rm[6] ? parseInt(rm[6], 10) : (rm[3] ? parseInt(rm[3], 10) : defaultYear);
    let y1 = rm[3] ? parseInt(rm[3], 10) : y2;
    if (!rm[3] && m1 > m2) y1 = y2 - 1;
    const startDate = isoDateFromParts(y1, m1, d1);
    const endDate = isoDateFromParts(y2, m2, d2);
    if (startDate && endDate) return { startDate, endDate };
  }
  return { startDate: "", endDate: "" };
}

function parseSingleDateFromText(text, defaultYear) {
  const s = String(text || "");
  const mFull = s.match(/\b(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})\b/);
  if (mFull) return isoDateFromParts(parseInt(mFull[3], 10), parseInt(mFull[2], 10), parseInt(mFull[1], 10));
  const mShort = s.match(/\b(\d{1,2})\/(\d{1,2})\b/);
  if (mShort) {
    const d = parseInt(mShort[1], 10), mo = parseInt(mShort[2], 10);
    if (d >= 1 && d <= 31 && mo >= 1 && mo <= 12) return isoDateFromParts(defaultYear, mo, d);
  }
  return "";
}

function parseExcludedDates(text, defaultYear) {
  const out = [];
  const norm = stripAccents(text).toLowerCase();
  const re = /nghi[^.\n;]{0,35}?(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?/g;
  let m;
  while ((m = re.exec(norm)) !== null) {
    const iso = isoDateFromParts(m[3] ? parseInt(m[3], 10) : defaultYear, parseInt(m[2], 10), parseInt(m[1], 10));
    if (iso && !out.includes(iso)) out.push(iso);
  }
  return out;
}

function extractRoomAndCampus(htmlOrText) {
  const raw = String(htmlOrText || "");
  let room = "";
  let campus = "";

  const mRoomTag = raw.match(/class="[^"]*(?:room-name|room-code)[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span)>/i);
  if (mRoomTag) room = cleanText(mRoomTag[1]).replace(/^(?:(?:Đổi|Phòng|P\.?)\s*)+/i, "").trim();

  const mCampusTag = raw.match(/class="[^"]*(?:campus-badge|badge-td|badge-ttd)[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
  if (mCampusTag) campus = cleanText(mCampusTag[1]);

  const plain = cleanText(raw);
  if (!room) {
    const mRoom = plain.match(/(?:Phòng(?:\s*học)?|P\.|GĐ)\s*[:.]?\s*([A-Z0-9][A-Z0-9._-]{1,14})/i);
    if (mRoom) room = mRoom[1].trim();
  }
  if (!campus) {
    if (/36\s*TTĐ|Tôn\s*Thất\s*Đạm/i.test(plain)) campus = "36 TTĐ-SG";
    else if (/56\s*Hoàng\s*Diệu|Thủ\s*Đức|\bTĐ\b/i.test(plain)) campus = "TĐ (Thủ Đức)";
    else if (/Hàm\s*Nghi/i.test(plain)) campus = "Hàm Nghi";
  }
  return { room, campus };
}

function extractCourseCode(text) {
  const m = String(text || "").match(/\b([A-Z]{2,5}\d{3,4}(?:_[A-Z0-9]+)+|\d{4}[A-Z]{2,5}\d{4,8}|[A-Z]{3}\d{3}[A-Z0-9_-]*)\b/);
  return m ? m[1] : "";
}

function extractHtmlTableMatrix(tableHtml) {
  const rows = [];
  const trMatches = tableHtml.match(/<tr\b[\s\S]*?<\/tr>/gi) || [];
  const spanGrid = [];

  for (let r = 0; r < trMatches.length; r++) {
    const tr = trMatches[r];
    const rowCells = [];
    if (!spanGrid[r]) spanGrid[r] = [];
    let col = 0;

    const cellRe = /<(th|td)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
    let cm;
    while ((cm = cellRe.exec(tr)) !== null) {
      while (spanGrid[r][col]) {
        rowCells[col] = spanGrid[r][col];
        col += 1;
      }
      const tag = cm[1].toLowerCase();
      const attrs = cm[2] || "";
      const inner = cm[3] || "";
      const csM = attrs.match(/colspan\s*=\s*["']?(\d+)/i);
      const rsM = attrs.match(/rowspan\s*=\s*["']?(\d+)/i);
      const colspan = csM ? Math.max(1, Math.min(20, parseInt(csM[1], 10))) : 1;
      const rowspan = rsM ? Math.max(1, Math.min(30, parseInt(rsM[1], 10))) : 1;
      const cellObj = { tag, html: inner, text: cleanText(inner), colspan, rowspan };

      for (let dr = 0; dr < rowspan; dr++) {
        if (!spanGrid[r + dr]) spanGrid[r + dr] = [];
        for (let dc = 0; dc < colspan; dc++) {
          if (dr === 0) {
            rowCells[col + dc] = dc === 0 ? cellObj : { ...cellObj, mirrored: true };
          } else {
            spanGrid[r + dr][col + dc] = { ...cellObj, mirrored: true };
          }
        }
      }
      col += colspan;
    }
    while (spanGrid[r][col]) {
      rowCells[col] = spanGrid[r][col];
      col += 1;
    }
    if (rowCells.length) rows.push(rowCells);
  }
  return rows;
}

function splitCardBlocksInCell(cellHtml) {
  const html = String(cellHtml || "");
  if (/<div[^>]+class="[^"]*\bcard\b/i.test(html)) {
    const parts = html.split(/(?=<div[^>]+class="[^"]*\bcard\b)/i).filter((p) => /class="[^"]*\bcard\b/i.test(p));
    if (parts.length) return parts;
  }
  if (/<li\b/i.test(html)) {
    const lis = html.match(/<li\b[\s\S]*?<\/li>/gi) || [];
    if (lis.length) return lis;
  }
  if (/<hr\b/i.test(html)) {
    return html.split(/<hr\b[^>]*>/i).filter((p) => cleanText(p).length > 3);
  }
  return [html];
}

function extractCourseNameFromCard(cardHtml, courseCode) {
  const mSubj = cardHtml.match(/class="[^"]*(?:subj-name|cname|course-name|subject-name)[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span|p|a)>/i);
  if (mSubj) return cleanText(mSubj[1]).replace(/\s*\(Chỉ\s+[^)]+\)\s*/i, "").trim();

  const mBold = cardHtml.match(/<(?:b|strong|a)\b[^>]*>([\s\S]*?)<\/(?:b|strong|a)>/i);
  if (mBold) {
    const t = cleanText(mBold[1]);
    if (t.length >= 4 && !/^(?:Thứ|Tiết|Phòng|Ca\s|Tuần|GV|Mã|Buổi)/i.test(t) && t !== courseCode) {
      return t;
    }
  }

  const lines = cardHtml
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:div|p|li|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .split("\n")
    .map((x) => decodeEntities(x).replace(WS_RE, " ").trim())
    .filter((x) => x.length >= 3);

  for (const ln of lines) {
    const norm = stripAccents(ln).toLowerCase();
    if (/^(?:thu\s*[2-8]|tiet|phong|p\.|gv|giang vien|tuan|ca\s|ngay|buoi bu|online|chi\s)/.test(norm)) continue;
    if (courseCode && ln === courseCode) continue;
    if (/^\d{1,2}\/\d{1,2}/.test(ln)) continue;
    return ln.replace(/\s*\([A-Z0-9_-]{5,}\)\s*/g, "").trim();
  }
  return courseCode || "";
}

function makeClassRecord(raw, idx) {
  const hour = Number.isFinite(raw.startHour) ? raw.startHour : SCHEDULE_MORNING_HOUR;
  const minute = Number.isFinite(raw.startMinute) ? raw.startMinute : 0;
  const session = raw.session || (hour >= 17 ? "evening" : (hour >= 12 ? "afternoon" : "morning"));
  const sessionLabel = session === "evening" ? "Ca Tối" : (session === "afternoon" ? "Ca Chiều" : "Ca Sáng");
  return {
    id: `cls_${idx + 1}`,
    courseCode: String(raw.courseCode || "").trim(),
    courseName: String(raw.courseName || "").trim(),
    dayOfWeek: Number(raw.dayOfWeek) || 2,
    dayLabel: vnDayLabel(Number(raw.dayOfWeek) || 2),
    session,
    sessionLabel,
    startHour: hour,
    startMinute: minute,
    timeLabel: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
    room: String(raw.room || "").trim(),
    campus: String(raw.campus || "").trim(),
    startDate: String(raw.startDate || "").trim(),
    endDate: String(raw.endDate || "").trim(),
    excludedDates: Array.isArray(raw.excludedDates) ? raw.excludedDates : [],
    note: String(raw.note || "").trim().slice(0, 140),
  };
}

function dedupeScheduleClasses(rawList) {
  const seen = new Map();
  const out = [];
  for (const raw of rawList) {
    if (!raw || !raw.courseName || raw.courseName.length < 2) continue;
    if (!raw.dayOfWeek || raw.dayOfWeek < 2 || raw.dayOfWeek > 8) continue;
    const nameKey = normalizeTitleKey(raw.courseCode || raw.courseName);
    const key = `${nameKey}|${raw.dayOfWeek}|${raw.startHour}:${raw.startMinute}|${raw.startDate || ""}|${raw.endDate || ""}`;
    if (seen.has(key)) {
      const prev = seen.get(key);
      if (raw.room) {
        const cleanNewRoom = normalizeHubText(raw.room);
        const existingRooms = prev.room ? prev.room.split(/\s*\/\s*/).filter(Boolean) : [];
        if (cleanNewRoom && !existingRooms.includes(cleanNewRoom)) {
          existingRooms.push(cleanNewRoom);
          prev.room = existingRooms.join(" / ");
        }
      }
      if (!prev.campus && raw.campus) prev.campus = normalizeHubText(raw.campus);
      if (!prev.courseCode && raw.courseCode) prev.courseCode = normalizeHubText(raw.courseCode);
      if (!prev.note && raw.note) prev.note = normalizeHubText(raw.note).slice(0, 140);
      continue;
    }
    const rec = makeClassRecord(raw, out.length);
    seen.set(key, rec);
    out.push(rec);
  }
  out.sort((a, b) => {
    if (a.dayOfWeek !== b.dayOfWeek) return a.dayOfWeek - b.dayOfWeek;
    if (a.startHour !== b.startHour) return a.startHour - b.startHour;
    return String(a.startDate || "").localeCompare(String(b.startDate || "")) ||
      String(a.courseName || "").localeCompare(String(b.courseName || ""));
  });
  out.forEach((c, i) => { c.id = `cls_${i + 1}`; });
  return out;
}

function parseOnlineHubPrintTable(tables, fullHtml, defaultYear) {
  const found = [];
  const targetTables = tables.filter((t) => {
    if (/id\s*=\s*["']?grvHocphandangky["']?/i.test(t)) return true;
    const firstTr = (t.match(/<tr\b[\s\S]*?<\/tr>/i) || [""])[0];
    const h = stripAccents(cleanText(firstTr)).toLowerCase();
    return h.includes("ma lop hoc phan") && h.includes("ten hoc phan") && h.includes("thong tin");
  });
  if (!targetTables.length) return found;

  for (const tbl of targetTables) {
    const trMatches = tbl.match(/<tr\b[\s\S]*?<\/tr>/gi) || [];
    if (trMatches.length < 2) continue;

    // Xác định chỉ số cột linh hoạt từ dòng tiêu đề
    const matrix = extractHtmlTableMatrix(tbl);
    if (matrix.length < 2) continue;
    const hdr = matrix[0];
    const cols = { code: -1, name: -1, info: -1, lecturer: -1, startDate: -1, endDate: -1 };
    for (let c = 0; c < hdr.length; c++) {
      const h = stripAccents(hdr[c] ? hdr[c].text : "").toLowerCase();
      if (cols.code < 0 && /ma lop|ma hoc phan|ma hp/.test(h)) cols.code = c;
      if (cols.name < 0 && /ten hoc phan|ten mon/.test(h)) cols.name = c;
      if (cols.info < 0 && /thong tin/.test(h)) cols.info = c;
      if (cols.lecturer < 0 && /giang vien/.test(h)) cols.lecturer = c;
      if (cols.startDate < 0 && /ngay\s*bat\s*dau|tu\s*ngay/.test(h)) cols.startDate = c;
      if (cols.endDate < 0 && /ngay\s*ket\s*thuc|den\s*ngay/.test(h)) cols.endDate = c;
    }

    for (let r = 1; r < matrix.length; r++) {
      const row = matrix[r];
      const trHtml = trMatches[r] || "";

      // Ưu tiên trích trực tiếp từ ASP.NET span ID chuẩn của online.hub.edu.vn/Print_.aspx
      const readSpan = (prefix) => {
        const re = new RegExp(`<span[^>]+id\\s*=\\s*["'][^"']*${prefix}[^"']*["'][^>]*>([\\s\\S]*?)<\\/span>`, "i");
        const m = trHtml.match(re);
        return m ? m[1] : "";
      };

      const rawCode = readSpan("lblScheduleStudyUnitAlias") || (cols.code >= 0 && row[cols.code] ? row[cols.code].html : "");
      const rawName = readSpan("lblCurriculumName") || (cols.name >= 0 && row[cols.name] ? row[cols.name].html : "");
      const rawInfos = readSpan("lblInfos") || (cols.info >= 0 && row[cols.info] ? row[cols.info].html : "");
      const rawLecturer = readSpan("lblProfessorName") || (cols.lecturer >= 0 && row[cols.lecturer] ? row[cols.lecturer].html : "");
      const rawBegin = readSpan("lblBeginDate") || (cols.startDate >= 0 && row[cols.startDate] ? row[cols.startDate].html : "");
      const rawEnd = readSpan("lblEndDate") || (cols.endDate >= 0 && row[cols.endDate] ? row[cols.endDate].html : "");

      const courseCode = normalizeHubText(cleanText(rawCode));
      const courseName = normalizeHubText(cleanText(rawName))
        .replace(/\(\s*\)\s*$/g, "")
        .trim();
      if (!courseName || courseName.length < 2) continue;

      const lecturer = normalizeHubText(cleanText(rawLecturer));
      const startDate = parseSingleDateFromText(cleanText(rawBegin), defaultYear);
      const endDate = parseSingleDateFromText(cleanText(rawEnd), defaultYear);

      // Tách từng dòng lịch học trong cột "Thông tin" theo <br> / newline
      // Định dạng chuẩn Online HUB: "Thứ Hai,7H00 - 11h05,TTD404,36 Tôn Thất Đạm - Q1 - TPHCM"
      const infoLines = String(rawInfos || "")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/(?:p|div|li)>/gi, "\n")
        .replace(/<[^>]+>/g, " ")
        .split("\n")
        .map((ln) => normalizeHubText(decodeEntities(ln)))
        .filter((ln) => ln.length >= 4);

      for (const ln of infoLines) {
        const parts = ln.split(",").map((p) => normalizeHubText(p)).filter(Boolean);
        let dayOfWeek = 0;
        let timePart = "";
        let room = "";
        let campus = "";

        if (parts.length >= 2) {
          dayOfWeek = parseVnDayOfWeek(parts[0]);
          timePart = parts[1] || "";
          if (parts.length >= 3) {
            room = normalizeHubText(parts[2]).replace(/^(?:Phòng|P\.?)\s*/i, "").trim();
          }
          if (parts.length >= 4) {
            campus = formatHubCampus(parts.slice(3).join(", "));
          }
        }
        if (dayOfWeek < 2 || dayOfWeek > 8) {
          dayOfWeek = parseVnDayOfWeek(ln);
        }
        if (dayOfWeek < 2 || dayOfWeek > 8) continue;

        const sess = detectSessionAndTime(timePart || ln, "morning");
        if (!room || !campus) {
          const fallbackLoc = extractRoomAndCampus(ln);
          if (!room) room = normalizeHubText(fallbackLoc.room);
          if (!campus) campus = formatHubCampus(fallbackLoc.campus);
        }

        const noteParts = [];
        if (lecturer) noteParts.push(`GV: ${lecturer}`);

        found.push({
          courseCode,
          courseName,
          dayOfWeek,
          session: sess.session,
          startHour: sess.startHour,
          startMinute: sess.startMinute,
          room,
          campus,
          startDate,
          endDate,
          excludedDates: parseExcludedDates(ln, defaultYear),
          note: noteParts.join(" · "),
        });
      }
    }
  }
  return found;
}

function parseGridTables(tables, defaultYear) {
  const found = [];
  for (const tbl of tables) {
    const matrix = extractHtmlTableMatrix(tbl);
    if (matrix.length < 2) continue;

    // Tìm dòng tiêu đề có >= 3 cột Thứ 2..CN
    let headerRowIdx = -1;
    let colDays = {};
    let colDates = {};
    for (let r = 0; r < Math.min(3, matrix.length); r++) {
      const map = {};
      const dmap = {};
      let hits = 0;
      for (let c = 0; c < matrix[r].length; c++) {
        const cell = matrix[r][c];
        if (!cell || cell.mirrored) continue;
        const d = parseVnDayOfWeek(cell.text);
        if (d >= 2 && d <= 8) {
          map[c] = d;
          const exactDate = parseSingleDateFromText(cell.text, defaultYear);
          if (exactDate) dmap[c] = exactDate;
          hits += 1;
        }
      }
      if (hits >= 3) {
        headerRowIdx = r;
        colDays = map;
        colDates = dmap;
        break;
      }
    }
    if (headerRowIdx < 0) continue;

    for (let r = headerRowIdx + 1; r < matrix.length; r++) {
      const row = matrix[r];
      const rowHdrText = row[0] ? row[0].text : "";
      const rowSess = detectSessionAndTime(rowHdrText, "morning");
      const rowRange = parseDateRangeFromText(rowHdrText, defaultYear);

      for (const [colStr, dayOfWeek] of Object.entries(colDays)) {
        const c = parseInt(colStr, 10);
        const cell = row[c];
        if (!cell || cell.mirrored || cell.colspan >= 4) continue;
        const plainCell = cell.text;
        const normCell = stripAccents(plainCell).toLowerCase();
        if (!plainCell || plainCell.length < 4 || /^(?:trong|khong co lich|[-—–]+)$/.test(normCell)) continue;
        if (normCell.startsWith("khong co lich")) continue;

        const blocks = splitCardBlocksInCell(cell.html);
        for (const blk of blocks) {
          const blkText = cleanText(blk);
          const blkNorm = stripAccents(blkText).toLowerCase();
          if (blkText.length < 4 || /^(?:trong|[-—–]+)$/.test(blkNorm)) continue;

          const code = extractCourseCode(blkText);
          const name = extractCourseNameFromCard(blk, code);
          if (!name || name.length < 2) continue;

          const blkNoExam = blk.replace(/<div[^>]*class="[^"]*exam[^"]*"[^>]*>[\s\S]*?<\/div>/gi, " ");
          const blkClassText = cleanText(blkNoExam).replace(/\bThi\s*:[^|\n]*/gi, " ");
          const sess = detectSessionAndTime(blkClassText, rowSess.session);
          const { room, campus } = extractRoomAndCampus(blk);

          // Xử lý buổi bù / ngày đơn lẻ (VD: "Chỉ 1 buổi: Thứ 4 (14/04/2027)", "Chỉ 05/07")
          let startDate = "";
          let endDate = "";
          const isSingleDay = /\b(?:chi\s*1\s*buoi|chi\s+\d{1,2}\/\d{1,2}|buoi\s*bu)\b/.test(blkNorm);
          if (colDates[c]) {
            startDate = colDates[c];
            endDate = colDates[c];
          } else if (isSingleDay) {
            const single = parseSingleDateFromText(blkText, defaultYear);
            if (single) {
              startDate = single;
              endDate = single;
            }
          }
          if (!startDate) {
            const cellRange = parseDateRangeFromText(blkText, defaultYear);
            startDate = cellRange.startDate || rowRange.startDate;
            endDate = cellRange.endDate || rowRange.endDate;
          }

          const excludedDates = parseExcludedDates(blkText, defaultYear);
          const mNote = blk.match(/class="[^"]*(?:alert-note|cwarn)[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
          const note = mNote ? cleanText(mNote[1]) : (blkNorm.includes("online") ? "Có buổi học Online" : "");

          found.push({
            courseCode: code,
            courseName: name,
            dayOfWeek: (startDate && startDate === endDate && vnDayFromIso(startDate)) || dayOfWeek,
            session: sess.session,
            startHour: sess.startHour,
            startMinute: sess.startMinute,
            room,
            campus,
            startDate,
            endDate,
            excludedDates,
            note,
          });
        }
      }
    }
  }
  return found;
}

function parseFlatTables(tables, defaultYear) {
  const found = [];
  for (const tbl of tables) {
    const matrix = extractHtmlTableMatrix(tbl);
    if (matrix.length < 2) continue;

    // Xác định cột qua dòng tiêu đề
    const hdr = matrix[0];
    const cols = {
      code: -1, name: -1, schedule: -1, day: -1, session: -1,
      period: -1, room: -1, campus: -1, dates: -1, startDate: -1, endDate: -1,
    };
    let isExamTable = false;

    for (let c = 0; c < hdr.length; c++) {
      const h = stripAccents(hdr[c] ? hdr[c].text : "").toLowerCase();
      if (!h) continue;
      if (/\b(?:ngay thi|ca thi|gio thi|hinh thuc)\b/.test(h) && !/\b(?:thu|tuan|lich hoc|ca \/ thu)\b/.test(h)) {
        isExamTable = true;
      }
      if (cols.code < 0 && /\b(?:ma lhp|ma hp|ma hoc phan|ma lop|ma mon)\b/.test(h)) cols.code = c;
      if (cols.name < 0 && /\b(?:ten hoc phan|ten mon|hoc phan|mon hoc)\b/.test(h)) cols.name = c;
      if (cols.schedule < 0 && /\b(?:lich hoc|ca \/ thu|thu \/ tiet|thong tin lich|thong tin)\b/.test(h)) cols.schedule = c;
      if (cols.day < 0 && /\b(?:thu)\b/.test(h) && !/lich hoc/.test(h)) cols.day = c;
      if (cols.period < 0 && /\b(?:tiet|gio hoc)\b/.test(h) && !/tc \/ tiet/.test(h)) cols.period = c;
      if (cols.session < 0 && /\b(?:ca hoc|buoi|ca)\b/.test(h) && !/ca thi/.test(h)) cols.session = c;
      if (cols.room < 0 && /\b(?:phong|gd hoc|giang duong)\b/.test(h) && !/phong thi/.test(h)) cols.room = c;
      if (cols.campus < 0 && /\b(?:co so)\b/.test(h) && !/cs thi/.test(h)) cols.campus = c;
      if (cols.startDate < 0 && /\b(?:tu ngay|ngay bat dau|ngay bd)\b/.test(h)) cols.startDate = c;
      if (cols.endDate < 0 && /\b(?:den ngay|ngay ket thuc|ngay kt)\b/.test(h)) cols.endDate = c;
      if (cols.dates < 0 && /\b(?:thoi gian|ngay bd|tu ngay|tuan hoc)\b/.test(h)) cols.dates = c;
    }

    const hasScheduleInfo = cols.schedule >= 0 || cols.day >= 0 || cols.period >= 0 || cols.session >= 0;
    if (cols.name < 0 || !hasScheduleInfo) continue;
    if (isExamTable && cols.schedule < 0 && cols.day < 0) continue;

    for (let r = 1; r < matrix.length; r++) {
      const row = matrix[r];
      const nameCell = row[cols.name];
      if (!nameCell || !nameCell.text) continue;

      let courseName = nameCell.text;
      const mBoldName = nameCell.html.match(/<(?:div|span|b|strong)[^>]*class="[^"]*bold[^"]*"[^>]*>([\s\S]*?)<\/(?:div|span|b|strong)>/i);
      if (mBoldName) courseName = cleanText(mBoldName[1]);
      courseName = courseName.replace(/\s*Cột\s*4:.*$/i, "").replace(/\s*Học trước.*$/i, "").trim();
      if (!courseName || courseName.length < 2) continue;

      const courseCode = cols.code >= 0 && row[cols.code]
        ? (extractCourseCode(row[cols.code].text) || row[cols.code].text.split(/\s+/)[0])
        : extractCourseCode(courseName);

      const roomRaw = cols.room >= 0 && row[cols.room] ? row[cols.room].html : "";
      const roomParsed = extractRoomAndCampus(roomRaw);
      let baseRoom = roomParsed.room || (cols.room >= 0 && row[cols.room] ? row[cols.room].text.split(/\s+/)[0] : "");
      if (/^(?:—|-|\(chua co\))$/i.test(baseRoom)) baseRoom = "";
      let baseCampus = roomParsed.campus || (cols.campus >= 0 && row[cols.campus] ? row[cols.campus].text : "");

      let rowStartDate = "";
      let rowEndDate = "";
      if (cols.startDate >= 0 && row[cols.startDate]) rowStartDate = parseSingleDateFromText(row[cols.startDate].text, defaultYear);
      if (cols.endDate >= 0 && row[cols.endDate]) rowEndDate = parseSingleDateFromText(row[cols.endDate].text, defaultYear);
      if (!rowStartDate && cols.dates >= 0 && row[cols.dates]) {
        const dr = parseDateRangeFromText(row[cols.dates].text, defaultYear);
        rowStartDate = dr.startDate;
        rowEndDate = dr.endDate;
      }

      const schedCell = cols.schedule >= 0 ? row[cols.schedule] : null;
      if (schedCell && schedCell.html) {
        const subItems = /<li\b/i.test(schedCell.html)
          ? (schedCell.html.match(/<li\b[\s\S]*?<\/li>/gi) || [schedCell.html])
          : (/<br\s*\/?>/i.test(schedCell.html)
            ? schedCell.html.split(/<br\s*\/?>/i).filter((s) => cleanText(s).length >= 4)
            : [schedCell.html]);

        const cellRange = parseDateRangeFromText(schedCell.text, defaultYear);
        const effStart = rowStartDate || cellRange.startDate;
        const effEnd = rowEndDate || cellRange.endDate;
        const baseSess = detectSessionAndTime(schedCell.text, "morning");

        for (const sub of subItems) {
          const subText = cleanText(sub);
          const subSess = detectSessionAndTime(subText, baseSess.session);
          const subRoomInfo = extractRoomAndCampus(sub);
          const subRange = parseDateRangeFromText(subText, defaultYear);

          // Một ô có thể ghi "Thứ 6 (tuần 1–8) & Thứ 4 (tuần 9)" -> lấy đủ từng thứ!
          const dayMatches = [...stripAccents(subText).toLowerCase().matchAll(/\b(?:thu\s*(?:hai|ba|tu|nam|sau|bay|[2-7])|chu\s*nhat|\bcn\b)\b/g)];
          const days = dayMatches.length
            ? [...new Set(dayMatches.map((dm) => parseVnDayOfWeek(dm[0])).filter((d) => d >= 2 && d <= 8))]
            : [parseVnDayOfWeek(subText)].filter((d) => d >= 2 && d <= 8);

          for (const d of days) {
            found.push({
              courseCode,
              courseName,
              dayOfWeek: d,
              session: subSess.session,
              startHour: subSess.startHour,
              startMinute: subSess.startMinute,
              room: subRoomInfo.room || baseRoom,
              campus: subRoomInfo.campus || baseCampus,
              startDate: subRange.startDate || effStart,
              endDate: subRange.endDate || effEnd,
              excludedDates: parseExcludedDates(subText, defaultYear),
              note: "",
            });
          }
        }
        continue;
      }

      const dayText = cols.day >= 0 && row[cols.day] ? row[cols.day].text : "";
      const dayOfWeek = parseVnDayOfWeek(dayText, true);
      if (dayOfWeek < 2 || dayOfWeek > 8) continue;

      const sessText = [
        cols.session >= 0 && row[cols.session] ? row[cols.session].text : "",
        cols.period >= 0 && row[cols.period] ? row[cols.period].text : "",
      ].join(" ");
      const sess = detectSessionAndTime(sessText, "morning");

      found.push({
        courseCode,
        courseName,
        dayOfWeek,
        session: sess.session,
        startHour: sess.startHour,
        startMinute: sess.startMinute,
        room: baseRoom,
        campus: baseCampus,
        startDate: rowStartDate,
        endDate: rowEndDate,
        excludedDates: [],
        note: "",
      });
    }
  }
  return found;
}

function parseClassItemBlocks(html, defaultYear) {
  const found = [];
  if (!/class="[^"]*class-item/i.test(html)) return found;
  const globalSess = detectSessionAndTime(cleanText(html.slice(0, 8000)), "morning");
  const blocks = html.split(/(?=<div[^>]+class="[^"]*class-item)/i).filter((b) => /class="[^"]*class-item/i.test(b));
  for (const blk of blocks) {
    const mDay = blk.match(/class="[^"]*day-name[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
    const dayOfWeek = parseVnDayOfWeek(mDay ? cleanText(mDay[1]) : cleanText(blk));
    if (dayOfWeek < 2 || dayOfWeek > 8) continue;

    const plain = cleanText(blk);
    const code = extractCourseCode(plain);
    const name = extractCourseNameFromCard(blk, code);
    if (!name || name.length < 2) continue;

    const sess = detectSessionAndTime(plain, globalSess.session);
    const { room, campus } = extractRoomAndCampus(blk);
    const { startDate, endDate } = parseDateRangeFromText(plain, defaultYear);
    const excludedDates = parseExcludedDates(plain, defaultYear);
    const mWarn = blk.match(/class="[^"]*cwarn[^"]*"[^>]*>([\s\S]*?)<\/div>/i);

    found.push({
      courseCode: code,
      courseName: name,
      dayOfWeek,
      session: sess.session,
      startHour: sess.startHour,
      startMinute: sess.startMinute,
      room,
      campus,
      startDate,
      endDate,
      excludedDates,
      note: mWarn ? cleanText(mWarn[1]) : "",
    });
  }
  return found;
}

function parseScheduleHtml(rawHtml, fileName = "lich_hoc.htm", nowMs = Date.now()) {
  const html = String(rawHtml || "")
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ");
  const defaultYear = detectDocumentYear(html);
  const tables = extractBalancedHtmlTables(html);

  const mTerm = html.match(/id\s*=\s*["']?lblYearterm["']?[^>]*>([\s\S]*?)<\/span>/i);
  const semester = mTerm ? normalizeHubText(cleanText(mTerm[1])) : "";

  // Ưu tiên 0: Tệp in chuẩn từ Online HUB (Print_.aspx / grvHocphandangky)
  let format = "online_hub_print";
  let parsed = parseOnlineHubPrintTable(tables, html, defaultYear);
  // Ưu tiên 1: Bảng lưới Thời khóa biểu theo Thứ 2..CN
  if (!parsed.length) {
    format = "grid_table";
    parsed = parseGridTables(tables, defaultYear);
  }
  // Ưu tiên 2: Bảng danh sách môn học theo cột (PSC UIS / Excel .htm / Master Table)
  if (!parsed.length) {
    format = "flat_table";
    parsed = parseFlatTables(tables, defaultYear);
  }
  // Ưu tiên 3: Khối thẻ .class-item
  if (!parsed.length) {
    format = "class_blocks";
    parsed = parseClassItemBlocks(html, defaultYear);
  }

  const allClasses = dedupeScheduleClasses(parsed);
  const vnNow = new Date(nowMs + VN_OFFSET);
  const todayIso = isoDateFromParts(vnNow.getUTCFullYear(), vnNow.getUTCMonth() + 1, vnNow.getUTCDate());

  const activeClasses = allClasses.filter((c) => !c.endDate || c.endDate >= todayIso);
  const endedClasses = allClasses.filter((c) => c.endDate && c.endDate < todayIso);
  const endedCourseNames = [...new Set(endedClasses.map((c) => c.courseName))];

  // Nếu có các môn đang học / sắp học thì ưu tiên lọc gọn các môn còn hiệu lực (tránh lẫn môn đã kết thúc đầu kỳ).
  // Trường hợp toàn bộ file là học kỳ cũ đã kết thúc hết, giữ nguyên allClasses để người dùng vẫn xem được.
  const classes = (activeClasses.length > 0 ? activeClasses : allClasses).map((c, idx) => ({
    ...c,
    id: `cls_${idx + 1}`,
  }));

  return {
    fileName: String(fileName || "lich_hoc.htm").slice(0, 80),
    format,
    semester,
    defaultYear,
    totalParsedCount: allClasses.length,
    endedCourseCount: activeClasses.length > 0 ? endedCourseNames.length : 0,
    endedCourses: activeClasses.length > 0 ? endedCourseNames : [],
    classes,
  };
}

function generateUpcomingOccurrences(classes, fromMs = Date.now(), daysAhead = 14, maxItems = 40) {
  if (!Array.isArray(classes) || !classes.length) return [];
  const vnNow = new Date(fromMs + VN_OFFSET);
  const startUtcMidnight = Date.UTC(vnNow.getUTCFullYear(), vnNow.getUTCMonth(), vnNow.getUTCDate());
  const out = [];

  for (let offset = 0; offset <= daysAhead; offset++) {
    const dayDate = new Date(startUtcMidnight + offset * 86400 * 1000);
    const y = dayDate.getUTCFullYear();
    const m = dayDate.getUTCMonth() + 1;
    const d = dayDate.getUTCDate();
    const dateIso = isoDateFromParts(y, m, d);
    const vnDow = jsUtcDayToVnDay(dayDate.getUTCDay());

    for (const cls of classes) {
      if (Number(cls.dayOfWeek) !== vnDow) continue;
      if (cls.startDate && dateIso < cls.startDate) continue;
      if (cls.endDate && dateIso > cls.endDate) continue;
      if (Array.isArray(cls.excludedDates) && cls.excludedDates.includes(dateIso)) continue;

      const hour = Number.isFinite(cls.startHour) ? cls.startHour : SCHEDULE_MORNING_HOUR;
      const minute = Number.isFinite(cls.startMinute) ? cls.startMinute : 0;
      const classStartTs = Date.UTC(y, m - 1, d, hour, minute) - VN_OFFSET;
      if (classStartTs < fromMs - 5 * 60 * 1000) continue;

      const remind12hTs = classStartTs - 12 * 3600 * 1000;
      const remind1hTs = classStartTs - 60 * 60 * 1000;
      const r12Vn = new Date(remind12hTs + VN_OFFSET);
      const r1Vn = new Date(remind1hTs + VN_OFFSET);

      out.push({
        occKey: `${cls.id}:${dateIso}:${String(hour).padStart(2, "0")}${String(minute).padStart(2, "0")}`,
        classId: cls.id,
        courseCode: cls.courseCode || "",
        courseName: cls.courseName,
        dayOfWeek: vnDow,
        dayLabel: vnDayLabel(vnDow),
        dateIso,
        dateLabel: vnDisplayDateFromIso(dateIso),
        session: cls.session || "morning",
        sessionLabel: cls.sessionLabel || (hour >= 12 ? "Ca Chiều" : "Ca Sáng"),
        startHour: hour,
        startMinute: minute,
        timeLabel: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
        room: cls.room || "",
        campus: cls.campus || "",
        note: cls.note || "",
        classStartTs,
        remind12hTs,
        remind1hTs,
        remind12hLabel: `${String(r12Vn.getUTCHours()).padStart(2, "0")}:${String(r12Vn.getUTCMinutes()).padStart(2, "0")} · ${fmtDate(r12Vn)}`,
        remind1hLabel: `${String(r1Vn.getUTCHours()).padStart(2, "0")}:${String(r1Vn.getUTCMinutes()).padStart(2, "0")} · ${fmtDate(r1Vn)}`,
      });
    }
  }

  out.sort((a, b) => a.classStartTs - b.classStartTs);
  return out.slice(0, maxItems);
}

async function loadUserSchedule(env, chatId) {
  if (!env || !env.SUBSCRIBERS_KV || !chatId) return null;
  try {
    return await env.SUBSCRIBERS_KV.get(`sched:${chatId}`, { type: "json" });
  } catch (_) {
    return null;
  }
}

async function saveUserSchedule(env, chatId, record) {
  if (!env || !env.SUBSCRIBERS_KV || !chatId) return null;
  const sid = String(chatId);
  await env.SUBSCRIBERS_KV.put(`sched:${sid}`, JSON.stringify(record));
  const idx = (await env.SUBSCRIBERS_KV.get("sched:index_v1", { type: "json" }).catch(() => null)) || [];
  const set = new Set(Array.isArray(idx) ? idx.map(String) : []);
  if (!set.has(sid)) {
    set.add(sid);
    await env.SUBSCRIBERS_KV.put("sched:index_v1", JSON.stringify(Array.from(set)));
  }
  return record;
}

async function deleteUserSchedule(env, chatId) {
  if (!env || !env.SUBSCRIBERS_KV || !chatId) return;
  const sid = String(chatId);
  await env.SUBSCRIBERS_KV.delete(`sched:${sid}`).catch(() => {});
  const idx = (await env.SUBSCRIBERS_KV.get("sched:index_v1", { type: "json" }).catch(() => null)) || [];
  if (Array.isArray(idx) && idx.includes(sid)) {
    await env.SUBSCRIBERS_KV.put("sched:index_v1", JSON.stringify(idx.filter((x) => String(x) !== sid)));
  }
}

function buildScheduleReminderCard(occ, leadType) {
  const is1h = leadType === "1h";
  const header = is1h
    ? "🔔 <b>SẮP ĐẾN GIỜ VÀO LỚP · CÒN 1 TIẾNG</b>"
    : "⏰ <b>NHẮC LỊCH HỌC · CÒN 12 TIẾNG</b>";
  const titleLine = occ.courseCode
    ? `📚 <b>${escapeHtml(occ.courseName)}</b> (<code>${escapeHtml(occ.courseCode)}</code>)`
    : `📚 <b>${escapeHtml(occ.courseName)}</b>`;
  const locParts = [];
  if (occ.room) locParts.push(`Phòng ${occ.room}`);
  if (occ.campus) locParts.push(occ.campus);

  const lines = [
    header,
    LINE,
    titleLine,
    `🗓️ ${occ.dayLabel} · <code>${occ.dateLabel}</code> · <b>${occ.sessionLabel} (${occ.timeLabel})</b>`,
  ];
  if (locParts.length) lines.push(`🏫 ${escapeHtml(locParts.join(" · "))}`);
  if (occ.note) lines.push(`📌 ${escapeHtml(occ.note)}`);
  lines.push(
    "",
    is1h
      ? "Chuẩn bị di chuyển đến lớp. Chúc bạn có buổi học hiệu quả."
      : "Chuẩn bị bài vở và kiểm tra phòng học cho buổi học sắp tới."
  );

  return {
    text: lines.join("\n"),
    markup: {
      inline_keyboard: [[
        { text: "📅 Lịch học của tôi", callback_data: "sched:home" },
        { text: "🔕 Tắt nhắc lịch", callback_data: "sched:off" },
      ]],
    },
  };
}

function scheduleHomeView(record, mode = "home") {
  if (!record || !Array.isArray(record.classes) || !record.classes.length) {
    const text = [
      "<b>Lịch học cá nhân &amp; Nhắc giờ</b>",
      LINE,
      "Chưa có lịch học được lưu.",
      "",
      "<b>Cách lấy tệp lịch học .htm từ Online HUB:</b>",
      "1. Đăng nhập <b>Online HUB</b> → mục <b>Thời khóa biểu - Lịch thi</b>.",
      "2. Chọn đúng học kỳ → bấm <b>In thời khóa biểu</b> → bấm <b>Cancel</b> đóng hộp thoại in.",
      "3. Chuột phải chọn <b>Save as (Ctrl+S)</b> lưu tệp <code>Print_.htm</code>.",
      "4. Gửi trực tiếp tệp <code>.htm</code> / <code>.html</code> đó vào khung chat riêng này.",
      "",
      "⚠️ <b>Lưu ý bước cuối:</b> Sau khi nạp tệp xong, nhớ bấm nút <b>📚 Tất cả môn</b> để kiểm tra đầy đủ tất cả các môn học và giữ <b>Nhắc giờ: Đang bật</b> — nếu thiếu môn hoặc tắt nhắc thì BOT sẽ không thông báo!",
      "",
      "• Quy ước giờ vào lớp: <b>Ca Sáng 07:00</b> · <b>Ca Chiều 13:00</b>.",
      "• Tự động nhắc riêng trước <b>12 tiếng</b> và trước <b>1 tiếng</b>.",
    ].join("\n");
    return {
      text,
      markup: {
        inline_keyboard: [
          [{ text: "🎬 Xem lại video hướng dẫn", callback_data: "sched:video" }],
          [{ text: "⬅️ Menu", callback_data: "m:home" }],
        ],
      },
    };
  }

  const enabled = record.enabled !== false;
  const upcoming = generateUpcomingOccurrences(record.classes, Date.now(), mode === "week" ? 14 : 90, 14);
  const vnNow = new Date(Date.now() + VN_OFFSET);
  const todayIso = isoDateFromParts(vnNow.getUTCFullYear(), vnNow.getUTCMonth() + 1, vnNow.getUTCDate());
  const tomDate = new Date(Date.UTC(vnNow.getUTCFullYear(), vnNow.getUTCMonth(), vnNow.getUTCDate()) + 86400 * 1000);
  const tomorrowIso = isoDateFromParts(tomDate.getUTCFullYear(), tomDate.getUTCMonth() + 1, tomDate.getUTCDate());

  const termTag = record.semester ? ` · <code>${escapeHtml(record.semester)}</code>` : "";
  const endedNote = record.endedCourseCount > 0 ? ` (+${record.endedCourseCount} môn đã xong)` : "";
  const lines = [
    `<b>Lịch học cá nhân</b>${termTag}`,
    `Nhắc giờ: ${enabled ? "🟢 <b>Đang bật</b> (12h &amp; 1h)" : "🔕 <b>Đang tắt</b>"} · ${record.classes.length} buổi/tuần${endedNote}`,
    LINE,
  ];

  if (mode === "today") {
    const todayItems = upcoming.filter((o) => o.dateIso === todayIso);
    const tomorrowItems = upcoming.filter((o) => o.dateIso === tomorrowIso);
    lines.push(`<b>Hôm nay (${vnDisplayDateFromIso(todayIso)})</b>`);
    if (!todayItems.length) {
      lines.push("• Không có buổi học nào hôm nay.");
    } else {
      for (const o of todayItems) {
        const loc = [o.room ? `P.${o.room}` : "", o.campus].filter(Boolean).join(" · ");
        lines.push(`• <b>${o.timeLabel}</b> (${o.sessionLabel}) — <b>${escapeHtml(o.courseName)}</b>${loc ? ` · ${escapeHtml(loc)}` : ""}`);
      }
    }
    lines.push("", `<b>Ngày mai (${vnDisplayDateFromIso(tomorrowIso)})</b>`);
    if (!tomorrowItems.length) {
      lines.push("• Không có buổi học nào ngày mai.");
    } else {
      for (const o of tomorrowItems) {
        const loc = [o.room ? `P.${o.room}` : "", o.campus].filter(Boolean).join(" · ");
        lines.push(`• <b>${o.timeLabel}</b> (${o.sessionLabel}) — <b>${escapeHtml(o.courseName)}</b>${loc ? ` · ${escapeHtml(loc)}` : ""}`);
      }
    }
  } else if (mode === "all") {
    lines.push("<b>Danh sách môn học đang theo dõi</b>");
    for (const c of record.classes.slice(0, 25)) {
      const loc = [c.room ? `P.${c.room}` : "", c.campus].filter(Boolean).join(" · ");
      const range = c.startDate
        ? (c.startDate === c.endDate ? ` · ${vnDisplayDateFromIso(c.startDate)}` : ` · ${vnDisplayDateFromIso(c.startDate)}–${vnDisplayDateFromIso(c.endDate)}`)
        : "";
      lines.push(`• <b>${c.dayLabel} ${c.timeLabel}</b> — ${escapeHtml(c.courseName)}`);
      if (loc || range || c.note) {
        const meta = [c.courseCode ? `<code>${escapeHtml(c.courseCode)}</code>` : `<code>${c.sessionLabel}</code>`, loc ? escapeHtml(loc) : "", range ? range.slice(3) : ""].filter(Boolean).join(" · ");
        lines.push(`   ${meta}`);
      }
    }
    if (record.endedCourseCount > 0) {
      lines.push("", `📦 Đã tự lọc gọn <b>${record.endedCourseCount} học phần đã kết thúc</b> trước hôm nay.`);
    }
  } else {
    lines.push("<b>Các buổi học sắp tới</b>");
    if (!upcoming.length) {
      lines.push("• Không có buổi học sắp tới trong 90 ngày.");
    } else {
      for (const o of upcoming.slice(0, 7)) {
        const loc = [o.room ? `P.${o.room}` : "", o.campus].filter(Boolean).join(" · ");
        lines.push(`• <b>${o.dayLabel} ${o.dateLabel} · ${o.timeLabel}</b> — ${escapeHtml(o.courseName)}${loc ? ` (${escapeHtml(loc)})` : ""}`);
      }
      const next = upcoming[0];
      lines.push(
        "",
        `⏰ Nhắc buổi kế: <code>${next.remind12hLabel}</code> (-12h) &amp; <code>${next.remind1hLabel}</code> (-1h)`
      );
    }
  }

  lines.push(
    "",
    "⚠️ Nhớ bấm <b>📚 Tất cả môn</b> kiểm tra đủ lịch (tránh thiếu môn làm BOT không thông báo).",
    "Gửi tệp <code>.htm</code> mới bất kỳ lúc nào để cập nhật lịch."
  );

  return {
    text: lines.join("\n"),
    markup: {
      inline_keyboard: [
        [
          { text: mode === "today" ? "● Hôm nay & Mai" : "📅 Hôm nay & Mai", callback_data: "sched:today" },
          { text: mode === "all" ? "● Tất cả môn" : "📚 Tất cả môn", callback_data: "sched:all" },
        ],
        [
          enabled
            ? { text: "🔕 Tắt nhắc lịch", callback_data: "sched:off" }
            : { text: "🔔 Bật nhắc lịch", callback_data: "sched:on" },
          { text: "🧪 Nhắc thử", callback_data: "sched:test" },
        ],
        [
          { text: "🎬 Video hướng dẫn", callback_data: "sched:video" },
          { text: "🗑️ Xoá lịch", callback_data: "sched:clear_ask" },
        ],
        [{ text: "⬅️ Menu", callback_data: "m:home" }],
      ],
    },
  };
}

async function runScheduleRemindersCron(env, nowMs = Date.now()) {
  if (!env || !env.BOT_TOKEN || !env.SUBSCRIBERS_KV) {
    return { ok: false, checked: 0, sent: 0 };
  }
  const idx = await env.SUBSCRIBERS_KV.get("sched:index_v1", { type: "json" }).catch(() => null);
  if (!Array.isArray(idx) || !idx.length) {
    return { ok: true, checked: 0, sent: 0 };
  }

  let checked = 0;
  let sent = 0;
  const sevenDaysAgo = nowMs - 7 * 86400 * 1000;

  for (const sid of idx) {
    const record = await loadUserSchedule(env, sid);
    if (!record || record.enabled === false || !Array.isArray(record.classes) || !record.classes.length) {
      continue;
    }
    checked += 1;
    const sentMap = record.sentReminders && typeof record.sentReminders === "object"
      ? { ...record.sentReminders }
      : {};
    let dirty = false;

    for (const [k, ts] of Object.entries(sentMap)) {
      if (typeof ts === "number" && ts < sevenDaysAgo) {
        delete sentMap[k];
        dirty = true;
      }
    }

    // Quét 2 ngày tới (đủ bao phủ cả mốc -12 tiếng và -1 tiếng)
    const occs = generateUpcomingOccurrences(record.classes, nowMs, 2, 20);
    for (const occ of occs) {
      const minsUntil = (occ.classStartTs - nowMs) / 60000;
      const key12 = `${occ.occKey}:12h`;
      const key1h = `${occ.occKey}:1h`;

      if (minsUntil <= 722 && minsUntil >= 705 && !sentMap[key12]) {
        const card = buildScheduleReminderCard(occ, "12h");
        const r = await sendMsg(env, sid, card.text, card.markup);
        if (r && r.ok) {
          sentMap[key12] = nowMs;
          sent += 1;
          dirty = true;
        }
      }

      if (minsUntil <= 62 && minsUntil >= 45 && !sentMap[key1h]) {
        const card = buildScheduleReminderCard(occ, "1h");
        const r = await sendMsg(env, sid, card.text, card.markup);
        if (r && r.ok) {
          sentMap[key1h] = nowMs;
          sent += 1;
          dirty = true;
        }
      }
    }

    if (dirty) {
      record.sentReminders = sentMap;
      await env.SUBSCRIBERS_KV.put(`sched:${sid}`, JSON.stringify(record));
    }
  }

  return { ok: true, checked, sent };
}

async function handleScheduleDocumentUpload(msg, env) {
  const chatId = msg.chat.id;
  const doc = msg.document;
  const fileName = String((doc && doc.file_name) || "").trim();
  const mime = String((doc && doc.mime_type) || "").toLowerCase();
  const isHtmlDoc = /\.(?:html?)$/i.test(fileName) || mime.includes("text/html");
  if (!isHtmlDoc) return false;

  if (msg.chat.type !== "private") {
    const threadExtra = msg.message_thread_id ? { message_thread_id: msg.message_thread_id } : {};
    await sendMsg(
      env,
      chatId,
      "🔒 Lịch học cá nhân là dữ liệu riêng tư — vui lòng gửi tệp <code>.htm</code> trực tiếp vào tin nhắn riêng với BOT để tạo lịch nhắc riêng cho bạn.",
      null,
      threadExtra
    );
    return true;
  }

  if (doc.file_size && doc.file_size > 5 * 1024 * 1024) {
    await sendMsg(env, chatId, "⚠️ Tệp quá lớn (giới hạn 5 MB). Vui lòng tải tệp thời khóa biểu <code>.htm</code> nhẹ hơn.");
    return true;
  }

  const waitMsg = await sendMsg(env, chatId, `⏳ Đang phân tích tệp lịch học <code>${escapeHtml(fileName || "schedule.htm")}</code>...`);
  const waitId = waitMsg && waitMsg.result && waitMsg.result.message_id;

  try {
    const fInfo = await tgApi(env, "getFile", { file_id: doc.file_id });
    const fPath = fInfo && fInfo.ok && fInfo.result && fInfo.result.file_path;
    if (!fPath) throw new Error("Không tải được tệp từ Telegram");

    const dlResp = await fetch(`https://api.telegram.org/file/bot${env.BOT_TOKEN}/${fPath}`);
    if (!dlResp.ok) throw new Error(`HTTP ${dlResp.status}`);
    const rawHtml = await dlResp.text();

    const parsed = parseScheduleHtml(rawHtml, fileName || "lich_hoc.htm");
    if (!parsed.classes.length) {
      const errMsg = [
        "⚠️ <b>Chưa nhận diện được lịch học trong tệp này.</b>",
        LINE,
        "Vui lòng đảm bảo tệp <code>.htm</code> chứa bảng Thời khóa biểu có cột <b>Tên học phần</b>, <b>Thứ (2–CN)</b> và <b>Ca Sáng/Chiều hoặc Tiết học</b>.",
      ].join("\n");
      if (waitId) await editMsg(env, chatId, waitId, errMsg);
      else await sendMsg(env, chatId, errMsg);
      return true;
    }

    const record = {
      chatId: String(chatId),
      fileName: parsed.fileName,
      semester: parsed.semester || "",
      endedCourseCount: parsed.endedCourseCount || 0,
      uploadedAt: new Date().toISOString(),
      enabled: true,
      classes: parsed.classes,
      sentReminders: {},
    };
    await saveUserSchedule(env, chatId, record);

    const view = scheduleHomeView(record, "home");
    const termPart = parsed.semester ? ` (${escapeHtml(parsed.semester)})` : "";
    const endedPart = parsed.endedCourseCount > 0 ? ` · bỏ qua ${parsed.endedCourseCount} môn đã kết thúc` : "";
    const banner = `✅ <b>Đã nhập ${parsed.classes.length} lịch học${termPart} từ</b> <code>${escapeHtml(parsed.fileName)}</code>${endedPart}\n` +
      "Hệ thống sẽ nhắc riêng bạn trước <b>12 tiếng</b> và <b>1 tiếng</b> (Sáng <b>07:00</b> · Chiều <b>13:00</b>).\n" +
      "⚠️ <b>Bước cuối bắt buộc:</b> Bấm nút <b>📚 Tất cả môn</b> bên dưới kiểm tra đủ danh sách môn học để BOT không bỏ sót thông báo!\n\n";
    if (waitId) await editMsg(env, chatId, waitId, banner + view.text, view.markup);
    else await sendMsg(env, chatId, banner + view.text, view.markup);
  } catch (e) {
    const errText = `⚠️ Lỗi đọc tệp lịch học: <code>${escapeHtml((e && e.message) || e)}</code>`;
    if (waitId) await editMsg(env, chatId, waitId, errText);
    else await sendMsg(env, chatId, errText);
  }
  return true;
}

async function handleApiScheduleParse(request) {
  try {
    const ct = String(request.headers.get("content-type") || "").toLowerCase();
    let html = "";
    let fileName = "schedule.htm";
    if (ct.includes("application/json")) {
      const body = await request.json();
      html = String((body && body.html) || "");
      fileName = String((body && body.fileName) || "schedule.htm");
    } else {
      html = await request.text();
    }
    if (!html || html.trim().length < 20) {
      return apiJsonResponse({ ok: false, error: "Nội dung tệp .htm trống hoặc quá ngắn" }, 400, 0);
    }
    if (html.length > 5 * 1024 * 1024) {
      return apiJsonResponse({ ok: false, error: "Tệp .htm vượt quá giới hạn 5 MB" }, 413, 0);
    }
    const parsed = parseScheduleHtml(html, fileName);
    const upcoming = generateUpcomingOccurrences(parsed.classes, Date.now(), 90, 40);
    return apiJsonResponse({
      ok: true,
      fileName: parsed.fileName,
      format: parsed.format,
      semester: parsed.semester,
      defaultYear: parsed.defaultYear,
      count: parsed.classes.length,
      totalParsedCount: parsed.totalParsedCount,
      endedCourseCount: parsed.endedCourseCount,
      endedCourses: parsed.endedCourses,
      morningStart: "07:00",
      afternoonStart: "13:00",
      reminderOffsetsMin: [720, 60],
      classes: parsed.classes,
      upcoming,
    }, 200, 0);
  } catch (e) {
    return apiJsonResponse({ ok: false, error: String((e && e.message) || e) }, 400, 0);
  }
}

// ---------------------------------------------------------------- Worker Entrypoint

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS" && url.pathname.startsWith("/api/")) {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
    }
    if (url.pathname === "/webhook" && request.method === "POST") {
      try {
        const update = await request.json();
        ctx.waitUntil(processUpdate(update, env, ctx));
      } catch (e) {
        log("webhook parse error", e);
      }
      return new Response("OK");
    }
    if (url.pathname === "/setup" && request.method === "GET") {
      return await handleSetup(request, env);
    }
    if (url.pathname === "/api/news" && request.method === "GET") {
      return await handleApiNews(url, env, ctx);
    }
    if (url.pathname === "/api/detail" && request.method === "GET") {
      return await handleApiDetail(url);
    }
    if (url.pathname === "/api/status" && request.method === "GET") {
      return await handleApiStatus(url, env, ctx);
    }
    if (url.pathname === "/api/announcements" && request.method === "GET") {
      const announcements = await loadAdminAnnouncements(env);
      return apiJsonResponse({ ok: true, announcements }, 200, 30);
    }
    if (url.pathname === "/api/schedule/parse" && request.method === "POST") {
      return await handleApiScheduleParse(request);
    }
    if (url.pathname === "/api/admin/announce-once" && request.method === "POST") {
      if (!env || !env.SUBSCRIBERS_KV || !env.BOT_TOKEN) {
        return apiJsonResponse({ ok: false, error: "Server not configured" }, 500, 0);
      }
      const token = String(request.headers.get("X-Once-Token") || "").trim();
      const expected = String((await env.SUBSCRIBERS_KV.get("once:announce_sched_v120").catch(() => "")) || "").trim();
      if (!token || !expected || token !== expected) {
        return apiJsonResponse({ ok: false, error: "Forbidden" }, 403, 0);
      }
      await env.SUBSCRIBERS_KV.delete("once:announce_sched_v120").catch(() => {});
      const alreadyDone = await env.SUBSCRIBERS_KV.get("announce:sched_v120_done", { type: "json" }).catch(() => null);
      if (alreadyDone && alreadyDone.done) {
        return apiJsonResponse({ ok: true, alreadySent: true, ...alreadyDone }, 200, 0);
      }
      const stat = await runScheduleFeatureAnnouncement(env);
      const receipt = { done: true, at: new Date().toISOString(), ...stat };
      await env.SUBSCRIBERS_KV.put("announce:sched_v120_done", JSON.stringify(receipt)).catch(() => {});
      return apiJsonResponse(receipt, 200, 0);
    }
    if (url.pathname === "/api/admin/announce-video-once" && request.method === "POST") {
      if (!env || !env.SUBSCRIBERS_KV || !env.BOT_TOKEN) {
        return apiJsonResponse({ ok: false, error: "Server not configured" }, 500, 0);
      }
      const token = String(request.headers.get("X-Once-Token") || "").trim();
      const expected = String((await env.SUBSCRIBERS_KV.get("once:announce_video_v120").catch(() => "")) || "").trim();
      if (!token || !expected || token !== expected) {
        return apiJsonResponse({ ok: false, error: "Forbidden" }, 403, 0);
      }
      await env.SUBSCRIBERS_KV.delete("once:announce_video_v120").catch(() => {});
      const alreadyDone = await env.SUBSCRIBERS_KV.get("announce:video_v120_done", { type: "json" }).catch(() => null);
      if (alreadyDone && alreadyDone.done) {
        return apiJsonResponse({ ok: true, alreadySent: true, ...alreadyDone }, 200, 0);
      }
      const stat = await runScheduleVideoBroadcast(env);
      const receipt = { done: true, at: new Date().toISOString(), ...stat };
      await env.SUBSCRIBERS_KV.put("announce:video_v120_done", JSON.stringify(receipt)).catch(() => {});
      return apiJsonResponse(receipt, 200, 0);
    }
    if (url.pathname === "/api/subscribers" && request.method === "GET") {
      if (!env.BOT_TOKEN) return new Response("Missing token", { status: 500 });
      const expected = await sha256Hex(`${env.BOT_TOKEN}:subscribers`);
      const provided = (request.headers.get("X-Hub-Auth") || "").trim();
      if (!provided || provided !== expected) {
        return new Response("Unauthorized", { status: 401 });
      }
      const users = await listAllSubscribers(env);
      const activeIds = users.filter((u) => u.subscribed !== false && !u.blocked).map((u) => String(u.id));
      return new Response(
        JSON.stringify({ ok: true, count: activeIds.length, chat_ids: activeIds }),
        { headers: { "Content-Type": "application/json; charset=utf-8" } }
      );
    }
    if (url.pathname === "/" && request.method === "GET") {
      return new Response(
        `${BOT_BRAND} — Running (7 HUB portals, Online HUB #1, 5m Cron)\n` +
        "Open /setup to sync Webhook, Commands, Bot Name & Menu Button.",
        { headers: { "Content-Type": "text/plain; charset=utf-8" } }
      );
    }
    return new Response("Not found", { status: 404 });
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(
      Promise.all([
        runAutoMonitorCron(env, false).catch((e) => log("scheduled cron error", e)),
        runScheduleRemindersCron(env).catch((e) => log("schedule reminders cron error", e)),
      ])
    );
  },
};

export {
  SOURCES,
  BOT_COMMANDS,
  GROUP_BOT_COMMANDS,
  parseOnlineItems,
  parseDnnNotif,
  parseDnnNews,
  parseScheduleHtml,
  generateUpcomingOccurrences,
  runScheduleRemindersCron,
  fetchAllSources,
  mergeAndDedupe,
  fetchArticleDetail,
  classifyItem,
  runAutoMonitorCron,
  processUpdate,
  mainMenuView,
  portalsMenuView,
  topicsMenuView,
  searchMenuView,
  quickLinksView,
  authorView,
  helpView,
  buildAutoPushCard,
  buildPaginatedListView,
  buildDetailView,
  buildDigestView,
  buildStatusView,
  formatBroadcastPayload,
  sendScheduleGuideVideo,
  buildScheduleFeatureAnnouncementCaption,
  runScheduleFeatureAnnouncement,
  buildScheduleVideoBroadcastCaption,
  runScheduleVideoBroadcast,
};
