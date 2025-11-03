// background.js (ES Module)

// API URLs and Models
const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "meta-llama/llama-4-scout-17b-16e-instruct"; // Using the more advanced Llama 4 model
const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent";
const MAX_HISTORY_ITEMS = 20;

// Import the groups functionality
import { getDefaultGroup } from './groups.js';

// --- Prompt Template ---
function createEfficientNotesPrompt(text) {
  return `**Role:** You are an expert AI assistant skilled at analyzing text, extracting key information, and synthesizing it into clear, concise, and well-structured notes suitable for learning, review, and understanding.

**Goal:** Convert the provided text into effective notes. Your primary task is to identify and organize the most important concepts, definitions, arguments, steps, examples, and conclusions.

**Instructions:**

1.  **Analyze the Input Text:** Carefully read and understand the provided text below. Pay attention to its structure, main points, supporting details, and overall purpose.
2.  **Assess Text Size and Complexity:** Evaluate the length and density of the information presented in the text.
3.  **Adapt Note-Taking Strategy (Crucial):** Based on your assessment in step 2, adjust the format and level of detail in your notes:
    *   **For SHORT Texts (e.g., a few paragraphs, a single concept):** Generate concise bullet points highlighting the absolute key takeaways, definitions, or main arguments. A brief summary might also be appropriate.
    *   **For MEDIUM Texts (e.g., a blog post, a course subsection, a detailed explanation):** Create structured bullet points, potentially grouped under subheadings derived from the text. Include key definitions, important steps/processes, core arguments, and significant examples. Use bolding for key terms.
    *   **For LONG Texts (e.g., a full article, a chapter section, extensive documentation):** Generate a more hierarchical outline format (e.g., nested bullet points). Summarize major sections or themes. Extract crucial definitions, principles, commands (if applicable), pros/cons, key figures/data, and relevant examples. Consider adding brief section summaries within the notes.
4.  **Formatting:**
    *   Use Markdown for formatting (bullet points \`*\` or \`-\`, bolding \`**key term**\`, italics \`*emphasis*\`, code blocks \`\`\` \`code\` \`\`\` if applicable).
    *   Prioritize clarity, conciseness, and logical flow.
    *   Ensure the notes accurately reflect the source text's meaning.
    *   Avoid verbatim copying; paraphrase and synthesize where appropriate, but retain critical terminology.
5.  **Output:** Generate the notes based on the analysis and adaptation described above.

**Text to Convert:**

\`\`\`
${text}
\`\`\``;
}

// --- API Call Logic ---
async function getSummary(text) {
  if (!text || text.trim().length === 0) {
    throw new Error("No text selected or text is empty.");
  }

  // Get the selected model and API key
  const { apiModel, groqApiKey, geminiApiKey } = await chrome.storage.local.get(['apiModel', 'groqApiKey', 'geminiApiKey']);

  // Default to Groq if no model is selected
  const model = apiModel || 'groq';

  if (model === 'groq') {
    if (!groqApiKey) {
      throw new Error("Groq API key not set. Please configure it in the extension options.");
    }
    return await getGroqSummary(text, groqApiKey);
  } else if (model === 'gemini') {
    if (!geminiApiKey) {
      throw new Error("Google Gemini API key not set. Please configure it in the extension options.");
    }
    return await getGeminiSummary(text, geminiApiKey);
  } else {
    throw new Error(`Unknown model: ${model}`);
  }
}

