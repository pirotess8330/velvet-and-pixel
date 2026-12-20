export const schemaVersion = 1;
const field = (
  id,
  label,
  type = "text",
  options = [],
  required = false,
  when = null,
) => ({ id, label, type, options, required, when });
const app = [
  "interactive-tool",
  "web-app",
  "mobile-app",
  "portal",
  "business-software",
  "automation",
];
export const steps = [
  {
    title: "Your business",
    fields: [
      field("businessName", "Business name", "text", [], true),
      field("profession", "Profession or industry"),
      field("location", "City and region", "text", [], true),
      field("description", "Your business, products and services", "textarea"),
      field("customers", "Who are your customers?", "textarea"),
      field("difference", "What makes your business different?", "textarea"),
      field("website", "Existing website", "url"),
      field("socials", "Professional social links", "textarea"),
    ],
  },
  {
    title: "Your project",
    fields: [
      field(
        "types",
        "What would you like to build?",
        "multi",
        ["new-website", "redesign", "migration", "portfolio", ...app, "other"],
        true,
      ),
      field("summary", "Describe your project", "textarea", [], true),
    ],
  },
  {
    title: "Goals and technology",
    fields: [
      field("goals", "Your goals", "multi", [
        "customer-acquisition",
        "visibility",
        "portfolio",
        "less-administration",
        "organization",
        "communication",
        "estimates",
        "sales",
        "appointments",
        "replace-subscriptions",
        "digital-products",
        "other",
      ]),
      field(
        "technology",
        "Existing providers, domains, hosting and subscriptions",
        "textarea",
      ),
      field(
        "technologyExpenses",
        "Approximate current monthly technology costs",
      ),
      field("migration", "What needs to move?", "textarea"),
    ],
  },
  {
    title: "Visual direction and content",
    fields: [
      field("colors", "Brand colors"),
      field("typography", "Typography preferences"),
      field("style", "Style, references and elements you dislike", "textarea"),
      field(
        "branding",
        "Existing branding and content preparation needs",
        "textarea",
      ),
      field("pages", "Pages and content you need", "textarea"),
      field("galleries", "Gallery categories and approximate image count"),
    ],
  },
  {
    title: "Required functionality",
    fields: [
      field(
        "features",
        "Forms, integrations and essential functionality",
        "textarea",
      ),
      field("workflows", "Application workflows", "textarea", [], false, app),
      field(
        "users",
        "Users, roles and authentication",
        "textarea",
        [],
        false,
        app,
      ),
      field(
        "data",
        "Storage, synchronization and offline requirements",
        "textarea",
        [],
        false,
        app,
      ),
      field(
        "exports",
        "Exports, reports and integrations",
        "textarea",
        [],
        false,
        app,
      ),
      field(
        "platforms",
        "Supported platforms",
        "multi",
        ["web", "android", "ios", "desktop"],
        false,
        app,
      ),
      field(
        "payments",
        "Payment processing requirements (no card details)",
        "textarea",
        [],
        false,
        app,
      ),
      field(
        "sensitive",
        "Does the project involve sensitive or regulated information?",
        "select",
        ["no", "yes-review-needed", "unsure"],
        true,
      ),
    ],
  },
  {
    title: "Hosting and ownership",
    fields: [
      field("hosting", "Hosting preference", "select", [
        "customer-managed",
        "vp-managed-domain",
        "vp-subdomain",
        "existing-provider",
        "recommendation",
      ]),
      field(
        "ownership",
        "Domain ownership and infrastructure arrangements",
        "textarea",
      ),
    ],
  },
  {
    title: "Search visibility",
    fields: [
      field("seo", "Search visibility interests", "multi", [
        "technical-readiness",
        "visibility-setup",
        "health-monitoring",
        "seo-growth",
        "local-visibility",
        "recommendation",
      ]),
    ],
  },
  {
    title: "Budget and timeline",
    fields: [
      field("budget", "Approximate budget"),
      field("deadline", "Desired completion date", "date"),
      field("dates", "Important deadlines", "textarea"),
      field(
        "priorities",
        "Essential functionality and future enhancements",
        "textarea",
      ),
    ],
  },
  {
    title: "Local Business Program",
    fields: [
      field(
        "eligibility",
        "Request Spokane local business eligibility review",
        "select",
        ["not-requested", "request-review"],
      ),
      field(
        "eligibilityDetails",
        "Professional category and qualifying business location (no verification documents)",
        "textarea",
      ),
    ],
  },
  { title: "Review and submit", fields: [] },
];
export const checklistItems = [
  "commercial-approval",
  "local-eligibility",
  "scope",
  "quote",
  "payment-milestones",
  "cancellation-schedule",
  "tax-review",
  "agreement",
  "initial-payment",
  "business-information",
  "brand-assets",
  "content",
  "existing-technology",
  "secure-access",
  "requirements",
  "privacy-security",
  "acceptance-criteria",
  "portfolio-permissions",
  "ongoing-services",
];
export const milestones = {
  "Project requirements": ["requirements", "business-information"],
  "Proposal and pricing": ["scope", "quote"],
  "Project agreement": ["agreement"],
  "Brand assets": ["brand-assets", "content"],
  "Initial payment": ["initial-payment"],
  "Ready for development": checklistItems,
};
export function visible(f, a) {
  return (
    !f.when ||
    (Array.isArray(a.types) && a.types.some((t) => f.when.includes(t)))
  );
}
export function validateAnswers(input, submit = false) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw Error("Invalid questionnaire.");
  const fields = steps.flatMap((s) => s.fields),
    ids = new Set(fields.map((f) => f.id)),
    out = {};
  if (Object.keys(input).some((k) => !ids.has(k)))
    throw Error("Unknown questionnaire field.");
  for (const f of fields) {
    if (!visible(f, input)) continue;
    const v =
      typeof input[f.id] === "string" ? input[f.id].trim() : input[f.id];
    if (v === undefined || v === "" || (Array.isArray(v) && !v.length)) {
      if (submit && f.required) throw Error(f.label + " is required.");
      continue;
    }
    if (f.type === "multi") {
      if (
        !Array.isArray(v) ||
        v.length > f.options.length ||
        v.some((x) => !f.options.includes(x))
      )
        throw Error("Invalid " + f.label);
      out[f.id] = [...new Set(v)];
    } else {
      if (
        typeof v !== "string" ||
        v.length > 4000 ||
        /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v)
      )
        throw Error("Invalid " + f.label);
      if (f.type === "select" && !f.options.includes(v))
        throw Error("Invalid " + f.label);
      if (f.type === "url") {
        let url;
        try {
          url = new URL(v);
        } catch {
          throw Error("Use a valid http or https website URL.");
        }
        if (
          !["http:", "https:"].includes(url.protocol) ||
          url.username ||
          url.password
        )
          throw Error("Use a public website URL without embedded credentials.");
      }
      if (f.type === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(v))
        throw Error("Invalid date.");
      out[f.id] = v.trim();
    }
  }
  if (JSON.stringify(out).length > 48000)
    throw Error("Questionnaire too large.");
  return out;
}

const choiceLabels = {
  "vp-managed-domain": "Velvet & Pixel managed hosting on my domain",
  "vp-subdomain": "Velvet & Pixel hosted subdomain",
  "customer-managed": "I will manage hosting",
  "existing-provider": "Keep my existing hosting provider",
  recommendation: "Please recommend an option",
  "yes-review-needed": "Yes — additional review needed",
  unsure: "I am not sure",
  "request-review": "Request eligibility review (approval is manual)",
  "not-requested": "Do not request local pricing",
  "technical-readiness": "Included technical SEO readiness",
  "visibility-setup": "Search Visibility Setup",
  "health-monitoring": "Search Health Monitoring",
  "seo-growth": "SEO Growth",
  "web-app": "Web application",
  "mobile-app": "Mobile application",
  "interactive-tool": "Interactive web tool",
  portal: "Customer portal",
  "business-software": "Business management software",
  automation: "Custom automation",
};
export const choiceLabel = (value) =>
  choiceLabels[value] ||
  value.replaceAll("-", " ").replace(/^./, (s) => s.toUpperCase());
