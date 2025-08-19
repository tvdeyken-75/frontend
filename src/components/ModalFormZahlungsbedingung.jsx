import { useState, useEffect, useCallback } from 'react';
import { FaSave, FaTimes, FaCalendarAlt, FaClock } from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@styles/modal-styles.css';
import PropTypes from 'prop-types';

const ModalFormZahlungsbedingung = ({ 
    isOpen, 
    onClose, 
    initialData = {}, 
    onSuccess 
}) => {
    // State for form data
    const [formData, setFormData] = useState({
        zahlungsfrist: '',
        anzahl_tagen: 0,
        beschreibung: '',
        active: true,
        ...initialData
    });
    
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [validationErrors, setValidationErrors] = useState({});

    // Handle form submission
    const handleSubmit = useCallback(async (e) => {
        e.preventDefault();
        
        setLoading(true);
        setError(null);
        setValidationErrors({});

        // Validate required fields
        const errors = {};
        if (!formData.zahlungsfrist.trim()) {
            errors.zahlungsfrist = 'Zahlungsfrist ist erforderlich';
        }
        if (formData.anzahl_tagen <= 0) {
            errors.anzahl_tagen = 'Gültige Anzahl von Tagen eingeben';
        }

        if (Object.keys(errors).length > 0) {
            setValidationErrors(errors);
            setLoading(false);
            return;
        }

        try {
            // Prepare data for submission
            const data = {
                zahlungsfrist: formData.zahlungsfrist.trim(),
                anzahl_tagen: Number(formData.anzahl_tagen),
                beschreibung: formData.beschreibung?.trim() || '',
                active: formData.active !== undefined ? formData.active : true
            };

            if (initialData.id) {
                await pb.collection('zahlungsbedingung').update(initialData.id, data);
            } else {
                await pb.collection('zahlungsbedingung').create(data);
            }

            onSuccess?.();
            onClose();
        } catch (err) {
            setError(err.message || 'Fehler beim Speichern der Zahlungsbedingung');
        } finally {
            setLoading(false);
        }
    }, [formData, initialData.id, onClose, onSuccess]);

    // Reset form when opening/closing
    useEffect(() => {
        if (isOpen) {
            setFormData({
                zahlungsfrist: '',
                anzahl_tagen: 0,
                beschreibung: '',
                active: true,
                ...initialData
            });
            setError(null);
            setValidationErrors({});
        }
    }, [isOpen, initialData]);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content">
                <div className="modal-header">
                    <h3>
                        <FaCalendarAlt /> 
                        {initialData.id ? 'Zahlungsbedingung bearbeiten' : 'Neue Zahlungsbedingung'}
                    </h3>
                    <button className="modal-close" onClick={onClose} title="Abbrechen">
                        <FaTimes />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="zahlungsbedingung-form">
                    <div className="form-grid">
                        {/* Zahlungsfrist */}
                        <div className={`form-group ${validationErrors.zahlungsfrist ? 'error' : ''}`}>
                            <label>Zahlungsfrist *</label>
                            <input
                                type="text"
                                value={formData.zahlungsfrist}
                                onChange={(e) => setFormData({...formData, zahlungsfrist: e.target.value})}
                                disabled={loading}
                                placeholder="z.B. Netto 30 Tage"
                            />
                            {validationErrors.zahlungsfrist && 
                                <span className="error-text">{validationErrors.zahlungsfrist}</span>}
                        </div>

                        {/* Anzahl Tagen */}
                        <div className={`form-group ${validationErrors.anzahl_tagen ? 'error' : ''}`}>
                            <label>
                                <FaClock /> Anzahl Tage *
                            </label>
                            <input
                                type="number"
                                value={formData.anzahl_tagen}
                                onChange={(e) => setFormData({...formData, anzahl_tagen: e.target.value})}
                                disabled={loading}
                                placeholder="Zahlungszeitraum in Tagen"
                                min="1"
                            />
                            {validationErrors.anzahl_tagen && 
                                <span className="error-text">{validationErrors.anzahl_tagen}</span>}
                        </div>

                        {/* Beschreibung */}
                        <div className="form-group full-width">
                            <label>Beschreibung</label>
                            <textarea
                                value={formData.beschreibung}
                                onChange={(e) => setFormData({...formData, beschreibung: e.target.value})}
                                disabled={loading}
                                rows="3"
                                placeholder="Zusätzliche Informationen zu den Zahlungsbedingungen"
                            />
                        </div>

                        {/* Active Status */}
                        <div className="form-group">
                            <label>
                                <input
                                    type="checkbox"
                                    checked={formData.active}
                                    onChange={(e) => setFormData({...formData, active: e.target.checked})}
                                    disabled={loading}
                                />
                                Aktiv
                            </label>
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

ModalFormZahlungsbedingung.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    initialData: PropTypes.object,
    onSuccess: PropTypes.func.isRequired
};

export default ModalFormZahlungsbedingung;
