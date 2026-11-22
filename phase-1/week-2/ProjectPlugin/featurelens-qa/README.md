# FeatureLens QA

FeatureLens QA is a Chrome extension that turns Jira and Azure DevOps work items into structured, actionable QA reports. It reads the work item's title, description, and acceptance criteria from the open page, then asks a configurable LLM API to create an ICEPOT report.

## Features

- Reads work item details from Jira and Azure DevOps pages.
- Shows whether the description and acceptance criteria were found before you generate a report.
- Generates an ICEPOT report with:
  - **Intent** — a concise statement of what the story is trying to accomplish.
  - **Context** — relevant details and assumptions.
  - **ELI15** — a simple explanation of the feature.
  - **Potential Risks** — story-specific risks and mitigations.
  - **Observability** — suggested metrics, logs, traces, alerts, or dashboards.
  - **Test Design** — test strategy, positive and negative cases, edge cases, and automation recommendations.
- Lets you copy the report as Markdown or open a print-friendly version to save as a PDF.
- Supports configurable API endpoints, API keys, and model names for OpenAI-compatible chat-completions APIs.

## Install in Chrome

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode**.
4. Select **Load unpacked**.
5. Select the `featurelens-qa` folder containing `manifest.json`.
6. Pin FeatureLens QA to the toolbar if you want quick access.

## Configure the LLM

1. Open a Jira or Azure DevOps work item in a supported Chrome tab.
2. Select the FeatureLens QA toolbar icon.
3. Select the gear icon to open **LLM settings**.
4. Enter an API endpoint, API key, and model name, then select **Save settings**.

The default endpoint is `https://api.groq.com/openai/v1/chat/completions`, and the default model is `openai/gpt-oss-120b`. You can create a Groq API key at [console.groq.com/keys](https://console.groq.com/keys). The endpoint and model can be changed to another service that accepts an OpenAI-compatible `/chat/completions` request and returns its response text in `choices[0].message.content`.

## Generate and export a report

1. Navigate to a Jira or Azure DevOps work item. Supported hosts include `*.atlassian.net`, `*.jira.com`, `dev.azure.com`, and `*.visualstudio.com`.
2. Open FeatureLens QA. The popup displays the detected work item title and whether a description and acceptance criteria were found.
3. If any expected details are missing, check the work item page and its fields. FeatureLens can only base its report on details it can read from the page.
4. Select **Generate ICEPOT report**. The report appears in the popup.
5. Select **Copy report** to copy it as Markdown, or select **Download as PDF** to open the print-friendly report page.
6. In Chrome's print dialog, choose **Save as PDF** to save a PDF.

## Data and privacy

The API key and LLM settings are stored in Chrome's local extension storage on your browser profile. When you generate a report, the work item's title, description, acceptance criteria, platform, and URL are sent to the configured API endpoint to produce the report. Do not use the extension with work items you are not permitted to share with that provider.

## Troubleshooting

- **Unsupported page:** Open a work item on one of the supported Jira or Azure DevOps hosts.
- **Story title not found:** Reload the work item page and open the FeatureLens popup again. The extension needs a readable title on the page.
- **Description or acceptance criteria not found:** Check that those fields are visible and populated on the work item. The report will note missing information rather than infer requirements.
- **API key required or request failed:** Reopen LLM settings and verify the API key, endpoint, model name, and provider access. The endpoint must support the OpenAI-compatible chat-completions format.
- **Invalid JSON response:** Try generating the report again, or use a model that follows the requested JSON response format.
- **PDF export:** Use the browser print dialog's **Save as PDF** destination.

## Project structure

```text
featurelens-qa/
├── manifest.json   # Chrome extension metadata and permissions
├── popup.html      # Extension popup and settings UI
├── styles.css      # Popup styles
├── popup.js        # Work item detection, report display, copy, and export
├── content.js      # Jira and Azure DevOps page data extraction
├── background.js   # LLM request and response handling
├── llm.js          # OpenAI-compatible API client
├── prompt.js       # ICEPOT report instructions and output structure
├── report.html     # Print-friendly report page
├── report.js       # Report rendering and print action
└── report.css      # Print report styles
```
