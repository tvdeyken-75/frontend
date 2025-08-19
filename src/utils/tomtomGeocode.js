import _ from 'lodash';

// Get API key from environment variable
const API_KEY = import.meta.env.VITE_TOMTOM_API_KEY;

/**
 * Validate country code
 * @param {string} countryCode - Country code to validate
 * @returns {boolean} True if valid country code
 */
const isValidCountryCode = (countryCode) => {
    // Country codes are typically 2-3 uppercase letters
    return /^[A-Z]{2,3}$/.test(countryCode);
};

/**
 * Format address components into a string for TomTom Geocoding API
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
 * Geocode an address using TomTom Geocoding API
 * @param {Object} address - Address object with strasse, plz, ort, land
 * @returns {Promise<{lat: number, lon: number}|null>} - Coordinates object or null if not found
 */
const geocodeAddress = async (address) => {
    if (!address) return null;
    
    try {
        // Validate that we have an API key
        if (!API_KEY) {
            console.error('TomTom API key not configured');
            return null;
        }

        const { strasse, plz, ort, land } = address;
        if (!strasse || !plz || !ort || !land) return null;

        // Split street into name and number
        const streetParts = strasse.split(' ');
        const streetNumber = streetParts.pop();
        const streetName = streetParts.join(' ');

        // Use structuredGeocode endpoint with correct parameter format
        const baseUrl = 'https://api.tomtom.com/search/2/structuredGeocode.json';
        const params = new URLSearchParams({
            key: API_KEY,
            countryCode: land,
            streetNumber: streetNumber,
            streetName: streetName,
            municipality: ort,
            postalCode: plz
        });

        const url = `${baseUrl}?${params}`;

        // Try with proxy first
        let response;
        try {
          response = await fetch(`/api/search/2/structuredGeocode.json?${params}`);
          
          // If proxy fails (596 status), try direct API call
          if (response.status === 596) {
            response = await fetch(url);
          }
        } catch (error) {
          // If both fail, try direct API call as last resort
          console.log('Proxy failed, trying direct API call');
          response = await fetch(url);
        }
        
        // Handle non-JSON responses
        if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
            const text = await response.text();
            console.error('TomTom API Error:', text);
            throw new Error(`API request failed with status ${response.status}`);
        }

        const data = await response.json();

        // Check if we got any results
        if (!data?.results?.length) {
            console.log('No results found for:', address);
            return null;
        }

        // Get and validate the first result
        const firstResult = data.results[0];
        if (!firstResult?.position) {
            console.log('No position in result:', firstResult);
            return null;
        }

        const { lat, lon } = firstResult.position;

        if (isNaN(lat) || isNaN(lon)) {
            console.log('Invalid coordinate values:', firstResult.position);
            return null;
        }

        // Return coordinates with higher precision
        return { 
            lat: parseFloat(lat.toFixed(7)), 
            lon: parseFloat(lon.toFixed(7)) 
        };
    } catch (error) {
        console.error('TomTom geocoding error:', error);
        console.error('Failed address:', address);
        return null;
    }
};

// Export a debounced version to prevent too many API calls
export const geocodeAddressDebounced = _.debounce(geocodeAddress, 500);

// Also export the non-debounced version for direct use
export { geocodeAddress };
