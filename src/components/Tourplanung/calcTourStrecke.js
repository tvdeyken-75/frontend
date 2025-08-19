// set const for API_KEY check if it is set
const API_KEY = import.meta.env.VITE_TOMTOM_API_KEY; 

if (!API_KEY) {
    throw new Error('VITE_TOMTOM_API_KEY is not set');
}

// Function to send coordinates to TomTom API and get distance
export async function getDistanceFromCoordinates(lat1, lon1, lat2, lon2) {
    if (!lat1 || !lon1 || !lat2 || !lon2) {
        console.error('All coordinates are required');
        return null;
    }

    try {
        const url = `https://api.tomtom.com/routing/1/calculateRoute/${lat1},${lon1}:${lat2},${lon2}/json?key=${API_KEY}&travelMode=truck`;
        const response = await fetch(url);
        const data = await response.json();

        if (data.routes && data.routes.length > 0) {
            const route = data.routes[0].summary;
            const lengthInMeters = route.lengthInMeters;
            const lengthInKilometers = Math.ceil(lengthInMeters / 1000); // Convert to kilometers and round up
            return lengthInKilometers;
        } else {
            console.error('No route found');
            return null;
        }
    } catch (error) {
        console.error('Error fetching distance:', error);
        return null;
    }
}
