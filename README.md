## AI Summarizer

AI-powered Chrome extension to turn selected webpage text into clear, structured notes. Supports Groq Llama 4 and Google Gemini.

### Features
- **Right-click summarization**: Select text → right-click → “Summarize with Groq/Gemini”.
- **Popup UI**: View the latest summary, browse history, and manage groups.
- **Groups**: Organize summaries into groups and export a group as Markdown.
- **Keyboard shortcut**: Open the popup with Ctrl+Shift+S (Cmd+Shift+S on macOS).
- **Local storage**: API keys and history are stored locally in Chrome storage.

### Requirements
- Chromium-based browser (Chrome, Edge) with Manifest V3 support.
- An API key for one of:
  - **Groq** (Llama 4): get a key from `https://console.groq.com/keys`
  - **Google Gemini**: get a key from `https://aistudio.google.com/app/apikey`

### Install (Load Unpacked)
1. Clone or download this repository.
2. Open Chrome and go to `chrome://extensions`.
3. Enable “Developer mode” (top-right).
4. Click “Load unpacked” and select the project folder `grok-summarizer`.

That’s it. You should see “AI Summarizer” appear in your extensions list with the action icon in the toolbar.

### Configure API Keys
1. Click the extension action icon, then the gear button (or right-click the icon → Options), or go to `chrome://extensions` → AI Summarizer → Extension options.
2. In the Settings page (`options.html`):
   - Choose the **AI Model**: Groq (Llama 4) or Google Gemini.
   - Enter your API key for the chosen provider.
   - Click **Save Settings**.

Notes:
- Only the selected model’s key is required.
- Keys are saved in `chrome.storage.local` and used only for API requests from the extension.

### How to Use
- **From any webpage**:
  1. Select the text you want summarized.
  2. Right-click and choose “Summarize with Groq” (or “Summarize with Google Gemini” depending on the selected model).
  3. A desktop notification will confirm success or show an error if something went wrong.

- **From the popup** (click the toolbar icon):
  - **Summary tab**: Shows the most recent summary. You can assign it to a group or open it in a new tab view (`summary-view.html`).
  - **History tab**: Browse previous summaries, click one to view. You can clear the entire history.
  - **Groups tab**: See your groups with item counts, mark a group as default, and export any group to a Markdown file.

### Keyboard Shortcut
- Default: **Ctrl+Shift+S** (Windows/Linux) or **Cmd+Shift+S** (macOS) to open the popup.
- You can customize shortcuts at `chrome://extensions/shortcuts`.

### Files and Structure
- `manifest.json`: Chrome MV3 manifest, permissions, background service worker, and action.
- `background.js`: Handles context menu, API calls (Groq/Gemini), notifications, and history.
- `popup.html`, `popup.js`, `popup.css`: Popup UI (Summary/History/Groups tabs).
- `options.html`, `options.js`, `options.css`: Settings page to select model and set API keys.
- `groups.html`, `groups.js`, `groups.css`, `groups-ui.js`: Group management UI and logic.
- `summary-view.html`, `summary-view.js`, `summary-view.css`: Full-page view for a single summary.
- `lib/marked.min.js`: Markdown renderer used in the popup.
- `icons/*`: Extension icons.

### Permissions (Why they’re needed)
- `contextMenus`: Add the “Summarize with ...” right-click action on selected text.
- `storage`: Store API keys, summaries history, groups, and defaults locally.
- `notifications`: Show completion/error notifications after summarization.
- `tabs`: Open `summary-view.html` or `groups.html` in new tabs.

### Development
- No build step required; this is a plain MV3 project (ES Modules). Load as unpacked.
- Main entry points:
  - Service worker: `background.js`
  - Popup: `popup.html` → `popup.js`
  - Options: `options.html` → `options.js`
  - Groups UI: `groups.html` → `groups-ui.js`
- Web-accessible resources are declared in `manifest.json` for `summary-view.*` and `groups.*` pages.

#### Switching Models
- The selected model (`apiModel`) determines which endpoint is used:
  - **Groq**: `https://api.groq.com/openai/v1/chat/completions` with model `meta-llama/llama-4-scout-17b-16e-instruct`.
  - **Gemini**: `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent`.

### Troubleshooting
- **“Groq/Gemini API key not set”**: Open Options and save a valid key for the selected model.
- **Network error / CORS**: Check internet connectivity; retry. If persistent, ensure the key is valid and you have API access.
- **Nothing happens on right-click**: Make sure text is selected; reinstall or toggle the extension if needed.
- **Keyboard shortcut doesn’t work**: Verify at `chrome://extensions/shortcuts` and that the extension is enabled.
- **History empty**: Summaries are capped to the most recent items; clearing history removes all stored summaries.

### Privacy
- API keys and summaries are stored locally in `chrome.storage.local`.
- The extension only sends your selected text to the chosen model’s API to generate the summary.

### License
MIT — see the `LICENSE` file for details.


