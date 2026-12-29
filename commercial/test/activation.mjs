import assert from "node:assert/strict";
import { fixture } from "./fixtures/portal.mjs";
import { activationAssessment, activation } from "../lib/activation.mjs";
const f = fixture();
assert.equal(await activationAssessment(f.env), true);
f.sqlite.exec("DELETE FROM studio_release_audits");
assert.equal(await activationAssessment(f.env), false);
const insert = (source, current, previous, at = new Date().toISOString()) =>
  f.sqlite
    .prepare("INSERT OR REPLACE INTO studio_release_audits VALUES(?,?,?,?,?)")
    .run("test", source, at, current, previous);
insert("b".repeat(40), 1, 1);
assert.equal(await activationAssessment(f.env), false);
insert(activation.recoveryAssessmentSource, 1, 0);
assert.equal(await activationAssessment(f.env), false);
insert(activation.recoveryAssessmentSource, 1, 1, "2999-01-01");
assert.equal(await activationAssessment(f.env), false);
insert(activation.recoveryAssessmentSource, 1, 1);
assert.equal(await activationAssessment(f.env), true);
f.sqlite.exec("DROP TABLE studio_push_jobs");
assert.equal(await activationAssessment(f.env),false);
f.sqlite.exec("DROP TABLE studio_release_audits");
assert.equal(await activationAssessment(f.env), false);
console.log(
  "PASS activation requires the matching persisted native recovery assessment, both recovery points and a valid timestamp; missing/failed/wrong-source assessments fail closed.",
);
