import { NextResponse } from "next/server";

const SHAWARMA_UPSTREAM = "https://order.shawarmahouse.com.sa";
const SHAWARMA_FAVICON =
  "https://s3.eu-west-1.amazonaws.com/cdn.getsolo.io/1716990934665733d63776b_shw_logo.png";

const DEFAULT_CHROME_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const DEFAULT_MOBILE_CHROME_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Mobile/15E148 Safari/604.1";

const STATIC_FILE_EXT_RE =
  /\.(?:js|mjs|cjs|css|map|png|jpe?g|gif|webp|avif|svg|ico|cur|woff2?|ttf|eot|otf|pdf|mp4|webm|mp3|wav|ogg|json|xml|txt|wasm|gz|br)$/i;

function stripFrameParam(rawSearch: string): string {
  const raw = (rawSearch || "").replace(/^\?/, "");
  if (!raw) return "";
  const parts = raw
    .split("&")
    .filter(
      (part) =>
        part.length > 0 && part !== "__frame" && !part.startsWith("__frame="),
    );
  return parts.length > 0 ? `?${parts.join("&")}` : "";
}

function appendFrameParam(rawSearch: string): string {
  const cleaned = stripFrameParam(rawSearch).replace(/^\?/, "");
  return cleaned ? `?${cleaned}&__frame=1` : "?__frame=1";
}

function getUpstreamUserAgent(incomingUa?: string | null): string {
  if (!incomingUa) return DEFAULT_CHROME_UA;
  if (/mobile|android|iphone|ipad/i.test(incomingUa)) {
    return DEFAULT_MOBILE_CHROME_UA;
  }
  return DEFAULT_CHROME_UA;
}

function isCheckoutRoutePath(pathname: string): boolean {
  return /(?:^|\/)(?:checkout|payment|pay)(?:\/|\?|#|$)/i.test(
    String(pathname || ""),
  );
}

