import { useState, useEffect, useRef, useCallback } from 'react';
import PropTypes from 'prop-types';
import { FaSave, FaTimes } from 'react-icons/fa';
import pb from '@services/pocketbase';

const KRAFTSTOFF_ARTEN = [
    'Diesel',
    'Benzin',
    'Elektro',
    'Hybrid'
];

const currentYear = new Date().getFullYear();

const ModalFahrzeug = ({ 
    isOpen = false, 
    onClose = () => {}, 
    initialData = {}, 
    onSuccess = () => {} 
}) => {
    const initialDataRef = useRef(initialData);

    const createInitialState = useCallback((data = {}) => ({
        kennzeichen: data?.kennzeichen || '',
        FIN: data?.FIN || '',
        hersteller: data?.hersteller || '',
        modell: data?.modell || '',
        baujahr: data?.baujahr || '',
        erstzulassung: data?.erstzulassung || '',
        kraftstoff: data?.kraftstoff || '',
        RTI_schluessel: data?.RTI_schluessel || '',
        versicherung: data?.versicherung || '',
        versicherungsnummer: data?.versicherungsnummer || '',
        tollcollect: data?.tollcollect ?? false,
        tollcollect_datum: data?.tollcollect_datum || '',
        active: data?.active ?? true
    }), []);

    const [formData, setFormData] = useState(() => createInitialState(initialData));
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [validationErrors, setValidationErrors] = useState({});

    // Update ref when initialData changes
    useEffect(() => {
        initialDataRef.current = initialData;
    }, [initialData]);

    // Reset form when modal opens
    useEffect(() => {
        if (!isOpen) return;
        setFormData(createInitialState(initialDataRef.current));
        setError(null);
        setValidationErrors({});
    }, [isOpen, createInitialState]);

    const handleChange = useCallback((field) => (event) => {
        const value = event.target.type === 'checkbox' 
            ? event.target.checked 
            : event.target.value;
        
        if (import.meta.env.DEV) {
            console.log('Input Change:', { field, value });
        }

        setFormData(prev => {
            const newState = {
                ...prev,
                [field]: value
            };
            if (import.meta.env.DEV) {
                console.log('Updated Form State:', newState);
            }
            return newState;
        });
    }, []);

    const handleSubmit = useCallback(async (e) => {
        e.preventDefault();
        if (loading) return;

        setLoading(true);
        setError(null);
        setValidationErrors({});

        // Validate required fields
        const errors = {};
        if (!formData.kennzeichen.trim()) {
            errors.kennzeichen = 'Kennzeichen ist erforderlich';
        }
        
        // Validate Baujahr
        if (formData.baujahr) {
            const year = parseInt(formData.baujahr);
            if (isNaN(year) || year < 1970 || year > currentYear + 1) {
                errors.baujahr = `Baujahr muss zwischen 1970 und ${currentYear + 1} liegen`;
            }
        }

        // Validate Tollcollect date if checkbox is checked
        if (formData.tollcollect && !formData.tollcollect_datum) {
            errors.tollcollect_datum = 'Datum für Tollcollect ist erforderlich';
        }

        if (Object.keys(errors).length > 0) {
            setValidationErrors(errors);
            setLoading(false);
            return;
        }

        try {
            const data = {
                ...formData,
                kennzeichen: formData.kennzeichen.trim().toUpperCase(),
                FIN: formData.FIN.trim().toUpperCase(),
                baujahr: formData.baujahr ? parseInt(formData.baujahr) : null,
                tollcollect: Boolean(formData.tollcollect),
                active: Boolean(formData.active)
            };

            if (import.meta.env.DEV) {
                console.log('Submitting data:', data);
            }

            let result;
            if (initialDataRef.current.id) {
                result = await pb.collection('fahrzeug').update(initialDataRef.current.id, data);
            } else {
                result = await pb.collection('fahrzeug').create(data);
            }

            if (import.meta.env.DEV) {
                console.log('Submission successful:', result);
            }

            onSuccess(result);
            onClose();
        } catch (err) {
            console.error('Submission error:', err);
            setError(err.message || 'Fehler beim Speichern des Fahrzeugs');
        } finally {
            setLoading(false);
        }
    }, [formData, loading, onSuccess, onClose]);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content">
                <div className="modal-header">
                    <h3>{initialDataRef.current.id ? 'Fahrzeug bearbeiten' : 'Neues Fahrzeug'}</h3>
                    <button className="modal-close" onClick={onClose} title="Abbrechen">
                        <FaTimes />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="form-grid">
                        {/* Kennzeichen */}
                        <div className={`form-group ${validationErrors.kennzeichen ? 'error' : ''}`}>
                            <label>Kennzeichen *</label>
                            <input
                                type="text"
                                value={formData.kennzeichen}
                                onChange={handleChange('kennzeichen')}
                                disabled={loading}
                                placeholder="z.B. HH-AB 123"
                            />
                            {validationErrors.kennzeichen && 
                                <span className="error-text">{validationErrors.kennzeichen}</span>}
                        </div>

                        {/* FIN */}
                        <div className="form-group">
                            <label>FIN</label>
                            <input
                                type="text"
                                value={formData.FIN}
                                onChange={handleChange('FIN')}
                                disabled={loading}
                                placeholder="Fahrzeug-Identifikationsnummer"
                            />
                        </div>

                        {/* Hersteller */}
                        <div className="form-group">
                            <label>Hersteller</label>
                            <input
                                type="text"
                                value={formData.hersteller}
                                onChange={handleChange('hersteller')}
                                disabled={loading}
                            />
                        </div>

                        {/* Modell */}
                        <div className="form-group">
                            <label>Modell</label>
                            <input
                                type="text"
                                value={formData.modell}
                                onChange={handleChange('modell')}
                                disabled={loading}
                            />
                        </div>

                        {/* Baujahr */}
                        <div className={`form-group ${validationErrors.baujahr ? 'error' : ''}`}>
                            <label>Baujahr</label>
                            <input
                                type="number"
                                value={formData.baujahr}
                                onChange={handleChange('baujahr')}
                                disabled={loading}
                                min="1970"
                                max={currentYear + 1}
                            />
                            {validationErrors.baujahr && 
                                <span className="error-text">{validationErrors.baujahr}</span>}
                        </div>

                        {/* Erstzulassung */}
                        <div className="form-group">
                            <label>Erstzulassung</label>
                            <input
                                type="date"
                                value={formData.erstzulassung}
                                onChange={handleChange('erstzulassung')}
                                disabled={loading}
                            />
                        </div>

                        {/* Kraftstoff */}
                        <div className="form-group">
                            <label>Kraftstoff</label>
                            <select
                                value={formData.kraftstoff}
                                onChange={handleChange('kraftstoff')}
                                disabled={loading}
                            >
                                <option value="">Auswählen</option>
                                {KRAFTSTOFF_ARTEN.map(option => (
                                    <option key={option} value={option}>{option}</option>
                                ))}
                            </select>
                        </div>

                        {/* RTI Schlüssel */}
                        <div className="form-group">
                            <label>RTI Schlüssel</label>
                            <input
                                type="text"
                                value={formData.RTI_schluessel}
                                onChange={handleChange('RTI_schluessel')}
                                disabled={loading}
                            />
                        </div>

                        {/* Versicherung */}
                        <div className="form-group">
                            <label>Versicherung</label>
                            <input
                                type="text"
                                value={formData.versicherung}
                                onChange={handleChange('versicherung')}
                                disabled={loading}
                            />
                        </div>

                        {/* Versicherungsnummer */}
                        <div className="form-group">
                            <label>Versicherungsnummer</label>
                            <input
                                type="text"
                                value={formData.versicherungsnummer}
                                onChange={handleChange('versicherungsnummer')}
                                disabled={loading}
                            />
                        </div>

                        {/* Tollcollect */}
                        <div className="form-group">
                            <label>Toll Collect</label>
                            <input
                                type="checkbox"
                                checked={formData.tollcollect}
                                onChange={handleChange('tollcollect')}
                                disabled={loading}
                            />
                        </div>

                        {/* Tollcollect Datum */}
                        {formData.tollcollect && (
                            <div className={`form-group ${validationErrors.tollcollect_datum ? 'error' : ''}`}>
                                <label>Tollcollect Datum</label>
                                <input
                                    type="date"
                                    value={formData.tollcollect_datum}
                                    onChange={handleChange('tollcollect_datum')}
                                    disabled={loading}
                                />
                                {validationErrors.tollcollect_datum && 
                                    <span className="error-text">{validationErrors.tollcollect_datum}</span>}
                            </div>
                        )}

                        {/* Aktiv */}
                        <div className="form-group">
                            <label>Aktiv</label>
                            <input
                                type="checkbox"
                                checked={formData.active}
                                onChange={handleChange('active')}
                                disabled={loading}
                            />
                        </div>
                    </div>

                    <div className="form-group full-width">
                        <div className="button-group">
                            <button 
                                type="submit" 
                                className="primary" 
                                disabled={loading}
                            >
                                <FaSave /> Speichern
                            </button>
                            <button 
                                type="button" 
                                className="secondary" 
                                onClick={onClose}
                                disabled={loading}
                            >
                                <FaTimes /> Abbrechen
                            </button>
                        </div>
                        {error && <div className="error-text">{error}</div>}
                    </div>
                </form>
            </div>
        </div>
    );
};

ModalFahrzeug.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    initialData: PropTypes.shape({
        id: PropTypes.string,
        kennzeichen: PropTypes.string,
        FIN: PropTypes.string,
        hersteller: PropTypes.string,
        modell: PropTypes.string,
        baujahr: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        erstzulassung: PropTypes.string,
        kraftstoff: PropTypes.string,
        RTI_schluessel: PropTypes.string,
        versicherung: PropTypes.string,
        versicherungsnummer: PropTypes.string,
        tollcollect: PropTypes.bool,
        tollcollect_datum: PropTypes.string,
        active: PropTypes.bool
    }),
    onSuccess: PropTypes.func
};

export default ModalFahrzeug;
