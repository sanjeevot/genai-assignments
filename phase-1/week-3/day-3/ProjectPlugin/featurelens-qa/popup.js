const DEFAULT_SETTINGS = {
  endpoint: "https://api.groq.com/openai/v1/chat/completions",
  apiKey: "",
  model: "openai/gpt-oss-120b",
};
const PREVIOUS_DEFAULTS = {
  endpoint: "https://api.openai.com/v1/chat/completions",
  model: "gpt-4o-mini",
};
const PREVIOUS_GROQ_MODEL = "llama-3.3-70b-versatile";

const elements = {
  settingsButton: document.querySelector("#settingsButton"),
  closeSettingsButton: document.querySelector("#closeSettingsButton"),
  setupPanel: document.querySelector("#setupPanel"),
  apiEndpoint: document.querySelector("#apiEndpoint"),
  apiKey: document.querySelector("#apiKey"),
  model: document.querySelector("#model"),
  saveSettingsButton: document.querySelector("#saveSettingsButton"),
  storyBadge: document.querySelector("#storyBadge"),
  storyTitle: document.querySelector("#storyTitle"),
  storyMeta: document.querySelector("#storyMeta"),
  generateButton: document.querySelector("#generateButton"),
  status: document.querySelector("#status"),
  reportSection: document.querySelector("#reportSection"),
  report: document.querySelector("#report"),
  copyButton: document.querySelector("#copyButton"),
  downloadPdfButton: document.querySelector("#downloadPdfButton"),
};

let currentStory = null;

function showStatus(message, isError = false) {
  elements.status.textContent = message;
  elements.status.classList.toggle("error", isError);
  elements.status.classList.remove("hidden");
}

function hideStatus() {
  elements.status.classList.add("hidden");
  elements.status.classList.remove("error");
}

async function loadSettings() {
  const settings = await chrome.storage.local.get(DEFAULT_SETTINGS);
  let migrate = false;
  if (settings.endpoint === PREVIOUS_DEFAULTS.endpoint) {
    settings.endpoint = DEFAULT_SETTINGS.endpoint;
    if (settings.model === PREVIOUS_DEFAULTS.model) {
      settings.model = DEFAULT_SETTINGS.model;
    }
    migrate = true;
  }
  if (settings.endpoint === DEFAULT_SETTINGS.endpoint && settings.model === PREVIOUS_GROQ_MODEL) {
    settings.model = DEFAULT_SETTINGS.model;
    migrate = true;
  }
  if (migrate) {
    await chrome.storage.local.set({
      endpoint: settings.endpoint,
      model: settings.model,
    });
  }
  elements.apiEndpoint.value = settings.endpoint || DEFAULT_SETTINGS.endpoint;
  elements.apiKey.value = settings.apiKey || "";
  elements.model.value = settings.model || DEFAULT_SETTINGS.model;
  return settings;
}

async function saveSettings() {
  const settings = {
    endpoint: elements.apiEndpoint.value.trim() || DEFAULT_SETTINGS.endpoint,
    apiKey: elements.apiKey.value.trim(),
    model: elements.model.value.trim() || DEFAULT_SETTINGS.model,
  };

  if (!/^https?:\/\//i.test(settings.endpoint)) {
    showStatus("Enter a valid HTTP or HTTPS API endpoint.", true);
    return;
  }

  await chrome.storage.local.set(settings);
  showStatus("Settings saved.");
  setTimeout(hideStatus, 1400);
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function readStory() {
  hideStatus();
  elements.generateButton.disabled = true;
  elements.storyBadge.textContent = "Reading story";
  elements.storyBadge.classList.remove("ready");

  try {
    const tab = await getActiveTab();
    if (!tab?.id) throw new Error("No active tab found.");

    const url = new URL(tab.url || "");
    const host = url.hostname.toLowerCase();
    const supportedHost = host.endsWith(".atlassian.net") ||
      host === "atlassian.net" ||
      host.endsWith(".jira.com") ||
      host === "jira.com" ||
      host === "dev.azure.com" ||
      host.endsWith(".visualstudio.com");
    if (!supportedHost) {
      throw new Error("Open a Jira or Azure DevOps user story first.");
    }

    let response;
    try {
      response = await chrome.tabs.sendMessage(tab.id, { type: "FEATURELENS_GET_STORY" });
    } catch {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["content.js"],
      });
      response = await chrome.tabs.sendMessage(tab.id, { type: "FEATURELENS_GET_STORY" });
    }
    if (!response?.ok) throw new Error("A story title could not be found on this page.");

    currentStory = response.story;
    elements.storyBadge.textContent = currentStory.platform;
    elements.storyBadge.classList.add("ready");
    elements.storyTitle.textContent = currentStory.title;
    elements.storyMeta.textContent = [
      currentStory.acceptanceCriteria ? "Acceptance criteria found" : "Acceptance criteria not found",
      currentStory.description ? "Description found" : "Description not found",
    ].join(" • ");
    elements.generateButton.disabled = false;
  } catch (error) {
    currentStory = null;
    elements.storyBadge.textContent = "Unsupported page";
    elements.storyBadge.classList.remove("ready");
    elements.storyTitle.textContent = "Open a Jira or Azure DevOps user story";
    elements.storyMeta.textContent = "";
    showStatus(error.message || "Could not read this work item.", true);
  }
}

