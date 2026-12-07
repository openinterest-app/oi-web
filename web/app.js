/* تسريع الأداء: Number.prototype.toLocaleString() بلا معطيات بطيئة جدًا في متصفحات Chromium (~15µs للاستدعاء الواحد
   × عشرات الآلاف من الخلايا في كل رسم). نستخدم Intl.NumberFormat مخزّنًا (~0.8µs) بنفس المخرجات تمامًا للاستدعاء الافتراضي؛
   أي استدعاء بمعطيات (لغة/خيارات) يمرّ إلى الدالة الأصلية كما هو. */
(function () {
  try {
    var nf = new Intl.NumberFormat();
    var orig = Number.prototype.toLocaleString;
    Number.prototype.toLocaleString = function (l, o) {
      return l === undefined && o === undefined ? nf.format(this) : orig.call(this, l, o);
    };
  } catch (e) {}
})();

const INDEX_TICKERS = [
  { symbol: "SPY", name: "SPDR S&P 500", color: "#0D9488" },
  { symbol: "QQQ", name: "Invesco QQQ", color: "#2563EB" },
  { symbol: "IWM", name: "iShares Russell", color: "#0F172A" },
  { symbol: "GLD", name: "SPDR Gold", color: "#D97706" },
  { symbol: "SPX", name: "S&P 500 Index", color: "#7C3AED" },
  { symbol: "NDX", name: "Nasdaq 100", color: "#0EA5E9" },
];

const STOCKS_TICKERS = [
  { symbol: "AAPL", name: "Apple", color: "#A2AAAD" },
  { symbol: "MSFT", name: "Microsoft", color: "#00A4EF" },
  { symbol: "NVDA", name: "NVIDIA", color: "#76B900" },
  { symbol: "TSLA", name: "Tesla", color: "#E31937" },
  { symbol: "AMZN", name: "Amazon", color: "#FF9900" },
  { symbol: "META", name: "Meta", color: "#0668E1" },
  { symbol: "GOOGL", name: "Alphabet", color: "#4285F4" },
  { symbol: "AVGO", name: "Broadcom", color: "#E31937" },
  { symbol: "MSTR", name: "MicroStrategy", color: "#F7931A" },
  { symbol: "AMD", name: "AMD", color: "#ED1C24" },
  { symbol: "MU", name: "Micron", color: "#111827" },
  { symbol: "COHR", name: "Coherent", color: "#00A3E0" },
  { symbol: "SNDK", name: "SanDisk", color: "#6366F1" },
  { symbol: "VOO", name: "Vanguard S&P 500", color: "#C41230" },
  { symbol: "SQQQ", name: "ProShares Short QQQ", color: "#DC2626" },
  { symbol: "SPXS", name: "Direxion Daily S&P 500 Bear 3X", color: "#B91C1C" },
];


/** قطاعات السوق الأمريكي (11 قطاع SPDR لمؤشر S&P 500) + SMH و IGV */
const SECTORS_TICKERS = [
  { symbol: "XLK", name: "Technology", color: "#2563EB" },
  { symbol: "XLF", name: "Financials", color: "#0D9488" },
  { symbol: "XLV", name: "Health Care", color: "#DC2626" },
  { symbol: "XLY", name: "Consumer Discretionary", color: "#F59E0B" },
  { symbol: "XLP", name: "Consumer Staples", color: "#16A34A" },
  { symbol: "XLE", name: "Energy", color: "#92400E" },
  { symbol: "XLI", name: "Industrials", color: "#64748B" },
  { symbol: "XLB", name: "Materials", color: "#7C3AED" },
  { symbol: "XLU", name: "Utilities", color: "#0EA5E9" },
  { symbol: "XLRE", name: "Real Estate", color: "#DB2777" },
  { symbol: "XLC", name: "Communication Services", color: "#4F46E5" },
  { symbol: "SMH", name: "VanEck Semiconductor", color: "#76B900" },
  { symbol: "IGV", name: "iShares Software", color: "#0891B2" },
];

/** كل الرموز للبحث/العرض */
const TICKERS = INDEX_TICKERS.concat(STOCKS_TICKERS, SECTORS_TICKERS);

const state = {
  ticker: "SPY", days: "2", strikes: "30",
  expiration: null, showDelta: false, showSigma: false, sigmaExps: [], seriesMode: false, tawafuqMode: false, totMode: false, spx5k: false, dark: false, cache: {}, livePrice: null, sessionClose: null, mapRange: "ALL",
  archDays: "2", archStrikes: "30", archShowDelta: false, archExportMode: "multi", archSelected: [],
};

const $ = (sel) => document.querySelector(sel);

function placeFixedDropdown(btn, list) {
  if (!btn || !list) return;
  try {
    if (!list._ddHome) list._ddHome = list.parentElement;
    if (list.parentElement !== document.body) document.body.appendChild(list);
    var r = btn.getBoundingClientRect();
    var w = Math.max(1, Math.round(r.width));
    var left = r.left;
    if (left + w > window.innerWidth - 8) left = Math.max(8, window.innerWidth - w - 8);
    if (left < 8) left = 8;
    var top = r.bottom + 4;
    if (top + 120 > window.innerHeight) {
      top = Math.max(8, r.top - 4 - Math.min(320, window.innerHeight * 0.5));
    }
    list.classList.add("dd-fixed");
    list.hidden = false;
    list.removeAttribute("hidden");
    list.style.setProperty("display", "block", "important");
    list.style.setProperty("visibility", "visible", "important");
    list.style.setProperty("pointer-events", "auto", "important");
    list.style.setProperty("opacity", "1", "important");
    list.style.setProperty("position", "fixed", "important");
    list.style.setProperty("top", Math.round(top) + "px", "important");
    list.style.setProperty("left", Math.round(left) + "px", "important");
    list.style.setProperty("width", Math.round(w) + "px", "important");
    list.style.setProperty("right", "auto", "important");
    list.style.setProperty("bottom", "auto", "important");
    list.style.setProperty("z-index", "10050", "important");
    list.style.setProperty("max-height", "min(420px, 70vh)", "important");
    list.style.setProperty("overflow-y", "auto", "important");
  } catch (e) {}
}
function clearFixedDropdown(list) {
  if (!list) return;
  try {
    list.classList.remove("dd-fixed");
    ["display","visibility","pointer-events","opacity","position","top","left","width","right","bottom","z-index","max-height","overflow-y"].forEach(function (p) {
      try { list.style.removeProperty(p); } catch (e0) {}
    });
    list.hidden = true;
    list.setAttribute("hidden", "");
    if (list._ddHome && list.parentElement === document.body) list._ddHome.appendChild(list);
  } catch (e) {}
}
function positionDdList(btn, list) {
  placeFixedDropdown(btn, list);
}


function formatUpdatedAt(s) {
  try {
    var d = new Date(s);
    if (isNaN(d.getTime())) return String(s);
    var date = d.toLocaleDateString("en-GB", {
      timeZone: "Asia/Riyadh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    var time = d.toLocaleTimeString("en-GB", {
      timeZone: "Asia/Riyadh",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    return date + " · " + time;
  } catch (e) {
    return String(s);
  }
}


function dataUrl(ticker) {
  const base = document.body.dataset.dataBase || "../data";
  return base + "/" + ticker + ".json?t=" + Date.now();
}

async function loadTicker(ticker) {
  if (state.cache[ticker]) return state.cache[ticker];
  const res = await fetch(dataUrl(ticker));
  if (!res.ok) throw new Error("تعذر تحميل بيانات " + ticker);
  var text = await res.text();
  // ملفات قديمة قد تحتوي NaN (غير صالح في JSON) — صلّحها قبل parse
  text = String(text)
    .replace(/:\s*NaN\b/g, ":null")
    .replace(/:\s*-?Infinity\b/g, ":null");
  var json;
  try {
    json = JSON.parse(text);
  } catch (e) {
    throw new Error("بيانات تالفة لـ " + ticker + " — شغّل Actions لإعادة التوليد");
  }
  if (json && (json.close == null || (typeof json.close === "number" && isNaN(json.close)))) {
    json.close = null;
  }
  state.cache[ticker] = json;
  return json;
}


/** قبل 7 ص الرياض يُبقى انتهاء أمس للمراجعة الليلية؛ بعد 7 ص يُحذف */
function expirationCutoffDate() {
  try {
    var parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Riyadh",
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", hour12: false,
    }).formatToParts(new Date());
    var get = function (t) {
      for (var i = 0; i < parts.length; i++) if (parts[i].type === t) return parts[i].value;
      return "0";
    };
    var y = parseInt(get("year"), 10);
    var m = parseInt(get("month"), 10);
    var d = parseInt(get("day"), 10);
    var h = parseInt(get("hour"), 10);
    var cutoff = new Date(y, m - 1, d);
    cutoff.setHours(0, 0, 0, 0);
    if (h < 7) cutoff.setDate(cutoff.getDate() - 1);
    return cutoff;
  } catch (e) {
    var t = new Date();
    t.setHours(0, 0, 0, 0);
    return t;
  }
}

function futureExpirations(list) {
  const cutoff = expirationCutoffDate();
  return (list || []).filter(function (exp) {
    const d = new Date(String(exp) + "T00:00:00");
    return !isNaN(d.getTime()) && d >= cutoff;
  });
}

function isThirdFridayExp(exp) {
  try {
    var d = new Date(String(exp) + "T12:00:00");
    if (isNaN(d.getTime()) || d.getDay() !== 5) return false;
    var day = d.getDate();
    return day >= 15 && day <= 21;
  } catch (e) {
    return false;
  }
}


/** أدنى يوم سحب نظيف لـ SPX ثالث جمعة AM — ما قبله مخفي لأنه مخلوط */
var SPX_AM_PULL_CUTOFF = "17-8";

function pullDateSortKey(pd) {
  try {
    var parts = String(pd).split("-").map(Number);
    var day = parts[0], month = parts[1];
    if (!day || !month) return 0;
    var now = new Date();
    var year = now.getFullYear();
    // لو الشهر أكبر بكثير من الحالي قد يكون من سنة سابقة في نهاية العام
    if (month > now.getMonth() + 1 + 6) year -= 1;
    return new Date(year, month - 1, day).getTime();
  } catch (e) {
    return 0;
  }
}

function filterSpxMonthlyPullDates(pullDates) {
  var all = (pullDates || []).slice();
  var cut = pullDateSortKey(SPX_AM_PULL_CUTOFF);
  var filtered = all.filter(function (pd) {
    return pullDateSortKey(pd) >= cut;
  });
  // إن لم يبقَ شيء (بيانات قديمة فقط) أظهر آخر يوم فقط كاحتياط
  if (!filtered.length && all.length) return [all[all.length - 1]];
  return filtered;
}



/** آخر يوم بيانات فعلي من pull_dates (لا يعتمد على منتصف الليل) */
function dataSessionFromPull(data) {
  try {
    var pulls = (data && data.pull_dates) || [];
    if (!pulls.length && state.cache[state.ticker]) {
      pulls = state.cache[state.ticker].pull_dates || [];
    }
    if (!pulls.length) return null;
    var last = String(pulls[pulls.length - 1]);
    var parts = last.split("-").map(Number);
    var day = parts[0], month = parts[1];
    if (!day || !month) return null;
    var year = new Date().getFullYear();
    // نهاية السنة: لو الشهر أكبر بكثير من الحالي اعتبر السنة السابقة
    var nowM = new Date().getMonth() + 1;
    if (month > nowM + 6) year -= 1;
    return { year: year, month: month, day: day, label: last };
  } catch (e) {
    return null;
  }
}

function dataSessionYmd(data) {
  var s = dataSessionFromPull(data);
  if (!s) return riyadhYmd();
  return (
    s.year +
    "-" +
    String(s.month).padStart(2, "0") +
    "-" +
    String(s.day).padStart(2, "0")
  );
}

function dataSessionCutoffDate(data) {
  var s = dataSessionFromPull(data);
  if (s) {
    var d = new Date(s.year, s.month - 1, s.day);
    d.setHours(0, 0, 0, 0);
    return d;
  }
  return expirationCutoffDate();
}

function filterTickerExpirations(ticker, list) {
  var data = state.cache[ticker] || state.cache[state.ticker] || null;
  var cutoff = dataSessionCutoffDate(data);
  return (list || []).filter(function (exp) {
    var d = new Date(String(exp) + "T00:00:00");
    return !isNaN(d.getTime()) && d >= cutoff;
  });
}



function ensureExpDropdownUI() {
  var sel = $("#expSelect");
  if (!sel) return null;
  var parent = sel.parentNode;
  if (!parent) return null;
  var dd = document.getElementById("expDropdown");
  if (dd) return dd;
  try {
    sel.classList.add("exp-select-hidden");
    sel.setAttribute("aria-hidden", "true");
    sel.tabIndex = -1;
  } catch (e) {}
  dd = document.createElement("div");
  dd.id = "expDropdown";
  dd.className = "exp-dd";
  dd.innerHTML =
    '<button type="button" class="exp-dd-btn" id="expDdBtn" aria-haspopup="listbox">' +
    '<span id="expDdLabel">—</span></button>' +
    '<div class="exp-dd-list" id="expDdList" role="listbox" hidden></div>';
  parent.appendChild(dd);

  document.addEventListener("click", function (e) {
    var list = $("#expDdList");
    var btn = $("#expDdBtn");
    var wrap = document.getElementById("expDropdown");
    if (!list || !btn) return;
    if (btn.contains(e.target) || list.contains(e.target)) return;
    if (wrap && wrap.contains(e.target)) return;
    list.hidden = true;
    list.setAttribute("hidden", "");
    btn.classList.remove("open");
    if (wrap) wrap.classList.remove("open");
    clearFixedDropdown(list);
  });
  return dd;
}

function formatExpDisplay(exp) {
  try {
    var s = String(exp || "");
    var p = s.split("-");
    if (p.length < 3) return s;
    var y = parseInt(p[0], 10), m = parseInt(p[1], 10), d = parseInt(p[2], 10);
    if (!y || !m || !d) return s;
    var months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return months[m - 1] + " " + d + ", " + y;
  } catch (e) {
    return String(exp || "");
  }
}
function isAmSettlementTicker(ticker) {
  var t = String(ticker || state.ticker || "").toUpperCase();
  return t === "SPX" || t === "NDX";
}
function expOptionLabelHtml(exp) {
  var label = formatExpDisplay(exp);
  var showAm =
    isAmSettlementTicker(state.ticker) &&
    typeof isThirdFridayExp === "function" &&
    isThirdFridayExp(exp);
  if (showAm) {
    return '<span class="exp-date">' + label + '</span> <span class="exp-am">AM</span>';
  }
  return '<span class="exp-date">' + label + "</span>";
}

function syncExpDropdownLabel() {
  var lab = $("#expDdLabel");
  if (!lab) return;
  var exp = state.expiration;
  if (!exp) {
    lab.textContent = "—";
    return;
  }
  lab.innerHTML = expOptionLabelHtml(exp);
}

function safeSetSelectValue(sel, value) {
  if (!sel) return;
  try {
    var v = value == null ? "" : String(value);
    // لا تعيّن قيمة غير موجودة ضمن options (Safari: pattern error)
    if (v) {
      var ok = false;
      for (var i = 0; i < sel.options.length; i++) {
        if (sel.options[i].value === v) {
          ok = true;
          break;
        }
      }
      if (!ok) {
        sel.selectedIndex = sel.options.length ? 0 : -1;
        return;
      }
    }
    sel.value = v;
  } catch (e) {
    try {
      sel.selectedIndex = 0;
    } catch (e2) {}
  }
}

function fillExpDropdown(exps) {
  try {
    ensureExpDropdownUI();
  } catch (e) {}
  var sel = $("#expSelect");
  var list = $("#expDdList");
  var btn = $("#expDdBtn");
  if (!sel) return;

  var listExps = (exps || []).slice();
  try {
    sel.innerHTML = "";
  } catch (e) {}
  if (list) list.innerHTML = "";

  listExps.forEach(function (exp) {
    try {
      var o = document.createElement("option");
      o.value = String(exp);
      o.text = String(exp);
      sel.appendChild(o);
    } catch (e) {}

    if (list) {
      var item = document.createElement("button");
      item.type = "button";
      item.className =
        "exp-dd-item" + (exp === state.expiration ? " active" : "");
      item.setAttribute("role", "option");
      item.setAttribute("data-value", String(exp));
      item.innerHTML = expOptionLabelHtml(exp);
      item.onclick = function (e) {
        e.preventDefault();
        e.stopPropagation();
        state.expiration = exp;
        safeSetSelectValue(sel, exp);
        if (list) {
          list.hidden = true;
          list.setAttribute("hidden", "");
          clearFixedDropdown(list);
        }
        if (btn) btn.classList.remove("open");
        var wrap = document.getElementById("expDropdown");
        if (wrap) wrap.classList.remove("open");
        if (list && list.parentElement) list.parentElement.classList.remove("open");
        syncExpDropdownLabel();
        try {
          var nodes = list.querySelectorAll(".exp-dd-item");
          for (var i = 0; i < nodes.length; i++) {
            nodes[i].classList.toggle(
              "active",
              nodes[i].getAttribute("data-value") === String(exp)
            );
          }
        } catch (e3) {}
        renderTable();
      };
      list.appendChild(item);
    }
  });

  if (!state.expiration || listExps.indexOf(state.expiration) < 0) {
    state.expiration = listExps[0] || null;
  }
  safeSetSelectValue(sel, state.expiration || "");
  syncExpDropdownLabel();

  if (btn && list) {
    btn.onclick = function (e) {
      e.preventDefault();
      e.stopPropagation();
      var wrap = document.getElementById("expDropdown") || (list.parentElement);
      var isOpen = wrap && wrap.classList.contains("open");
      // أغلق STOCKS إن كانت مفتوحة
      try {
        var sWrap = document.getElementById("stocksDd");
        var sBtn = document.getElementById("stocksDdBtn");
        var sList = document.getElementById("stocksDdList");
        if (sWrap) sWrap.classList.remove("open");
        if (sBtn) sBtn.classList.remove("open");
        if (sList) { sList.hidden = true; sList.setAttribute("hidden", ""); clearFixedDropdown(sList); }
      } catch (eS) {}
      if (isOpen) {
        if (wrap) wrap.classList.remove("open");
        btn.classList.remove("open");
        list.hidden = true;
        list.setAttribute("hidden", "");
        clearFixedDropdown(list);
      } else {
        if (wrap) wrap.classList.add("open");
        btn.classList.add("open");
        list.hidden = false;
        list.removeAttribute("hidden");
        placeFixedDropdown(btn, list);
      }
    };
  }
  // تأكد أنها مغلقة بعد إعادة البناء
  try {
    var wrap0 = document.getElementById("expDropdown");
    if (wrap0) wrap0.classList.remove("open");
    if (btn) btn.classList.remove("open");
    if (list) { list.hidden = true; list.setAttribute("hidden", ""); }
  } catch (eClose) {}
}

function riyadhYmd() {
  try {
    var parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Riyadh",
      year: "numeric", month: "2-digit", day: "2-digit",
    }).formatToParts(new Date());
    var get = function (t) {
      for (var i = 0; i < parts.length; i++) if (parts[i].type === t) return parts[i].value;
      return "01";
    };
    return get("year") + "-" + get("month") + "-" + get("day");
  } catch (e) {
    return new Date().toISOString().slice(0, 10);
  }
}

function expIsoDay(iso) {
  return String(iso).slice(0, 10);
}

function isFridayIso(iso) {
  var d = new Date(String(iso) + "T12:00:00");
  return !isNaN(d.getTime()) && d.getDay() === 5;
}

function pickX3Targets(exps, data) {
  var list = (exps || []).slice().sort();
  if (!list.length) return [];
  var todayStr = dataSessionYmd(data);
  var iToday = 0;
  for (var i = 0; i < list.length; i++) {
    if (expIsoDay(list[i]) >= todayStr) {
      iToday = i;
      break;
    }
    iToday = i;
  }
  var expToday = list[iToday];
  var expTomorrow = list[iToday + 1] || null;
  var expWeek = null;
  for (var j = iToday; j < list.length; j++) {
    if (isFridayIso(list[j])) {
      expWeek = list[j];
      break;
    }
  }
  if (!expWeek) expWeek = list[list.length - 1];

  var out = [];
  var todayIsWeek = expToday && expWeek && expIsoDay(expToday) === expIsoDay(expWeek);
  var tomIsWeek = expTomorrow && expWeek && expIsoDay(expTomorrow) === expIsoDay(expWeek);

  if (todayIsWeek) {
    out.push({ exp: expToday, label: "اليوم · الأسبوع" });
    if (expTomorrow && expIsoDay(expTomorrow) !== expIsoDay(expToday)) {
      out.push({ exp: expTomorrow, label: "يوم بعد" });
    }
  } else if (tomIsWeek) {
    out.push({ exp: expToday, label: "اليوم" });
    out.push({ exp: expWeek, label: "يوم بعد · الأسبوع" });
  } else {
    out.push({ exp: expToday, label: "اليوم" });
    if (expTomorrow) out.push({ exp: expTomorrow, label: "يوم بعد" });
    if (
      expWeek &&
      expIsoDay(expWeek) !== expIsoDay(expToday) &&
      (!expTomorrow || expIsoDay(expWeek) !== expIsoDay(expTomorrow))
    ) {
      var wlab = isThirdFridayExp(expWeek) ? "الأسبوع · OPX" : "الأسبوع";
      out.push({ exp: expWeek, label: wlab });
    }
  }
  return out;
}


function formatPullDate(s) {
  try {
    const parts = s.split("-").map(Number);
    const d = parts[0], m = parts[1];
    const dt = new Date(new Date().getFullYear(), m - 1, d);
    return {
      top: d + dt.toLocaleString("en", { month: "short" }),
      sub: dt.toLocaleString("en", { weekday: "short" }),
    };
  } catch (e) {
    return { top: s, sub: "" };
  }
}

function lastN(arr, n) {
  if (!n || n === "ALL") return arr.slice();
  const k = parseInt(n, 10);
  return arr.slice(Math.max(0, arr.length - k));
}

// يختار n سترايك عند/تحت الإغلاق و n فوقه (وليس أقرب 2n بالمسافة — لأن السترايكات غير متماثلة)
function nearStrikesSplit(items, close, n, getS) {
  var c = Number(close);
  var below = items
    .filter(function (x) { return getS(x) <= c; })
    .sort(function (a, b) { return getS(b) - getS(a); })
    .slice(0, n);
  var above = items
    .filter(function (x) { return getS(x) > c; })
    .sort(function (a, b) { return getS(a) - getS(b); })
    .slice(0, n);
  return below.concat(above).sort(function (a, b) { return getS(a) - getS(b); });
}

function filterStrikes(rows, close, strikesLimit) {
  if (!strikesLimit || strikesLimit === "ALL" || close == null) return rows.slice();
  const n = parseInt(strikesLimit, 10);
  return nearStrikesSplit(rows, close, n, function (r) { return r.strike; });
}

function positiveDelta(last, prev) {
  const d = (last || 0) - (prev || 0);
  return d > 0 ? d : null;
}

/** ترتيب القيم (الأكبر = 1، بدون تكرار للأرقام المتساوية) — يعيد دالة value → رتبة (0 إن لا قيمة) */
function rankMap(vals) {
  var u = {};
  (vals || []).forEach(function (v) {
    if (v != null && v > 0) u[v] = true;
  });
  var arr = Object.keys(u).map(Number).sort(function (a, b) { return b - a; });
  return function (v) {
    if (v == null || !(v > 0)) return 0;
    return arr.indexOf(v) + 1;
  };
}
/** ترتيب 1-4 بين قوسين بجانب رقم التزايد (HTML) */
function rankTag(n) {
  return n >= 1 && n <= 4 ? ' <span class="rk">(' + n + ")</span>" : "";
}



/* SPX ≥5000 — تمييز عمود اليوم فقط */
function spxHi5kClass(ticker, colIndex, lastIndex, value) {
  if (!state.spx5k) return "";
  if (String(ticker).toUpperCase() !== "SPX") return "";
  if (colIndex !== lastIndex) return "";
  var v = Number(value);
  if (!isFinite(v) || v < 5000) return "";
  return " hi5k";
}

function syncSpx5kBtn() {
  var btn = $("#spx5kBtn");
  if (!btn) return;
  var isSpx = String(state.ticker || "").toUpperCase() === "SPX";
  btn.style.display = isSpx ? "" : "none";
  btn.classList.toggle("active", !!state.spx5k);
  btn.setAttribute("aria-pressed", state.spx5k ? "true" : "false");
}

function injectSpx5kButton() {
  var btn = $("#spx5kBtn");
  if (!btn) {
    var anchor = $("#sigmaBtn") || $("#deltaBtn") || $("#x3Btn");
    if (!anchor || !anchor.parentNode) return;
    btn = document.createElement("button");
    btn.id = "spx5kBtn";
    btn.type = "button";
    btn.className = "spx5k-btn";
    btn.title = "تمييز عقود SPX ≥ 5000 في عمود اليوم";
    btn.textContent = "5K";
    if (anchor.nextSibling) anchor.parentNode.insertBefore(btn, anchor.nextSibling);
    else anchor.parentNode.appendChild(btn);
  }
  // اربط الضغط دائمًا (حتى لو الزر موجود في HTML)
  btn.onclick = function (e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    if (String(state.ticker || "").toUpperCase() !== "SPX") return;
    state.spx5k = !state.spx5k;
    try { localStorage.setItem("oi-spx5k", state.spx5k ? "1" : "0"); } catch (err) {}
    syncSpx5kBtn();
    renderTable();
  };
  syncSpx5kBtn();
}

/* ===== النسخ المخفية — رابط unlock لمرة واحدة + حفظ على الجهاز =====
   النسخة المخفية الأولى (ΣΔ ومجموع الأوبن والتوافق):  ?unlock=oi-sigma-2026
   النسخة المخفية الثانية (كل ما سبق + تبويب «المجموع ككل»):  ?unlock=oi-total-2026 */
var SIGMA_UNLOCK_CODE = "oi-sigma-2026";
var SIGMA_LS_KEY = "oi_sigma_unlock_v1";
var TOTAL_UNLOCK_CODE = "oi-total-2026";
var TOTAL_LS_KEY = "oi_total_unlock_v1";
var __totalUnlockMem = false;

/** النسخة الثانية تشمل كل مزايا الأولى، فتفتحها أيضًا */
function isSigmaUnlocked() {
  try {
    return localStorage.getItem(SIGMA_LS_KEY) === "1" || localStorage.getItem(TOTAL_LS_KEY) === "1" || __totalUnlockMem;
  } catch (e) { return __totalUnlockMem; }
}

function isTotalUnlocked() {
  try { return localStorage.getItem(TOTAL_LS_KEY) === "1" || __totalUnlockMem; } catch (e) { return __totalUnlockMem; }
}

function tryConsumeSigmaUnlockFromUrl() {
  try {
    var u = new URL(window.location.href);
    var code = u.searchParams.get("unlock") || u.searchParams.get("sigma");
    if (!code) return false;
    var ok = false;
    if (String(code) === SIGMA_UNLOCK_CODE) {
      try { localStorage.setItem(SIGMA_LS_KEY, "1"); } catch (e1) {}
      ok = true;
    } else if (String(code) === TOTAL_UNLOCK_CODE) {
      __totalUnlockMem = true;
      try { localStorage.setItem(TOTAL_LS_KEY, "1"); } catch (e2) {}
      ok = true;
    }
    if (ok) {
      u.searchParams.delete("unlock");
      u.searchParams.delete("sigma");
      var clean = u.pathname + (u.search ? u.search : "") + (u.hash || "");
      if (window.history && window.history.replaceState) {
        window.history.replaceState({}, "", clean || u.pathname);
      }
      return true;
    }
  } catch (e) {}
  return false;
}

/* =====================================================================
   المجموع ككل — النسخة المخفية الثانية
   تبويب بجانب «اليوم بالسابق» و«جدول الأيام»، يظهر فقط بعد فتح الرابط:
   ?unlock=oi-total-2026   (يُحفظ على الجهاز، وتشمل هذه النسخة كل مزايا النسخة المخفية الأولى)
   الفكرة: مجموع أوبنات جدول الأيام على وضع ALL (كل الانتهاءات القادمة) في كل يوم تحديث، عمودًا بعد عمود.
   عمود اليوم D = لكل سترايك مجموع الأوبن على كل انتهاء من تاريخ D فصاعدًا بقيمته في تحديث D.
   ===================================================================== */
function totPullIso(label, data) {
  var ss = dataSessionFromPull(data), p = String(label).split("-").map(Number);
  if (!ss || !p[0] || !p[1]) return null;
  var y = ss.year;
  if (p[1] > ss.month + 6) y -= 1;
  return y + "-" + String(p[1]).padStart(2, "0") + "-" + String(p[0]).padStart(2, "0");
}

function totPulls(data) {
  var by = data.by_expiration || {}, ref = (data.pull_dates || []).slice();
  Object.keys(by).forEach(function (e) {
    var p = by[e].pull_dates;
    if (p && p.length > ref.length) ref = p.slice();
  });
  return ref
    .map(function (label, i) { return { label: label, iso: totPullIso(label, data), k: ref.length - 1 - i }; })
    .filter(function (q) { return q.iso; });
}

function totHdr(c) {
  var d = new Date(c.exp + "T12:00:00");
  var mo = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getMonth()];
  var wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()];
  return { top: d.getDate() + " " + mo, sub: wd };
}

function totRankTop4(vals) {
  var o = {};
  vals.map(function (v, i) { return { v: v, i: i }; })
    .filter(function (q) { return q.v != null && q.v > 0; })
    .sort(function (a, b) { return b.v - a.v; })
    .slice(0, 4)
    .forEach(function (q, k) { o[q.i] = k + 1; });
  return o;
}

function totRkMark(n) {
  if (n === 1) return ' <span class="rk-gold" style="color:#fbbf24;font-size:13px;line-height:1;vertical-align:-1px;">\u2605</span>';
  return n ? ' <span class="rk">(' + n + ")</span>" : "";
}

/** بيانات المجموع ككل: نفس سترايكات جدول الأيام (ALL)، وكل عمود = يوم تحديث */
function getTotView(data, strikesLimit, daysSel) {
  var base = getTawafuqView(data, "ALL", strikesLimit);
  if (!base) return null;
  var all = totPulls(data);
  if (!all.length) return null;
  var by = data.by_expiration || {};
  var blks = Object.keys(by).map(function (e) {
    var b = by[e];
    var n = (b.pull_dates && b.pull_dates.length ? b.pull_dates : (data.pull_dates || [])).length;
    var m = {};
    (b.rows || []).forEach(function (r) { m[r.strike] = r; });
    return { exp: e, n: n, m: m };
  });
  function at(arr, n, k) { var i = n - 1 - k; return i >= 0 && arr ? arr[i] || 0 : 0; }
  function tot(strike, q, side) {
    var t = 0;
    blks.forEach(function (b) {
      if (b.exp < q.iso) return;
      var row = b.m[strike];
      if (!row) return;
      t += at(side === "c" ? row.calls : row.puts, b.n, q.k);
    });
    return t;
  }
  var idx = all.map(function (q, i) { return i; });
  var nd = parseInt(daysSel, 10);
  if (isFinite(nd) && nd > 0) idx = idx.slice(-nd);
  var columns = idx.map(function (i) { return { exp: all[i].iso, label: all[i].label, kind: "" }; });
  var rows = base.rows.map(function (r0) {
    var C = all.map(function (q) { return tot(r0.strike, q, "c"); });
    var P = all.map(function (q) { return tot(r0.strike, q, "p"); });
    function d(arr, i) { return i > 0 && arr[i] - arr[i - 1] > 0 ? arr[i] - arr[i - 1] : null; }
    return {
      strike: r0.strike,
      calls: idx.map(function (i) { return C[i]; }),
      puts: idx.map(function (i) { return P[i]; }),
      callDeltas: idx.map(function (i) { return d(C, i); }),
      putDeltas: idx.map(function (i) { return d(P, i); })
    };
  });
  var n = idx.length, lastI = n - 1, firstAll = idx[0];
  rows.forEach(function (r) {
    var pc = n >= 2 ? r.calls[n - 2] : (firstAll > 0 ? tot(r.strike, all[firstAll - 1], "c") : null);
    var pp = n >= 2 ? r.puts[n - 2] : (firstAll > 0 ? tot(r.strike, all[firstAll - 1], "p") : null);
    r.dC = pc == null ? null : positiveDelta(r.calls[lastI], pc);
    r.dP = pp == null ? null : positiveDelta(r.puts[lastI], pp);
  });
  return {
    columns: columns,
    rows: rows,
    close: base.close,
    rkC: totRankTop4(rows.map(function (r) { return r.dC; })),
    rkP: totRankTop4(rows.map(function (r) { return r.dP; }))
  };
}

/** تزايد الأعمدة السابقة (كل الأعمدة عدا الأخير) يظهر تحت الرقم — ترتيب 1-4 لكل عمود على حدة */
function totInlineInfo(rows, n, canDelta) {
  var o = { on: !!canDelta && n >= 2, rkC: [], rkP: [], topC: [], topP: [] };
  if (!o.on) return o;
  for (var k = 0; k < n - 1; k++) {
    var dc = rows.map(function (r) { return r.callDeltas[k]; });
    var dp = rows.map(function (r) { return r.putDeltas[k]; });
    o.rkC[k] = totRankTop4(dc);
    o.rkP[k] = totRankTop4(dp);
    o.topC[k] = Math.max.apply(null, dc.map(function (x) { return x > 0 ? x : 0; }).concat([0]));
    o.topP[k] = Math.max.apply(null, dp.map(function (x) { return x > 0 ? x : 0; }).concat([0]));
  }
  return o;
}

function totCellHtml(val, dlt, rk, top) {
  var num = Number(val).toLocaleString();
  if (!(dlt > 0)) return num;
  var dTxt = "+" + Number(dlt).toLocaleString(), d;
  if (top > 0 && dlt === top) {
    var dLen = dTxt.length, dFs = dLen >= 8 ? 8.5 : dLen >= 6 ? 9.5 : 10.5, dPad = dLen >= 6 ? 4 : 8;
    d = '<div class="sum-dl sum-dl-top" style="display:inline-block;max-width:100%;box-sizing:border-box;white-space:nowrap;margin-top:3px;padding:1px ' + dPad + 'px;border-radius:99px;background:rgba(125,211,200,.13);color:#a7f3e8;font-size:' + dFs + 'px;font-weight:700;line-height:1.35;"><span style="color:#fbbf24;font-size:13px;line-height:1;vertical-align:-1px;margin-inline-end:2px;">\u2605</span>' + dTxt + "</div>";
  } else {
    var op = 0.18;
    if (dlt >= 800) op = 0.65; else if (dlt >= 300) op = 0.48; else if (dlt >= 100) op = 0.32; else if (dlt >= 40) op = 0.22;
    d = '<div class="sum-dl" style="display:block;max-width:100%;white-space:nowrap;font-size:10px;font-weight:600;color:#5eead4;margin-top:2px;line-height:1.1;opacity:' + (rk >= 2 ? 1 : op) + '">' + (rk >= 2 ? '<span class="tw-rkp">(' + rk + ")</span> " : "") + dTxt + "</div>";
  }
  return '<div style="line-height:1.15">' + num + "</div>" + d;
}

