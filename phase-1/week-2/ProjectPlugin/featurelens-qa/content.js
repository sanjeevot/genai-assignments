(() => {
  const cleanText = (value) => (value || "")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n/g, "\n")
    .trim();

  const firstText = (selectors) => {
    for (const selector of selectors) {
      const element = document.querySelector(selector);
      const text = cleanText(element?.innerText || element?.textContent);
      if (text) return text;
    }
    return "";
  };

  const firstValue = (selectors) => {
    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
        const value = cleanText(element.value);
        if (value) return value;
      }
      const text = cleanText(element?.innerText || element?.textContent);
      if (text) return text;
    }
    return "";
  };

  function findSectionLabels(labels) {
    const candidates = [...document.querySelectorAll("h1,h2,h3,h4,label,dt,strong,th,[role='heading']")];
    for (const candidate of candidates) {
      const label = cleanText(candidate.textContent).replace(/[:：]$/, "").toLowerCase();
      if (!labels.some((item) => label.includes(item))) continue;

      let container = candidate.closest("[data-field], [role='group'], tr, td, section, li");
      if (container) {
        const text = cleanText(container.innerText || container.textContent);
        if (text) return text.replace(new RegExp(`^${candidate.textContent.trim()}\\s*[:：]?\\s*`, "i"), "");
      }

      let sibling = candidate.nextElementSibling;
      if (sibling) {
        const text = cleanText(sibling.innerText || sibling.textContent);
        if (text) return text;
      }
    }
    return "";
  }

  function extractJira() {
    const title = firstValue([
      '[data-testid="issue.views.issue-base.foundation.summary.heading"]',
      '[data-testid="issue.views.issue-base.foundation.summary.editable"]',
      "#summary-val",
      "#summary",
      "h1[data-test-id]",
    ]);

    const description = firstValue([
      '[data-testid="issue.views.field.description"]',
      '[data-testid="issue.views.field.description.description"]',
      "#description-val",
      '[data-testid="field-description"]',
    ]) || findSectionLabels(["description", "user story"]);

    const acceptanceCriteria = findSectionLabels([
      "acceptance criteria",
      "acceptance",
      "definition of done",
      "dod",
    ]) || firstValue([
      '[data-testid*="acceptance"]',
      '[data-field-id*="acceptance"]',
      "#customfield_acceptance",
    ]);

    return { title, description, acceptanceCriteria };
  }

  function extractAzureDevOps() {
    const title = firstValue([
      'input[aria-label="Title"]',
      ".work-item-form-title-textfield input",
      "#witc_1_textfield_title",
      ".witTitle",
      "h1.work-item-title",
    ]);

    const description = firstValue([
      '[aria-label="Description"]',
      '[data-control-name="description"]',
      ".work-item-form-description .richeditor-edit-view",
      "#witc_2_textfield",
    ]) || findSectionLabels(["description", "user story"]);

    const acceptanceCriteria = findSectionLabels([
      "acceptance criteria",
      "acceptance",
      "definition of done",
    ]) || firstValue([
      '[aria-label="Acceptance Criteria"]',
      '[data-control-name="acceptance-criteria"]',
    ]);

    return { title, description, acceptanceCriteria };
  }

  function extractStory() {
    const host = location.hostname.toLowerCase();
    const isJira = host.includes("atlassian.net") || host.includes("jira");
    const isAzure = host === "dev.azure.com" || host.endsWith(".visualstudio.com");
    return isJira ? extractJira() : isAzure ? extractAzureDevOps() : extractJira();
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== "FEATURELENS_GET_STORY") return;

    const story = extractStory();
    sendResponse({
      ok: Boolean(story.title),
      story: {
        ...story,
        url: location.href,
        platform: location.hostname.toLowerCase().includes("atlassian") ? "Jira" :
          location.hostname.includes("azure") || location.hostname.endsWith(".visualstudio.com") ? "Azure DevOps" : "Unknown",
      },
    });
  });
})();