function escapeHtml(value) {
  const element = document.createElement("span");
  element.textContent = String(value);
  return element.innerHTML;
}

function renderList(items) {
  if (!Array.isArray(items) || items.length === 0) return "<p>Not specified.</p>";
  return `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
}

function renderReport(report) {
  if (!report || typeof report !== "object") throw new Error("The report has an unexpected format.");

  const testDesign = report["Test Design"] && typeof report["Test Design"] === "object"
    ? report["Test Design"]
    : {};

  elements.report.innerHTML = `
    <h3>Intent</h3>
    <p>${escapeHtml(report.Intent || "Not specified.")}</p>
    <h3>Context</h3>
    ${renderList(report.Context)}
    <h3>ELI15</h3>
    <p>${escapeHtml(report.ELI15 || "Not specified.")}</p>
    <h3>Potential Risks</h3>
    ${renderList(report["Potential Risks"])}
    <h3>Observability</h3>
    ${renderList(report.Observability)}
    <h3>Test Design</h3>
    ${Object.entries(testDesign).map(([label, items]) => `
      <strong>${escapeHtml(label)}</strong>
      ${Array.isArray(items) ? renderList(items) : `<p>${escapeHtml(items || "Not specified.")}</p>`}
    `).join("")}
  `;

  elements.reportSection.classList.remove("hidden");
  window.featureLensReport = report;
  window.featureLensReportText = [
    "# FeatureLens QA Report",
    "",
    `## Intent\n${report.Intent || ""}`,
    `## Context\n${renderPlainList(report.Context)}`,
    `## ELI15\n${report.ELI15 || ""}`,
    `## Potential Risks\n${renderPlainList(report["Potential Risks"])}`,
    `## Observability\n${renderPlainList(report.Observability)}`,
    `## Test Design\n${renderPlainTestDesign(testDesign)}`,
  ].join("\n");
}

function renderPlainList(items) {
  return Array.isArray(items) && items.length
    ? items.map((item) => `- ${item}`).join("\n")
    : "Not specified.";
}

function renderPlainTestDesign(testDesign) {
  return Object.entries(testDesign).map(([label, items]) => {
    const value = Array.isArray(items) ? renderPlainList(items) : items || "Not specified.";
    return `### ${label}\n${value}`;
  }).join("\n\n");
}

async function generateReport() {
  if (!currentStory) return;

  const settings = await loadSettings();
  if (!settings.apiKey) {
    elements.setupPanel.classList.remove("hidden");
    showStatus("Add an API key before generating a report.", true);
    elements.apiKey.focus();
    return;
  }

  elements.generateButton.disabled = true;
  elements.reportSection.classList.add("hidden");
  showStatus("Generating ICEPOT report...");

  const response = await chrome.runtime.sendMessage({
    type: "FEATURELENS_GENERATE_REPORT",
    story: currentStory,
  });

  if (!response?.ok) {
    showStatus(response?.error || "Report generation failed.", true);
  } else {
    hideStatus();
    renderReport(response.report);
  }
  elements.generateButton.disabled = false;
}

async function copyReport() {
  if (!window.featureLensReportText) return;
  await navigator.clipboard.writeText(window.featureLensReportText);
  elements.copyButton.textContent = "Copied";
  setTimeout(() => { elements.copyButton.textContent = "Copy report"; }, 1200);
}

async function downloadPDF() {
  if (!currentStory || !window.featureLensReport) return;

  try {
    await chrome.storage.session.set({
      featureLensPrintReport: {
        story: currentStory,
        report: window.featureLensReport,
        generatedAt: new Date().toISOString(),
      },
    });
    await chrome.tabs.create({ url: chrome.runtime.getURL("report.html") });
  } catch (error) {
    showStatus(error.message || "Could not open the PDF export.", true);
  }
}

elements.settingsButton.addEventListener("click", () => {
  elements.setupPanel.classList.toggle("hidden");
});
elements.closeSettingsButton.addEventListener("click", () => {
  elements.setupPanel.classList.add("hidden");
});
elements.saveSettingsButton.addEventListener("click", saveSettings);
elements.generateButton.addEventListener("click", generateReport);
elements.copyButton.addEventListener("click", copyReport);
elements.downloadPdfButton.addEventListener("click", downloadPDF);

loadSettings();
readStory();