// Get summary from Groq API
async function getGroqSummary(text, apiKey) {
  const prompt = createEfficientNotesPrompt(text);

  try {
    console.log("Sending request to Groq API...");
    const response = await fetch(GROQ_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        messages: [{ role: "user", content: prompt }],
        model: GROQ_MODEL,
        temperature: 1, // Higher temperature for more creative summaries
        max_completion_tokens: 8192, // Increased token limit for more comprehensive summaries
        top_p: 1,
        stream: false, // Keep it simple for now, non-streamed
        stop: null,
      }),
    });

    console.log("Received response status:", response.status);

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({})); // Try to parse error
      console.error("Groq API Error:", errorBody);
      throw new Error(`API Error: ${response.status} ${response.statusText}. ${errorBody.error?.message || ''}`);
    }

    const data = await response.json();
    console.log("Groq API Response Data:", data);

    if (data.choices && data.choices.length > 0 && data.choices[0].message?.content) {
      return data.choices[0].message.content.trim();
    } else {
      console.error("Invalid response structure:", data);
      throw new Error("Failed to get summary from Groq API response.");
    }
  } catch (error) {
    console.error("Error during Groq API call:", error);
    // Re-throw specific types of errors or generic ones
    if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
       throw new Error("Network error. Unable to reach Groq API. Check connection or potential CORS issues.");
    }
    throw error; // Re-throw other errors (like the ones created above)
  }
}

// Get summary from Google Gemini API
async function getGeminiSummary(text, apiKey) {
  const prompt = createEfficientNotesPrompt(text);

  try {
    console.log("Sending request to Google Gemini API...");

    // Construct the URL with the API key
    const url = `${GEMINI_API_URL}?key=${apiKey}`;

    // Prepare the request body according to Gemini API format
    const requestBody = {
      contents: [
        {
          role: "user",
          parts: [
            {
              text: prompt
            }
          ]
        }
      ],
      generationConfig: {
        responseMimeType: "text/plain"
      }
    };

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(requestBody)
    });

    console.log("Received response status:", response.status);

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({})); // Try to parse error
      console.error("Google Gemini API Error:", errorBody);
      throw new Error(`API Error: ${response.status} ${response.statusText}. ${errorBody.error?.message || ''}`);
    }

    const data = await response.json();
    console.log("Google Gemini API Response Data:", data);

    // Extract the content from Gemini response
    if (data.candidates && data.candidates.length > 0 && data.candidates[0].content?.parts) {
      const parts = data.candidates[0].content.parts;
      if (parts.length > 0 && parts[0].text) {
        return parts[0].text.trim();
      }
    }

    console.error("Invalid response structure:", data);
    throw new Error("Failed to get summary from Google Gemini API response.");
  } catch (error) {
    console.error("Error during Google Gemini API call:", error);
    // Re-throw specific types of errors or generic ones
    if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
       throw new Error("Network error. Unable to reach Google Gemini API. Check connection or potential CORS issues.");
    }
    throw error; // Re-throw other errors (like the ones created above)
  }
}

