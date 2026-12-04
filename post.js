import { supabase } from "./supabaseClient.js";

const statusMessage = document.querySelector("#article-status");
const articleContent = document.querySelector("#article-content");
const articleTitle = document.querySelector("#article-title");
const articleDate = document.querySelector("#article-date");
const articleBody = document.querySelector("#article-body");
const articleImage = document.querySelector("#article-image");

async function loadArticle() {
  const slug = new URLSearchParams(window.location.search).get("slug");
  if (!slug) {
    statusMessage.textContent = "Không tìm thấy bài viết.";
    return;
  }

  if (!supabase) {
    console.error("Supabase is not configured; article details cannot be loaded.");
    statusMessage.textContent = "Dịch vụ bài viết chưa được cấu hình.";
    statusMessage.classList.add("is-error");
    return;
  }

  try {
    const { data: post, error } = await supabase
      .from("posts")
      .select("title, excerpt, body, cover_image_path, published_at")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();

    if (error) throw error;
    if (!post) {
      statusMessage.textContent = "Bài viết không tồn tại hoặc chưa được xuất bản.";
      return;
    }

    document.title = `${post.title} — Pharmebrid`;
    document.querySelector('meta[name="description"]').content = post.excerpt;
    articleTitle.textContent = post.title;
    articleDate.textContent = new Date(post.published_at).toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    articleBody.textContent = post.body;
    if (post.cover_image_path) {
      articleImage.src = supabase.storage
        .from("article-images")
        .getPublicUrl(post.cover_image_path).data.publicUrl;
      articleImage.alt = post.title;
      articleImage.hidden = false;
    }
    statusMessage.hidden = true;
    articleContent.hidden = false;
  } catch (error) {
    console.error("Unable to load article:", error);
    statusMessage.textContent = "Không tải được bài viết. Vui lòng thử lại sau.";
    statusMessage.classList.add("is-error");
  }
}

loadArticle();
