import { supabase } from "./supabaseClient.js";
import { parseArticleBody, serializeArticleBody } from "./article-content.js";

const loginPanel = document.querySelector("#admin-login");
const loginForm = document.querySelector("#admin-login-form");
const loginStatus = document.querySelector("#login-status");
const dashboard = document.querySelector("#admin-dashboard");
const adminEmail = document.querySelector("#admin-user-email");
const logoutButton = document.querySelector("#admin-logout");
const postForm = document.querySelector("#post-form");
const formHeading = document.querySelector("#editor-heading");
const formStatus = document.querySelector("#post-form-status");
const titleInput = document.querySelector("#post-title");
const excerptInput = document.querySelector("#post-excerpt");
const articleSectionsContainer = document.querySelector("#article-sections");
const addArticleSectionButton = document.querySelector("#add-article-section");
const imageInput = document.querySelector("#post-image");
const imagePreviewWrap = document.querySelector("#image-preview-wrap");
const imagePreview = document.querySelector("#image-preview");
const removeImageInput = document.querySelector("#remove-image");
const newPostButton = document.querySelector("#new-post");
const postsList = document.querySelector("#posts-list");
const postsStatus = document.querySelector("#posts-list-status");
const postsCount = document.querySelector("#posts-count");
const imageBucket = "article-images";
const maximumImageSize = 5 * 1024 * 1024;
const allowedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

let posts = [];
let editingPost = null;
let previewObjectUrl = null;
let articleSections = [{ heading: "", paragraphs: [""] }];

function setMessage(element, message, isError = false) {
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

function renderImagePreview(url, alt = "Xem trước ảnh bìa") {
  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
  }
  imagePreview.src = url;
  imagePreview.alt = alt;
  imagePreviewWrap.hidden = !url;
}

function createArticleEditorButton(label, className) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  const icon = document.createElement("span");
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = "+";
  button.append(icon, document.createTextNode(` ${label}`));
  return button;
}

function renderArticleSections(focusTarget) {
  const sectionElements = articleSections.map((section, sectionIndex) => {
    const fieldset = document.createElement("fieldset");
    fieldset.className = "article-editor-section";

    const legend = document.createElement("legend");
    legend.textContent = `Phần ${sectionIndex + 1}`;

    const headingRow = document.createElement("div");
    headingRow.className = "article-editor-heading-row";

    const headingField = document.createElement("label");
    headingField.className = "article-editor-title-field";
    headingField.append(document.createTextNode("Tiêu đề nhỏ"));
    const headingInput = document.createElement("input");
    headingInput.type = "text";
    headingInput.maxLength = 140;
    headingInput.placeholder = "Ví dụ: Nguyên nhân và dấu hiệu";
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
    removeSectionButton.disabled = articleSections.length === 1;
    removeSectionButton.addEventListener("click", () => {
      articleSections.splice(sectionIndex, 1);
      renderArticleSections();
    });
    headingRow.append(headingField, removeSectionButton);

    const paragraphs = document.createElement("div");
    paragraphs.className = "article-editor-paragraphs";
    section.paragraphs.forEach((paragraph, paragraphIndex) => {
      const paragraphRow = document.createElement("div");
      paragraphRow.className = "article-editor-paragraph-row";

      const paragraphField = document.createElement("label");
      paragraphField.className = "article-editor-paragraph-field";
      paragraphField.append(document.createTextNode(`Nội dung ${paragraphIndex + 1}`));
      const textarea = document.createElement("textarea");
      textarea.rows = 4;
      textarea.maxLength = 20000;
      textarea.placeholder = "Nhập nội dung đoạn văn...";
      textarea.value = paragraph;
      textarea.dataset.sectionIndex = String(sectionIndex);
      textarea.dataset.paragraphIndex = String(paragraphIndex);
      textarea.addEventListener("input", () => {
        articleSections[sectionIndex].paragraphs[paragraphIndex] = textarea.value;
      });
      paragraphField.append(textarea);

      const removeParagraphButton = document.createElement("button");
      removeParagraphButton.type = "button";
      removeParagraphButton.className = "article-editor-remove";
      removeParagraphButton.textContent = "Xóa";
      removeParagraphButton.setAttribute(
        "aria-label",
        `Xóa nội dung ${paragraphIndex + 1} của phần ${sectionIndex + 1}`,
      );
      removeParagraphButton.disabled = section.paragraphs.length === 1;
      removeParagraphButton.addEventListener("click", () => {
        articleSections[sectionIndex].paragraphs.splice(paragraphIndex, 1);
        renderArticleSections();
      });
      paragraphRow.append(paragraphField, removeParagraphButton);
      paragraphs.append(paragraphRow);
    });

    const addParagraphButton = createArticleEditorButton(
      "Thêm nội dung dưới tiêu đề",
      "article-editor-add",
    );
    addParagraphButton.addEventListener("click", () => {
      articleSections[sectionIndex].paragraphs.push("");
      renderArticleSections({
        kind: "paragraph",
        sectionIndex,
        paragraphIndex: articleSections[sectionIndex].paragraphs.length - 1,
      });
    });

    fieldset.append(legend, headingRow, paragraphs, addParagraphButton);
    return fieldset;
  });

  articleSectionsContainer.replaceChildren(...sectionElements);
  if (focusTarget?.kind === "heading") {
    articleSectionsContainer
      .querySelector(`.article-editor-title[data-section-index="${focusTarget.sectionIndex}"]`)
      ?.focus();
  } else if (focusTarget?.kind === "paragraph") {
    articleSectionsContainer
      .querySelector(
        `textarea[data-section-index="${focusTarget.sectionIndex}"][data-paragraph-index="${focusTarget.paragraphIndex}"]`,
      )
      ?.focus();
  }
}

