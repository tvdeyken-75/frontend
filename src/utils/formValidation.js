// Form Validation Utility for MicroTMS Ultra25

/**
 * Validate coordinates format
 * @param {string} koordinaten - Coordinate string
 * @returns {object} Validation result
 */
export const validateCoordinates = (koordinaten) => {
    if (!koordinaten) return { valid: true };

    const coordinateRegex = /^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/;
    if (!coordinateRegex.test(koordinaten)) {
        return {
            valid: false,
            error: 'Koordinaten müssen im Format "Latitude,Longitude" sein (z.B. 52.520008,13.404954)'
        };
    }

    const [lat, lon] = koordinaten.split(',').map(parseFloat);
    
    // Validate latitude range (-90 to 90)
    if (lat < -90 || lat > 90) {
        return {
            valid: false,
            error: 'Breitengrad muss zwischen -90 und 90 liegen'
        };
    }

    // Validate longitude range (-180 to 180)
    if (lon < -180 || lon > 180) {
        return {
            valid: false,
            error: 'Längengrad muss zwischen -180 und 180 liegen'
        };
    }

    // Format coordinates to 6 decimal places
    const formattedLat = Number(lat).toFixed(6);
    const formattedLon = Number(lon).toFixed(6);

    return {
        valid: true,
        formatted: `${formattedLat},${formattedLon}`
    };
};

/**
 * Validate tour form data
 * @param {object} tourData - Tour form data
 * @returns {object} Validation result
 */
export const validateTourForm = (tourData) => {
    const errors = {};

    // Validate required fields
    if (!tourData.kunde) {
        errors.kunde = 'Kunde ist ein Pflichtfeld';
    }

    if (!tourData.tourdatum) {
        errors.tourdatum = 'Tourdatum ist ein Pflichtfeld';
    }

    // Validate numeric fields
    const numericFields = [
        'vereinbarter_preis_sub', 
        'rohertrag', 
        'dieselfloater_procent', 
        'maut_procent', 
        'brutto', 
        'kilometerpreise'
    ];

    numericFields.forEach(field => {
        if (tourData[field] !== undefined && isNaN(tourData[field])) {
            errors[field] = `${field} muss eine Zahl sein`;
        }
    });

    return {
        isValid: Object.keys(errors).length === 0,
        errors
    };
};

/**
 * Validate route form data
 * @param {object} routeData - Route form data
 * @returns {object} Validation result
 */
export const validateRouteForm = (routeData) => {
    const errors = {};

    // Validate required fields
    if (!routeData.adresse) {
        errors.adresse = 'Adresse ist ein Pflichtfeld';
    }

    if (!routeData.erwartete_ankunftzeit) {
        errors.erwartete_ankunftzeit = 'Erwartete Ankunftzeit ist ein Pflichtfeld';
    }

    // Validate numeric fields
    const numericFields = [
        'strecke_kilometer', 
        'gewicht', 
        'menge'
    ];

    numericFields.forEach(field => {
        if (routeData[field] !== undefined && isNaN(routeData[field])) {
            errors[field] = `${field} muss eine Zahl sein`;
        }
    });

    return {
        isValid: Object.keys(errors).length === 0,
        errors
    };
};

/**
 * Validate address form data
 * @param {object} addressData - Address form data
 * @returns {object} Validation result
 */
export const validateAddressForm = (addressData) => {
    const errors = {};

    // Validate required fields
    const requiredFields = [
        'kurzname', 
        'firma_pers', 
        'strasse', 
        'plz', 
        'ort', 
        'land'
    ];

    requiredFields.forEach(field => {
        if (!addressData[field]) {
            errors[field] = `${field} ist ein Pflichtfeld`;
        }
    });

    // Validate coordinates if provided
    if (addressData.koordinaten) {
        const coordinateValidation = validateCoordinates(addressData.koordinaten);
        if (!coordinateValidation.valid) {
            errors.koordinaten = coordinateValidation.error;
        }
    }

    return {
        isValid: Object.keys(errors).length === 0,
        errors,
        formattedData: {
            ...addressData,
            koordinaten: addressData.koordinaten 
                ? validateCoordinates(addressData.koordinaten).formatted 
                : addressData.koordinaten
        }
    };
};
