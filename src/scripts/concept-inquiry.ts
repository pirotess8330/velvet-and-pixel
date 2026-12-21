// Only approved public reference data rendered into this page is used. No requests or storage.
export function applyConceptContext() {
  const source = document.querySelector("#approved-concept-references");
  const notice = document.querySelector<HTMLElement>(
    "#concept-inquiry-context",
  );
  const description = document.querySelector<HTMLTextAreaElement>(
    'textarea[name="description"]',
  );
  if (!source || !notice || !description) return;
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
    const emailFirst = !document.querySelector('[name="professionId"]');
    if (concept)
      parts.push(
        "I would like to discuss a project inspired by the " +
          concept.title +
          " design concept.\nDesign reference: " +
          concept.url,
      );
    else if (emailFirst && profession)
      parts.push(
        "I would like to discuss a website or software project for " +
          profession.name.toLowerCase() +
          ".",
      );
    if (emailFirst && query.get("local") === "1")
      parts.push(
        "I would like to request Spokane Local Business Program eligibility review.",
      );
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