function renderTotTable() {
  var host = $("#tableHost"), data = state.cache[state.ticker];
  if (!host) return;
  if (!data) { host.innerHTML = '<p class="status">لا بيانات</p>'; return; }
  var v = getTotView(data, state.strikes, state.days);
  if (!v || !v.columns.length) { host.innerHTML = '<p class="status">لا بيانات كافية</p>'; return; }
  var cols = v.columns, n = cols.length, canDelta = !!state.showDelta, close = v.close, rows = v.rows;
  var html = '<div class="table-title"><div>' + state.ticker + " | المجموع ككل</div>";
  if (close != null) {
    var liveTag = state.livePrice != null ? " · مباشر" : "";
    html += '<div class="close-pill">الإغلاق: ' + Number(close).toLocaleString(undefined, { maximumFractionDigits: 2 }) + liveTag + "</div>";
  }
  html += "</div>" + '<div class="table-scroll"><table class="oi tot-oi" style="width:auto;max-width:none"><thead>';
  html += '<tr class="side-label-row">' + (canDelta ? '<th class="delta side-pad"></th>' : "") + '<th class="side-label call-side" colspan="' + n + '">CALL</th><th class="strike side-mid"></th><th class="side-label put-side" colspan="' + n + '">PUT</th>' + (canDelta ? '<th class="delta side-pad"></th>' : "") + "</tr><tr>";
  if (canDelta) html += '<th class="delta">Δ</th>';
  function th(c) {
    var f = formatPullDate(c.label);
    return "<th>" + f.top + '<br><span class="subh">' + f.sub + "</span></th>";
  }
  for (var hi = n - 1; hi >= 0; hi--) html += th(cols[hi]);
  html += '<th class="strike">STRIKE</th>';
  for (var hj = 0; hj < n; hj++) html += th(cols[hj]);
  if (canDelta) html += '<th class="delta">Δ</th>';
  html += "</tr></thead><tbody>";
  var cMax = [], pMax = [], dcMax = 0, dpMax = 0;
  for (var k = 0; k < n; k++) {
    cMax.push(Math.max.apply(null, rows.map(function (r) { return r.calls[k] || 0; })));
    pMax.push(Math.max.apply(null, rows.map(function (r) { return r.puts[k] || 0; })));
  }
  rows.forEach(function (r) {
    if (r.dC != null && r.dC > dcMax) dcMax = r.dC;
    if (r.dP != null && r.dP > dpMax) dpMax = r.dP;
  });
  var inl = totInlineInfo(rows, n, canDelta);
  var barDone = false;
  var __w = oiWinPlan(host, rows, close, oiBarCols(canDelta, n, false, 0));
  rows.forEach(function (r, ri) {
    if (close != null && !barDone && r.strike > close) { html += greenBarRow(canDelta, n, close); barDone = true; }
    if (__w) {
      if (ri === __w.from && __w.from > 0) html += oiMoreRowHtml(__w.cols, __w.from, "\u25B2");
      if (ri === __w.to && __w.to < __w.n) html += oiMoreRowHtml(__w.cols, __w.n - __w.to, "\u25BC");
      if (ri < __w.from || ri >= __w.to) return;
    }
    var above = close != null && r.strike > close, below = close != null && r.strike < close;
    var callCls = below || (close != null && r.strike === close) ? "itm" : "otm";
    var putCls = above || (close != null && r.strike === close) ? "itm" : "otm";
    html += '<tr class="' + (ri % 2 === 1 ? "zebra" : "") + '">';
    if (canDelta) html += '<td class="delta' + (r.dC != null && dcMax > 0 && r.dC === dcMax ? " max-oi" : "") + '">' + (r.dC != null ? r.dC.toLocaleString() + totRkMark(v.rkC[ri]) : "") + "</td>";
    for (var ci = n - 1; ci >= 0; ci--) {
      var cv = r.calls[ci] || 0;
      html += '<td class="' + callCls + (cMax[ci] > 0 && cv === cMax[ci] ? " max-oi" : "") + '">' + totCellHtml(cv, inl.on && ci < n - 1 ? r.callDeltas[ci] : null, inl.rkC[ci] ? inl.rkC[ci][ri] : 0, inl.topC[ci]) + "</td>";
    }
    html += '<td class="strike">' + r.strike + "</td>";
    for (var pi = 0; pi < n; pi++) {
      var pv = r.puts[pi] || 0;
      html += '<td class="' + putCls + (pMax[pi] > 0 && pv === pMax[pi] ? " max-oi" : "") + '">' + totCellHtml(pv, inl.on && pi < n - 1 ? r.putDeltas[pi] : null, inl.rkP[pi] ? inl.rkP[pi][ri] : 0, inl.topP[pi]) + "</td>";
    }
    if (canDelta) html += '<td class="delta' + (r.dP != null && dpMax > 0 && r.dP === dpMax ? " max-oi" : "") + '">' + (r.dP != null ? r.dP.toLocaleString() + totRkMark(v.rkP[ri]) : "") + "</td>";
    html += "</tr>";
  });
  if (close != null && !barDone) html += greenBarRow(canDelta, n, close);
  html += "</tbody></table></div>";
  oiSetHostHtml(host, html);
}

/** تصدير المجموع ككل إلى ورقة Excel (نفس تخطيط الويب: كول يسارًا وبوت يمينًا) */
function writeTotToSheet(ws, startRow, startCol, data, ticker, daysSel, strikesLimit) {
  var v = getTotView(data, strikesLimit, daysSel);
  if (!v || !v.columns.length) return startCol;
  var nc = v.columns.length, showDelta = !!state.showDelta, nd = showDelta ? 1 : 0, rows = v.rows;
  var thin = { style: "thin", color: { argb: "FFE2E8F0" } }, border = { top: thin, bottom: thin, left: thin, right: thin };
  var alignC = { horizontal: "center", vertical: "middle", wrapText: true };
  var fontB = { name: "Calibri", size: 11, bold: true, color: { argb: "FF1E293B" } }, fontN = { name: "Calibri", size: 11, color: { argb: "FF334155" } };
  function fill(c) { return { type: "pattern", pattern: "solid", fgColor: { argb: c } }; }
  var dCallCol = startCol, callStart = startCol + nd, strikeCol = callStart + nc, putStart = strikeCol + 1, dPutCol = putStart + nc, endCol = putStart + nc - 1 + nd;
  function mc(c) { return startCol + endCol - c; }
  function cell(r, c) { return ws.getCell(r, mc(c)); }
  function mrg(r1, c1, r2, c2) { return ws.mergeCells(r1, mc(c2), r2, mc(c1)); }
  var rTitle = startRow, rSide = startRow + 1, rDay = startRow + 2, dataStart = startRow + 3;
  var tcell = cell(rTitle, strikeCol);
  tcell.value = "المجموع ككل · " + ticker;
  tcell.font = { name: "Calibri", size: 13, bold: true, color: { argb: "FF334155" } };
  tcell.alignment = alignC;
  for (var c0 = startCol; c0 <= endCol; c0++) cell(rTitle, c0).fill = fill("FFE3EAF3");
  try { mrg(rSide, callStart, rSide, callStart + nc - 1); mrg(rSide, putStart, rSide, putStart + nc - 1); mrg(rSide, strikeCol, rDay, strikeCol); } catch (e) {}
  [[callStart + nc - 1, "CALL"], [putStart + nc - 1, "PUT"], [strikeCol, "STRIKE"]].forEach(function (q) {
    var cl = cell(rSide, q[0]); cl.value = q[1]; cl.font = fontB; cl.alignment = alignC; cl.fill = fill("FFEEF2F7"); cl.border = border;
  });
  if (showDelta) [dCallCol, dPutCol].forEach(function (cc) {
    var a = cell(rSide, cc); a.fill = fill("FFEEF2F7"); a.border = border;
    var h = cell(rDay, cc); h.value = "Δ"; h.font = fontB; h.alignment = alignC; h.fill = fill("FFE0ECF9"); h.border = border;
  });
  var callCols = [], putCols = [];
  for (var j = 0; j < nc; j++) {
    callCols.push({ ci: nc - 1 - j, col: callStart + j });
    putCols.push({ ci: j, col: putStart + j });
  }
  function head(g) {
    var f = totHdr(v.columns[g.ci]), d = cell(rDay, g.col);
    d.value = f.top + " " + f.sub; d.font = fontB; d.alignment = alignC; d.fill = fill("FFE2E8F0"); d.border = border;
  }
  callCols.forEach(head); putCols.forEach(head);
  var cMax = [], pMax = [], dcMax = 0, dpMax = 0;
  for (var k = 0; k < nc; k++) {
    cMax.push(Math.max.apply(null, rows.map(function (r) { return r.calls[k] || 0; })));
    pMax.push(Math.max.apply(null, rows.map(function (r) { return r.puts[k] || 0; })));
  }
  rows.forEach(function (r) {
    if (r.dC != null && r.dC > dcMax) dcMax = r.dC;
    if (r.dP != null && r.dP > dpMax) dpMax = r.dP;
  });
  var inl = totInlineInfo(rows, nc, showDelta);
  function dval(c, d, rk, top) {
    c.border = border; c.alignment = alignC; c.fill = fill("FFF2F8FE");
    if (!(d > 0)) return false;
    if (d === top) {
      c.value = { richText: [{ text: "\u2605", font: { name: "Calibri", size: 16, bold: true, color: { argb: "FFF59E0B" } } }, { text: " +" + Number(d).toLocaleString(), font: { name: "Calibri", size: 11, bold: true, color: { argb: "FF0F766E" } } }] };
      return true;
    }
    if (rk >= 2) {
      c.value = { richText: [{ text: "(" + rk + ") ", font: { name: "Calibri", size: 10, color: { argb: "FF64748B" } } }, { text: "+" + Number(d).toLocaleString(), font: { name: "Calibri", size: 11, color: { argb: "FF0F766E" } } }] };
      return false;
    }
    c.value = d; c.numFmt = "+#,##0"; c.font = { name: "Calibri", size: 11, color: { argb: "FF0F766E" } };
    return false;
  }
  rows.forEach(function (r, ri) {
    var rowIdx = dataStart + ri, anyStar = false;
    var sc = cell(rowIdx, strikeCol);
    sc.value = r.strike; sc.font = { name: "Calibri", size: 12, bold: true, color: { argb: "FF1E293B" } }; sc.fill = fill("FFEEF2F7"); sc.alignment = alignC; sc.border = border;
    function put(g, call) {
      var val = (call ? r.calls : r.puts)[g.ci], mx = (call ? cMax : pMax)[g.ci], c = cell(rowIdx, g.col);
      c.border = border; c.alignment = alignC;
      if (!val) return;
      var dl = inl.on && g.ci < nc - 1 ? (call ? r.callDeltas : r.putDeltas)[g.ci] : null;
      if (dl > 0) {
        var top = (call ? inl.topC : inl.topP)[g.ci], rkk = ((call ? inl.rkC : inl.rkP)[g.ci] || {})[ri] || 0;
        var isTop = top > 0 && dl === top, tail = (isTop ? "" : (rkk >= 2 ? "(" + rkk + ") " : "")) + "+" + Number(dl).toLocaleString();
        var runs = [{ text: Number(val).toLocaleString() + "\n", font: val === mx ? fontB : fontN }];
        if (isTop) runs.push({ text: "\u2605 ", font: { name: "Calibri", size: 12, bold: true, color: { argb: "FFF59E0B" } } });
        runs.push({ text: tail, font: { name: "Calibri", size: 10, bold: isTop, color: { argb: "FF0F766E" } } });
        c.value = { richText: runs };
        anyStar = true;
      } else {
        c.value = val; c.numFmt = "#,##0"; c.font = val === mx ? fontB : fontN;
      }
    }
    callCols.forEach(function (g) { put(g, true); });
    putCols.forEach(function (g) { put(g, false); });
    if (showDelta) {
      if (dval(cell(rowIdx, dCallCol), r.dC, v.rkC[ri], dcMax)) anyStar = true;
      if (dval(cell(rowIdx, dPutCol), r.dP, v.rkP[ri], dpMax)) anyStar = true;
    }
    ws.getRow(rowIdx).height = anyStar ? 32 : 22;
  });
  ws.getRow(rTitle).height = 25;
  for (var cw = startCol; cw <= endCol; cw++) ws.getColumn(cw).width = cw === strikeCol ? 12 : 13;
  return endCol;
}

/** يلغي وضع «المجموع ككل» ويطفئ زره (يُستدعى من بقية التبويبات) */
function clearTotMode() {
  state.totMode = false;
  var tb = $("#totTabBtn");
  if (tb) tb.classList.remove("active");
}

/** يضيف تبويب «المجموع ككل» بجانب «جدول الأيام» — فقط إن كان رابط النسخة المخفية الثانية مفتوحًا */
function injectTotalTabIfUnlocked() {
  if (!isTotalUnlocked() || $("#totTabBtn")) return;
  var tw = $("#tawafuqBtn");
  if (!tw || !tw.parentNode) return;
  var btn = document.createElement("button");
  btn.id = "totTabBtn";
  btn.type = "button";
  btn.className = "series-btn tawafuq-btn tot-tab-btn";
  btn.title = "مجموع أوبنات جدول الأيام (ALL) في كل يوم تحديث — مع زر Δ للتزايد وترتيبه 1-4";
  btn.textContent = "المجموع ككل";
  btn.style.setProperty("border-bottom", "none", "important");
  btn.style.setProperty("text-decoration", "none", "important");
  btn.style.setProperty("cursor", "pointer", "important");
  btn.style.setProperty("background", "transparent", "important");
  tw.insertAdjacentElement("afterend", btn);
  btn.onclick = function () {
    state.totMode = !state.totMode;
    if (state.totMode) {
      state.seriesMode = false;
      state.tawafuqMode = false;
      state.x3Mode = false;
      ["#seriesBtn", "#tawafuqBtn", "#x3Btn"].forEach(function (q) {
        var b = $(q);
        if (b) b.classList.remove("active");
      });
      if (!state.days || state.days === "ALL") {
        state.days = "5";
        renderChips("#daysRow", ["2", "3", "5", "10", "ALL"], "days");
      }
    }
    btn.classList.toggle("active", !!state.totMode);
    renderTable();
  };
}

function deltaForExpStrike(data, exp, strike, side) {
  if (!data || !exp) return null;
  var view = null;
  try { view = getViewRowsFor(data, exp, "ALL", "ALL"); } catch (e) { return null; }
  if (!view || !view.pullDates || view.pullDates.length < 2) return null;
  var row = null;
  for (var i = 0; i < view.rows.length; i++) {
    if (Number(view.rows[i].strike) === Number(strike)) { row = view.rows[i]; break; }
  }
  if (!row) return null;
  var lastI = view.pullDates.length - 1;
  var arr = side === "put" ? row.puts : row.calls;
  return positiveDelta(arr[lastI] || 0, arr[lastI - 1] || 0);
}

function sumSigmaAcrossExps(data, strike, side, expList) {
  if (!data || !expList || !expList.length) return null;
  var sum = 0, any = false;
  for (var i = 0; i < expList.length; i++) {
    var d = deltaForExpStrike(data, expList[i], strike, side);
    if (d != null) { sum += d; any = true; }
  }
  return any ? sum : null;
}

function ensureSigmaModal() {
  if ($("#sigmaModal")) return;
  var div = document.createElement("div");
  div.id = "sigmaModal";
  div.className = "map-modal hidden";
  div.setAttribute("role", "dialog");
  div.setAttribute("aria-modal", "true");
  div.innerHTML =
    '<div class="map-panel export-panel">' +
    '<div class="map-head"><div><h3>ΣΔ · مجموع التزايد</h3></div>' +
    '<button id="sigmaClose" class="btn" type="button">إغلاق</button></div>' +
    '<div id="sigmaBody" class="map-body export-body"></div></div>';
  document.body.appendChild(div);
  div.addEventListener("click", function (e) {
    if (e.target.id === "sigmaModal") closeSigmaDialog();
  });
  setTimeout(function () {
    var cl = $("#sigmaClose");
    if (cl) cl.onclick = function () { closeSigmaDialog(); };
  }, 0);
}

function closeSigmaDialog() {
  var modal = $("#sigmaModal");
  if (modal) modal.classList.add("hidden");
}

function openSigmaDialog() {
  if (!isSigmaUnlocked()) return;
  var data = state.cache[state.ticker];
  if (!data) { setStatus("لا بيانات — اختر مؤشرًا أولًا", "err"); return; }
  ensureSigmaModal();
  var modal = $("#sigmaModal");
  var body = $("#sigmaBody");
  if (!modal || !body) return;
  var allExps = Object.keys(data.by_expiration || {}).sort();
  var exps = typeof futureExpirations === "function" ? futureExpirations(allExps) : allExps;
  if (!exps.length) { setStatus("لا تواريخ انتهاء من اليوم فصاعدًا", "err"); return; }
  var groups = {}, order = [];
  exps.forEach(function (exp) {
    var meta = formatExpExportChip(exp);
    if (!groups[meta.monthKey]) {
      groups[meta.monthKey] = { label: meta.monthLabel, items: [] };
      order.push(meta.monthKey);
    }
    groups[meta.monthKey].items.push({ exp: exp, meta: meta });
  });
  var selected = {};
  (state.sigmaExps || []).forEach(function (e) { selected[e] = true; });
  if (!(state.sigmaExps || []).length && state.expiration && exps.indexOf(state.expiration) >= 0) {
    selected[state.expiration] = true;
  }
  var html = '<p class="map-sub" style="text-align:center;margin:0 0 10px">اختر تاريخًا</p>';
  html += '<div class="exp-month-list">';
  order.forEach(function (key) {
    var g = groups[key];
    html += '<div class="exp-month"><div class="exp-month-title">' + (g.label || key) + "</div>";
    html += '<div class="exp-month-dates">';
    html += '<button type="button" class="exp-date-chip" data-sigma-month-all="' + key + '"><span class="d">الكل</span><span class="s">' + g.items.length + " يوم</span></button>";
    g.items.forEach(function (it) {
      html +=
        '<button type="button" class="exp-date-chip' + (selected[it.exp] ? " on" : "") +
        '" data-sigma-exp="' + it.exp + '"><span class="d">' + it.meta.day +
        (it.meta.monShort ? " " + it.meta.monShort : "") +
        '</span><span class="s">' + it.meta.sub + "</span></button>";
    });
    html += "</div></div>";
  });
  html += "</div>";
  html += '<div class="exp-unified-bar">';
  html += '<button type="button" class="chip" id="sigmaSelectAll">تحديد الكل</button>';
  html += '<button type="button" class="btn btn-teal" id="sigmaApplyBtn">تطبيق</button>';
  html += "</div><p id=\"sigmaStatus\" class=\"exp-status\"></p>";
  body.innerHTML = html;
  modal.classList.remove("hidden");

  function selectedExpsFromDom() {
    var out = [];
    body.querySelectorAll(".exp-date-chip.on[data-sigma-exp]").forEach(function (c) {
      out.push(c.getAttribute("data-sigma-exp"));
    });
    return out.sort();
  }
  body.querySelectorAll("[data-sigma-exp]").forEach(function (btn) {
    btn.onclick = function () { btn.classList.toggle("on"); };
  });
  body.querySelectorAll("[data-sigma-month-all]").forEach(function (btn) {
    btn.onclick = function () {
      var monthBox = btn.closest(".exp-month");
      if (!monthBox) return;
      var chips = monthBox.querySelectorAll("[data-sigma-exp]");
      var allOn = Array.prototype.every.call(chips, function (c) { return c.classList.contains("on"); });
      chips.forEach(function (c) { c.classList.toggle("on", !allOn); });
    };
  });
  var selAll = $("#sigmaSelectAll");
  if (selAll) {
    selAll.onclick = function () {
      var chips = body.querySelectorAll("[data-sigma-exp]");
      var allOn = Array.prototype.every.call(chips, function (c) { return c.classList.contains("on"); });
      chips.forEach(function (c) { c.classList.toggle("on", !allOn); });
    };
  }
  var apply = $("#sigmaApplyBtn");
  if (apply) {
    apply.onclick = function () {
      var list = selectedExpsFromDom();
      if (!list.length) {
        var st = $("#sigmaStatus");
        if (st) st.textContent = "اختري تاريخ انتهاء واحد على الأقل";
        return;
      }
      state.sigmaExps = list;
      state.showSigma = true;
      var sb = $("#sigmaBtn");
      if (sb) sb.classList.add("active");
      closeSigmaDialog();
      renderTable();
    };
  }
}


/* ===== توافق الأعلى تزايدًا (Put = Call على نفس الـ strike) — للمخفي فقط ===== */
function topDeltaCoincidence(data, exp) {
  var view = null;
  try { view = getViewRowsFor(data, exp, "ALL", state.strikes); /* نفس نطاق السترايك في الجدول حتى يطابق ترتيب (1) */ } catch (e) { return null; }
  if (!view || !view.pullDates || view.pullDates.length < 2) return null;
  var lastI = view.pullDates.length - 1, prevI = lastI - 1;
  var maxP = 0, maxC = 0;
  var ds = view.rows.map(function (r) {
    var dp = positiveDelta(r.puts[lastI], r.puts[prevI]);
    var dc = positiveDelta(r.calls[lastI], r.calls[prevI]);
    if (dp != null && dp > maxP) maxP = dp;
    if (dc != null && dc > maxC) maxC = dc;
    return { strike: r.strike, dp: dp, dc: dc };
  });
  if (maxP <= 0 || maxC <= 0) return null;
  var hits = ds.filter(function (x) { return x.dp === maxP && x.dc === maxC; });
  if (!hits.length) return { hit: false };
  return { hit: true, strikes: hits.map(function (h) { return h.strike; }), put: maxP, call: maxC };
}

function ensureCoinModal() {
  if ($("#coinModal")) return;
  var div = document.createElement("div");
  div.id = "coinModal";
  div.className = "map-modal hidden";
  div.setAttribute("role", "dialog");
  div.setAttribute("aria-modal", "true");
  div.innerHTML =
    '<div class="map-panel export-panel">' +
    '<div class="map-head"><div><h3>توافق الأعلى تزايدًا</h3></div>' +
    '<button id="coinClose" class="btn" type="button">إغلاق</button></div>' +
    '<div id="coinBody" class="map-body export-body"></div></div>';
  document.body.appendChild(div);
  div.addEventListener("click", function (e) {
    if (e.target.id === "coinModal") closeCoinDialog();
  });
  setTimeout(function () {
    var cl = $("#coinClose");
    if (cl) cl.onclick = function () { closeCoinDialog(); };
  }, 0);
}

function closeCoinDialog() {
  var modal = $("#coinModal");
  if (modal) modal.classList.add("hidden");
}

function openCoinDialog() {
  if (!isSigmaUnlocked()) return;
  var data = state.cache[state.ticker];
  if (!data) { setStatus("لا بيانات — اختر مؤشرًا أولًا", "err"); return; }
  ensureCoinModal();
  var modal = $("#coinModal");
  var body = $("#coinBody");
  if (!modal || !body) return;
  var allExps = Object.keys(data.by_expiration || {}).sort();
  var exps = typeof futureExpirations === "function" ? futureExpirations(allExps) : allExps;
  if (!exps.length) { setStatus("لا تواريخ انتهاء من اليوم فصاعدًا", "err"); return; }
  var groups = {}, order = [], metaByExp = {};
  exps.forEach(function (exp) {
    var meta = formatExpExportChip(exp);
    metaByExp[exp] = meta;
    if (!groups[meta.monthKey]) {
      groups[meta.monthKey] = { label: meta.monthLabel, items: [] };
      order.push(meta.monthKey);
    }
    groups[meta.monthKey].items.push({ exp: exp, meta: meta });
  });
  var html = '<p class="map-sub" style="text-align:center;margin:0 0 10px">اختر تاريخًا</p>';
  html += '<div class="exp-month-list">';
  order.forEach(function (key) {
    var g = groups[key];
    html += '<div class="exp-month"><div class="exp-month-title">' + (g.label || key) + "</div>";
    html += '<div class="exp-month-dates">';
    html += '<button type="button" class="exp-date-chip" data-coin-month-all="' + key + '"><span class="d">الكل</span><span class="s">' + g.items.length + " يوم</span></button>";
    g.items.forEach(function (it) {
      html +=
        '<button type="button" class="exp-date-chip" data-coin-exp="' + it.exp + '"><span class="d">' +
        it.meta.day + (it.meta.monShort ? " " + it.meta.monShort : "") +
        '</span><span class="s">' + it.meta.sub + "</span></button>";
    });
    html += "</div></div>";
  });
  html += "</div>";
  html += '<div id="coinResults" class="coin-results"></div>';
  body.innerHTML = html;
  modal.classList.remove("hidden");

  function renderResults() {
    var host = $("#coinResults");
    if (!host) return;
    var on = [];
    body.querySelectorAll(".exp-date-chip.on[data-coin-exp]").forEach(function (c) {
      on.push(c.getAttribute("data-coin-exp"));
    });
    on.sort();
    if (!on.length) { host.innerHTML = ""; return; }
    var cards = "";
    on.forEach(function (exp) {
      var r = topDeltaCoincidence(data, exp);
      if (!(r && r.hit)) return;
      var m = metaByExp[exp];
      var label = m.day + (m.monShort ? " " + m.monShort : "");
      cards +=
        '<div class="coin-card"><div class="coin-date">' + label + '</div>' +
        '<div class="coin-strike">' + r.strikes.join(" · ") + '</div>' +
        '<div class="coin-vals"><span>Call +' + r.call.toLocaleString() + '</span>' +
        '<span>Put +' + r.put.toLocaleString() + '</span></div></div>';
    });
    host.innerHTML = cards
      ? '<div class="coin-grid">' + cards + "</div>"
      : '<div class="coin-none">لا توجد حالة</div>';
  }
  body.querySelectorAll("[data-coin-exp]").forEach(function (btn) {
    btn.onclick = function () { btn.classList.toggle("on"); renderResults(); };
  });
  body.querySelectorAll("[data-coin-month-all]").forEach(function (btn) {
    btn.onclick = function () {
      var monthBox = btn.closest(".exp-month");
      if (!monthBox) return;
      var chips = monthBox.querySelectorAll("[data-coin-exp]");
      var allOn = Array.prototype.every.call(chips, function (c) { return c.classList.contains("on"); });
      chips.forEach(function (c) { c.classList.toggle("on", !allOn); });
      renderResults();
    };
  });
}

function injectCoinButtonIfUnlocked() {
  if (!isSigmaUnlocked() || $("#coinBtn")) return;
  var anchor = $("#sigmaBtn") || $("#deltaBtn");
  if (!anchor || !anchor.parentNode) return;
  var btn = document.createElement("button");
  btn.id = "coinBtn";
  btn.type = "button";
  btn.className = "delta-btn sigma-btn coin-btn";
  btn.title = "توافق الأعلى تزايدًا";
  btn.setAttribute("aria-label", "توافق الأعلى تزايدًا");
  btn.innerHTML =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/></svg>';
  if (anchor.nextSibling) anchor.parentNode.insertBefore(btn, anchor.nextSibling);
  else anchor.parentNode.appendChild(btn);
  btn.onclick = function () { openCoinDialog(); };
}

function injectSigmaButtonIfUnlocked() {
  if (!isSigmaUnlocked()) return;
  if ($("#sigmaBtn")) {
    $("#sigmaBtn").classList.toggle("active", !!state.showSigma);
    injectCoinButtonIfUnlocked();
    return;
  }
  var delta = $("#deltaBtn");
  if (!delta || !delta.parentNode) return;
  var btn = document.createElement("button");
  btn.id = "sigmaBtn";
  btn.type = "button";
  btn.className = "delta-btn sigma-btn" + (state.showSigma ? " active" : "");
  btn.title = "مجموع التزايد";
  btn.textContent = "ΣΔ";
  if (delta.nextSibling) delta.parentNode.insertBefore(btn, delta.nextSibling);
  else delta.parentNode.appendChild(btn);
  btn.onclick = function () {
    if (state.showSigma) {
      state.showSigma = false;
      btn.classList.remove("active");
      renderTable();
      return;
    }
    openSigmaDialog();
  };
  injectCoinButtonIfUnlocked();
}


/* ===== مجموع الأوبن — جدول الأيام فقط (النسخة المخفية) ===== */
var OPENSUM_ICON =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true">' +
  '<line x1="6" y1="11" x2="6" y2="18"/><line x1="12" y1="5" x2="12" y2="18"/><line x1="18" y1="9" x2="18" y2="18"/></svg>';

/** هل مجموع الأوبن مفعّل الآن (نسخة مخفية + جدول الأيام + الزر مضغوط) */
function isOpenSumOn() {
  return !!(isSigmaUnlocked() && state.tawafuqMode && state.showOpenSum);
}

/** مجموع الأوبن في الجدول الأساسي (الانتهاء العادي) و«اليوم بالسابق» — النسخة المخفية الثانية (total) فقط */
function isOpenSumOnTbl() {
  return !!(isTotalUnlocked() && state.showOpenSum && !state.tawafuqMode && !state.totMode && !state.x3Mode);
}
var OS_HEAD_HTML = '<th class="opensum os-head" title="مجموع الأوبن">' + OPENSUM_ICON + "</th>";

/** مجموع رقم الأوبن فقط (بدون تزايد/سترايك) لكل صف على الأعمدة الظاهرة حاليًا — كول وبوت كلٌّ على حدة،
 *  ثم ترتيب 1-4 حسب الأكبر لكل جهة. يُحسب من الـ view الحالي فيتجدد مع تغيير Days. */
/** تمييز «المتزايد باستمرار» عند تفعيل زر المجموع — الحدود قابلة للتعديل من هنا */
var OS_UP_MIN_CELLS = 3;     // أقل عدد أيام غير صفرية
var OS_UP_MIN_OI = 100;      // أقل رقم أوبن في آخر يوم (يستبعد الأرقام الصغيرة مثل 1)
var OS_UP_MIN_GROWTH = 1.1;  // آخر رقم أكبر من أول رقم بـ 10% على الأقل (الثابت تمامًا لا يُميَّز)

/** arr من الأقدم للأحدث. true = لا نزول إطلاقًا من أول رقم غير صفري حتى آخر يوم (الثبات مسموح) */
function osRiseRun(arr, present) {
  var a = [], i;
  for (i = 0; i < (arr || []).length; i++) { if (present && present[i] === false) continue; a.push(arr[i] || 0); }
  var n = a.length, f = -1;
  for (i = 0; i < n; i++) { if (a[i] > 0) { f = i; break; } }
  if (f < 0 || n - f < OS_UP_MIN_CELLS) return false;
  for (i = f + 1; i < n; i++) { if (a[i] < a[i - 1]) return false; }
  return a[n - 1] >= OS_UP_MIN_OI && a[n - 1] >= a[f] * OS_UP_MIN_GROWTH;
}

function twOpenSums(rows) {
  function sumSide(arr, present) {
    var t = 0, any = false;
    for (var i = 0; i < (arr || []).length; i++) {
      var v = arr[i];
      if (present && present[i] === false) continue;
      if (v != null && v > 0) { t += v; any = true; }
    }
    return any ? t : null;
  }
  var call = rows.map(function (r) { return sumSide(r.calls, r.present); });
  var put = rows.map(function (r) { return sumSide(r.puts, r.present); });
  return {
    call: call, put: put, rkCall: rankMap(call), rkPut: rankMap(put),
    upCall: rows.map(function (r) { return osRiseRun(r.calls, r.present); }),
    upPut: rows.map(function (r) { return osRiseRun(r.puts, r.present); })
  };
}

/** يضيف/يخفي زر مجموع الأوبن: يظهر فقط داخل جدول الأيام وفي النسخة المخفية، بجانب زر التزايد Δ */
function syncOpenSumBtn() {
  var btn = $("#openSumBtn");
  var show = !!((isSigmaUnlocked() && state.tawafuqMode) || (isTotalUnlocked() && !state.totMode && !state.x3Mode));
  if (!show) {
    if (state.showOpenSum) state.showOpenSum = false; // يخرج من الوضع ← يرجع مخفيًا
    if (btn) btn.style.setProperty("display", "none", "important");
    return;
  }
  if (!btn) {
    var delta = $("#deltaBtn");
    if (!delta || !delta.parentNode) return;
    btn = document.createElement("button");
    btn.id = "openSumBtn";
    btn.type = "button";
    btn.className = "delta-btn opensum-btn";
    btn.title = "مجموع الأوبن";
    btn.setAttribute("aria-label", "مجموع الأوبن");
    btn.innerHTML = OPENSUM_ICON;
    if (delta.nextSibling) delta.parentNode.insertBefore(btn, delta.nextSibling);
    else delta.parentNode.appendChild(btn);
    btn.onclick = function () {
      state.showOpenSum = !state.showOpenSum;
      btn.classList.toggle("active", !!state.showOpenSum);
      btn.setAttribute("aria-pressed", state.showOpenSum ? "true" : "false");
      renderTable();
    };
  }
  btn.style.removeProperty("display");
  btn.classList.toggle("active", !!state.showOpenSum);
  btn.setAttribute("aria-pressed", state.showOpenSum ? "true" : "false");
}


function setStatus(msg, cls) {
  const el = $("#status");
  el.textContent = msg;
  el.className = "status " + (cls || "");
}

function applyTheme() {
  document.documentElement.setAttribute("data-theme", state.dark ? "dark" : "light");
  const sw = $("#themeSwitch");
  if (sw) sw.classList.toggle("on", state.dark);
  try { localStorage.setItem("oi-theme", state.dark ? "dark" : "light"); } catch (e) {}
}

function isIndexTicker(sym) {
  return INDEX_TICKERS.some(function (t) { return t.symbol === sym; });
}

function renderTickers() {
  const box = $("#tickers");
  if (!box) return;
  box.innerHTML = "";

  // بطاقات المؤشرات الخمسة فقط
  INDEX_TICKERS.forEach(function (t) {
    const el = document.createElement("div");
    el.className = "tcard" + (t.symbol === state.ticker ? " active" : "");
    el.innerHTML =
      '<div class="dot" style="background:' + t.color + '">' + t.symbol.slice(0, 3) + "</div>" +
      "<div><b>" + t.symbol + "</b><span>" + t.name + "</span></div>";
    el.onclick = function () {
      state.ticker = t.symbol;
    if (typeof injectSpx5kButton === "function") injectSpx5kButton();
    if (typeof syncSpx5kBtn === "function") syncSpx5kBtn();
      state.expiration = null;
      state.livePrice = null;
      state.sessionClose = null;
      if (typeof renderStocksDropdown === "function") renderStocksDropdown();
      renderTickers();
      refresh();
      refreshLivePrice();
    };
    box.appendChild(el);
  });

  renderStocksDropdown();
}