renderArticleSections();

function resetEditor() {
  postForm.reset();
  articleSections = [{ heading: "", paragraphs: [""] }];
  renderArticleSections();
  editingPost = null;
  formHeading.textContent = "Bài viết mới";
  removeImageInput.disabled = false;
  renderImagePreview("");
  setMessage(formStatus, "");
}

function showLogin(message = "", isError = false) {
  loginPanel.hidden = false;
  dashboard.hidden = true;
  setMessage(loginStatus, message, isError);
}

async function loadPosts() {
  setMessage(postsStatus, "Đang tải bài viết…");
  try {
    const { data, error } = await supabase
      .from("posts")
      .select("id, title, slug, excerpt, body, cover_image_path, is_published, published_at, created_at")
      .order("created_at", { ascending: false });

    if (error) throw error;
    posts = data;
    postsCount.textContent = String(posts.length);
    postsStatus.textContent = posts.length ? "" : "Chưa có bài viết. Hãy tạo bài đầu tiên.";
    postsStatus.classList.remove("is-error");
    renderPosts();
  } catch (error) {
    console.error("Unable to load admin posts:", error);
    setMessage(postsStatus, `Không tải được bài viết: ${error.message || "Lỗi kết nối."}`, true);
  }
}

function createPostRow(post) {
  const row = document.createElement("article");
  row.className = "admin-post-row";

  const details = document.createElement("div");
  details.className = "admin-post-details";
  const heading = document.createElement("h3");
  heading.textContent = post.title;
  const metadata = document.createElement("p");
  metadata.textContent = `${post.is_published ? "Đã xuất bản" : "Bản nháp"} · ${new Date(post.created_at).toLocaleDateString("vi-VN")}`;
  metadata.className = post.is_published ? "admin-post-state is-published" : "admin-post-state";
  details.append(heading, metadata);

  const actions = document.createElement("div");
  actions.className = "admin-post-actions";
  actions.append(
    createPostAction("Sửa", "edit", post.id),
    createPostAction(post.is_published ? "Gỡ bài" : "Xuất bản", "toggle", post.id),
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
  button.dataset.postId = postId;
  button.textContent = label;
  return button;
}

function renderPosts() {
  postsList.replaceChildren(...posts.map(createPostRow));
}

async function enterDashboard(user) {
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

    loginPanel.hidden = true;
    dashboard.hidden = false;
    adminEmail.textContent = user.email || "Tài khoản quản trị";
    resetEditor();
    await loadPosts();
  } catch (error) {
    console.error("Unable to verify admin permission:", error);
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) console.error("Unable to clear unverified session:", signOutError);
    showLogin(`Không thể xác thực quyền quản trị: ${error.message || "Lỗi kết nối."}`, true);
  }
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabase) return;

  const submitButton = loginForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  setMessage(loginStatus, "Đang đăng nhập…");
  try {
    const formData = new FormData(loginForm);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: String(formData.get("email")).trim(),
      password: String(formData.get("password")),
    });
    if (error) throw error;
    await enterDashboard(data.user);
  } catch (error) {
    console.error("Admin sign-in failed:", error);
    setMessage(loginStatus, `Đăng nhập thất bại: ${error.message || "Lỗi kết nối."}`, true);
  } finally {
    submitButton.disabled = false;
  }
});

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

