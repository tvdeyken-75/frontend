import { useState, useEffect, useCallback } from 'react';
import { FaSave, FaTimes, FaFileInvoice, FaInfoCircle } from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@styles/modal-styles.css';
import PropTypes from 'prop-types';

const ModalFormRechnungsposition = ({ 
    isOpen, 
    onClose, 
    initialData = {}, 
    rechnungId = null,  // The parent invoice ID
    onSuccess 
}) => {
    // State for form data
    const [formData, setFormData] = useState({
        volgnummer: 1,  // Default to first position
        leistung: '',
        leistungsdatum: new Date().toISOString().split('T')[0],
        beschreibung: '',
        gesamtbetrag: 0,
        info: false,
        info_spallte: '',
        ...initialData
    });
    
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [validationErrors, setValidationErrors] = useState({});

    // Fetch existing positions to determine next volgnummer
    const fetchExistingPositionen = useCallback(async () => {
        if (!rechnungId) return;

        try {
            const resultList = await pb.collection('rechnungsposition').getList(1, 50, {
                filter: `rechnungsnummer = "${rechnungId}"`,
                sort: '-volgnummer'
            });

            // If no existing positions, start at 1, else increment last position
            const nextVolgnummer = resultList.items.length > 0 
                ? resultList.items[0].volgnummer + 1 
                : 1;

            setFormData(prev => ({
                ...prev,
                volgnummer: nextVolgnummer
            }));
        } catch (err) {
            console.error('Fehler beim Laden der Rechnungspositionen', err);
        }
    }, [rechnungId]);

    // Handle form submission
    const handleSubmit = useCallback(async (e) => {
        e.preventDefault();
        
        // Validate that a parent invoice is selected
        if (!rechnungId) {
            setError('Bitte wählen Sie zuerst eine Rechnung aus');
            return;
        }

        setLoading(true);
        setError(null);
        setValidationErrors({});

        // Validate required fields
        const errors = {};
        if (!formData.leistung.trim()) {
            errors.leistung = 'Leistung ist erforderlich';
        }
        if (formData.gesamtbetrag <= 0) {
            errors.gesamtbetrag = 'Gültige Summe eingeben';
        }

        if (Object.keys(errors).length > 0) {
            setValidationErrors(errors);
            setLoading(false);
            return;
        }

        try {
            // Prepare data for submission
            const data = {
                rechnungsnummer: rechnungId,
                volgnummer: Number(formData.volgnummer),
                leistung: formData.leistung.trim(),
                leistungsdatum: formData.leistungsdatum,
                beschreibung: formData.beschreibung?.trim() || '',
                gesamtbetrag: Number(formData.gesamtbetrag).toFixed(2),
                info: formData.info || false,
                info_spallte: formData.info ? (formData.info_spallte?.trim() || '') : ''
            };

            if (initialData.id) {
                await pb.collection('rechnungsposition').update(initialData.id, data);
            } else {
                await pb.collection('rechnungsposition').create(data);
            }

            onSuccess?.();
            onClose();
        } catch (err) {
            setError(err.message || 'Fehler beim Speichern der Rechnungsposition');
        } finally {
            setLoading(false);
        }
    }, [formData, initialData.id, rechnungId, onClose, onSuccess]);

    // Reset form when opening/closing
    useEffect(() => {
        if (isOpen) {
            setFormData({
                volgnummer: 1,
                leistung: '',
                leistungsdatum: new Date().toISOString().split('T')[0],
                beschreibung: '',
                gesamtbetrag: 0,
                info: false,
                info_spallte: '',
                ...initialData
            });
            setError(null);
            setValidationErrors({});
            fetchExistingPositionen();
        }
    }, [isOpen, initialData, fetchExistingPositionen]);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content wide-modal">
                <div className="modal-header">
                    <h3>
                        <FaFileInvoice /> 
                        {initialData.id ? 'Rechnungsposition bearbeiten' : 'Neue Rechnungsposition'}
                    </h3>
                    <button className="modal-close" onClick={onClose} title="Abbrechen">
                        <FaTimes />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="rechnungsposition-form">
                    <div className="form-grid">
                        {/* Volgnummer */}
                        <div className="form-group">
                            <label>Positionsnummer</label>
                            <input
                                type="number"
                                value={formData.volgnummer}
                                onChange={(e) => setFormData({...formData, volgnummer: e.target.value})}
                                disabled={loading}
                                min="1"
                            />
                        </div>

                        {/* Leistung */}
                        <div className={`form-group ${validationErrors.leistung ? 'error' : ''}`}>
                            <label>Leistung *</label>
                            <input
                                type="text"
                                value={formData.leistung}
                                onChange={(e) => setFormData({...formData, leistung: e.target.value})}
                                disabled={loading}
                                placeholder="Kurze Beschreibung der Leistung"
                            />
                            {validationErrors.leistung && 
                                <span className="error-text">{validationErrors.leistung}</span>}
                        </div>

                        {/* Leistungsdatum */}
                        <div className="form-group">
                            <label>Leistungsdatum</label>
                            <input
                                type="date"
                                value={formData.leistungsdatum}
                                onChange={(e) => setFormData({...formData, leistungsdatum: e.target.value})}
                                disabled={loading}
                            />
                        </div>

                        {/* Beschreibung */}
                        <div className="form-group full-width">
                            <label>Beschreibung</label>
                            <textarea
                                value={formData.beschreibung}
                                onChange={(e) => setFormData({...formData, beschreibung: e.target.value})}
                                disabled={loading}
                                rows="3"
                                placeholder="Detaillierte Beschreibung der Leistung"
                            />
                        </div>

                        {/* Gesamtbetrag */}
                        <div className={`form-group ${validationErrors.gesamtbetrag ? 'error' : ''}`}>
                            <label>Gesamtbetrag *</label>
                            <input
                                type="number"
                                step="0.01"
                                value={formData.gesamtbetrag}
                                onChange={(e) => setFormData({...formData, gesamtbetrag: e.target.value})}
                                disabled={loading}
                                placeholder="Betrag für diese Position"
                            />
                            {validationErrors.gesamtbetrag && 
                                <span className="error-text">{validationErrors.gesamtbetrag}</span>}
                        </div>

                        {/* Info Option */}
                        <div className="form-group">
                            <label>
                                <input
                                    type="checkbox"
                                    checked={formData.info}
                                    onChange={(e) => setFormData({...formData, info: e.target.checked})}
                                    disabled={loading}
                                />
                                <FaInfoCircle /> Informationszeile
                            </label>
                        </div>

                        {/* Info Spalte */}
                        {formData.info && (
                            <div className="form-group full-width">
                                <label>Informationstext</label>
                                <input
                                    type="text"
                                    value={formData.info_spallte}
                                    onChange={(e) => setFormData({...formData, info_spallte: e.target.value})}
                                    disabled={loading}
                                    placeholder="Zusätzliche Informationen"
                                />
                            </div>
                        )}
                    </div>

                    {error && <div className="error-message">{error}</div>}

                    <div className="form-actions">
                        <button 
                            type="submit" 
                            className="button-primary"
                            disabled={loading || !rechnungId}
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

ModalFormRechnungsposition.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    initialData: PropTypes.object,
    rechnungId: PropTypes.string,
    onSuccess: PropTypes.func.isRequired
};

export default ModalFormRechnungsposition;
