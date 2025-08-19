import React, { useState, useEffect, useRef, useCallback } from 'react';
import PropTypes from 'prop-types';
import { FaSave, FaTimes } from 'react-icons/fa';
import pb from '@services/pocketbase';

const KATEGORIEN = [
    'Kühlauflieger',
    'Planenauflieger',
    'Sattelauflieger',
    'Tankauflieger'
];

const ModalAuflieger = ({
    isOpen = false,
    onClose,
    initialData = {},
    onSuccess = () => {} 
}) => {
    const initialDataRef = useRef(initialData);

    const createInitialState = useCallback((data = {}) => ({
        kennzeichen: data?.kennzeichen || '',
        FIN: data?.FIN || '',
        kategorie: data?.kategorie || '',
        hersteller: data?.hersteller || '',
        modell: data?.modell || '',
        baujahr: data?.baujahr || '',
        erstzulassung: data?.erstzulassung || '',
        kaeltemaschine: data?.kaeltemaschine ?? false,
        RTI_schluessel: data?.RTI_schluessel || '',
        versicherung: data?.versicherung || '',
        versicherungsnummer: data?.versicherungsnummer || '',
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

    const handleChange = (field) => (event) => {
        const value = event.target.type === 'checkbox' 
            ? event.target.checked 
            : event.target.value;
        
        setFormData(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!pb) {
            setError('Database connection not initialized');
            return;
        }

        setLoading(true);
        setError(null);
        setValidationErrors({});

        try {
            const data = {
                ...formData,
                active: Boolean(formData.active)
            };

            let result;
            if (initialData.id) {
                result = await pb.collection('auflieger').update(initialData.id, data);
            } else {
                result = await pb.collection('auflieger').create(data);
            }

            onSuccess(result);
            onClose();
        } catch (err) {
            console.error('Error submitting form:', err);
            setError('Ein Fehler ist aufgetreten. Bitte versuchen Sie es später erneut.');
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content">
                <div className="modal-header">
                    <h3>{initialData.id ? 'Auflieger bearbeiten' : 'Neuer Auflieger'}</h3>
                    <button className="modal-close" onClick={onClose} title="Abbrechen">
                        <FaTimes />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="auflieger-form">
                    <div className="form-grid">
                        {/* Kennzeichen */}
                        <div className={`form-group ${validationErrors.kennzeichen ? 'error' : ''}`}>
                            <label>Kennzeichen *</label>
                            <input
                                type="text"
                                value={formData.kennzeichen}
                                onChange={handleChange('kennzeichen')}
                                disabled={loading}
                                style={{ textTransform: 'uppercase' }}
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
                                style={{ textTransform: 'uppercase' }}
                            />
                        </div>

                        {/* Kategorie */}
                        <div className="form-group">
                            <label>Kategorie</label>
                            <select
                                value={formData.kategorie}
                                onChange={handleChange('kategorie')}
                                disabled={loading}
                            >
                                <option value="">Bitte auswählen</option>
                                {KATEGORIEN.map((kat) => (
                                    <option key={kat} value={kat}>{kat}</option>
                                ))}
                            </select>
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
                                min="1970"
                                max="2060"
                                value={formData.baujahr}
                                onChange={handleChange('baujahr')}
                                disabled={loading}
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

                        {/* Kältemaschine */}
                        <div className="form-group">
                            <label>Kältemaschine</label>
                            <input
                                type="checkbox"
                                checked={formData.kaeltemaschine}
                                onChange={handleChange('kaeltemaschine')}
                                disabled={loading}
                            />
                        </div>

                        {/* RTI-Schlüssel */}
                        <div className="form-group">
                            <label>RTI-Schlüssel</label>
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

                    {error && <div className="error-message">{error}</div>}

                    <div className="form-actions">
                        <button 
                            type="submit" 
                            className="button-primary"
                            disabled={loading}
                        >
                            {loading ? (
                                <span className="spinner"></span>
                            ) : (
                                <>
                                    <FaSave /> Speichern
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

ModalAuflieger.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    initialData: PropTypes.object,
    onSuccess: PropTypes.func
};

export default React.memo(ModalAuflieger);
