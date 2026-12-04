const articleBodyFormat = "pharmebrid-article-v2";

export function parseArticleBody(body) {
  const text = typeof body === "string" ? body : "";
  let parsed;

  try {
    parsed = JSON.parse(text);
  } catch {
    return { format: "legacy", text };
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
        return { format: "legacy", text };
      }

      const paragraphs = section.paragraphs.length ? section.paragraphs : [""];
      for (const content of paragraphs) {
        sections.push({ heading: section.heading, content });
      }
    }

    return { format: "structured", intro: "", sections };
  }

  if (
    parsed?.format !== articleBodyFormat
    || typeof parsed.intro !== "string"
    || !Array.isArray(parsed.sections)
  ) {
    return { format: "legacy", text };
  }

  const sections = [];
  for (const section of parsed.sections) {
    if (
      !section
      || typeof section.heading !== "string"
      || typeof section.content !== "string"
    ) {
      return { format: "legacy", text };
    }

    sections.push({
      heading: section.heading,
      content: section.content,
    });
  }

  return { format: "structured", intro: parsed.intro, sections };
}

export function serializeArticleBody(intro, sections) {
  return JSON.stringify({
    format: articleBodyFormat,
    intro: intro.trim(),
    sections: sections
      .map((section) => ({
        heading: section.heading.trim(),
        content: section.content.trim(),
      }))
      .filter((section) => section.heading || section.content),
  });
}