imageInput.addEventListener("change", () => {
  const file = imageInput.files[0];
  if (!file) {
    renderImagePreview(editingPost?.cover_image_path
      ? supabase.storage.from(imageBucket).getPublicUrl(editingPost.cover_image_path).data.publicUrl
      : "");
    return;
  }

  if (!allowedImageTypes.has(file.type) || file.size > maximumImageSize) {
    imageInput.value = "";
    setMessage(formStatus, "Ảnh phải là JPG, PNG hoặc WebP và không quá 5 MB.", true);
    renderImagePreview(editingPost?.cover_image_path
      ? supabase.storage.from(imageBucket).getPublicUrl(editingPost.cover_image_path).data.publicUrl
      : "");
    return;
  }

  renderImagePreview(URL.createObjectURL(file), file.name);
  removeImageInput.checked = false;
});

removeImageInput.addEventListener("change", () => {
  if (removeImageInput.checked && !imageInput.files.length) {
    renderImagePreview("");
  } else if (editingPost?.cover_image_path && !imageInput.files.length) {
    renderImagePreview(
      supabase.storage.from(imageBucket).getPublicUrl(editingPost.cover_image_path).data.publicUrl,
    );
  }
});

newPostButton.addEventListener("click", resetEditor);

addArticleSectionButton.addEventListener("click", () => {
  articleSections.push({ heading: "", paragraphs: [""] });
  renderArticleSections({ kind: "heading", sectionIndex: articleSections.length - 1 });
});

postForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabase) return;

  const submitter = event.submitter;
  const shouldPublish = submitter?.value === "publish";
  const title = titleInput.value.trim();
  const excerpt = excerptInput.value.trim();
  const hasParagraphContent = articleSections.some((section) =>
    section.paragraphs.some((paragraph) => paragraph.trim()),
  );
  const bodyLength = articleSections.reduce(
    (total, section) => total
      + section.heading.trim().length
      + section.paragraphs.reduce(
        (paragraphTotal, paragraph) => paragraphTotal + paragraph.trim().length,
        0,
      ),
    0,
  );
  const body = serializeArticleBody(articleSections);
  const imageFile = imageInput.files[0];
  if (!title || !excerpt) {
    setMessage(formStatus, "Vui lòng nhập tiêu đề và mô tả ngắn của bài viết.", true);
    return;
  }
  if (!hasParagraphContent) {
    setMessage(formStatus, "Vui lòng thêm ít nhất một đoạn nội dung cho bài viết.", true);
    return;
  }
  if (bodyLength > 20000) {
    setMessage(formStatus, "Nội dung bài viết không được vượt quá 20.000 ký tự.", true);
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
  setMessage(formStatus, imageFile ? "Đang tải ảnh và lưu bài…" : "Đang lưu bài…");

  const previousImagePath = editingPost?.cover_image_path || null;
  let coverImagePath = removeImageInput.checked ? null : previousImagePath;
  let newlyUploadedPath = null;

  try {
    if (imageFile) {
      const extensionByType = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
      };
      newlyUploadedPath = `articles/${crypto.randomUUID()}.${extensionByType[imageFile.type]}`;
      const { error: uploadError } = await supabase.storage
        .from(imageBucket)
        .upload(newlyUploadedPath, imageFile, {
          cacheControl: "31536000",
          contentType: imageFile.type,
          upsert: false,
        });
      if (uploadError) throw uploadError;
      coverImagePath = newlyUploadedPath;
    }

    const payload = {
      title,
      slug: slugify(title),
      excerpt,
      body,
      cover_image_path: coverImagePath,
      is_published: shouldPublish,
      published_at: shouldPublish
        ? editingPost?.published_at || new Date().toISOString()
        : null,
      updated_at: new Date().toISOString(),
    };

    const result = editingPost
      ? await supabase.from("posts").update(payload).eq("id", editingPost.id).select("id").single()
      : await supabase.from("posts").insert(payload).select("id").single();
    if (result.error) throw result.error;

    let cleanupWarning = "";
    if (previousImagePath && previousImagePath !== coverImagePath) {
      const { error: cleanupError } = await supabase.storage
        .from(imageBucket)
        .remove([previousImagePath]);
      if (cleanupError) {
        console.error("Post saved, but old cover image cleanup failed:", cleanupError);
        cleanupWarning = " Bài đã lưu nhưng không xóa được ảnh cũ.";
      }
    }

    resetEditor();
    setMessage(
      formStatus,
      `${shouldPublish ? "Đã xuất bản bài viết." : "Đã lưu bản nháp."}${cleanupWarning}`,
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
    console.error("Unable to save article:", error);
    setMessage(formStatus, `Lưu bài thất bại: ${error.message || "Lỗi không xác định."}${cleanupWarning}`, true);
  } finally {
    buttons.forEach((button) => { button.disabled = false; });
  }
});

