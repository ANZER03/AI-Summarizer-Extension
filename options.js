// options.js (ES Module)

// DOM Elements
const modelSelect = document.getElementById('model-select');
const groqSettings = document.getElementById('groq-settings');
const geminiSettings = document.getElementById('gemini-settings');
const groqApiKeyInput = document.getElementById('groq-api-key');
const geminiApiKeyInput = document.getElementById('gemini-api-key');
const saveBtn = document.getElementById('save-btn');
const statusDiv = document.getElementById('status');

// Toggle settings visibility based on selected model
modelSelect.addEventListener('change', () => {
  if (modelSelect.value === 'groq') {
    groqSettings.classList.remove('hidden');
    geminiSettings.classList.add('hidden');
  } else if (modelSelect.value === 'gemini') {
    groqSettings.classList.add('hidden');
    geminiSettings.classList.remove('hidden');
  }
});

// Load saved settings on page load
document.addEventListener('DOMContentLoaded', async () => {
  try {
    const result = await chrome.storage.local.get(['apiModel', 'groqApiKey', 'geminiApiKey']);

    // Set model selection
    if (result.apiModel) {
      modelSelect.value = result.apiModel;
      // Trigger change event to show/hide appropriate settings
      modelSelect.dispatchEvent(new Event('change'));
    }

    // Set API keys
    if (result.groqApiKey) {
      groqApiKeyInput.value = result.groqApiKey;
    }

    if (result.geminiApiKey) {
      geminiApiKeyInput.value = result.geminiApiKey;
    }
  } catch (error) {
    console.error("Error loading settings:", error);
    showStatus(`Error loading settings: ${error.message}`, true);
  }
});

// Save settings on button click
saveBtn.addEventListener('click', async () => {
  const selectedModel = modelSelect.value;
  const groqApiKey = groqApiKeyInput.value.trim();
  const geminiApiKey = geminiApiKeyInput.value.trim();

  // Validate required fields based on selected model
  if (selectedModel === 'groq' && !groqApiKey) {
    showStatus("Groq API Key cannot be empty.", true);
    return;
  } else if (selectedModel === 'gemini' && !geminiApiKey) {
    showStatus("Google Gemini API Key cannot be empty.", true);
    return;
  }

  try {
    // Save all settings
    await chrome.storage.local.set({
      apiModel: selectedModel,
      groqApiKey: groqApiKey,
      geminiApiKey: geminiApiKey
    });

    showStatus("Settings saved successfully!", false);
  } catch (error) {
    console.error("Error saving settings:", error);
    showStatus(`Error saving settings: ${error.message}`, true);
  }
});

function showStatus(message, isError = false) {
    statusDiv.textContent = message;
    statusDiv.className = isError ? 'status-error' : 'status-success';
    // Automatically clear status after a few seconds
    setTimeout(() => {
        statusDiv.textContent = '';
        statusDiv.className = '';
    }, 3000);
}