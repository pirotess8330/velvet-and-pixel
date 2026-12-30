import { milestones } from "./questionnaire.mjs";

export function customerProgress({items = [], questionnaire, review, proposal, uploadsEnabled = false}) {
  const done = (key) => items.some(i => i.item === key && ["complete", "waived"].includes(i.state));
  const result = (title, message, view = null, complete = false) => ({title, message, view, complete});
  const q = questionnaire;
  let requirements;
  if (items.some(i => i.item === "requirements" && i.state === "waived"))
    requirements = result("Project requirements", "The studio has marked the questionnaire as not needed.", null, true);
  else if (q?.state === "submitted")
    requirements = review?.decision === "reviewed" && review.revision === q.revision
      ? result("Project requirements", "Your submitted requirements have been reviewed by the studio.", "requirements", true)
      : result("Project requirements", "Your requirements are submitted — waiting for studio review.", "requirements");
  else if (q?.state === "revision-requested")
    requirements = result("Project requirements", "The studio requested changes — update and resubmit your requirements.", "requirements");
  else requirements = result("Project requirements", q && Object.keys(JSON.parse(q.answers || "{}")).length
    ? "Continue filling in your project requirements, then submit them for review."
    : "Fill in your project requirements and submit them for studio review.", "requirements");

  const responses = {
    "request-changes": "Your change request was sent — waiting for the studio to revise the proposal.",
    questions: "Your questions were sent — waiting for the studio to respond.",
    "ready-to-discuss": "You indicated you are ready to discuss next steps — the studio will follow up.",
  };
  const pricing = proposal?.state === "shared"
    ? result("Proposal and pricing", responses[proposal.action] || "The studio has shared a proposal — review your proposal and pricing.", "proposals")
    : result("Proposal and pricing", proposal ? "The previous proposal was withdrawn — waiting for the studio to share a replacement." : "Waiting for the studio to share your proposal and pricing.");
  const recorded = (title, keys, completed, pending, view = null) => {
    const waived = keys.length <= 2 && keys.every(key => items.some(i => i.item === key && i.state === "waived"));
    return result(title, waived ? "The studio has marked this step as not needed." : keys.every(done) ? completed : pending, keys.every(done) ? null : view, keys.every(done));
  };
  return [requirements, pricing,
    recorded("Project agreement", ["agreement"], "Agreement preparation has been recorded by the studio.", "The studio will arrange your project agreement. Online signing is not available here."),
    recorded("Brand assets", ["brand-assets", "content"], "The studio has recorded the required branding files and content.", uploadsEnabled ? "Provide the branding files and content requested by the studio." : "The studio will arrange your branding files and content separately. Uploads are not available here.", uploadsEnabled ? "assets" : null),
    recorded("Initial payment", ["initial-payment"], "The studio has recorded your initial payment.", "The studio will arrange any initial payment separately. This portal does not request or collect payment."),
    recorded("Ready for development", milestones["Ready for development"], "The studio has marked project preparation complete.", "The studio will confirm when project preparation is complete."),
  ];
}
