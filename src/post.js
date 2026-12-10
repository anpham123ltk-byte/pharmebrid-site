import { supabase } from "./supabaseClient.js";
import { isMissingContentTypeColumn, parseArticleBody, resolvePostContentType } from "./article-content.js";

const statusMessage = document.querySelector("#article-status");
const articleContent = document.querySelector("#article-content");
const articleTitle = document.querySelector("#article-title");
const articleDate = document.querySelector("#article-date");
const articleBody = document.querySelector("#article-body");
const articleImage = document.querySelector("#article-image");
const articleBreadcrumbTitle = document.querySelector("#article-breadcrumb-title");
const articleBreadcrumbSectionLink = document.querySelector("#article-breadcrumb-section-link");

function renderArticleBody(body) {
  const parsedBody = parseArticleBody(body);
  if (parsedBody.format === "legacy") {
    articleBody.textContent = parsedBody.text;
    return;
  }

  const content = document.createDocumentFragment();
  if (parsedBody.intro.trim()) {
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

  try {
    let post;
    const { data: typedPost, error } = await supabase
      .from("posts")
      .select("title, excerpt, body, cover_image_path, published_at, content_type")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();

    if (error) {
      if (!isMissingContentTypeColumn(error)) throw error;
      const fallback = await supabase
        .from("posts")
        .select("title, excerpt, body, cover_image_path, published_at")
        .eq("slug", slug)
        .eq("is_published", true)
        .maybeSingle();
      if (fallback.error) throw fallback.error;
      post = fallback.data;
    } else {
      post = typedPost;
    }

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
    articleDate.textContent = new Date(post.published_at).toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    renderArticleBody(post.body);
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
    console.error("Unable to load content:", error);
    statusMessage.textContent = "Không tải được nội dung. Vui lòng thử lại sau.";
    statusMessage.classList.add("is-error");
  }
}

loadArticle();