// --- History Management ---
async function getHistory() {
  const result = await chrome.storage.local.get(['summaryHistory']);
  let history = result.summaryHistory || [];

  // Check if any history items are missing titles and add them
  let needsUpdate = false;
  history = history.map(item => {
    if (!item.title && item.summary) {
      needsUpdate = true;
      // Extract title from the first line of the summary
      const firstLine = item.summary.split('\n')[0];
      // Remove markdown formatting like #, *, etc.
      const title = firstLine.replace(/^[#\s*_-]+|[*_]+$|[\s*_-]+$/g, '').trim();
      return {
        ...item,
        title: title || 'Untitled Summary'
      };
    }
    return item;
  });

  // If we added titles to any items, update the storage
  if (needsUpdate) {
    await chrome.storage.local.set({ summaryHistory: history });
    console.log("Updated history items with missing titles");
  }

  return history;
}

async function addToHistory(originalText, summary) {
  const history = await getHistory();

  // Get default group if set
  const defaultGroupId = await getDefaultGroup();

  // Extract title from the first line of the summary
  let title = '';
  if (summary) {
    // Get the first line and clean it up
    const firstLine = summary.split('\n')[0];
    // Remove markdown formatting like #, *, etc.
    title = firstLine.replace(/^[#\s*_-]+|[*_]+$|[\s*_-]+$/g, '').trim();
    // Limit title length
    if (title.length > 100) {
      title = title.substring(0, 97) + '...';
    }
  }

  // Create new entry with default group if available
  const newEntry = {
    originalText: originalText.substring(0, 500) + (originalText.length > 500 ? '...' : ''), // Store snippet
    summary: summary,
    title: title || 'Untitled Summary', // Use extracted title or default
    timestamp: new Date().toISOString(),
  };

  // Add group ID if a default is set
  if (defaultGroupId) {
    newEntry.groupId = defaultGroupId;
  }

  // Add new entry to the beginning and limit history size
  const updatedHistory = [newEntry, ...history].slice(0, MAX_HISTORY_ITEMS);

  await chrome.storage.local.set({ summaryHistory: updatedHistory });
  console.log("History updated.");

  // Optionally notify popup if open
  chrome.runtime.sendMessage({ type: "HISTORY_UPDATED" }).catch(e => console.log("Popup likely closed, ignoring:", e.message));

  return newEntry; // Return the entry that was just added
}

// --- Context Menu Setup ---
chrome.runtime.onInstalled.addListener(async () => {
  // Get the selected model or default to Groq
  const { apiModel } = await chrome.storage.local.get(['apiModel']);
  const model = apiModel || 'groq';

  // Set the context menu title based on the selected model
  const menuTitle = model === 'gemini' ? "Summarize with Google Gemini" : "Summarize with Groq";

  chrome.contextMenus.create({
    id: "summarize-with-grok",
    title: menuTitle,
    contexts: ["selection"], // Show only when text is selected
  });
  console.log("Context menu created.");

  // Listen for changes to the model selection
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.apiModel) {
      const newModel = changes.apiModel.newValue;
      const newMenuTitle = newModel === 'gemini' ? "Summarize with Google Gemini" : "Summarize with Groq";

      // Update the context menu title
      chrome.contextMenus.update("summarize-with-grok", { title: newMenuTitle });
      console.log(`Context menu updated to: ${newMenuTitle}`);
    }
  });
});

// --- Context Menu Click Handler ---
chrome.contextMenus.onClicked.addListener(async (info) => {
  if (info.menuItemId === "summarize-with-grok" && info.selectionText) {
    const selectedText = info.selectionText;
    console.log("Selected text:", selectedText.substring(0,100) + "..."); // Log snippet

    // Notify popup that summarization started
    console.log("Sending SUMMARIZATION_STARTING message to popup");
    chrome.runtime.sendMessage({ type: "SUMMARIZATION_STARTING" }).catch(e => console.log("Popup closed:", e.message));


    try {
      const summary = await getSummary(selectedText);
      const savedEntry = await addToHistory(selectedText, summary);

      // Store the latest summary separately for quick popup access
      await chrome.storage.local.set({ latestSummary: savedEntry });

      // Notify popup with the result
      chrome.runtime.sendMessage({ type: "SUMMARIZATION_COMPLETE", payload: savedEntry }).catch(e => console.log("Popup closed:", e.message));

      // Show a success notification
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon48.png',
        title: 'Grok Summarizer',
        message: 'Summary generated successfully!',
        priority: 2
      });

    } catch (error) {
      console.error("Summarization failed:", error);
       // Notify popup of the error
      chrome.runtime.sendMessage({ type: "SUMMARIZATION_ERROR", payload: error.message }).catch(e => console.log("Popup closed:", e.message));

      // Show an error notification
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon48.png',
        title: 'Grok Summarizer Error',
        message: error.message || "An unknown error occurred.",
        priority: 2
      });
    }
  }
});

