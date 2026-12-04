const articleBodyFormat = "pharmebrid-article-v1";

export function parseArticleBody(body) {
  const text = typeof body === "string" ? body : "";
  let parsed;

  try {
    parsed = JSON.parse(text);
  } catch {
    return { format: "legacy", text };
  }

  if (parsed?.format !== articleBodyFormat || !Array.isArray(parsed.sections)) {
    return { format: "legacy", text };
  }

  const sections = [];
  for (const section of parsed.sections) {
    if (
      !section
      || typeof section.heading !== "string"
      || !Array.isArray(section.paragraphs)
      || section.paragraphs.some((paragraph) => typeof paragraph !== "string")
    ) {
      return { format: "legacy", text };
    }

    sections.push({
      heading: section.heading,
      paragraphs: section.paragraphs,
    });
  }

  return { format: "structured", sections };
}

export function serializeArticleBody(sections) {
  return JSON.stringify({
    format: articleBodyFormat,
    sections: sections
      .map((section) => ({
        heading: section.heading.trim(),
        paragraphs: section.paragraphs.map((paragraph) => paragraph.trim()).filter(Boolean),
      }))
      .filter((section) => section.heading || section.paragraphs.length),
  });
}
