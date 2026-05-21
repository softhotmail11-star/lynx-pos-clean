// Lightweight whole-page translator using Google Translate widget.
// Triggers a translation of the entire app by injecting the official element
// and setting the googtrans cookie.

export type Lang = "en" | "ar" | "fr";

const COOKIE = "googtrans";

function setCookie(value: string) {
  // Set for current host and parent domain
  const host = window.location.hostname;
  document.cookie = `${COOKIE}=${value}; path=/`;
  document.cookie = `${COOKIE}=${value}; path=/; domain=${host}`;
  const parts = host.split(".");
  if (parts.length > 1) {
    const root = "." + parts.slice(-2).join(".");
    document.cookie = `${COOKIE}=${value}; path=/; domain=${root}`;
  }
}

function ensureWidget() {
  if (document.getElementById("google_translate_element")) return;
  const div = document.createElement("div");
  div.id = "google_translate_element";
  div.style.position = "fixed";
  div.style.top = "-9999px";
  document.body.appendChild(div);
  (window as any).googleTranslateElementInit = () => {
    // @ts-ignore
    new window.google.translate.TranslateElement(
      { pageLanguage: "en", autoDisplay: false },
      "google_translate_element"
    );
  };
  const s = document.createElement("script");
  s.src = "//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
  document.body.appendChild(s);
}

export function setLanguage(lang: Lang) {
  localStorage.setItem("lynx-lang", lang);
  if (lang === "en") {
    setCookie("/en/en");
  } else {
    setCookie(`/en/${lang}`);
  }
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  ensureWidget();
  // Reload to let widget pick up the cookie cleanly
  window.location.reload();
}

export function initLanguage() {
  const saved = (localStorage.getItem("lynx-lang") as Lang | null) || "en";
  document.documentElement.lang = saved;
  document.documentElement.dir = saved === "ar" ? "rtl" : "ltr";
  if (saved !== "en") ensureWidget();
}
