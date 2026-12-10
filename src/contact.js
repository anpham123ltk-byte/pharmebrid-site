import { supabase } from "./supabaseClient.js";

const form = document.querySelector("#contact-form");
const statusEl = document.createElement("p");
statusEl.className = "contact-form-status";
form?.appendChild(statusEl);

form?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!supabase) {
    statusEl.textContent = "Dịch vụ chưa được cấu hình.";
    return;
  }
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
  statusEl.textContent = "Đã gửi tin nhắn thành công! Pharmebrid sẽ liên hệ lại với bạn sớm nhất.";
  form.reset();
});