postsList.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button || !supabase) return;

  const post = posts.find((item) => item.id === button.dataset.postId);
  if (!post) return;

  if (button.dataset.action === "edit") {
    editingPost = post;
    titleInput.value = post.title;
    excerptInput.value = post.excerpt;
    const parsedBody = parseArticleBody(post.body);
    articleSections = parsedBody.format === "structured"
      ? parsedBody.sections.map((section) => ({
        heading: section.heading,
        paragraphs: section.paragraphs.length ? [...section.paragraphs] : [""],
      }))
      : [{ heading: "", paragraphs: [parsedBody.text] }];
    if (!articleSections.length) articleSections = [{ heading: "", paragraphs: [""] }];
    renderArticleSections();
    imageInput.value = "";
    removeImageInput.checked = false;
    formHeading.textContent = "Chỉnh sửa bài viết";
    renderImagePreview(
      post.cover_image_path
        ? supabase.storage.from(imageBucket).getPublicUrl(post.cover_image_path).data.publicUrl
        : "",
    );
    setMessage(formStatus, "");
    titleInput.focus();
    return;
  }

  if (button.dataset.action === "delete") {
    if (!window.confirm(`Xóa bài viết "${post.title}"?`)) return;
    button.disabled = true;
    let data;
    try {
      const result = await supabase
        .from("posts")
        .delete()
        .eq("id", post.id)
        .select("id")
        .maybeSingle();
      if (result.error) throw result.error;
      data = result.data;
    } catch (error) {
      console.error("Unable to delete article:", error);
      setMessage(postsStatus, `Xóa bài thất bại: ${error.message || "Lỗi kết nối."}`, true);
      button.disabled = false;
      return;
    }
    if (!data) {
      setMessage(postsStatus, "Không tìm thấy bài viết cần xóa.", true);
      button.disabled = false;
      return;
    }

    let cleanupWarning = "";
    if (post.cover_image_path) {
      try {
        const { error: cleanupError } = await supabase.storage
          .from(imageBucket)
          .remove([post.cover_image_path]);
        if (cleanupError) throw cleanupError;
      } catch (cleanupError) {
        console.error("Post deleted, but cover image cleanup failed:", cleanupError);
        cleanupWarning = " Bài đã xóa nhưng ảnh bìa chưa xóa được.";
      }
    }
    await loadPosts();
    if (cleanupWarning) setMessage(postsStatus, `Đã xóa bài viết.${cleanupWarning}`, true);
    return;
  }

  if (button.dataset.action === "toggle") {
    button.disabled = true;
    const publish = !post.is_published;
    try {
      const { error } = await supabase
        .from("posts")
        .update({
          is_published: publish,
          published_at: publish ? post.published_at || new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", post.id)
        .select("id")
        .single();
      if (error) throw error;
      await loadPosts();
    } catch (error) {
      console.error("Unable to change article publication state:", error);
      setMessage(postsStatus, `Không cập nhật được bài viết: ${error.message || "Lỗi kết nối."}`, true);
      button.disabled = false;
    }
  }
});

async function initializeAdmin() {
  if (!supabase) {
    console.error("Supabase is not configured; article publishing is unavailable.");
    showLogin("Chưa cấu hình Supabase. Hãy thêm URL và publishable key trước khi đăng bài.", true);
    loginForm.querySelectorAll("input, button").forEach((control) => { control.disabled = true; });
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
