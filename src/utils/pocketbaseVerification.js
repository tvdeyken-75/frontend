import pb from '../lib/pocketbase';

/**
 * Verify PocketBase Collection Structures
 * IMPORTANT: This is for VERIFICATION ONLY, not for modifying backend
 */
export const verifyPocketBaseCollections = async () => {
    const collectionsToVerify = [
        'touren', 
        'adresse', 
        'kunden', 
        'kostenstellen', 
        'laender'
    ];

    const verificationResults = {};

    for (const collectionName of collectionsToVerify) {
        try {
            // Fetch a single record to verify collection exists and is accessible
            const result = await pb.collection(collectionName).getList(1, 1);
            
            verificationResults[collectionName] = {
                exists: true,
                totalRecords: result.totalItems,
                hasRecords: result.totalItems > 0
            };
        } catch (error) {
            verificationResults[collectionName] = {
                exists: false,
                error: error.message
            };
        }
    }

    return verificationResults;
};

/**
 * Log Verification Results
 */
export const logPocketBaseVerification = async () => {
    console.log('🔍 Verifying PocketBase Collections...');
    const results = await verifyPocketBaseCollections();
    
    Object.entries(results).forEach(([collection, status]) => {
        if (status.exists) {
            console.log(`✅ ${collection}: Exists (${status.totalRecords} records)`);
        } else {
            console.warn(`❌ ${collection}: ${status.error}`);
        }
    });
};

// Optional: Run verification if this script is directly executed
if (import.meta.env.DEV) {
    logPocketBaseVerification();
}