function renderStocksDropdown() {
  const host = $("#stocksRow");
  if (!host) return;
  const cur = typeof isIndexTicker === "function" && isIndexTicker(state.ticker) ? "" : state.ticker;
  var itemsHtml =
    '<button type="button" class="stocks-dd-item' + (!cur ? " active" : "") +
    '" data-value="" role="option">----</button>';
  STOCKS_TICKERS.forEach(function (t) {
    itemsHtml +=
      '<button type="button" class="stocks-dd-item' +
      (t.symbol === cur ? " active" : "") +
      '" data-value="' + t.symbol + '" role="option">' + t.symbol + "</button>";
  });
  // القطاعات: النسخة المخفية الثانية فقط (?unlock=oi-total-2026)
  if (typeof isTotalUnlocked === "function" && isTotalUnlocked()) {
    itemsHtml += '<div class="stocks-dd-sep" aria-hidden="true">SECTORS</div>';
    SECTORS_TICKERS.forEach(function (t) {
      itemsHtml +=
        '<button type="button" class="stocks-dd-item' +
        (t.symbol === cur ? " active" : "") +
        '" data-value="' + t.symbol + '" title="' + t.name + '" role="option">' + t.symbol + "</button>";
    });
  }
  host.innerHTML =
    '<label class="stocks-label">STOCKS</label>' +
    '<div class="stocks-dd" id="stocksDd">' +
    '<button type="button" class="stocks-dd-btn" id="stocksDdBtn" aria-haspopup="listbox">' +
    '<span id="stocksDdLabel">' + (cur || "----") + "</span></button>" +
    '<div class="stocks-dd-list" id="stocksDdList" role="listbox" hidden>' + itemsHtml + "</div></div>";
  var btn = $("#stocksDdBtn");
  var list = $("#stocksDdList");
  if (!btn || !list) return;
  btn.onclick = function (e) {
    e.preventDefault();
    e.stopPropagation();
    var wrap = document.getElementById("stocksDd");
    var isOpen = wrap && wrap.classList.contains("open");
    // أغلق قائمة التواريخ
    try {
      var eWrap = document.getElementById("expDropdown");
      var eBtn = document.getElementById("expDdBtn");
      var eList = document.getElementById("expDdList");
      if (eWrap) eWrap.classList.remove("open");
      if (eBtn) eBtn.classList.remove("open");
      if (eList) { eList.hidden = true; eList.setAttribute("hidden", ""); clearFixedDropdown(eList); }
    } catch (eE) {}
    if (isOpen) {
      if (wrap) wrap.classList.remove("open");
      btn.classList.remove("open");
      list.hidden = true;
      list.setAttribute("hidden", "");
        clearFixedDropdown(list);
      } else {
      if (wrap) wrap.classList.add("open");
      btn.classList.add("open");
      list.hidden = false;
      list.removeAttribute("hidden");
      placeFixedDropdown(btn, list);
    }
  };
  list.querySelectorAll(".stocks-dd-item").forEach(function (item) {
    item.onclick = function (e) {
      e.preventDefault();
      e.stopPropagation();
      var v = item.getAttribute("data-value") || "";
      list.hidden = true;
      list.setAttribute("hidden", "");
      btn.classList.remove("open");
      var sWrap = document.getElementById("stocksDd");
      if (sWrap) sWrap.classList.remove("open");
      clearFixedDropdown(list);
      if (!v) return;
      state.ticker = v;
      state.expiration = null;
      state.livePrice = null;
      state.sessionClose = null;
      var lab = $("#stocksDdLabel");
      if (lab) lab.textContent = v;
      renderTickers();
      refresh();
      if (typeof refreshLivePrice === "function") refreshLivePrice();
    };
  });
  if (!window.__stocksDdOutsideBound) {
    window.__stocksDdOutsideBound = true;
    document.addEventListener("click", function (e) {
      var listEl = $("#stocksDdList");
      var btnEl = $("#stocksDdBtn");
      var wrap = $("#stocksDd");
      if (!listEl || !btnEl) return;
      if (btnEl.contains(e.target) || listEl.contains(e.target)) return;
      if (wrap && wrap.contains(e.target)) return;
      listEl.hidden = true;
      listEl.setAttribute("hidden", "");
      btnEl.classList.remove("open");
      if (wrap) wrap.classList.remove("open");
      clearFixedDropdown(listEl);
    });
  }
}


function renderChips(rowId, options, key) {
  const row = $(rowId);
  row.innerHTML = "";
  options.forEach(function (opt) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip" + (state[key] === opt ? " active" : "");
    b.textContent = opt;
    b.onclick = function () {
      state[key] = opt;
      renderChips(rowId, options, key);
      renderTable();
    };
    row.appendChild(b);
  });
  if (key === "days" || key === "strikes") {
    var free = document.createElement("input");
    free.type = "number";
    free.min = "1";
    free.className = "days-free-input";
    free.placeholder = "+";
    free.title = key === "strikes" ? "عدد سترايكات مخصص (فوق وتحت الإغلاق)" : "عدد مخصص";
    free.setAttribute("aria-label", "عدد مخصص");
    free.setAttribute(
      "style",
      "width:32px!important;min-width:32px!important;max-width:32px!important;" +
        "height:32px!important;min-height:32px!important;max-height:32px!important;" +
        "padding:0!important;margin:0!important;flex:0 0 32px!important;" +
        "border-radius:8px!important;border:1px solid #2a3548!important;" +
        "background:#1a2332!important;color:#e2e8f0!important;" +
        "font-size:11px!important;font-weight:700!important;text-align:center!important;" +
        "box-sizing:border-box!important;-webkit-appearance:none!important;appearance:none!important;"
    );
    var known = options.map(String);
    var cur = String(state[key] || "");
    free.value = known.indexOf(cur) >= 0 ? "" : cur && cur !== "ALL" ? cur : "";
    // تطبيق فوري بدون إعادة بناء الحقل (حتى لا يفقد التركيز ويعمل التمرير/الأسهم متتابعًا)
    function applyFree(v) {
      state[key] = String(v);
      Array.prototype.forEach.call(row.querySelectorAll("button.chip"), function (b) {
        b.classList.toggle("active", b.textContent === state[key]);
      });
      renderTable();
    }
    free.addEventListener("input", function () {
      var v = parseInt(free.value, 10);
      if (isFinite(v) && v >= 1) applyFree(v);
    });
    free.addEventListener("change", function () {
      var v = parseInt(free.value, 10);
      if (isFinite(v) && v >= 1 && String(v) !== state[key]) applyFree(v);
    });
    free.addEventListener(
      "wheel",
      function (e) {
        e.preventDefault();
        var base = parseInt(free.value, 10);
        if (!isFinite(base)) {
          var sd = parseInt(state[key], 10);
          base = isFinite(sd) ? sd : (key === "strikes" ? 30 : 1);
        }
        var next = base + (e.deltaY < 0 ? 1 : -1);
        if (next < 1) next = 1;
        free.value = String(next);
        applyFree(next);
      },
      { passive: false }
    );
    free.addEventListener("keydown", function (e) {
      if (e.key === "Enter") free.blur();
    });
    row.appendChild(free);
  }
}


function trimLeadingZeroColumns(pullDates, rows) {
  if (!pullDates || !pullDates.length || !rows || !rows.length) {
    return { pullDates: pullDates || [], rows: rows || [] };
  }
  var n = pullDates.length, first = 0, found = false;
  for (var i = 0; i < n; i++) {
    for (var r = 0; r < rows.length; r++) {
      var c = rows[r].calls && rows[r].calls[i] != null ? rows[r].calls[i] : 0;
      var p = rows[r].puts && rows[r].puts[i] != null ? rows[r].puts[i] : 0;
      if (Number(c) > 0 || Number(p) > 0) { first = i; found = true; break; }
    }
    if (found) break;
  }
  if (!found) first = Math.max(0, n - 1);
  if (first === 0) return { pullDates: pullDates, rows: rows };
  return {
    pullDates: pullDates.slice(first),
    rows: rows.map(function (row) {
      return { strike: row.strike, calls: (row.calls || []).slice(first), puts: (row.puts || []).slice(first) };
    }),
  };
}
function getViewRows(data) {
  const block = data.by_expiration[state.expiration];
  if (!block) return null;
  var basePull = (block.pull_dates && block.pull_dates.length)
    ? block.pull_dates.slice()
    : (data.pull_dates || []).slice();
  if (
    String(state.ticker).toUpperCase() === "SPX" &&
    state.expiration &&
    typeof isThirdFridayExp === "function" &&
    isThirdFridayExp(state.expiration)
  ) {
    // من 17-8 فصاعدًا فقط — ما قبله مخفي؛ غدًا 18-8 يتراكم بجانب 17-8
    basePull = filterSpxMonthlyPullDates(basePull);
  }
  var fullDates = (block.pull_dates && block.pull_dates.length)
    ? block.pull_dates
    : (data.pull_dates || []);
  var idxFull = basePull.map(function (d) { return fullDates.indexOf(d); });
  var rowsAligned = (block.rows || []).map(function (r) {
    return {
      strike: r.strike,
      calls: idxFull.map(function (i) { return i >= 0 ? (r.calls[i] || 0) : 0; }),
      puts: idxFull.map(function (i) { return i >= 0 ? (r.puts[i] || 0) : 0; }),
    };
  });
  var trimmed = trimLeadingZeroColumns(basePull, rowsAligned);
  basePull = trimmed.pullDates;
  rowsAligned = trimmed.rows;
  var pullDates = lastN(basePull, state.days);
  if (!pullDates.length) return null;
  const idx = pullDates.map(function (d) { return basePull.indexOf(d); });
  let rows = rowsAligned.map(function (r) {
    return {
      strike: r.strike,
      calls: idx.map(function (i) { return i >= 0 ? r.calls[i] : 0; }),
      puts: idx.map(function (i) { return i >= 0 ? r.puts[i] : 0; }),
    };
  });
  rows = filterStrikes(rows, data.close, state.strikes);
  return { pullDates: pullDates, rows: rows, close: data.close };
}

async function refresh() {
  setStatus("جاري التحميل...");
  try {
    const data = await loadTicker(state.ticker);
    const exps = filterTickerExpirations(state.ticker, data.expirations || []);
    try {
      fillExpDropdown(exps);
    } catch (eFill) {
      // احتياط: تعبئة select العادي إن فشلت القائمة المخصّصة
      var sel = $("#expSelect");
      if (sel) {
        sel.innerHTML = "";
        (exps || []).forEach(function (exp) {
          var o = document.createElement("option");
          o.value = exp;
          o.textContent = exp;
          sel.appendChild(o);
        });
        if (!state.expiration || exps.indexOf(state.expiration) < 0) {
          state.expiration = exps[0] || null;
        }
        try { sel.value = state.expiration || ""; } catch (e2) {}
      }
    }
    var up = $("#updatedAt");
    if (up) {
      var ts = data.data_captured_at || data.updated_at;
      up.textContent = ts
        ? "آخر تحديث: " + formatUpdatedAt(ts)
        : "لا يوجد تحديث بعد — شغّل Actions أولاً";
    }
    renderTable();
    setStatus("جاهز", "ok");
    // حدّث إغلاق آخر جلسة مكتملة من Yahoo (لا يعتمد على JSON القديم)
    var tkSC = state.ticker;
    fetchSessionClose(tkSC).then(function (px) {
      if (px != null) {
        if (state.cache[tkSC]) state.cache[tkSC].close = px;
        if (state.ticker === tkSC) {
          state.sessionClose = px;
          state.sessionCloseTicker = tkSC;
          renderTable();
        }
      }
    });
  } catch (e) {
    setStatus(String(e.message || e), "err");
    var host = $("#tableHost");
    if (host) host.innerHTML = '<p class="status err">' + (e.message || e) + "</p>";
  }
}

/* ===== تسريع الجداول الكبيرة (عدد الخلايا = صفوف × أعمدة) =====
   الوقت يتناسب مع عدد الخلايا (بناء النص + تحليل HTML + التخطيط + الرسم). عندما يتجاوز عدد الخلايا OI_WIN_TRIGGER
   يُبنى ويُرسم أولًا نطاق حول سطر الإغلاق (يتسع تلقائيًا حتى ≈ OI_WIN_CELLS خلية، بين OI_WIN_MIN_HALF و OI_WIN_MAX_HALF صفًا
   في كل جهة) مع سطر «إظهار كل السترايكات» في الأعلى والأسفل. الضغط عليه يعرض الجدول كاملًا بلا فقد بيانات (مطابق للأصل حرفيًا)،
   وتصدير Excel لا يتأثر لأنه يقرأ من البيانات لا من الصفحة. الجداول الأصغر لا تتغير إطلاقًا.
   لتعطيل الميزة كليًا: اجعل OI_WIN_TRIGGER رقمًا ضخمًا (مثل 1e9). */
var OI_WIN_TRIGGER = 8000, OI_WIN_CELLS = 5000, OI_WIN_MIN_HALF = 25, OI_WIN_MAX_HALF = 90;

/** نفس معادلة عدد أعمدة greenBarRow (= عدد خلايا الصف) */
function oiBarCols(canDelta, n, canSigma, canSum) {
  var extra = (canDelta ? 1 : 0) + (canSigma ? 1 : 0) + (typeof canSum === "number" ? canSum : canSum ? 1 : 0);
  return n * 2 + 1 + extra * 2;
}

function oiWinKeyCheck(host) {
  var key = [state.ticker, state.expiration, state.days, state.strikes, state.totMode ? 1 : 0, state.tawafuqMode ? 1 : 0, state.seriesMode ? 1 : 0, state.x3Mode ? 1 : 0].join("|");
  if (host.__oiWinKey !== key) { host.__oiWinKey = key; host.__oiWinFull = false; host.__oiExU = 0; host.__oiExD = 0; }
}

/** خطة النطاق: null = ارسم كل الصفوف كما كان؛ وإلا {from,to,n,cols} (فهارس الصفوف المرسومة [from,to)) */
function oiWinPlan(host, rows, close, cols) {
  try {
    oiWinKeyCheck(host);
    if (host.__oiWinFull || close == null || !rows) return null;
    var n = rows.length;
    if (n * cols <= OI_WIN_TRIGGER) return null;
    var half = Math.max(OI_WIN_MIN_HALF, Math.min(OI_WIN_MAX_HALF, Math.floor(OI_WIN_CELLS / cols / 2)));
    var bar = n, i;
    for (i = 0; i < n; i++) { if (rows[i].strike > close) { bar = i; break; } }
    var from = Math.max(0, bar - half - (host.__oiExU || 0)), to = Math.min(n, bar + half + (host.__oiExD || 0));
    if (from <= 5 && n - to <= 5) return null;
    return { from: from, to: to, n: n, cols: cols };
  } catch (e) { return null; }
}

function oiMoreRowHtml(cols, cnt, arrow) {
  var dir = arrow === "\u25B2" ? "up" : "down";
  return '<tr class="oi-more" data-dir="' + dir + '"><td colspan="' + cols + '" style="padding:2px 0;border:0;background:transparent;text-align:left"><button type="button" class="oi-more-btn" ' +
    'style="position:sticky;left:8px;display:block;width:min(460px,calc(100vw - 56px));padding:5px 10px;background:transparent;color:inherit;border:1px dashed currentColor;border-radius:6px;opacity:.8;cursor:pointer;font:inherit;font-size:12px;text-align:center">' +
    arrow + " " + cnt + " سترايك إضافي — يظهر تلقائيًا عند التمرير (أو اضغط للعرض الكامل)</button></td></tr>";
}

/** أقرب حاوية تمرير أفقي للجدول (لحفظ موضعها عند إعادة الرسم) */
function oiHScroller(host) {
  var el = host.querySelector("table");
  while (el && el !== host.parentNode) {
    try {
      var ox = getComputedStyle(el).overflowX;
      if ((ox === "auto" || ox === "scroll") && el.scrollWidth > el.clientWidth + 1) return el;
    } catch (e) {}
    el = el.parentNode;
  }
  return null;
}

/** تمرير تلقائي: عند اقتراب سطر «إضافي» من الشاشة (بتمرير عمودي فقط) يُوسَّع النطاق في تلك الجهة دون أي ضغط */
(function () {
  var busy = false, pend = false;
  function check() {
    pend = false;
    if (busy) return;
    var host = document.getElementById("tableHost");
    if (!host || host.__oiWinFull) return;
    var rows = host.querySelectorAll("tr.oi-more"), i, vh = window.innerHeight || 800;
    for (i = 0; i < rows.length; i++) {
      var r = rows[i].getBoundingClientRect();
      if (r.bottom > -250 && r.top < vh + 250) {
        busy = true;
        var up = rows[i].getAttribute("data-dir") === "up", step = 50;
        var b0 = host.querySelector(".close-bar"), y0 = b0 ? b0.getBoundingClientRect().top : null;
        var hs = oiHScroller(host), sl = hs ? hs.scrollLeft : 0;
        if (up) host.__oiExU = (host.__oiExU || 0) + step; else host.__oiExD = (host.__oiExD || 0) + step;
        try { renderTable(); } catch (e) {}
        try { var h2 = oiHScroller(host); if (h2 && sl) h2.scrollLeft = sl; } catch (e1) {}
        try { var b1 = host.querySelector(".close-bar"); if (y0 != null && b1) window.scrollBy(0, b1.getBoundingClientRect().top - y0); } catch (e2) {}
        setTimeout(function () { busy = false; }, 500);
        return;
      }
    }
  }
  document.addEventListener("scroll", function (ev) {
    /* التمرير الأفقي (تحريك الجدول يمينًا/يسارًا) لا يُطلق أي تحميل: نتجاهل الحدث إن لم يتغير scrollTop */
    var t = ev.target === document ? (document.scrollingElement || document.documentElement) : ev.target;
    if (!t || t.scrollTop === undefined) return;
    if (t.__oiLastTop === undefined) t.__oiLastTop = 0;
    if (t.__oiLastTop === t.scrollTop) return;
    t.__oiLastTop = t.scrollTop;
    if (pend) return;
    pend = true;
    (window.requestAnimationFrame || setTimeout)(check);
  }, true);
})();

function oiBindMore(host) {
  var btns = host.querySelectorAll(".oi-more-btn"), i;
  for (i = 0; i < btns.length; i++) {
    btns[i].onclick = function () {
      var b0 = host.querySelector(".close-bar"), y0 = b0 ? b0.getBoundingClientRect().top : null;
      var hs = oiHScroller(host), sl = hs ? hs.scrollLeft : 0;
      host.__oiWinFull = true;
      renderTable();
      try { var h2 = oiHScroller(host); if (h2 && sl) h2.scrollLeft = sl; } catch (e1) {}
      try { var b1 = host.querySelector(".close-bar"); if (y0 != null && b1) window.scrollBy(0, b1.getBoundingClientRect().top - y0); } catch (e) {}
    };
  }
}

/** يضع HTML الجدول؛ للرسّامات التي لم تُقطع صفوفها أثناء البناء يقطع النص نفسه (احتياط) */
function oiSetHostHtml(host, html) {
  try {
    oiWinKeyCheck(host);
    if (html.indexOf('class="oi-more"') >= 0) { host.innerHTML = html; oiBindMore(host); return; }
    if (!host.__oiWinFull) {
      var a = html.indexOf("<tbody>"), z = html.lastIndexOf("</tbody>");
      if (a >= 0 && z > a) {
        var parts = html.slice(a + 7, z).split("</tr>");
        if (parts.length && !parts[parts.length - 1].trim()) parts.pop();
        var n = parts.length, bar = -1, i;
        for (i = 0; i < n; i++) { if (parts[i].indexOf('class="close-bar"') >= 0) { bar = i; break; } }
        var cm = bar >= 0 ? /colspan="(\d+)"/.exec(parts[bar]) : null;
        if (cm && n * Number(cm[1]) > OI_WIN_TRIGGER) {
          var cols = Number(cm[1]);
          var half = Math.max(OI_WIN_MIN_HALF, Math.min(OI_WIN_MAX_HALF, Math.floor(OI_WIN_CELLS / cols / 2)));
          var from = Math.max(0, bar - half - (host.__oiExU || 0)), to = Math.min(n, bar + half + 1 + (host.__oiExD || 0));
          if (from > 5 || n - to > 5) {
            var win = (from > 0 ? oiMoreRowHtml(cols, from, "\u25B2") : "") + parts.slice(from, to).join("</tr>") + "</tr>" + (to < n ? oiMoreRowHtml(cols, n - to, "\u25BC") : "");
            host.innerHTML = html.slice(0, a + 7) + win + html.slice(z);
            oiBindMore(host);
            return;
          }
        }
      }
    }
  } catch (eWin) {}
  host.innerHTML = html;
}

function greenBarRow(canDelta, n, close, canSigma, canSum) {
  var extra = (canDelta ? 1 : 0) + (canSigma ? 1 : 0) + (typeof canSum === "number" ? canSum : canSum ? 1 : 0);
  var cols = n * 2 + 1 + extra * 2;
  var label = close != null ? Number(close).toLocaleString(undefined, { maximumFractionDigits: 2 }) : "";
  return (
    '<tr class="close-bar"><td colspan="' +
    cols +
    '">الإغلاق ≈ ' +
    label +
    "</td></tr>"
  );
}


function arabicDayMonth(exp) {
  try {
    var parts = String(exp).split("-");
    if (parts.length < 3) return String(exp);
    var d = parseInt(parts[2], 10);
    var m = parseInt(parts[1], 10);
    var months = {
      1: "يناير", 2: "فبراير", 3: "مارس", 4: "أبريل", 5: "مايو", 6: "يونيو",
      7: "يوليو", 8: "أوغست", 9: "سبتمبر", 10: "أكتوبر", 11: "نوفمبر", 12: "ديسمبر",
    };
    return d + " " + (months[m] || parts[1]);
  } catch (e) {
    return String(exp);
  }
}

function x3PanelTitle(label, exp) {
  var dm = arabicDayMonth(exp);
  var lab = String(label || "").replace(/\d{4}-\d{2}-\d{2}/g, "").trim();
  if (/اليوم|يوم بعد|الأسبوع|OPX/i.test(lab)) return lab + " " + dm;
  return lab + " " + dm;
}

function renderOneMiniTable(data, expiration, label, opts) {
  opts = opts || {};
  var saved = {
    expiration: state.expiration,
    days: state.days,
    showDelta: state.showDelta,
  };
  state.expiration = expiration;
  state.days = "2";
  var view = getViewRows(data);
  state.expiration = saved.expiration;
  state.days = saved.days;
  state.showDelta = saved.showDelta;

  var title = x3PanelTitle(label, expiration);
  if (!view || !view.rows.length) {
    return (
      '<div class="x3-col' + (opts.active ? " active" : "") + '">' +
      '<div class="x3-col-h">' + title + "</div>" +
      '<p class="status" style="padding:12px">لا بيانات</p></div>'
    );
  }
  var pullDates = view.pullDates;
  var rows = view.rows;
  if (opts.sharedStrikes && opts.sharedStrikes.length) {
    var byS = {};
    rows.forEach(function (r) { byS[String(r.strike)] = r; });
    rows = opts.sharedStrikes.map(function (sk) {
      if (byS[String(sk)]) return byS[String(sk)];
      return {
        strike: sk,
        calls: pullDates.map(function () { return 0; }),
        puts: pullDates.map(function () { return 0; }),
      };
    });
  }
  var close = effectiveClose(data);
  var canDelta = state.showDelta && pullDates.length >= 2;
  var lastI = pullDates.length - 1;
  var prevI = pullDates.length - 2;

  var callMax = [], putMax = [];
  for (var i = 0; i < pullDates.length; i++) {
    var mc = 0, mp = 0;
    rows.forEach(function (r) {
      var cv = r.calls[i] || 0;
      var pv = r.puts[i] || 0;
      if (cv > mc) mc = cv;
      if (pv > mp) mp = pv;
    });
    callMax.push(mc);
    putMax.push(mp);
  }
  var deltaCallMax = 0, deltaPutMax = 0;
  if (canDelta) {
    rows.forEach(function (r) {
      var dc = positiveDelta(r.calls[lastI], r.calls[prevI]);
      var dp = positiveDelta(r.puts[lastI], r.puts[prevI]);
      if (dc != null && dc > deltaCallMax) deltaCallMax = dc;
      if (dp != null && dp > deltaPutMax) deltaPutMax = dp;
    });
  }

  var closeStrike = null;
  if (close != null && !isNaN(Number(close)) && rows.length) {
    var best = rows[0].strike, bestD = Math.abs(rows[0].strike - close);
    rows.forEach(function (r) {
      var d = Math.abs(r.strike - close);
      if (d < bestD) { bestD = d; best = r.strike; }
    });
    closeStrike = best;
  }

  var html =
    '<div class="x3-col' + (opts.active ? " active" : "") + '">' +
    '<div class="x3-col-h">' + title + "</div>" +
    '<div class="x3-table-wrap"><table class="oi x3-table"><thead>';
  var nColsX = pullDates.length;
  html += '<tr class="side-label-row">';
  if (canDelta) html += '<th class="delta side-pad"></th>';
  html += '<th class="side-label call-side" colspan="' + nColsX + '">CALL</th>';
  html += '<th class="strike side-mid"></th>';
  html += '<th class="side-label put-side" colspan="' + nColsX + '">PUT</th>';
  if (canDelta) html += '<th class="delta side-pad"></th>';
  html += "</tr><tr>";
  if (canDelta) html += '<th class="delta">Δ</th>';
  for (var hi = pullDates.length - 1; hi >= 0; hi--) {
    var f = formatPullDate(pullDates[hi]);
    html += "<th>" + f.top + '<br><span class="subh">' + f.sub + "</span></th>";
  }
  html += '<th class="strike">STRIKE</th>';
  for (var hj = 0; hj < pullDates.length; hj++) {
    var f2 = formatPullDate(pullDates[hj]);
    html += "<th>" + f2.top + '<br><span class="subh">' + f2.sub + "</span></th>";
  }
  if (canDelta) html += '<th class="delta">Δ</th>';
  html += "</tr></thead><tbody>";

  rows.forEach(function (r, ri) {
    var isCloseRow = closeStrike != null && Number(r.strike) === Number(closeStrike);
    /* ×3 نطاقات: بدون زيبرا وبدون itm/otm — التلوين بالنطاق فقط */
    var callCls = "";
    var putCls = "";
    var band = "";
    if (close != null && !isNaN(Number(close)) && !isCloseRow) {
      var dist = Math.abs(Number(r.strike) - Number(close));
      if (dist <= 3) band = " band-near";
      else if (dist <= 8) band = " band-mid";
      else band = " band-far";
    }
    html += '<tr class="' + (isCloseRow ? "close-bar" : "") + band + '">';
    if (canDelta) {
      var dc = positiveDelta(r.calls[lastI], r.calls[prevI]);
      var maxD = dc != null && deltaCallMax > 0 && dc === deltaCallMax ? " max-oi" : "";
      html += '<td class="delta' + maxD + '">' + (dc != null ? dc.toLocaleString() : "") + "</td>";
    }
    for (var ci = pullDates.length - 1; ci >= 0; ci--) {
      var cv = r.calls[ci] || 0;
      var maxC = callMax[ci] > 0 && cv === callMax[ci] ? " max-oi" : "";
      html += '<td class="' + callCls + maxC + '">' + cv.toLocaleString() + "</td>";
    }
    if (isCloseRow && close != null) {
      html +=
        '<td class="strike close-strike">' +
        Number(close).toLocaleString(undefined, { maximumFractionDigits: 2 }) +
        "</td>";
    } else {
      html += '<td class="strike">' + r.strike + "</td>";
    }
    for (var pi = 0; pi < pullDates.length; pi++) {
      var pv = r.puts[pi] || 0;
      var maxP = putMax[pi] > 0 && pv === putMax[pi] ? " max-oi" : "";
      html += '<td class="' + putCls + maxP + '">' + pv.toLocaleString() + "</td>";
    }
    if (canDelta) {
      var dp = positiveDelta(r.puts[lastI], r.puts[prevI]);
      var maxDp = dp != null && deltaPutMax > 0 && dp === deltaPutMax ? " max-oi" : "";
      html += '<td class="delta' + maxDp + '">' + (dp != null ? dp.toLocaleString() : "") + "</td>";
    }
    html += "</tr>";
  });
  html += "</tbody></table></div></div>";
  return html;
}

function renderX3() {
  var data = state.cache[state.ticker];
  var host = $("#tableHost");
  if (!data) {
    host.innerHTML = '<p class="status">لا بيانات</p>';
    return;
  }
  var exps = filterTickerExpirations(state.ticker, data.expirations || []);
  var targets = pickX3Targets(exps, data);
  if (!targets.length) {
    host.innerHTML = '<p class="status">لا تواريخ لوضع ×3</p>';
    return;
  }
  var tl = '<div class="x3-timeline">';
  targets.forEach(function (t, i) {
    if (i > 0) tl += '<div class="x3-line"></div>';
    tl +=
      '<div class="x3-node">' +
      '<div class="x3-dot' + (i === 0 ? " on" : "") + '"></div>' +
      '<div class="x3-lab">' + x3PanelTitle(t.label, t.exp) + "</div>" +
      "</div>";
  });
  tl += "</div>";
  var cols = '<div class="x3-cols">';
  var sharedStrikes = null;
  try {
    var t0 = targets[0];
    if (t0) {
      var savedExp = state.expiration, savedDays = state.days;
      state.expiration = t0.exp;
      state.days = "2";
      var masterView = getViewRows(data);
      state.expiration = savedExp;
      state.days = savedDays;
      if (masterView && masterView.rows && masterView.rows.length) {
        sharedStrikes = masterView.rows.map(function (r) { return r.strike; });
      }
    }
  } catch (e0) {}
  targets.forEach(function (t, i) {
    cols += renderOneMiniTable(data, t.exp, t.label, {
      active: i === 0,
      sharedStrikes: sharedStrikes,
    });
  });
  cols += "</div>";
  host.innerHTML = '<div class="x3-board' + (state.showDelta ? ' with-delta' : '') + '">' + tl + cols + "</div>";
}




/** تحويل انتهاء ISO → مفتاح سحب d-m مثل 25-8 */
function expToPullDateLabel(exp) {
  try {
    var p = String(exp).split("-");
    if (p.length < 3) return null;
    return parseInt(p[2], 10) + "-" + parseInt(p[1], 10);
  } catch (e) {
    return null;
  }
}

function expSortKey(exp) {
  try {
    return new Date(String(exp) + "T12:00:00").getTime();
  } catch (e) {
    return 0;
  }
}

/** مفتاح سحب d-m + سنة → ISO انتهاء YYYY-MM-DD */
function pullLabelToExpIso(label, year) {
  try {
    var parts = String(label).split("-").map(Number);
    var day = parts[0], month = parts[1];
    if (!day || !month) return null;
    var y = year || new Date().getFullYear();
    return (
      y +
      "-" +
      String(month).padStart(2, "0") +
      "-" +
      String(day).padStart(2, "0")
    );
  } catch (e) {
    return null;
  }
}

function findExpBlockForPullDay(data, pullLabel, yearHint) {
  var y = yearHint || new Date().getFullYear();
  var tries = [y, y - 1, y + 1];
  for (var i = 0; i < tries.length; i++) {
    var exp = pullLabelToExpIso(pullLabel, tries[i]);
    if (exp && data.by_expiration && data.by_expiration[exp]) {
      return { exp: exp, block: data.by_expiration[exp] };
    }
  }
  return null;
}

/**
 * جدول «اليوم بالسابق»:
 * الأعمدة = أيام السحب الفعلية (10-8، 11-8، … 25-8).
 * كل عمود يأخذ أرقام عقد الانتهاء الذي ينتهي في نفس ذلك اليوم (0DTE لذلك اليوم).
 * مثال: عمود 25-8 ← انتهاء 2026-08-25 | عمود 26-8 ← انتهاء 2026-08-26
 * لا يُدرج يناير/يونيو البعيدة لأنها ليست أيام سحب في السلسلة.
 */
function getSeriesPrevDayView(data) {
  if (!data || !data.by_expiration) return null;

  var pulls = (data.pull_dates || []).slice();
  if (!pulls.length) {
    // احتياط: اجمع أيام السحب من كل الانتهاءات
    var seen = {};
    Object.keys(data.by_expiration).forEach(function (exp) {
      var bp = data.by_expiration[exp].pull_dates || [];
      bp.forEach(function (pd) {
        seen[pd] = true;
      });
    });
    pulls = Object.keys(seen);
  }
  if (!pulls.length) return null;

  pulls.sort(function (a, b) {
    return pullDateSortKey(a) - pullDateSortKey(b);
  });

  var session = dataSessionFromPull(data);
  var yearHint = session ? session.year : new Date().getFullYear();

  var columns = [];
  pulls.forEach(function (pd) {
    var found = findExpBlockForPullDay(data, pd, yearHint);
    if (!found) return; // لا عقد ينتهي في هذا اليوم ضمن البيانات
    var block = found.block;
    var exp = found.exp;
    if (!block.rows || !block.rows.length) return;

    var bpulls =
      block.pull_dates && block.pull_dates.length
        ? block.pull_dates
        : data.pull_dates || [];
    var idx = bpulls.indexOf(pd);
    // نفس يوم السحب إن وُجد؛ وإلا آخر سحب لهذا الانتهاء
    if (idx < 0) idx = bpulls.length - 1;
    if (idx < 0) return;

    var strikeMap = {};
    (block.rows || []).forEach(function (r) {
      var c = (r.calls && r.calls[idx]) || 0;
      var p = (r.puts && r.puts[idx]) || 0;
      strikeMap[String(r.strike)] = { c: c, p: p, strike: r.strike };
    });
    columns.push({ exp: exp, label: pd, strikeMap: strikeMap });
  });

  if (!columns.length) return null;

  // Days: آخر N أيام سحب (آخرها = اليوم الحالي في البيانات، مثل 25-8)
  columns = lastN(columns, state.days);
  var pullDates = columns.map(function (c) {
    return c.label;
  });

  var strikeSet = {};
  columns.forEach(function (col) {
    Object.keys(col.strikeMap).forEach(function (k) {
      strikeSet[k] = col.strikeMap[k].strike;
    });
  });
  var strikes = Object.keys(strikeSet)
    .map(Number)
    .sort(function (a, b) {
      return a - b;
    });

  var rows = strikes.map(function (s) {
    var key = String(s);
    return {
      strike: s,
      calls: columns.map(function (col) {
        var m = col.strikeMap[key];
        return m ? m.c : 0;
      }),
      puts: columns.map(function (col) {
        var m = col.strikeMap[key];
        return m ? m.p : 0;
      }),
    };
  });

  var closePx =
    data.close != null
      ? data.close
      : typeof effectiveClose === "function"
        ? effectiveClose(data)
        : null;
  rows = filterStrikes(rows, closePx, state.strikes);
  return {
    pullDates: pullDates,
    rows: rows,
    close: closePx,
    seriesExps: columns.map(function (c) {
      return c.exp;
    }),
  };
}

/** جدول «اليوم بالسابق»: أعمدة = تواريخ انتهاء يومية متتالية (25 ثم 26 ثم…) وليس أيام سحب لنفس الانتهاء */
/** ألوان أعمدة «اليوم بالسابق» — متسلسلة بدون تناظر كول/بوت */
function seriesColClass(pos, totalCols) {
  var tones = ["sc-a", "sc-b", "sc-c", "sc-d", "sc-e", "sc-f", "sc-g"];
  if (!totalCols || totalCols < 1) return tones[0];
  var p = Math.max(0, Math.min(totalCols - 1, pos | 0));
  return tones[p % tones.length];
}

