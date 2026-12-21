import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
import source from "../src/data/design-concepts/catalog.json" with { type: "json" };
import sources from "./design-concept-sources.json" with { type: "json" };
import {
  concepts,
  categories,
  conceptsFor,
  conceptPath,
  collectionPath,
  inquiryPath,
  functionalityTags,
} from "../src/data/design-concepts/index.mjs";
assert.equal(
  new Set(source.concepts.map((c) => c.id)).size,
  source.concepts.length,
  "Unique durable concept IDs",
);
assert.equal(
  new Set(source.categories.map((c) => c.id)).size,
  source.categories.length,
);
assert.deepEqual(
  concepts.map((c) => c.id),
  source.concepts
    .filter(
      (c) =>
        c.status === "approved" && c.kind === "illustrative-design-concept",
    )
    .map((c) => c.id),
);
for (const c of concepts) {
  assert.match(c.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert(c.description.length > 30);
  assert(c.professionIds.length);
  assert(c.professionIds.every((id) => categories.some((p) => p.id === id)));
  assert(c.functionalityTags.length);
  assert(
    c.functionalityTags.every((tag) => Object.hasOwn(functionalityTags, tag)),
  );
  const provenance = sources.assets.find((a) => a.conceptId === c.id);
  assert(provenance);
  assert.match(provenance.master.sha256, /^[a-f0-9]{64}$/);
  assert(provenance.approvalBasis);
  for (const image of provenance.webDerivatives) {
    const bytes = fs.readFileSync("public" + image.path);
    assert.equal(bytes.length, image.bytes);
    assert.equal(
      createHash("sha256").update(bytes).digest("hex"),
      image.sha256,
    );
    assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
  }
  const full = provenance.webDerivatives.find((v) => v.lossless);
  assert.equal(full.path, c.image.src);
  assert.equal(full.width, provenance.master.width);
  assert.equal(full.height, provenance.master.height);
  assert.equal(c.image.width, full.width);
  assert.equal(c.image.height, full.height);
  const url = new URL(inquiryPath(c), "https://velvetandpixel.com");
  assert.equal(url.searchParams.get("concept"), c.id);
  assert.equal(url.searchParams.get("profession"), c.professionIds[0]);
  const page = fs.readFileSync(
    "dist" + conceptPath(c.id) + "index.html",
    "utf8",
  );
  assert(page.includes("not completed client projects"));
  assert(page.includes("Illustrative website design concept"));
  assert(!page.includes("drive.google.com"));
  assert.equal((page.match(/<main\b/g) || []).length, 1);
}
for (const category of categories) {
  const page = fs.readFileSync(
    "dist" + collectionPath(category.id) + "index.html",
    "utf8",
  );
  assert.equal(
    (page.match(/data-concept-id=/g) || []).length,
    conceptsFor(category.id).length,
  );
  const profession = fs.readFileSync(
    "dist/services-for/" + category.id + "/index.html",
    "utf8",
  );
  for (const concept of conceptsFor(category.id))
    assert(profession.includes(conceptPath(concept.id)));
}
const gallery = fs.readFileSync(
  "dist/portfolio/design-concepts/index.html",
  "utf8",
);
assert.equal(
  (gallery.match(/data-concept-id=/g) || []).length,
  concepts.length,
);
assert(gallery.includes("Filter concepts by profession"));
assert(
  fs
    .readFileSync("dist/portfolio/index.html", "utf8")
    .includes("/portfolio/design-concepts/"),
);
for (const route of [
  "spokane-local-business-program",
  "spokane-local-creative-program",
  "spokane-local-small-business-program",
]) {
  const page = fs.readFileSync("dist/" + route + "/index.html", "utf8");
  assert(page.includes("manual"));
}
console.log(
  "PASS approved catalog identities/tags/provenance, immutable image hashes, full-size dimensions, explicit concept disclosure/schema, profession reuse, collections and scoped local-program links.",
);
