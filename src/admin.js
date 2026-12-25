const ALLOWED_EMAIL = 'eric.pharmebrid@gmail.com';
import { supabase } from "./supabaseClient.js";
import {
  isMissingContentTypeColumn,
  parseArticleBody,
  resolvePostContentType,
  serializeArticleBody,
} from "./article-content.js";
import { clearCache } from "./cache.js";

const loginPanel = document.querySelector("#admin-login");
const loginStatus = document.querySelector("#login-status");
const dashboard = document.querySelector("#admin-dashboard");
const logoutButton = document.querySelector("#admin-logout");
const postForm = document.querySelector("#post-form");
const formHeading = document.querySelector("#editor-heading");
const formStatus = document.querySelector("#post-form-status");
const contentTypeInput = document.querySelector("#post-type");
const titleInput = document.querySelector("#post-title");
const mainContentInput = document.querySelector("#post-main-content");
const excerptInput = document.querySelector("#post-excerpt");
const articleSectionsContainer = document.querySelector("#article-sections");
const addArticleSectionButton = document.querySelector("#add-article-section");
const imageInput = document.querySelector("#post-image");
const extraImagesInput = document.querySelector("#extra-images-input");
const imagePreviewWrap = document.querySelector("#image-preview-wrap");
const imagePreview = document.querySelector("#image-preview");
const removeImageInput = document.querySelector("#remove-image");
const removeImageWrap = document.querySelector("#remove-image-wrap");
const newPostButton = document.querySelector("#new-post");

const productsList = document.querySelector("#products-list");
const productsStatus = document.querySelector("#products-list-status");
const productsCount = document.querySelector("#products-count");

const articlesList = document.querySelector("#articles-list");
const articlesStatus = document.querySelector("#articles-list-status");
const articlesCount = document.querySelector("#articles-count");

const recruitmentsList = document.querySelector("#recruitments-list");
const recruitmentsStatus = document.querySelector("#recruitments-list-status");
const recruitmentsCount = document.querySelector("#recruitments-count");

const messagesList = document.querySelector("#contact-messages-list");
const messagesStatus = document.querySelector("#messages-list-status");
const messagesCount = document.querySelector("#messages-count");
const imageBucket = "article-images";

function stepDownscale(file, targetWidth = 1200, quality = 0.95) {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      let source = img;
      while (width > targetWidth * 2) {
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(width / 2);
        canvas.height = Math.round(height / 2);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
        source = canvas;
        width = canvas.width;
        height = canvas.height;
      }
      const finalCanvas = document.createElement("canvas");
      const scale = Math.min(1, targetWidth / width);
      finalCanvas.width = Math.round(width * scale);
      finalCanvas.height = Math.round(height * scale);
      const fctx = finalCanvas.getContext("2d");
      fctx.drawImage(source, 0, 0, finalCanvas.width, finalCanvas.height);
      finalCanvas.toBlob((blob) => {
        if (!blob) resolve(file);
        else resolve(new File([blob], file.name.replace(/\.[^.]+$/, ".webp"), { type: "image/webp" }));
      }, "image/webp", quality);
    };
    img.onerror = () => resolve(file);
    img.src = url;
  });
}

const maximumImageSize = 5 * 1024 * 1024;
const allowedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

let posts = [];
let contactMessages = [];
let editingPost = null;
let previewObjectUrl = null;
let articleSections = [];
let hasContentTypeColumn = true;
let hasSortOrderColumn = true;
let currentUserEmail = null;
const gmailButton = document.querySelector("#admin-gmail-btn");

function setMessage(element, message, isError = false) {
  if (!element) return;
  element.textContent = message;
  element.classList.toggle("is-error", isError);
}

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function renderImagePreview(url, alt = "Xem trước ảnh") {
  if (!imagePreviewWrap || !imagePreview) return;
  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
  }
  imagePreviewWrap.hidden = !url;
  if (url) {
    imagePreview.src = url;
    imagePreview.alt = alt;
    previewObjectUrl = url.startsWith("blob:") ? url : null;
  } else {
    imagePreview.removeAttribute("src");
  }
}