function renderSeriesTable() {
  const data = state.cache[state.ticker];
  const host = $("#tableHost");
  if (!data) {
    host.innerHTML = '<p class="status">لا بيانات</p>';
    return;
  }
  const view = getSeriesPrevDayView(data);
  if (!view || !view.pullDates.length) {
    host.innerHTML =
      '<p class="status">لا تواريخ انتهاء يومية متاحة للمقارنة بعد</p>';
    return;
  }
  const pullDates = view.pullDates;
  const rows = view.rows;
  const close = view.close != null ? view.close : effectiveClose(data);
  const canDelta = state.showDelta && pullDates.length >= 2;
  const lastI = pullDates.length - 1;
  const prevI = pullDates.length - 2;
  const canSum = isOpenSumOnTbl();
  const osm = canSum ? twOpenSums(rows) : null;
  const canGrow = isGrowthOnTbl();
  const grw = canGrow ? { call: rows.map(function (r) { return twGrowthNet(r.calls, r.present); }), put: rows.map(function (r) { return twGrowthNet(r.puts, r.present); }) } : null;
  if (grw) { grw.rkCall = rankMap(grw.call); grw.rkPut = rankMap(grw.put); }

  let html =
    '<div class="table-title">' +
    "<div>" +
    state.ticker +
    " | اليوم بالسابق</div>";
  if (close != null) {
    const liveTag = state.livePrice != null ? " · مباشر" : "";
    html +=
      '<div class="close-pill">الإغلاق: ' +
      Number(close).toLocaleString(undefined, { maximumFractionDigits: 2 }) +
      liveTag +
      "</div>";
  }
  html += '</div><div class="table-scroll series-wrap"><table class="oi series-oi" style="width:auto;max-width:none"><thead>';
  var nCols = pullDates.length;
  var totalSideCols = nCols * 2;
  // صف CALL | PUT
  html += '<tr class="side-label-row">';
  if (canDelta) html += '<th class="delta side-pad"></th>';
  html += '<th class="side-label call-side" colspan="' + (nCols + (canSum ? 1 : 0) + (canGrow ? 1 : 0)) + '">CALL</th>';
  html += '<th class="strike side-mid"></th>';
  html += '<th class="side-label put-side" colspan="' + (nCols + (canSum ? 1 : 0) + (canGrow ? 1 : 0)) + '">PUT</th>';
  if (canDelta) html += '<th class="delta side-pad"></th>';
  html += "</tr><tr>";
  var colPos = 0;
  if (canDelta) html += '<th class="delta">Δ</th>';
  if (canSum) html += OS_HEAD_HTML;
  if (canGrow) html += GR_HEAD_HTML;
  for (let i = nCols - 1; i >= 0; i--) {
    const f = formatPullDate(pullDates[i]);
    const sc = seriesColClass(colPos++, totalSideCols);
    html += '<th class="' + sc + '">' + f.top + '<br><span class="subh">' + f.sub + "</span></th>";
  }
  html += '<th class="strike">STRIKE</th>';
  for (let j = 0; j < nCols; j++) {
    const f = formatPullDate(pullDates[j]);
    const sc = seriesColClass(colPos++, totalSideCols);
    html += '<th class="' + sc + '">' + f.top + '<br><span class="subh">' + f.sub + "</span></th>";
  }
  if (canGrow) html += GR_HEAD_HTML;
  if (canSum) html += OS_HEAD_HTML;
  if (canDelta) html += '<th class="delta">Δ</th>';
  html += "</tr></thead><tbody>";

  const callMax = [];
  const putMax = [];
  for (let i = 0; i < pullDates.length; i++) {
    let mc = 0, mp = 0;
    rows.forEach(function (r) {
      const cv = r.calls[i] || 0;
      const pv = r.puts[i] || 0;
      if (cv > mc) mc = cv;
      if (pv > mp) mp = pv;
    });
    callMax.push(mc);
    putMax.push(mp);
  }
  let deltaCallMax = 0, deltaPutMax = 0;
  if (canDelta) {
    rows.forEach(function (r) {
      const dc = positiveDelta(r.calls[lastI], r.calls[prevI]);
      const dp = positiveDelta(r.puts[lastI], r.puts[prevI]);
      if (dc != null && dc > deltaCallMax) deltaCallMax = dc;
      if (dp != null && dp > deltaPutMax) deltaPutMax = dp;
    });
  }

  // ترتيب التزايد 1-4 لكل جهة
  const rkDCs = rankMap(rows.map(function (r) { return canDelta ? positiveDelta(r.calls[lastI], r.calls[prevI]) : null; }));
  const rkDPs = rankMap(rows.map(function (r) { return canDelta ? positiveDelta(r.puts[lastI], r.puts[prevI]) : null; }));

  let barDone = false;
  const __w = oiWinPlan(host, rows, close, oiBarCols(canDelta, pullDates.length, false, (canSum ? 1 : 0) + (canGrow ? 1 : 0)));
  rows.forEach(function (r, ri) {
    if (close != null && !barDone && r.strike > close) {
      if (typeof greenBarRow === "function") {
        html += greenBarRow(canDelta, pullDates.length, close, false,(canSum ? 1 : 0) + (canGrow ? 1 : 0));
      } else {
        html +=
          '<tr class="close-bar-row"><td colspan="99"><div class="close-bar-line">' +
          Number(close).toLocaleString(undefined, { maximumFractionDigits: 2 }) +
          "</div></td></tr>";
      }
      barDone = true;
    }
    if (__w) {
      if (ri === __w.from && __w.from > 0) html += oiMoreRowHtml(__w.cols, __w.from, "\u25B2");
      if (ri === __w.to && __w.to < __w.n) html += oiMoreRowHtml(__w.cols, __w.n - __w.to, "\u25BC");
      if (ri < __w.from || ri >= __w.to) return;
    }
    const zebra = ri % 2 === 1 ? " zebra" : "";
    const above = close != null && r.strike > close;
    const below = close != null && r.strike < close;
    const callCls =
      below || (close != null && r.strike === close) ? "itm" : "otm";
    const putCls =
      above || (close != null && r.strike === close) ? "itm" : "otm";

    html += '<tr class="' + zebra + '">';
    if (canDelta) {
      const d = positiveDelta(r.calls[lastI], r.calls[prevI]);
      const maxCls =
        d != null && deltaCallMax > 0 && d === deltaCallMax ? " max-oi" : "";
      html +=
        '<td class="delta' +
        maxCls +
        '">' +
        (d != null ? d.toLocaleString() + rankTag(rkDCs(d)) : "") +
        "</td>";
    }
    if (canSum) html += twOpenSumCell(osm.call[ri], osm.rkCall(osm.call[ri]), osm.upCall[ri]);
    if (canGrow) html += twGrowthCell(grw.call[ri], grw.rkCall(grw.call[ri]));
    var bodyPos = 0;
    for (let i = pullDates.length - 1; i >= 0; i--) {
      const cv = r.calls[i] || 0;
      const maxCls = callMax[i] > 0 && cv === callMax[i] ? " max-oi" : "";
      html +=
        '<td class="' +
        seriesColClass(bodyPos++, pullDates.length * 2) +
        maxCls +
        '">' +
        cv.toLocaleString() +
        "</td>";
    }
    html += '<td class="strike">' + r.strike + "</td>";
    for (let i = 0; i < pullDates.length; i++) {
      const pv = r.puts[i] || 0;
      const maxCls = putMax[i] > 0 && pv === putMax[i] ? " max-oi" : "";
      html +=
        '<td class="' +
        seriesColClass(bodyPos++, pullDates.length * 2) +
        maxCls +
        '">' +
        pv.toLocaleString() +
        "</td>";
    }
    if (canGrow) html += twGrowthCell(grw.put[ri], grw.rkPut(grw.put[ri]));
    if (canSum) html += twOpenSumCell(osm.put[ri], osm.rkPut(osm.put[ri]), osm.upPut[ri]);
    if (canDelta) {
      const d = positiveDelta(r.puts[lastI], r.puts[prevI]);
      const maxCls =
        d != null && deltaPutMax > 0 && d === deltaPutMax ? " max-oi" : "";
      html +=
        '<td class="delta' +
        maxCls +
        '">' +
        (d != null ? d.toLocaleString() + rankTag(rkDPs(d)) : "") +
        "</td>";
    }
    html += "</tr>";
  });
  if (close != null && !barDone && typeof greenBarRow === "function") {
    html += greenBarRow(canDelta, pullDates.length, close, false,(canSum ? 1 : 0) + (canGrow ? 1 : 0));
  }
  html += "</tbody></table></div>";
  oiSetHostHtml(host, html);
}


function isFridayExp(exp) {
  try {
    return new Date(String(exp) + "T12:00:00").getDay() === 5;
  } catch (e) {
    return false;
  }
}

/** انتهاء شهري = آخر يوم عمل (إثنين–جمعة) في الشهر، فإذا وافق جمعة يُعامل كشهري (أخضر) لا كجمعة */
function isMonthEndExp(exp) {
  try {
    var d = new Date(String(exp) + "T12:00:00");
    if (isNaN(d.getTime())) return false;
    var wd = d.getDay();
    if (wd === 0 || wd === 6) return false;
    var last = new Date(d.getFullYear(), d.getMonth() + 1, 0, 12, 0, 0);
    while (last.getDay() === 0 || last.getDay() === 6) last.setDate(last.getDate() - 1);
    return last.getDate() === d.getDate();
  } catch (e) {
    return false;
  }
}

function tawafuqColKind(exp) {
  if (typeof isThirdFridayExp === "function" && isThirdFridayExp(exp)) return "opx";
  if (isMonthEndExp(exp)) return "eom";
  if (isFridayExp(exp)) return "fri";
  return "";
}

function formatTawafuqHeader(exp) {
  try {
    var d = new Date(String(exp) + "T12:00:00");
    var kind = tawafuqColKind(exp);
    var mon = d.toLocaleString("en", { month: "short" });
    var wd = d.toLocaleString("en", { weekday: "short" });
    // مثل باقي الجداول: 5Oct — وتحته opx أو اسم اليوم
    var sub = kind === "opx" ? "opx" : wd;
    return {
      top: d.getDate() + mon,
      sub: sub,
      kind: kind,
    };
  } catch (e) {
    return { top: String(exp), sub: "", kind: "" };
  }
}

/** أحدث يوم سحب عام في البيانات → ISO للمقارنة */
function latestPullIso(data) {
  var pulls = (data && data.pull_dates) || [];
  if (!pulls.length) {
    var seen = {};
    Object.keys((data && data.by_expiration) || {}).forEach(function (exp) {
      ((data.by_expiration[exp].pull_dates) || []).forEach(function (pd) {
        seen[pd] = true;
      });
    });
    pulls = Object.keys(seen);
  }
  if (!pulls.length) return null;
  pulls = pulls.slice().sort(function (a, b) {
    return pullDateSortKey(a) - pullDateSortKey(b);
  });
  var last = pulls[pulls.length - 1];
  var session = typeof dataSessionFromPull === "function" ? dataSessionFromPull(data) : null;
  var y = session && session.year ? session.year : new Date().getFullYear();
  return pullLabelToExpIso(last, y);
}

/**
 * جدول الأيام: أعمدة = انتهاءات من تاريخ السحب الحالي فصاعداً.
 * القيمة = أوبن آخر سحب لكل انتهاء.
 * Δ = آخر سحب مقابل السحب السابق لنفس الانتهاء.
 */
