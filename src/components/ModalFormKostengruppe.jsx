import { useState, useEffect, useCallback } from 'react';
import { FaSave, FaTimes, FaLayerGroup } from 'react-icons/fa';
import PropTypes from 'prop-types';
import pb from '@services/pocketbase';

const ModalFormKostengruppe = ({ isOpen, onClose, initialData = {}, onSuccess }) => {
    const [formData, setFormData] = useState({
        gruppe_name: '',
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
        if (!formData.gruppe_name.trim()) {
            errors.gruppe_name = 'Gruppenname ist erforderlich';
        }

        if (Object.keys(errors).length > 0) {
            setValidationErrors(errors);
            setLoading(false);
            return;
        }

        try {
            const data = {
                gruppe_name: formData.gruppe_name.trim(),
                beschreibung: formData.beschreibung.trim(),
                active: true
            };

            if (initialData.id) {
                await pb.collection('kostengruppe').update(initialData.id, data);
            } else {
                await pb.collection('kostengruppe').create(data);
            }

            onSuccess?.();
            onClose();
        } catch (err) {
            setError(err.message || 'Fehler beim Speichern der Kostengruppe');
        } finally {
            setLoading(false);
        }
    }, [formData, initialData.id, onClose, onSuccess]);

    // Reset form when opening/closing
    useEffect(() => {
        if (isOpen) {
            setFormData({
                gruppe_name: '',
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
                    <h3>{initialData.id ? 'Kostengruppe bearbeiten' : 'Neue Kostengruppe'}</h3>
                    <button className="modal-close" onClick={onClose} title="Abbrechen">
                        <FaTimes />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="kostengruppe-form">
                    <div className="form-grid">
                        {/* Gruppenname */}
                        <div className={`form-group ${validationErrors.gruppe_name ? 'error' : ''}`}>
                            <label>
                                <FaLayerGroup /> Gruppenname *
                            </label>
                            <input
                                type="text"
                                value={formData.gruppe_name}
                                onChange={(e) => setFormData({...formData, gruppe_name: e.target.value})}
                                disabled={loading}
                                placeholder="z.B. Verwaltung, Logistik"
                            />
                            {validationErrors.gruppe_name && 
                                <span className="error-text">{validationErrors.gruppe_name}</span>}
                        </div>

                        {/* Beschreibung */}
                        <div className="form-group">
                            <label>Beschreibung</label>
                            <textarea
                                value={formData.beschreibung}
                                onChange={(e) => setFormData({...formData, beschreibung: e.target.value})}
                                disabled={loading}
                                placeholder="Optionale Beschreibung der Kostengruppe"
                                rows="3"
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

ModalFormKostengruppe.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    initialData: PropTypes.shape({
        id: PropTypes.string,
        gruppe_name: PropTypes.string,
        beschreibung: PropTypes.string,
        active: PropTypes.bool
    }),
    onSuccess: PropTypes.func
};

ModalFormKostengruppe.defaultProps = {
    initialData: {},
    onSuccess: () => {}
};

export default ModalFormKostengruppe;
