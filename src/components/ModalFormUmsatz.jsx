import { useState, useEffect, useCallback } from 'react';
import { FaSave, FaTimes, FaMoneyBillWave, FaCalculator } from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@styles/modal-styles.css';
import PropTypes from 'prop-types';

const RICHTUNG_OPTIONS = [
    'eingehender Betrag', 
    'ausgehender Betrag'
];

const ModalFormUmsatz = ({ 
    isOpen, 
    onClose, 
    initialData = {}, 
    onSuccess 
}) => {
    // State for form data
    const [formData, setFormData] = useState({
        finanztransaktion: '',
        betrag: 0,
        richtung: '',
        kostenstelle: null,
        beschreibung: '',
        active: true,
        ...initialData
    });
    
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [validationErrors, setValidationErrors] = useState({});

    // State for related collections
    const [kostenstellen, setKostenstellen] = useState([]);

    // Fetch related collections
    const fetchRelatedCollections = useCallback(async () => {
        try {
            const kostenstellenList = await pb.collection('kostenstelle').getList(1, 50, { sort: 'kostenstelle' });
            setKostenstellen(kostenstellenList.items);
        } catch (err) {
            console.error('Fehler beim Laden der Kostenstellen', err);
        }
    }, []);

    // Handle form submission
    const handleSubmit = useCallback(async (e) => {
        e.preventDefault();
        
        setLoading(true);
        setError(null);
        setValidationErrors({});

        // Validate required fields
        const errors = {};
        if (!formData.finanztransaktion.trim()) {
            errors.finanztransaktion = 'Finanztransaktion ist erforderlich';
        }
        if (formData.betrag <= 0) {
            errors.betrag = 'Gültigen Betrag eingeben';
        }
        if (!formData.richtung) {
            errors.richtung = 'Bitte Transaktionsrichtung auswählen';
        }
        if (!formData.kostenstelle) {
            errors.kostenstelle = 'Kostenstelle auswählen';
        }

        if (Object.keys(errors).length > 0) {
            setValidationErrors(errors);
            setLoading(false);
            return;
        }

        try {
            // Prepare data for submission
            const data = {
                finanztransaktion: formData.finanztransaktion.trim(),
                betrag: Number(formData.betrag).toFixed(2),
                richtung: formData.richtung,
                kostenstelle: formData.kostenstelle,
                beschreibung: formData.beschreibung?.trim() || '',
                active: formData.active !== undefined ? formData.active : true
            };

            if (initialData.id) {
                await pb.collection('umsatz').update(initialData.id, data);
            } else {
                await pb.collection('umsatz').create(data);
            }

            onSuccess?.();
            onClose();
        } catch (err) {
            setError(err.message || 'Fehler beim Speichern der Umsatztransaktion');
        } finally {
            setLoading(false);
        }
    }, [formData, initialData.id, onClose, onSuccess]);

    // Reset form when opening/closing
    useEffect(() => {
        if (isOpen) {
            setFormData({
                finanztransaktion: '',
                betrag: 0,
                richtung: '',
                kostenstelle: null,
                beschreibung: '',
                active: true,
                ...initialData
            });
            setError(null);
            setValidationErrors({});
            fetchRelatedCollections();
        }
    }, [isOpen, initialData, fetchRelatedCollections]);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content wide-modal">
                <div className="modal-header">
                    <h3>
                        <FaMoneyBillWave /> 
                        {initialData.id ? 'Umsatztransaktion bearbeiten' : 'Neue Umsatztransaktion'}
                    </h3>
                    <button className="modal-close" onClick={onClose} title="Abbrechen">
                        <FaTimes />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="umsatz-form">
                    <div className="form-grid">
                        {/* Finanztransaktion */}
                        <div className={`form-group ${validationErrors.finanztransaktion ? 'error' : ''}`}>
                            <label>Finanztransaktion *</label>
                            <input
                                type="text"
                                value={formData.finanztransaktion}
                                onChange={(e) => setFormData({...formData, finanztransaktion: e.target.value})}
                                disabled={loading}
                                placeholder="Bezeichnung der Transaktion"
                            />
                            {validationErrors.finanztransaktion && 
                                <span className="error-text">{validationErrors.finanztransaktion}</span>}
                        </div>

                        {/* Betrag */}
                        <div className={`form-group ${validationErrors.betrag ? 'error' : ''}`}>
                            <label>
                                <FaCalculator /> Betrag *
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                value={formData.betrag}
                                onChange={(e) => setFormData({...formData, betrag: e.target.value})}
                                disabled={loading}
                                placeholder="Transaktionsbetrag"
                            />
                            {validationErrors.betrag && 
                                <span className="error-text">{validationErrors.betrag}</span>}
                        </div>

                        {/* Richtung */}
                        <div className={`form-group ${validationErrors.richtung ? 'error' : ''}`}>
                            <label>Transaktionsrichtung *</label>
                            <div className="radio-group">
                                {RICHTUNG_OPTIONS.map((option) => (
                                    <label key={option}>
                                        <input
                                            type="radio"
                                            value={option}
                                            checked={formData.richtung === option}
                                            onChange={(e) => setFormData({...formData, richtung: e.target.value})}
                                            disabled={loading}
                                        />
                                        {option}
                                    </label>
                                ))}
                            </div>
                            {validationErrors.richtung && 
                                <span className="error-text">{validationErrors.richtung}</span>}
                        </div>

                        {/* Kostenstelle */}
                        <div className={`form-group ${validationErrors.kostenstelle ? 'error' : ''}`}>
                            <label>Kostenstelle *</label>
                            <select
                                value={formData.kostenstelle || ''}
                                onChange={(e) => setFormData({...formData, kostenstelle: e.target.value})}
                                disabled={loading}
                            >
                                <option value="">Kostenstelle auswählen</option>
                                {kostenstellen.map((stelle) => (
                                    <option key={stelle.id} value={stelle.id}>
                                        {stelle.kostenstelle}
                                    </option>
                                ))}
                            </select>
                            {validationErrors.kostenstelle && 
                                <span className="error-text">{validationErrors.kostenstelle}</span>}
                        </div>

                        {/* Beschreibung */}
                        <div className="form-group full-width">
                            <label>Beschreibung</label>
                            <textarea
                                value={formData.beschreibung}
                                onChange={(e) => setFormData({...formData, beschreibung: e.target.value})}
                                disabled={loading}
                                rows="3"
                                placeholder="Zusätzliche Informationen zur Transaktion"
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

ModalFormUmsatz.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    initialData: PropTypes.object,
    onSuccess: PropTypes.func
};

export default ModalFormUmsatz;
