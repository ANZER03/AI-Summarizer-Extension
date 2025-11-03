// groups.js - Group management functionality

/**
 * Groups management for Grok Summarizer
 * Handles creating, updating, and deleting groups, as well as assigning summaries to groups
 */

// Get all groups
async function getGroups() {
  const result = await chrome.storage.local.get(['summaryGroups']);
  return result.summaryGroups || [];
}

// Create a new group
async function createGroup(name, description = '') {
  if (!name || name.trim() === '') {
    throw new Error('Group name cannot be empty');
  }

  const groups = await getGroups();

  // Check if group with same name already exists
  if (groups.some(group => group.name.toLowerCase() === name.toLowerCase())) {
    throw new Error(`A group with the name "${name}" already exists`);
  }

  const newGroup = {
    id: Date.now().toString(), // Use timestamp as ID
    name: name.trim(),
    description: description.trim(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  const updatedGroups = [...groups, newGroup];
  await chrome.storage.local.set({ summaryGroups: updatedGroups });

  return newGroup;
}

// Update an existing group
async function updateGroup(groupId, updates) {
  const groups = await getGroups();
  const groupIndex = groups.findIndex(group => group.id === groupId);

  if (groupIndex === -1) {
    throw new Error('Group not found');
  }

  // If updating name, check for duplicates
  if (updates.name && updates.name !== groups[groupIndex].name) {
    const nameExists = groups.some(
      (group, index) => index !== groupIndex &&
      group.name.toLowerCase() === updates.name.toLowerCase()
    );

    if (nameExists) {
      throw new Error(`A group with the name "${updates.name}" already exists`);
    }
  }

  const updatedGroup = {
    ...groups[groupIndex],
    ...updates,
    updatedAt: new Date().toISOString()
  };

  const updatedGroups = [
    ...groups.slice(0, groupIndex),
    updatedGroup,
    ...groups.slice(groupIndex + 1)
  ];

  await chrome.storage.local.set({ summaryGroups: updatedGroups });
  return updatedGroup;
}

// Delete a group
async function deleteGroup(groupId) {
  const groups = await getGroups();
  const updatedGroups = groups.filter(group => group.id !== groupId);

  if (updatedGroups.length === groups.length) {
    throw new Error('Group not found');
  }

  await chrome.storage.local.set({ summaryGroups: updatedGroups });

  // Also remove this group from any summaries
  const history = await chrome.storage.local.get(['summaryHistory']);
  if (history.summaryHistory && history.summaryHistory.length > 0) {
    const updatedHistory = history.summaryHistory.map(item => {
      if (item.groupId === groupId) {
        const { groupId, ...rest } = item;
        return rest;
      }
      return item;
    });

    await chrome.storage.local.set({ summaryHistory: updatedHistory });
  }

  return true;
}

// Assign a summary to a group
async function assignSummaryToGroup(summaryId, groupId) {
  // Verify group exists
  const groups = await getGroups();
  const groupExists = groups.some(group => group.id === groupId);

  if (!groupExists && groupId !== null) {
    throw new Error('Group not found');
  }

  // Update the summary
  const history = await chrome.storage.local.get(['summaryHistory']);
  if (!history.summaryHistory) {
    throw new Error('Summary not found');
  }

  const summaryIndex = history.summaryHistory.findIndex(item => item.timestamp === summaryId);
  if (summaryIndex === -1) {
    throw new Error('Summary not found');
  }

  const updatedHistory = [...history.summaryHistory];

  if (groupId === null) {
    // Remove from group
    const { groupId, ...rest } = updatedHistory[summaryIndex];
    updatedHistory[summaryIndex] = rest;
  } else {
    // Assign to group
    updatedHistory[summaryIndex] = {
      ...updatedHistory[summaryIndex],
      groupId
    };
  }

  await chrome.storage.local.set({ summaryHistory: updatedHistory });

  // If this is the latest summary, update that too
  const latest = await chrome.storage.local.get(['latestSummary']);
  if (latest.latestSummary && latest.latestSummary.timestamp === summaryId) {
    if (groupId === null) {
      const { groupId, ...rest } = latest.latestSummary;
      await chrome.storage.local.set({ latestSummary: rest });
    } else {
      await chrome.storage.local.set({
        latestSummary: {
          ...latest.latestSummary,
          groupId
        }
      });
    }
  }

  return updatedHistory[summaryIndex];
}

// Get summaries by group
async function getSummariesByGroup(groupId) {
  const history = await chrome.storage.local.get(['summaryHistory']);
  if (!history.summaryHistory) {
    return [];
  }

  return history.summaryHistory.filter(item => item.groupId === groupId);
}

// Set default group
async function setDefaultGroup(groupId) {
  // If groupId is null, it means no default group
  await chrome.storage.local.set({ defaultGroupId: groupId });
  return groupId;
}

// Get default group
async function getDefaultGroup() {
  const result = await chrome.storage.local.get(['defaultGroupId']);
  return result.defaultGroupId || null;
}

export {
  getGroups,
  createGroup,
  updateGroup,
  deleteGroup,
  assignSummaryToGroup,
  getSummariesByGroup,
  setDefaultGroup,
  getDefaultGroup
};