function renderArticleSections(focusTarget) {
  if (!articleSectionsContainer) return;
  const sectionElements = articleSections.map((section, sectionIndex) => {
    const fieldset = document.createElement("fieldset");
    fieldset.className = "article-editor-section";

    const legend = document.createElement("legend");
    legend.textContent = `Phần ${sectionIndex + 1}`;

    const headingRow = document.createElement("div");
    headingRow.className = "article-editor-heading-row";

    const headingField = document.createElement("label");
    headingField.className = "article-editor-title-field";
    headingField.append(document.createTextNode("Tiêu đề"));
    const headingInput = document.createElement("input");
    headingInput.type = "text";
    headingInput.maxLength = 140;
    headingInput.placeholder = "Nhập tiêu đề cho phần này...";
    headingInput.value = section.heading;
    headingInput.dataset.sectionIndex = String(sectionIndex);
    headingInput.className = "article-editor-title";
    headingInput.addEventListener("input", () => {
      articleSections[sectionIndex].heading = headingInput.value;
    });
    headingField.append(headingInput);

    const removeSectionButton = document.createElement("button");
    removeSectionButton.type = "button";
    removeSectionButton.className = "article-editor-remove";
    removeSectionButton.textContent = "Xóa phần";
    removeSectionButton.setAttribute("aria-label", `Xóa phần ${sectionIndex + 1}`);
    removeSectionButton.addEventListener("click", () => {
      articleSections.splice(sectionIndex, 1);
      renderArticleSections();
    });
    headingRow.append(headingField, removeSectionButton);

    const contentField = document.createElement("label");
    contentField.className = "article-editor-content-field";
    contentField.append(document.createTextNode("Nội dung"));
    const contentInput = document.createElement("textarea");
    contentInput.rows = 4;
    contentInput.maxLength = 20000;
    contentInput.placeholder = "Nhập nội dung cho tiêu đề này...";
    contentInput.value = section.content;
    contentInput.addEventListener("input", () => {
      articleSections[sectionIndex].content = contentInput.value;
    });
    contentField.append(contentInput);

    fieldset.append(legend, headingRow, contentField);
    return fieldset;
  });

  articleSectionsContainer.replaceChildren(...sectionElements);
  if (focusTarget?.kind === "heading") {
    articleSectionsContainer
      .querySelector(`.article-editor-title[data-section-index="${focusTarget.sectionIndex}"]`)
      ?.focus();
  }
}

renderArticleSections();

function resetEditor() {
  if (postForm) postForm.reset();
  articleSections = [];
  renderArticleSections();
  editingPost = null;
  if (formHeading) formHeading.textContent = "Nội dung mới";
  if (removeImageInput) removeImageInput.disabled = false;
  if (removeImageInput) removeImageInput.checked = false;
  if (removeImageWrap) removeImageWrap.hidden = true;
  renderImagePreview("");
  setMessage(formStatus, "");
}

function showLogin(message = "", isError = false) {
  currentUserEmail = null;
  if (loginPanel) loginPanel.hidden = false;
  if (dashboard) dashboard.hidden = true;
  if (gmailButton) gmailButton.disabled = false;
  setMessage(loginStatus, message, isError);
}

function getSectionUI(type) {
  if (type === "product") {
    return { list: productsList, status: productsStatus, count: productsCount, emptyText: "Chưa có sản phẩm nào." };
  }
  if (type === "recruitment") {
    return { list: recruitmentsList, status: recruitmentsStatus, count: recruitmentsCount, emptyText: "Chưa có tin tuyển dụng nào." };
  }
  return { list: articlesList, status: articlesStatus, count: articlesCount, emptyText: "Chưa có bài viết nào." };
}

