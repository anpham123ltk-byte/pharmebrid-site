import { supabase } from "./supabaseClient.js";

const articlesList = document.querySelector("#articles-list");
const articlesStatus = document.querySelector("#articles-status");

function createArticleCard(post) {
  const article = document.createElement("article");
  article.className = "article-card";
  const link = document.createElement("a");
  link.href = `post.html?slug=${encodeURIComponent(post.slug)}`;
  link.className = "article-card-link";
  link.setAttribute("aria-label", `Đọc bài viết: ${post.title}`);

  if (post.cover_image_path) {
    const image = document.createElement("img");
    image.src = supabase.storage
      .from("article-images")
      .getPublicUrl(post.cover_image_path).data.publicUrl;
    image.alt = "";
    image.loading = "lazy";
    link.append(image);
  }

  const copy = document.createElement("div");
  copy.className = "article-card-copy";
  const date = document.createElement("p");
  date.className = "article-card-date";
  date.textContent = new Date(post.published_at).toLocaleDateString("vi-VN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const title = document.createElement("h2");
  title.textContent = post.title;
  const excerpt = document.createElement("p");
  excerpt.textContent = post.excerpt;
  copy.append(date, title, excerpt);
  link.append(copy);
  article.append(link);
  return article;
}

async function loadPublishedArticles() {
  if (!supabase) {
    console.error("Supabase is not configured; published articles cannot be loaded.");
    articlesStatus.textContent = "Dịch vụ bài viết chưa được cấu hình.";
    articlesStatus.classList.add("is-error");
    return;
  }

  try {
    const { data, error } = await supabase
      .from("posts")
      .select("title, slug, excerpt, cover_image_path, published_at")
      .eq("is_published", true)
      .order("published_at", { ascending: false });

    if (error) throw error;
    if (data.length === 0) {
      articlesStatus.textContent = "Chưa có bài viết nào được xuất bản.";
      return;
    }

    articlesList.replaceChildren(...data.map(createArticleCard));
    articlesStatus.hidden = true;
  } catch (error) {
    console.error("Unable to load published articles:", error);
    articlesStatus.textContent = "Không tải được bài viết. Vui lòng thử lại sau.";
    articlesStatus.classList.add("is-error");
  }
}

loadPublishedArticles();
