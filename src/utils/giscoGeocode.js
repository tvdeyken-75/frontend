import _ from 'lodash';

/**
 * Format address components into a string for Gisco Services API
 * @param {Object} address - Address object with strasse, plz, ort, land
 * @returns {string} Formatted address string
 */
const formatAddress = (address) => {
    const { strasse, plz, ort, land } = address;
    const parts = [];

    if (strasse) parts.push(strasse);
    if (plz) parts.push(plz);
    if (ort) parts.push(ort);
    if (land) {
        // Only add country if it's a valid country code (2-3 letters)
        if (/^[A-Z]{2,3}$/.test(land)) {
            parts.push(land);
        }
    }

    return parts.join(', ');
};

/**
 * Geocode an address using Gisco Services API
 * @param {Object} address - Address object with strasse, plz, ort, land
 * @returns {Promise<{lat: number, lon: number}|null>} - Coordinates object or null if not found
 */
const geocodeAddress = async (address) => {
    if (!address) return null;
    
    try {
        const formattedAddress = formatAddress(address);
        if (!formattedAddress) return null;

        // Use Gisco Services API
        const encodedAddress = encodeURIComponent(formattedAddress);
        const url = `https://gisco-services.e.europa.eu/api/v1/addresses/search?query=${encodedAddress}`;
        
        // Add CORS proxy to bypass CORS restrictions
        const corsProxy = 'https://cors-anywhere.herokuapp.com/';
        const fullUrl = corsProxy + url;
        
        const response = await fetch(fullUrl, {
            method: 'GET',
            headers: {
                'Origin': window.location.origin,
                'Accept': 'application/json'
            }
        });

        if (!response.ok) {
            console.error('API Response Error:', response.status, response.statusText);
            return null;
        }

        const data = await response.json();

        // Check if we got any results
        if (!data || !data.features || data.features.length === 0) {
            console.log('No results found for:', formattedAddress);
            return null;
        }

        // Get the first result
        const feature = data.features[0];
        const geometry = feature.geometry;
        
        // Validate the result
        if (!geometry || !geometry.coordinates) {
            console.log('Invalid geometry in result:', feature);
            return null;
        }

        const [lon, lat] = geometry.coordinates;
        
        if (isNaN(lat) || isNaN(lon)) {
            console.log('Invalid coordinate values:', geometry.coordinates);
            return null;
        }

        return { lat, lon };
    } catch (error) {
        console.error('Gisco Services geocoding error:', error);
        console.error('Failed address:', address);
        return null;
    }
};

// Export a debounced version to prevent too many API calls
export const geocodeAddressDebounced = _.debounce(geocodeAddress, 500);

// Also export the non-debounced version for direct use
export { geocodeAddress };
