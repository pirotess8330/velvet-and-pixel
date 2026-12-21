import source from "./catalog.json" with { type: "json" };
export const concepts = source.concepts.filter(
  (c) => c.status === "approved" && c.kind === "illustrative-design-concept",
);
export const categories = source.categories.filter((category) =>
  concepts.some((c) => c.professionIds.includes(category.id)),
);
export const functionalityTags = /** @type {Record<string,string>} */ (
  source.functionalityTags
);
export const conceptsFor = (professionId) =>
  concepts.filter((c) => c.professionIds.includes(professionId));
export const conceptPath = (id) => "/portfolio/design-concepts/" + id + "/";
export const collectionPath = (id) =>
  "/portfolio/design-concepts/professions/" + id + "/";
export const inquiryPath = (concept) =>
  "/start-a-project/?profession=" +
  encodeURIComponent(concept.professionIds[0]) +
  "&concept=" +
  encodeURIComponent(concept.id);
export const conceptReferences = concepts.map((c) => ({
  id: c.id,
  title: c.title,
  url: "https://velvetandpixel.com" + conceptPath(c.id),
}));
export const disclosure =
  "Illustrative design concepts, not completed client projects. Business names, imagery, products, prices and results within the mockups are examples. These are static images; pictured features are not working demos or automatically included in a project.";
