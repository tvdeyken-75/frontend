import { useState, useEffect, useRef, useCallback } from 'react';
import PropTypes from 'prop-types';
import { FaSave, FaTimes, FaGasPump } from 'react-icons/fa';
import pb from '@services/pocketbase';

const ModalDieselfloater = ({ 
    isOpen = false, 
    onClose = () => {}, 
    initialData = {}, 
    onSuccess = () => {} 
}) => {
    const initialDataRef = useRef(initialData);

    // --- Utility functions for number formatting and parsing ---
    function toEuropeanFormat(number) {
        if (typeof number !== 'number' || isNaN(number)) return '';
        return number.toFixed(2).replace('.', ',');
    }
    function toUSFormat(str) {
        if (typeof str === 'number') return str.toString();
        if (!str) return '';
        let clean = str.replace(',', '.').replace(/[^0-9.]/g, '');
        const dotIndex = clean.indexOf('.');
        if (dotIndex !== -1) {
            clean = clean.slice(0, dotIndex + 1) + clean.slice(dotIndex + 1).replace(/\./g, '');
        }
        return clean;
    }
    // Convert any date string to YYYY-MM-DD for input type="date"
    function toDateInputFormat(dateStr) {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return '';
        return d.toISOString().slice(0, 10);
    }

    const createInitialState = useCallback((data = {}) => ({
        dieselpreise: data?.dieselpreise || '',
        dieselfloater: data?.dieselfloater || '',
        von_datum: toDateInputFormat(data?.von_datum),
        bis_datum: toDateInputFormat(data?.bis_datum),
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
        const value = event.target.value;
        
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
        
        // Minimal validation: just check for numbers and range
        const dieselpreise = parseFloat(toUSFormat(formData.dieselpreise));
        const dieselfloater = parseFloat(toUSFormat(formData.dieselfloater));

        if (isNaN(dieselpreise) || dieselpreise <= 0) {
            errors.dieselpreise = 'Ungültiger Dieselpreis';
        }
        if (isNaN(dieselfloater) || dieselfloater < 0 || dieselfloater > 100) {
            errors.dieselfloater = 'Dieselfloater muss zwischen 0 und 100% liegen';
        }

        if (!formData.von_datum) {
            errors.von_datum = 'Von-Datum ist erforderlich';
        }
        if (!formData.bis_datum) {
            errors.bis_datum = 'Bis-Datum ist erforderlich';
        }
        if (formData.von_datum && formData.bis_datum && 
            new Date(formData.von_datum) > new Date(formData.bis_datum)) {
            errors.bis_datum = 'Bis-Datum muss nach Von-Datum liegen';
        }

        if (Object.keys(errors).length > 0) {
            setValidationErrors(errors);
            setLoading(false);
            return;
        }

        try {
            const data = {
                ...formData,
                dieselpreise: dieselpreise, // as number
                dieselfloater: dieselfloater, // as number
                active: Boolean(formData.active)
            };

            // Detailed debug log: see exactly what is submitted
            console.log('DEBUG SUBMIT', {
                dieselpreise,
                dieselfloater,
                typeofDieselpreise: typeof dieselpreise,
                typeofDieselfloater: typeof dieselfloater,
                data,
            });

            let result;
            if (initialDataRef.current.id) {
                result = await pb.collection('dieselfloater').update(initialDataRef.current.id, data);
            } else {
                result = await pb.collection('dieselfloater').create(data);
            }

            if (import.meta.env.DEV) {
                console.log('Submission successful:', result);
            }

            onSuccess(result);
            onClose();
        } catch (err) {
            console.error('Submission error:', err);
            setError(err.message || 'Fehler beim Speichern des Dieselfloaters');
        } finally {
            setLoading(false);
        }
    }, [formData, loading, onSuccess, onClose]);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content">
                <div className="modal-header">
                    <h3>{initialDataRef.current.id ? 'Dieselfloater bearbeiten' : 'Neuer Dieselfloater'}</h3>
                    <button className="modal-close" onClick={onClose} title="Abbrechen">
                        <FaTimes />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="form-grid">
                        {/* Dieselpreise */}
                        <div className={`form-group ${validationErrors.dieselpreise ? 'error' : ''}`}>
                            <label>
                                <FaGasPump /> Dieselpreis (€/Liter) *
                            </label>
                            <input
                                type="text"
                                inputMode="decimal"
                                value={typeof formData.dieselpreise === 'number' ? toEuropeanFormat(formData.dieselpreise) : formData.dieselpreise}
                                onChange={e => {
                                    let val = e.target.value.replace(/[^\d.,]/g, '');
                                    // Allow only one comma or dot
                                    val = val.replace(/(,|\.){2,}/g, '$1');
                                    setFormData(prev => ({ ...prev, dieselpreise: val }));
                                }}
                                disabled={loading}
                                placeholder="z.B. 1,75"
                            />
                            {validationErrors.dieselpreise && 
                                <span className="error-text">{validationErrors.dieselpreise}</span>}
                        </div>

                        {/* Dieselfloater */}
                        <div className={`form-group ${validationErrors.dieselfloater ? 'error' : ''}`}>
                            <label>Dieselfloater (%) *</label>
                            <input
                                type="text"
                                inputMode="decimal"
                                value={typeof formData.dieselfloater === 'number' ? toEuropeanFormat(formData.dieselfloater) : formData.dieselfloater}
                                onChange={e => {
                                    let val = e.target.value.replace(/[^\d.,]/g, '');
                                    val = val.replace(/(,|\.){2,}/g, '$1');
                                    setFormData(prev => ({ ...prev, dieselfloater: val }));
                                }}
                                disabled={loading}
                                placeholder="z.B. 1,50"
                            />
                            {validationErrors.dieselfloater && 
                                <span className="error-text">{validationErrors.dieselfloater}</span>}
                        </div>

                        {/* Von Datum */}
                        <div className={`form-group ${validationErrors.von_datum ? 'error' : ''}`}>
                            <label>Gültig von *</label>
                            <input
                                type="date"
                                value={formData.von_datum}
                                onChange={handleChange('von_datum')}
                                disabled={loading}
                            />
                            {validationErrors.von_datum && 
                                <span className="error-text">{validationErrors.von_datum}</span>}
                        </div>

                        {/* Bis Datum */}
                        <div className={`form-group ${validationErrors.bis_datum ? 'error' : ''}`}>
                            <label>Gültig bis *</label>
                            <input
                                type="date"
                                value={formData.bis_datum}
                                onChange={handleChange('bis_datum')}
                                disabled={loading}
                            />
                            {validationErrors.bis_datum && 
                                <span className="error-text">{validationErrors.bis_datum}</span>}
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

ModalDieselfloater.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    initialData: PropTypes.shape({
        id: PropTypes.string,
        dieselpreise: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        dieselfloater: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        von_datum: PropTypes.string,
        bis_datum: PropTypes.string,
        active: PropTypes.bool
    }),
    onSuccess: PropTypes.func
};

export default ModalDieselfloater;