function buildHostShellHtml(
  localPath: string,
  search: string,
  showCheckoutNoticeOnLoad = false,
): string {
  const initialFrameSrc = `${localPath}${appendFrameParam(search)}`;
  const defaultTitle = "بيت الشاورما | Shawarma House";

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
  <meta name="robots" content="noindex, nofollow, noarchive" />
  <title>${defaultTitle}</title>
  <link rel="icon" href="${SHAWARMA_FAVICON}" sizes="32x32" />
  <style id="ep-tab-guard-style">html { visibility: hidden; }</style>
  <script>
    (function () {
      try {
        if (window.sessionStorage.getItem("__ep_tab_verified") !== "1") {
          var nextTarget = window.location.pathname + window.location.search + window.location.hash;
          window.location.replace("/__auth/reenter?next=" + encodeURIComponent(nextTarget));
          return;
        }
      } catch (e) {}
      window.__epTabAuthorized = true;
      var gs = document.getElementById("ep-tab-guard-style");
      if (gs) gs.remove();
    })();
  </script>
  <style>
    :root {
      --ep-bar-h: 38px;
    }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: #ffffff;
    }
    #eracoda-top-disclaimer {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      min-height: 38px;
      z-index: 2147483640;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      padding: 6px 14px;
      background: linear-gradient(90deg, #0b1424 0%, #101c33 50%, #0b1424 100%);
      border-bottom: 1px solid rgba(243, 97, 30, 0.5);
      color: #cbd5e1;
      font-family: system-ui, -apple-system, "Segoe UI", Tahoma, Roboto, sans-serif;
      font-size: 12.5px;
      line-height: 1.45;
      text-align: center;
      box-sizing: border-box;
      flex-wrap: wrap;
    }
    #eracoda-top-disclaimer .ep-top-logo {
      height: 20px;
      width: auto;
      display: block;
      flex: 0 0 auto;
    }
    #eracoda-top-disclaimer .ep-top-sep {
      width: 1px;
      height: 14px;
      background: rgba(255, 255, 255, 0.16);
      flex: 0 0 auto;
    }
    #eracoda-top-disclaimer strong {
      color: #ffffff;
      font-weight: 600;
    }
    #eracoda-top-disclaimer a {
      color: #ff8547;
      font-weight: 600;
      text-decoration: none;
      direction: ltr;
      unicode-bidi: isolate;
      margin-inline-start: 4px;
    }
    #eracoda-top-disclaimer a:hover {
      text-decoration: underline;
    }
    #shawarma-live-frame {
      position: fixed;
      top: var(--ep-bar-h);
      left: 0;
      right: 0;
      bottom: 0;
      width: 100vw;
      height: calc(100vh - var(--ep-bar-h));
      border: none;
      margin: 0;
      padding: 0;
      z-index: 1;
      background: #ffffff;
    }
    #lk-iframe-embed-wrapper {
      bottom: 0 !important;
      right: 0 !important;
    }
    #eracoda-demo-checkout-overlay {
      position: fixed;
      inset: 0;
      z-index: 2147483647;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background: rgba(7, 12, 22, 0.76);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
      font-family: system-ui, -apple-system, "Segoe UI", Tahoma, Roboto, sans-serif;
    }
    #eracoda-demo-checkout-overlay.open {
      display: flex;
    }
    #eracoda-demo-checkout-card {
      position: relative;
      width: 100%;
      max-width: 440px;
      background: linear-gradient(180deg, #101c33 0%, #0b1424 100%);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 16px;
      padding: 28px 24px 24px;
      color: #e2e8f0;
      text-align: center;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.55);
    }
    #eracoda-demo-checkout-close {
      position: absolute;
      top: 12px;
      inset-inline-end: 12px;
      width: 32px;
      height: 32px;
      border: 0;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.06);
      color: #94a3b8;
      font-size: 20px;
      line-height: 1;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background .15s, color .15s;
    }
    #eracoda-demo-checkout-close:hover {
      background: rgba(255, 255, 255, 0.14);
      color: #ffffff;
    }
    #eracoda-demo-checkout-logo {
      height: 46px;
      width: auto;
      display: block;
      margin: 0 auto 16px;
    }
    #eracoda-demo-checkout-title {
      margin: 0 0 10px;
      font-size: 18px;
      font-weight: 700;
      color: #ffffff;
    }
    #eracoda-demo-checkout-body {
      margin: 0 0 22px;
      font-size: 14px;
      line-height: 1.8;
      color: #cbd5e1;
    }
    #eracoda-demo-checkout-body strong {
      color: #ff8547;
      font-weight: 600;
    }
    .eracoda-demo-actions {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    #eracoda-demo-checkout-go {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      height: 44px;
      border-radius: 10px;
      background: #f3611e;
      color: #ffffff;
      font-size: 14.5px;
      font-weight: 700;
      text-decoration: none;
      transition: background .15s;
    }
    #eracoda-demo-checkout-go:hover {
      background: #ff7a3d;
    }
    #eracoda-demo-checkout-back {
      width: 100%;
      height: 42px;
      border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      background: rgba(255, 255, 255, 0.04);
      color: #cbd5e1;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      transition: background .15s, color .15s;
    }
    #eracoda-demo-checkout-back:hover {
      background: rgba(255, 255, 255, 0.1);
      color: #ffffff;
    }
    /* Khulood floating toast & search results drawer (Shawarma House orange theme) */
    #khulood-toast {
      position: fixed;
      top: calc(var(--ep-bar-h) + 12px);
      left: 50%;
      transform: translateX(-50%) translateY(-10px);
      z-index: 2147483644;
      padding: 8px 18px;
      border-radius: 999px;
      background: #f3611e;
      color: #ffffff;
      font-family: "Cairo", system-ui, -apple-system, "Segoe UI", Tahoma, Roboto, sans-serif;
      font-size: 13px;
      font-weight: 700;
      box-shadow: 0 10px 28px rgba(243, 97, 30, 0.35);
      opacity: 0;
      pointer-events: none;
      transition: opacity .22s ease, transform .22s ease;
      max-width: 90vw;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    #khulood-toast.show {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }
    #khulood-search-overlay {
      position: fixed;
      inset: 0;
      top: var(--ep-bar-h);
      z-index: 2147483645;
      display: none;
      align-items: flex-start;
      justify-content: center;
      padding: 20px 16px;
      background: rgba(15, 23, 42, 0.48);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      font-family: "Cairo", system-ui, -apple-system, "Segoe UI", Tahoma, Roboto, sans-serif;
      box-sizing: border-box;
      overflow-y: auto;
    }
    #khulood-search-overlay.open {
      display: flex;
    }
    #khulood-search-panel {
      width: 100%;
      max-width: 680px;
      max-height: calc(100vh - var(--ep-bar-h) - 108px);
      background: #ffffff;
      border-radius: 16px;
      border: 1px solid rgba(243, 97, 30, 0.18);
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.24);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .kh-search-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 14px 18px;
      background: linear-gradient(90deg, #d94f10 0%, #f3611e 60%, #ff7a3d 100%);
      color: #ffffff;
    }
    .kh-search-title {
      margin: 0;
      font-size: 15px;
      font-weight: 700;
    }
    .kh-search-close {
      width: 32px;
      height: 32px;
      border: 0;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.18);
      color: #ffffff;
      font-size: 20px;
      line-height: 1;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .kh-search-close:hover {
      background: rgba(255, 255, 255, 0.3);
    }
    #khulood-search-list {
      padding: 12px;
      overflow-y: auto;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 10px;
    }
    .kh-search-card {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px;
      border-radius: 12px;
      border: 1px solid #f1f5f9;
      background: #ffffff;
      cursor: pointer;
      text-align: start;
      transition: border-color .15s, box-shadow .15s, transform .15s;
    }
    .kh-search-card:hover {
      border-color: #f3611e;
      box-shadow: 0 6px 18px rgba(243, 97, 30, 0.14);
      transform: translateY(-1px);
    }
    .kh-search-img {
      width: 60px;
      height: 60px;
      border-radius: 10px;
      object-fit: cover;
      background: #fff1e8;
      flex: 0 0 60px;
    }
    .kh-search-info {
      flex: 1;
      min-width: 0;
    }
    .kh-search-name {
      font-size: 14px;
      font-weight: 700;
      color: #1a1a1a;
      margin: 0 0 4px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .kh-search-price {
      font-size: 13px;
      font-weight: 700;
      color: #f3611e;
      margin: 0;
    }
  </style>
</head>
<body>
  <div id="eracoda-top-disclaimer" dir="rtl">
    <img class="ep-top-logo" src="/udeal-logo-compact.png" alt="Udeal" />
    <span class="ep-top-sep" aria-hidden="true"></span>
    <span id="eracoda-top-disclaimer-text"></span>
  </div>

  <iframe
    id="shawarma-live-frame"
    src="about:blank"
    allow="fullscreen *; geolocation *; autoplay *; clipboard-write *"
  ></iframe>

  <div id="khulood-toast" role="status" aria-live="polite"></div>

  <div id="khulood-search-overlay" role="dialog" aria-modal="true" aria-labelledby="khulood-search-title">
    <div id="khulood-search-panel">
      <div class="kh-search-header">
        <h2 class="kh-search-title" id="khulood-search-title"></h2>
        <button type="button" class="kh-search-close" id="khulood-search-close" aria-label="Close">&times;</button>
      </div>
      <div id="khulood-search-list"></div>
    </div>
  </div>

  <div id="eracoda-demo-checkout-overlay" role="dialog" aria-modal="true" aria-labelledby="eracoda-demo-checkout-title">
    <div id="eracoda-demo-checkout-card">
      <button type="button" id="eracoda-demo-checkout-close" aria-label="Close">&times;</button>
      <img id="eracoda-demo-checkout-logo" src="/udeal-logo-dark.png" alt="Udeal" />
      <h2 id="eracoda-demo-checkout-title">هذا الموقع للعرض والتجربة فقط</h2>
      <p id="eracoda-demo-checkout-body"></p>
      <div class="eracoda-demo-actions">
        <a id="eracoda-demo-checkout-go" href="${SHAWARMA_UPSTREAM}" target="_blank" rel="noopener noreferrer"></a>
        <button type="button" id="eracoda-demo-checkout-back"></button>
      </div>
    </div>
  </div>

  <script>
    (function () {
      if (!window.__epTabAuthorized) return;
      var INITIAL_FRAME_SRC = ${JSON.stringify(initialFrameSrc)};
      var frame = document.getElementById("shawarma-live-frame");
      var topBar = document.getElementById("eracoda-top-disclaimer");
      var topBarText = document.getElementById("eracoda-top-disclaimer-text");
      var checkoutOverlay = document.getElementById("eracoda-demo-checkout-overlay");
      var checkoutCard = document.getElementById("eracoda-demo-checkout-card");
      var checkoutTitle = document.getElementById("eracoda-demo-checkout-title");
      var checkoutBody = document.getElementById("eracoda-demo-checkout-body");
      var checkoutGo = document.getElementById("eracoda-demo-checkout-go");
      var checkoutBack = document.getElementById("eracoda-demo-checkout-back");
      var checkoutClose = document.getElementById("eracoda-demo-checkout-close");
      var currentLang = "ar";

      function syncTopBarHeight() {
        if (!topBar) return;
        var h = topBar.offsetHeight || 38;
        document.documentElement.style.setProperty("--ep-bar-h", h + "px");
      }

      function updateTopDisclaimerBar(langHint) {
        if (!topBar || !topBarText) return;
        var activeLang =
          langHint === "ar" || langHint === "en" ? langHint : currentLang || "ar";
        currentLang = activeLang;

        if (activeLang === "en") {
          document.documentElement.lang = "en";
          document.documentElement.dir = "ltr";
          topBar.setAttribute("dir", "ltr");
          topBarText.innerHTML =
            '<strong>Technical Demo</strong> by Udeal for AI voice assistant preview — Not the official Shawarma House ordering site. For real orders visit <a href="https://order.shawarmahouse.com.sa" target="_blank" rel="noopener noreferrer">order.shawarmahouse.com.sa</a>';
        } else {
          document.documentElement.lang = "ar";
          document.documentElement.dir = "rtl";
          topBar.setAttribute("dir", "rtl");
          topBarText.innerHTML =
            'هذه <strong>بيئة عرض وتجربة تقنية</strong> من Udeal لاستعراض المساعد الصوتي، وليست الموقع الرسمي لبيت الشاورما — للطلب الفعلي: <a href="https://order.shawarmahouse.com.sa" target="_blank" rel="noopener noreferrer">order.shawarmahouse.com.sa</a>';
        }
        syncTopBarHeight();
      }

      updateTopDisclaimerBar("ar");
      window.addEventListener("resize", syncTopBarHeight);

      if (frame) {
        frame.src = INITIAL_FRAME_SRC;
      }

      function isCheckoutPath(pathStr) {
        return /(?:^|\\/)(?:checkout|payment|pay)(?:\\/|\\?|#|$)/i.test(String(pathStr || ""));
      }

      window.__showEraCodaCheckoutModal = function (preferredLang) {
        if (!checkoutOverlay || !checkoutCard) return;
        var activeLang =
          preferredLang === "ar" || preferredLang === "en"
            ? preferredLang
            : currentLang || "ar";

        if (activeLang === "en") {
          checkoutCard.setAttribute("dir", "ltr");
          checkoutTitle.textContent = "Demo Environment Only";
          checkoutBody.innerHTML =
            "This site is a technical demo by <strong>Udeal</strong> to showcase the AI voice assistant. Checkout and real orders are disabled here. To place a real order, please visit the official Shawarma House ordering website.";
          checkoutGo.textContent = "Go to Official Shawarma House (order.shawarmahouse.com.sa)";
          checkoutGo.setAttribute("href", "https://order.shawarmahouse.com.sa");
          checkoutBack.textContent = "Continue Browsing";
        } else {
          checkoutCard.setAttribute("dir", "rtl");
          checkoutTitle.textContent = "هذا الموقع للعرض والتجربة فقط";
          checkoutBody.innerHTML =
            "هذه بيئة عرض تقنية مقدّمة من <strong>Udeal</strong> لتجربة المساعد الصوتي الذكي، ولا يمكن إتمام عمليات الطلب أو الدفع الفعلية من خلالها. لإتمام طلبك يُرجى التوجه إلى الموقع الرسمي لبيت الشاورما.";
          checkoutGo.textContent = "التوجه إلى موقع بيت الشاورما الرسمي (order.shawarmahouse.com.sa)";
          checkoutGo.setAttribute("href", "https://order.shawarmahouse.com.sa");
          checkoutBack.textContent = "العودة للتصفح";
        }
        checkoutOverlay.classList.add("open");
      };

      function closeCheckoutModal() {
        if (checkoutOverlay) checkoutOverlay.classList.remove("open");
      }

      if (checkoutClose) checkoutClose.addEventListener("click", closeCheckoutModal);
      if (checkoutBack) checkoutBack.addEventListener("click", closeCheckoutModal);
      if (checkoutOverlay) {
        checkoutOverlay.addEventListener("click", function (ev) {
          if (ev.target === checkoutOverlay) closeCheckoutModal();
        });
      }
      window.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape") closeCheckoutModal();
      });

      if (${showCheckoutNoticeOnLoad ? "true" : "false"}) {
        setTimeout(function () {
          window.__showEraCodaCheckoutModal(currentLang);
        }, 250);
      }

      function stripFrameParam(rawSearch) {
        var raw = String(rawSearch || "");
        if (raw.charAt(0) === "?") raw = raw.slice(1);
        if (!raw) return "";
        var parts = raw.split("&").filter(function (part) {
          return part.length > 0 && part !== "__frame" && part.indexOf("__frame=") !== 0;
        });
        return parts.length > 0 ? "?" + parts.join("&") : "";
      }

      function toFrameUrl(pathname, search, hash) {
        var cleaned = stripFrameParam(search || "");
        var qs = cleaned ? cleaned + "&__frame=1" : "?__frame=1";
        return (pathname || "/") + qs + (hash || "");
      }

      // Clean any leftover __frame param from the top-level browser URL bar
      try {
        var rawTopSearch = window.location.search || "";
        var cleanedTopSearch = stripFrameParam(rawTopSearch);
        if (cleanedTopSearch !== rawTopSearch) {
          var cleanTop = window.location.pathname + cleanedTopSearch + window.location.hash;
          window.history.replaceState(null, "", cleanTop);
        }
      } catch (e) {}

      if (window.location.hash && frame) {
        frame.src = toFrameUrl(window.location.pathname, window.location.search, window.location.hash);
      }

      window.__shawarmaCurrentUrl =
        "https://order.shawarmahouse.com.sa" +
        window.location.pathname +
        window.location.search +
        window.location.hash;

      window.__shawarmaLiveNavigate = function (rawUrl) {
        try {
          var parsed = new URL(rawUrl, window.location.origin);

          var isShawarmaHost =
            parsed.hostname === "order.shawarmahouse.com.sa" ||
            parsed.hostname === "shawarmahouse.com.sa" ||
            parsed.hostname === "www.shawarmahouse.com.sa" ||
            parsed.origin === window.location.origin;

          if (!isShawarmaHost) {
            return false;
          }

          var targetPath = parsed.pathname || "/";
          if (isCheckoutPath(targetPath)) {
            window.__showEraCodaCheckoutModal(currentLang);
            return true;
          }

          var targetSearch = stripFrameParam(parsed.search || "");
          var targetHash = parsed.hash || "";
          var cleanUrl = targetPath + targetSearch + targetHash;

          window.history.pushState(null, "", cleanUrl);
          window.__shawarmaCurrentUrl = "https://order.shawarmahouse.com.sa" + cleanUrl;

          if (frame) {
            try {
              var currentFrameLoc = frame.contentWindow && frame.contentWindow.location;
              if (
                currentFrameLoc &&
                currentFrameLoc.origin === window.location.origin &&
                currentFrameLoc.pathname === targetPath &&
                targetHash
              ) {
                currentFrameLoc.hash = targetHash;
                return true;
              }
              if (
                frame.contentWindow &&
                typeof frame.contentWindow.__shawarmaSpaNavigate === "function"
              ) {
                var spaOk = frame.contentWindow.__shawarmaSpaNavigate(cleanUrl);
                if (spaOk) {
                  return true;
                }
              }
            } catch (e) {}

            frame.src = toFrameUrl(targetPath, targetSearch, targetHash);
          }
          return true;
        } catch (err) {
          console.error("[Shawarma Live Proxy] Navigation error:", err);
          return false;
        }
      };

      // Backward-compatible navigation aliases
      window.__niceoneLiveNavigate = window.__shawarmaLiveNavigate;
      window.__alawalyLiveNavigate = window.__shawarmaLiveNavigate;

      // Khulood v1 RPC Host Shell bridge
      var khToast = document.getElementById("khulood-toast");
      var khToastTimer = null;
      var khSearchOverlay = document.getElementById("khulood-search-overlay");
      var khSearchPanel = document.getElementById("khulood-search-panel");
      var khSearchTitle = document.getElementById("khulood-search-title");
      var khSearchList = document.getElementById("khulood-search-list");
      var khSearchClose = document.getElementById("khulood-search-close");

      function showKhuloodToast(text, lang) {
        if (!khToast || !text) return;
        khToast.setAttribute("dir", lang === "en" ? "ltr" : "rtl");
        khToast.textContent = text;
        khToast.classList.add("show");
        if (khToastTimer) clearTimeout(khToastTimer);
        khToastTimer = setTimeout(function () {
          khToast.classList.remove("show");
        }, 2800);
      }

      function closeKhuloodSearch() {
        if (khSearchOverlay) khSearchOverlay.classList.remove("open");
      }

      if (khSearchClose) khSearchClose.addEventListener("click", closeKhuloodSearch);
      if (khSearchOverlay) {
        khSearchOverlay.addEventListener("click", function (ev) {
          if (ev.target === khSearchOverlay) closeKhuloodSearch();
        });
      }
      window.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape") closeKhuloodSearch();
      });

      window.__khuloodLastAgentNav = { route: "", at: 0 };

      window.__khuloodNavigate = function (req) {
        try {
          if (!req || typeof req !== "object") {
            return { ok: false, error: "invalid_payload", message: "Invalid payload" };
          }
          closeKhuloodSearch();

          var kind = String(req.kind || "page").toLowerCase();
          var page = req.page ? String(req.page).toLowerCase() : "";
          var lang = req.lang === "en" ? "en" : currentLang || "ar";
          var title = String(req.title || "").trim();
          var targetRoute = String(req.route || "").trim();
          if (!targetRoute && req.url) {
            try {
              var u = new URL(String(req.url), window.location.origin);
              targetRoute = u.pathname + u.search + u.hash;
            } catch (e) {}
          }

          // Special handling: opening cart opens Shawarma House's live cart drawer cleanly
          if (kind === "page" && page === "cart") {
            window.__khuloodLastAgentNav = { route: "/checkout", at: Date.now() };
            var opened = false;
            try {
              if (
                frame &&
                frame.contentWindow &&
                typeof frame.contentWindow.__khuloodOpenCart === "function"
              ) {
                opened = frame.contentWindow.__khuloodOpenCart();
              }
            } catch (e) {}
            if (opened) {
              showKhuloodToast(lang === "en" ? "Opened your cart" : "تم فتح السلة", lang);
              return { ok: true };
            }
            window.__showEraCodaCheckoutModal(lang);
            return { ok: true };
          }

          if (!targetRoute) {
            return { ok: false, error: "missing_route", message: "Missing route" };
          }

          var cleanRoute = targetRoute.split("#")[0] || "/";
          window.__khuloodLastAgentNav = { route: cleanRoute, at: Date.now() };

          var navOk = window.__shawarmaLiveNavigate(targetRoute);
          if (!navOk) {
            return { ok: false, error: "navigation_failed", message: "Navigation rejected" };
          }
          if (title) {
            showKhuloodToast(title, lang);
          }
          return { ok: true };
        } catch (err) {
          return {
            ok: false,
            error: "exception",
            message: err && err.message ? err.message : String(err),
          };
        }
      };

      window.__khuloodSearch = function (req) {
        try {
          if (!req || typeof req !== "object") {
            return { ok: false, error: "invalid_payload", message: "Invalid payload" };
          }
          var query = String(req.query || "").trim();
          var lang = req.lang === "en" ? "en" : currentLang || "ar";
          var results = Array.isArray(req.results) ? req.results : [];

          if (results.length > 0 && khSearchOverlay && khSearchList && khSearchTitle) {
            if (khSearchPanel) {
              khSearchPanel.setAttribute("dir", lang === "en" ? "ltr" : "rtl");
            }
            khSearchTitle.textContent =
              lang === "en"
                ? 'Search results for "' + query + '" (' + results.length + ")"
                : 'نتائج البحث عن «' + query + "» (" + results.length + ")";
            khSearchList.innerHTML = "";

            for (var i = 0; i < results.length; i++) {
              (function (item) {
                var card = document.createElement("button");
                card.type = "button";
                card.className = "kh-search-card";

                var img = document.createElement("img");
                img.className = "kh-search-img";
                img.alt = "";
                img.src =
                  item.image_url ||
                  "https://s3.eu-west-1.amazonaws.com/cdn.getsolo.io/1716990934665733d63776b_shw_logo.png";

                var info = document.createElement("div");
                info.className = "kh-search-info";

                var nameEl = document.createElement("p");
                nameEl.className = "kh-search-name";
                nameEl.textContent =
                  lang === "en"
                    ? item.name_en || item.name || ""
                    : item.name || item.name_en || "";

                var priceEl = document.createElement("p");
                priceEl.className = "kh-search-price";
                priceEl.textContent =
                  (item.price_sar != null ? Number(item.price_sar).toFixed(2) : "0.00") +
                  (lang === "en" ? " SAR" : " ر.س");

                info.appendChild(nameEl);
                info.appendChild(priceEl);
                card.appendChild(img);
                card.appendChild(info);

                card.addEventListener("click", function () {
                  closeKhuloodSearch();
                  if (item.route) {
                    window.__shawarmaLiveNavigate(item.route);
                  }
                });

                khSearchList.appendChild(card);
              })(results[i]);
            }

            khSearchOverlay.classList.add("open");
            return { ok: true };
          }

          closeKhuloodSearch();
          var searchRoute = String(req.route || "/search?q=" + encodeURIComponent(query));
          window.__khuloodLastAgentNav = { route: searchRoute, at: Date.now() };
          var ok = window.__shawarmaLiveNavigate(searchRoute);
          return ok
            ? { ok: true }
            : { ok: false, error: "search_failed", message: "Could not navigate to search" };
        } catch (err) {
          return {
            ok: false,
            error: "exception",
            message: err && err.message ? err.message : String(err),
          };
        }
      };

      window.__khuloodCartAdd = function (req) {
        try {
          closeKhuloodSearch();
          if (
            !frame ||
            !frame.contentWindow ||
            typeof frame.contentWindow.__khuloodCartAdd !== "function"
          ) {
            return { ok: false, error: "frame_not_ready", message: "Store frame not ready" };
          }
          var res = frame.contentWindow.__khuloodCartAdd(req);
          if (res && res.ok) {
            var lang = req && req.lang === "en" ? "en" : currentLang || "ar";
            var itemLabel = (req && req.item_name) || "";
            showKhuloodToast(
              lang === "en"
                ? "Added to cart: " + itemLabel
                : "تمت الإضافة للسلة: " + itemLabel,
              lang,
            );
          }
          return res || { ok: false, error: "cart_add_failed" };
        } catch (err) {
          return {
            ok: false,
            error: "exception",
            message: err && err.message ? err.message : String(err),
          };
        }
      };

      window.__khuloodCartUpdate = function (req) {
        try {
          if (
            !frame ||
            !frame.contentWindow ||
            typeof frame.contentWindow.__khuloodCartUpdate !== "function"
          ) {
            return { ok: false, error: "frame_not_ready", message: "Store frame not ready" };
          }
          var res = frame.contentWindow.__khuloodCartUpdate(req);
          if (res && res.ok) {
            var lang = currentLang || "ar";
            var qty = Number(req && req.quantity);
            showKhuloodToast(
              qty <= 0
                ? lang === "en"
                  ? "Removed item from cart"
                  : "تم حذف الصنف من السلة"
                : lang === "en"
                  ? "Cart updated"
                  : "تم تحديث السلة",
              lang,
            );
          }
          return res || { ok: false, error: "cart_update_failed" };
        } catch (err) {
          return {
            ok: false,
            error: "exception",
            message: err && err.message ? err.message : String(err),
          };
        }
      };

      window.addEventListener("message", function (event) {
        if (!event.data || !event.data.type) return;

        if (event.data.type === "shawarma-frame-load") {
          var path = event.data.path || "/";
          var search = stripFrameParam(event.data.search || "");
          var hash = event.data.hash || "";
          var title = event.data.title;
          var cleanUrl = path + search + hash;

          if (
            window.location.pathname + window.location.search + window.location.hash !==
            cleanUrl
          ) {
            window.history.replaceState(null, "", cleanUrl);
          }
          if (title) {
            document.title = title;
          }
          window.__shawarmaCurrentUrl = "https://order.shawarmahouse.com.sa" + cleanUrl;
          if (event.data.lang === "ar" || event.data.lang === "en") {
            updateTopDisclaimerBar(event.data.lang);
          }
        }

        if (event.data.type === "shawarma-frame-lang") {
          if (event.data.lang === "ar" || event.data.lang === "en") {
            updateTopDisclaimerBar(event.data.lang);
          }
        }

        if (event.data.type === "shawarma-frame-navigate" && event.data.url) {
          window.__shawarmaLiveNavigate(event.data.url);
        }

        if (
          event.data.type === "shawarma-demo-checkout-blocked" ||
          event.data.type === "niceone-demo-checkout-blocked"
        ) {
          window.__showEraCodaCheckoutModal(event.data.lang || currentLang);
        }
      });

      window.addEventListener("popstate", function () {
        if (!frame) return;
        var popPath = window.location.pathname || "/";
        var cleanUrl = popPath + window.location.search + window.location.hash;
        window.__shawarmaCurrentUrl = "https://order.shawarmahouse.com.sa" + cleanUrl;
        try {
          if (
            frame.contentWindow &&
            typeof frame.contentWindow.__shawarmaSpaNavigate === "function"
          ) {
            if (frame.contentWindow.__shawarmaSpaNavigate(cleanUrl)) {
              return;
            }
          }
        } catch (e) {}
        frame.src = toFrameUrl(popPath, window.location.search, window.location.hash);
      });
    })();
  </script>

  <script>
    (function () {
      if (!window.__epTabAuthorized) return;
      var s = document.createElement("script");
      s.src = "/page-automation.js";
      s.setAttribute("data-lk-sandbox-id", window.location.origin);
      document.body.appendChild(s);
    })();
  </script>
