import { supabase } from "./supabaseClient.js";
import { resolvePostContentType } from "./article-content.js";
import { getCached, setCached } from "./cache.js";

const productsGrid = document.querySelector("#home-products-grid");
const articlesGrid = document.querySelector("#home-articles-grid");
const recruitmentsList = document.querySelector("#home-recruitments-list");

async function loadHomeSections() {
  if (!supabase) return;
  const cacheName = "home-sections";
  const cached = getCached(cacheName);
  if (cached) {
    try {
      renderHome(cached);
      return;
    } catch (_) {}
  }

  async function fetchAndRender() {
    let data;
    const { data: typed, error } = await supabase
      .from("posts")
      .select("title, slug, excerpt, cover_image_path, published_at, content_type")
      .eq("is_published", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    if (error) {
      const fallback = await supabase
        .from("posts")
        .select("title, slug, excerpt, body, cover_image_path, published_at")
        .eq("is_published", true)
        .order("created_at", { ascending: false });
      if (fallback.error) throw fallback.error;
      data = fallback.data.filter((p) => resolvePostContentType(p));
    } else {
      data = typed;
    }
    setCached(cacheName, data);
    renderHome(data);
  }

  function renderHome(data) {
    const products = data.filter((p) => resolvePostContentType(p) === "product").slice(0, 3);
    const articles = data.filter((p) => resolvePostContentType(p) === "article").slice(0, 3);
    const recruitments = data.filter((p) => resolvePostContentType(p) === "recruitment").slice(0, 3);

    if (productsGrid) {
      productsGrid.innerHTML = products.map((p) => {
        const img = p.cover_image_path ? supabase.storage.from("article-images").getPublicUrl(p.cover_image_path).data.publicUrl : "";
        return `<article class="article-card"><a class="article-card-link" href="${import.meta.env.BASE_URL}post.html?slug=${encodeURIComponent(p.slug)}&type=product"><img src="${img}" alt="" /><div class="article-card-copy"><h2>${p.title}</h2><p>${p.excerpt || ""}</p></div></a></article>`;
      }).join("");
    }
    if (articlesGrid) {
      articlesGrid.innerHTML = articles.map((p) => {
        const img = p.cover_image_path ? supabase.storage.from("article-images").getPublicUrl(p.cover_image_path).data.publicUrl : "";
        return `<article class="article-card"><a class="article-card-link" href="${import.meta.env.BASE_URL}post.html?slug=${encodeURIComponent(p.slug)}&type=article"><img src="${img}" alt="" /><div class="article-card-copy"><p class="article-card-date">${new Date(p.published_at).toLocaleDateString("vi-VN")}</p><h2>${p.title}</h2><p>${p.excerpt || ""}</p></div></a></article>`;
      }).join("");
    }
    if (recruitmentsList) {
      recruitmentsList.innerHTML = recruitments.map((p) => `
        <a href="${import.meta.env.BASE_URL}post.html?slug=${encodeURIComponent(p.slug)}&type=recruitment" class="home-job-row">
          <div>
            <h3>${p.title}</h3>
            <p>${new Date(p.published_at).toLocaleDateString("vi-VN")}</p>
          </div>
        </a>`).join("");
    }
  }

  try {
    await fetchAndRender();
    fetchAndRender();
  } catch (e) {
    console.error(e);
  }
}

loadHomeSections();
EOF