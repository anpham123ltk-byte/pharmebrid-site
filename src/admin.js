import { supabase } from "./supabaseClient.js";

const loginPanel = document.querySelector("#admin-login");
const loginStatus = document.querySelector("#login-status");
const gmailButton = document.querySelector("#admin-gmail-btn");

const ALLOWED_EMAIL = "eric.pharmebrid@gmail.com";

function setMessage(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle("is-error", isError);
}

function showLogin(message = "", isError = false) {
  loginPanel.hidden = false;
  setMessage(loginStatus, message, isError);
}

gmailButton.addEventListener("click", async () => {
  if (!supabase) return;
  gmailButton.disabled = true;
  setMessage(loginStatus, "Đang đăng nhập…");
  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin + window.location.pathname,
      },
    });
    if (error) throw error;
  } catch (error) {
    console.error("Admin sign-in failed:", error);
    setMessage(loginStatus, `Đăng nhập thất bại: ${error.message || "Lỗi kết nối."}`, true);
    gmailButton.disabled = false;
  }
});

async function enterDashboard(user) {
  if (user.email !== ALLOWED_EMAIL) {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) console.error("Unable to clear unauthorized session:", signOutError);
    showLogin("Tài khoản này chưa được cấp quyền quản trị.", true);
    return;
  }
  loginPanel.hidden = true;
}

async function initializeAdmin() {
  if (!supabase) {
    console.error("Supabase is not configured; content publishing is unavailable.");
    showLogin("Chưa cấu hình Supabase. Hãy thêm URL và publishable key trước khi đăng nội dung.", true);
    gmailButton.disabled = true;
    return;
  }

  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (data.session) await enterDashboard(data.session.user);
  } catch (error) {
    console.error("Unable to restore admin session:", error);
    showLogin(`Không thể khôi phục phiên đăng nhập: ${error.message || "Lỗi kết nối."}`, true);
  }
}

initializeAdmin();
