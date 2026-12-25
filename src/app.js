const themeSwitch = document.querySelector(".theme-switch");

function updateThemeSwitch(isDark) {
  if (!themeSwitch) return;
  themeSwitch.setAttribute("aria-checked", isDark ? "true" : "false");
  themeSwitch.setAttribute(
    "aria-label",
    isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối",
  );
  themeSwitch.setAttribute(
    "title",
    isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối",
  );
}

updateThemeSwitch(document.documentElement.classList.contains("dark"));

themeSwitch?.addEventListener("click", () => {
  const isDark = document.documentElement.classList.toggle("dark");
  updateThemeSwitch(isDark);
  try {
    localStorage.setItem("pharmebrid-theme", isDark ? "dark" : "light");
  } catch (error) {
    console.error("Unable to save theme preference:", error);
  }
});

const sidebar = document.querySelector(".sidebar");
if (sidebar) {
  const mobileMenuToggle = sidebar.querySelector(".mobile-menu-toggle");
  const mobileMenuPanel = sidebar.querySelector(".mobile-menu-panel");
  const mobileMenuClose = sidebar.querySelector(".mobile-menu-close");
  const mobileMenuBackdrop = sidebar.querySelector(".mobile-menu-backdrop");
  const mobileMenuViewport = window.matchMedia("(max-width: 600px)");

  function setMobileMenuOpen(isOpen, restoreFocus = false) {
    const shouldOpen = isOpen && mobileMenuViewport.matches;
    sidebar.dataset.menuOpen = String(shouldOpen);
    mobileMenuToggle.setAttribute("aria-expanded", String(shouldOpen));
    mobileMenuToggle.setAttribute("aria-label", shouldOpen ? "Đóng menu" : "Mở menu");
    mobileMenuPanel.inert = mobileMenuViewport.matches && !shouldOpen;
    mobileMenuBackdrop.hidden = !shouldOpen;
    document.body.classList.toggle("mobile-menu-open", shouldOpen);

    if (shouldOpen) mobileMenuClose.focus();
    else if (restoreFocus) mobileMenuToggle.focus();
  }

  mobileMenuPanel.inert = mobileMenuViewport.matches;
  mobileMenuToggle.addEventListener("click", () => {
    setMobileMenuOpen(mobileMenuToggle.getAttribute("aria-expanded") !== "true");
  });
  mobileMenuClose.addEventListener("click", () => setMobileMenuOpen(false, true));
  mobileMenuBackdrop.addEventListener("click", () => setMobileMenuOpen(false, true));
  mobileMenuPanel.querySelector(".main-nav").addEventListener("click", (event) => {
    if (event.target.closest("a")) setMobileMenuOpen(false);
  });
  mobileMenuViewport.addEventListener("change", () => setMobileMenuOpen(false));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && mobileMenuToggle.getAttribute("aria-expanded") === "true") {
      setMobileMenuOpen(false, true);
    }
  });
}

const contactWidget = document.querySelector(".contact-widget");
if (contactWidget) {
  const contactToggle = contactWidget.querySelector(".contact-launcher");
  const contactOptions = contactWidget.querySelector(".contact-options");
  const contactForm = document.querySelector("#contact-form");

  function setContactMenuOpen(isOpen) {
    contactToggle.setAttribute("aria-expanded", String(isOpen));
    contactToggle.setAttribute(
      "aria-label",
      isOpen ? "Đóng menu liên hệ" : "Mở menu liên hệ",
    );
    contactOptions.hidden = !isOpen;
  }

  contactWidget.addEventListener("mouseenter", () => {
    setContactMenuOpen(true);
  });

  contactWidget.addEventListener("mouseleave", () => {
    setContactMenuOpen(false);
  });

  contactToggle.addEventListener("click", () => {
    setContactMenuOpen(contactToggle.getAttribute("aria-expanded") !== "true");
  });

  contactOptions.addEventListener("click", (event) => {
    if (event.target.closest("a")) setContactMenuOpen(false);
  });

  if (contactForm) {
    const phoneInput = contactForm.elements.namedItem("phone");
    phoneInput.addEventListener("input", () => {
      phoneInput.value = phoneInput.value.replace(/[^0-9]/g, "").slice(0, 11);
    });

    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const formData = new FormData(contactForm);
      const name = String(formData.get("name")).trim();
      const phone = String(formData.get("phone")).trim();
      const subject = String(formData.get("subject")).trim() || `Liên hệ từ ${name}`;
      const message = String(formData.get("message")).trim();
      const body = [`Họ tên: ${name}`, `Số điện thoại: ${phone}`, "", message].join("\n");
    });
  }

  document.addEventListener("click", (event) => {
    if (!contactWidget.contains(event.target)) setContactMenuOpen(false);
  });

  }

const prefetched = new Set();
function prefetchLink(url) {
  if (prefetched.has(url)) return;
  prefetched.add(url);
  const link = document.createElement("link");
  link.rel = "prefetch";
  link.href = url;
  document.head.append(link);
}

function handlePrefetch(event) {
  const a = event.target.closest("a");
  if (!a) return;
  const url = a.href;
  let parsed;
  try {
    parsed = new URL(url);
  } catch (e) {
    return;
  }
  if (parsed.origin !== location.origin) return;
  if (parsed.hash && parsed.pathname === location.pathname) return;
  if (url.includes("admin.html")) return;
  if (a.hasAttribute("download")) return;
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return;
  prefetchLink(url);
}

document.addEventListener("pointerenter", handlePrefetch, { passive: true, capture: true });
document.addEventListener("touchstart", handlePrefetch, { passive: true, capture: true });
