import { useState, useEffect, useCallback } from 'react';
import { FaSave, FaTimes, FaMoneyCheckAlt } from 'react-icons/fa';
import pb from '@services/pocketbase';
import PropTypes from 'prop-types';

const ModalFormKostenstelle = ({ 
    isOpen, 
    onClose, 
    initialData = {}, 
    onSuccess,
    kostengruppen = [] 
}) => {
    const [formData, setFormData] = useState({
        kostenstelle: '',
        gruppe: '',
        active: true,
        ...initialData
    });
    
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [validationErrors, setValidationErrors] = useState({});

    // Fetch kostengruppen if not provided
    const fetchKostengruppen = useCallback(async () => {
        if (kostengruppen.length === 0) {
            try {
                const resultList = await pb.collection('kostengruppe').getList(1, 50, {
                    sort: 'gruppe_name'
                });
                return resultList.items;
            } catch (err) {
                console.error('Fehler beim Laden der Kostengruppen', err);
                return [];
            }
        }
        return kostengruppen;
    }, [kostengruppen]);

    // Handle form submission
    const handleSubmit = useCallback(async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setValidationErrors({});

        // Validate required fields
        const errors = {};
        if (!formData.kostenstelle.trim()) {
            errors.kostenstelle = 'Kostenstellenname ist erforderlich';
        }
        if (!formData.gruppe) {
            errors.gruppe = 'Kostengruppe auswählen';
        }

        if (Object.keys(errors).length > 0) {
            setValidationErrors(errors);
            setLoading(false);
            return;
        }

        try {
            const data = {
                kostenstelle: formData.kostenstelle.trim(),
                gruppe: formData.gruppe,
                active: true
            };

            if (initialData.id) {
                await pb.collection('kostenstelle').update(initialData.id, data);
            } else {
                await pb.collection('kostenstelle').create(data);
            }

            onSuccess?.();
            onClose();
        } catch (err) {
            setError(err.message || 'Fehler beim Speichern der Kostenstelle');
        } finally {
            setLoading(false);
        }
    }, [formData, initialData.id, onClose, onSuccess]);

    // Prepare kostengruppen
    const [availableKostengruppen, setAvailableKostengruppen] = useState([]);
    useEffect(() => {
        const loadKostengruppen = async () => {
            const groups = await fetchKostengruppen();
            setAvailableKostengruppen(groups);

            // If editing and no gruppe is set, try to set from initial data
            if (initialData.id && initialData.gruppe && groups.length > 0) {
                setFormData(prev => ({
                    ...prev,
                    gruppe: initialData.expand && initialData.expand.gruppe 
                        ? initialData.expand.gruppe.id 
                        : typeof initialData.gruppe === 'object' 
                            ? initialData.gruppe.id 
                            : initialData.gruppe
                }));
            }
        };

        if (isOpen) {
            loadKostengruppen();
        }
    }, [isOpen, initialData, fetchKostengruppen]);

    // Reset form when opening/closing
    useEffect(() => {
        if (isOpen) {
            const formInitialData = {
                kostenstelle: '',
                gruppe: '',
                active: true,
                ...initialData
            };
            
            // Handle expanded gruppe properly
            if (initialData.expand && initialData.expand.gruppe) {
                formInitialData.gruppe = initialData.expand.gruppe.id;
            } else if (typeof initialData.gruppe === 'object' && initialData.gruppe !== null) {
                formInitialData.gruppe = initialData.gruppe.id;
            }
            
            setFormData(formInitialData);
            setError(null);
            setValidationErrors({});
        }
    }, [isOpen, initialData]);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content">
                <div className="modal-header">
                    <h3>{initialData.id ? 'Kostenstelle bearbeiten' : 'Neue Kostenstelle'}</h3>
                    <button className="modal-close" onClick={onClose} title="Abbrechen">
                        <FaTimes />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="kostenstelle-form">
                    <div className="form-grid">
                        {/* Kostenstelle */}
                        <div className={`form-group ${validationErrors.kostenstelle ? 'error' : ''}`}>
                            <label>
                                <FaMoneyCheckAlt /> Kostenstellenname *
                            </label>
                            <input
                                type="text"
                                value={formData.kostenstelle}
                                onChange={(e) => setFormData({...formData, kostenstelle: e.target.value})}
                                disabled={loading}
                                placeholder="z.B. Buchhaltung, Transport"
                            />
                            {validationErrors.kostenstelle && 
                                <span className="error-text">{validationErrors.kostenstelle}</span>}
                        </div>

                        {/* Kostengruppe */}
                        <div className={`form-group ${validationErrors.gruppe ? 'error' : ''}`}>
                            <label>Kostengruppe *</label>
                            <select
                                value={formData.gruppe}
                                onChange={(e) => setFormData({...formData, gruppe: e.target.value})}
                                disabled={loading}
                            >
                                <option value="">Bitte Kostengruppe auswählen</option>
                                {availableKostengruppen.map((gruppe) => (
                                    <option key={gruppe.id} value={gruppe.id}>
                                        {gruppe.gruppe_name}
                                    </option>
                                ))}
                            </select>
                            {validationErrors.gruppe && 
                                <span className="error-text">{validationErrors.gruppe}</span>}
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

ModalFormKostenstelle.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    initialData: PropTypes.object,
    onSuccess: PropTypes.func,
    kostengruppen: PropTypes.array
};

export default ModalFormKostenstelle;
