const articleBodyFormat = "pharmebrid-article-v2";
const validContentTypes = new Set(["article", "product", "recruitment"]);

export function isMissingContentTypeColumn(error) {
  const code = String(error?.code || "").toUpperCase();
  const message = String(error?.message || "").toLowerCase();
  return (
    code === "42703"
    || code === "PGRST204"
    || (message.includes("content_type")
      && (message.includes("does not exist") || message.includes("not found") || message.includes("schema cache")))
  );
}

export function resolvePostContentType(post) {
  if (validContentTypes.has(post?.content_type)) {
    return post.content_type;
  }
  return parseArticleBody(post?.body).contentType;
}

export function parseArticleBody(body) {
  const text = typeof body === "string" ? body : "";
  let parsed;

  try {
    parsed = JSON.parse(text);
  } catch {
    return { format: "legacy", text, contentType: "article" };
  }

  if (parsed?.format === "pharmebrid-article-v1" && Array.isArray(parsed.sections)) {
    const sections = [];
    for (const section of parsed.sections) {
      if (
        !section
        || typeof section.heading !== "string"
        || !Array.isArray(section.paragraphs)
        || section.paragraphs.some((paragraph) => typeof paragraph !== "string")
      ) {
        return { format: "legacy", text, contentType: "article" };
      }

      const paragraphs = section.paragraphs.length ? section.paragraphs : [""];
      for (const content of paragraphs) {
        sections.push({ heading: section.heading, content });
      }
    }

    return { format: "structured", intro: "", sections, contentType: "article" };
  }

  if (
    parsed?.format !== articleBodyFormat
    || typeof parsed.intro !== "string"
    || !Array.isArray(parsed.sections)
  ) {
    return { format: "legacy", text, contentType: "article" };
  }

  const sections = [];
  for (const section of parsed.sections) {
    if (
      !section
      || typeof section.heading !== "string"
      || typeof section.content !== "string"
    ) {
      return { format: "legacy", text, contentType: "article" };
    }

    sections.push({
      heading: section.heading,
      content: section.content,
    });
  }

  const contentType = validContentTypes.has(parsed.contentType) ? parsed.contentType : "article";
  return { format: "structured", intro: parsed.intro, sections, contentType };
}

export function serializeArticleBody(intro, sections, contentType = "article") {
  return JSON.stringify({
    format: articleBodyFormat,
    contentType: validContentTypes.has(contentType) ? contentType : "article",
    intro: intro.trim(),
    sections: sections
      .map((section) => ({
        heading: section.heading.trim(),
        content: section.content.trim(),
      }))
      .filter((section) => section.heading || section.content),
  });
}
