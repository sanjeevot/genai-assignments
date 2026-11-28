import { generateLLMReport } from "./llm.js";
import { buildICEPOTPrompt } from "./prompt.js";

const DEFAULT_SETTINGS = {
  endpoint: "https://api.groq.com/openai/v1/chat/completions",
  apiKey: "",
  model: "openai/gpt-oss-120b",
};

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "FEATURELENS_GENERATE_REPORT") return;

  (async () => {
    try {
      const settings = await chrome.storage.local.get(DEFAULT_SETTINGS);
      const prompt = buildICEPOTPrompt(message.story);
      const content = await generateLLMReport({
        endpoint: settings.endpoint || DEFAULT_SETTINGS.endpoint,
        apiKey: settings.apiKey,
        model: settings.model || DEFAULT_SETTINGS.model,
        prompt,
      });

      let report;
      try {
        report = JSON.parse(content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, ""));
      } catch {
        throw new Error("The LLM returned invalid JSON. Try the request again.");
      }

      sendResponse({ ok: true, report });
    } catch (error) {
      sendResponse({ ok: false, error: error.message || String(error) });
    }
  })();

  return true;
});