async function loadPosts() {
  [productsStatus, articlesStatus, recruitmentsStatus].forEach((el) => setMessage(el, "Đang tải…"));
  const baseColumns = "id, title, slug, excerpt, body, cover_image_path, is_published, published_at, created_at";

  const fetchQuery = async (withContentType, withSortOrder) => {
    const cols = [
      withContentType ? "content_type" : null,
      withSortOrder ? "sort_order" : null,
      baseColumns,
    ].filter(Boolean).join(", ");

    let query = supabase.from("posts").select(cols);
    if (withSortOrder) {
      query = query.order("sort_order", { ascending: true }).order("created_at", { ascending: false });
    } else {
      query = query.order("created_at", { ascending: false });
    }
    return await query;
  };

  try {
    let result = await fetchQuery(hasContentTypeColumn, hasSortOrderColumn);

    if (result.error && hasSortOrderColumn && String(result.error.message || "").includes("sort_order")) {
      hasSortOrderColumn = false;
      result = await fetchQuery(hasContentTypeColumn, false);
    }

    if (result.error && hasContentTypeColumn && isMissingContentTypeColumn(result.error)) {
      hasContentTypeColumn = false;
      result = await fetchQuery(false, hasSortOrderColumn);
    }

    if (result.error) throw result.error;
    posts = result.data || [];
    renderPosts();
  } catch (error) {
    console.error("Unable to load admin content:", error);
    [productsStatus, articlesStatus, recruitmentsStatus].forEach((el) =>
      setMessage(el, `Không tải được nội dung: ${error.message || "Lỗi kết nối."}`, true),
    );
  }
}

async function loadContactMessages() {
  if (messagesStatus) setMessage(messagesStatus, "Đang tải tin nhắn…");
  try {
    const result = await supabase
      .from("contact_messages")
      .select("*")
      .order("created_at", { ascending: false });
    if (result.error) throw result.error;
    contactMessages = result.data || [];
    if (messagesCount) messagesCount.textContent = String(contactMessages.length);
    if (messagesStatus) setMessage(messagesStatus, contactMessages.length ? "" : "Chưa có tin nhắn liên hệ nào.");
    renderContactMessages();
  } catch (error) {
    console.error("Unable to load contact messages:", error);
    if (messagesStatus) setMessage(messagesStatus, `Không tải được tin nhắn: ${error.message || "Lỗi kết nối."}`, true);
  }
}

function renderContactMessages() {
  if (!messagesList) return;
  messagesList.replaceChildren(...contactMessages.map(createContactMessageRow));
}

function createContactMessageRow(msg) {
  const row = document.createElement("article");
  row.className = "admin-post-row";
  const details = document.createElement("div");
  details.className = "admin-post-details";
  const heading = document.createElement("h3");
  heading.textContent = msg.full_name || "";
  const phone = document.createElement("p");
  const phoneLink = document.createElement("a");
  phoneLink.href = `tel:${msg.phone}`;
  phoneLink.textContent = msg.phone || "";
  phone.append(phoneLink);
  const subject = document.createElement("p");
  subject.className = "admin-contact-subject";
  subject.textContent = msg.subject || "";
  const message = document.createElement("p");
  message.textContent = msg.message || "";
  const date = document.createElement("p");
  date.textContent = msg.created_at ? new Date(msg.created_at).toLocaleString("vi-VN") : "";
  details.append(heading, phone, subject, message, date);
  const actions = document.createElement("div");
  actions.className = "admin-post-actions";
  const delBtn = document.createElement("button");
  delBtn.type = "button";
  delBtn.className = "admin-post-action is-destructive";
  delBtn.dataset.action = "delete-message";
  delBtn.dataset.id = String(msg.id);
  delBtn.textContent = "Xóa";
  actions.append(delBtn);
  row.append(details, actions);
  return row;
}

function createPostRow(post, type) {
  const row = document.createElement("article");
  row.className = "admin-post-row";
  row.draggable = true;
  row.dataset.id = String(post.id);
  row.style.cursor = "grab";

  const details = document.createElement("div");
  details.className = "admin-post-details";
  const heading = document.createElement("h3");
  heading.textContent = `⋮⋮  ${post.title}`;
  const metadata = document.createElement("p");
  const contentLabel = type === "product" ? "Sản phẩm" : type === "recruitment" ? "Tuyển dụng" : "Bài viết";
  metadata.textContent = `${contentLabel} · ${post.is_published ? "Đã xuất bản" : "Bản nháp"} · ${new Date(post.created_at).toLocaleDateString("vi-VN")}`;
  metadata.className = post.is_published ? "admin-post-state is-published" : "admin-post-state";
  details.append(heading, metadata);

  const actions = document.createElement("div");
  actions.className = "admin-post-actions";
  actions.append(
    createPostAction("Sửa", "edit", post.id),
    createPostAction(post.is_published ? "Gỡ khỏi web" : "Xuất bản", "unpublish", post.id),
    createPostAction("Xóa", "delete", post.id, true),
  );
  row.append(details, actions);
  return row;
}

