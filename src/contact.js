import { supabase } from "./supabaseClient.js";

const form = document.querySelector("#contact-form");
const statusEl = document.createElement("p");
statusEl.className = "contact-form-status";
form?.appendChild(statusEl);

const submitButton = form?.querySelector('button[type="submit"]');

form?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!form) return;

  // Honeypot: bot filled hidden field -> fake success
  const honeypot = form.elements.namedItem("website");
  if (honeypot && String(honeypot.value || "").trim() !== "") {
    statusEl.textContent = "Đã gửi tin nhắn thành công! Pharmebrid sẽ liên hệ lại với bạn sớm nhất.";
    form.reset();
    return;
  }

  // Cooldown 60s
  const lastSent = Number(localStorage.getItem("last_contact_sent_at") || 0);
  if (lastSent && Date.now() - lastSent < 60000) {
    statusEl.textContent = "Bạn vừa gửi tin nhắn. Vui lòng đợi 1 phút trước khi gửi tiếp.";
    return;
  }

  if (!supabase) {
    statusEl.textContent = "Dịch vụ chưa được cấu hình.";
    return;
  }

  if (submitButton) submitButton.disabled = true;
  try {
    const data = new FormData(form);
    const payload = {
      full_name: data.get("name"),
      phone: data.get("phone"),
      subject: data.get("subject"),
      message: data.get("message"),
    };
    const { error } = await supabase.from("contact_messages").insert([payload]);
    if (error) {
      console.error(error.message);
      statusEl.textContent = `Gửi thất bại: ${error.message}`;
      return;
    }
    localStorage.setItem("last_contact_sent_at", String(Date.now()));
    statusEl.textContent = "Đã gửi tin nhắn thành công! Pharmebrid sẽ liên hệ lại với bạn sớm nhất.";
    form.reset();
  } finally {
    if (submitButton) submitButton.disabled = false;
  }
});
