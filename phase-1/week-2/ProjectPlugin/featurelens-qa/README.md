# FeatureLens QA

FeatureLens QA is a Chrome Manifest V3 extension that reads a Jira or Azure DevOps work item and generates an ICEPOT QA report using Groq's OpenAI-compatible chat completions API.

## Load in Chrome

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Choose **Load unpacked**.
4. Select this project folder.
5. Open a Jira or Azure DevOps user story.
6. Open the FeatureLens popup and select the gear icon.
7. Enter your Groq API key and save. The Groq endpoint and model are prefilled.
8. Select **Generate ICEPOT report**.
9. Select **Download as PDF**, then choose **Save as PDF** in the browser's print dialog.

## Project structure

```text
featurelens-qa/
├── manifest.json
├── popup.html
├── styles.css
├── popup.js
├── content.js
├── background.js
├── llm.js
├── prompt.js
├── report.html
├── report.js
└── report.css
```

## LLM configuration

The default endpoint is `https://api.groq.com/openai/v1/chat/completions` and the default model is `openai/gpt-oss-120b`. You can create a Groq API key at [console.groq.com/keys](https://console.groq.com/keys). The endpoint must accept an OpenAI-compatible `/chat/completions` payload and return a `choices[0].message.content` JSON string.

Settings are stored with `chrome.storage.local`. The API key is stored on the local browser profile and is not included in report text.
