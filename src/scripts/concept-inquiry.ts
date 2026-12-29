// Only approved public reference data rendered into this page is used. No requests or storage.
export function applyConceptContext() {
  const source = document.querySelector("#approved-concept-references");
  const notice = document.querySelector<HTMLElement>(
    "#concept-inquiry-context",
  );
  const descriptions = document.querySelectorAll<HTMLTextAreaElement>(
    'textarea[name="description"]',
  );
  if (!source || !notice || !descriptions.length) return;
  try {
    const data = JSON.parse(source.textContent || "{}");
    const query = new URLSearchParams(location.search);
    const concept = data.concepts.find(
      (c: { id: string }) => c.id === query.get("concept"),
    );
    const profession = data.categories.find(
      (c: { id: string }) => c.id === query.get("profession"),
    );
    const parts: string[] = [];
    if (concept)
      parts.push(
        "I would like to discuss a project inspired by the " +
          concept.title +
          " design concept.\nDesign reference: " +
          concept.url,
      );
    else if (profession)
      parts.push(
        "I would like to discuss a website or software project for " +
          profession.name.toLowerCase() +
          ".",
      );
    if (query.get("local") === "1")
      parts.push(
        "I would like to request Spokane Local Business Program eligibility review.",
      );
    for (const description of descriptions)
      if (parts.length && !description.value.trim())
        description.value = parts.join("\n\n");
    if (concept) {
      notice.textContent =
        "Design reference: " +
        concept.title +
        ". This is an illustrative concept; you can edit or remove the reference in your project description.";
      notice.hidden = false;
    }
  } catch {
    /* Unknown or unavailable reference data leaves the ordinary inquiry unchanged. */
  }
}
