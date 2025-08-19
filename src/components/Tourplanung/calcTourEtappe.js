// set const for API_KEY
const API_KEY = '6O8sqQY60Bv4lqAoAQZWrjdUYa1sPRCD';

// Function to get coordinates via /core/adresse-by-id/${adresId}
async function getAdressData(adresId) {
    try {
        const response = await fetch(`/core/adresse-by-id/${adresId}`);
        const data = await response.json();
        if (data && data.koordinaten) {
            return data.koordinaten;
        } else {
            throw new Error(`Koordinaten niet gevonden voor adres ID: ${adresId}`);
        }
    } catch (error) {
        console.error('Error fetching address data:', error);
    }
}

// Function to calculate distance using TomTom API
async function calculateEtappeStrecke(adresse1, adresse2, resultFieldId, travelTimeFieldId = '', loadingId, ettFieldId = '') {
    if (!adresse1 || !adresse2) {
        alert('Please enter both addresses.');
        return;
    }

    try {
        // Show loading indicator
        const loadingElement = document.getElementById(loadingId);
        if (loadingElement) {
            loadingElement.style.display = 'flex';
        }

        const [addr1, addr2] = await Promise.all([getAdressData(adresse1), getAdressData(adresse2)]);
        if (!addr1 || !addr2) {
            console.error('Could not fetch address coordinates.');
            return;
        }
        const url = `https://api.tomtom.com/routing/1/calculateRoute/${addr1}:${addr2}/json?key=${API_KEY}&travelMode=truck`;

        // console.log("Fetching route from URL:", url);

        const response = await fetch(url);
        const data = await response.json();

        if (data.routes && data.routes.length > 0) {
            const route = data.routes[0].summary;
            const lengthInMeters = route.lengthInMeters;
            const lengthInKilometers = Math.ceil(lengthInMeters / 1000); // Convert to kilometers and round up

            const lengthField = document.getElementById(resultFieldId);
            if (lengthField) {
                lengthField.value = lengthInKilometers;
            } else {
                console.error(`Element with ID ${resultFieldId} not found.`);
            }

            if (travelTimeFieldId) {
                const travelTimeInSeconds = route.travelTimeInSeconds;
                const timeFormatted = formatTime(travelTimeInSeconds);
                const timeFormattedForETT = formatTimeForETT(travelTimeInSeconds);

                const travelTimeField = document.getElementById(travelTimeFieldId);
                if (travelTimeField) {
                    travelTimeField.textContent = timeFormatted;
                } else {
                    console.error(`Element with ID ${travelTimeFieldId} not found.`);
                }

                if (ettFieldId) {
                    const ettField = document.getElementById(ettFieldId);
                    if (ettField) {
                        ettField.value = timeFormattedForETT;
                    } else {
                        console.error(`Element with ID ${ettFieldId} not found.`);
                    }
                }
            }
        } else {
            console.error('No route found.');
        }
    } catch (error) {
        console.error('Error fetching the route:', error);
    } finally {
        // Hide loading indicator
        const loadingElement = document.getElementById(loadingId);
        if (loadingElement) {
            loadingElement.style.display = 'none';
        }
    }
}

// Function to format seconds into days, hours, and minutes
function formatTime(seconds) {
    const days = Math.floor(seconds / (24 * 3600));
    seconds %= 24 * 3600;
    const hours = Math.floor(seconds / 3600);
    seconds %= 3600;
    const minutes = Math.floor(seconds / 60);

    let formattedTime = '(Geschätzte Reisezeit via TomTom: ';
    if (days > 0) {
        formattedTime += `${days} Tage `;
    }
    if (hours > 0) {
        formattedTime += `${hours}h `;
    }
    if (minutes > 0) {
        formattedTime += `${minutes}min`;
    }
    formattedTime += ')';
    return formattedTime.trim();
}

// Function to format seconds into days, hours, and minutes for ETT_tomtom
function formatTimeForETT(seconds) {
    const days = Math.floor(seconds / (24 * 3600));
    seconds %= 24 * 3600;
    const hours = Math.floor(seconds / 3600);
    seconds %= 3600;
    const minutes = Math.floor(seconds / 60);

    let formattedTime = '';
    if (days > 0) {
        formattedTime += `${days}T_`;
    }
    if (hours > 0) {
        formattedTime += `${hours}h_`;
    }
    if (minutes > 0) {
        formattedTime += `${minutes}m`;
    }
    return formattedTime.trim();
}

// Function to handle the change event
async function handleEtappeChange(event, tourStartAddressId, streckeId, streckezeitId, loadingId, ettFieldId) {
    const adresse2 = event.target.value;
    const adresse1Element = document.getElementById(tourStartAddressId);
    if (!adresse1Element) {
        console.error(`Element with ID ${tourStartAddressId} not found.`);
        return;
    }
    const adresse1 = adresse1Element.value;

    try {
        console.log('Handling change event for addresses:', adresse1, adresse2);
        await calculateEtappeStrecke(adresse1, adresse2, streckeId, streckezeitId, loadingId, ettFieldId);
    } catch (error) {
        console.error('Error handling etappe change:', error);
    }
}

// Example of using the function in a change event for each etappe
document.addEventListener('DOMContentLoaded', function() {
    const etappeCount = 10; // Adjust according to the number of etappen
    for (let i = 0; i < etappeCount; i++) {
        const lieferAddressElement = document.getElementById(`id_tour_etappe-${i}-lieferadresse`);
        if (lieferAddressElement) {
            lieferAddressElement.addEventListener('change', function(event) {
                handleEtappeChange(event, `id_tour_etappe-${i}-tourstartadresse`, `id_tour_etappe-${i}-strecke`, `id_tour_etappe-${i}-streckezeit`, `loading-${i}`, `id_tour_etappe-${i}-ETT_tomtom`);
            });
        }
    }
});
