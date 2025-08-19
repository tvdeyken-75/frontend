import React, { useState, useEffect, useCallback } from 'react';
import { FaSave, FaTimes } from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@styles/modal-styles.css';

const ModalFormLaender = ({ isOpen, onClose, initialData = {}, onSuccess }) => {
    const [formData, setFormData] = useState({
        name: '',
        iso_code: '',
        beschreibung: '',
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
        if (!formData.name.trim()) errors.name = 'Name ist erforderlich';
        if (!formData.iso_code.trim()) errors.iso_code = 'ISO-Code ist erforderlich';

        if (Object.keys(errors).length > 0) {
            setValidationErrors(errors);
            setLoading(false);
            return;
        }

        try {
            const data = { 
                ...formData,
                name: formData.name.trim(),
                iso_code: formData.iso_code.trim().toUpperCase(),
                beschreibung: formData.beschreibung.trim()
            };

            if (initialData.id) {
                await pb.collection('laender').update(initialData.id, data);
            } else {
                await pb.collection('laender').create(data);
            }

            onSuccess?.();
            onClose(); // Close modal after success
        } catch (err) {
            console.error(err);
            setError('Fehler beim Speichern der Daten');
        } finally {
            setLoading(false);
        }
    }, [formData, initialData, onClose, onSuccess]);

    useEffect(() => {
        if (isOpen) {
            setFormData({
                name: '',
                iso_code: '',
                beschreibung: '',
                ...initialData
            });
            setError(null);
            setValidationErrors({});
        }
    }, [isOpen, initialData]);

    return (
        <div className={`modal-overlay ${isOpen ? 'active' : ''}`}>
            <div className="modal-content">
                <div className="modal-header">
                    <h3>{initialData.id ? 'Land bearbeiten' : 'Neues Land hinzufügen'}</h3>
                    <button className="modal-close" onClick={onClose} title="Abbrechen">
                        <FaTimes />
                    </button>
                </div>
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Name</label>
                        <input type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} />
                        {validationErrors.name && <span className="error-text">{validationErrors.name}</span>}
                    </div>
                    <div className="form-group">
                        <label>ISO-Code</label>
                        <input type="text" value={formData.iso_code} onChange={(e) => setFormData({...formData, iso_code: e.target.value})} />
                        {validationErrors.iso_code && <span className="error-text">{validationErrors.iso_code}</span>}
                    </div>
                    <div className="form-group">
                        <label>Beschreibung</label>
                        <textarea value={formData.beschreibung} onChange={(e) => setFormData({...formData, beschreibung: e.target.value})}></textarea>
                    </div>
                    <div className="form-actions">
                        <button type="button" className="cancel-button" onClick={onClose}>Abbrechen</button>
                        <button type="submit" className="submit-button" disabled={loading}>{loading ? 'Speichern...' : 'Speichern'}</button>
                    </div>
                </form>
                {error && <div className="error-message">{error}</div>}
            </div>
        </div>
    );
};

export default ModalFormLaender;
