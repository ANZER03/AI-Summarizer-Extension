// popup.js - Modern implementation

/**
 * Grok Summarizer Popup
 * A clean, modern interface for the Grok Summarizer extension
 */

// Import the groups functionality
import { getGroups, assignSummaryToGroup, getSummariesByGroup, setDefaultGroup, getDefaultGroup } from './groups.js';

class GrokSummarizerUI {
    constructor() {
        // DOM Elements
        this.summaryPanel = document.getElementById('summary-panel');
        this.historyPanel = document.getElementById('history-panel');
        this.groupsPanel = document.getElementById('groups-panel');
        this.summaryContent = document.getElementById('summary-content');
        this.historyList = document.getElementById('history-list');
        this.groupsList = document.getElementById('groups-list');
        this.loader = document.getElementById('loader');
        this.errorMessage = document.getElementById('error-message');
        this.tabSummary = document.getElementById('tab-summary');
        this.tabHistory = document.getElementById('tab-history');
        this.tabGroups = document.getElementById('tab-groups');
        this.clearHistoryBtn = document.getElementById('clear-history-btn');
        this.manageGroupsBtn = document.getElementById('manage-groups-btn');
        this.optionsBtn = document.getElementById('options-btn');

        // Bind event handlers
        this.bindEvents();

        // Initialize the UI
        this.init();
    }

    /**
     * Initialize the UI
     */
    async init() {
        try {
            // Show loader while loading data
            this.showLoader();

            // Load latest summary
            const summaryResponse = await chrome.runtime.sendMessage({ type: "GET_LATEST_SUMMARY" });
            if (summaryResponse?.payload) {
                this.displaySummary(summaryResponse.payload);
            }

            // Load history
            const historyResponse = await chrome.runtime.sendMessage({ type: "GET_HISTORY" });
            if (historyResponse?.error) {
                throw new Error(historyResponse.error);
            } else {
                this.displayHistory(historyResponse.payload || []);
            }

            // Hide loader
            this.hideLoader();
        } catch (error) {
            console.error("Error initializing popup:", error);
            this.hideLoader();
            this.showError(error.message);
        }
    }

