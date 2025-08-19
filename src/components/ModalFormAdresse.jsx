import React, { useState, useEffect, useCallback, useRef } from 'react';
import PropTypes from 'prop-types';
import { FaSave, FaTimes, FaMapMarkerAlt } from 'react-icons/fa';
import pb from '@services/pocketbase';
import { geocodeAddressDebounced as geocodeAddress } from '@utils/tomtomGeocode';


const ModalAdresse = ({
    isOpen = false,
    onClose = () => {},
    initialData = {},
    onSuccess = () => {},
    laender = []
}) => {
    const renderCount = useRef(0);
    const initialDataRef = useRef(initialData);

    const createInitialState = useCallback((data = {}) => {
        const initialState = {
            kurzname: data.kurzname || '',
            firma_pers: data.firma_pers || '',
            strasse: data.strasse || '',
            plz: data.plz || '',
            ort: data.ort || '',
            land: data.land || '',
            koordinaten: data.koordinaten || '',
            tour: data.tour ?? false,
            kunde: data.kunde ?? false,
            mitarbeiter: data.mitarbeiter ?? false,
            active: data.active ?? true
        };
        if (import.meta.env.DEV) {
            // console.log('Initial State Created', initialState);
        }
        return initialState;
    }, []); // Empty dependency array since it doesn't depend on any props or state

    // Initialize form data only once with initialData
    const [formData, setFormData] = useState(() => createInitialState(initialData));
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [validationErrors, setValidationErrors] = useState({});
    const [geocoding, setGeocoding] = useState(false);
    const [successMessage, setSuccessMessage] = useState(null);

    // Update initialDataRef when initialData changes
    useEffect(() => {
        initialDataRef.current = initialData;
    }, [initialData]);

    // Reset form when modal opens with new data
    useEffect(() => {
        if (isOpen) {
            setFormData(createInitialState(initialDataRef.current));
            setError(null);
            setValidationErrors({});
        }
    }, [isOpen, createInitialState]); // Remove initialData from dependencies

    // Debug logging - only in development and only when relevant props change
    useEffect(() => {
        if (import.meta.env.DEV) {
            renderCount.current += 1;
            // console.log('ModalAdresse Render', {
            //     renderCount: renderCount.current,
            //     isOpen,
            //     initialData: initialDataRef.current,
            //     laenderCount: laender.length
            // });
        }
    }, [isOpen, laender.length]); // Remove initialData from dependencies, use ref instead

    // Comprehensive change handler with explicit type handling
    const handleChange = useCallback((field) => (event) => {
        const value = event.target.type === 'checkbox' 
            ? event.target.checked 
            : event.target.value;

        if (import.meta.env.DEV) {
            // console.log('Input Change', { 
            //     field, 
            //     value, 
            //     type: event.target.type 
            // });
        }

        setFormData(prev => {
            const newState = {
                ...prev,
                [field]: value
            };
            if (import.meta.env.DEV) {
                // console.log('Updated Form State', newState);
            }
            return newState;
        });
    }, []); // Empty dependency array since it doesn't depend on any props or state

    // Validate coordinates format
    /*
    const validateCoordinates = useCallback((coord) => {
        if (!coord) return true; // Optional field
        const regex = /^-?\d{1,3}\.\d{1,7},-?\d{1,3}\.\d{1,7}$/;
        return regex.test(coord);
    }, []); // Empty dependency array since it's a pure function
    */
    
    // Temporary bypass for coordinate validation
    const validateCoordinates = useCallback(() => true, []);

    const handleGeocodeClick = useCallback(async () => {
        if (!formData.strasse || !formData.plz || !formData.ort || !formData.land) {
            setError('Bitte füllen Sie zuerst Straße, PLZ, Ort und Land aus');
            return;
        }
        
        try {
            setGeocoding(true);
            setError(null);
            
            // Find the selected country object to get its ISO code and name
            const selectedCountry = laender.find(c => c.id === formData.land);
            
            if (!selectedCountry || !selectedCountry.iso_code) {
                setError(`Ungültiges Land ausgewählt: ${formData.land}`);
                return;
            }
            
            // Create address object with all components
            const address = {
                strasse: formData.strasse,
                plz: formData.plz,
                ort: formData.ort,
                land: selectedCountry.iso_code, // Use ISO code instead of ID
                landName: selectedCountry.name // Include for error reporting
            };
            
            // Clear any previous coordinates before geocoding
            setFormData(prev => ({
                ...prev,
                koordinaten: ''
            }));
            
            // Log the address being geocoded
            if (import.meta.env.DEV) {
                console.log('Geocoding address:', address);
            }
            
            const coordinates = await geocodeAddress(address);
            
            if (coordinates) {
                // Update coordinates only if we got a valid response
                setFormData(prev => ({
                    ...prev,
                    koordinaten: `${coordinates.lat},${coordinates.lon}`
                }));
                setSuccessMessage('Koordinaten erfolgreich ermittelt');
                setTimeout(() => setSuccessMessage(null), 3000);
            } else {
                setError('Koordinaten konnten nicht für diese Adresse gefunden werden');
            }
        } catch (error) {
            setError('Fehler beim Abrufen der Koordinaten. Bitte versuchen Sie es später erneut.');
            console.error('TomTom Geocoding error:', error);
        } finally {
            setGeocoding(false);
        }
    }, [formData.strasse, formData.plz, formData.ort, formData.land, laender, formData]);

    const handleSubmit = useCallback(async (e) => {
        e.preventDefault();
        
        // Validate coordinates format if present
        if (formData.koordinaten && !validateCoordinates(formData.koordinaten)) {
            setValidationErrors(prev => ({
                ...prev,
                koordinaten: 'Ungültiges Format. Beispiel: 51.165691,10.451526'
            }));
            return;
        }
        
        setLoading(true);
        setError(null);
        
        try {
            // Verify PocketBase initialization
            if (!pb || !pb.collection) {
                throw new Error('PocketBase client not properly initialized');
            }
            
            // Prepare data with coordinates
            const submissionData = {
                ...formData,
                koordinaten: formData.koordinaten || null
            };
            
            console.log('Submitting to PocketBase:', {
                operation: initialDataRef.current?.id ? 'update' : 'create',
                data: submissionData
            });
            
            let result;
            if (initialDataRef.current?.id) {
                result = await pb.collection('adresse').update(initialDataRef.current.id, submissionData);
            } else {
                result = await pb.collection('adresse').create(submissionData);
            }
            
            console.log('PocketBase operation successful:', result);
            
            if (typeof onSuccess === 'function') {
                await onSuccess(result);
            }
            
            onClose();
        } catch (error) {
            console.error('Submission error:', error);
            setError(error.message || 'Fehler beim Speichern der Adresse');
            
            // Handle PocketBase validation errors
            if (error.data?.data) {
                const validationErrors = {};
                Object.entries(error.data.data).forEach(([field, { message }]) => {
                    validationErrors[field] = message;
                });
                setValidationErrors(validationErrors);
            }
        } finally {
            setLoading(false);
        }
    }, [formData, onSuccess, onClose, validateCoordinates, pb]);

    // Render nothing if modal is closed
    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content">
                <div className="modal-header">
                    <h3>{initialDataRef.current.id ? 'Adresse bearbeiten' : 'Neue Adresse anlegen'}</h3>
                    <button className="modal-close" onClick={onClose} title="Abbrechen">
                        <FaTimes />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="address-form">
                    <div className="form-grid">
                        {/* Kurzname */}
                        <div className={`form-group ${validationErrors.kurzname ? 'error' : ''}`}>
                            <label>Kurzname *</label>
                            <input
                                type="text"
                                value={formData.kurzname}
                                onChange={handleChange('kurzname')}
                                disabled={loading}
                                maxLength={255}
                            />
                            {validationErrors.kurzname && 
                                <span className="error-text">{validationErrors.kurzname}</span>}
                        </div>

                        {/* Firma/Name */}
                        <div className={`form-group ${validationErrors.firma_pers ? 'error' : ''}`}>
                            <label>Firma/Name *</label>
                            <input
                                type="text"
                                value={formData.firma_pers}
                                onChange={handleChange('firma_pers')}
                                disabled={loading}
                                maxLength={255}
                            />
                            {validationErrors.firma_pers && 
                                <span className="error-text">{validationErrors.firma_pers}</span>}
                        </div>

                        {/* Address Line */}
                        <div className="form-group">
                            <label>Straße</label>
                            <input
                                type="text"
                                value={formData.strasse}
                                onChange={handleChange('strasse')}
                                disabled={loading}
                                maxLength={255}
                            />
                        </div>

                        {/* PLZ/Ort */}
                        <div className="form-row">
                            <div className={`form-group ${validationErrors.plz ? 'error' : ''}`}>
                                <label>PLZ *</label>
                                <input
                                    type="text"
                                    value={formData.plz}
                                    onChange={handleChange('plz')}
                                    disabled={loading}
                                    maxLength={10}
                                />
                                {validationErrors.plz && 
                                    <span className="error-text">{validationErrors.plz}</span>}
                            </div>

                            <div className={`form-group ${validationErrors.ort ? 'error' : ''}`}>
                                <label>Ort *</label>
                                <input
                                    type="text"
                                    value={formData.ort}
                                    onChange={handleChange('ort')}
                                    disabled={loading}
                                    maxLength={255}
                                />
                                {validationErrors.ort && 
                                    <span className="error-text">{validationErrors.ort}</span>}
                            </div>
                        </div>

                        {/* Land */}
                        <div className={`form-group ${validationErrors.land ? 'error' : ''}`}>
                            <label>Land *</label>
                            <select
                                value={formData.land}
                                onChange={handleChange('land')}
                                disabled={loading}
                            >
                                <option value="">Land auswählen</option>
                                {laender.map(land => (
                                    <option key={land.id} value={land.id}>
                                        {land.name}
                                    </option>
                                ))}
                            </select>
                            {validationErrors.land && 
                                <span className="error-text">{validationErrors.land}</span>}
                        </div>

                        {/* Koordinaten */}
                        <div className={`form-group ${validationErrors.koordinaten ? 'error' : ''}`}>
                            <label className="label-with-button">
                                <FaMapMarkerAlt /> Koordinaten
                                <small> (Optional, Format: Breitengrad,Längengrad)</small>
                                <button 
                                    type="button" 
                                    onClick={handleGeocodeClick}
                                    disabled={geocoding || loading || !formData.strasse || !formData.plz || !formData.ort || !formData.land}
                                    className="label-button"
                                    title="Koordinaten automatisch ermitteln (PLZ, Ort, Land müssen ausgefüllt sein)"
                                >
                                    {geocoding ? (
                                        <div className="spinner"></div>
                                    ) : (
                                        <FaMapMarkerAlt />
                                    )}
                                </button>
                            </label>
                            <input
                                type="text"
                                value={formData.koordinaten}
                                onChange={handleChange('koordinaten')}
                                placeholder="z.B. 51.165691,10.451526"
                                disabled={loading || geocoding}
                                maxLength={30}
                            />
                            {validationErrors.koordinaten && 
                                <span className="error-text">{validationErrors.koordinaten}</span>}
                            {error && <span className="error-text">{error}</span>}
                            {successMessage && 
                                <span className="success-text">{successMessage}</span>}
                        </div>

                        {/* Checkboxes */}
                        <div className="form-row checkbox-group">
                            <div className="form-group checkbox-container">
                                <input
                                    type="checkbox"
                                    checked={formData.tour}
                                    onChange={handleChange('tour')}
                                    disabled={loading}
                                    id="tour-checkbox"
                                />
                                <label htmlFor="tour-checkbox">Tour</label>
                            </div>
                            <div className="form-group checkbox-container">
                                <input
                                    type="checkbox"
                                    checked={formData.kunde}
                                    onChange={handleChange('kunde')}
                                    disabled={loading}
                                    id="kunde-checkbox"
                                />
                                <label htmlFor="kunde-checkbox">Kunde</label>
                            </div>
                            <div className="form-group checkbox-container">
                                <input
                                    type="checkbox"
                                    checked={formData.mitarbeiter}
                                    onChange={handleChange('mitarbeiter')}
                                    disabled={loading}
                                    id="mitarbeiter-checkbox"
                                />
                                <label htmlFor="mitarbeiter-checkbox">Mitarbeiter</label>
                            </div>
                            <div className="form-group checkbox-container">
                                <input
                                    type="checkbox"
                                    checked={formData.active}
                                    onChange={handleChange('active')}
                                    disabled={loading}
                                    id="active-checkbox"
                                />
                                <label htmlFor="active-checkbox">Aktiv</label>
                            </div>
                        </div>
                    </div>

                    {/* Error Display */}
                    {error && (
                        <div className="error-message">
                            {error}
                        </div>
                    )}

                    {/* Action Buttons */}
                    <div className="modal-actions">
                        <button 
                            type="button" 
                            onClick={onClose} 
                            disabled={loading}
                            className="cancel-button"
                        >
                            <FaTimes /> Abbrechen
                        </button>
                        <button 
                            type="submit" 
                            disabled={loading}
                            className="submit-button"
                        >
                            <FaSave /> Speichern
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

ModalAdresse.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    initialData: PropTypes.object,
    onSuccess: PropTypes.func,
    laender: PropTypes.array
};

export default React.memo(ModalAdresse);