function createPostAction(label, action, postId, isDestructive = false) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = isDestructive ? "admin-post-action is-destructive" : "admin-post-action";
  button.dataset.action = action;
  button.dataset.id = String(postId);
  button.textContent = label;
  return button;
}

function enableDragAndDrop(container, statusEl) {
  if (!container) return;
  let draggedRow = null;

  container.querySelectorAll(".admin-post-row").forEach((row) => {
    row.addEventListener("dragstart", (e) => {
      draggedRow = row;
      row.style.opacity = "0.45";
      if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
    });

    row.addEventListener("dragend", async () => {
      row.style.opacity = "1";
      draggedRow = null;

      if (!hasSortOrderColumn) return;
      const orderedRows = [...container.querySelectorAll(".admin-post-row")];
      setMessage(statusEl, "Đang lưu thứ tự mới…");
      try {
        const updates = orderedRows.map((el, index) => {
          const idRaw = el.dataset.id;
          const id = idRaw !== null && !isNaN(idRaw) ? Number(idRaw) : idRaw;
          const found = posts.find((p) => String(p.id) === String(id));
          if (found) found.sort_order = index;
          return supabase.from("posts").update({ sort_order: index }).eq("id", id);
        });
        const results = await Promise.all(updates);
        const failed = results.find((r) => r.error);
        if (failed) throw failed.error;
        setMessage(statusEl, "Đã cập nhật thứ tự hiển thị.", false);
        setTimeout(() => setMessage(statusEl, ""), 2500);
      } catch (err) {
        console.error("Failed to save sort order:", err);
        setMessage(statusEl, `Không lưu được thứ tự: ${err.message || "Lỗi kết nối."}`, true);
      }
    });

    row.addEventListener("dragover", (e) => {
      e.preventDefault();
      if (!draggedRow || draggedRow === row) return;
      const rect = row.getBoundingClientRect();
      const after = e.clientY - rect.top > rect.height / 2;
      if (after) {
        row.after(draggedRow);
      } else {
        row.before(draggedRow);
      }
    });
  });
}

function renderPosts() {
  const buckets = {
    product: [],
    article: [],
    recruitment: [],
  };

  posts.forEach((post) => {
    const type = resolvePostContentType(post);
    if (type === "product") buckets.product.push(post);
    else if (type === "recruitment") buckets.recruitment.push(post);
    else buckets.article.push(post);
  });

  (["product", "article", "recruitment"]).forEach((type) => {
    const ui = getSectionUI(type);
    const items = buckets[type];
    if (ui.count) ui.count.textContent = String(items.length);
    setMessage(ui.status, items.length ? "" : ui.emptyText, false);
    if (ui.list) {
      ui.list.replaceChildren(...items.map((item) => createPostRow(item, type)));
      enableDragAndDrop(ui.list, ui.status);
    }
  });
}

async function enterDashboard(user) {
  const email = user?.email?.toLowerCase();
  if (!email) return;
  if (currentUserEmail === email && dashboard && !dashboard.hidden) return;

  if (email !== ALLOWED_EMAIL) {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) console.error("Unable to clear unauthorized session:", signOutError);
    showLogin("Tài khoản này chưa được cấp quyền quản trị.", true);
    return;
  }

  try {
    const { data: adminRecord, error } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) throw error;
    if (!adminRecord) {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) console.error("Unable to clear unauthorized session:", signOutError);
      showLogin("Tài khoản này chưa được cấp quyền quản trị.", true);
      return;
    }

    currentUserEmail = email;
    if (window.location.hash) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    if (loginPanel) loginPanel.hidden = true;
    if (dashboard) dashboard.hidden = false;
    resetEditor();
    await loadPosts();
    await loadContactMessages();
  } catch (error) {
    console.error("Unable to verify admin permission:", error);
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) console.error("Unable to clear unverified session:", signOutError);
    showLogin(`Không thể xác thực quyền quản trị: ${error.message || "Lỗi kết nối."}`, true);
  }
}