// --- Message Listener (for requests from popup) ---
chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  if (request.type === "GET_LATEST_SUMMARY") {
    chrome.storage.local.get(['latestSummary'])
      .then(result => {
        let latestSummary = result.latestSummary;

        // Add title if missing
        if (latestSummary && !latestSummary.title && latestSummary.summary) {
          // Extract title from the first line of the summary
          const firstLine = latestSummary.summary.split('\n')[0];
          // Remove markdown formatting like #, *, etc.
          const title = firstLine.replace(/^[#\s*_-]+|[*_]+$|[\s*_-]+$/g, '').trim();

          latestSummary = {
            ...latestSummary,
            title: title || 'Untitled Summary'
          };

          // Update storage with the title
          chrome.storage.local.set({ latestSummary });
        }

        sendResponse({ payload: latestSummary });
      })
      .catch(error => sendResponse({ error: error.message }));
    return true; // Indicates asynchronous response
  } else if (request.type === "GET_HISTORY") {
    getHistory()
      .then(history => sendResponse({ payload: history }))
      .catch(error => sendResponse({ error: error.message }));
    return true; // Indicates asynchronous response
  } else if (request.type === "CLEAR_HISTORY") {
     chrome.storage.local.remove(['summaryHistory', 'latestSummary'])
       .then(() => {
           sendResponse({ success: true });
           // Notify popup
           chrome.runtime.sendMessage({ type: "HISTORY_UPDATED" }).catch(e => console.log("Popup closed:", e.message));
       })
       .catch(error => sendResponse({ error: error.message }));
     return true; // Indicates asynchronous response
  } else if (request.type === "GET_SUMMARY_BY_ID") {
    // Get summary by ID (timestamp)
    const summaryId = request.payload?.id;
    if (!summaryId) {
      sendResponse({ error: "No summary ID provided" });
      return true;
    }

    getHistory()
      .then(history => {
        const summary = history.find(item => item.timestamp === summaryId);
        if (summary) {
          sendResponse({ payload: summary });
        } else {
          sendResponse({ error: "Summary not found" });
        }
      })
      .catch(error => sendResponse({ error: error.message }));
    return true;
  } else if (request.type === "GET_SUMMARIES_BY_GROUP") {
    // Get summaries by group ID
    const groupId = request.payload?.groupId;
    if (!groupId) {
      sendResponse({ error: "No group ID provided" });
      return true;
    }

    getHistory()
      .then(history => {
        const summaries = history.filter(item => item.groupId === groupId);
        sendResponse({ payload: summaries });
      })
      .catch(error => sendResponse({ error: error.message }));
    return true;
  } else if (request.type === "ASSIGN_SUMMARY_TO_GROUP") {
    // Assign a summary to a group
    const { summaryId, groupId } = request.payload || {};
    if (!summaryId) {
      sendResponse({ error: "No summary ID provided" });
      return true;
    }

    getHistory()
      .then(history => {
        const summaryIndex = history.findIndex(item => item.timestamp === summaryId);
        if (summaryIndex === -1) {
          sendResponse({ error: "Summary not found" });
          return;
        }

        const updatedHistory = [...history];

        if (groupId) {
          // Assign to group
          updatedHistory[summaryIndex] = {
            ...updatedHistory[summaryIndex],
            groupId
          };
        } else {
          // Remove from group
          const { groupId, ...rest } = updatedHistory[summaryIndex];
          updatedHistory[summaryIndex] = rest;
        }

        chrome.storage.local.set({ summaryHistory: updatedHistory })
          .then(() => {
            // If this is the latest summary, update that too
            chrome.storage.local.get(['latestSummary'])
              .then(result => {
                if (result.latestSummary && result.latestSummary.timestamp === summaryId) {
                  if (groupId) {
                    chrome.storage.local.set({
                      latestSummary: {
                        ...result.latestSummary,
                        groupId
                      }
                    });
                  } else {
                    const { groupId, ...rest } = result.latestSummary;
                    chrome.storage.local.set({ latestSummary: rest });
                  }
                }
                sendResponse({ success: true, payload: updatedHistory[summaryIndex] });
                // Notify popup
                chrome.runtime.sendMessage({ type: "HISTORY_UPDATED" }).catch(e => console.log("Popup closed:", e.message));
              });
          })
          .catch(error => sendResponse({ error: error.message }));
      })
      .catch(error => sendResponse({ error: error.message }));
    return true;
  }
  // Add more message handlers if needed
});

console.log("Grok Summarizer background script loaded.");