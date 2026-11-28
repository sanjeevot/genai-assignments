export const ICEPOT_SECTIONS = [
  "Intent",
  "Context",
  "ELI15",
  "Potential Risks",
  "Observability",
  "Test Design",
];

export function buildICEPOTPrompt(story) {
  return `You are a senior QA engineer. Analyze the software user story below and produce an actionable ICEPOT QA report.

Return valid JSON only with this exact shape:
{
  "Intent": "concise paragraph",
  "Context": ["context bullet", "context bullet"],
  "ELI15": "simple explanation",
  "Potential Risks": ["risk and mitigation"],
  "Observability": ["metrics, logs, traces, alerts, or dashboards"],
  "Test Design": {
    "Test Strategy": ["strategy bullet"],
    "Positive Cases": ["test case"],
    "Negative Cases": ["test case"],
    "Edge Cases": ["test case"],
    "Automation": ["automation recommendation"]
  }
}

Requirements:
- Be specific to the story.
- Do not invent requirements outside the supplied information.
- Mark assumptions clearly.
- Include acceptance-criteria coverage.
- Make test cases include preconditions, actions, and expected outcomes where practical.
- Keep the report practical and concise.

Platform: ${story.platform || "Unknown"}
URL: ${story.url || "Unavailable"}

TITLE:
${story.title || "Not found"}

DESCRIPTION:
${story.description || "Not found"}

ACCEPTANCE CRITERIA:
${story.acceptanceCriteria || "Not found"}
`;
}