</body>
</html>`;
}

function transformShawarmaHtml(html: string): string {
  let output = html;

  // 1. Unwrap Cloudflare Rocket Loader so Nuxt 2 scripts execute cleanly inside the proxy
  output = output.replace(
    /\stype=(["'])[0-9a-f]+-text\/javascript\1/gi,
    ' type="text/javascript"',
  );
  output = output.replace(
    /<script[^>]*\/cdn-cgi\/scripts\/[^"]*rocket-loader[^>]*><\/script>/gi,
    "",
  );
  output = output.replace(/\sdata-cf-settings=(["'])[^"']*\1/gi, "");

  // 2. Rewrite absolute order.shawarmahouse.com.sa links/srcs to same-origin relative paths
  output = output.replace(
    /href=(["'])https?:\/\/order\.shawarmahouse\.com\.sa(\/[^"']*)?\1/gi,
    (_match, quote, path) => `href=${quote}${path || "/"}${quote}`,
  );
  output = output.replace(
    /src=(["'])https?:\/\/order\.shawarmahouse\.com\.sa(\/[^"']*)?\1/gi,
    (_match, quote, path) => `src=${quote}${path || "/"}${quote}`,
  );

  const bridgeScript = `
<style id="eracoda-shawarma-proxy-overrides">
  /* Hide Foodics/Solo internal staging switcher if localhost triggers it */
  .switcher_container {
    display: none !important;
  }
