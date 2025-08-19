import _ from 'lodash';

/**
 * Format address components into a string for Nominatim
 * @param {Object} address - Address object with strasse, plz, ort, land
 * @returns {string} Formatted address string
 */
const formatAddress = (address) => {
    const { strasse, plz, ort, land } = address;
    const parts = [];

    if (strasse) parts.push(strasse);
    if (plz) parts.push(plz);
    if (ort) parts.push(ort);
    if (land) parts.push(land);

    return parts.join(', ');
};

/**
 * Geocode an address using Nominatim API
 * @param {Object} address - Address object with strasse, plz, ort, land
 * @returns {Promise<{lat: number, lon: number}|null>} - Coordinates object or null if not found
 */
const geocodeAddress = async (address) => {
    if (!address) return null;
    
    try {
        const formattedAddress = formatAddress(address);
        if (!formattedAddress) return null;

        // Use OpenStreetMap Nominatim API
        const encodedAddress = encodeURIComponent(formattedAddress);
        const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&q=${encodedAddress}`;
        
        // Add a small delay to prevent rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const response = await fetch(url);
        const data = await response.json();

        // Check if we got any results
        if (!data || !Array.isArray(data) || data.length === 0) {
            console.log('No results found for:', formattedAddress);
            return null;
        }

        // Get the first result
        const firstResult = data[0];
        
        // Validate the result
        if (!firstResult.lat || !firstResult.lon) {
            console.log('Invalid coordinates in result:', firstResult);
            return null;
        }

        // Parse and return coordinates
        const lat = parseFloat(firstResult.lat);
        const lon = parseFloat(firstResult.lon);
        
        if (isNaN(lat) || isNaN(lon)) {
            console.log('Invalid coordinate values:', firstResult);
            return null;
        }

        return { lat, lon };
    } catch (error) {
        console.error('Nominatim geocoding error:', error);
        console.error('Failed address:', address);
        return null;
    }
};

// Export a debounced version to prevent too many API calls
export const geocodeAddressDebounced = _.debounce(geocodeAddress, 500);

// Also export the non-debounced version for direct use
export { geocodeAddress };
