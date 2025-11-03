// groups-ui.js - UI for managing groups
import { getGroups, createGroup, updateGroup, deleteGroup, getSummariesByGroup, setDefaultGroup, getDefaultGroup } from './groups.js';

class GroupsManagerUI {
    constructor() {
        // DOM Elements
        this.groupsList = document.getElementById('groups-list');
        this.createGroupBtn = document.getElementById('create-group-btn');
        this.backBtn = document.getElementById('back-btn');
        this.groupModal = document.getElementById('group-modal');
        this.modalTitle = document.getElementById('modal-title');
        this.groupForm = document.getElementById('group-form');
        this.groupNameInput = document.getElementById('group-name');
        this.groupDescriptionInput = document.getElementById('group-description');
        this.groupIdInput = document.getElementById('group-id');
        this.saveGroupBtn = document.getElementById('save-group-btn');
        this.cancelBtn = document.getElementById('cancel-btn');
        this.closeModalBtn = document.getElementById('close-modal-btn');
        this.deleteModal = document.getElementById('delete-modal');
        this.deleteGroupIdInput = document.getElementById('delete-group-id');
        this.confirmDeleteBtn = document.getElementById('confirm-delete-btn');
        this.cancelDeleteBtn = document.getElementById('cancel-delete-btn');
        this.closeDeleteModalBtn = document.getElementById('close-delete-modal-btn');
        this.statusMessage = document.getElementById('status-message');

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
            await this.loadGroups();
        } catch (error) {
            console.error("Error initializing groups manager:", error);
            this.showStatus(error.message, true);
        }
    }

    /**
     * Bind all event listeners
     */
    bindEvents() {
        // Back button
        this.backBtn.addEventListener('click', () => {
            window.close();
        });

        // Create group button
        this.createGroupBtn.addEventListener('click', () => {
            this.openCreateGroupModal();
        });

        // Group form submission
        this.groupForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveGroup();
        });

        // Cancel button in group modal
        this.cancelBtn.addEventListener('click', () => {
            this.closeGroupModal();
        });

        // Close button in group modal
        this.closeModalBtn.addEventListener('click', () => {
            this.closeGroupModal();
        });

        // Cancel delete button
        this.cancelDeleteBtn.addEventListener('click', () => {
            this.closeDeleteModal();
        });

        // Close delete modal button
        this.closeDeleteModalBtn.addEventListener('click', () => {
            this.closeDeleteModal();
        });

        // Confirm delete button
        this.confirmDeleteBtn.addEventListener('click', () => {
            this.confirmDeleteGroup();
        });
    }

    /**
     * Load all groups
     */
    async loadGroups() {
        const groups = await getGroups();
        this.displayGroups(groups);
    }

    /**
     * Display groups in the list
     */
    async displayGroups(groups) {
        // Clear previous content
        this.groupsList.innerHTML = '';

        // Get the current default group
        const defaultGroupId = await getDefaultGroup();

        if (groups && groups.length > 0) {
            // Create group items
            for (const group of groups) {
                // Get count of summaries in this group
                const summaries = await getSummariesByGroup(group.id);
                const count = summaries.length;

                // Check if this is the default group
                const isDefault = group.id === defaultGroupId;
                const defaultBadge = isDefault ? '<span class="badge badge-default">Default</span>' : '';

                const groupItem = document.createElement('div');
                groupItem.className = 'group-item';
                groupItem.innerHTML = `
                    <div class="group-info">
                        <div class="group-name">${this.escapeHtml(group.name)} ${defaultBadge} <span class="badge badge-count">${count}</span></div>
                        <div class="group-description">${this.escapeHtml(group.description || 'No description')}</div>
                    </div>
                    <div class="group-actions">
                        <button class="icon-btn set-default" data-id="${group.id}" title="Set as Default">
                            <svg viewBox="0 0 24 24" width="18" height="18">
                                <path fill="currentColor" d="M17,3H7A2,2 0 0,0 5,5V21L12,18L19,21V5A2,2 0 0,0 17,3M12,14.3L10.9,13.2C10.5,12.8 9.8,12.8 9.4,13.2L9,13.6C8.6,14 8.6,14.7 9,15.1L11.3,17.4C11.7,17.8 12.3,17.8 12.7,17.4L18.4,11.7C18.8,11.3 18.8,10.6 18.4,10.2L18,9.8C17.6,9.4 16.9,9.4 16.5,9.8L12,14.3Z"/>
                            </svg>
                        </button>
                        <button class="icon-btn edit" data-id="${group.id}" title="Edit Group">
                            <svg viewBox="0 0 24 24" width="18" height="18">
                                <path fill="currentColor" d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
                            </svg>
                        </button>
                        <button class="icon-btn delete" data-id="${group.id}" title="Delete Group">
                            <svg viewBox="0 0 24 24" width="18" height="18">
                                <path fill="currentColor" d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
                            </svg>
                        </button>
                    </div>
                `;

                // Add event listeners for buttons
                const setDefaultBtn = groupItem.querySelector('.set-default');
                setDefaultBtn.addEventListener('click', async () => {
                    // Always set this group as the default when clicked
                    await setDefaultGroup(group.id);
                    this.showStatus(`"${group.name}" set as default group for new summaries`);

                    // Refresh the groups list
                    await this.loadGroups();
                });

                const editBtn = groupItem.querySelector('.edit');
                editBtn.addEventListener('click', () => {
                    this.openEditGroupModal(group);
                });

                const deleteBtn = groupItem.querySelector('.delete');
                deleteBtn.addEventListener('click', () => {
                    this.openDeleteGroupModal(group.id);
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
                <p>No groups created yet. Create your first group to organize your summaries.</p>
            `;
            this.groupsList.appendChild(emptyState);
        }
    }

    /**
     * Open the create group modal
     */
    openCreateGroupModal() {
        this.modalTitle.textContent = 'Create New Group';
        this.groupNameInput.value = '';
        this.groupDescriptionInput.value = '';
        this.groupIdInput.value = '';
        this.groupModal.classList.remove('hidden');
    }

    /**
     * Open the edit group modal
     */
    openEditGroupModal(group) {
        this.modalTitle.textContent = 'Edit Group';
        this.groupNameInput.value = group.name;
        this.groupDescriptionInput.value = group.description || '';
        this.groupIdInput.value = group.id;
        this.groupModal.classList.remove('hidden');
    }

    /**
     * Close the group modal
     */
    closeGroupModal() {
        this.groupModal.classList.add('hidden');
    }

    /**
     * Open the delete group modal
     */
    openDeleteGroupModal(groupId) {
        this.deleteGroupIdInput.value = groupId;
        this.deleteModal.classList.remove('hidden');
    }

    /**
     * Close the delete group modal
     */
    closeDeleteModal() {
        this.deleteModal.classList.add('hidden');
    }

    /**
     * Save a group (create or update)
     */
    async saveGroup() {
        try {
            const name = this.groupNameInput.value.trim();
            const description = this.groupDescriptionInput.value.trim();
            const groupId = this.groupIdInput.value;

            if (!name) {
                throw new Error('Group name cannot be empty');
            }

            if (groupId) {
                // Update existing group
                await updateGroup(groupId, { name, description });
                this.showStatus('Group updated successfully');
            } else {
                // Create new group
                await createGroup(name, description);
                this.showStatus('Group created successfully');
            }

            this.closeGroupModal();
            await this.loadGroups();
        } catch (error) {
            console.error("Error saving group:", error);
            this.showStatus(error.message, true);
        }
    }

    /**
     * Confirm and delete a group
     */
    async confirmDeleteGroup() {
        try {
            const groupId = this.deleteGroupIdInput.value;
            if (!groupId) {
                throw new Error('Group ID is missing');
            }

            await deleteGroup(groupId);
            this.showStatus('Group deleted successfully');
            this.closeDeleteModal();
            await this.loadGroups();
        } catch (error) {
            console.error("Error deleting group:", error);
            this.showStatus(error.message, true);
        }
    }

    /**
     * Show a status message
     */
    showStatus(message, isError = false) {
        const statusElement = this.statusMessage;
        statusElement.querySelector('p').textContent = message;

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
}

// Initialize the UI when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new GroupsManagerUI();
});
