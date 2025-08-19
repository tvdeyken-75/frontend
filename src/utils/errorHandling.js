/**
 * Error Handling Utility for MicroTMS Ultra25
 */
export class AppError extends Error {
    constructor(message, type = 'error', details = {}) {
        super(message);
        this.name = 'AppError';
        this.type = type;
        this.details = details;
    }
}

/**
 * Translate error messages to German
 * @param {Error} error - Original error
 * @returns {string} Translated error message
 */
export const translateErrorMessage = (error) => {
    const errorMap = {
        'Failed to fetch': 'Netzwerkfehler: Daten konnten nicht geladen werden',
        'Unauthorized': 'Nicht autorisiert: Bitte melden Sie sich erneut an',
        'Record not found': 'Datensatz nicht gefunden',
        'Validation failed': 'Validierungsfehler: Bitte überprüfen Sie Ihre Eingaben'
    };

    // Check for specific error messages
    for (const [key, translation] of Object.entries(errorMap)) {
        if (error.message.includes(key)) {
            return translation;
        }
    }

    // Generic fallback
    return error.message || 'Ein unerwarteter Fehler ist aufgetreten';
};

/**
 * Log errors with context
 * @param {Error} error - Error object
 * @param {string} context - Context of the error
 */
export const logError = (error, context = 'Unbekannt') => {
    console.error(`🚨 Error in ${context}:`, {
        message: error.message,
        name: error.name,
        stack: error.stack
    });
};

/**
 * Create a user-friendly error notification
 * @param {Error} error - Error object
 * @returns {object} Notification object
 */
export const createErrorNotification = (error) => {
    return {
        id: Date.now(),
        type: 'error',
        title: 'Fehler',
        message: translateErrorMessage(error),
        duration: 5000 // 5 seconds
    };
};
