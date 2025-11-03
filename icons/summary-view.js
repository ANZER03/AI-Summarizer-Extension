// summary-view.js

class SummaryView {
    constructor() {
        // DOM Elements
        this.summaryContent = document.getElementById('summary-content');
        this.summaryDate = document.getElementById('summary-date');
        this.originalTextToggle = document.getElementById('toggle-original-text');
        this.originalText = document.getElementById('original-text');
        this.originalTextContent = document.getElementById('original-text-content');
        this.printBtn = document.getElementById('print-btn');

        // Bind event handlers
        this.bindEvents();

        // Load summary data
        this.loadSummaryData();
    }

    /**
     * Bind event listeners
     */
    bindEvents() {
        // Toggle original text
        this.originalTextToggle.addEventListener('click', () => {
            this.toggleOriginalText();
        });

        // Print button
        this.printBtn.addEventListener('click', () => {
            window.print();
        });
    }

    /**
     * Load summary data from URL parameters
     */
    loadSummaryData() {
        // Get summary ID from URL
        const urlParams = new URLSearchParams(window.location.search);
        const summaryId = urlParams.get('id');

        if (summaryId) {
            // Request summary data from background script
            chrome.runtime.sendMessage({
                type: "GET_SUMMARY_BY_ID",
                payload: { id: summaryId }
            }, (response) => {
                if (response?.payload) {
                    this.displaySummary(response.payload);
                } else {
                    this.showError("Summary not found");
                }
            });
        } else {
            // Try to get the latest summary
            chrome.runtime.sendMessage({ type: "GET_LATEST_SUMMARY" }, (response) => {
                if (response?.payload) {
                    this.displaySummary(response.payload);
                } else {
                    this.showError("No summary available");
                }
            });
        }
    }

    /**
     * Display the summary
     */
    displaySummary(summaryEntry) {
        if (summaryEntry && summaryEntry.summary) {
            // Set summary content
            this.summaryContent.innerHTML = this.renderMarkdown(summaryEntry.summary);

            // Set date
            const date = new Date(summaryEntry.timestamp);
            this.summaryDate.textContent = `Generated on ${date.toLocaleString()}`;

            // Set original text
            if (summaryEntry.originalText) {
                this.originalTextContent.textContent = summaryEntry.originalText;
            } else {
                this.originalTextContent.textContent = "Original text not available";
            }

            // Set page title
            const title = this.getFirstLine(summaryEntry.summary);
            document.title = "Grok Summary - " + title;

            // We'll use chrome.notifications API instead of web Notifications
            try {
                chrome.notifications.create({
                    type: 'basic',
                    iconUrl: chrome.runtime.getURL('icons/icon48.png'),
                    title: 'Grok Summary Ready',
                    message: `Your summary "${title}" is ready to view`,
                    priority: 2
                });
            } catch (error) {
                console.warn('Could not show notification:', error);
            }
        } else {
            this.showError("Summary data is invalid");
        }
    }

    /**
     * Toggle original text visibility
     */
    toggleOriginalText() {
        const isVisible = this.originalText.classList.toggle('visible');
        this.originalTextToggle.textContent = isVisible ? "Hide Original Text" : "Show Original Text";
    }

    /**
     * Show error message
     */
    showError(message) {
        this.summaryContent.innerHTML = `
            <div class="error-message">
                <svg viewBox="0 0 24 24" width="48" height="48">
                    <path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
                </svg>
                <p>${message}</p>
            </div>
        `;
        this.summaryDate.textContent = "Error";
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
     * Get the first line of text (for title)
     */
    getFirstLine(text) {
        if (!text) return 'Summary';
        const firstLine = text.split('\n')[0].replace(/^#+\s+/, ''); // Remove markdown headers
        return firstLine.substring(0, 50) + (firstLine.length > 50 ? '...' : '');
    }
}

// Initialize the view when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new SummaryView();
});