    /**
     * Bind all event listeners
     */
    bindEvents() {
        // Tab switching
        this.tabSummary.addEventListener('click', () => this.switchTab('summary'));
        this.tabHistory.addEventListener('click', () => this.switchTab('history'));
        this.tabGroups.addEventListener('click', () => this.switchTab('groups'));

        // Options button
        this.optionsBtn.addEventListener('click', () => chrome.runtime.openOptionsPage());

        // Clear history button
        this.clearHistoryBtn.addEventListener('click', () => this.clearHistory());

        // Manage groups button
        this.manageGroupsBtn.addEventListener('click', () => this.openGroupsManager());

        // Listen for messages from background script
        chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
            this.handleBackgroundMessage(request);
        });
    }

    /**
     * Switch between tabs
     */
    switchTab(tabName) {
        // Remove active class from all tabs and panels
        this.tabSummary.classList.remove('active');
        this.tabHistory.classList.remove('active');
        this.tabGroups.classList.remove('active');
        this.summaryPanel.classList.remove('active');
        this.historyPanel.classList.remove('active');
        this.groupsPanel.classList.remove('active');

        // Add active class to selected tab and panel
        if (tabName === 'summary') {
            this.tabSummary.classList.add('active');
            this.summaryPanel.classList.add('active');
        } else if (tabName === 'history') {
            this.tabHistory.classList.add('active');
            this.historyPanel.classList.add('active');
        } else if (tabName === 'groups') {
            this.tabGroups.classList.add('active');
            this.groupsPanel.classList.add('active');
            this.loadGroups(); // Load groups when switching to groups tab
        }
    }

    /**
     * Display a summary in the summary panel
     */
    async displaySummary(summaryEntry) {
        if (summaryEntry && summaryEntry.summary) {
            // Remove any empty state
            this.summaryContent.innerHTML = '';

            // Create summary container
            const summaryContainer = document.createElement('div');
            summaryContainer.className = 'summary-container';

            // Create and append the markdown content
            const contentDiv = document.createElement('div');
            contentDiv.className = 'summary-text';
            contentDiv.innerHTML = this.renderMarkdown(summaryEntry.summary);
            summaryContainer.appendChild(contentDiv);

            // Add group selector
            const groupSelectorDiv = document.createElement('div');
            groupSelectorDiv.className = 'group-selector';

            const groupLabel = document.createElement('label');
            groupLabel.textContent = 'Assign to Group:';
            groupLabel.setAttribute('for', 'group-select');
            groupSelectorDiv.appendChild(groupLabel);

            const groupSelect = document.createElement('select');
            groupSelect.id = 'group-select';

            // Add default option
            const defaultOption = document.createElement('option');
            defaultOption.value = '';
            defaultOption.textContent = 'None';
            groupSelect.appendChild(defaultOption);

            // Get groups and add them to the select
            const groups = await getGroups();
            groups.forEach(group => {
                const option = document.createElement('option');
                option.value = group.id;
                option.textContent = group.name;
                // If summary is already assigned to this group, select it
                if (summaryEntry.groupId === group.id) {
                    option.selected = true;
                }
                groupSelect.appendChild(option);
            });

            // Add change event listener
            groupSelect.addEventListener('change', async (e) => {
                const groupId = e.target.value || null;
                try {
                    // Assign summary to the selected group
                    await assignSummaryToGroup(summaryEntry.timestamp, groupId);

                    // Update the current summary entry with the new group
                    summaryEntry.groupId = groupId;

                    // Automatically set this group as the default for future summaries
                    if (groupId) {
                        await setDefaultGroup(groupId);
                        this.showStatus(`Summary assigned to "${groupSelect.options[groupSelect.selectedIndex].text}" group. This group will be used for future summaries.`);
                    } else {
                        // If "None" is selected, don't change the default group
                        this.showStatus('Summary removed from group');
                    }

                    // Refresh the groups tab if it's loaded
                    if (this.tabGroups.classList.contains('active')) {
                        await this.loadGroups();
                    }
                } catch (error) {
                    console.error('Error assigning summary to group:', error);
                    this.showError(error.message);
                }
            });

            groupSelectorDiv.appendChild(groupSelect);
            summaryContainer.appendChild(groupSelectorDiv);

            // Add action buttons
            const actionsDiv = document.createElement('div');
            actionsDiv.className = 'summary-actions';

            // Create 'View in New Tab' button
            const viewInTabBtn = document.createElement('button');
            viewInTabBtn.className = 'view-in-tab-btn';
            viewInTabBtn.innerHTML = `
                <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"/></svg>
                View in New Tab
            `;
            viewInTabBtn.addEventListener('click', () => {
                this.openInNewTab(summaryEntry);
            });
            actionsDiv.appendChild(viewInTabBtn);

            summaryContainer.appendChild(actionsDiv);
            this.summaryContent.appendChild(summaryContainer);

            // Switch to summary tab
            this.switchTab('summary');
        }
    }

    /**
     * Open summary in a new tab
     */
    openInNewTab(summaryEntry) {
        if (summaryEntry && summaryEntry.timestamp) {
            const url = chrome.runtime.getURL('summary-view.html') + `?id=${summaryEntry.timestamp}`;
            chrome.tabs.create({ url });
        }
    }

    /**
     * Display history items in the history panel
     */
    displayHistory(history) {
        // Clear previous content
        this.historyList.innerHTML = '';

        if (history && history.length > 0) {
            // Remove empty state if present
            const emptyState = this.historyList.querySelector('.empty-state');
            if (emptyState) {
                this.historyList.removeChild(emptyState);
            }

            // Create history items
            history.forEach(item => {
                const historyItem = document.createElement('div');
                historyItem.className = 'history-item';

                const date = new Date(item.timestamp);
                historyItem.innerHTML = `
                    <div class="history-date">${date.toLocaleString()}</div>
                    <div class="history-preview">${item.title || this.truncateText(item.originalText, 100)}</div>
                `;

                // Add click event to view the summary
                historyItem.addEventListener('click', () => {
                    this.displaySummary(item);
                });

                this.historyList.appendChild(historyItem);
            });
        } else {
            // Show empty state
            const emptyState = document.createElement('div');
            emptyState.className = 'empty-state';
            emptyState.innerHTML = `
                <svg viewBox="0 0 24 24" width="48" height="48"><path fill="currentColor" d="M13 3c-4.97 0-9 4.03-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42C8.27 19.99 10.51 21 13 21c4.97 0 9-4.03 9-9s-4.03-9-9-9zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z"/></svg>
                <p>No summaries in history yet</p>
            `;
            this.historyList.appendChild(emptyState);
        }
    }

    /**
     * Clear all history
     */
    async clearHistory() {
        if (confirm("Are you sure you want to clear all summarization history? This cannot be undone.")) {
            try {
                this.showLoader();
                const response = await chrome.runtime.sendMessage({ type: "CLEAR_HISTORY" });

                if (response?.error) {
                    throw new Error(response.error);
                }

                // Clear the summary content and history
                this.summaryContent.innerHTML = `
                    <div class="empty-state">
                        <svg viewBox="0 0 24 24" width="48" height="48"><path fill="currentColor" d="M19 5v14H5V5h14m0-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z"/><path fill="currentColor" d="M14 17H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>
                        <p>Select text on a webpage, right-click, and choose "Summarize with Groq"</p>
                    </div>
                `;

                this.displayHistory([]);
                this.hideLoader();
            } catch (error) {
                console.error("Error clearing history:", error);
                this.hideLoader();
                this.showError(error.message);
            }
        }
    }

    /**
     * Handle messages from the background script
     */
    handleBackgroundMessage(request) {
        switch (request.type) {
            case "SUMMARIZATION_STARTING":
                this.showLoader();
                this.summaryContent.innerHTML = `
                    <div class="processing-message">
                        <p>Processing your selected text with Groq AI...</p>
                        <p>This may take a few seconds depending on the length of the text.</p>
                    </div>
                `;
                this.switchTab('summary');
                break;

            case "SUMMARIZATION_COMPLETE":
                this.hideLoader();
                this.displaySummary(request.payload);
                // Refresh history
                chrome.runtime.sendMessage({ type: "GET_HISTORY" })
                    .then(response => {
                        if (response?.payload) {
                            this.displayHistory(response.payload);
                        }
                    });
                break;

            case "SUMMARIZATION_ERROR":
                this.hideLoader();
                this.showError(request.payload);
                break;

            case "HISTORY_UPDATED":
                chrome.runtime.sendMessage({ type: "GET_HISTORY" })
                    .then(response => {
                        if (response?.payload) {
                            this.displayHistory(response.payload);
                        }
                    });
                break;
        }
    }

    /**
     * Show the loader
     */
    showLoader() {
        this.loader.classList.remove('hidden');
        this.errorMessage.classList.add('hidden');
    }

    /**
     * Hide the loader
     */
    hideLoader() {
        this.loader.classList.add('hidden');
    }

    /**
     * Show an error message
     */
    showError(message) {
        this.errorMessage.classList.remove('hidden');
        this.errorMessage.querySelector('p').textContent = message || 'An unknown error occurred';
    }

    /**
     * Hide the error message
     */
    hideError() {
        this.errorMessage.classList.add('hidden');
    }

    /**
     * Show a status message
     */
    showStatus(message, isError = false) {
        // Create a status element if it doesn't exist
        let statusElement = document.getElementById('status-message');
        if (!statusElement) {
            statusElement = document.createElement('div');
            statusElement.id = 'status-message';
            statusElement.className = 'status-message';
            const statusText = document.createElement('p');
            statusElement.appendChild(statusText);
            document.body.appendChild(statusElement);
        }

        const statusText = statusElement.querySelector('p');
        statusText.textContent = message;

        if (isError) {
            statusElement.classList.add('error');
        } else {
            statusElement.classList.remove('error');
        }

        statusElement.classList.remove('hidden');
        statusElement.classList.add('show');

        // Hide after a few seconds
        setTimeout(() => {
            statusElement.classList.remove('show');
            setTimeout(() => {
                statusElement.classList.add('hidden');
            }, 300);
        }, 3000);
    }

    /**
     * Open the groups manager
     */
    openGroupsManager() {
        chrome.tabs.create({ url: chrome.runtime.getURL('groups.html') });
    }

    /**
     * Load and display groups
     */
    async loadGroups() {
        try {
            const groups = await getGroups();
            this.displayGroups(groups);
        } catch (error) {
            console.error('Error loading groups:', error);
            this.showError(error.message);
        }
    }

    /**
     * Display groups in the groups panel
     */
    async displayGroups(groups) {
        // Clear previous content
        this.groupsList.innerHTML = '';

        // Get the current default group
        const defaultGroupId = await getDefaultGroup();

        if (groups && groups.length > 0) {
            // Create group items
            for (const group of groups) {
                // Get summaries for this group
                const summaries = await getSummariesByGroup(group.id);

                const groupItem = document.createElement('div');
                groupItem.className = 'group-item';

                const groupHeader = document.createElement('div');
                groupHeader.className = 'group-header';

                const groupName = document.createElement('div');
                groupName.className = 'group-name';
                groupName.textContent = group.name;

                // Add default indicator if this is the default group
                if (group.id === defaultGroupId) {
                    const defaultBadge = document.createElement('span');
                    defaultBadge.className = 'default-badge';
                    defaultBadge.textContent = 'Default';
                    groupName.appendChild(defaultBadge);
                }

                groupHeader.appendChild(groupName);

                const groupCount = document.createElement('div');
                groupCount.className = 'group-count';
                groupCount.textContent = `${summaries.length} item${summaries.length !== 1 ? 's' : ''}`;
                groupHeader.appendChild(groupCount);

                // Add export button
                const exportBtn = document.createElement('button');
                exportBtn.className = 'export-btn';
                exportBtn.title = 'Export as Markdown';
                exportBtn.innerHTML = `
                    <svg viewBox="0 0 24 24" width="16" height="16">
                        <path fill="currentColor" d="M5 20h14v-2H5v2zM19 9h-4V3H9v6H5l7 7 7-7z"/>
                    </svg>
                    Export
                `;
                // Stop propagation to prevent triggering the group click event
                exportBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.exportGroupToMarkdown(group, summaries);
                });
                groupHeader.appendChild(exportBtn);

                groupItem.appendChild(groupHeader);

                const groupDescription = document.createElement('div');
                groupDescription.className = 'group-description';
                groupDescription.textContent = group.description || 'No description';
                groupItem.appendChild(groupDescription);

                // Add click event to view summaries in this group
                groupItem.addEventListener('click', () => {
                    this.displayGroupSummaries(group, summaries);
                });

                this.groupsList.appendChild(groupItem);
            }
        } else {
            // Show empty state
            const emptyState = document.createElement('div');
            emptyState.className = 'empty-state';
            emptyState.innerHTML = `
                <svg viewBox="0 0 24 24" width="48" height="48">
                    <path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"/>
                </svg>
                <p>No groups created yet. Click the + button to create your first group.</p>
            `;
            this.groupsList.appendChild(emptyState);
        }
    }

    /**
     * Display summaries for a specific group
     */
    displayGroupSummaries(group, summaries) {
        // Switch to history tab but customize it for the group
        this.switchTab('history');

        // Update the header
        const historyHeader = this.historyPanel.querySelector('.panel-header h2');
        historyHeader.textContent = `Group: ${group.name}`;

        // Add a back button
        let backBtn = this.historyPanel.querySelector('#back-to-groups-btn');
        if (!backBtn) {
            backBtn = document.createElement('button');
            backBtn.id = 'back-to-groups-btn';
            backBtn.className = 'icon-btn';
            backBtn.title = 'Back to Groups';
            backBtn.innerHTML = `
                <svg viewBox="0 0 24 24" width="18" height="18">
                    <path fill="currentColor" d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/>
                </svg>
            `;
            backBtn.addEventListener('click', () => {
                // Reset the header
                historyHeader.textContent = 'Summary History';
                // Remove the back button
                backBtn.remove();
                // Show all history
                chrome.runtime.sendMessage({ type: "GET_HISTORY" })
                    .then(response => {
                        if (response?.payload) {
                            this.displayHistory(response.payload);
                        }
                    });
                // Switch to groups tab
                this.switchTab('groups');
            });

            const headerDiv = this.historyPanel.querySelector('.panel-header');
            headerDiv.insertBefore(backBtn, this.clearHistoryBtn);
        }

        // Display the summaries
        this.displayHistory(summaries);
    }

    /**
     * Render markdown to HTML
     */
    renderMarkdown(markdownText) {
        try {
            if (marked && typeof marked.parse === 'function') {
                return marked.parse(markdownText, { breaks: true });
            } else {
                console.warn("Marked.js library not loaded correctly.");
                return `<pre>${this.escapeHtml(markdownText)}</pre>`;
            }
        } catch (error) {
            console.error("Error rendering markdown:", error);
            return `<pre>${this.escapeHtml(markdownText)}</pre>`;
        }
    }

    /**
     * Escape HTML to prevent XSS
     */
    escapeHtml(text) {
        if (!text) return '';

        const escapeMap = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        };

        return text.replace(/[&<>"']/g, char => escapeMap[char]);
    }

    /**
     * Truncate text with ellipsis
     */
    truncateText(text, maxLength) {
        if (!text) return '';
        text = text.trim();
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '...';
    }

    /**
     * Export group summaries to a markdown file
     */
    exportGroupToMarkdown(group, summaries) {
        if (!summaries || summaries.length === 0) {
            this.showStatus('No summaries to export', true);
            return;
        }

        // Create markdown content
        let markdown = `# ${group.name}\n\n`;

        // Add group description if available
        if (group.description) {
            markdown += `${group.description}\n\n`;
        }

        // Add date of export
        const exportDate = new Date().toLocaleString();
        markdown += `*Exported on: ${exportDate}*\n\n`;

        // Add each summary
        summaries.forEach((summary, index) => {
            // Add separator between summaries
            if (index > 0) {
                markdown += '\n---\n\n';
            }

            // Add title and date
            const date = new Date(summary.timestamp).toLocaleString();
            markdown += `## ${summary.title || 'Untitled Summary'}\n\n`;
            markdown += `*Created: ${date}*\n\n`;

            // Add the summary content
            markdown += `${summary.summary}\n\n`;
        });

        // Create a blob and download link
        const blob = new Blob([markdown], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);

        // Create a download link and trigger it
        const a = document.createElement('a');
        a.href = url;
        a.download = `${group.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_summaries.md`;
        document.body.appendChild(a);
        a.click();

        // Clean up
        setTimeout(() => {
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }, 100);

        this.showStatus(`Exported ${summaries.length} summaries from "${group.name}" group`);
    }
}

// Initialize the UI when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new GrokSummarizerUI();
});