function getTawafuqView(data, daysLimit, strikesLimit) {
  if (!data || !data.by_expiration) return null;
  if (strikesLimit == null) strikesLimit = state.strikes;

  var allExps = Object.keys(data.by_expiration).sort(function (a, b) {
    return expSortKey(a) - expSortKey(b);
  });
  if (!allExps.length) return null;

  var asOf = state.twAsOf || null;   // لقطة أرشيف: { label: "10-11", iso: "2026-11-10", close: number|null }
  var fromIso = asOf ? asOf.iso : latestPullIso(data);
  if (!fromIso) {
    // احتياط: اليوم المحلي
    var now = new Date();
    fromIso =
      now.getFullYear() +
      "-" +
      String(now.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(now.getDate()).padStart(2, "0");
  }

  var forward = allExps.filter(function (exp) {
    return exp >= fromIso;
  });
  if (!forward.length) {
    // إن لم يبقَ انتهاء لاحق، اعرض من أقرب انتهاء موجود
    forward = allExps.slice();
  }

  var limit = daysLimit;
  if (limit == null || limit === "" || limit === "ALL") {
    // بلا حد — كل المتاح
  } else {
    var k = parseInt(limit, 10);
    if (isFinite(k) && k > 0) forward = forward.slice(0, k);
  }

  var columns = [];
  forward.forEach(function (exp) {
    var block = data.by_expiration[exp];
    if (!block || !block.rows || !block.rows.length) return;
    var bpulls =
      block.pull_dates && block.pull_dates.length
        ? block.pull_dates
        : data.pull_dates || [];
    if (!bpulls.length) return;
    var lastIdx = bpulls.length - 1;
    if (asOf) {
      lastIdx = bpulls.indexOf(asOf.label);
      if (lastIdx < 0) return;   // هذا الانتهاء لا يملك سحب ذلك اليوم
    }
    var prevIdx = lastIdx - 1;
    var strikeMap = {};
    (block.rows || []).forEach(function (r) {
      var c = (r.calls && r.calls[lastIdx]) || 0;
      var p = (r.puts && r.puts[lastIdx]) || 0;
      var dc =
        prevIdx >= 0
          ? positiveDelta(
              (r.calls && r.calls[lastIdx]) || 0,
              (r.calls && r.calls[prevIdx]) || 0
            )
          : null;
      var dp =
        prevIdx >= 0
          ? positiveDelta(
              (r.puts && r.puts[lastIdx]) || 0,
              (r.puts && r.puts[prevIdx]) || 0
            )
          : null;
      // نحتفظ بالصف حتى لو 0/0 لأنه سترايك موجود في هذا الانتهاء
      strikeMap[String(r.strike)] = {
        c: c,
        p: p,
        dc: dc,
        dp: dp,
        pc: prevIdx >= 0 ? (r.calls && r.calls[prevIdx]) || 0 : null,
        pp: prevIdx >= 0 ? (r.puts && r.puts[prevIdx]) || 0 : null,
        strike: r.strike,
        present: true,
      };
    });
    columns.push({
      exp: exp,
      label: exp,
      kind: tawafuqColKind(exp),
      strikeMap: strikeMap,
    });
  });

  if (!columns.length) return null;

  var strikeSet = {};
  columns.forEach(function (col) {
    Object.keys(col.strikeMap).forEach(function (k) {
      strikeSet[k] = col.strikeMap[k].strike;
    });
  });
  var strikeNums = Object.keys(strikeSet)
    .map(Number)
    .sort(function (a, b) {
      return a - b;
    });

  var close = (asOf && asOf.close != null) ? Number(asOf.close) : effectiveClose(data);
  var rows = strikeNums.map(function (s) {
    var calls = [];
    var puts = [];
    var callDeltas = [];
    var putDeltas = [];
    var prevCalls = [];
    var prevPuts = [];
    var present = [];
    columns.forEach(function (col) {
      var cell = col.strikeMap[String(s)];
      if (cell && cell.present) {
        calls.push(cell.c);
        puts.push(cell.p);
        callDeltas.push(cell.dc);
        putDeltas.push(cell.dp);
        prevCalls.push(cell.pc);
        prevPuts.push(cell.pp);
        present.push(true);
      } else {
        calls.push(null);
        puts.push(null);
        callDeltas.push(null);
        putDeltas.push(null);
        prevCalls.push(null);
        prevPuts.push(null);
        present.push(false);
      }
    });
    return {
      strike: s,
      calls: calls,
      puts: puts,
      callDeltas: callDeltas,
      putDeltas: putDeltas,
      prevCalls: prevCalls,
      prevPuts: prevPuts,
      present: present,
    };
  });

  if (strikesLimit && strikesLimit !== "ALL" && close != null) {
    var n = parseInt(strikesLimit, 10);
    if (isFinite(n) && n > 0) {
      rows = nearStrikesSplit(rows, close, n, function (r) { return r.strike; });
    }
  }

  return {
    columns: columns,
    pullDates: columns.map(function (c) {
      return c.exp;
    }),
    rows: rows,
    close: close,
    fromIso: fromIso,
  };
}

/** هل الخلية مظللة (قمة/قاع) في جدول الأيام */
function twIsShaded(oi, present, colMax, wallMax) {
  if (!present || oi == null || oi === 0) return false;
  return (colMax > 0 && oi === colMax) || (wallMax > 0 && oi === wallMax);
}

/** حركة القمة (كول) والقاع (بوت) لكل عمود مقارنة بالسحب السابق لنفس الانتهاء.
 *  القيمة: null (ثابت/لا مقارنة) أو {strike, diff} — diff موجب = صعدت، سالب = نزلت */
function twWallMoves(rows, nCols) {
  var out = { call: [], put: [] };
  [["call", "calls", "prevCalls"], ["put", "puts", "prevPuts"]].forEach(function (sd) {
    for (var ci = 0; ci < nCols; ci++) {
      var curS = null, curV = 0, prvS = null, prvV = 0;
      rows.forEach(function (r) {
        var v = r[sd[1]][ci];
        var pv = r[sd[2]][ci];
        if (v != null && v > curV) { curV = v; curS = r.strike; }
        if (pv != null && pv > prvV) { prvV = pv; prvS = r.strike; }
      });
      out[sd[0]][ci] =
        curS != null && prvS != null && curS !== prvS
          ? { strike: curS, diff: curS - prvS }
          : null;
    }
  });
  return out;
}

function twMoveText(diff) {
  var a = Math.abs(diff);
  return (diff > 0 ? "\u25B2 " : "\u25BC ") + String(Math.round(a * 100) / 100);
}

/** دمج الخلايا المظللة (max-oi) المتجاورة بلا فواصل — لكل الجداول (يُستدعى تلقائيًا بعد أي رسم) */
function mergeShadedInTable(tb) {
  if (!tb || tb.getAttribute("data-mg")) return;
  tb.setAttribute("data-mg", "1");
  if (tb.classList.contains("tawafuq-oi")) return; // جدول الأيام يدمج داخليًا
  var trs = Array.prototype.slice.call(tb.querySelectorAll("tbody tr"));
  var grid = trs.map(function (tr) {
    var cells = Array.prototype.slice.call(tr.children);
    var plain = cells.every(function (c) { return !c.getAttribute("colspan"); });
    return { cells: cells, plain: plain };
  });
  function sh(c) { return c && c.classList && c.classList.contains("max-oi"); }
  grid.forEach(function (row, ri) {
    if (!row.plain) return;
    row.cells.forEach(function (c, d) {
      if (!sh(c)) return;
      if (d > 0 && sh(row.cells[d - 1])) c.classList.add("mg-l");
      if (sh(row.cells[d + 1])) c.classList.add("mg-r");
      var up = grid[ri - 1], dn = grid[ri + 1];
      if (up && up.plain && up.cells.length === row.cells.length && sh(up.cells[d])) c.classList.add("mg-t");
      if (dn && dn.plain && dn.cells.length === row.cells.length && sh(dn.cells[d])) c.classList.add("mg-b");
    });
  });
}
(function () {
  var pending = false;
  function run() {
    pending = false;
    try {
      document.querySelectorAll("table.oi:not([data-mg])").forEach(mergeShadedInTable);
    } catch (e) {}
  }
  function start() {
    if (typeof MutationObserver === "undefined" || !document.body) return;
    new MutationObserver(function () {
      if (pending) return;
      pending = true;
      (window.requestAnimationFrame || setTimeout)(run);
    }).observe(document.body, { childList: true, subtree: true });
    run();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();

function renderTawafuqTable() {
  var data = state.cache[state.ticker];
  var host = $("#tableHost");
  if (!host) return;
  if (!data) {
    host.innerHTML = '<p class="status">لا بيانات</p>';
    return;
  }
  var view = getTawafuqView(data, state.days, state.strikes);
  if (!view || !view.columns.length) {
    host.innerHTML =
      '<p class="status">لا انتهاءات قادمة متاحة في البيانات</p>';
    return;
  }
  var cols = view.columns;
  var rows = view.rows;
  var close = view.close;
  var canDelta = !!state.showDelta;
  var canSum = isOpenSumOn();
  var osm = canSum ? twOpenSums(rows) : null;
  var nCols = cols.length;

  var html =
    '<div class="table-title"><div>' +
    state.ticker +
    " | جدول الأيام</div>";
  if (close != null) {
    var liveTag = state.livePrice != null ? " · مباشر" : "";
    html +=
      '<div class="close-pill">الإغلاق: ' +
      Number(close).toLocaleString(undefined, { maximumFractionDigits: 2 }) +
      liveTag +
      "</div>";
  }
  html += '</div>';
  if (canDelta) {
    html += '<div class="tw-legend"><span class="tw-star">\u2605</span> \u0627\u0644\u0623\u0643\u062b\u0631 \u062a\u0632\u0627\u064a\u062f\u064b\u0627</div>';
  }

  html +=
    '<div class="table-scroll tawafuq-wrap"><table class="oi tawafuq-oi" style="width:auto;max-width:none"><thead>';
  html += '<tr class="side-label-row">';
  var sideSpan = nCols + (canSum ? 1 : 0); // الإطار يشمل عمود مجموع الأوبن
  html += '<th class="side-label call-side" colspan="' + sideSpan + '">CALL</th>';
  html += '<th class="strike side-mid"></th>';
  html += '<th class="side-label put-side" colspan="' + sideSpan + '">PUT</th>';
  html += "</tr><tr>";
  var osHead = '<th class="opensum os-head" title="مجموع الأوبن">' + OPENSUM_ICON + "</th>";
  if (canSum) html += osHead;

  for (var i = nCols - 1; i >= 0; i--) {
    var fh = formatTawafuqHeader(cols[i].exp);
    var kcls = fh.kind ? " tw-" + fh.kind : "";
    html +=
      '<th class="' +
      kcls +
      '" style="' +
      tawafuqColStyle(fh.kind) +
      '"><span class="d">' +
      fh.top +
      '</span><br><span class="subh">' +
      (fh.sub || "&nbsp;") +
      "</span></th>";
  }
  html += '<th class="strike">STRIKE</th>';
  for (var j = 0; j < nCols; j++) {
    var fh2 = formatTawafuqHeader(cols[j].exp);
    var kcls2 = fh2.kind ? " tw-" + fh2.kind : "";
    html +=
      '<th class="' +
      kcls2 +
      '" style="' +
      tawafuqColStyle(fh2.kind) +
      '"><span class="d">' +
      fh2.top +
      '</span><br><span class="subh">' +
      (fh2.sub || "&nbsp;") +
      "</span></th>";
  }
  if (canSum) html += osHead;
  html += "</tr></thead><tbody>";

  // max per column + قمة (أعلى كول إجمالي) وقاع (أعلى بوت إجمالي)
  var callMax = [];
  var putMax = [];
  var peakCall = 0;
  var floorPut = 0;
  for (var ci = 0; ci < nCols; ci++) {
    var mc = 0,
      mp = 0;
    rows.forEach(function (r) {
      var cv = r.calls[ci];
      var pv = r.puts[ci];
      if (cv != null && cv > mc) mc = cv;
      if (pv != null && pv > mp) mp = pv;
      if (cv != null && cv > peakCall) peakCall = cv;
      if (pv != null && pv > floorPut) floorPut = pv;
    });
    callMax[ci] = mc;
    putMax[ci] = mp;
  }
  var dCallMax = [], dPutMax = [];
  for (var di = 0; di < nCols; di++) {
    var xc = 0, xp = 0;
    rows.forEach(function (r) {
      if (r.callDeltas[di] != null && r.callDeltas[di] > xc) xc = r.callDeltas[di];
      if (r.putDeltas[di] != null && r.putDeltas[di] > xp) xp = r.putDeltas[di];
    });
    dCallMax[di] = xc;
    dPutMax[di] = xp;
  }

  // ترتيب التزايد (1 = نجمة، 2-4 بين قوسين) + حركة القمم والقيعان + دمج المظلل المتجاور
  var rkCall = [], rkPut = [];
  for (var rk0 = 0; rk0 < nCols; rk0++) {
    rkCall[rk0] = rankMap(rows.map(function (r) { return r.callDeltas[rk0]; }));
    rkPut[rk0] = rankMap(rows.map(function (r) { return r.putDeltas[rk0]; }));
  }
  var moves = twWallMoves(rows, nCols);
  var isSpx = String(state.ticker || "").toUpperCase() === "SPX";
  var barIdx = rows.length;
  if (close != null) {
    for (var bi = 0; bi < rows.length; bi++) {
      if (rows[bi].strike > close) { barIdx = bi; break; }
    }
  }
  // شبكة التظليل بترتيب الظهور (يسار → يمين) لكل جهة
  var shCall = rows.map(function (r) {
    var a = [];
    for (var d1 = 0; d1 < nCols; d1++) {
      var q = nCols - 1 - d1;
      a.push(twIsShaded(r.calls[q], r.present[q], callMax[q], peakCall));
    }
    return a;
  });
  var shPut = rows.map(function (r) {
    var a = [];
    for (var d2 = 0; d2 < nCols; d2++) {
      a.push(twIsShaded(r.puts[d2], r.present[d2], putMax[d2], floorPut));
    }
    return a;
  });
  function mgCls(sh, ri, d) {
    if (!sh[ri][d]) return "";
    var c = "";
    if (d > 0 && sh[ri][d - 1]) c += " mg-l";
    if (d < nCols - 1 && sh[ri][d + 1]) c += " mg-r";
    if (ri > 0 && ri !== barIdx && sh[ri - 1][d]) c += " mg-t";
    if (ri < rows.length - 1 && ri + 1 !== barIdx && sh[ri + 1][d]) c += " mg-b";
    return c;
  }

  var barDone = false;
  rows.forEach(function (r, ri) {
    if (close != null && !barDone && r.strike > close) {
      if (typeof greenBarRow === "function") {
        html += greenBarRow(false, nCols, close, canSum);
      } else {
        html +=
          '<tr class="close-bar-row"><td colspan="99"><div class="close-bar-line">' +
          Number(close).toLocaleString(undefined, { maximumFractionDigits: 2 }) +
          "</div></td></tr>";
      }
      barDone = true;
    }
    var zebra = ri % 2 === 1 ? " zebra" : "";
    html += '<tr class="' + zebra + '">';
    if (canSum) html += twOpenSumCell(osm.call[ri], osm.rkCall(osm.call[ri]));

    for (var ic = nCols - 1; ic >= 0; ic--) {
      var mvC = moves.call[ic];
      html += tawafuqCellHtml(
        r.calls[ic],
        r.callDeltas[ic],
        r.present[ic],
        cols[ic].kind,
        callMax[ic],
        canDelta,
        peakCall,
        dCallMax[ic] > 0 && r.callDeltas[ic] === dCallMax[ic],
        {
          rank: rkCall[ic](r.callDeltas[ic]),
          move: mvC && mvC.strike === r.strike ? mvC.diff : null,
          hi5: isSpx && state.spx5k && r.calls[ic] >= 5000 ? " hi5k" : "",
          mg: mgCls(shCall, ri, nCols - 1 - ic),
        }
      );
    }
    html += '<td class="strike">' + r.strike + "</td>";
    for (var ip = 0; ip < nCols; ip++) {
      var mvP = moves.put[ip];
      html += tawafuqCellHtml(
        r.puts[ip],
        r.putDeltas[ip],
        r.present[ip],
        cols[ip].kind,
        putMax[ip],
        canDelta,
        floorPut,
        dPutMax[ip] > 0 && r.putDeltas[ip] === dPutMax[ip],
        {
          rank: rkPut[ip](r.putDeltas[ip]),
          move: mvP && mvP.strike === r.strike ? mvP.diff : null,
          hi5: isSpx && state.spx5k && r.puts[ip] >= 5000 ? " hi5k" : "",
          mg: mgCls(shPut, ri, ip),
        }
      );
    }
    if (canSum) html += twOpenSumCell(osm.put[ri], osm.rkPut(osm.put[ri]));
    html += "</tr>";
  });
  if (close != null && !barDone && typeof greenBarRow === "function") {
    html += greenBarRow(false, nCols, close, canSum);
  }
  html += "</tbody></table></div>";
  oiSetHostHtml(host, html);
}

/** خلية مجموع الأوبن (ويب): الرقم + دائرة الترتيب 1-4 */
function twOpenSumCell(v, rk, up) {
  if (v == null) return '<td class="opensum os-empty"></td>';
  var top = (rk === 1 ? " os-top" : "") + (up ? " os-up" : "");
  return (
    '<td class="opensum' + top + '"><div class="os-stack"><div class="os-n">' +
    Number(v).toLocaleString() +
    "</div>" +
    (rk >= 1 && rk <= 4 ? '<span class="os-rk os-rk' + rk + '">' + rk + "</span>" : "") +
    "</div></td>"
  );
}

/** ===== زر «صافي النمو» بجانب زر مجموع الأوبن: مجموع فروق الأيام (يزيد/ينقص) = آخر يوم − أول يوم ضمن الأيام المعروضة ===== */
var GROWTH_ICON =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<polyline points="3,17 9,11 13,15 21,7"/><polyline points="15,7 21,7 21,13"/></svg>';
var GR_HEAD_HTML = '<th class="opensum growth os-head" title="صافي النمو">' + GROWTH_ICON + "</th>";

function isGrowthOnTbl() {
  return !!(isTotalUnlocked() && state.showGrowth && !state.tawafuqMode && !state.totMode && !state.x3Mode);
}

/** arr من الأقدم للأحدث → صافي التغيّر (مجموع فروق كل يوم عن اليوم السابق). null = لا بيانات */
function twGrowthNet(arr, present) {
  var a = [], i;
  for (i = 0; i < (arr || []).length; i++) { if (present && present[i] === false) continue; a.push(arr[i] || 0); }
  if (a.length < 2) return null;
  var net = 0;
  for (i = 1; i < a.length; i++) net += a[i] - a[i - 1];
  var any = false;
  for (i = 0; i < a.length; i++) { if (a[i] > 0) { any = true; break; } }
  return any ? net : null;
}

function twGrowthCell(v, rk) {
  if (v == null) return '<td class="opensum growth os-empty"></td>';
  var cls = (v > 0 ? " gr-up" : v < 0 ? " gr-dn" : " gr-zero") + (v > 0 && rk === 1 ? " gr-top" : "");
  var txt = v > 0 ? "+" + v.toLocaleString() : v < 0 ? "\u2212" + Math.abs(v).toLocaleString() : "0";
  return '<td class="opensum growth' + cls + '"><div class="os-n">' + txt + (v > 0 ? rankTag(rk) : "") + "</div></td>";
}

function syncGrowthBtn() {
  var btn = $("#growthBtn");
  var show = !!(isTotalUnlocked() && !state.tawafuqMode && !state.totMode && !state.x3Mode);
  if (!show) {
    if (state.showGrowth) state.showGrowth = false;
    if (btn) btn.style.setProperty("display", "none", "important");
    return;
  }
  if (!btn) {
    var anchorBtn = $("#openSumBtn") || $("#deltaBtn");
    if (!anchorBtn || !anchorBtn.parentNode) return;
    btn = document.createElement("button");
    btn.id = "growthBtn";
    btn.type = "button";
    btn.className = "delta-btn opensum-btn";
    btn.title = "صافي النمو";
    btn.setAttribute("aria-label", "صافي النمو");
    btn.innerHTML = GROWTH_ICON;
    if (anchorBtn.nextSibling) anchorBtn.parentNode.insertBefore(btn, anchorBtn.nextSibling);
    else anchorBtn.parentNode.appendChild(btn);
    btn.onclick = function () {
      state.showGrowth = !state.showGrowth;
      btn.classList.toggle("active", !!state.showGrowth);
      btn.setAttribute("aria-pressed", state.showGrowth ? "true" : "false");
      renderTable();
    };
  }
  btn.style.removeProperty("display");
  btn.classList.toggle("active", !!state.showGrowth);
  btn.setAttribute("aria-pressed", state.showGrowth ? "true" : "false");
}

function tawafuqColStyle(kind) {
  // شفافية خفيفة مثل اليوم بالسابق: بنفسجي / أخضر تركواز / أزرق
  if (kind === "opx") return "background-color:rgba(167,139,250,0.14)!important;";
  if (kind === "fri") return "background-color:rgba(59,130,246,0.13)!important;";
  if (kind === "eom") return "background-color:rgba(45,212,191,0.12)!important;";
  // باقي الأيام: أغمق بهدوء مثل الجدول الأساسي
  return "background-color:rgba(15,23,42,0.55)!important;";
}

function tawafuqCellHtml(oi, dlt, present, kind, colMax, canDelta, wallMax, topDelta, ex) {
  ex = ex || {};
  var kcls = kind ? " tw-" + kind : "";
  var st = tawafuqColStyle(kind);
  if (!present || oi == null || oi === 0) {
    return '<td class="tw-empty' + kcls + '" style="' + st + '"></td>';
  }
  var isColMax = colMax > 0 && oi === colMax;
  var isWall = wallMax > 0 && oi === wallMax;
  var maxCls = isColMax ? " max-oi" : "";
  if (isWall) maxCls += " tw-wall";
  // لون القمة/القاع يأتي من الـCSS (هادئ) — بلا خلفية inline حتى يتحكم به الثيم
  if (isWall || isColMax) st = "";
  var inner =
    '<div class="tw-stack"><div class="tw-oi">' +
    Number(oi).toLocaleString() +
    "</div>";
  if (canDelta && dlt != null && dlt > 0) {
    // كل التزايدات بلون خفيف؛ الأصغر أخف بكثير
    var op = 0.18;
    if (dlt >= 800) op = 0.65;
    else if (dlt >= 300) op = 0.48;
    else if (dlt >= 100) op = 0.32;
    else if (dlt >= 40) op = 0.22;
    var rk = ex.rank || 0;
    inner +=
      '<div class="tw-delta" style="display:block;direction:ltr;font-size:10px;font-weight:600;color:#5eead4;margin-top:2px;line-height:1.1;">' +
      (rk === 1 || (rk === 0 && topDelta) ? '<span class="tw-star">\u2605</span>' : "") +
      '<span style="opacity:' + op + '">+' +
      Number(dlt).toLocaleString() +
      "</span>" +
      (rk >= 2 && rk <= 4 ? ' <span class="tw-rk">(' + rk + ")</span>" : "") +
      "</div>";
  }
  if (ex.move != null && ex.move !== 0) {
    inner +=
      '<div class="tw-mv ' + (ex.move > 0 ? "up" : "dn") + '">' +
      twMoveText(ex.move) +
      "</div>";
  }
  inner += "</div>";
  return (
    '<td class="' + kcls + maxCls + (ex.hi5 || "") + (ex.mg || "") + '" style="' + st + '">' + inner + "</td>"
  );
}



function renderTable() {
  const data = state.cache[state.ticker];
  const host = $("#tableHost");
  try { syncOpenSumBtn(); } catch (eOs) {}
  try { syncGrowthBtn(); } catch (eGr) {}
  if (state.totMode && (!isTotalUnlocked() || state.seriesMode || state.tawafuqMode || state.x3Mode)) clearTotMode();
  try {
    // ΣΔ لا معنى له في «المجموع ككل» (هو أصلًا مجموع كل الانتهاءات) فيُخفى زره هناك فقط
    var __sg = $("#sigmaBtn");
    if (__sg) {
      if (state.totMode) __sg.style.setProperty("display", "none", "important");
      else __sg.style.removeProperty("display");
    }
  } catch (eSg) {}
  if (state.totMode) {
    renderTotTable();
    return;
  }
  if (state.x3Mode) {
    renderX3();
    return;
  }
  if (state.tawafuqMode && typeof renderTawafuqTable === "function") {
    renderTawafuqTable();
    return;
  }
  if (state.seriesMode) {
    renderSeriesTable();
    return;
  }
  if (!data || !state.expiration) {
    host.innerHTML = '<p class="status">اختر تاريخ انتهاء</p>';
    return;
  }
  const view = getViewRows(data);
  if (!view) {
    host.innerHTML = '<p class="status">لا بيانات لهذا الانتهاء / الأيام</p>';
    return;
  }
  const pullDates = view.pullDates;
  const rows = view.rows;
  const close = effectiveClose(data);
  const canDelta = state.showDelta && pullDates.length >= 2;
  const canSigma = !!(isSigmaUnlocked() && state.showSigma && state.sigmaExps && state.sigmaExps.length);
  const lastI = pullDates.length - 1;
  const prevI = pullDates.length - 2;
  const canSum = isOpenSumOnTbl();
  const osm = canSum ? twOpenSums(rows) : null;
  const canGrow = isGrowthOnTbl();
  const grw = canGrow ? { call: rows.map(function (r) { return twGrowthNet(r.calls, r.present); }), put: rows.map(function (r) { return twGrowthNet(r.puts, r.present); }) } : null;
  if (grw) { grw.rkCall = rankMap(grw.call); grw.rkPut = rankMap(grw.put); }

  let html =
    '<div class="table-title">' +
    "<div>" +
    state.ticker +
    " | Exp: " +
    state.expiration +
    "</div>";
  if (close != null) {
    const liveTag = state.livePrice != null ? " · مباشر" : "";
    html +=
      '<div class="close-pill">الإغلاق: ' +
      Number(close).toLocaleString(undefined, { maximumFractionDigits: 2 }) +
      liveTag +
      "</div>";
  }
  html += '</div><div class="table-scroll"><table class="oi" style="width:auto;max-width:none"><thead>';
  var nCols = pullDates.length;
  html += '<tr class="side-label-row">';
  if (canSigma) html += '<th class="sigma side-pad"></th>';
  if (canDelta) html += '<th class="delta side-pad"></th>';
  html += '<th class="side-label call-side" colspan="' + (nCols + (canSum ? 1 : 0) + (canGrow ? 1 : 0)) + '">CALL</th>';
  html += '<th class="strike side-mid"></th>';
  html += '<th class="side-label put-side" colspan="' + (nCols + (canSum ? 1 : 0) + (canGrow ? 1 : 0)) + '">PUT</th>';
  if (canDelta) html += '<th class="delta side-pad"></th>';
  if (canSigma) html += '<th class="sigma side-pad"></th>';
  html += "</tr><tr>";
  if (canSigma) html += '<th class="sigma" style="background:rgba(45,212,191,0.12)!important;color:inherit;font-weight:600">ΣΔ</th>';
  if (canDelta) html += '<th class="delta">Δ</th>';
  if (canSum) html += OS_HEAD_HTML;
  if (canGrow) html += GR_HEAD_HTML;
  for (let i = pullDates.length - 1; i >= 0; i--) {
    const f = formatPullDate(pullDates[i]);
    html += "<th>" + f.top + '<br><span class="subh">' + f.sub + "</span></th>";
  }
  html += '<th class="strike">STRIKE</th>';
  for (let j = 0; j < pullDates.length; j++) {
    const f = formatPullDate(pullDates[j]);
    html += "<th>" + f.top + '<br><span class="subh">' + f.sub + "</span></th>";
  }
  if (canGrow) html += GR_HEAD_HTML;
  if (canSum) html += OS_HEAD_HTML;
  if (canDelta) html += '<th class="delta">Δ</th>';
  if (canSigma) html += '<th class="sigma" style="background:rgba(45,212,191,0.12)!important;color:inherit;font-weight:600">ΣΔ</th>';
  html += "</tr></thead><tbody>";

  // أعلى قيمة لكل عمود Call/Put (بدون Strike)
  const callMax = [];
  const putMax = [];
  for (let i = 0; i < pullDates.length; i++) {
    let mc = 0, mp = 0;
    rows.forEach(function (r) {
      const cv = r.calls[i] || 0;
      const pv = r.puts[i] || 0;
      if (cv > mc) mc = cv;
      if (pv > mp) mp = pv;
    });
    callMax.push(mc);
    putMax.push(mp);
  }
  let deltaCallMax = 0, deltaPutMax = 0;
  if (canDelta) {
    rows.forEach(function (r) {
      const dc = positiveDelta(r.calls[lastI], r.calls[prevI]);
      const dp = positiveDelta(r.puts[lastI], r.puts[prevI]);
      if (dc != null && dc > deltaCallMax) deltaCallMax = dc;
      if (dp != null && dp > deltaPutMax) deltaPutMax = dp;
    });
  }
  let sigmaCallMax = 0, sigmaPutMax = 0;
  if (canSigma) {
    rows.forEach(function (r) {
      const sc = sumSigmaAcrossExps(data, r.strike, "call", state.sigmaExps);
      const sp = sumSigmaAcrossExps(data, r.strike, "put", state.sigmaExps);
      if (sc != null && sc > sigmaCallMax) sigmaCallMax = sc;
      if (sp != null && sp > sigmaPutMax) sigmaPutMax = sp;
    });
  }

  // ترتيب 1-4 بجانب رقم التزايد (والمجموع المخفي) — لكل جهة على حدة
  const rkDC = rankMap(rows.map(function (r) { return canDelta ? positiveDelta(r.calls[lastI], r.calls[prevI]) : null; }));
  const rkDP = rankMap(rows.map(function (r) { return canDelta ? positiveDelta(r.puts[lastI], r.puts[prevI]) : null; }));
  const rkSC = rankMap(rows.map(function (r) { return canSigma ? sumSigmaAcrossExps(data, r.strike, "call", state.sigmaExps) : null; }));
  const rkSP = rankMap(rows.map(function (r) { return canSigma ? sumSigmaAcrossExps(data, r.strike, "put", state.sigmaExps) : null; }));

  let barDone = false;
  const __w = oiWinPlan(host, rows, close, oiBarCols(canDelta, pullDates.length, canSigma, (canSum ? 1 : 0) + (canGrow ? 1 : 0)));
  rows.forEach(function (r, ri) {
    if (close != null && !barDone && r.strike > close) {
      html += greenBarRow(canDelta, pullDates.length, close, canSigma,(canSum ? 1 : 0) + (canGrow ? 1 : 0));
      barDone = true;
    }
    if (__w) {
      if (ri === __w.from && __w.from > 0) html += oiMoreRowHtml(__w.cols, __w.from, "\u25B2");
      if (ri === __w.to && __w.to < __w.n) html += oiMoreRowHtml(__w.cols, __w.n - __w.to, "\u25BC");
      if (ri < __w.from || ri >= __w.to) return;
    }
    const zebra = ri % 2 === 1 ? " zebra" : "";
    const above = close != null && r.strike > close;
    const below = close != null && r.strike < close;
    const callCls =
      below || (close != null && r.strike === close) ? "itm" : "otm";
    const putCls =
      above || (close != null && r.strike === close) ? "itm" : "otm";

    html += '<tr class="' + zebra + '">';
    if (canSigma) {
      const s = sumSigmaAcrossExps(data, r.strike, "call", state.sigmaExps);
      const maxCls = s != null && sigmaCallMax > 0 && s === sigmaCallMax ? " max-oi" : "";
      html +=
        (maxCls
          ? '<td class="sigma max-oi">'
          : '<td class="sigma" style="background:rgba(45,212,191,0.12)!important;color:inherit">') +
        (s != null ? s.toLocaleString() + rankTag(rkSC(s)) : "") +
        "</td>";
    }
    if (canDelta) {
      const d = positiveDelta(r.calls[lastI], r.calls[prevI]);
      const maxCls = d != null && deltaCallMax > 0 && d === deltaCallMax ? " max-oi" : "";
      html +=
        '<td class="delta' +
        maxCls +
        '">' +
        (d != null ? d.toLocaleString() + rankTag(rkDC(d)) : "") +
        "</td>";
    }
    if (canSum) html += twOpenSumCell(osm.call[ri], osm.rkCall(osm.call[ri]), osm.upCall[ri]);
    if (canGrow) html += twGrowthCell(grw.call[ri], grw.rkCall(grw.call[ri]));
    for (let i = pullDates.length - 1; i >= 0; i--) {
      const cv = r.calls[i] || 0;
      const maxCls = callMax[i] > 0 && cv === callMax[i] ? " max-oi" : "";
      const hi5 = typeof spxHi5kClass === "function" ? spxHi5kClass(state.ticker, i, lastI, cv) : "";
      html +=
        '<td class="' +
        callCls +
        maxCls +
        hi5 +
        '">' +
        cv.toLocaleString() +
        "</td>";
    }
    html += '<td class="strike">' + r.strike + "</td>";
    for (let i = 0; i < pullDates.length; i++) {
      const pv = r.puts[i] || 0;
      const maxCls = putMax[i] > 0 && pv === putMax[i] ? " max-oi" : "";
      const hi5 = typeof spxHi5kClass === "function" ? spxHi5kClass(state.ticker, i, lastI, pv) : "";
      html +=
        '<td class="' +
        putCls +
        maxCls +
        hi5 +
        '">' +
        pv.toLocaleString() +
        "</td>";
    }
    if (canGrow) html += twGrowthCell(grw.put[ri], grw.rkPut(grw.put[ri]));
    if (canSum) html += twOpenSumCell(osm.put[ri], osm.rkPut(osm.put[ri]), osm.upPut[ri]);
    if (canDelta) {
      const d = positiveDelta(r.puts[lastI], r.puts[prevI]);
      const maxCls = d != null && deltaPutMax > 0 && d === deltaPutMax ? " max-oi" : "";
      html +=
        '<td class="delta' +
        maxCls +
        '">' +
        (d != null ? d.toLocaleString() + rankTag(rkDP(d)) : "") +
        "</td>";
    }
    if (canSigma) {
      const s = sumSigmaAcrossExps(data, r.strike, "put", state.sigmaExps);
      const maxCls = s != null && sigmaPutMax > 0 && s === sigmaPutMax ? " max-oi" : "";
      html +=
        (maxCls
          ? '<td class="sigma max-oi">'
          : '<td class="sigma" style="background:rgba(45,212,191,0.12)!important;color:inherit">') +
        (s != null ? s.toLocaleString() + rankTag(rkSP(s)) : "") +
        "</td>";
    }
    html += "</tr>";
  });
  if (close != null && !barDone) {
    html += greenBarRow(canDelta, pullDates.length, close, canSigma,(canSum ? 1 : 0) + (canGrow ? 1 : 0));
  }
  html += "</tbody></table></div>";
  oiSetHostHtml(host, html);
}


function getViewRowsFor(data, expiration, daysLimit, strikesLimit) {
  /* نفس منطق getViewRows: فهرسة على block.pull_dates وليس data.pull_dates العامة
     (بعد قص أعمدة الأصفار لكل انتهاء تختلف أطوال المصفوفات) */
  if (!data || !expiration) return null;
  const block = data.by_expiration[expiration];
  if (!block) return null;
  var basePull = (block.pull_dates && block.pull_dates.length)
    ? block.pull_dates.slice()
    : (data.pull_dates || []).slice();
  if (
    String(state.ticker).toUpperCase() === "SPX" &&
    expiration &&
    typeof isThirdFridayExp === "function" &&
    isThirdFridayExp(expiration)
  ) {
    basePull = filterSpxMonthlyPullDates(basePull);
  }
  if (
    String(state.ticker).toUpperCase() === "NDX" &&
    expiration &&
    typeof isThirdFridayExp === "function" &&
    isThirdFridayExp(expiration) &&
    typeof filterSpxMonthlyPullDates === "function"
  ) {
    basePull = filterSpxMonthlyPullDates(basePull);
  }
  var fullDates = (block.pull_dates && block.pull_dates.length)
    ? block.pull_dates
    : (data.pull_dates || []);
  var idxFull = basePull.map(function (d) { return fullDates.indexOf(d); });
  var rowsAligned = (block.rows || []).map(function (r) {
    return {
      strike: r.strike,
      calls: idxFull.map(function (i) { return i >= 0 ? (r.calls[i] || 0) : 0; }),
      puts: idxFull.map(function (i) { return i >= 0 ? (r.puts[i] || 0) : 0; }),
    };
  });
  if (typeof trimLeadingZeroColumns === "function") {
    var trimmed = trimLeadingZeroColumns(basePull, rowsAligned);
    basePull = trimmed.pullDates;
    rowsAligned = trimmed.rows;
  }
  var pullDates = lastN(basePull, daysLimit);
  if (!pullDates.length) return null;
  const idx = pullDates.map(function (d) { return basePull.indexOf(d); });
  let rows = rowsAligned.map(function (r) {
    return {
      strike: r.strike,
      calls: idx.map(function (i) { return i >= 0 ? (r.calls[i] || 0) : 0; }),
      puts: idx.map(function (i) { return i >= 0 ? (r.puts[i] || 0) : 0; }),
    };
  });
  rows = filterStrikes(rows, data.close, strikesLimit);
  if (!rows.length) return null;
  return { pullDates: pullDates, rows: rows, close: data.close, expiration: expiration };
}


/** يكتب جدول انتهاء بنفس تنسيق الديسكتوب (B2، pad=2، تواريخ 13-8، هيدر ناعم) */
function writeOiTableToSheet(ws, startRow, startCol, view, ticker, showDelta, withRank) {
  const arabicMonths = {
    1: "يناير", 2: "فبراير", 3: "مارس", 4: "أبريل",
    5: "مايو", 6: "يونيو", 7: "يوليو", 8: "أغسطس",
    9: "سبتمبر", 10: "أكتوبر", 11: "نوفمبر", 12: "ديسمبر",
  };
  const pullDates = view.pullDates.slice();
  const rows = view.rows;
  const n = pullDates.length;
  const hasDelta = !!(showDelta && n >= 2);
  const hasSigma = !!(
    typeof isSigmaUnlocked === "function" &&
    isSigmaUnlocked() &&
    state.showSigma &&
    state.sigmaExps &&
    state.sigmaExps.length
  );
  const lastI = n - 1;
  const prevI = n - 2;
  const pad = 2;

  const fillTicker = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE7E6E6" } };
  const fillPutCall = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2EFDA" } };
  const fillRow3 = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEEECE1" } };
  const fillRow4 = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDDD9C4" } };
  const fillDelta = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE4E4D2" } };
  const fillSigma = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD5F5F0" } };
  const fillMax = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEEECE1" } };
  const fontB = { name: "Calibri", size: 11, bold: true, color: { argb: "FF000000" } };
  const fontN = { name: "Calibri", size: 11, color: { argb: "FF000000" } };
  const alignC = { horizontal: "center", vertical: "middle" };
  const border = {
    top: { style: "thin", color: { argb: "FFD9D9D9" } },
    bottom: { style: "thin", color: { argb: "FFD9D9D9" } },
    left: { style: "thin", color: { argb: "FFD9D9D9" } },
    right: { style: "thin", color: { argb: "FFD9D9D9" } },
  };

  let headerDate = view.expiration || "";
  try {
    const p = String(view.expiration).split("-").map(Number);
    if (p.length >= 3) headerDate = p[2] + "-" + (arabicMonths[p[1]] || "");
  } catch (e) {}

  const rTitle = startRow;
  const rSection = startRow + 1;
  const rDates = startRow + 2;
  const rExp = startRow + 3;
  const dataStart = startRow + 4;

  let col = startCol + pad;
  let putSigmaCol = null;
  if (hasSigma) {
    putSigmaCol = col;
    col += 1;
  }
  let putDeltaCol = null;
  if (hasDelta) {
    putDeltaCol = col;
    col += 1;
  }
  const putDateCols = [];
  for (let j = n - 1; j >= 0; j--) {
    putDateCols.push({ c: col, idx: j, d: pullDates[j] });
    col += 1;
  }
  const strikeCol = col;
  col += 1;
  const callDateCols = [];
  for (let j = 0; j < n; j++) {
    callDateCols.push({ c: col, idx: j, d: pullDates[j] });
    col += 1;
  }
  let callDeltaCol = null;
  if (hasDelta) {
    callDeltaCol = col;
    col += 1;
  }
  let callSigmaCol = null;
  if (hasSigma) {
    callSigmaCol = col;
    col += 1;
  }
  const contentEnd = col - 1;
  const headerEnd = contentEnd + pad;

  for (let c = startCol; c <= headerEnd; c++) {
    for (const r of [rTitle, rSection, rDates, rExp]) {
      const cell = ws.getCell(r, c);
      cell.border = border;
      cell.alignment = alignC;
      cell.font = fontB;
    }
    ws.getCell(rTitle, c).fill = fillTicker;
    ws.getCell(rSection, c).fill = fillPutCall;
    ws.getCell(rDates, c).fill = fillRow3;
    ws.getCell(rExp, c).fill = fillRow4;
  }

  // Title = ticker only on strike column (rest soft gray)
  ws.getCell(rTitle, strikeCol).value = ticker;

  // Section labels Put / Strike / Call
  const putCols = []
    .concat(putSigmaCol ? [putSigmaCol] : [])
    .concat(putDeltaCol ? [putDeltaCol] : [])
    .concat(putDateCols.map(function (x) { return x.c; }));
  const callCols = callDateCols
    .map(function (x) { return x.c; })
    .concat(callDeltaCol ? [callDeltaCol] : [])
    .concat(callSigmaCol ? [callSigmaCol] : []);
  if (putCols.length) {
    ws.mergeCells(rSection, Math.min.apply(null, putCols), rSection, Math.max.apply(null, putCols));
    const cell = ws.getCell(rSection, Math.min.apply(null, putCols));
    cell.value = "Put";
    cell.fill = fillPutCall;
    cell.font = fontB;
    cell.alignment = alignC;
  }
  if (callCols.length) {
    ws.mergeCells(rSection, Math.min.apply(null, callCols), rSection, Math.max.apply(null, callCols));
    const cell = ws.getCell(rSection, Math.min.apply(null, callCols));
    cell.value = "Call";
    cell.fill = fillPutCall;
    cell.font = fontB;
    cell.alignment = alignC;
  }
  try {
    ws.mergeCells(rSection, strikeCol, rDates, strikeCol);
  } catch (e) {}
  const strikeHdr = ws.getCell(rSection, strikeCol);
  strikeHdr.value = "Strike";
  strikeHdr.fill = fillRow3;
  strikeHdr.font = fontB;
  strikeHdr.alignment = alignC;

  // Dates row: 10-8 style (pull_date as stored)
  putDateCols.forEach(function (x) {
    const cell = ws.getCell(rDates, x.c);
    cell.value = x.d;
    cell.fill = fillRow3;
    cell.font = fontB;
    cell.alignment = alignC;
  });
  callDateCols.forEach(function (x) {
    const cell = ws.getCell(rDates, x.c);
    cell.value = x.d;
    cell.fill = fillRow3;
    cell.font = fontB;
    cell.alignment = alignC;
  });
  if (hasDelta && putDeltaCol) {
    const cell = ws.getCell(rDates, putDeltaCol);
    cell.value = "Δ";
    cell.fill = fillRow3;
    cell.font = fontB;
    cell.alignment = alignC;
  }
  if (hasDelta && callDeltaCol) {
    const cell = ws.getCell(rDates, callDeltaCol);
    cell.value = "Δ";
    cell.fill = fillRow3;
    cell.font = fontB;
    cell.alignment = alignC;
  }
  if (hasSigma && putSigmaCol) {
    const cell = ws.getCell(rDates, putSigmaCol);
    cell.value = "ΣΔ";
    cell.fill = fillRow3;
    cell.font = fontB;
    cell.alignment = alignC;
  }
  if (hasSigma && callSigmaCol) {
    const cell = ws.getCell(rDates, callSigmaCol);
    cell.value = "ΣΔ";
    cell.fill = fillRow3;
    cell.font = fontB;
    cell.alignment = alignC;
  }

  // Exp row: Arabic date under strike
  ws.getCell(rExp, strikeCol).value = headerDate;
  ws.getCell(rExp, strikeCol).font = fontB;
  ws.getCell(rExp, strikeCol).alignment = alignC;

  // Max per column
  const putMax = {};
  const callMax = {};
  putDateCols.forEach(function (x) {
    let m = 0;
    rows.forEach(function (r) {
      const v = r.puts[x.idx] || 0;
      if (v > m) m = v;
    });
    putMax[x.c] = m;
  });
  callDateCols.forEach(function (x) {
    let m = 0;
    rows.forEach(function (r) {
      const v = r.calls[x.idx] || 0;
      if (v > m) m = v;
    });
    callMax[x.c] = m;
  });

  // أعلى رقم في Δ و ΣΔ (نفس لون أعلى كول/بوت)
  let putDeltaMax = 0, callDeltaMax = 0, putSigmaMax = 0, callSigmaMax = 0;
  if (hasDelta) {
    rows.forEach(function (r) {
      const dp = positiveDelta(r.puts[lastI], r.puts[prevI]);
      const dc = positiveDelta(r.calls[lastI], r.calls[prevI]);
      if (dp != null && dp > putDeltaMax) putDeltaMax = dp;
      if (dc != null && dc > callDeltaMax) callDeltaMax = dc;
    });
  }
  if (hasSigma && typeof sumSigmaAcrossExps === "function") {
    rows.forEach(function (r) {
      const sp = sumSigmaAcrossExps(state.cache[state.ticker], r.strike, "put", state.sigmaExps);
      const sc = sumSigmaAcrossExps(state.cache[state.ticker], r.strike, "call", state.sigmaExps);
      if (sp != null && sp > putSigmaMax) putSigmaMax = sp;
      if (sc != null && sc > callSigmaMax) callSigmaMax = sc;
    });
  }

  // ترتيب 1-4 بجانب رقم التزايد/المجموع عبر تنسيق الرقم (القيمة تبقى رقمًا)
  const rkFmt = function (n) {
    return withRank && n >= 1 && n <= 4 ? '#,##0" (' + n + ')"' : "#,##0";
  };
  const exData = state.cache[state.ticker];
  const xDP = rankMap(rows.map(function (r) { return hasDelta ? positiveDelta(r.puts[lastI], r.puts[prevI]) : null; }));
  const xDC = rankMap(rows.map(function (r) { return hasDelta ? positiveDelta(r.calls[lastI], r.calls[prevI]) : null; }));
  const xSP = rankMap(rows.map(function (r) { return hasSigma ? sumSigmaAcrossExps(exData, r.strike, "put", state.sigmaExps) : null; }));
  const xSC = rankMap(rows.map(function (r) { return hasSigma ? sumSigmaAcrossExps(exData, r.strike, "call", state.sigmaExps) : null; }));

  rows.forEach(function (r, ri) {
    const rowIdx = dataStart + ri;
    if (hasSigma && putSigmaCol) {
      const sv =
        typeof sumSigmaAcrossExps === "function"
          ? sumSigmaAcrossExps(state.cache[state.ticker], r.strike, "put", state.sigmaExps)
          : null;
      const cell = ws.getCell(rowIdx, putSigmaCol);
      cell.value = sv != null ? sv : "";
      cell.numFmt = rkFmt(xSP(sv));
      cell.font = fontN;
      cell.alignment = alignC;
      cell.border = border;
      if (sv != null && putSigmaMax > 0 && sv === putSigmaMax) cell.fill = fillMax;
      else cell.fill = fillSigma;
    }
    if (hasDelta && putDeltaCol) {
      const dlt = positiveDelta(r.puts[lastI], r.puts[prevI]);
      const cell = ws.getCell(rowIdx, putDeltaCol);
      cell.value = dlt != null ? dlt : "";
      cell.numFmt = rkFmt(xDP(dlt));
      cell.font = fontN;
      cell.alignment = alignC;
      cell.border = border;
      if (dlt != null && putDeltaMax > 0 && dlt === putDeltaMax) {
        cell.fill = fillMax;
      } else cell.fill = fillDelta;
    }
    putDateCols.forEach(function (x) {
      const val = r.puts[x.idx] || 0;
      const cell = ws.getCell(rowIdx, x.c);
      cell.value = val;
      cell.numFmt = "#,##0";
      cell.font = fontN;
      cell.alignment = alignC;
      cell.border = border;
      if (putMax[x.c] > 0 && val === putMax[x.c]) cell.fill = fillMax;
    });
    const sc = ws.getCell(rowIdx, strikeCol);
    const s = Number(r.strike);
    if (Math.abs(s - Math.round(s)) < 1e-9) {
      sc.value = Math.round(s);
      sc.numFmt = "0";
    } else {
      sc.value = Math.round(s * 100) / 100;
      sc.numFmt = "0.0";
    }
    sc.font = fontB;
    sc.alignment = alignC;
    sc.border = border;
    callDateCols.forEach(function (x) {
      const val = r.calls[x.idx] || 0;
      const cell = ws.getCell(rowIdx, x.c);
      cell.value = val;
      cell.numFmt = "#,##0";
      cell.font = fontN;
      cell.alignment = alignC;
      cell.border = border;
      if (callMax[x.c] > 0 && val === callMax[x.c]) cell.fill = fillMax;
    });
    if (hasDelta && callDeltaCol) {
      const dlt = positiveDelta(r.calls[lastI], r.calls[prevI]);
      const cell = ws.getCell(rowIdx, callDeltaCol);
      cell.value = dlt != null ? dlt : "";
      cell.numFmt = rkFmt(xDC(dlt));
      cell.font = fontN;
      cell.alignment = alignC;
      cell.border = border;
      if (dlt != null && callDeltaMax > 0 && dlt === callDeltaMax) {
        cell.fill = fillMax;
      } else cell.fill = fillDelta;
    }
    if (hasSigma && callSigmaCol) {
      const sv =
        typeof sumSigmaAcrossExps === "function"
          ? sumSigmaAcrossExps(state.cache[state.ticker], r.strike, "call", state.sigmaExps)
          : null;
      const cell = ws.getCell(rowIdx, callSigmaCol);
      cell.value = sv != null ? sv : "";
      cell.numFmt = rkFmt(xSC(sv));
      cell.font = fontN;
      cell.alignment = alignC;
      cell.border = border;
      if (sv != null && callSigmaMax > 0 && sv === callSigmaMax) cell.fill = fillMax;
      else cell.fill = fillSigma;
    }
  });

  // دمج المظلل المتجاور بلا فواصل (حدود بنفس لون التظليل)
  (function () {
    var MAXARGB = "FFEEECE1";
    var lastRow = dataStart + rows.length - 1;
    function isSh(r, c) {
      if (r < dataStart || r > lastRow || c === strikeCol || c < startCol + pad || c > contentEnd) return false;
      var f = ws.getCell(r, c).fill;
      return !!(f && f.fgColor && f.fgColor.argb === MAXARGB);
    }
    var same = { style: "thin", color: { argb: MAXARGB } };
    for (var r = dataStart; r <= lastRow; r++) {
      for (var c = startCol + pad; c <= contentEnd; c++) {
        if (!isSh(r, c)) continue;
        var b = { top: border.top, bottom: border.bottom, left: border.left, right: border.right };
        if (isSh(r, c - 1)) b.left = same;
        if (isSh(r, c + 1)) b.right = same;
        if (isSh(r - 1, c)) b.top = same;
        if (isSh(r + 1, c)) b.bottom = same;
        ws.getCell(r, c).border = b;
      }
    }
  })();

  for (let c = startCol; c <= headerEnd; c++) {
    ws.getColumn(c).width = c === strikeCol ? 12 : 9;
  }
  return headerEnd;
}

function formatExpExportChip(exp) {
  try {
    var d = new Date(String(exp) + "T12:00:00");
    var monthsAr = {
      0: "يناير", 1: "فبراير", 2: "مارس", 3: "أبريل", 4: "مايو", 5: "يونيو",
      6: "يوليو", 7: "أغسطس", 8: "سبتمبر", 9: "أكتوبر", 10: "نوفمبر", 11: "ديسمبر"
    };
    var isOpx = typeof isThirdFridayExp === "function" && isThirdFridayExp(exp);
    return {
      day: d.getDate(),
      monShort: d.toLocaleString("en", { month: "short" }),
      weekday: d.toLocaleString("en", { weekday: "short" }),
      monthKey: d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"),
      monthLabel: (monthsAr[d.getMonth()] || "") + " " + d.getFullYear(),
      sub: isOpx ? "OPX" : d.toLocaleString("en", { weekday: "short" }),
    };
  } catch (e) {
    return { day: exp, monShort: "", weekday: "", monthKey: "x", monthLabel: "", sub: "" };
  }
}


/** أول اثنين من الشهر الميلادي (بتاريخ الجهاز) */
function isFirstMondayOfMonth(d) {
  d = d || new Date();
  if (d.getDay() !== 1) return false;
  return d.getDate() <= 7;
}

function writeTawafuqToSheet(ws, startRow, startCol, data, ticker, daysLimit, strikesLimit) {
  var view = getTawafuqView(data, daysLimit, strikesLimit);
  if (!view || !view.columns || !view.columns.length) return startCol;
  var cols = view.columns;
  var rows = view.rows;
  var nCols = cols.length;
  var showDelta = !!state.showDelta;
  var showSum = isOpenSumOn();
  var pOff = showSum ? 1 : 0; // عمود مجموع PUT يحجز أول عمود (الطرف الخارجي)
  var osm = showSum ? twOpenSums(rows) : null;
  var fontB = { name: "Calibri", size: 11, bold: true, color: { argb: "FF000000" } };
  var fontN = { name: "Calibri", size: 11, color: { argb: "FF000000" } };
  var fontD = { name: "Calibri", size: 9, bold: true, color: { argb: "FF0D9488" } };
  var alignC = { horizontal: "center", vertical: "middle", wrapText: true };
  var border = {
    top: { style: "thin", color: { argb: "FFD9D9D9" } },
    bottom: { style: "thin", color: { argb: "FFD9D9D9" } },
    left: { style: "thin", color: { argb: "FFD9D9D9" } },
    right: { style: "thin", color: { argb: "FFD9D9D9" } },
  };
  var fillMax = { type: "pattern", pattern: "solid", fgColor: { argb: "FFC8C4D6" } };
  var fillOpx = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEDE9FE" } };
  var fillFri = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDBEAFE" } };
  var fillEom = { type: "pattern", pattern: "solid", fgColor: { argb: "FFCCFBF1" } };
  var fillNorm = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F9" } };
  var fillHead = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE7E6E6" } };

  function kindFill(k) {
    if (k === "opx") return fillOpx;
    if (k === "fri") return fillFri;
    if (k === "eom") return fillEom;
    return fillNorm;
  }

  var rTitle = startRow;
  var rHead = startRow + 1;
  var dataStart = startRow + 2;
  var strikeCol = startCol + pOff + nCols;
  var endCol = strikeCol + nCols + pOff; // + عمود مجموع CALL في الطرف الخارجي

  // الشيت من اليمين لليسار: الأعمدة الأقل رقماً تظهر على اليمين.
  // مثل الويب (CALL يسار — PUT يمين): PUT في الجهة التي تبدأ من startCol، وCALL بعد STRIKE.
  var fontSide = function (argb) {
    return { name: "Calibri", size: 12, bold: true, color: { argb: argb } };
  };
  var fontTitle = { name: "Calibri", size: 11, bold: true, color: { argb: "FF000000" } };

  // صف العنوان: [PUT] [اسم المؤشر + جدول الأيام فوق STRIKE] [CALL]
  for (var c = startCol; c <= endCol; c++) {
    var cell = ws.getCell(rTitle, c);
    cell.border = border;
    cell.fill = fillHead;
    cell.font = fontB;
    cell.alignment = alignC;
  }
  var putLab = ws.getCell(rTitle, startCol);
  putLab.value = "PUT";
  putLab.font = fontSide("FF6D28D9");
  var callLab = ws.getCell(rTitle, strikeCol + 1);
  callLab.value = "CALL";
  callLab.font = fontSide("FF1D4ED8");
  var titleCell = ws.getCell(rTitle, strikeCol);
  titleCell.value = (ticker || "") + "\nجدول الأيام" + (state.twAsOf ? "\n" + state.twAsOf.title : "");
  titleCell.font = fontTitle;
  if (nCols > 1) {
    try {
      ws.mergeCells(rTitle, startCol, rTitle, strikeCol - 1);
      ws.mergeCells(rTitle, strikeCol + 1, rTitle, endCol);
    } catch (eMerge) {}
  }
  try { ws.getRow(rTitle).height = state.twAsOf ? 52 : 34; } catch (eH) {}

  // رؤوس التواريخ: جهة PUT معكوسة (الأبعد يميناً) | STRIKE | جهة CALL
  for (var i = 0; i < nCols; i++) {
    var fh = formatTawafuqHeader(cols[nCols - 1 - i].exp);
    var th = ws.getCell(rHead, startCol + pOff + i);
    th.value = fh.top + (fh.sub ? "\n" + fh.sub : "");
    th.font = fontB;
    th.alignment = alignC;
    th.border = border;
    th.fill = kindFill(cols[nCols - 1 - i].kind);
  }
  var sc = ws.getCell(rHead, strikeCol);
  sc.value = "STRIKE";
  sc.font = fontB;
  sc.alignment = alignC;
  sc.border = border;
  sc.fill = fillHead;
  for (var j = 0; j < nCols; j++) {
    var fh2 = formatTawafuqHeader(cols[j].exp);
    var th2 = ws.getCell(rHead, strikeCol + 1 + j);
    th2.value = fh2.top + (fh2.sub ? "\n" + fh2.sub : "");
    th2.font = fontB;
    th2.alignment = alignC;
    th2.border = border;
    th2.fill = kindFill(cols[j].kind);
  }

  // مجموع الأوبن: رأس العمودين (PUT عند startCol — CALL عند endCol)
  var osBorder = {
    top: { style: "thin", color: { argb: "FF8EA9DB" } },
    bottom: { style: "thin", color: { argb: "FF8EA9DB" } },
    left: { style: "thin", color: { argb: "FF8EA9DB" } },
    right: { style: "thin", color: { argb: "FF8EA9DB" } },
  };
  var osFill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDDEBF7" } };
  var osFillTop = { type: "pattern", pattern: "solid", fgColor: { argb: "FFBDD7EE" } };
  var osFillHead = { type: "pattern", pattern: "solid", fgColor: { argb: "FFB4C6E7" } };
  var osInk = "FF1F3864";
  if (showSum) {
    [startCol, endCol].forEach(function (cc) {
      var oh = ws.getCell(rHead, cc);
      oh.value = "مجموع الأوبن";
      oh.font = { name: "Calibri", size: 11, bold: true, color: { argb: osInk } };
      oh.alignment = alignC;
      oh.border = osBorder;
      oh.fill = osFillHead;
    });
  }
  function writeOsCell(cell, v, rk) {
    cell.alignment = alignC;
    cell.border = osBorder;
    cell.fill = rk === 1 ? osFillTop : osFill;
    if (v == null) { cell.value = ""; return; }
    var bold = rk === 1;
    var base = { name: "Calibri", size: 11, bold: bold, color: { argb: osInk } };
    if (rk >= 1 && rk <= 4) {
      cell.value = {
        richText: [
          { text: Number(v).toLocaleString("en-US"), font: base },
          { text: "\n(" + rk + ")", font: { name: "Calibri", size: 10, bold: true, color: { argb: "FF2563EB" } } },
        ],
      };
    } else {
      cell.value = v;
      cell.numFmt = "#,##0";
      cell.font = base;
    }
  }

  // أعلى قيمة لكل عمود
  var callMax = [], putMax = [];
  for (var ci = 0; ci < nCols; ci++) {
    var mc = 0, mp = 0;
    rows.forEach(function (r) {
      if (r.calls[ci] != null && r.calls[ci] > mc) mc = r.calls[ci];
      if (r.puts[ci] != null && r.puts[ci] > mp) mp = r.puts[ci];
    });
    callMax[ci] = mc;
    putMax[ci] = mp;
  }

  // ترتيب التزايد لكل عمود (1 = نجمة، 2-4 بين قوسين) + حركة القمم والقيعان
  var rkCallX = [], rkPutX = [];
  for (var rx = 0; rx < nCols; rx++) {
    rkCallX[rx] = rankMap(rows.map(function (r) { return r.callDeltas[rx]; }));
    rkPutX[rx] = rankMap(rows.map(function (r) { return r.putDeltas[rx]; }));
  }
  var movesX = twWallMoves(rows, nCols);

  // لون هادئ للقمم/القيعان + دمج المظلل المتجاور بلا فواصل
  var wallArgb = "FFDDE3F3";
  var fillWall = { type: "pattern", pattern: "solid", fgColor: { argb: wallArgb } };
  var shPutX = rows.map(function (r) {
    var a = [];
    for (var u = 0; u < nCols; u++) {
      var q = nCols - 1 - u; // العمود u على شيت PUT = المصدر المعكوس
      a.push(!!(r.present[q] && putMax[q] > 0 && r.puts[q] === putMax[q]));
    }
    return a;
  });
  var shCallX = rows.map(function (r) {
    var a = [];
    for (var u2 = 0; u2 < nCols; u2++) {
      a.push(!!(r.present[u2] && callMax[u2] > 0 && r.calls[u2] === callMax[u2]));
    }
    return a;
  });
  function mergedBorder(sh, ri, d) {
    var same = { style: "thin", color: { argb: wallArgb } };
    var b = {
      top: border.top, bottom: border.bottom, left: border.left, right: border.right,
    };
    if (!sh[ri][d]) return b;
    if (d > 0 && sh[ri][d - 1]) b.left = same;
    if (d < nCols - 1 && sh[ri][d + 1]) b.right = same;
    if (ri > 0 && sh[ri - 1][d]) b.top = same;
    if (ri < rows.length - 1 && sh[ri + 1][d]) b.bottom = same;
    return b;
  }

  // يبني قيمة الخلية: رقم عادي، أو نص منسّق (OI + تزايد + نجمة/ترتيب + سهم الحركة)
  function buildCellValue(oi, dlt, rk, move, isBold) {
    var hasDlt = showDelta && dlt != null && dlt > 0;
    var hasMove = move != null && move !== 0;
    if (!hasDlt && !hasMove) return { plain: true };
    var base = { name: "Calibri", size: 11, bold: !!isBold, color: { argb: "FF000000" } };
    var parts = [{ text: oi.toLocaleString(), font: base }];
    if (hasDlt) {
      parts.push({ text: "\n", font: base });
      if (rk === 1) {
        parts.push({ text: "\u2605 ", font: { name: "Segoe UI Symbol", size: 11, bold: true, color: { argb: "FFD9A21B" } } });
      }
      parts.push({ text: "+" + dlt.toLocaleString(), font: base });
      if (rk >= 2 && rk <= 4) {
        parts.push({ text: " (" + rk + ")", font: { name: "Calibri", size: 10, color: { argb: "FF64748B" } } });
      }
    }
    if (hasMove) {
      parts.push({ text: "\n", font: base });
      parts.push({
        text: twMoveText(move),
        font: {
          name: "Segoe UI Symbol", size: 10, bold: true,
          color: { argb: move > 0 ? "FF16A34A" : "FFDC2626" },
        },
      });
    }
    return { plain: false, value: { richText: parts } };
  }

  rows.forEach(function (r, ri) {
    var rowIdx = dataStart + ri;
    // PUT على جهة startCol (معكوس)
    for (var ic = 0; ic < nCols; ic++) {
      var srcI = nCols - 1 - ic;
      var cell = ws.getCell(rowIdx, startCol + pOff + ic);
      cell.alignment = alignC;
      cell.fill = kindFill(cols[srcI].kind);
      cell.border = mergedBorder(shPutX, ri, ic);
      if (!r.present[srcI] || r.puts[srcI] == null || r.puts[srcI] === 0) {
        cell.value = "";
        continue;
      }
      var oi = r.puts[srcI];
      var isMax = putMax[srcI] > 0 && oi === putMax[srcI];
      var mvp = movesX.put[srcI];
      var cv = buildCellValue(
        oi, r.putDeltas[srcI], rkPutX[srcI](r.putDeltas[srcI]),
        isMax && mvp && mvp.strike === r.strike ? mvp.diff : null, isMax
      );
      if (cv.plain) {
        cell.value = oi;
        cell.numFmt = "#,##0";
      } else {
        cell.value = cv.value;
      }
      cell.font = isMax ? fontB : fontN;
      if (isMax) cell.fill = fillWall;
    }
    var strikeCell = ws.getCell(rowIdx, strikeCol);
    strikeCell.value = r.strike;
    strikeCell.font = fontB;
    strikeCell.alignment = alignC;
    strikeCell.border = border;
    // CALL بعد STRIKE
    for (var ip = 0; ip < nCols; ip++) {
      var cellp = ws.getCell(rowIdx, strikeCol + 1 + ip);
      cellp.alignment = alignC;
      cellp.fill = kindFill(cols[ip].kind);
      cellp.border = mergedBorder(shCallX, ri, ip);
      if (!r.present[ip] || r.calls[ip] == null || r.calls[ip] === 0) {
        cellp.value = "";
        continue;
      }
      var oip = r.calls[ip];
      var isMaxP = callMax[ip] > 0 && oip === callMax[ip];
      var mvc = movesX.call[ip];
      var cvp = buildCellValue(
        oip, r.callDeltas[ip], rkCallX[ip](r.callDeltas[ip]),
        isMaxP && mvc && mvc.strike === r.strike ? mvc.diff : null, isMaxP
      );
      if (cvp.plain) {
        cellp.value = oip;
        cellp.numFmt = "#,##0";
      } else {
        cellp.value = cvp.value;
      }
      cellp.font = isMaxP ? fontB : fontN;
      if (isMaxP) cellp.fill = fillWall;
    }
    if (showSum) {
      writeOsCell(ws.getCell(rowIdx, startCol), osm.put[ri], osm.rkPut(osm.put[ri]));
      writeOsCell(ws.getCell(rowIdx, endCol), osm.call[ri], osm.rkCall(osm.call[ri]));
    }
  });

  for (var w = startCol; w <= endCol; w++) {
    ws.getColumn(w).width = w === strikeCol ? 14 : 9;
  }
  if (showSum) {
    ws.getColumn(startCol).width = 15;
    ws.getColumn(endCol).width = 15;
  }
  return endCol;
}

function openExportDialog() {
  const data = state.cache[state.ticker];
  if (!data) {
    setStatus("لا بيانات — اختر مؤشرًا وحدّث العرض", "err");
    return;
  }
  if (typeof ExcelJS === "undefined") {
    setStatus("مكتبة Excel لم تُحمّل — تحقق من الإنترنت", "err");
    return;
  }
  const modal = $("#exportModal");
  const body = $("#exportBody");
  if (!modal || !body) {
    setStatus("نافذة التصدير غير متوفرة", "err");
    return;
  }
  const allExps = Object.keys(data.by_expiration || {}).sort();
  const exps = futureExpirations(allExps);
  if (!exps.length) {
    setStatus("لا تواريخ انتهاء متاحة من اليوم فصاعدًا", "err");
    return;
  }
  const curExp = state.expiration;

  // تجميع حسب الشهر
  const groups = {};
  const order = [];
  exps.forEach(function (exp) {
    const meta = formatExpExportChip(exp);
    if (!groups[meta.monthKey]) {
      groups[meta.monthKey] = { label: meta.monthLabel, items: [] };
      order.push(meta.monthKey);
    }
    groups[meta.monthKey].items.push({ exp: exp, meta: meta });
  });

  let html = "";
  html += '<div class="exp-export-top">';
  html += '<div class="exp-export-heading">';
  html += '<div class="exp-export-title">' + (state.ticker || "") + "</div>";
  if (isFirstMondayOfMonth(new Date())) {
    html += '<div class="exp-month-tip">بداية شهر جديد — مناسبة لتصدير ما يهمّك</div>';
  }
  html += "</div>";
  html += '<button type="button" class="btn-sm exp-select-all" id="expSelectAll">تحديد الكل</button>';
  html += "</div>";

  html += '<div class="exp-month-list">';
  // شريط خاص: اليوم بالسابق + جدول الأيام (نفس المقاس والشكل)
  html += '<div class="exp-month exp-series-row-block">';
  html += '<div class="exp-month-dates">';
  html +=
    '<button type="button" class="exp-date-chip exp-series-chip" data-exp="__SERIES_PREV__">' +
    '<span class="d">اليوم بالسابق</span><span class="s">مقارنة يومية</span></button>';
  html +=
    '<button type="button" class="exp-date-chip exp-series-chip" data-exp="__TAWAFUQ__">' +
    '<span class="d">جدول الأيام</span><span class="s">انتهاءات قادمة</span></button>';
  if (isTotalUnlocked()) {
    html +=
      '<button type="button" class="exp-date-chip exp-series-chip" data-exp="__TOT__">' +
      '<span class="d">المجموع ككل</span><span class="s">كل يوم تحديث</span></button>';
  }
  html += "</div></div>";
  order.forEach(function (key) {
    const g = groups[key];
    html += '<div class="exp-month">';
    html += '<div class="exp-month-title">' + (g.label || key) + "</div>";
    html += '<div class="exp-month-dates">';
    // شريحة «الكل» لتحديد كل تواريخ هذا الشهر (بدون نص تحتها)
    html +=
      '<button type="button" class="exp-date-chip exp-month-all" data-monthall="' +
      key +
      '"><span class="d">الكل</span><span class="s">&nbsp;</span></button>';
    g.items.forEach(function (it) {
      const on = it.exp === curExp ? " on" : "";
      html +=
        '<button type="button" class="exp-date-chip' +
        on +
        '" data-exp="' +
        it.exp +
        '">' +
        '<span class="d">' +
        it.meta.day +
        (it.meta.monShort ? " " + it.meta.monShort : "") +
        "</span>" +
        '<span class="s">' +
        it.meta.sub +
        "</span></button>";
    });
    html += "</div></div>";
  });
  html += "</div>";

  // شريط موحّد: Days + Strikes + الوضع + Excel
  html += '<div class="exp-unified-bar">';
  html += '<span class="lab">Days</span>';
  ["2", "3", "5", "10", "ALL"].forEach(function (d) {
    const on = String(state.days) === d ? " on" : "";
    html +=
      '<button type="button" class="chip' +
      on +
      '" data-edays="' +
      d +
      '">' +
      d +
      "</button>";
  });
  html +=
    '<input type="number" min="1" id="expDaysFree" class="exp-days-free" ' +
    'title="عدد مخصص" inputmode="numeric" />';
  html += '<span class="lab">Strikes</span>';
  ["50", "100", "ALL"].forEach(function (s) {
    const curS =
      ["50", "100", "ALL"].indexOf(String(state.strikes)) >= 0
        ? String(state.strikes)
        : (parseInt(state.strikes, 10) > 0 ? String(parseInt(state.strikes, 10)) : "50");
    const on = curS === s ? " on" : "";
    html +=
      '<button type="button" class="chip' +
      on +
      '" data-estrikes="' +
      s +
      '">' +
      s +
      "</button>";
  });
  html +=
    '<button type="button" class="chip on" data-emode="single">صفحة واحدة</button>';
  html +=
    '<button type="button" class="chip" data-emode="multi">متعددة</button>';
  html +=
    '<button type="button" class="btn btn-teal exp-do-inline" id="expDoBtn">Excel</button>';
  html += "</div>";
  html += '<p id="expStatus" class="exp-status"></p>';

  body.innerHTML = html;
  modal.classList.remove("hidden");

  // إن كنا في وضع جدول الأيام — فعّل بطاقة جدول الأيام تلقائياً
  if (state.tawafuqMode) {
    var autoTw = body.querySelector('[data-exp="__TAWAFUQ__"]');
    if (autoTw) {
      body.querySelectorAll(".exp-date-chip.on").forEach(function (c) {
        c.classList.remove("on");
      });
      autoTw.classList.add("on");
    }
  }

  if (state.totMode && isTotalUnlocked()) {
    var autoTot = body.querySelector('[data-exp="__TOT__"]');
    if (autoTot) {
      body.querySelectorAll(".exp-date-chip.on").forEach(function (c) {
        c.classList.remove("on");
      });
      autoTot.classList.add("on");
    }
  }

  let emode = "single";
  let edays = String(state.days || "2");
  let estrikes =
    ["50", "100", "ALL"].indexOf(String(state.strikes)) >= 0
      ? String(state.strikes)
      : (parseInt(state.strikes, 10) > 0 ? String(parseInt(state.strikes, 10)) : "50");

  // التاريخ الحالي يكون محدداً تلقائياً؛ إذا اخترت «جدول الأيام» أو «اليوم بالسابق» دون أن تلمس
  // أي تاريخ بنفسك، نلغي التحديد التلقائي حتى لا يُصدَّر جدول إضافي لم تطلبه
  var touchedDates = false;
  // مزامنة شريحة «الكل» لكل شهر: تضيء عندما تكون كل تواريخ الشهر محددة
  function syncMonthAll() {
    body.querySelectorAll(".exp-month-all").forEach(function (allBtn) {
      var box = allBtn.parentNode;
      var items = box.querySelectorAll(".exp-date-chip[data-exp]");
      var allOn = items.length > 0 && Array.prototype.every.call(items, function (c) {
        return c.classList.contains("on");
      });
      allBtn.classList.toggle("on", allOn);
    });
  }
  body.querySelectorAll(".exp-month-all").forEach(function (allBtn) {
    allBtn.onclick = function () {
      var box = allBtn.parentNode;
      var items = box.querySelectorAll(".exp-date-chip[data-exp]");
      var allOn = items.length > 0 && Array.prototype.every.call(items, function (c) {
        return c.classList.contains("on");
      });
      items.forEach(function (c) {
        c.classList.toggle("on", !allOn);
      });
      touchedDates = true;
      syncMonthAll();
      setTimeout(showSelNow, 0);
    };
  });
  body.querySelectorAll(".exp-date-chip[data-exp]").forEach(function (btn) {
    btn.onclick = function () {
      var special = btn.classList.contains("exp-series-chip");
      var turningOn = !btn.classList.contains("on");
      btn.classList.toggle("on");
      if (!special) touchedDates = true;
      if (special && turningOn && !touchedDates) {
        body.querySelectorAll(".exp-date-chip.on").forEach(function (c) {
          if (!c.classList.contains("exp-series-chip")) c.classList.remove("on");
        });
      }
      syncMonthAll();
    };
  });

  body.querySelectorAll("[data-emode]").forEach(function (btn) {
    btn.onclick = function () {
      emode = btn.getAttribute("data-emode");
      body.querySelectorAll("[data-emode]").forEach(function (b) {
        b.classList.toggle("on", b === btn);
      });
    };
  });
  body.querySelectorAll("[data-edays]").forEach(function (btn) {
    btn.onclick = function () {
      edays = btn.getAttribute("data-edays");
      body.querySelectorAll("[data-edays]").forEach(function (b) {
        b.classList.toggle("on", b === btn);
      });
      var free = body.querySelector("#expDaysFree");
      if (free) free.value = "";
    };
  });
  var freeDays = body.querySelector("#expDaysFree");
  if (freeDays) {
    freeDays.addEventListener("change", function () {
      var v = parseInt(freeDays.value, 10);
      if (isFinite(v) && v >= 1) {
        edays = String(v);
        body.querySelectorAll("[data-edays]").forEach(function (b) {
          b.classList.remove("on");
        });
      }
    });
    freeDays.addEventListener("keydown", function (e) {
      if (e.key === "Enter") freeDays.blur();
    });
  }
  body.querySelectorAll("[data-estrikes]").forEach(function (btn) {
    btn.onclick = function () {
      estrikes = btn.getAttribute("data-estrikes");
      body.querySelectorAll("[data-estrikes]").forEach(function (b) {
        b.classList.toggle("on", b === btn);
      });
    };
  });

  const selAll = $("#expSelectAll");
  if (selAll) {
    selAll.onclick = function () {
      const chips = body.querySelectorAll(".exp-date-chip[data-exp]");
      const allOn = Array.prototype.every.call(chips, function (c) {
        return c.classList.contains("on");
      });
      chips.forEach(function (c) {
        c.classList.toggle("on", !allOn);
      });
      syncMonthAll();
    };
  }

  const doBtn = $("#expDoBtn");
  if (doBtn) {
    doBtn.onclick = function () {
      runExportFromDialog(emode, edays, estrikes);
    };
  }
  // سطر حي يعرض ما سيُصدَّر قبل الضغط على Excel
  function showSelNow() {
    var st0 = $("#expStatus");
    if (!st0) return;
    var names = [];
    body.querySelectorAll(".exp-date-chip.on[data-exp]").forEach(function (c) {
      var e = c.getAttribute("data-exp");
      names.push(e === "__TAWAFUQ__" ? "جدول الأيام" : e === "__TOT__" ? "المجموع ككل" : e === "__SERIES_PREV__" ? "اليوم بالسابق" : e);
    });
    st0.textContent = "المحدد الآن: " + (names.length ? names.join("، ") : "لا شيء");
  }
  body.querySelectorAll(".exp-date-chip[data-exp]").forEach(function (c) {
    c.addEventListener("click", function () { setTimeout(showSelNow, 0); });
  });
  var selAllBtn = $("#expSelectAll");
  if (selAllBtn) selAllBtn.addEventListener("click", function () { setTimeout(showSelNow, 0); });
  showSelNow();
  syncMonthAll();
}

function closeExportDialog() {
  const modal = $("#exportModal");
  if (modal) modal.classList.add("hidden");
}

function runExportFromDialog(emode, edays, estrikes, forcedChosen) {
  const data = state.cache[state.ticker];
  const body = $("#exportBody");
  const st = $("#expStatus");
  if (body) {
    var freeEl0 = body.querySelector("#expDaysFree");
    if (freeEl0 && freeEl0.value) {
      var fv0 = parseInt(freeEl0.value, 10);
      if (isFinite(fv0) && fv0 >= 1) edays = String(fv0);
    }
  }
  const chosen = [];
  if (forcedChosen && forcedChosen.length) {
    // تصدير مباشر لعنصر محدد بدون الاعتماد على حالة الأزرار في النافذة
    forcedChosen.forEach(function (e) { chosen.push(e); });
  } else if (body) {
    body.querySelectorAll(".exp-date-chip.on[data-exp]").forEach(function (chip) {
      chosen.push(chip.getAttribute("data-exp"));
    });
    // توافق قديم إن وُجدت checkboxes
    if (!chosen.length) {
      body.querySelectorAll("input[data-exp]:checked").forEach(function (cb) {
        chosen.push(cb.getAttribute("data-exp"));
      });
    }
  }
  if (!chosen.length) {
    if (st) st.textContent = "اختر تاريخ انتهاء واحدًا على الأقل";
    return;
  }
  if (st) st.textContent = "جاري إنشاء الملف…";

  try {
    const wb = new ExcelJS.Workbook();
    const GAP = 4;
    const showDelta = !!state.showDelta;

    function sheetNameFor(exp) {
      if (exp === "__SERIES_PREV__") return "Series";
      if (exp === "__TAWAFUQ__") return "جدول الأيام";
      if (exp === "__TOT__") return "المجموع ككل";
      return String(exp).slice(0, 31);
    }

    // يكتب جدول الأيام في الورقة المعطاة ويعيد آخر عمود، أو 0 عند عدم وجود بيانات
    function writeDaysTable(ws, startCol, data, edays, estrikes) {
      var daysTry = [edays, "ALL", "10", "5", "2"];
      for (var di = 0; di < daysTry.length; di++) {
        var d = daysTry[di];
        if (d == null || d === "") continue;
        var ret = writeTawafuqToSheet(ws, 2, startCol, data, state.ticker, d, estrikes);
        if (typeof ret === "number" && ret > startCol) return ret;
      }
      // محاولة أخيرة بدون حد سترايك
      var ret2 = writeTawafuqToSheet(ws, 2, startCol, data, state.ticker, "ALL", "ALL");
      return typeof ret2 === "number" && ret2 > startCol ? ret2 : 0;
    }

    var hasTw = chosen.indexOf("__TAWAFUQ__") >= 0;
    var hasSeries = chosen.indexOf("__SERIES_PREV__") >= 0;
    var hasTot = chosen.indexOf("__TOT__") >= 0 && isTotalUnlocked();
    var normals = chosen.filter(function (e) {
      return e !== "__TAWAFUQ__" && e !== "__SERIES_PREV__" && e !== "__TOT__";
    });

    // وضع «صفحة واحدة»: كل الجداول في ورقة Export (جدول الأيام أولاً) مثل النسخة الخاصة
    // وضع «متعددة»: ورقة مستقلة باسم «جدول الأيام»
    var twOk = false;
    var twErr = "";
    var wsMain = null;
    var mainCol = 2;
    if (emode !== "multi" && (hasTw || hasTot || normals.length)) {
      wsMain = wb.addWorksheet("Export", { views: [{ rightToLeft: true }] });
    }

    // 1) جدول الأيام أولاً دائماً
    if (hasTw) {
      try {
        var wsTw = wsMain;
        var twStart = mainCol;
        if (emode === "multi") {
          wsTw = wb.addWorksheet("جدول الأيام", {
            views: [{ rightToLeft: true }],
            properties: { tabColor: { argb: "FF0D9488" } },
          });
          twStart = 2;
        }
        var twLast = writeDaysTable(wsTw, twStart, data, edays, estrikes);
        if (twLast) {
          twOk = true;
          if (emode !== "multi") mainCol = twLast + 1 + GAP;
        } else {
          wsTw.getCell(2, twStart).value = (state.ticker || "") + " | جدول الأيام — لا بيانات متاحة";
        }
      } catch (eTw) {
        twErr = eTw && eTw.message ? eTw.message : String(eTw);
        if (typeof console !== "undefined") console.error("days-table export failed", eTw);
      }
    }

    // 1-ب) المجموع ككل (النسخة المخفية الثانية)
    var totOk = false;
    if (hasTot) {
      try {
        var wsTot = wsMain, totStart = mainCol;
        if (emode === "multi") {
          wsTot = wb.addWorksheet("المجموع ككل", { views: [{ rightToLeft: true }], properties: { tabColor: { argb: "FF0EA5E9" } } });
          totStart = 2;
        }
        var totLast = writeTotToSheet(wsTot, 2, totStart, data, state.ticker, edays, estrikes);
        if (typeof totLast === "number" && totLast > totStart) {
          totOk = true;
          if (emode !== "multi") mainCol = totLast + 1 + GAP;
        } else {
          wsTot.getCell(2, totStart).value = (state.ticker || "") + " | المجموع ككل — لا بيانات متاحة";
        }
      } catch (eTot) {
        if (typeof console !== "undefined") console.error("total export failed", eTot);
      }
    }

    // 2) اليوم بالسابق
    if (hasSeries) {
      var sv2 = typeof getSeriesPrevDayView === "function" ? getSeriesPrevDayView(data) : null;
      if (sv2) {
        var wsS2 = wb.addWorksheet("Series", {
          views: [{ rightToLeft: true }],
        });
        writeOiTableToSheet(wsS2, 2, 2, sv2, state.ticker, showDelta);
      }
    }

    // 3) تواريخ الانتهاء
    if (emode === "multi") {
      normals.forEach(function (exp) {
        var viewM = getViewRowsFor(data, exp, edays, estrikes);
        if (!viewM) return;
        var wsM = wb.addWorksheet(sheetNameFor(exp), {
          views: [{ rightToLeft: true }],
        });
        writeOiTableToSheet(wsM, 2, 2, viewM, state.ticker, showDelta, true);
      });
    } else if (normals.length && wsMain) {
      var col = mainCol;
      normals.forEach(function (exp) {
        var viewN = getViewRowsFor(data, exp, edays, estrikes);
        if (!viewN) return;
        var last = writeOiTableToSheet(wsMain, 2, col, viewN, state.ticker, showDelta, true);
        col = (typeof last === "number" ? last : col) + 1 + GAP;
      });
    }

    var twNote = "";
    if (hasTw) {
      twNote = twOk
        ? " — تم تصدير جدول الأيام ✓"
        : twErr
        ? " — خطأ في جدول الأيام: " + twErr
        : " — تحذير: جدول الأيام بدون بيانات";
    }

    if (wb.worksheets.length === 0) {

      if (st) st.textContent = "لا بيانات للجداول المختارة";
      return;
    }

    const fname =
      state.ticker +
      "_Exp_D" +
      edays +
      "_S" +
      estrikes +
      "_" +
      new Date().toISOString().slice(0, 10) +
      ".xlsx";

    wb.xlsx.writeBuffer().then(function (buffer) {
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      if (typeof saveAs === "function") {
        saveAs(blob, fname);
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = fname;
        a.click();
        URL.revokeObjectURL(a.href);
      }
      if (st) st.textContent = hasTw && !twOk ? "تم التصدير — تنبيه: " + (twErr ? "خطأ في جدول الأيام: " + twErr : "جدول الأيام بدون بيانات") : "تم التصدير";
      setStatus("تم التصدير", "ok");
    }).catch(function (err) {
      if (st) st.textContent = "خطأ: " + (err && err.message ? err.message : err);
      setStatus("خطأ تصدير: " + (err && err.message ? err.message : err), "err");
    });
  } catch (err) {
    if (st) st.textContent = "خطأ: " + (err && err.message ? err.message : err);
  }
}


function exportExcel() {
  openExportDialog();
}

// —— سعر مباشر للشريط الأخضر (ويب فقط، مع قيود الاستضافة الثابتة) ——
const YAHOO_MAP = { SPY: "SPY", QQQ: "QQQ", IWM: "IWM", GLD: "GLD", SPX: "^GSPC" };
let liveTimer = null;

function isUsMarketHours() {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      weekday: "short", hour: "numeric", minute: "numeric", hour12: false,
    }).formatToParts(new Date());
    const map = {};
    parts.forEach(function (p) { map[p.type] = p.value; });
    const wd = map.weekday;
    if (wd === "Sat" || wd === "Sun") return false;
    const h = parseInt(map.hour, 10);
    const m = parseInt(map.minute, 10);
    const mins = h * 60 + m;
    // 9:30–16:00 ET
    return mins >= 9 * 60 + 30 && mins <= 16 * 60;
  } catch (e) {
    return false;
  }
}


async function fetchSessionClose(ticker) {
  /**
   * إغلاق آخر جلسة مكتملة من Yahoo (مع وكيل CORS عند الحاجة):
   * - يقرأ الشموع اليومية
   * - إن كان آخر يوم close=null يستخدم regularMarketPrice
   * - يعيد آخر إغلاق ≤ أمس (جلسة مكتملة)
   */
  try {
    var symbol = (typeof YAHOO_MAP !== "undefined" && YAHOO_MAP[ticker]) ? YAHOO_MAP[ticker] : ticker;
    if (ticker === "SPX") symbol = "^GSPC";
    if (ticker === "NDX") symbol = "^NDX";
    var url =
      "https://query1.finance.yahoo.com/v8/finance/chart/" +
      encodeURIComponent(symbol) +
      "?range=15d&interval=1d";
    async function loadJson(u) {
      try {
        var r = await fetch(u);
        if (!r.ok) return null;
        return await r.json();
      } catch (e) {
        return null;
      }
    }
    var j = await loadJson(url);
    if (!j) {
      j = await loadJson("https://api.allorigins.win/raw?url=" + encodeURIComponent(url));
    }
    if (!j) return null;
    var result = j && j.chart && j.chart.result && j.chart.result[0];
    if (!result) return null;
    var ts = result.timestamp || [];
    var quotes = (result.indicators && result.indicators.quote && result.indicators.quote[0]) || {};
    var closes = quotes.close || [];
    var meta = result.meta || {};
    var rmp = meta.regularMarketPrice;
    var rows = [];
    for (var i = 0; i < ts.length; i++) {
      var c = closes[i];
      // تاريخ تقريبي من timestamp (Yahoo daily عادةً بتوقيت السوق)
      var d = new Date(ts[i] * 1000);
      // استخدم تاريخ تقويم محلي UTC-date من الـ timestamp
      var y = d.getUTCFullYear(), m = d.getUTCMonth(), day = d.getUTCDate();
      var key = y + "-" + String(m + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0");
      var val = (c != null && !isNaN(Number(c)) && Number(c) > 0) ? Number(c) : null;
      rows.push({ key: key, date: new Date(Date.UTC(y, m, day)), val: val });
    }
    // املأ آخر شريط الناقص
    if (rows.length && rows[rows.length - 1].val == null && rmp != null && !isNaN(Number(rmp)) && Number(rmp) > 0) {
      rows[rows.length - 1].val = Number(rmp);
    }
    var valid = rows.filter(function (r) { return r.val != null; });
    if (!valid.length) {
      if (rmp != null && !isNaN(Number(rmp)) && Number(rmp) > 0) return Number(rmp);
      return null;
    }
    // آخر جلسة مكتملة: آخر شريط صالح
    // (إذا السوق مفتوح اليوم وآخر شريط = اليوم بسعر لحظي، نفضّل الشريط السابق إن وُجد)
    var last = valid[valid.length - 1];
    var today = new Date();
    var todayKey =
      today.getUTCFullYear() +
      "-" +
      String(today.getUTCMonth() + 1).padStart(2, "0") +
      "-" +
      String(today.getUTCDate()).padStart(2, "0");
    // إن كان آخر شريط هو "اليوم" وما زال الجلسة جارية، خذ السابق
    if (last.key === todayKey && valid.length >= 2) {
      // أثناء الجلسة: الإغلاق المعروض = إغلاق أمس
      return valid[valid.length - 2].val;
    }
    return last.val;
  } catch (e) {
    return null;
  }
}


async function fetchLivePrice(ticker) {
  const sym = YAHOO_MAP[ticker] || ticker;
  const yahoo =
    "https://query1.finance.yahoo.com/v8/finance/chart/" +
    encodeURIComponent(sym) +
    "?interval=1m&range=1d";
  // محاولة مباشرة ثم عبر وكيل CORS بسيط عند الفشل
  async function fromUrl(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error("http " + res.status);
    return res.json();
  }
  let json;
  try {
    json = await fromUrl(yahoo);
  } catch (e1) {
    try {
      json = await fromUrl(
        "https://api.allorigins.win/raw?url=" + encodeURIComponent(yahoo)
      );
    } catch (e2) {
      return null;
    }
  }
  try {
    const meta = json.chart.result[0].meta;
    const p = meta.regularMarketPrice || meta.postMarketPrice || meta.previousClose;
    return p != null ? Number(p) : null;
  } catch (e) {
    return null;
  }
}

function estimateCloseFromRows(data) {
  try {
    if (!data || !data.by_expiration) return null;
    var exp = state.expiration || (data.expirations && data.expirations[0]);
    if (!exp) return null;
    var block = data.by_expiration[exp];
    if (!block || !block.rows || !block.rows.length) return null;
    var bestS = null, bestT = -1;
    var lastIdx = (data.pull_dates || []).length - 1;
    if (lastIdx < 0) lastIdx = 0;
    block.rows.forEach(function (r) {
      var c = 0, p = 0;
      if (r.calls && r.calls.length) c = r.calls[Math.min(lastIdx, r.calls.length - 1)] || 0;
      if (r.puts && r.puts.length) p = r.puts[Math.min(lastIdx, r.puts.length - 1)] || 0;
      var tot = c + p;
      if (tot > bestT) {
        bestT = tot;
        bestS = r.strike;
      }
    });
    return bestS != null ? Number(bestS) : null;
  } catch (e) {
    return null;
  }
}

function effectiveClose(data) {
  if (state.livePrice != null && !isNaN(Number(state.livePrice))) {
    return Number(state.livePrice);
  }
  if (state.sessionClose != null && state.sessionCloseTicker === state.ticker && !isNaN(Number(state.sessionClose))) {
    return Number(state.sessionClose);
  }
  if (data && data.close != null && !isNaN(Number(data.close)) && Number(data.close) > 0) {
    return Number(data.close);
  }
  if (data && data.closes && typeof data.closes === "object") {
    var keys = Object.keys(data.closes);
    for (var i = keys.length - 1; i >= 0; i--) {
      var v = Number(data.closes[keys[i]]);
      if (!isNaN(v) && v > 0) return v;
    }
  }
  var est = estimateCloseFromRows(data);
  if (est != null && !isNaN(est)) return est;
  return null;
}



async function refreshLivePrice() {
  if (!isUsMarketHours()) {
    state.livePrice = null;
    return;
  }
  const tkLP = state.ticker;
  const p = await fetchLivePrice(tkLP);
  if (p != null && state.ticker === tkLP) {
    state.livePrice = p;
    renderTable();
  }
}

function startLivePriceLoop() {
  if (liveTimer) clearInterval(liveTimer);
  refreshLivePrice();
  liveTimer = setInterval(refreshLivePrice, 60000); // كل دقيقة أثناء الجلسة
}


function toggleTheme() {
  state.dark = true;
  applyTheme();
}

function init() {
  state.dark = true;
  try { localStorage.setItem("oi-theme", "dark"); } catch (e) {}
  applyTheme();
  renderTickers();
  renderChips("#daysRow", ["2", "3", "5", "10", "ALL"], "days");
  renderChips("#strikesRow", ["30", "50", "ALL"], "strikes");
  
  // ترتيب مثل الخاص: اليوم بالسابق | جدول الأيام | الانتهاء | التاريخ
  (function layoutExpSeriesRow() {
    var controls = document.querySelector(".controls");
    if (!controls) return;

    var seriesBtn = $("#seriesBtn");
    var expLabel =
      document.querySelector("label.exp-label") ||
      document.querySelector("label[for='expSelect']");
    var expSelect = $("#expSelect");
    var expDd = $("#expDropdown");
    var tw = $("#tawafuqBtn");
    if (!tw) {
      tw = document.createElement("button");
      tw.id = "tawafuqBtn";
      tw.type = "button";
      tw.className = "series-btn tawafuq-btn";
      tw.title = "جدول الأيام";
      tw.textContent = "جدول الأيام";
    }

    var host = document.querySelector(".exp-series-row");
    if (!host) {
      host = document.createElement("div");
      host.className = "exp-series-row";
    }

    if (seriesBtn) host.appendChild(seriesBtn);
    host.appendChild(tw);
    if (expLabel) host.appendChild(expLabel);
    if (expSelect) host.appendChild(expSelect);
    if (expDd) host.appendChild(expDd);

    var daysLab = null;
    Array.prototype.forEach.call(controls.children, function (ch) {
      if (ch.tagName === "LABEL" && (ch.textContent || "").trim() === "Days") daysLab = ch;
    });
    if (daysLab) controls.insertBefore(host, daysLab);
    else if (!host.parentNode) controls.appendChild(host);

    var wrap = document.querySelector(".select-exp-series");
    if (wrap && !wrap.children.length) wrap.style.display = "none";

    host.style.cssText =
      "display:flex!important;flex-direction:row!important;align-items:center!important;" +
      "flex-wrap:nowrap!important;gap:8px!important;direction:ltr!important;";

    function styleTab(b) {
      if (!b) return;
      b.style.setProperty("border-bottom", "none", "important");
      b.style.setProperty("text-decoration", "none", "important");
      b.style.setProperty("cursor", "pointer", "important");
      b.style.setProperty("background", "transparent", "important");
    }
    styleTab(seriesBtn);
    styleTab(tw);
  })();






  if ($("#seriesBtn")) {
    $("#seriesBtn").onclick = function () {
      state.seriesMode = !state.seriesMode;
      if (state.seriesMode) {
        clearTotMode();
        state.x3Mode = false;
        state.tawafuqMode = false;
        var xb = $("#x3Btn");
        if (xb) xb.classList.remove("active");
        var tw = $("#tawafuqBtn");
        if (tw) tw.classList.remove("active");
      }
      $("#seriesBtn").classList.toggle("active", state.seriesMode);
      var _sb = $("#seriesBtn");
      if (_sb) {
        _sb.style.setProperty("border-bottom", "none", "important");
        _sb.style.setProperty("text-decoration", "none", "important");
      }
      renderTable();
    };
  }
  if ($("#tawafuqBtn")) {
    $("#tawafuqBtn").onclick = function () {
      state.tawafuqMode = !state.tawafuqMode;
      if (state.tawafuqMode) {
        clearTotMode();
        state.seriesMode = false;
        state.x3Mode = false;
        var sb = $("#seriesBtn");
        if (sb) sb.classList.remove("active");
        var xb = $("#x3Btn");
        if (xb) xb.classList.remove("active");
        if (!state.days || state.days === "ALL") state.days = "5";
        renderChips("#daysRow", ["2", "3", "5", "10", "ALL"], "days");
      }
      $("#tawafuqBtn").classList.toggle("active", state.tawafuqMode);
      var _tw = $("#tawafuqBtn");
      if (_tw) {
        _tw.style.setProperty("border-bottom", "none", "important");
        _tw.style.setProperty("text-decoration", "none", "important");
      }
      renderTable();
    };
  }

if ($("#expSelect")) {
    $("#expSelect").onchange = function (e) {
      try {
        state.expiration = e.target.value || null;
        clearTotMode();
        state.seriesMode = false;
        state.tawafuqMode = false;
        var sb = $("#seriesBtn"); if (sb) sb.classList.remove("active");
        var tw = $("#tawafuqBtn"); if (tw) tw.classList.remove("active");
        syncExpDropdownLabel();
        renderTable();
      } catch (err) {}
    };
  }
  if ($("#x3Btn")) {
    $("#x3Btn").onclick = function () {
      state.x3Mode = !state.x3Mode;
      if (state.x3Mode) { clearTotMode(); state.seriesMode = false; state.tawafuqMode = false; var sb = $("#seriesBtn"); if (sb) sb.classList.remove("active"); var tw = $("#tawafuqBtn"); if (tw) tw.classList.remove("active"); }
      $("#x3Btn").classList.toggle("active", state.x3Mode);
      renderTable();
    };
  }
  tryConsumeSigmaUnlockFromUrl();
  if (isTotalUnlocked()) renderStocksDropdown();
  injectSigmaButtonIfUnlocked();
  injectTotalTabIfUnlocked();
  try {
    if (localStorage.getItem("oi-spx5k") === "1") state.spx5k = true;
  } catch (e) {}
  injectSpx5kButton();
  $("#deltaBtn").onclick = function () {
    state.showDelta = !state.showDelta;
    $("#deltaBtn").classList.toggle("active", state.showDelta);
    renderTable();
  };
  $("#exportBtn").onclick = function () {
    try {
      exportExcel();
    } catch (err) {
      setStatus("خطأ تصدير: " + (err && err.message ? err.message : err), "err");
      console.error(err);
    }
  };
  if ($("#themeSwitch")) $("#themeSwitch").onclick = toggleTheme;
  if ($("#mapBtn")) $("#mapBtn").onclick = function () { openMap(); };

  if ($("#archiveBtn")) $("#archiveBtn").onclick = function () { openArchive(); };
  if ($("#archiveClose")) $("#archiveClose").onclick = closeArchive;
  if ($("#archiveModal")) $("#archiveModal").addEventListener("click", function (e) {
    if (e.target.id === "archiveModal") closeArchive();
  });
  if ($("#archDeltaBtn")) $("#archDeltaBtn").onclick = function () {
    state.archShowDelta = !state.archShowDelta;
    renderArchChips();
  };
  if ($("#archExportBtn")) $("#archExportBtn").onclick = function () {
    try { exportArchiveExcel(); } catch (err) {
      setStatus("خطأ تصدير الأرشيف: " + (err && err.message ? err.message : err), "err");
    }
  };
  if ($("#archExportMode")) $("#archExportMode").onchange = function (e) {
    state.archExportMode = e.target.value || "multi";
  };

  if ($("#mapClose")) $("#mapClose").onclick = closeMap;
  if ($("#exportClose")) $("#exportClose").onclick = closeExportDialog;
  if ($("#feedbackBtn")) $("#feedbackBtn").onclick = openFeedback;
  if ($("#feedbackClose")) $("#feedbackClose").onclick = closeFeedback;
  if ($("#fbCancel")) $("#fbCancel").onclick = closeFeedback;
  if ($("#feedbackForm")) $("#feedbackForm").onsubmit = submitFeedback;
  if ($("#feedbackModal")) $("#feedbackModal").addEventListener("click", function (e) {
    if (e.target.id === "feedbackModal") closeFeedback();
  });
  if ($("#exportModal")) $("#exportModal").addEventListener("click", function (e) {
    if (e.target.id === "exportModal") closeExportDialog();
  });
  if ($("#mapModal")) $("#mapModal").addEventListener("click", function (e) {
    if (e.target.id === "mapModal") closeMap();
  });
  if ($("#reloadBtn")) $("#reloadBtn").onclick = function () {
    delete state.cache[state.ticker];
    levelsCache = null;
    refresh();
  };
  refresh();
  startLivePriceLoop();
}




// ========== أرشيف الأسبوع (جداول الانتهاء الأساسية) ==========
function isoFromDate(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

function getArchiveWeekBounds(data) {
  var s = dataSessionFromPull(data);
  var d;
  if (s) {
    d = new Date(s.year, s.month - 1, s.day);
  } else {
    d = dataSessionCutoffDate(data);
  }
  d.setHours(12, 0, 0, 0);
  // المدى من الاثنين إلى الاثنين: أرشيف الأسبوع يبقى ظاهرًا حتى نهاية يوم الاثنين،
  // وبعد انتهاء الاثنين (جلسة الثلاثاء فصاعدًا) يبدأ أرشيف الأسبوع الجديد.
  // لذلك إذا كانت جلسة البيانات يوم اثنين نرجع يومًا للخلف لنبقى على الأسبوع السابق.
  if (d.getDay() === 1) d.setDate(d.getDate() - 1);
  var day = d.getDay(); // 0 Sun .. 5 Fri
  var toMon = day === 0 ? -6 : 1 - day;
  var mon = new Date(d);
  mon.setDate(d.getDate() + toMon);
  mon.setHours(0, 0, 0, 0);
  var fri = new Date(mon);
  fri.setDate(mon.getDate() + 4);
  fri.setHours(23, 59, 59, 999);
  return { mon: mon, fri: fri, monIso: isoFromDate(mon), friIso: isoFromDate(fri) };
}

function archiveExpirations(data) {
  if (!data) return [];
  var bounds = getArchiveWeekBounds(data);
  var by = data.by_expiration || {};
  var all = (data.expirations || Object.keys(by) || []).slice();
  var out = [];
  all.forEach(function (exp) {
    var dt = new Date(String(exp) + "T12:00:00");
    if (isNaN(dt.getTime())) return;
    if (dt < bounds.mon || dt > bounds.fri) return;
    if (!by[exp]) return;
    out.push(exp);
  });
  out.sort();
  return out;
}

function formatArchDayTitle(exp) {
  try {
    var d = new Date(String(exp) + "T12:00:00");
    var top = d.getDate() + " " + d.toLocaleString("en", { month: "short" });
    var sub = d.toLocaleString("en", { weekday: "short" });
    return { top: top, sub: sub };
  } catch (e) {
    return { top: exp, sub: "" };
  }
}

function getViewRowsForExp(data, exp, daysLimit, strikesLimit) {
  if (!data || !exp || !data.by_expiration || !data.by_expiration[exp]) return null;
  var block = data.by_expiration[exp];
  var basePull = (block.pull_dates && block.pull_dates.length)
    ? block.pull_dates.slice()
    : (data.pull_dates || []).slice();
  if (
    String(state.ticker).toUpperCase() === "SPX" &&
    typeof isThirdFridayExp === "function" &&
    isThirdFridayExp(exp)
  ) {
    basePull = filterSpxMonthlyPullDates(basePull);
  }
  var fullDates = (block.pull_dates && block.pull_dates.length)
    ? block.pull_dates
    : (data.pull_dates || []);
  var idxFull = basePull.map(function (d) { return fullDates.indexOf(d); });
  var rowsAligned = (block.rows || []).map(function (r) {
    return {
      strike: r.strike,
      calls: idxFull.map(function (i) { return i >= 0 ? (r.calls[i] || 0) : 0; }),
      puts: idxFull.map(function (i) { return i >= 0 ? (r.puts[i] || 0) : 0; }),
    };
  });
  var trimmed = trimLeadingZeroColumns(basePull, rowsAligned);
  basePull = trimmed.pullDates;
  rowsAligned = trimmed.rows;
  var pullDates = lastN(basePull, daysLimit);
  if (!pullDates.length) return null;
  var idx = pullDates.map(function (d) { return basePull.indexOf(d); });
  var rows = rowsAligned.map(function (r) {
    return {
      strike: r.strike,
      calls: idx.map(function (i) { return i >= 0 ? r.calls[i] : 0; }),
      puts: idx.map(function (i) { return i >= 0 ? r.puts[i] : 0; }),
    };
  });
  var close = effectiveClose(data);
  rows = filterStrikes(rows, close, strikesLimit);
  return { pullDates: pullDates, rows: rows, close: close };
}

function buildOneArchiveTableHtml(exp, view, showDelta) {
  if (!view || !view.rows || !view.rows.length) {
    return '<div class="archive-empty">لا بيانات</div>';
  }
  var pullDates = view.pullDates;
  var rows = view.rows;
  var close = view.close;
  var canDelta = showDelta && pullDates.length >= 2;
  var lastI = pullDates.length - 1;
  var prevI = pullDates.length - 2;
  var title = formatArchDayTitle(exp);
  var html = '<div class="archive-day">';
  html += '<div class="archive-day-head"><span>' + title.top + '</span><em>' + title.sub + '</em></div>';
  html += '<div class="table-scroll"><table class="oi" style="width:auto;max-width:none"><thead><tr>';
  if (canDelta) html += '<th class="delta">Δ</th>';
  for (var i = pullDates.length - 1; i >= 0; i--) {
    var f = formatPullDate(pullDates[i]);
    html += "<th>" + f.top + '<br><span class="subh">' + f.sub + "</span></th>";
  }
  html += '<th class="strike">STRIKE</th>';
  for (var j = 0; j < pullDates.length; j++) {
    var f2 = formatPullDate(pullDates[j]);
    html += "<th>" + f2.top + '<br><span class="subh">' + f2.sub + "</span></th>";
  }
  if (canDelta) html += '<th class="delta">Δ</th>';
  html += "</tr></thead><tbody>";

  var callMax = [], putMax = [];
  for (var ci = 0; ci < pullDates.length; ci++) {
    var mc = 0, mp = 0;
    rows.forEach(function (r) {
      var cv = r.calls[ci] || 0, pv = r.puts[ci] || 0;
      if (cv > mc) mc = cv;
      if (pv > mp) mp = pv;
    });
    callMax.push(mc);
    putMax.push(mp);
  }
  var deltaCallMax = 0, deltaPutMax = 0;
  if (canDelta) {
    rows.forEach(function (r) {
      var dc = positiveDelta(r.calls[lastI], r.calls[prevI]);
      var dp = positiveDelta(r.puts[lastI], r.puts[prevI]);
      if (dc != null && dc > deltaCallMax) deltaCallMax = dc;
      if (dp != null && dp > deltaPutMax) deltaPutMax = dp;
    });
  }
  var barDone = false;
  rows.forEach(function (r, ri) {
    if (close != null && !barDone && r.strike > close) {
      html += greenBarRow(canDelta, pullDates.length, close);
      barDone = true;
    }
    var zebra = ri % 2 === 1 ? " zebra" : "";
    var above = close != null && r.strike > close;
    var below = close != null && r.strike < close;
    var callCls = below || (close != null && r.strike === close) ? "itm" : "otm";
    var putCls = above || (close != null && r.strike === close) ? "itm" : "otm";
    html += '<tr class="' + zebra + '">';
    if (canDelta) {
      var d = positiveDelta(r.calls[lastI], r.calls[prevI]);
      var maxCls = d != null && deltaCallMax > 0 && d === deltaCallMax ? " max-oi" : "";
      html += '<td class="delta' + maxCls + '">' + (d != null ? d.toLocaleString() : "") + "</td>";
    }
    for (var ii = pullDates.length - 1; ii >= 0; ii--) {
      var cv = r.calls[ii] || 0;
      var maxC = callMax[ii] > 0 && cv === callMax[ii] ? " max-oi" : "";
      html += '<td class="' + callCls + maxC + '">' + cv.toLocaleString() + "</td>";
    }
    html += '<td class="strike">' + r.strike + "</td>";
    for (var pi = 0; pi < pullDates.length; pi++) {
      var pv = r.puts[pi] || 0;
      var maxP = putMax[pi] > 0 && pv === putMax[pi] ? " max-oi" : "";
      html += '<td class="' + putCls + maxP + '">' + pv.toLocaleString() + "</td>";
    }
    if (canDelta) {
      var dp2 = positiveDelta(r.puts[lastI], r.puts[prevI]);
      var maxDp = dp2 != null && deltaPutMax > 0 && dp2 === deltaPutMax ? " max-oi" : "";
      html += '<td class="delta' + maxDp + '">' + (dp2 != null ? dp2.toLocaleString() : "") + "</td>";
    }
    html += "</tr>";
  });
  if (close != null && !barDone) {
    html += greenBarRow(canDelta, pullDates.length, close);
  }
  html += "</tbody></table></div></div>";
  return html;
}


function renderArchChips() {
  var daysHost = $("#archDaysRow");
  var strikesHost = $("#archStrikesRow");
  if (daysHost) {
    daysHost.innerHTML = "";
    ["2", "3", "5", "10", "ALL"].forEach(function (opt) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip" + (String(state.archDays) === opt ? " active" : "");
      b.textContent = opt;
      b.onclick = function () {
        state.archDays = opt;
        renderArchChips();
      };
      daysHost.appendChild(b);
    });
  }
  if (strikesHost) {
    strikesHost.innerHTML = "";
    ["30", "50", "ALL"].forEach(function (opt) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip" + (String(state.archStrikes) === opt ? " active" : "");
      b.textContent = opt;
      b.onclick = function () {
        state.archStrikes = opt;
        renderArchChips();
      };
      strikesHost.appendChild(b);
    });
  }
  var db = $("#archDeltaBtn");
  if (db) db.classList.toggle("active", !!state.archShowDelta);
}

function updateArchSelectHint() {
  /* hint removed by design */
}

function renderArchDateRow(exps) {
  var row = $("#archDateRow");
  if (!row) return;
  row.innerHTML = "";
  if (!exps || !exps.length) {
    row.innerHTML = '<span class="archive-empty-inline">لا تواريخ هذا الأسبوع</span>';
    updateArchSelectHint();
    return;
  }
  // زر تحديد الكل
  var allBtn = document.createElement("button");
  allBtn.type = "button";
  allBtn.className = "arch-date-chip arch-all-chip";
  allBtn.innerHTML = '<span class="d-top">الكل</span><span class="d-sub">تحديد</span>';
  allBtn.onclick = function () {
    var selected = state.archSelected || [];
    if (selected.length === exps.length) {
      state.archSelected = [];
    } else {
      state.archSelected = exps.slice();
    }
    renderArchDateRow(exps);
  };
  if ((state.archSelected || []).length === exps.length && exps.length) {
    allBtn.classList.add("active");
  }
  row.appendChild(allBtn);

  exps.forEach(function (exp) {
    var t = formatArchDayTitle(exp);
    var b = document.createElement("button");
    b.type = "button";
    var on = (state.archSelected || []).indexOf(exp) >= 0;
    b.className = "arch-date-chip" + (on ? " active" : "");
    b.innerHTML = '<span class="d-top">' + t.top + '</span><span class="d-sub">' + t.sub + "</span>";
    b.onclick = function () {
      var arr = (state.archSelected || []).slice();
      var i = arr.indexOf(exp);
      if (i >= 0) arr.splice(i, 1);
      else arr.push(exp);
      arr.sort();
      state.archSelected = arr;
      renderArchDateRow(exps);
    };
    row.appendChild(b);
  });
  updateArchSelectHint();
}


// ========== جدول الأيام في الأرشيف: لقطة لكل يوم من أيام الأسبوع (اثنين → جمعة) ==========
function archiveTwDays(data) {
  if (!data) return [];
  var b = getArchiveWeekBounds(data);
  var pulls = (data.pull_dates || []).slice();
  var closes = (state.archCloses && state.archCloses[state.ticker]) || {};
  var out = [];
  for (var i = 0; i < 5; i++) {
    var d = new Date(b.mon);
    d.setDate(b.mon.getDate() + i);
    d.setHours(12, 0, 0, 0);
    var iso = isoFromDate(d), label = null;
    for (var k = 0; k < pulls.length; k++) {
      if (pullLabelToExpIso(pulls[k], d.getFullYear()) === iso) { label = pulls[k]; break; }
    }
    var t = formatArchDayTitle(iso);
    var cl = label != null && closes[label] != null && Number(closes[label]) > 0 ? Number(closes[label]) : null;
    out.push({ iso: iso, label: label, close: cl, available: label != null,
      top: t.top, sub: t.sub, title: String(d.getDate()) + d.toLocaleString("en", { month: "short" }) });
  }
  return out;
}

/** يحمّل إغلاقات الأيام (لتحديد نافذة السترايكات الصحيحة لكل لقطة) — اختياري، يفشل بصمت */
async function loadArchiveCloses(ticker) {
  state.archCloses = state.archCloses || {};
  if (state.archCloses[ticker]) return;
  try {
    const base = document.body.dataset.dataBase || "../data";
    const res = await fetch(base + "/" + ticker + "_history.json?t=" + Date.now());
    if (!res.ok) return;
    const j = JSON.parse(String(await res.text()).replace(/:\s*NaN\b/g, ":null").replace(/:\s*-?Infinity\b/g, ":null"));
    state.archCloses[ticker] = (j && j.closes) || {};
  } catch (e) {}
}

function renderArchTwRow() {
  var row = $("#archTwRow");
  if (!row) return;
  row.innerHTML = "";
  var data = state.cache[state.ticker];
  var days = archiveTwDays(data);
  var avail = days.filter(function (d) { return d.available; });
  if (!avail.length) {
    row.innerHTML = '<span class="archive-empty-inline">لا لقطات لجدول الأيام هذا الأسبوع</span>';
    return;
  }
  var sel = state.archTwSelected || [];
  var allBtn = document.createElement("button");
  allBtn.type = "button";
  allBtn.className = "arch-date-chip arch-all-chip arch-tw-chip" + (sel.length === avail.length ? " active" : "");
  allBtn.innerHTML = '<span class="d-top">جدول الأيام</span><span class="d-sub">تحديد الكل</span>';
  allBtn.onclick = function () {
    state.archTwSelected = (state.archTwSelected || []).length === avail.length ? [] : avail.map(function (d) { return d.iso; });
    renderArchTwRow();
  };
  row.appendChild(allBtn);
  days.forEach(function (d) {
    var b = document.createElement("button");
    b.type = "button";
    var on = sel.indexOf(d.iso) >= 0;
    b.className = "arch-date-chip arch-tw-chip" + (on ? " active" : "") + (d.available ? "" : " disabled");
    b.disabled = !d.available;
    b.title = d.available ? "جدول الأيام — لقطة " + d.top : "لا سحب لهذا اليوم بعد";
    b.innerHTML = '<span class="d-top">' + d.top + '</span><span class="d-sub">' + d.sub + (d.available ? "" : " · —") + "</span>";
    b.onclick = function () {
      var arr = (state.archTwSelected || []).slice();
      var i = arr.indexOf(d.iso);
      if (i >= 0) arr.splice(i, 1); else arr.push(d.iso);
      arr.sort();
      state.archTwSelected = arr;
      renderArchTwRow();
    };
    row.appendChild(b);
  });
}

/** يكتب جدول الأيام للقطة يوم معيّن في ورقة — يعيد آخر عمود أو 0 */
function writeArchiveTwSnapshot(ws, startCol, data, day, edays, estrikes, showDelta) {
  var keepAsOf = state.twAsOf, keepDelta = state.showDelta, keepTw = state.tawafuqMode, keepSum = state.showOpenSum;
  state.twAsOf = { label: day.label, iso: day.iso, close: day.close, title: day.title };
  state.showDelta = !!showDelta;
  state.tawafuqMode = true;                          // isOpenSumOn() يشترط وضع جدول الأيام
  state.showOpenSum = !!state.archShowOpenSum;       // مجموع الأوبن حسب زر الأرشيف
  try {
    var daysTry = [edays, "ALL", "10", "5", "2"];
    for (var di = 0; di < daysTry.length; di++) {
      var d = daysTry[di];
      if (d == null || d === "") continue;
      var ret = writeTawafuqToSheet(ws, 2, startCol, data, state.ticker, d, estrikes);
      if (typeof ret === "number" && ret > startCol) return ret;
    }
    var ret2 = writeTawafuqToSheet(ws, 2, startCol, data, state.ticker, "ALL", "ALL");
    return typeof ret2 === "number" && ret2 > startCol ? ret2 : 0;
  } finally {
    state.twAsOf = keepAsOf;
    state.showDelta = keepDelta;
    state.tawafuqMode = keepTw;
    state.showOpenSum = keepSum;
  }
}

/** زر مجموع الأوبن داخل الأرشيف — يظهر فقط حيث يظهر في الويب (النسخة المخفية)، ويبدأ بحالة الزر الرئيسي إن كان مفعّلًا */
function syncArchSumBtn() {
  var btn = $("#archSumBtn");
  if (!btn) return;
  var ok = !!isSigmaUnlocked();
  btn.style.display = ok ? "" : "none";
  if (!ok) { state.archShowOpenSum = false; return; }
  if (!btn.innerHTML) btn.innerHTML = OPENSUM_ICON;
  state.archShowOpenSum = !!(state.showOpenSum && state.tawafuqMode);
  btn.classList.toggle("active", !!state.archShowOpenSum);
  btn.setAttribute("aria-pressed", state.archShowOpenSum ? "true" : "false");
  btn.onclick = function () {
    state.archShowOpenSum = !state.archShowOpenSum;
    btn.classList.toggle("active", !!state.archShowOpenSum);
    btn.setAttribute("aria-pressed", state.archShowOpenSum ? "true" : "false");
  };
}

function openArchive() {
  var modal = $("#archiveModal");
  if (!modal) return;
  state.archSelected = [];
  state.archTwSelected = [];
  state.archShowDelta = false;
  modal.classList.remove("hidden");
  var data = state.cache[state.ticker];
  var exps = data ? archiveExpirations(data) : [];
  var title = $("#archiveTitle");
  var sub = $("#archiveSub");
  if (title) title.textContent = "أرشيف الأسبوع — " + (state.ticker || "");
  if (sub) sub.textContent = "اختر تاريخًا";
  renderArchChips();
  renderArchDateRow(exps);
  renderArchTwRow();
  syncArchSumBtn();
  loadArchiveCloses(state.ticker).then(function () { if (!modal.classList.contains("hidden")) renderArchTwRow(); });
  var modeSel = $("#archExportMode");
  if (modeSel) modeSel.value = state.archExportMode || "multi";
  var db = $("#archDeltaBtn");
  if (db) db.classList.remove("active");
  updateArchSelectHint();
}

function closeArchive() {
  var modal = $("#archiveModal");
  if (modal) modal.classList.add("hidden");
  state.archSelected = [];
  state.archTwSelected = [];
}


function expIsoSortKey(exp) {
  try {
    var p = String(exp).split("-").map(Number);
    if (p.length < 3) return 0;
    return new Date(p[0], p[1] - 1, p[2]).getTime();
  } catch (e) {
    return 0;
  }
}

/** إزالة أعمدة الأصفار من نهاية الجدول */
function trimTrailingZeroColumns(pullDates, rows) {
  if (!pullDates || !pullDates.length || !rows || !rows.length) {
    return { pullDates: pullDates || [], rows: rows || [] };
  }
  var n = pullDates.length, last = n - 1, found = false;
  for (var i = n - 1; i >= 0; i--) {
    for (var r = 0; r < rows.length; r++) {
      var c = rows[r].calls && rows[r].calls[i] != null ? Number(rows[r].calls[i]) : 0;
      var pt = rows[r].puts && rows[r].puts[i] != null ? Number(rows[r].puts[i]) : 0;
      if (c > 0 || pt > 0) { last = i; found = true; break; }
    }
    if (found) break;
  }
  if (!found) last = 0;
  if (last === n - 1) return { pullDates: pullDates, rows: rows };
  return {
    pullDates: pullDates.slice(0, last + 1),
    rows: rows.map(function (row) {
      return {
        strike: row.strike,
        calls: (row.calls || []).slice(0, last + 1),
        puts: (row.puts || []).slice(0, last + 1),
      };
    }),
  };
}

/**
 * عرض أرشيف لتاريخ انتهاء:
 * - أعمدة السحب فقط حتى يوم الانتهاء (شاملًا) بدون أيام لاحقة
 * - بدون أعمدة أصفار في البداية أو النهاية
 * - Days = آخر N أيام سحب حقيقية لهذا الانتهاء
 * - Δ = آخر عمود مقابل الذي قبله
 */
function getArchiveViewRows(data, exp, daysLimit, strikesLimit) {
  if (!data || !exp) return null;
  var block = data.by_expiration[exp];
  if (!block) return null;

  var basePull = (block.pull_dates && block.pull_dates.length)
    ? block.pull_dates.slice()
    : (data.pull_dates || []).slice();

  if (
    String(state.ticker).toUpperCase() === "SPX" &&
    typeof isThirdFridayExp === "function" &&
    isThirdFridayExp(exp)
  ) {
    basePull = filterSpxMonthlyPullDates(basePull);
  }
  if (
    String(state.ticker).toUpperCase() === "NDX" &&
    typeof isThirdFridayExp === "function" &&
    isThirdFridayExp(exp) &&
    typeof filterSpxMonthlyPullDates === "function"
  ) {
    basePull = filterSpxMonthlyPullDates(basePull);
  }

  // فقط أيام السحب في أو قبل تاريخ الانتهاء
  var expKey = expIsoSortKey(exp);
  basePull = basePull.filter(function (pd) {
    return pullDateSortKey(pd) <= expKey;
  });
  if (!basePull.length) return null;

  var fullDates = (block.pull_dates && block.pull_dates.length)
    ? block.pull_dates
    : (data.pull_dates || []);
  var idxFull = basePull.map(function (d) { return fullDates.indexOf(d); });
  var rowsAligned = (block.rows || []).map(function (r) {
    return {
      strike: r.strike,
      calls: idxFull.map(function (i) { return i >= 0 ? (r.calls[i] || 0) : 0; }),
      puts: idxFull.map(function (i) { return i >= 0 ? (r.puts[i] || 0) : 0; }),
    };
  });

  if (typeof trimLeadingZeroColumns === "function") {
    var t1 = trimLeadingZeroColumns(basePull, rowsAligned);
    basePull = t1.pullDates;
    rowsAligned = t1.rows;
  }
  var t2 = trimTrailingZeroColumns(basePull, rowsAligned);
  basePull = t2.pullDates;
  rowsAligned = t2.rows;
  if (!basePull.length) return null;

  var pullDates = lastN(basePull, daysLimit);
  if (!pullDates.length) return null;
  var idx = pullDates.map(function (d) { return basePull.indexOf(d); });
  var rows = rowsAligned.map(function (r) {
    return {
      strike: r.strike,
      calls: idx.map(function (i) { return i >= 0 ? (r.calls[i] || 0) : 0; }),
      puts: idx.map(function (i) { return i >= 0 ? (r.puts[i] || 0) : 0; }),
    };
  });
  rows = filterStrikes(rows, data.close, strikesLimit);
  if (!rows.length) return null;
  return { pullDates: pullDates, rows: rows, close: data.close, expiration: exp };
}

async function exportArchiveExcel() {
  var data = state.cache[state.ticker];
  if (!data) {
    setStatus("لا بيانات للتصدير", "err");
    return;
  }
  var weekExps = archiveExpirations(data);
  var exps = (state.archSelected && state.archSelected.length)
    ? state.archSelected.filter(function (e) { return weekExps.indexOf(e) >= 0; })
    : [];
  var twDaysAll = archiveTwDays(data);
  var twSel = twDaysAll.filter(function (d) { return d.available && (state.archTwSelected || []).indexOf(d.iso) >= 0; });
  if (!weekExps.length && !twSel.length) {
    setStatus("الأرشيف فارغ", "err");
    return;
  }
  if (!exps.length && !twSel.length) {
    setStatus("حدّد تاريخًا واحدًا على الأقل من البطاقات", "err");
    return;
  }
  if (typeof ExcelJS === "undefined") {
    setStatus("مكتبة Excel غير محمّلة", "err");
    return;
  }
  if (typeof writeOiTableToSheet !== "function" || typeof getArchiveViewRows !== "function") {
    setStatus("دوال التصدير غير متوفرة", "err");
    return;
  }

  var mode = state.archExportMode || "multi";
  var showDelta = !!state.archShowDelta;
  var edays = state.archDays || "2";
  var estrikes = state.archStrikes || "30";
  var GAP = 4;

  var wb = new ExcelJS.Workbook();
  wb.creator = "Oi Archive";

  if (mode === "multi") {
    twSel.forEach(function (day) {   // جدول الأيام: ورقة لكل يوم
      var wsT = wb.addWorksheet(("جدول " + day.title).slice(0, 31), { views: [{ rightToLeft: true }] });
      if (!writeArchiveTwSnapshot(wsT, 2, data, day, edays, estrikes, showDelta)) wb.removeWorksheet(wsT.id);
    });
    exps.forEach(function (exp) {
      var view = getArchiveViewRows(data, exp, edays, estrikes);
      if (!view) return;
      var ws = wb.addWorksheet(String(exp).slice(0, 31), {
        views: [{ rightToLeft: true }],
      });
      writeOiTableToSheet(ws, 2, 2, view, state.ticker, showDelta);
    });
  } else {
    var ws = wb.addWorksheet("Archive", {
      views: [{ rightToLeft: true }],
    });
    var col = 2;
    twSel.forEach(function (day) {   // جدول الأيام أولًا، ثم جداول الانتهاءات
      var lastT = writeArchiveTwSnapshot(ws, col, data, day, edays, estrikes, showDelta);
      if (lastT) col = lastT + 1 + GAP;
    });
    exps.forEach(function (exp) {
      var view = getArchiveViewRows(data, exp, edays, estrikes);
      if (!view) return;
      var last = writeOiTableToSheet(ws, 2, col, view, state.ticker, showDelta);
      col = last + 1 + GAP;
    });
  }

  if (!wb.worksheets.length) {
    setStatus("لا بيانات للجداول المختارة", "err");
    return;
  }

  var buf = await wb.xlsx.writeBuffer();
  var blob = new Blob([buf], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  var stamp = new Date().toISOString().slice(0, 10);
  var fname =
    state.ticker +
    (twSel.length ? "_Archive_TW_D" : "_Archive_D") +
    edays +
    "_S" +
    estrikes +
    "_" +
    stamp +
    ".xlsx";
  if (typeof saveAs === "function") {
    saveAs(blob, fname);
  } else {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fname;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  setStatus("تم التصدير", "ok");
}



// ========== Levels Map (3 phases) ==========
let levelsCache = null;

async function buildLevelsFromTicker(ticker) {
  var data = await loadTicker(ticker);
  if (!data) return null;
  var close = data.close != null ? data.close : null;
  var pullDates = data.pull_dates || [];
  var asOf = pullDates.length ? pullDates[pullDates.length - 1] : null;
  var exps = (data.expirations || Object.keys(data.by_expiration || {})).slice().sort();

  var HOLIDAYS = {
    "2025-01-01":1,"2025-01-20":1,"2025-02-17":1,"2025-04-18":1,"2025-05-26":1,
    "2025-06-19":1,"2025-07-04":1,"2025-09-01":1,"2025-11-27":1,"2025-12-25":1,
    "2026-01-01":1,"2026-01-19":1,"2026-02-16":1,"2026-04-03":1,"2026-05-25":1,
    "2026-06-19":1,"2026-07-03":1,"2026-09-07":1,"2026-11-26":1,"2026-12-25":1,
    "2027-01-01":1,"2027-01-18":1,"2027-02-15":1,"2027-03-26":1,"2027-05-31":1,
    "2027-06-18":1,"2027-07-05":1,"2027-09-06":1,"2027-11-25":1,"2027-12-24":1
  };
  function toIso(d) {
    return d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0");
  }
  function isTradingDay(d) {
    var w = d.getDay();
    if (w === 0 || w === 6) return false;
    return !HOLIDAYS[toIso(d)];
  }
  function sessionDay(now) {
    var d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    while (!isTradingDay(d)) d.setDate(d.getDate() + 1);
    return d;
  }
  function nextTrading(from) {
    var d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    d.setDate(d.getDate() + 1);
    while (!isTradingDay(d)) d.setDate(d.getDate() + 1);
    return d;
  }
  function fridayForWeek(session) {
    var d = new Date(session.getFullYear(), session.getMonth(), session.getDate());
    var add = (5 - d.getDay() + 7) % 7;
    if (d.getDay() !== 5) d.setDate(d.getDate() + add);
    var isNext = false;
    while (!isTradingDay(d)) { d.setDate(d.getDate() + 7); isNext = true; }
    return { date: d, isNextWeek: isNext };
  }
  function thirdFriday(year, monthIndex) {
    var d = new Date(year, monthIndex, 1), count = 0;
    while (d.getMonth() === monthIndex) {
      if (d.getDay() === 5) { count++; if (count === 3) return d; }
      d.setDate(d.getDate() + 1);
    }
    return new Date(year, monthIndex, 15);
  }
  function pickExp(isoTarget) {
    if (!isoTarget || !exps.length) return null;
    for (var i = 0; i < exps.length; i++) if (exps[i] === isoTarget) return exps[i];
    for (var j = 0; j < exps.length; j++) if (exps[j] >= isoTarget) return exps[j];
    return exps[exps.length - 1];
  }

  var now = new Date();
  var session = sessionDay(now);
  var tom = nextTrading(session);
  var fri = fridayForWeek(session);
  var week = fri.date;
  var opx = thirdFriday(session.getFullYear(), session.getMonth());
  if (toIso(opx) < toIso(session)) {
    var nm = session.getMonth() + 1, ny = session.getFullYear();
    if (nm > 11) { nm = 0; ny++; }
    opx = thirdFriday(ny, nm);
  }
  var nextOpx = opx.getMonth() === 11
    ? thirdFriday(opx.getFullYear() + 1, 0)
    : thirdFriday(opx.getFullYear(), opx.getMonth() + 1);

  var expDaily = pickExp(toIso(session));
  var expTom = pickExp(toIso(tom));
  var expWeek = pickExp(toIso(week));
  var expOpx = pickExp(toIso(opx));
  var expNext = pickExp(toIso(nextOpx));

  return {
    ticker: ticker,
    close: close,
    as_of: asOf,
    updated_at: data.updated_at || null,
    daily: { exp: expDaily, target: toIso(session) },
    tomorrow: { exp: expTom, target: toIso(tom) },
    weekly: { exp: expWeek, target: toIso(week) },
    opx: { exp: expOpx, target: toIso(opx) },
    next_opx: { exp: expNext, target: toIso(nextOpx) },
    meta: {
      session_iso: toIso(session),
      tomorrow_iso: toIso(tom),
      week_iso: toIso(week),
      weekly_is_next_week: !!fri.isNextWeek,
      today_is_weekly: !!(expDaily && expWeek && expDaily === expWeek),
      tomorrow_merged_weekly: !!(expTom && expWeek && expTom === expWeek),
    },
  };
}

async function loadLevels() {
  if (levelsCache) return levelsCache;
  const base = document.body.dataset.dataBase || "../data";
  const paths = [
    base + "/levels.json",
    "../data/levels.json",
    "./data/levels.json",
    "data/levels.json",
    "levels.json",
  ];
  var lastErr = null;
  for (var i = 0; i < paths.length; i++) {
    try {
      const res = await fetch(paths[i] + "?t=" + Date.now());
      if (!res.ok) continue;
      const json = await res.json();
      if (json && (json.tickers || json.SPY)) {
        levelsCache = json.tickers ? json : { tickers: json };
        return levelsCache;
      }
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error("لا يوجد levels.json بعد — شغّل Actions أولًا");
}

async function openMap() {
  levelsCache = null;

  const modal = $("#mapModal");
  const body = $("#mapBody");
  const title = $("#mapTitle");
  const sub = $("#mapSub");
  if (!modal) return;
  modal.classList.remove("hidden");
  body.innerHTML = '<p style="color:#94a3b8">جاري تحميل المستويات…</p>';
  try {
    var raw = null;
    try {
      const all = await loadLevels();
      raw = (all.tickers || {})[state.ticker] || null;
    } catch (eLoad) {
      console.warn("levels.json:", eLoad);
    }
    // احتياطي جذري: ابنِ المستويات من ملف الرمز نفسه (مثل منطق الخاص)
    // دائمًا: فرض مواعيد البطاقات من تقويم التداول (لا نثق بـ levels.json فيها)
    try {
      var built = await buildLevelsFromTicker(state.ticker);
      if (built) {
        if (!raw) raw = built;
        else {
          raw.close = built.close != null ? built.close : raw.close;
          raw.as_of = built.as_of || raw.as_of;
          raw.daily = built.daily;
          raw.tomorrow = built.tomorrow;
          raw.weekly = built.weekly;
          raw.opx = built.opx;
          raw.next_opx = built.next_opx;
          raw.meta = Object.assign({}, raw.meta || {}, built.meta || {});
        }
      }
    } catch (eBuild) {
      console.warn("buildLevelsFromTicker:", eBuild);
    }
    if (!raw) throw new Error("لا مستويات لـ " + state.ticker);
    mapZoom = 1;
    mapRawL = raw;
    const L = await levelsForMapRange(raw, state.mapRange || "ALL");
    title.textContent = state.ticker;
    if (sub) {
      sub.textContent = "";
      sub.style.display = "none";
    }
    body.innerHTML = renderMapPanel(L);
    bindMapZoom(L);
  } catch (e) {
    body.innerHTML =
      '<p style="color:#f87171">' + (e.message || e) + "</p>" +
      '<p style="color:#94a3b8;font-size:12px">تحقّق من بيانات الرمز أو شغّل Actions لتحديث levels.json</p>';
  }
}

let mapRawL = null;



function fmtNum(v, d) {
  if (v == null || isNaN(v)) return "—";
  return Number(v).toLocaleString(undefined, { maximumFractionDigits: d == null ? 2 : d });
}

/** يحافظ على نصف السترايك (212.5) بدون تقريب لعدد صحيح */
function fmtStrike(v) {
  if (v == null || isNaN(Number(v))) return "—";
  var n = Number(v);
  var r2 = Math.round(n * 100) / 100;
  if (Math.abs(r2 - Math.round(r2)) < 1e-9) return String(Math.round(r2));
  return String(r2);
}

function strikeKey(v) {
  // مفتاح تجميع بدقة 0.01 (يدعم 212.5)
  return Math.round(Number(v) * 100) / 100;
}

function distInfo(price, level) {
  if (price == null || level == null) return { pts: null, pct: null, txt: "—" };
  const pts = level - price;
  const pct = price ? (pts / price) * 100 : null;
  const sign = pts > 0 ? "+" : "";
  return {
    pts: pts,
    pct: pct,
    txt: sign + fmtNum(pts, 1) + " pts (" + sign + fmtNum(pct, 2) + "%)",
  };
}

function levelRowsHtml(L, price) {
  const bands = [
    { key: "daily", label: "يومي Daily" },
    { key: "weekly", label: "أسبوعي Weekly" },
    { key: "opx", label: "OPX شهري" },
    { key: "next_opx", label: "OPX القادم" },
  ];
  let html = "";
  bands.forEach(function (b) {
    const block = L[b.key] || {};
    const s = block.support;
    const r = block.resistance;
    const ds = distInfo(price, s);
    const dr = distInfo(price, r);
    html +=
      '<div class="map-row"><span>' +
      b.label +
      '</span><span class="tag-res">قمة ' +
      fmtStrike(r) +
      "</span></div>";
    html +=
      '<div class="map-row"><span style="opacity:.7;font-size:11px">→ للقمة</span><span>' +
      dr.txt +
      "</span></div>";
    html +=
      '<div class="map-row"><span>' +
      b.label +
      '</span><span class="tag-sup">قاع ' +
      fmtStrike(s) +
      "</span></div>";
    html +=
      '<div class="map-row"><span style="opacity:.7;font-size:11px">→ للقاع</span><span>' +
      ds.txt +
      "</span></div>";
  });
  return html;
}





function buildMapSvg(L) {
  const path = (L.path || []).slice();
  const price = L.close;
  const bandDefs = [
    { key: "daily", label: "اليوم" },
    { key: "tomorrow", label: "يوم بعد" },
    { key: "weekly", label: "الأسبوع" },
    { key: "opx", label: "OPX" },
    { key: "next_opx", label: "OPX+" },
  ];

  // price -> { sup: [labels], res: [labels] }
  const byPrice = {};
  function add(price, kind, lab) {
    if (price == null || isNaN(price)) return;
    const k = Math.round(Number(price));
    if (!byPrice[k]) byPrice[k] = { sup: [], res: [] };
    const arr = byPrice[k][kind];
    if (arr.indexOf(lab) < 0) arr.push(lab);
  }
  bandDefs.forEach(function (b) {
    const block = L[b.key] || {};
    add(block.support, "sup", b.label);
    add(block.resistance, "res", b.label);
  });

  const levels = Object.keys(byPrice)
    .map(Number)
    .sort(function (a, b) { return b - a; });

  const nums = levels.slice();
  if (price != null) nums.push(Number(price));
  path.forEach(function (p) {
    if (p.close != null) nums.push(Number(p.close));
  });
  if (!nums.length) {
    return '<p style="color:#94a3b8;padding:20px;text-align:center">لا بيانات رسم بعد</p>';
  }

  let minV = Math.min.apply(null, nums);
  let maxV = Math.max.apply(null, nums);
  const pad = (maxV - minV) * 0.12 || 10;
  minV -= pad;
  maxV += pad;

  const W = 760, H = 380, ML = 150, MR = 150, MT = 16, MB = 20;
  const iw = W - ML - MR, ih = H - MT - MB;

  function yScale(v) {
    return MT + ((maxV - v) / (maxV - minV)) * ih;
  }
  function xScale(i, n) {
    if (n <= 1) return ML + iw * 0.92;
    return ML + (i / (n - 1)) * iw;
  }

  function joinNames(names) {
    return names.join("+");
  }

  function spread(sideItems) {
    sideItems.sort(function (a, b) { return b.v - a.v; });
    const out = [];
    const gap = 16;
    sideItems.forEach(function (it) {
      let y = yScale(it.v);
      if (out.length) {
        const prev = out[out.length - 1];
        if (y - prev.y < gap) y = prev.y + gap;
      }
      if (y > MT + ih) y = MT + ih;
      if (y < MT + 8) y = MT + 8;
      out.push({ v: it.v, text: it.text, y: y, lineY: yScale(it.v) });
    });
    return out;
  }

  const leftItems = [];
  const rightItems = [];
  levels.forEach(function (v) {
    const info = byPrice[v];
    if (info.sup.length) {
      leftItems.push({
        v: v,
        text: v + " قاع " + joinNames(info.sup),
      });
    }
    if (info.res.length) {
      rightItems.push({
        v: v,
        text: v + " قمة " + joinNames(info.res),
      });
    }
  });
  const leftPlaced = spread(leftItems);
  const rightPlaced = spread(rightItems);

  let svg = '<svg viewBox="0 0 ' + W + " " + H + '" xmlns="http://www.w3.org/2000/svg">';

  for (let g = 0; g < 5; g++) {
    const yy = MT + (ih * g) / 4;
    svg +=
      '<line x1="' + ML + '" x2="' + (W - MR) + '" y1="' + yy + '" y2="' + yy +
      '" stroke="#1e293b" stroke-width="1"/>';
  }

  // خطوط: قاع تركواز | قمة بنفسجي | الاثنان معًا رمادي محايد
  levels.forEach(function (v) {
    const info = byPrice[v];
    const isSup = info.sup.length > 0;
    const isRes = info.res.length > 0;
    const y = yScale(v);
    let stroke = "#94a3b8";
    if (isSup && isRes) stroke = "#94a3b8"; // محايد
    else if (isSup) stroke = "#2dd4bf";
    else if (isRes) stroke = "#a78bfa";
    const width = isSup && isRes ? 2.2 : 1.8;
    svg +=
      '<line x1="' + ML + '" x2="' + (W - MR) + '" y1="' + y + '" y2="' + y +
      '" stroke="' + stroke + '" stroke-dasharray="6 4" stroke-width="' + width + '" opacity="0.95"/>';
  });

  if (path.length) {
    let d = "";
    path.forEach(function (p, i) {
      d += (i === 0 ? "M" : "L") + xScale(i, path.length) + " " + yScale(p.close) + " ";
    });
    svg +=
      '<path d="' + d + '" fill="none" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>';
    path.forEach(function (p, i) {
      svg +=
        '<circle cx="' + xScale(i, path.length) + '" cy="' + yScale(p.close) +
        '" r="3" fill="#38bdf8"/>';
    });
  }

  leftPlaced.forEach(function (it) {
    svg +=
      '<text x="' + (ML - 8) + '" y="' + (it.y + 4) +
      '" fill="#5eead4" font-size="11" font-weight="600" text-anchor="end">' +
      it.text +
      "</text>";
  });
  rightPlaced.forEach(function (it) {
    svg +=
      '<text x="' + (W - MR + 8) + '" y="' + (it.y + 4) +
      '" fill="#c4b5fd" font-size="11" font-weight="600" text-anchor="start">' +
      it.text +
      "</text>";
  });

  if (price != null) {
    const y = yScale(price);
    const x = path.length ? xScale(path.length - 1, Math.max(path.length, 1)) : ML + iw * 0.92;
    svg +=
      '<line x1="' + ML + '" x2="' + (W - MR) + '" y1="' + y + '" y2="' + y +
      '" stroke="#f8fafc" stroke-width="1.3" opacity="0.45"/>';
    svg +=
      '<circle cx="' + x + '" cy="' + y + '" r="6" fill="#22d3ee" stroke="#f8fafc" stroke-width="2"/>';
    svg +=
      '<text x="' + x + '" y="' + (y - 14) +
      '" fill="#f8fafc" font-size="13" font-weight="700" text-anchor="middle">' +
      fmtNum(price, 2) +
      "</text>";
  }

  svg += "</svg>";
  return svg;
}



/* ===== Map helpers: arrows + internal chart zoom (TradingView-style) ===== */
var mapZoom = 1;
var mapDragY = null;
var mapDragZoom = null;
var mapLastL = null;

function levelArrow(curr, prev) {
  if (curr == null || prev == null || isNaN(Number(curr)) || isNaN(Number(prev))) return "";
  var c = Number(curr), p = Number(prev);
  // تسامح كسور السترايك
  if (Math.abs(c - p) < 0.001)
    return '<span class="lvl-arrow flat" title="ثابت عند ' + fmtStrike(p) + '">·</span>';
  if (c > p)
    return '<span class="lvl-arrow up" title="رُفع من ' + fmtStrike(p) + ' → ' + fmtStrike(c) + '">↑</span>';
  return '<span class="lvl-arrow down" title="نُزّل من ' + fmtStrike(p) + ' → ' + fmtStrike(c) + '">↓</span>';
}

function readPrevLevels(ticker) {
  try {
    var raw = localStorage.getItem("oi-levels-prev-" + ticker);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

function savePrevLevels(ticker, L) {
  try {
    var snap = { as_of: L.as_of || L.updated_at || "", bands: {} };
    ["daily", "tomorrow", "weekly", "opx", "next_opx"].forEach(function (k) {
      var b = L[k] || {};
      snap.bands[k] = { support: b.support, resistance: b.resistance };
    });
    var curKey = "oi-levels-cur-" + ticker;
    var prevKey = "oi-levels-prev-" + ticker;
    var cur = null;
    try { cur = JSON.parse(localStorage.getItem(curKey) || "null"); } catch (e) {}
    if (cur && cur.as_of && snap.as_of && cur.as_of !== snap.as_of) {
      localStorage.setItem(prevKey, JSON.stringify(cur));
    }
    localStorage.setItem(curKey, JSON.stringify(snap));
  } catch (e) {}
}

function getCompareBands(ticker, L) {
  // مصدر وحيد: levels.json من السيرفر (لكل رمز على حدة)
  // لا localStorage — كان يخلط بين SPY وQQQ ويقلب الأسهم
  var out = {};
  ["daily", "tomorrow", "weekly", "opx", "next_opx"].forEach(function (k) {
    var b = L[k] || {};
    out[k] = {
      prev_support: b.prev_support != null ? b.prev_support : null,
      prev_resistance: b.prev_resistance != null ? b.prev_resistance : null,
    };
  });
  return out;
}

function mapScale(L) {
  var bands = ["daily", "tomorrow", "weekly", "opx", "next_opx"];
  var nums = [];
  bands.forEach(function (k) {
    var b = L[k] || {};
    if (b.support != null) nums.push(Number(b.support));
    if (b.resistance != null) nums.push(Number(b.resistance));
  });
  var price = L.close;
  if (price != null && !isNaN(Number(price))) nums.push(Number(price));
  if (!nums.length) return null;
  var minV0 = Math.min.apply(null, nums);
  var maxV0 = Math.max.apply(null, nums);
  var mid = price != null && !isNaN(Number(price)) ? Number(price) : (minV0 + maxV0) / 2;
  var half0 = Math.max((maxV0 - minV0) / 2, 2);
  var half = half0 / Math.max(mapZoom, 0.35);
  return { lo: mid - half, hi: mid + half, mid: mid, minV0: minV0, maxV0: maxV0, price: price };
}


/** يوم بعد يوافق الجمعة/نفس انتهاء الأسبوع → نكتفي ببطاقة الأسبوع */

/** ترتيب بطاقات الماب حسب اليوم (جمعة الأسبوع vs باقي الأيام) */
function getMapBandDefs(L) {
  var meta = (L && L.meta) || {};
  var daily = (L && L.daily) || {};
  var weekly = (L && L.weekly) || {};
  var opx = (L && L.opx) || {};
  var nextOpx = (L && L.next_opx) || {};
  var t = (L && L.tomorrow) || {};

  // جمعة هذا الأسبوع عطلة → المرجع الجمعة التالية + تسمية «الأسبوع القادم»
  var weekWord = meta.weekly_is_next_week ? "الأسبوع القادم" : "الأسبوع";

  var weeklyIsOpx = !!(weekly.exp && opx.exp && String(weekly.exp) === String(opx.exp));
  var dailyIsWeekly =
    meta.today_is_weekly === true ||
    !!(daily.exp && weekly.exp && String(daily.exp) === String(weekly.exp));
  var tomorrowIsWeekly =
    meta.tomorrow_merged_weekly === true ||
    t.merged_into === "weekly" ||
    !!(t.exp && weekly.exp && String(t.exp) === String(weekly.exp));

  function addNextOpx(bands) {
    // دائمًا بطاقة OPX+ (حتى على التابلت) — القيم — إن نقصت
    if (!opx.exp || !nextOpx.exp || String(nextOpx.exp) !== String(opx.exp)) {
      bands.push({ key: "next_opx", label: "OPX+" });
    } else if (nextOpx.exp) {
      bands.push({ key: "next_opx", label: "OPX+" });
    }
    return bands;
  }

  // الجمعة: اليوم = الأسبوع
  if (dailyIsWeekly) {
    var lab = weeklyIsOpx
      ? ("اليوم · " + weekWord + " · OPX")
      : ("اليوم · " + weekWord);
    var bands = [
      { key: "weekly", label: lab },
      { key: "tomorrow", label: "يوم بعد" },
    ];
    if (!weeklyIsOpx) bands.push({ key: "opx", label: "OPX" });
    return addNextOpx(bands);
  }

  // الخميس: يوم بعد = الجمعة = الأسبوع
  if (tomorrowIsWeekly) {
    var lab2 = weeklyIsOpx
      ? ("يوم بعد · " + weekWord + " · OPX")
      : ("يوم بعد · " + weekWord);
    var bands2 = [
      { key: "daily", label: "اليوم" },
      { key: "weekly", label: lab2 },
    ];
    if (!weeklyIsOpx) bands2.push({ key: "opx", label: "OPX" });
    return addNextOpx(bands2);
  }

  // إثنين–أربعاء (وأي يوم عادي)
  var wlab = weeklyIsOpx ? (weekWord + " · OPX") : weekWord;
  var bands3 = [
    { key: "daily", label: "اليوم" },
    { key: "tomorrow", label: "يوم بعد" },
    { key: "weekly", label: wlab },
  ];
  if (!weeklyIsOpx) bands3.push({ key: "opx", label: "OPX" });
  return addNextOpx(bands3);
}


function shouldSkipOpx(L) {
  if (!L) return false;
  var w = L.weekly || {};
  var o = L.opx || {};
  return !!(w.exp && o.exp && w.exp === o.exp);
}

function shouldSkipTomorrow(L) {
  if (!L) return false;
  var t = L.tomorrow || {};
  var w = L.weekly || {};
  var d = L.daily || {};
  if (L.meta && L.meta.tomorrow_merged_weekly) return true;
  if (t.merged_into === "weekly") return true;
  // انتهاء يوم بعد = انتهاء الأسبوع → مدمج في بطاقة الأسبوع
  if (t.exp && w.exp && String(t.exp) === String(w.exp)) return true;
  if (t.support == null && t.resistance == null && !t.exp) return true;
  // تطابق تام مع اليوم → لا بطاقة مكررة
  if (
    t.exp && d.exp && String(t.exp) === String(d.exp) &&
    t.support === d.support && t.resistance === d.resistance
  ) return true;
  return false;
}


function renderMapPanel(L) {
  mapLastL = L;
  const price = L.close;
  const bands = getMapBandDefs(L);

  // قارن أولًا ثم احفظ — حتى لا تُستبدل لقطة الأمس قبل المقارنة
  const cmp = getCompareBands(state.ticker, L);
  savePrevLevels(state.ticker, L);

  const byPrice = {};
  function add(v, kind, lab) {
    if (v == null || isNaN(Number(v))) return;
    const k = strikeKey(v);
    if (!byPrice[k]) byPrice[k] = { sup: false, res: false, labels: [] };
    if (kind === "sup") byPrice[k].sup = true;
    if (kind === "res") byPrice[k].res = true;
    if (lab && byPrice[k].labels.indexOf(lab) < 0) byPrice[k].labels.push(lab);
  }
  bands.forEach(function (b) {
    // تخطي يوم بعد إذا اندمجت مع الأسبوع
    if (b.key === "tomorrow" && shouldSkipTomorrow(L)) return;
    if (b.key === "opx" && shouldSkipOpx(L)) return;
    const block = L[b.key] || {};
    add(block.support, "sup", b.label);
    add(block.resistance, "res", b.label);
  });

  const sc = mapScale(L);
  if (!sc) {
    return '<div class="map-h1"><p style="color:#94a3b8;text-align:center;padding:20px">لا مستويات متاحة</p></div>';
  }
  const lo = sc.lo, hi = sc.hi, span = hi - lo || 1;
  function pct(v) {
    return ((Number(v) - lo) / span) * 100;
  }

  // axis ticks inside chart (TradingView-style)
  var tickCount = 8;
  var ticksHtml = "";
  for (var ti = 0; ti <= tickCount; ti++) {
    var tv = lo + (span * ti) / tickCount;
    var tPct = (ti / tickCount) * 100;
    ticksHtml +=
      '<div class="axis-tick" style="bottom:' + tPct.toFixed(2) + '%">' +
      '<span>' + (Math.round(tv * 100) / 100) + "</span></div>";
  }

  let levelsHtml = "";
  Object.keys(byPrice)
    .map(Number)
    .sort(function (a, b) { return a - b; })
    .forEach(function (strike) {
      if (strike < lo || strike > hi) return;
      const info = byPrice[strike];
      const isDual = info.sup && info.res;
      const cls = isDual ? "dual" : info.res ? "res" : "sup";
      const label = isDual ? fmtStrike(strike) + " قاع+قمة" : fmtStrike(strike);
      levelsHtml +=
        '<div class="level ' + cls + '" style="bottom:' + pct(strike).toFixed(2) + '%">' +
        '<div class="line"></div><div class="end"></div><div class="num">' + label + "</div></div>";
    });

  let pxHtml = "";
  if (price != null && !isNaN(Number(price)) && Number(price) >= lo && Number(price) <= hi) {
    pxHtml =
      '<div class="px" style="bottom:' + pct(price).toFixed(2) + '%"><span>' +
      fmtNum(price, 2) +
      "</span></div>";
  }

  let cards = "";
  bands.forEach(function (b) {
    if (b.key === "tomorrow" && shouldSkipTomorrow(L)) return;
    if (b.key === "opx" && shouldSkipOpx(L)) return;
    const block = L[b.key] || {};
    const peak = block.resistance;
    const floor = block.support;
    // أظهر البطاقة حتى بدون بيانات (قمة/قاع —) — مهم للتابلت OPX+
    const c = cmp[b.key] || {};
    const aR = levelArrow(peak, c.prev_resistance);
    const aS = levelArrow(floor, c.prev_support);
    cards +=
      '<div class="card"><div class="t">' + b.label + "</div>" +
      '<div class="r res"><span>قمة ' + aR + "</span><b>" + (peak != null ? fmtStrike(peak) : "—") + "</b></div>" +
      '<div class="r sup"><span>قاع ' + aS + "</span><b>" + (floor != null ? fmtStrike(floor) : "—") + "</b></div></div>";
  });

  return (
    '<div class="map-h1">' +
    '<div class="price-card">' +
    '<div class="close-label">الإغلاق</div>' +
    '<b>' + (price != null ? fmtNum(price, 2) : "—") + "</b>" +
    '<p class="map-range-intro">تُحدد القمم والقيعان بناءً على نطاق السترايكات المُختار<br><span class="map-range-sub" dir="rtl">(حيث ALL يمثل النطاق العام)</span></p>' +
    '<div class="map-range-row">' +
      mapRangeChip("30", state.mapRange) +
      mapRangeChip("50", state.mapRange) +
      mapRangeChip("100", state.mapRange) +
      mapRangeChip("ALL", state.mapRange) +
    "</div>" +
    "</div>" +
    '<div class="grid-wrap">' +
    '<div class="stage" id="mapStage">' +
    '<div class="track"></div>' +
    levelsHtml +
    pxHtml +
    '<div class="price-axis" id="mapPriceAxis" title="اسحب للتكبير أو التصغير">' +
    ticksHtml +
    '<div class="axis-grip"></div>' +
    "</div>" +
    '<div class="zoom-badge" id="mapZoomBadge">' + mapZoom.toFixed(1) + "×</div>" +
    "</div>" +
    '<div class="cards">' + cards + "</div>" +
    "</div></div>"
  );
}

function bindMapRangeChips() {
  document.querySelectorAll("[data-map-range]").forEach(function (btn) {
    btn.onclick = function (e) {
      e.preventDefault();
      e.stopPropagation();
      setMapRange(btn.getAttribute("data-map-range"));
    };
  });
}

function bindMapZoom(L) {
  bindMapRangeChips();

  mapLastL = L;
  var stage = document.getElementById("mapStage");
  var axis = document.getElementById("mapPriceAxis");
  if (!stage) return;

  function fullRedraw() {
    var body = document.getElementById("mapBody");
    if (!body || !mapLastL) return;
    body.innerHTML = renderMapPanel(mapLastL);
    bindMapZoom(mapLastL);
  }

  function setZoom(next) {
    if (next < 0.5) next = 0.5;
    if (next > 8) next = 8;
    next = Math.round(next * 20) / 20;
    if (next === mapZoom) return false;
    mapZoom = next;
    return true;
  }

  // Wheel → zoom (spread/compress levels around price)
  function onWheel(e) {
    e.preventDefault();
    e.stopPropagation();
    if (setZoom(mapZoom + (e.deltaY > 0 ? -0.3 : 0.3))) fullRedraw();
  }
  stage.addEventListener("wheel", onWheel, { passive: false });
  if (axis) axis.addEventListener("wheel", onWheel, { passive: false });

  // Drag on price axis (window-level move so redraw won't kill drag)
  var dragTarget = axis || stage;
  var dragging = false;
  var startY = 0;
  var startZoom = 1;

  function onWinMove(e) {
    if (!dragging) return;
    var clientY = e.clientY != null ? e.clientY : (e.touches && e.touches[0] ? e.touches[0].clientY : null);
    if (clientY == null) return;
    var dy = startY - clientY;
    var next = startZoom + dy / 60;
    if (!setZoom(next)) return;
    // re-render chart while keeping window listeners
    var body = document.getElementById("mapBody");
    if (!body) return;
    body.innerHTML = renderMapPanel(mapLastL);
    // re-get elements (listeners stay on window)
    stage = document.getElementById("mapStage");
    axis = document.getElementById("mapPriceAxis");
    if (stage) stage.addEventListener("wheel", onWheel, { passive: false });
    if (axis) {
      axis.addEventListener("wheel", onWheel, { passive: false });
      axis.style.cursor = "ns-resize";
    }
  }
  function onWinUp() {
    if (!dragging) return;
    dragging = false;
    window.removeEventListener("pointermove", onWinMove);
    window.removeEventListener("pointerup", onWinUp);
    window.removeEventListener("pointercancel", onWinUp);
    window.removeEventListener("mousemove", onWinMove);
    window.removeEventListener("mouseup", onWinUp);
    window.removeEventListener("touchmove", onWinMove);
    window.removeEventListener("touchend", onWinUp);
    fullRedraw();
  }

  function startDrag(clientY) {
    dragging = true;
    startY = clientY;
    startZoom = mapZoom;
    window.addEventListener("pointermove", onWinMove);
    window.addEventListener("pointerup", onWinUp);
    window.addEventListener("pointercancel", onWinUp);
    window.addEventListener("mousemove", onWinMove);
    window.addEventListener("mouseup", onWinUp);
    window.addEventListener("touchmove", onWinMove, { passive: false });
    window.addEventListener("touchend", onWinUp);
  }

  if (dragTarget) {
    dragTarget.style.cursor = "ns-resize";
    dragTarget.onpointerdown = function (e) {
      e.preventDefault();
      e.stopPropagation();
      startDrag(e.clientY);
    };
    dragTarget.onmousedown = function (e) {
      e.preventDefault();
      startDrag(e.clientY);
    };
    dragTarget.ontouchstart = function (e) {
      if (!e.touches || !e.touches[0]) return;
      startDrag(e.touches[0].clientY);
    };
    dragTarget.ondblclick = function (e) {
      e.preventDefault();
      mapZoom = 1;
      fullRedraw();
    };
  }
}




function mapRangeN(range) {
  if (range === "30") return 30;
  if (range === "50") return 50;
  if (range === "100") return 100;
  return null;
}

/** فهرس آخر سحب حقيقي لانتهاء معيّن (مصفوفة pull_dates الخاصة به) */
function expPullIndices(data, exp) {
  var block = data && data.by_expiration && data.by_expiration[exp];
  if (!block) return { last: -1, prev: -1, pulls: [] };
  var pulls = (block.pull_dates && block.pull_dates.length)
    ? block.pull_dates.slice()
    : (data.pull_dates || []).slice();
  var last = pulls.length - 1;
  while (last >= 0) {
    var sum = 0;
    for (var i = 0; i < (block.rows || []).length; i++) {
      var r = block.rows[i];
      sum += Number((r.calls && r.calls[last]) || 0) + Number((r.puts && r.puts[last]) || 0);
    }
    if (sum > 0) break;
    last--;
  }
  return { last: last, prev: last > 0 ? last - 1 : -1, pulls: pulls };
}

/**
 * أعلى Put = قاع، أعلى Call = قمة — بنفس منطق الجدول.
 * يستخدم فهرس pull_dates الخاص بالانتهاء (لا العام).
 */
function maxOiNearClose(data, exp, close, nEach, dateIdx) {
  var block = data && data.by_expiration && data.by_expiration[exp];
  if (!block || !block.rows || !block.rows.length) {
    return { support: null, resistance: null };
  }
  var pulls = (block.pull_dates && block.pull_dates.length)
    ? block.pull_dates
    : (data.pull_dates || []);
  var idx = dateIdx;
  if (idx == null || idx < 0) {
    idx = pulls.length - 1;
    while (idx >= 0) {
      var sum = 0;
      for (var ri = 0; ri < block.rows.length; ri++) {
        var rr = block.rows[ri];
        sum += Number((rr.calls && rr.calls[idx]) || 0) + Number((rr.puts && rr.puts[idx]) || 0);
      }
      if (sum > 0) break;
      idx--;
    }
  }
  if (idx < 0) return { support: null, resistance: null };

  var rows = block.rows.map(function (r) {
    var callArr = r.calls || [];
    var putArr = r.puts || [];
    return {
      strike: Number(r.strike),
      call: Number(idx < callArr.length ? callArr[idx] : 0) || 0,
      put: Number(idx < putArr.length ? putArr[idx] : 0) || 0,
    };
  });
  if (close != null && !isNaN(Number(close)) && nEach != null) {
    var cnum = Number(close);
    rows = nearStrikesSplit(rows, cnum, nEach, function (r) { return r.strike; });
  } else {
    rows.sort(function (a, b) { return a.strike - b.strike; });
  }
  var maxPut = -1, maxCall = -1, sup = null, res = null;
  rows.forEach(function (r) {
    if (r.put > maxPut) { maxPut = r.put; sup = r.strike; }
    if (r.call > maxCall) { maxCall = r.call; res = r.strike; }
  });
  if (maxPut <= 0 && maxCall <= 0) return { support: null, resistance: null };
  return { support: sup, resistance: res, _idx: idx, _pull: pulls[idx] || null };
}

async function levelsForMapRange(baseL, range) {
  if (!baseL) return baseL;
  var data;
  try { data = await loadTicker(state.ticker); } catch (e) { return baseL; }
  var nEach = mapRangeN(range);
  var close = baseL.close != null ? baseL.close : data.close;
  var L2 = JSON.parse(JSON.stringify(baseL));
  L2.mapRange = range || "ALL";
  L2.close = close;
  ["daily", "tomorrow", "weekly", "opx", "next_opx"].forEach(function (key) {
    var band = L2[key] || {};
    var exp = band.exp;
    if (!exp) return;
    var ix = expPullIndices(data, exp);
    var useLastOnly =
      String(state.ticker).toUpperCase() === "SPX" && isThirdFridayExp(exp);
    var cur = maxOiNearClose(data, exp, close, nEach, ix.last);
    var old = (!useLastOnly && ix.prev >= 0)
      ? maxOiNearClose(data, exp, close, nEach, ix.prev)
      : {};
    L2[key] = Object.assign({}, band, {
      support: cur.support,
      resistance: cur.resistance,
      prev_support: old.support != null ? old.support : null,
      prev_resistance: old.resistance != null ? old.resistance : null,
      range: range || "ALL",
      pull_date: cur._pull || (ix.pulls[ix.last] || null),
    });
  });
  return L2;
}

function mapRangeChip(val, cur) {
  var active = (cur || "ALL") === val ? " active" : "";
  return (
    '<button type="button" class="map-range-chip' + active + '" data-map-range="' + val + '">' +
    val + "</button>"
  );
}

function mapRangeHint(range) {
  if (range === "30") return "30 — نفس نطاق الواجهة";
  if (range === "50") return "50 — نفس نطاق الواجهة";
  if (range === "100") return "100 سترايك تحت/فوق الإغلاق (الماب فقط)";
  return "ALL — كل السترايكات";
}



async function setMapRange(range) {
  state.mapRange = range || "ALL";
  if (!$("#mapModal") || $("#mapModal").classList.contains("hidden")) return;
  const body = $("#mapBody");
  if (!body) return;
  body.innerHTML = '<p style="color:#94a3b8">جاري تحديث النطاق…</p>';
  try {
    var raw = mapRawL;
    if (!raw) {
      const all = await loadLevels();
      raw = (all.tickers || {})[state.ticker];
      mapRawL = raw;
    }
    if (!raw) throw new Error("لا بيانات");
    mapZoom = 1;
    const L = await levelsForMapRange(raw, state.mapRange);
    body.innerHTML = renderMapPanel(L);
    bindMapZoom(L);
  } catch (e) {
    body.innerHTML = '<p style="color:#f87171">' + (e.message || e) + "</p>";
  }
}

function closeMap() {
  const modal = $("#mapModal");
  if (modal) modal.classList.add("hidden");
}



// —— تعليقات خاصة (Web3Forms) ——
// ضعي مفتاحك من https://web3forms.com بعد التسجيل (Access Key)
const FEEDBACK_ACCESS_KEY = "53716803-35b4-4c15-a27e-0cde07f2e555";

function openFeedback() {
  const modal = $("#feedbackModal");
  if (!modal) return;
  const st = $("#fbStatus");
  if (st) st.textContent = "";
  modal.classList.remove("hidden");
}
function closeFeedback() {
  const modal = $("#feedbackModal");
  if (modal) modal.classList.add("hidden");
}
async function submitFeedback(e) {
  if (e && e.preventDefault) e.preventDefault();
  const st = $("#fbStatus");
  const msg = ($("#fbMsg") && $("#fbMsg").value || "").trim();
  const name = ($("#fbName") && $("#fbName").value || "").trim();
  if (!msg) {
    if (st) st.textContent = "اكتبي التعليق أولًا";
    return;
  }
  if (!FEEDBACK_ACCESS_KEY) {
    if (st) st.textContent = "لم يُضبط مفتاح الإرسال بعد (Web3Forms)";
    setStatus("أضيفي FEEDBACK_ACCESS_KEY في app.js", "err");
    return;
  }
  if (st) st.textContent = "جاري الإرسال…";
  try {
    const res = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: FEEDBACK_ACCESS_KEY,
        subject: "Oi Web — تعليق جديد",
        from_name: name || "زائر Oi",
        message: msg,
        ticker: state.ticker || "",
      }),
    });
    const data = await res.json();
    if (data.success) {
      if (st) st.textContent = "✅ تم الإرسال — شكرًا لك";
      if ($("#fbMsg")) $("#fbMsg").value = "";
      if ($("#fbName")) $("#fbName").value = "";
      setStatus("✅ وصل تعليقك", "ok");
      setTimeout(closeFeedback, 1200);
    } else {
      if (st) st.textContent = data.message || "تعذر الإرسال";
    }
  } catch (err) {
    if (st) st.textContent = "خطأ شبكة — حاولي لاحقًا";
  }
}


(function bindDdReposition() {
  function repo() {
    try {
      var eBtn = document.getElementById("expDdBtn");
      var eList = document.getElementById("expDdList");
      if (eBtn && eList && eBtn.classList.contains("open") && !eList.hidden) placeFixedDropdown(eBtn, eList);
      var sBtn = document.getElementById("stocksDdBtn");
      var sList = document.getElementById("stocksDdList");
      if (sBtn && sList && sBtn.classList.contains("open") && !sList.hidden) placeFixedDropdown(sBtn, sList);
    } catch (e) {}
  }
  window.addEventListener("resize", repo);
  window.addEventListener("scroll", repo, true);
})();

document.addEventListener("DOMContentLoaded", init);

/* ===== شريط التحكم — مؤشر الشرائح المنزلقة (تجميلي فقط، لا يغيّر منطق التطبيق) ===== */
(function () {
  function place(host) {
    var on = host.querySelector(":scope > .chip.active, :scope > .series-btn.active");
    var f = host.querySelector(".days-free-input");
    if (f) {
      [["width", "36px"], ["min-width", "36px"], ["max-width", "36px"], ["height", "30px"], ["min-height", "30px"], ["max-height", "30px"],
       ["flex", "0 0 36px"], ["margin", "0 0 0 4px"], ["background", "#1a2332"], ["border", "1px solid #2a3548"], ["border-radius", "8px"],
       ["font-size", "12px"], ["color", "#e8eefb"]].forEach(function (p) { f.style.setProperty(p[0], p[1], "important"); });
    }
    var ind = host.querySelector(":scope > .oi-ind");
    if (!ind) {
      ind = document.createElement("span");
      ind.className = "oi-ind";
      host.insertBefore(ind, host.firstChild);
      var s = host.__oi || (on ? { l: on.offsetLeft, w: on.offsetWidth, v: true } : { l: 0, w: 0, v: false });
      ind.style.transition = "none";
      ind.style.left = s.l + "px";
      ind.style.width = s.w + "px";
      if (s.v) ind.classList.add("show");
      void ind.offsetWidth;
      ind.style.transition = "";
    }
    if (!on) {
      ind.classList.remove("show");
      if (host.__oi) host.__oi.v = false;
      return;
    }
    var l = on.offsetLeft, w = on.offsetWidth;
    ind.style.left = l + "px";
    ind.style.width = w + "px";
    ind.classList.add("show");
    host.__oi = { l: l, w: w, v: true };
  }
  function setupSlide() {
    var controls = document.querySelector(".controls");
    if (!controls || controls.classList.contains("oi-slide")) return;
    var sb = document.getElementById("seriesBtn"), tw = document.getElementById("tawafuqBtn");
    if (sb && tw && sb.parentNode && sb.parentNode === tw.parentNode && !sb.parentNode.classList.contains("oi-seg")) {
      var seg = document.createElement("div");
      seg.className = "oi-seg";
      sb.parentNode.insertBefore(seg, sb);
      seg.appendChild(sb);
      seg.appendChild(tw);
      var __tt = document.getElementById("totTabBtn");   // تبويب «المجموع ككل» داخل نفس الشريحة (النسخة المخفية الثانية)
      if (__tt) seg.appendChild(__tt);
    }
    var hosts = [].slice.call(controls.querySelectorAll(".oi-seg, #daysRow, #strikesRow"));
    hosts.forEach(function (host) {
      var pending = false;
      var mo = new MutationObserver(function () {
        if (pending) return;
        pending = true;
        requestAnimationFrame(function () { pending = false; place(host); mo.takeRecords(); });
      });
      mo.observe(host, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
      place(host);
      mo.takeRecords();
    });
    controls.classList.add("oi-slide");
    var all = function () { hosts.forEach(place); };
    window.addEventListener("resize", all);
    window.addEventListener("load", all);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(all);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(setupSlide, 0); });
  else setTimeout(setupSlide, 0);
})();

/* إظهار الواجهة بعد بنائها فقط: يمنع ومضة الواجهة غير المكتملة أثناء التحميل (احتياطي CSS يظهرها بعد 7 ثوانٍ) */
(function () {
  function reveal() {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { document.documentElement.classList.remove("oi-loading"); });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", reveal);
  else reveal();
})();