</style>
<script>
  (function () {
    function stripFrameParam(rawSearch) {
      var raw = String(rawSearch || "");
      if (raw.charAt(0) === "?") raw = raw.slice(1);
      if (!raw) return "";
      var parts = raw.split("&").filter(function (part) {
        return part.length > 0 && part !== "__frame" && part.indexOf("__frame=") !== 0;
      });
      return parts.length > 0 ? "?" + parts.join("&") : "";
    }

    // 1. Strip internal __frame=1 query param before Nuxt router boots
    try {
      var rawInitSearch = window.location.search || "";
      var cleanInitSearch = stripFrameParam(rawInitSearch);
      if (cleanInitSearch !== rawInitSearch) {
        var cleanInit = window.location.pathname + cleanInitSearch + window.location.hash;
        window.history.replaceState(null, "", cleanInit);
      }
    } catch (e) {}

    function detectCurrentLang() {
      try {
        var htmlLang = (document.documentElement.getAttribute("lang") || "").toLowerCase();
        if (htmlLang.indexOf("en") === 0) return "en";
        if (htmlLang.indexOf("ar") === 0) return "ar";
        var vApp = document.querySelector(".v-application");
        if (vApp) {
          if (vApp.classList.contains("v-application--is-ltr")) return "en";
          if (vApp.classList.contains("v-application--is-rtl")) return "ar";
        }
        var docDir = (document.documentElement.getAttribute("dir") || "").toLowerCase();
        if (docDir === "ltr") return "en";
        if (docDir === "rtl") return "ar";
      } catch (e) {}
      return "ar";
    }

    function notifyCheckoutBlocked() {
      var lang = detectCurrentLang();
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(
          { type: "shawarma-demo-checkout-blocked", lang: lang },
          "*"
        );
      } else {
        window.alert(
          lang === "en"
            ? "Demo environment only by Udeal. Please visit https://order.shawarmahouse.com.sa to place real orders."
            : "هذا الموقع للعرض والتجربة فقط من Udeal. لإتمام طلب فعلي يرجى زيارة https://order.shawarmahouse.com.sa"
        );
      }
    }

    // 2. Rewrite Solo/Foodics API calls through same-origin /api/shawarma-upstream to avoid CORS errors
    function rewriteUpstreamUrl(rawUrl) {
      if (typeof rawUrl !== "string") return rawUrl;
      if (
        rawUrl.startsWith("https://api.solo.skylinedynamics.com") ||
        rawUrl.startsWith("https://preprod-api.foodics-online.dev") ||
        rawUrl.startsWith("https://order.shawarmahouse.com.sa/api/")
      ) {
        return "/api/shawarma-upstream?url=" + encodeURIComponent(rawUrl);
      }
      if (rawUrl.startsWith("https://order.shawarmahouse.com.sa/")) {
        return rawUrl.slice("https://order.shawarmahouse.com.sa".length);
      }
      return rawUrl;
    }

    function isBlockedCheckoutMutation(method, rawUrl) {
      var upper = String(method || "GET").toUpperCase();
      if (upper === "GET" || upper === "HEAD" || upper === "OPTIONS") return false;
      var u = String(rawUrl || "").toLowerCase();
      return (
        u.indexOf("/orders") !== -1 ||
        u.indexOf("/checkout") !== -1 ||
        u.indexOf("/payments") !== -1
      );
    }

    var origOpen = XMLHttpRequest.prototype.open;
    var origSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (method, url) {
      var args = Array.prototype.slice.call(arguments);
      var urlStr =
        typeof url === "string"
          ? url
          : url && typeof url.toString === "function"
            ? url.toString()
            : "";
      this.__epMethod = String(method || "GET").toUpperCase();
      this.__epUrl = urlStr;
      if (urlStr) {
        args[1] = rewriteUpstreamUrl(urlStr);
      }
      return origOpen.apply(this, args);
    };
    XMLHttpRequest.prototype.send = function () {
      if (isBlockedCheckoutMutation(this.__epMethod, this.__epUrl)) {
        notifyCheckoutBlocked();
        try {
          Object.defineProperty(this, "readyState", { value: 4, configurable: true });
          Object.defineProperty(this, "status", { value: 403, configurable: true });
          Object.defineProperty(this, "responseText", {
            value: JSON.stringify({ demoBlocked: true }),
            configurable: true,
          });
          Object.defineProperty(this, "response", {
            value: JSON.stringify({ demoBlocked: true }),
            configurable: true,
          });
        } catch (e) {}
        var self = this;
        setTimeout(function () {
          try {
            if (typeof self.onreadystatechange === "function") self.onreadystatechange();
            if (typeof self.onload === "function") self.onload();
            self.dispatchEvent(new Event("load"));
            self.dispatchEvent(new Event("loadend"));
          } catch (e) {}
        }, 0);
        return;
      }
      return origSend.apply(this, arguments);
    };

    var origFetch = window.fetch;
    if (origFetch) {
      window.fetch = function (input, init) {
        var reqUrl =
          typeof input === "string"
            ? input
            : input && typeof input === "object" && typeof input.url === "string"
              ? input.url
              : "";
        var reqMethod =
          (init && init.method) ||
          (input && typeof input === "object" && input.method) ||
          "GET";

        if (isBlockedCheckoutMutation(reqMethod, reqUrl)) {
          notifyCheckoutBlocked();
          return Promise.resolve(
            new Response(JSON.stringify({ demoBlocked: true }), {
              status: 403,
              headers: { "Content-Type": "application/json" },
            })
          );
        }

        if (typeof input === "string") {
          input = rewriteUpstreamUrl(input);
        } else if (input && typeof input === "object" && typeof input.url === "string") {
          var newUrl = rewriteUpstreamUrl(input.url);
          if (newUrl !== input.url) {
            input = new Request(newUrl, input);
          }
        }
        return origFetch.call(this, input, init);
      };
    }

    // 3. Demo Checkout Guard (blocks clicking Checkout / Pay buttons)
    function isCheckoutPath(urlStr) {
      return /(?:^|\\/)(?:checkout|payment|pay)(?:\\/|\\?|#|$)/i.test(String(urlStr || ""));
    }

    function normalizeBtnText(raw) {
      return String(raw || "")
        .replace(/[\\u064B-\\u065F\\u0670\\u0640]/g, "")
        .replace(/[إأآ]/g, "ا")
        .replace(/ة/g, "ه")
        .replace(/\\s+/g, " ")
        .trim()
        .toLowerCase();
    }

    var CHECKOUT_EXACT_TEXTS = {
      "checkout": true,
      "proceed to checkout": true,
      "continue to checkout": true,
      "go to checkout": true,
      "place order": true,
      "complete order": true,
      "pay now": true,
      "اتمام الطلب": true,
      "اكمل الطلب": true,
      "تاكيد الطلب": true,
      "المتابعه للدفع": true,
      "متابعه للدفع": true,
      "الانتقال للدفع": true,
      "الدفع": true,
      "الدفع الان": true,
      "ادفع الان": true,
    };

    function isCheckoutTriggerElement(el) {
      if (!el) return false;
      var href = (el.getAttribute && el.getAttribute("href")) || "";
      if (href && isCheckoutPath(href)) return true;
      var txt = normalizeBtnText(el.innerText || el.textContent || "");
      if (!txt || txt.length > 48) return false;
      return Boolean(CHECKOUT_EXACT_TEXTS[txt]);
    }

    // 4. Sync navigation state & language with parent Host Shell
    var notifyTimer = null;
    var lastNotifiedLang = "";

    function notifyParent() {
      if (!window.parent || window.parent === window) return;
      if (notifyTimer) clearTimeout(notifyTimer);
      notifyTimer = setTimeout(function () {
        notifyTimer = null;
        var cleanSearch = stripFrameParam(window.location.search || "");
        var lang = detectCurrentLang();
        lastNotifiedLang = lang;
        window.parent.postMessage(
          {
            type: "shawarma-frame-load",
            path: window.location.pathname || "/",
            search: cleanSearch,
            hash: window.location.hash || "",
            title: document.title || "",
            lang: lang,
          },
          "*"
        );
      }, 100);
    }

    function notifyLangIfChanged() {
      if (!window.parent || window.parent === window) return;
      var lang = detectCurrentLang();
      if (lang !== lastNotifiedLang) {
        lastNotifiedLang = lang;
        window.parent.postMessage(
          { type: "shawarma-frame-lang", lang: lang },
          "*"
        );
      }
    }

    var origPushState = history.pushState;
    history.pushState = function () {
      var targetUrl = arguments.length >= 3 ? String(arguments[2] || "") : "";
      if (targetUrl && isCheckoutPath(targetUrl)) {
        notifyCheckoutBlocked();
        return;
      }
      var ret = origPushState.apply(this, arguments);
      setTimeout(notifyParent, 40);
      return ret;
    };

    var origReplaceState = history.replaceState;
    history.replaceState = function () {
      var targetUrl = arguments.length >= 3 ? String(arguments[2] || "") : "";
      if (targetUrl && isCheckoutPath(targetUrl)) {
        notifyCheckoutBlocked();
        return;
      }
      var ret = origReplaceState.apply(this, arguments);
      setTimeout(notifyParent, 40);
      return ret;
    };

    document.addEventListener("DOMContentLoaded", function () {
      notifyParent();
      setTimeout(notifyLangIfChanged, 250);
      setTimeout(notifyLangIfChanged, 1000);
      try {
        var obs = new MutationObserver(notifyLangIfChanged);
        obs.observe(document.documentElement, {
          attributes: true,
          attributeFilter: ["lang", "dir", "class"],
        });
        var vApp = document.querySelector(".v-application");
        if (vApp) {
          obs.observe(vApp, {
            attributes: true,
            attributeFilter: ["class"],
          });
        }
      } catch (e) {}
    });

    window.addEventListener("load", function () {
      notifyParent();
      setTimeout(notifyLangIfChanged, 300);
    });
    window.addEventListener("hashchange", notifyParent);
    window.addEventListener("popstate", notifyParent);

    // 5. Instant client-side Nuxt SPA navigation
    window.__shawarmaSpaNavigate = function (targetUrl) {
      try {
        var parsed = new URL(targetUrl, window.location.origin);
        var cleanTarget = parsed.pathname + parsed.search + parsed.hash;
        if (isCheckoutPath(parsed.pathname)) {
          notifyCheckoutBlocked();
          return true;
        }
        if (window.$nuxt && window.$nuxt.$router && typeof window.$nuxt.$router.push === "function") {
          window.$nuxt.$router.push(cleanTarget).catch(function () {});
          setTimeout(notifyParent, 120);
          return true;
        }
        origPushState.call(history, null, "", cleanTarget);
        window.dispatchEvent(new PopStateEvent("popstate", { state: null }));
        setTimeout(notifyParent, 80);
        return true;
      } catch (e) {
        return false;
      }
    };

    // 6. Khulood v1 Cart Bridge (live Nuxt/Vuex store integration + cart_changed subscriber)
    var khuloodSuppressCartUntil = 0;

    function buildKhuloodCartSnapshot() {
      var store = window.$nuxt && window.$nuxt.$store;
      var items =
        (store && store.state && store.state.cart && Array.isArray(store.state.cart.items)
          ? store.state.cart.items
          : []) || [];
      var lang = detectCurrentLang();
      var localeKey = lang === "en" ? "en-us" : "ar-sa";
      var lines = [];
      var totalSar = 0;

      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (!it) continue;
        var qty = Math.max(1, Number(it.quantity || 1));
        var unitPrice = Number(it.total != null ? it.total : it.price || 0);
        var lineTotal = Math.round(unitPrice * qty * 100) / 100;
        totalSar += lineTotal;

        var optIds = [];
        if (Array.isArray(it.modifiers)) {
          for (var m = 0; m < it.modifiers.length; m++) {
            var mod = it.modifiers[m];
            if (mod && mod.id != null) {
              var mQty = Math.max(1, Number(mod.quantity || 1));
              for (var q = 0; q < mQty; q++) {
                optIds.push(Number(mod.id));
              }
            }
          }
        }

        var itemName = "";
        if (typeof it.name === "string") {
          itemName = it.name;
        } else if (it.name && typeof it.name === "object") {
          itemName = it.name[localeKey] || it.name["ar-sa"] || it.name["en-us"] || "";
        }

        lines.push({
          line_id: it.__khuloodLineId ? String(it.__khuloodLineId) : null,
          item_id: Number(it.id),
          name: itemName,
          quantity: qty,
          option_ids: optIds,
          line_total_sar: lineTotal,
        });
      }

      return {
        lines: lines,
        total_sar: Math.round(totalSar * 100) / 100,
      };
    }

    function findCatalogItemInStore(store, itemId) {
      var cats =
        (store &&
          store.state &&
          store.state.concept &&
          Array.isArray(store.state.concept.categoryItems)
          ? store.state.concept.categoryItems
          : []) || [];
      for (var i = 0; i < cats.length; i++) {
        var catItems = cats[i] && cats[i].attributes && cats[i].attributes.items;
        if (!Array.isArray(catItems)) continue;
        for (var j = 0; j < catItems.length; j++) {
          if (Number(catItems[j].id) === Number(itemId)) {
            return catItems[j];
          }
        }
      }
      return null;
    }

    function findModifierInStore(store, optionId) {
      var mods =
        (store &&
          store.state &&
          store.state.concept &&
          Array.isArray(store.state.concept.modifiers)
          ? store.state.concept.modifiers
          : []) || [];
      for (var i = 0; i < mods.length; i++) {
        if (Number(mods[i].id) === Number(optionId)) {
          return mods[i].attributes || mods[i];
        }
      }
      return null;
    }

    function findModifierGroupInStore(store, groupId) {
      var groups =
        (store &&
          store.state &&
          store.state.concept &&
          Array.isArray(store.state.concept.modifierGroups)
          ? store.state.concept.modifierGroups
          : []) || [];
      for (var i = 0; i < groups.length; i++) {
        if (Number(groups[i].id) === Number(groupId)) {
          return groups[i].attributes || groups[i];
        }
      }
      return null;
    }

    window.__khuloodCartAdd = function (req) {
      try {
        var store = window.$nuxt && window.$nuxt.$store;
        if (!store || !store.state || !store.state.cart) {
          return { ok: false, error: "store_unavailable", message: "Nuxt store not ready" };
        }

        var itemId = Number(req.item_id);
        var qty = Math.max(1, Number(req.quantity || 1));
        var lineId = req.line_id ? String(req.line_id) : "L-" + Date.now();
        var catalogItem = findCatalogItemInStore(store, itemId);
        var reqMods = Array.isArray(req.modifiers) ? req.modifiers : [];

        var builtModifiers = [];
        var sizePrice = null;
        var optionsAddTotal = 0;

        for (var i = 0; i < reqMods.length; i++) {
          var rm = reqMods[i];
          if (!rm) continue;
          var optId = Number(rm.option_id);
          var grpId = Number(rm.group_id);
          var modQty = Math.max(1, Number(rm.quantity || 1));
          var modMeta = findModifierInStore(store, optId);
          var grpMeta = findModifierGroupInStore(store, grpId);
          var grpType = (grpMeta && grpMeta.type) || "options";
          var modPrice =
            rm.price_sar != null
              ? Number(rm.price_sar)
              : modMeta && modMeta.price != null
                ? Number(modMeta.price)
                : 0;

          if (grpType === "sizes") {
            sizePrice = modPrice;
          } else {
            optionsAddTotal += modPrice * modQty;
          }

          var modNameObj =
            modMeta && modMeta.name && typeof modMeta.name === "object"
              ? modMeta.name
              : {
                  "ar-sa": rm.name || String(optId),
                  "en-us": rm.name || String(optId),
                };

          builtModifiers.push({
            id: optId,
            "modifier-group-id": grpId,
            name: modNameObj,
            price: modPrice,
            quantity: modQty,
            type: grpType,
            code: (modMeta && modMeta.code) || null,
            prices: (modMeta && modMeta.prices) || [],
          });
        }

        var basePrice =
          sizePrice != null
            ? sizePrice
            : catalogItem && catalogItem.price != null
              ? Number(catalogItem.price)
              : Number(req.unit_price_sar || 0);

        var computedUnitPrice =
          req.unit_price_sar != null
            ? Number(req.unit_price_sar)
            : Math.round((basePrice + optionsAddTotal) * 100) / 100;

        var fallbackName = req.item_name || "Item " + itemId;
        var cartItem = {
          id: itemId,
          price: basePrice,
          description: (catalogItem && catalogItem.description) || {
            "ar-sa": "",
            "en-us": "",
          },
          quantity: qty,
          notes: req.notes || null,
          name: (catalogItem && catalogItem.name) || {
            "ar-sa": fallbackName,
            "en-us": fallbackName,
          },
          imgUrl: (catalogItem && catalogItem["image-uri"]) || null,
          discount: 0,
          "combo-items": [],
          "excluded-locations": (catalogItem && catalogItem["excluded-locations"]) || [],
          "out-of-stock-locations":
            (catalogItem && catalogItem["out-of-stock-locations"]) || [],
          modifiers: builtModifiers,
          ingredients: [],
          total: computedUnitPrice,
          prices: (catalogItem && catalogItem.prices) || [],
          __khuloodLineId: lineId,
        };

        function forceRefreshCartUI(wasRemoval) {
          try {
            var nuxt = window.$nuxt;
            if (!nuxt) return;
            var run = function () {
              var queue = [nuxt];
              var visited = 0;
              while (queue.length && visited < 250) {
                var vm = queue.shift();
                visited++;
                if (!vm) continue;
                try {
                  if (typeof vm.quantityChange === "function" && typeof vm.onRemoveItem === "function") {
                    if (wasRemoval && typeof vm.resetDeliveryCalculation === "function") {
                      try { vm.resetDeliveryCalculation(); } catch (e) {}
                    }
                    try { vm.quantityChange(); } catch (e) {}
                    try { vm.$forceUpdate(); } catch (e) {}
                  } else if (typeof vm.increment === "function" && typeof vm.decrement === "function") {
                    try { vm.$forceUpdate(); } catch (e) {}
                  }
                } catch (e) {}
                if (Array.isArray(vm.$children)) {
                  for (var c = 0; c < vm.$children.length; c++) {
                    queue.push(vm.$children[c]);
                  }
                }
              }
            };
            if (typeof nuxt.$nextTick === "function") {
              nuxt.$nextTick(run);
            } else {
              setTimeout(run, 0);
            }
          } catch (e) {}
        }

        khuloodSuppressCartUntil = Date.now() + 1200;
        var existingItems = Array.isArray(store.state.cart.items)
          ? store.state.cart.items
          : [];
        var existingIdx = -1;
        for (var eIdx = 0; eIdx < existingItems.length; eIdx++) {
          if (existingItems[eIdx] && existingItems[eIdx].__khuloodLineId === lineId) {
            existingIdx = eIdx;
            break;
          }
        }
        if (existingIdx !== -1) {
          var nextList = existingItems.slice();
          nextList[existingIdx] = cartItem;
          store.commit("cart/SET_ITEMS", nextList);
        } else {
          store.commit("cart/ADD_ITEM", cartItem);
        }
        try {
          window.localStorage.setItem("items", JSON.stringify(store.state.cart.items || []));
        } catch (e) {}
        forceRefreshCartUI(false);

        return { ok: true, cart: buildKhuloodCartSnapshot() };
      } catch (err) {
        return {
          ok: false,
          error: "cart_add_failed",
          message: err && err.message ? err.message : String(err),
        };
      }
    };

    window.__khuloodCartUpdate = function (req) {
      try {
        var store = window.$nuxt && window.$nuxt.$store;
        if (!store || !store.state || !store.state.cart) {
          return { ok: false, error: "store_unavailable", message: "Nuxt store not ready" };
        }

        var currentItems = Array.isArray(store.state.cart.items)
          ? store.state.cart.items
          : [];
        var targetLineId = req.line_id ? String(req.line_id) : "";
        var targetItemId = req.item_id != null ? Number(req.item_id) : null;
        var nextQty = Number(req.quantity);

        var idx = -1;
        if (targetLineId) {
          for (var i = 0; i < currentItems.length; i++) {
            if (currentItems[i] && currentItems[i].__khuloodLineId === targetLineId) {
              idx = i;
              break;
            }
          }
        }
        if (idx === -1 && targetItemId != null) {
          for (var j = currentItems.length - 1; j >= 0; j--) {
            if (currentItems[j] && Number(currentItems[j].id) === targetItemId) {
              idx = j;
              break;
            }
          }
        }

        if (idx === -1) {
          return {
            ok: false,
            error: "line_not_found",
            message: "Cart line not found",
            cart: buildKhuloodCartSnapshot(),
          };
        }

        khuloodSuppressCartUntil = Date.now() + 1200;
        var wasRemoval = nextQty <= 0;
        if (wasRemoval) {
          store.commit("cart/REMOVE_ITEM", idx);
          // Re-assign cloned array to guarantee Vue 2 v-for / computed reactivity on /checkout
          var afterRemove = Array.isArray(store.state.cart.items)
            ? store.state.cart.items.slice()
            : [];
          store.commit("cart/SET_ITEMS", afterRemove);
          try {
            window.localStorage.setItem("items", JSON.stringify(afterRemove));
          } catch (e) {}
        } else {
          var prevQty = Math.max(1, Number((currentItems[idx] && currentItems[idx].quantity) || 1));
          var diff = Math.round(nextQty) - prevQty;
          if (diff > 0) {
            for (var inc = 0; inc < diff; inc++) {
              store.commit("cart/INCREASE_QUANTITY", idx);
            }
          } else if (diff < 0) {
            for (var dec = 0; dec < -diff; dec++) {
              store.commit("cart/DECREASE_QUANTITY", idx);
            }
          }
          // Ensure exact target quantity and trigger reactive array update
          var afterUpdate = Array.isArray(store.state.cart.items)
            ? store.state.cart.items.slice()
            : [];
          if (afterUpdate[idx] && Number(afterUpdate[idx].quantity) !== Math.round(nextQty)) {
            afterUpdate[idx] = Object.assign({}, afterUpdate[idx], { quantity: Math.round(nextQty) });
          }
          store.commit("cart/SET_ITEMS", afterUpdate);
          try {
            window.localStorage.setItem("items", JSON.stringify(afterUpdate));
          } catch (e) {}
        }

        // Force-refresh Cart and CartItem Vue instances on /checkout
        try {
          var nuxt = window.$nuxt;
          if (nuxt) {
            var refreshCheckout = function () {
              var queue = [nuxt];
              var visited = 0;
              while (queue.length && visited < 250) {
                var vm = queue.shift();
                visited++;
                if (!vm) continue;
                try {
                  if (typeof vm.quantityChange === "function" && typeof vm.onRemoveItem === "function") {
                    if (wasRemoval && typeof vm.resetDeliveryCalculation === "function") {
                      try { vm.resetDeliveryCalculation(); } catch (e) {}
                    }
                    try { vm.quantityChange(); } catch (e) {}
                    try { vm.$forceUpdate(); } catch (e) {}
                  } else if (typeof vm.increment === "function" && typeof vm.decrement === "function") {
                    try { vm.$forceUpdate(); } catch (e) {}
                  }
                } catch (e) {}
                if (Array.isArray(vm.$children)) {
                  for (var c = 0; c < vm.$children.length; c++) {
                    queue.push(vm.$children[c]);
                  }
                }
              }
            };
            if (typeof nuxt.$nextTick === "function") {
              nuxt.$nextTick(refreshCheckout);
            } else {
              setTimeout(refreshCheckout, 0);
            }
          }
        } catch (e) {}

        return { ok: true, cart: buildKhuloodCartSnapshot() };
      } catch (err) {
        return {
          ok: false,
          error: "cart_update_failed",
          message: err && err.message ? err.message : String(err),
        };
      }
    };

    window.__khuloodOpenCart = function () {
      try {
        var candidates = document.querySelectorAll("button, a, [role='button']");
        for (var i = 0; i < candidates.length; i++) {
          var el = candidates[i];
          var txt = normalizeBtnText(el.innerText || el.textContent || "");
          if (
            txt.indexOf("view cart") !== -1 ||
            txt.indexOf("عرض الطلبات") !== -1 ||
            txt.indexOf("عرض السله") !== -1 ||
            txt.indexOf("السله") === 0
          ) {
            el.click();
            return true;
          }
        }
        return false;
      } catch (e) {
        return false;
      }
    };

    // Subscribe to Vuex cart mutations so visitor edits notify Khulood via shawarma.cart_changed
    var cartSubAttached = false;
    var cartEmitTimer = null;
    function attachCartSubscriber() {
      if (cartSubAttached) return;
      var store = window.$nuxt && window.$nuxt.$store;
      if (!store || typeof store.subscribe !== "function") return;
      cartSubAttached = true;

      var CART_MUTATIONS = {
        "cart/SET_ITEM": true,
        "cart/SET_ITEMS": true,
        "cart/ADD_ITEM": true,
        "cart/REMOVE_ITEM": true,
        "cart/INCREASE_QUANTITY": true,
        "cart/DECREASE_QUANTITY": true,
        "cart/EMPTY_CART": true,
      };

      store.subscribe(function (mutation) {
        if (!mutation || !CART_MUTATIONS[mutation.type]) return;
        if (Date.now() < khuloodSuppressCartUntil) return;
        if (cartEmitTimer) clearTimeout(cartEmitTimer);
        cartEmitTimer = setTimeout(function () {
          cartEmitTimer = null;
          if (Date.now() < khuloodSuppressCartUntil) return;
          if (window.parent && window.parent !== window) {
            window.parent.postMessage(
              {
                type: "shawarma-cart-changed",
                cart: buildKhuloodCartSnapshot(),
              },
              "*",
            );
          }
        }, 180);
      });
    }

    var cartSubPoll = setInterval(function () {
      attachCartSubscriber();
      if (cartSubAttached) clearInterval(cartSubPoll);
    }, 400);
    setTimeout(function () {
      clearInterval(cartSubPoll);
    }, 20000);

    // Fallback: if rendered top-level directly, inject Voice Agent script
    if (window.self === window.top) {
      window.addEventListener("DOMContentLoaded", function () {
        if (!document.querySelector('script[src="/page-automation.js"]')) {
          var s = document.createElement("script");
          s.src = "/page-automation.js";
          s.setAttribute("data-lk-sandbox-id", window.location.origin);
          document.body.appendChild(s);
        }
      });
    }

    // Intercept clicks on checkout triggers & absolute order.shawarmahouse.com.sa links
    document.addEventListener(
      "click",
      function (e) {
        var target = e.target;
        if (!target || typeof target.closest !== "function") return;

        var clickable = target.closest("button, a, [role='button']");
        if (clickable && isCheckoutTriggerElement(clickable)) {
          e.preventDefault();
          e.stopPropagation();
          notifyCheckoutBlocked();
          return;
        }

        var link = target.closest("a[href]");
        if (!link) return;
        var rawHref = link.getAttribute("href") || "";
        if (
          !rawHref ||
          rawHref.startsWith("#") ||
          rawHref.startsWith("mailto:") ||
          rawHref.startsWith("tel:") ||
          rawHref.startsWith("javascript:")
        ) {
          return;
        }

        try {
          var parsed = new URL(rawHref, window.location.origin);
          if (parsed.hostname === "order.shawarmahouse.com.sa") {
            e.preventDefault();
            e.stopPropagation();
            var localTarget =
              (parsed.pathname || "/") +
              stripFrameParam(parsed.search || "") +
              (parsed.hash || "");
            if (!window.__shawarmaSpaNavigate(localTarget)) {
              window.location.href = localTarget;
            }
          }
        } catch (err) {}
      },
      true
    );
  })();