if (gmailButton) {
  gmailButton.addEventListener("click", async () => {
    if (!supabase) return;
    gmailButton.disabled = true;
    setMessage(loginStatus, "Đang chuyển hướng đăng nhập…");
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
}

if (logoutButton) {
  logoutButton.addEventListener("click", async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      resetEditor();
      showLogin("Bạn đã đăng xuất.");
    } catch (error) {
      console.error("Admin sign-out failed:", error);
      setMessage(formStatus, `Đăng xuất thất bại: ${error.message || "Lỗi kết nối."}`, true);
    }
  });
}

if (imageInput) {
  imageInput.addEventListener("change", () => {
    const file = imageInput.files[0];
    if (!file) {
      renderImagePreview("");
      return;
    }

    if (!allowedImageTypes.has(file.type) || file.size > maximumImageSize) {
      imageInput.value = "";
      setMessage(formStatus, "Ảnh phải là JPG, PNG hoặc WebP và không quá 5 MB.", true);
      renderImagePreview("");
      return;
    }

    renderImagePreview(URL.createObjectURL(file), file.name);
    if (removeImageInput) removeImageInput.checked = false;
  });
}

if (removeImageInput) {
  removeImageInput.addEventListener("change", () => {
    if (removeImageInput.checked) {
      imageInput.value = "";
      renderImagePreview("");
    }
  });
}

if (newPostButton) {
  newPostButton.addEventListener("click", resetEditor);
}

if (addArticleSectionButton) {
  addArticleSectionButton.addEventListener("click", () => {
    articleSections.push({ heading: "", content: "" });
    renderArticleSections({ kind: "heading", sectionIndex: articleSections.length - 1 });
  });
}

