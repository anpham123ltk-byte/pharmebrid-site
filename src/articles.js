import { supabase } from "./supabaseClient.js";
import { isMissingContentTypeColumn, resolvePostContentType } from "./article-content.js";
import { getCached, setCached } from "./cache.js";

const articlesList = document.querySelector("#articles-list");
const articlesStatus = document.querySelector("#articles-status");
const searchInput = document.querySelector("#site-search-input");
const contentType = document.querySelector("main[data-content-type]")?.dataset.contentType || "article";
const contentLabel = contentType === "product" ? "sản phẩm" : "bài viết";

function normalizeSearchText(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLocaleLowerCase("vi");
}

function createContentCard(post) {
  const article = document.createElement("article");
  article.className = "article-card";
  const link = document.createElement("a");
  link.href = `${import.meta.env.BASE_URL}post.html?slug=${encodeURIComponent(post.slug)}&type=${encodeURIComponent(contentType)}`;
  link.className = "article-card-link";
  link.setAttribute(
    "aria-label",
    `${contentType === "product" ? "Xem sản phẩm" : "Đọc bài viết"}: ${post.title}`,
  );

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
    console.error("Supabase is not configured; published content cannot be loaded.");
    articlesStatus.textContent = "Dịch vụ nội dung chưa được cấu hình.";
    articlesStatus.classList.add("is-error");
    return;
  }

  const cacheName = `articles:${contentType}`;
  const cached = getCached(cacheName);
  if (cached) {
    try {
      data = cached;
      processArticles(data);
      return;
    } catch (_) {}
  }

  async function fetchAndRender() {
    let data;
    const { data: typedData, error } = await supabase
      .from("posts")
      .select("title, slug, excerpt, cover_image_path, published_at")
      .eq("content_type", contentType)
      .eq("is_published", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      if (!isMissingContentTypeColumn(error)) throw error;
      const fallback = await supabase
        .from("posts")
        .select("title, slug, excerpt, body, cover_image_path, published_at")
        .eq("is_published", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      if (fallback.error) throw fallback.error;
      data = fallback.data.filter((post) => resolvePostContentType(post) === contentType);
    } else {
      data = typedData;
    }
    setCached(cacheName, data);
    processArticles(data);
  }

  function processArticles(data) {
    if (data.length === 0) {
      articlesStatus.textContent = `Chưa có ${contentLabel} nào được xuất bản.`;
      return;
    }

    const query = new URLSearchParams(window.location.search).get("q") || "";
    if (searchInput) searchInput.value = query;

    function renderArticles(searchQuery) {
      const normalizedQuery = normalizeSearchText(searchQuery.trim());
      const matchingArticles = data.filter((post) =>
        normalizeSearchText(`${post.title} ${post.excerpt}`).includes(normalizedQuery),
      );

      articlesList.replaceChildren(...matchingArticles.map(createContentCard));
      articlesStatus.hidden = matchingArticles.length > 0;
      if (matchingArticles.length === 0) {
        articlesStatus.textContent = normalizedQuery
          ? `Không tìm thấy ${contentLabel} phù hợp.`
          : `Chưa có ${contentLabel} nào được xuất bản.`;
      }
    }

    renderArticles(query);
    searchInput?.addEventListener("input", () => renderArticles(searchInput.value));
  }

  try {
    await fetchAndRender();
    fetchAndRender();
  } catch (error) {
    console.error("Unable to load published content:", error);
    articlesStatus.textContent = `Không tải được ${contentLabel}. Vui lòng thử lại sau.`;
    articlesStatus.classList.add("is-error");
  }
}

loadPublishedArticles();