</script>`;

  if (/<head[^>]*>/i.test(output)) {
    output = output.replace(
      /<head[^>]*>/i,
      (match) => `${match}${bridgeScript}`,
    );
  } else {
    output = bridgeScript + output;
  }

  return output;
}

export async function handleShawarmaProxyRequest(
  request: Request,
  _slug?: string[],
): Promise<Response> {
  const requestUrl = new URL(request.url);
  const localPath = requestUrl.pathname || "/";
  void _slug;

  const cleanSearch = stripFrameParam(requestUrl.search);

  // Silence upstream Cloudflare RUM telemetry beacon to avoid noisy 404s
  if (localPath === "/cdn-cgi/rum") {
    return new NextResponse(null, { status: 204 });
  }

  // Proxy static assets & Nuxt bundles directly from order.shawarmahouse.com.sa
  if (
    STATIC_FILE_EXT_RE.test(localPath) ||
    localPath.startsWith("/_nuxt/") ||
    localPath.startsWith("/cdn-cgi/") ||
    localPath.startsWith("/static/") ||
    localPath.startsWith("/images/") ||
    localPath.startsWith("/img/") ||
    localPath.startsWith("/assets/") ||
    localPath.startsWith("/fonts/")
  ) {
    const assetUrl = `${SHAWARMA_UPSTREAM}${localPath}${cleanSearch}`;
    try {
      const fetchHeaders: Record<string, string> = {
        "User-Agent": getUpstreamUserAgent(request.headers.get("user-agent")),
        Accept: request.headers.get("accept") || "*/*",
        Referer: `${SHAWARMA_UPSTREAM}/`,
        Origin: SHAWARMA_UPSTREAM,
      };
      const rangeHeader = request.headers.get("range");
      if (rangeHeader) {
        fetchHeaders["Range"] = rangeHeader;
      }

      const upstreamRes = await fetch(assetUrl, {
        method: request.method,
        headers: fetchHeaders,
        cache: "no-store",
      });

      const body =
        request.method === "HEAD" ? null : await upstreamRes.arrayBuffer();
      const headers = new Headers({
        "Content-Type":
          upstreamRes.headers.get("content-type") || "application/octet-stream",
        "Cache-Control":
          upstreamRes.headers.get("cache-control") || "public, max-age=3600",
      });
      const contentRange = upstreamRes.headers.get("content-range");
      if (contentRange) headers.set("Content-Range", contentRange);
      const acceptRanges = upstreamRes.headers.get("accept-ranges");
      if (acceptRanges) headers.set("Accept-Ranges", acceptRanges);

      return new NextResponse(body, {
        status: upstreamRes.status,
        headers,
      });
    } catch (error) {
      console.error("[Shawarma Proxy] Asset fetch failed:", assetUrl, error);
      return new NextResponse("Asset fetch failed", { status: 502 });
    }
  }

  const secFetchDest = request.headers.get("sec-fetch-dest");
  const isFrameRequest =
    secFetchDest === "iframe" ||
    (secFetchDest !== "document" &&
      requestUrl.searchParams.get("__frame") === "1");

  const blockedCheckout = isCheckoutRoutePath(localPath);

  // Top-level browser navigation -> Serve persistent Host Shell with Udeal bar + Voice Agent
  if (!isFrameRequest) {
    const safePath = blockedCheckout ? "/" : localPath;
    const shellHtml = buildHostShellHtml(safePath, cleanSearch, blockedCheckout);
    return new NextResponse(shellHtml, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store, no-cache, must-revalidate",
        Vary: "Sec-Fetch-Dest",
      },
    });
  }

  // Inside iframe: fetch live Nuxt SSR HTML from order.shawarmahouse.com.sa
  const incomingUa = request.headers.get("user-agent");
  const upstreamPath = blockedCheckout ? "/" : localPath;
  const upstreamUrl = `${SHAWARMA_UPSTREAM}${upstreamPath}${cleanSearch}`;

  try {
    const upstreamRes = await fetch(upstreamUrl, {
      method: request.method,
      headers: {
        "User-Agent": getUpstreamUserAgent(incomingUa),
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "Accept-Language":
          request.headers.get("accept-language") || "ar-SA,ar;q=0.9,en;q=0.8",
        Referer: `${SHAWARMA_UPSTREAM}/`,
      },
      cache: "no-store",
    });

    const contentType =
      upstreamRes.headers.get("content-type") || "text/html; charset=utf-8";
    if (!contentType.toLowerCase().includes("text/html")) {
      const buf = await upstreamRes.arrayBuffer();
      return new NextResponse(buf, {
        status: upstreamRes.status,
        headers: {
          "Content-Type": contentType,
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      });
    }

    const rawHtml = await upstreamRes.text();
    const transformedHtml = transformShawarmaHtml(rawHtml);

    return new NextResponse(transformedHtml, {
      status: upstreamRes.status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "X-Robots-Tag": "noindex, nofollow, noarchive",
      },
    });
  } catch (error) {
    console.error("[Shawarma Proxy] Page fetch failed:", upstreamUrl, error);
    return new NextResponse("Failed to load upstream Shawarma House page", {
      status: 502,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
