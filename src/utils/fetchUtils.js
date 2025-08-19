/**
 * Utility functions for handling data fetching with PocketBase
 */
import pb from '../services/pocketbase';

/**
 * Fetch data from a PocketBase collection with retry mechanism
 * @param {string} collectionName - Name of the collection to fetch from
 * @param {Object} options - Options for the fetch (sort, filter, expand)
 * @param {number} maxRetries - Maximum number of retry attempts
 * @param {number} page - Page number to fetch
 * @param {number} perPage - Number of items per page
 * @returns {Promise<Array>} - Array of items from the collection
 */
export const fetchCollection = async (
    collectionName, 
    options = {}, 
    maxRetries = 3,
    page = 1,
    perPage = 50
) => {
    let lastError = null;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            // Disable auto-cancellation for this specific request
            const records = await pb.collection(collectionName).getList(page, perPage, options, {
                requestKey: `${collectionName}_${Date.now()}_${Math.random()}` // Unique key for each request
            });
            return records.items;
        } catch (error) {
            console.warn(`Fetch attempt ${attempt} for ${collectionName} failed:`, error);
            lastError = error;
            
            // Don't retry if it's not an autocancellation error
            if (error.status !== 0) {
                throw error;
            }
            
            // Wait before retrying (exponential backoff)
            if (attempt < maxRetries) {
                await new Promise(resolve => setTimeout(resolve, attempt * 500));
            }
        }
    }
    
    throw lastError;
};

/**
 * Fetch a full list from a PocketBase collection with retry mechanism
 * @param {string} collectionName - Name of the collection to fetch from
 * @param {Object} options - Options for the fetch (sort, filter, expand)
 * @param {number} maxRetries - Maximum number of retry attempts
 * @returns {Promise<Array>} - Array of all items from the collection
 */
export const fetchFullCollection = async (
    collectionName, 
    options = {}, 
    maxRetries = 3
) => {
    let lastError = null;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            // Disable auto-cancellation for this specific request
            const records = await pb.collection(collectionName).getFullList({
                ...options,
                requestKey: `${collectionName}_full_${Date.now()}_${Math.random()}` // Unique key for each request
            });
            return records;
        } catch (error) {
            console.warn(`Full fetch attempt ${attempt} for ${collectionName} failed:`, error);
            lastError = error;
            
            // Don't retry if it's not an autocancellation error
            if (error.status !== 0) {
                throw error;
            }
            
            // Wait before retrying (exponential backoff)
            if (attempt < maxRetries) {
                await new Promise(resolve => setTimeout(resolve, attempt * 500));
            }
        }
    }
    
    throw lastError;
};
