const themeToggle = document.querySelector(".theme-toggle");
const themeLabel = themeToggle.querySelector(".theme-label");

function updateThemeToggle(isDark) {
  themeToggle.setAttribute(
    "aria-label",
    isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối",
  );
  themeLabel.textContent = isDark ? "Giao diện sáng" : "Giao diện tối";
}

updateThemeToggle(document.documentElement.classList.contains("dark"));

themeToggle.addEventListener("click", () => {
  const isDark = document.documentElement.classList.toggle("dark");
  updateThemeToggle(isDark);
  try {
    localStorage.setItem("pharmebrid-theme", isDark ? "dark" : "light");
  } catch (error) {
    console.error("Unable to save theme preference:", error);
  }
});

const contactWidget = document.querySelector(".contact-widget");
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

    window.location.href = `mailto:yanwangyu580@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
}

document.addEventListener("click", (event) => {
  if (!contactWidget.contains(event.target)) setContactMenuOpen(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && contactToggle.getAttribute("aria-expanded") === "true") {
    setContactMenuOpen(false);
    contactToggle.focus();
  }
});

const aboutTabs = document.querySelectorAll("[data-about-tab]");
const aboutPanels = document.querySelectorAll("[data-about-panel]");

if (aboutTabs.length) {
  function activateAboutTab(tabName) {
    aboutTabs.forEach((tab) => {
      const isActive = tab.dataset.aboutTab === tabName;
      tab.classList.toggle("active", isActive);
      tab.setAttribute("aria-selected", String(isActive));
      tab.tabIndex = isActive ? 0 : -1;
    });

    aboutPanels.forEach((panel) => {
      panel.hidden = panel.dataset.aboutPanel !== tabName;
    });
  }

  aboutTabs.forEach((tab) => {
    tab.addEventListener("click", () => activateAboutTab(tab.dataset.aboutTab));
    tab.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      const tabs = Array.from(aboutTabs);
      const currentIndex = tabs.indexOf(tab);
      const direction = event.key === "ArrowRight" ? 1 : -1;
      const nextTab = tabs[(currentIndex + direction + tabs.length) % tabs.length];
      activateAboutTab(nextTab.dataset.aboutTab);
      nextTab.focus();
    });
  });

  activateAboutTab(location.hash === "#gia-tri-cot-loi" ? "values" : "mission");
}
