// summary-view.js
import { getGroups } from './groups.js';

class SummaryView {
    constructor() {
        // DOM Elements
        this.summaryTitle = document.getElementById('summary-title');
        this.summaryDate = document.getElementById('summary-date').querySelector('span');
        this.summaryGroup = document.getElementById('summary-group').querySelector('span');
        this.summaryContent = document.getElementById('summary-content');
        this.backBtn = document.getElementById('back-btn');
        this.exportBtn = document.getElementById('export-btn');

        // Get summary ID from URL
        this.summaryId = new URLSearchParams(window.location.search).get('id');

        // Bind event handlers
        this.bindEvents();

        // Initialize the view
        this.init();
    }

    /**
     * Initialize the view
     */
    async init() {
        if (!this.summaryId) {
            this.showError('No summary ID provided');
            return;
        }

        try {
            // Load the summary
            const response = await chrome.runtime.sendMessage({
                type: "GET_SUMMARY_BY_ID",
                payload: { id: this.summaryId }
            });

            if (response.error) {
                throw new Error(response.error);
            }

            if (!response.payload) {
                throw new Error('Summary not found');
            }

            // Display the summary
            this.displaySummary(response.payload);
        } catch (error) {
            console.error('Error loading summary:', error);
            this.showError(error.message);
        }
    }

    /**
     * Bind event handlers
     */
    bindEvents() {
        // Back button
        this.backBtn.addEventListener('click', () => {
            window.close();
        });

        // Export button
        this.exportBtn.addEventListener('click', () => {
            this.exportSummary();
        });
    }

    /**
     * Display the summary
     */
    async displaySummary(summary) {
        // Set document title
        document.title = summary.title || 'Summary - Grok Summarizer';
        
        // Set summary title
        this.summaryTitle.textContent = summary.title || 'Untitled Summary';
        
        // Set date
        const date = new Date(summary.timestamp);
        this.summaryDate.textContent = date.toLocaleString();
        
        // Set group if available
        if (summary.groupId) {
            try {
                const groups = await getGroups();
                const group = groups.find(g => g.id === summary.groupId);
                if (group) {
                    this.summaryGroup.textContent = group.name;
                }
            } catch (error) {
                console.error('Error loading group:', error);
            }
        }
        
        // Set content
        this.summaryContent.innerHTML = this.renderMarkdown(summary.summary);
        
        // Store the summary for export
        this.currentSummary = summary;
    }

    /**
     * Show an error message
     */
    showError(message) {
        const errorElement = document.createElement('div');
        errorElement.className = 'error-message';
        errorElement.textContent = message;
        
        this.summaryContent.innerHTML = '';
        this.summaryContent.appendChild(errorElement);
        
        this.summaryTitle.textContent = 'Error';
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
     * Export summary to markdown file
     */
    exportSummary() {
        if (!this.currentSummary) {
            return;
        }

        const summary = this.currentSummary;
        
        // Create markdown content
        let markdown = `# ${summary.title || 'Untitled Summary'}\n\n`;
        
        // Add date
        const date = new Date(summary.timestamp).toLocaleString();
        markdown += `*Created: ${date}*\n\n`;
        
        // Add group if available
        if (this.summaryGroup.textContent !== 'None') {
            markdown += `*Group: ${this.summaryGroup.textContent}*\n\n`;
        }
        
        // Add the summary content
        markdown += `${summary.summary}\n`;
        
        // Create a blob and download link
        const blob = new Blob([markdown], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        
        // Create a download link and trigger it
        const a = document.createElement('a');
        a.href = url;
        a.download = `${(summary.title || 'summary').replace(/[^a-z0-9]/gi, '_').toLowerCase()}.md`;
        document.body.appendChild(a);
        a.click();
        
        // Clean up
        setTimeout(() => {
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }, 100);
    }
}

// Initialize the view when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new SummaryView();
});
