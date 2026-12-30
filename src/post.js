import { supabase } from "./supabaseClient.js";
import { isMissingContentTypeColumn, parseArticleBody, resolvePostContentType } from "./article-content.js";
import { getCached, setCached } from "./cache.js";

const statusMessage = document.querySelector("#article-status");
const articleContent = document.querySelector("#article-content");
const articleTitle = document.querySelector("#article-title");
const articleDate = document.querySelector("#article-date");
const articleBody = document.querySelector("#article-body");
const productIntro = document.querySelector("#product-intro");
const photoGrid = document.querySelector("#fb-photo-grid");
const articleBreadcrumbTitle = document.querySelector("#article-breadcrumb-title");
const articleBreadcrumbSectionLink = document.querySelector("#article-breadcrumb-section-link");

function renderArticleBody(body, { skipIntro = false } = {}) {
  const parsedBody = parseArticleBody(body);
  if (parsedBody.format === "legacy") {
    articleBody.textContent = parsedBody.text;
    return parsedBody;
  }

  const content = document.createDocumentFragment();
  if (!skipIntro && parsedBody.intro.trim()) {
    const introduction = document.createElement("p");
    introduction.textContent = parsedBody.intro;
    content.append(introduction);
  }

  for (const section of parsedBody.sections) {
    if (section.heading.trim()) {
      const heading = document.createElement("h2");
      heading.textContent = section.heading;
      content.append(heading);
    }

    if (section.content.trim()) {
      const paragraph = document.createElement("p");
      paragraph.textContent = section.content;
      content.append(paragraph);
    }
  }
  articleBody.replaceChildren(content);
  return parsedBody;
}

