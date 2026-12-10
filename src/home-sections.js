import { supabase } from "./supabaseClient.js";
import { resolvePostContentType } from "./article-content.js";

const productsGrid = document.querySelector("#home-products-grid");
const articlesGrid = document.querySelector("#home-articles-grid");
const recruitmentsList = document.querySelector("#home-recruitments-list");

async function loadHomeSections() {
  if (!supabase) return;
  try {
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
    const products = data.filter((p) => resolvePostContentType(p) === "product").slice(0, 3);
    const articles = data.filter((p) => resolvePostContentType(p) === "article").slice(0, 3);
    const recruitments = data.filter((p) => resolvePostContentType(p) === "recruitment").slice(0, 3);

    if (productsGrid) {
      productsGrid.innerHTML = products.map((p) => {
        const img = p.cover_image_path ? supabase.storage.from("article-images").getPublicUrl(p.cover_image_path).data.publicUrl : "";
        return `<article class="home-card"><a href="${import.meta.env.BASE_URL}post.html?slug=${encodeURIComponent(p.slug)}&type=product"><img src="${img}" alt="${p.title}" /><span class="badge">Dược phẩm</span><h3>${p.title}</h3><p>${p.excerpt || ""}</p><span class="btn">Xem chi tiết</span></a></article>`;
      }).join("");
    }
    if (articlesGrid) {
      articlesGrid.innerHTML = articles.map((p) => {
        const img = p.cover_image_path ? supabase.storage.from("article-images").getPublicUrl(p.cover_image_path).data.publicUrl : "";
        return `<article class="home-card"><a href="${import.meta.env.BASE_URL}post.html?slug=${encodeURIComponent(p.slug)}&type=article"><img src="${img}" alt="${p.title}" /><p class="date">${new Date(p.published_at).toLocaleDateString("vi-VN")}</p><h3>${p.title}</h3><p>${p.excerpt || ""}</p><span class="btn">Xem chi tiết</span></a></article>`;
      }).join("");
    }
    if (recruitmentsList) {
      recruitmentsList.innerHTML = recruitments.map((p) => `
        <div class="home-job-row">
          <div>
            <h3>${p.title}</h3>
            <p>TP. Hồ Chí Minh · Toàn thời gian · ${new Date(p.published_at).toLocaleDateString("vi-VN")}</p>
            <span class="tag">Tuyển gấp</span>
          </div>
          <a href="${import.meta.env.BASE_URL}post.html?slug=${encodeURIComponent(p.slug)}&type=recruitment" class="btn">Ứng tuyển ngay</a>
        </div>`).join("");
    }
  } catch (e) {
    console.error(e);
  }
}

loadHomeSections();
EOF