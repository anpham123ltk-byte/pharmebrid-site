import { supabase } from "./supabaseClient.js";

const form = document.querySelector("#contact-form");
const statusEl = document.createElement("p");
statusEl.className = "contact-form-status";
form?.appendChild(statusEl);

const submitButton = form?.querySelector('button[type="submit"]');

form?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!form) return;

  // Honeypot
  const honeypot = form.elements.namedItem("website");
  if (honeypot && String(honeypot.value || "").trim() !== "") {
    statusEl.textContent = "Đã gửi tin nhắn thành công! Pharmebrid sẽ liên hệ lại với bạn sớm nhất.";
    form.reset();
    return;
  }

  // 24h limit via localStorage
  const lastAt = Number(localStorage.getItem("pharmebrid_last_contact_at") || 0);
  if (lastAt && Date.now() - lastAt < 24 * 60 * 60 * 1000) {
    statusEl.textContent = "Bạn đã gửi tin nhắn hôm nay. Mỗi người chỉ được gửi tối đa 1 tin nhắn mỗi ngày.";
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
      console.error(error);
      const msg = String(error.message || "").toLowerCase();
      if (msg.includes("policy") || msg.includes("constraint") || msg.includes("duplicate") || msg.includes("unique")) {
        statusEl.textContent = "Bạn đã gửi tin nhắn hôm nay hoặc thông tin chưa hợp lệ.";
      } else {
        statusEl.textContent = "Gửi thất bại.";
      }
      return;
    }
    localStorage.setItem("pharmebrid_last_contact_at", String(Date.now()));
    localStorage.setItem("pharmebrid_last_contact_phone", String(payload.phone || ""));
    statusEl.textContent = "Đã gửi tin nhắn thành công! Pharmebrid sẽ liên hệ lại với bạn sớm nhất.";
    form.reset();
  } finally {
    if (submitButton) submitButton.disabled = false;
  }
});