if (postForm) {
  postForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!supabase) return;

    const submitter = event.submitter;
    const shouldPublish = submitter?.value === "publish";
    const contentType = contentTypeInput?.value;
    if (!["article", "product", "recruitment"].includes(contentType)) {
      setMessage(formStatus, "Vui lòng chọn nơi đăng nội dung.", true);
      contentTypeInput?.focus();
      return;
    }
    const title = titleInput?.value.trim() || "";
    const mainContent = mainContentInput?.value.trim() || "";
    const excerpt = excerptInput?.value.trim() || "";
    const hasIncompleteSection = articleSections.some((section) =>
      Boolean(section.heading.trim()) !== Boolean(section.content.trim()),
    );
    const bodyLength = articleSections.reduce(
      (total, section) => total + section.heading.trim().length + section.content.trim().length,
      mainContent.length,
    );
    const body = serializeArticleBody(mainContent, articleSections, contentType);
    const imageFile = imageInput?.files[0];
    const compressedCover = imageFile ? await stepDownscale(imageFile) : null;
    if (!title || !excerpt) {
      setMessage(formStatus, "Vui lòng nhập tiêu đề và mô tả ngắn.", true);
      return;
    }
    if (!mainContent) {
      setMessage(formStatus, "Vui lòng nhập nội dung dưới tiêu đề chính.", true);
      mainContentInput?.focus();
      return;
    }
    if (hasIncompleteSection) {
      setMessage(formStatus, "Mỗi phần cần có cả tiêu đề và nội dung.", true);
      return;
    }
    if (bodyLength > 20000) {
      setMessage(formStatus, "Nội dung không được vượt quá 20.000 ký tự.", true);
      return;
    }
    if (!slugify(title)) {
      setMessage(formStatus, "Tiêu đề cần có ít nhất một ký tự chữ hoặc số.", true);
      return;
    }
    if (imageFile && (!allowedImageTypes.has(imageFile.type) || imageFile.size > maximumImageSize)) {
      setMessage(formStatus, "Ảnh phải là JPG, PNG hoặc WebP và không quá 5 MB.", true);
      return;
    }

    const buttons = [...postForm.querySelectorAll('button[type="submit"]')];
    buttons.forEach((button) => { button.disabled = true; });
    setMessage(formStatus, imageFile ? "Đang tải ảnh và lưu nội dung…" : "Đang lưu nội dung…");

    const previousImagePath = editingPost?.cover_image_path || null;
    let coverImagePath = removeImageInput?.checked ? null : previousImagePath;
    let newlyUploadedPath = null;

    let finalSlug = slugify(title);
    if (!editingPost) {
      finalSlug = `${finalSlug}-${Date.now().toString(36).slice(-4)}`;
    } else {
      const { data: existing } = await supabase
        .from("posts")
        .select("slug")
        .eq("slug", finalSlug)
        .maybeSingle();
      if (existing && existing.slug !== editingPost.slug) {
        finalSlug = `${finalSlug}-${Date.now().toString(36).slice(-4)}`;
      }
    }

    try {
      if (compressedCover) {
        const ext = "webp";
        newlyUploadedPath = `articles/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from(imageBucket)
          .upload(newlyUploadedPath, compressedCover, {
            cacheControl: "31536000",
            contentType: "image/webp",
            upsert: false,
          });
        if (uploadError) throw uploadError;
        coverImagePath = newlyUploadedPath;
      }

      let extraImagePaths = editingPost?.extra_images || [];
      const extraFiles = extraImagesInput?.files ? [...extraImagesInput.files] : [];
      if (extraFiles.length) {
        for (const f of extraFiles) {
          const compressed = await stepDownscale(f);
          const path = `articles/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`;
          const { error: upErr } = await supabase.storage.from(imageBucket).upload(path, compressed, { cacheControl: "31536000", contentType: "image/webp", upsert: false });
          if (upErr) throw upErr;
          extraImagePaths = extraImagePaths.concat(path);
        }
      }

      const payload = {
        ...(hasContentTypeColumn ? { content_type: contentType } : {}),
        ...(hasSortOrderColumn && !editingPost ? { sort_order: 0 } : {}),
        title,
        slug: finalSlug,
        excerpt,
        body,
        cover_image_path: coverImagePath,
        extra_images: extraImagePaths,
        is_published: shouldPublish,
        published_at: shouldPublish
          ? editingPost?.published_at || new Date().toISOString()
          : null,
        updated_at: new Date().toISOString(),
      };

      const savePost = (postPayload) => (editingPost
        ? supabase.from("posts").update(postPayload).eq("id", editingPost.id).select("id").single()
        : supabase.from("posts").insert(postPayload).select("id").single());

      let result = await savePost(payload);
      if (result.error) {
        if (result.code === "23505" || String(result.message).includes("duplicate key")) {
          const randomSuffix = Date.now().toString().slice(-6);
          const retryPayload = { ...payload, slug: `${finalSlug}-${randomSuffix}` };
          result = await savePost(retryPayload);
          if (result.error) throw result.error;
        } else if (hasContentTypeColumn && isMissingContentTypeColumn(result.error)) {
          hasContentTypeColumn = false;
          const { content_type: _omitted, ...fallbackPayload } = payload;
          result = await savePost(fallbackPayload);
          if (result.error) throw result.error;
        } else {
          throw result.error;
        }
      }

      let cleanupWarning = "";
      if (previousImagePath && previousImagePath !== coverImagePath) {
        const { error: cleanupError } = await supabase.storage
          .from(imageBucket)
          .remove([previousImagePath]);
        if (cleanupError) {
          console.error("Post saved, but old cover image cleanup failed:", cleanupError);
          cleanupWarning = " Nội dung đã lưu nhưng không xóa được ảnh cũ.";
        }
      }

      clearCache();

      resetEditor();
      setMessage(
        formStatus,
        `${shouldPublish
          ? `Đã xuất bản ${contentType === "product" ? "sản phẩm." : contentType === "recruitment" ? "tin tuyển dụng." : "bài viết."}`
          : `Đã lưu ${contentType === "product" ? "sản phẩm" : contentType === "recruitment" ? "tin tuyển dụng" : "bài viết"} vào bản nháp.`}${cleanupWarning}`,
      );
      await loadPosts();
    } catch (error) {
      let cleanupWarning = "";
      if (newlyUploadedPath) {
        const { error: cleanupError } = await supabase.storage
          .from(imageBucket)
          .remove([newlyUploadedPath]);
        if (cleanupError) {
          console.error("Failed to clean up uploaded image after saving failed:", cleanupError);
          cleanupWarning = " Không xóa được ảnh vừa tải lên.";
        }
      }
      console.error("Unable to save content:", error);
      setMessage(formStatus, `Lưu nội dung thất bại: ${error.message || "Lỗi không xác định."}${cleanupWarning}`, true);
    } finally {
      buttons.forEach((button) => { button.disabled = false; });
    }
  });
}

async function handlePostListClick(event, statusEl) {
  const button = event.target.closest("button[data-action]");
  if (!button || !supabase) return;

  const action = button.dataset.action;
  const postIdRaw = button.dataset.id;
  const postId = postIdRaw !== null && !isNaN(postIdRaw) ? Number(postIdRaw) : postIdRaw;

  const post = posts.find((item) => item.id === postId);
  if (!post) return;

  if (action === "edit") {
    editingPost = post;
    if (contentTypeInput) contentTypeInput.value = resolvePostContentType(post);
    if (titleInput) titleInput.value = post.title;
    const parsedBody = parseArticleBody(post.body);
    if (mainContentInput) mainContentInput.value = parsedBody.format === "structured" ? parsedBody.intro : parsedBody.text;
    if (excerptInput) excerptInput.value = post.excerpt;
    articleSections = parsedBody.format === "structured"
      ? parsedBody.sections.map((section) => ({
        heading: section.heading,
        content: section.content,
      }))
      : [];
    renderArticleSections();
    if (imageInput) imageInput.value = "";
    if (removeImageInput) removeImageInput.checked = false;
    if (formHeading) formHeading.textContent = "Chỉnh sửa nội dung";
    if (removeImageWrap) removeImageWrap.hidden = !post.cover_image_path;
    renderImagePreview("");
    setMessage(formStatus, "");
    if (titleInput) titleInput.focus();
    return;
  }

  if (action === "delete") {
    button.textContent = "Đang xử lý...";
    try {
      const { error } = await supabase.from("posts").delete().eq("id", postId);
      if (error) throw error;
      clearCache();
      await loadPosts();
      setMessage(statusEl, "Đã xóa nội dung.", false);
    } catch (error) {
      console.error("Unable to delete content:", error);
      setMessage(statusEl, `Xóa thất bại: ${error.message || "Lỗi kết nối."}`, true);
    } finally {
      button.textContent = "Xóa";
    }
    return;
  }

  if (action === "unpublish") {
    button.textContent = "Đang xử lý...";
    const publish = !post.is_published;
    try {
      const { error } = await supabase
        .from("posts")
        .update({
          is_published: publish,
          published_at: publish ? post.published_at || new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", postId);
      if (error) throw error;
      await loadPosts();
      setMessage(statusEl, publish ? "Đã xuất bản nội dung." : "Đã gỡ nội dung khỏi web.", false);
    } catch (error) {
      console.error("Unable to change content publication state:", error);
      setMessage(statusEl, `Không cập nhật được: ${error.message || "Lỗi kết nối."}`, true);
    } finally {
      button.textContent = post.is_published ? "Gỡ khỏi web" : "Xuất bản";
    }
  }
}

if (productsList) productsList.addEventListener("click", (e) => handlePostListClick(e, productsStatus));
if (articlesList) articlesList.addEventListener("click", (e) => handlePostListClick(e, articlesStatus));
if (recruitmentsList) recruitmentsList.addEventListener("click", (e) => handlePostListClick(e, recruitmentsStatus));

if (messagesList) {
  messagesList.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action='delete-message']");
    if (!button || !supabase) return;
    const id = button.dataset.id;
    button.textContent = "Đang xử lý...";
    try {
      const { error } = await supabase.from("contact_messages").delete().eq("id", id);
      if (error) throw error;
      await loadContactMessages();
      if (messagesStatus) setMessage(messagesStatus, "Đã xóa tin nhắn.", false);
    } catch (error) {
      console.error("Unable to delete contact message:", error);
      if (messagesStatus) setMessage(messagesStatus, `Xóa thất bại: ${error.message || "Lỗi kết nối."}`, true);
    } finally {
      button.textContent = "Xóa";
    }
  });
}

async function initializeAdmin() {
  if (!supabase) {
    showLogin("Chưa cấu hình Supabase.", true);
    return;
  }

  supabase.auth.onAuthStateChange((_event, session) => {
    if (session?.user) {
      enterDashboard(session.user);
    }
  });

  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (data.session?.user) {
      await enterDashboard(data.session.user);
    }
  } catch (error) {
    console.error("Unable to restore admin session:", error);
    showLogin(`Không thể khôi phục phiên đăng nhập: ${error.message || "Lỗi kết nối."}`, true);
  }
}

initializeAdmin();