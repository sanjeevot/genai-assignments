const message = document.querySelector("#message");
const article = document.querySelector("#report");
const printButton = document.querySelector("#printButton");

function addTextElement(parent, tagName, text, className = "") {
  const element = document.createElement(tagName);
  element.textContent = text;
  if (className) element.className = className;
  parent.append(element);
  return element;
}

function renderItems(parent, value) {
  const items = Array.isArray(value) ? value : value ? [value] : [];
  if (items.length === 0) {
    addTextElement(parent, "p", "Not specified.");
    return;
  }

  const list = document.createElement("ul");
  for (const item of items) {
    addTextElement(list, "li", String(item));
  }
  parent.append(list);
}

function addSection(parent, title, value) {
  addTextElement(parent, "h2", title);
  if (Array.isArray(value) || typeof value !== "string") {
    renderItems(parent, value);
  } else {
    addTextElement(parent, "p", value || "Not specified.");
  }
}

function renderReport(payload) {
  const { story, report, generatedAt } = payload;
  if (!story || !report || typeof report !== "object") {
    throw new Error("The saved report data is incomplete.");
  }

  const title = story.title || "Untitled work item";
  document.title = `FeatureLens QA - ${title}`;
  addTextElement(article, "p", "ICEPOT QA REPORT", "report-eyebrow");
  addTextElement(article, "h1", title);
  addTextElement(
    article,
    "p",
    `${story.platform || "Work item"} · Generated ${new Date(generatedAt).toLocaleString()}`,
    "report-meta",
  );
  if (story.url) addTextElement(article, "p", story.url, "report-meta");

  addSection(article, "Intent", report.Intent);
  addSection(article, "Context", report.Context);
  addSection(article, "ELI15", report.ELI15);
  addSection(article, "Potential Risks", report["Potential Risks"]);
  addSection(article, "Observability", report.Observability);

  const testDesign = report["Test Design"] && typeof report["Test Design"] === "object"
    ? report["Test Design"]
    : {};
  addTextElement(article, "h2", "Test Design");
  for (const [heading, value] of Object.entries(testDesign)) {
    addTextElement(article, "h3", heading);
    renderItems(article, value);
  }

  message.classList.add("hidden");
  article.classList.remove("hidden");
  printButton.disabled = false;
}

async function loadReport() {
  const stored = await chrome.storage.session.get("featureLensPrintReport");
  await chrome.storage.session.remove("featureLensPrintReport");
  if (!stored.featureLensPrintReport) {
    throw new Error("No report is available to export. Generate a report and try again.");
  }
  renderReport(stored.featureLensPrintReport);
}

printButton.addEventListener("click", () => window.print());
loadReport().catch((error) => {
  message.textContent = error.message || "Could not load the report.";
});