async function loadArticle() {
  const slug = new URLSearchParams(window.location.search).get("slug");
  if (!slug) {
    statusMessage.textContent = "Không tìm thấy nội dung.";
    return;
  }

  if (!supabase) {
    console.error("Supabase is not configured; content details cannot be loaded.");
    statusMessage.textContent = "Dịch vụ nội dung chưa được cấu hình.";
    statusMessage.classList.add("is-error");
    return;
  }

  const cacheName = `post:${slug}`;
  const cached = getCached(cacheName);
  if (cached) {
    try {
      post = cached;
      applyPost(post);
      return;
    } catch (_) {}
  }

  async function fetchAndApply() {
    let post;
    const { data: typedPost, error } = await supabase
      .from("posts")
      .select("title, excerpt, body, cover_image_path, extra_images, published_at, content_type")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();

    if (error) {
      if (!isMissingContentTypeColumn(error)) throw error;
      const fallback = await supabase
        .from("posts")
        .select("title, excerpt, body, cover_image_path, extra_images, published_at")
        .eq("slug", slug)
        .eq("is_published", true)
        .maybeSingle();
      if (fallback.error) throw fallback.error;
      post = fallback.data;
    } else {
      post = typedPost;
    }
    setCached(cacheName, post);
    applyPost(post);
  }

  function applyPost(post) {
    if (!post) {
      statusMessage.textContent = "Nội dung không tồn tại hoặc chưa được xuất bản.";
      return;
    }

    const urlType = new URLSearchParams(window.location.search).get("type");
    const rawType = urlType || resolvePostContentType(post);
    const normalizedType = String(rawType).toLowerCase().trim();

    const recruitmentValues = ["tuyen-dung", "tuyen_dung", "recruitment", "job", "career", "tuyển dụng"];
    const productValues = ["san-pham", "san_pham", "product", "products", "sản phẩm"];

    const isRecruitment = recruitmentValues.includes(normalizedType);
    const isProduct = productValues.includes(normalizedType);

    const sectionLabel = isProduct ? "Sản phẩm" : isRecruitment ? "Tuyển dụng" : "Bài viết";
    const sectionPath = isProduct ? "san-pham/" : isRecruitment ? "tuyen-dung/" : "bai-viet/";

    document.title = `${post.title} — Pharmebrid`;
    document.querySelector('meta[name="description"]').content = post.excerpt;
    articleBreadcrumbSectionLink.href = `${import.meta.env.BASE_URL}${sectionPath}`;
    articleBreadcrumbSectionLink.textContent = sectionLabel;
    articleTitle.textContent = post.title;
    articleBreadcrumbTitle.textContent = post.title;

    const activeLabel = isProduct ? "Sản phẩm" : isRecruitment ? "Tuyển dụng" : "Bài viết";
    document.querySelectorAll(".main-nav .nav-link").forEach((link) => {
      link.classList.remove("active");
      link.removeAttribute("aria-current");
      if (link.textContent.trim() === activeLabel) {
        link.classList.add("active");
        link.setAttribute("aria-current", "page");
      }
    });

    articleDate.textContent = post.published_at
      ? new Date(post.published_at).toLocaleDateString("vi-VN", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
      : "";
    articleDate.hidden = !articleDate.textContent;

    articleContent.classList.toggle("is-product", isProduct);
    const parsedBody = renderArticleBody(post.body, { skipIntro: isProduct });

    if (isProduct) {
      let hero = articleContent.querySelector(".product-hero");
      if (!hero) {
        hero = document.createElement("div");
        hero.className = "product-hero";
        const heroMedia = document.createElement("div");
        heroMedia.className = "product-hero-media";
        const heroInfo = document.createElement("div");
        heroInfo.className = "product-hero-info";
        heroMedia.append(photoGrid);
        heroInfo.append(articleDate, articleTitle, productIntro);
        hero.append(heroMedia, heroInfo);
        articleContent.prepend(hero);
      }

      const introText = parsedBody.format === "structured" ? parsedBody.intro.trim() : "";
      if (introText) {
        productIntro.textContent = introText;
        productIntro.hidden = false;
      } else {
        productIntro.textContent = "";
        productIntro.hidden = true;
      }
    } else {
      productIntro.textContent = "";
      productIntro.hidden = true;
    }
    const extras = Array.isArray(post.extra_images) ? post.extra_images : [];
    const allImages = [post.cover_image_path, ...extras].filter(Boolean);
    const unique = [...new Set(allImages)];
    const urls = unique.map(p => supabase.storage.from("article-images").getPublicUrl(p).data.publicUrl);
    if (photoGrid) {
      if (urls.length) {
        photoGrid.hidden = false;
        photoGrid.innerHTML = "";
        const n = urls.length;
        let cls = "grid-count-1";
        if (n === 2) cls = "grid-count-2";
        else if (n === 3) cls = "grid-count-3";
        else if (n === 4) cls = "grid-count-4";
        else if (n >= 5) cls = "grid-count-5";
        photoGrid.className = `fb-photo-grid ${cls}`;
        const renderCount = n >= 5 ? 5 : n;
        for (let i = 0; i < renderCount; i++) {
          if (i === 4 && n > 5) {
            const wrap = document.createElement("div");
            wrap.className = "fb-photo-cell";
            const img = document.createElement("img");
            img.src = urls[i];
            img.className = "fb-photo-img";
            img.addEventListener("click", () => openLightbox(urls, i));
            const overlay = document.createElement("div");
            overlay.className = "fb-photo-more";
            overlay.textContent = `+${n - 5}`;
            wrap.append(img, overlay);
            photoGrid.append(wrap);
          } else {
            const img = document.createElement("img");
            img.src = urls[i];
            img.className = "fb-photo-img";
            img.addEventListener("click", () => openLightbox(urls, i));
            photoGrid.append(img);
          }
        }
      } else {
        photoGrid.hidden = true;
      }
    }
    statusMessage.hidden = true;
    articleContent.hidden = false;
  }

  try {
    await fetchAndApply();
    fetchAndApply();
  } catch (error) {
    console.error("Unable to load content:", error);
    statusMessage.textContent = "Không tải được nội dung. Vui lòng thử lại sau.";
    statusMessage.classList.add("is-error");
  }
}

function openLightbox(urls, index) {
  let i = index;
  const overlay = document.createElement("div");
  overlay.className = "lightbox";
  const img = document.createElement("img");
  img.src = urls[i];
  const close = document.createElement("button");
  close.textContent = "×";
  close.className = "lightbox-close";
  const prev = document.createElement("button");
  prev.textContent = "‹";
  prev.className = "lightbox-nav";
  const next = document.createElement("button");
  next.textContent = "›";
  next.className = "lightbox-nav";
  function update() { img.src = urls[i]; }
  prev.addEventListener("click", () => { i = (i - 1 + urls.length) % urls.length; update(); });
  next.addEventListener("click", () => { i = (i + 1) % urls.length; update(); });
  close.addEventListener("click", () => overlay.remove());
  overlay.append(img, close, prev, next);
  document.body.append(overlay);
}

loadArticle();
