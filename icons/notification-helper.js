// notification-helper.js
// Helper functions for notifications

/**
 * Play a notification sound
 */
function playNotificationSound() {
    try {
        const audio = new Audio(chrome.runtime.getURL('sounds/notification.mp3'));
        audio.volume = 0.5; // Set volume to 50%
        audio.play().catch(error => {
            console.warn('Could not play notification sound:', error);
        });
    } catch (error) {
        console.warn('Error playing notification sound:', error);
    }
}

/**
 * Show a notification with sound
 * @param {string} title - Notification title
 * @param {string} message - Notification message
 * @param {string} iconUrl - Path to notification icon
 */
function showNotificationWithSound(title, message, iconUrl = 'icons/icon48.png') {
    // Play sound
    playNotificationSound();
    
    // Show notification
    chrome.notifications.create({
        type: 'basic',
        iconUrl: iconUrl,
        title: title,
        message: message,
        priority: 2
    });
}

// Export functions
export { playNotificationSound, showNotificationWithSound };
