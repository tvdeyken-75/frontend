import { useState, useEffect, useCallback, useRef } from 'react';
import PropTypes from 'prop-types';
import { FaSave, FaTimes, FaUser, FaEnvelope, FaPhone } from 'react-icons/fa';
import pb from '@services/pocketbase';

const ModalKontakt = ({ 
    isOpen = false, 
    onClose = () => {}, 
    initialData = {}, 
    onSuccess = () => {} 
}) => {
    const initialDataRef = useRef(initialData);
    const renderCount = useRef(0);

    const createInitialState = useCallback((data = {}) => {
        const initialState = {
            vorname: data.vorname || '',
            nachname: data.nachname || '',
            betrieb: data.betrieb || '',
            abteilung: data.abteilung || '',
            telefon: data.telefon || '',
            mobiltelefon: data.mobiltelefon || '',
            email: data.email || '',
            beschreibung: data.beschreibung || '',
            active: data.active ?? true
        };
        if (import.meta.env.DEV) {
            console.log('Initial State Created:', initialState);
        }
        return initialState;
    }, []); // Empty dependency array since it doesn't depend on any props or state

    const [formData, setFormData] = useState(() => createInitialState(initialData));
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [validationErrors, setValidationErrors] = useState({});

    // Update initialDataRef when initialData changes
    useEffect(() => {
        initialDataRef.current = initialData;
    }, [initialData]);

    // Reset form when modal opens
    useEffect(() => {
        if (isOpen) {
            setFormData(createInitialState(initialDataRef.current));
            setError(null);
            setValidationErrors({});
        }
    }, [isOpen, createInitialState]);

    // Debug logging in development
    useEffect(() => {
        if (import.meta.env.DEV) {
            renderCount.current += 1;
            console.log('ModalKontakt Render:', {
                renderCount: renderCount.current,
                isOpen,
                formData
            });
        }
    }, [isOpen, formData]);

    // Email validation regex
    const validateEmail = useCallback((email) => {
        const re = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        return re.test(String(email).toLowerCase());
    }, []); // Empty dependency array since it's a pure function

    // Handle form changes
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
    }, []); // Empty dependency array since it doesn't depend on any props or state

    // Handle form submission
    const handleSubmit = useCallback(async (e) => {
        e.preventDefault();
        if (loading) return;

        setLoading(true);
        setError(null);
        setValidationErrors({});

        // Validate required fields
        const errors = {};
        
        // Nachname is required
        if (!formData.nachname.trim()) {
            errors.nachname = 'Nachname ist erforderlich';
        }

        // Email validation if provided
        if (formData.email && !validateEmail(formData.email)) {
            errors.email = 'Ungültige E-Mail-Adresse';
        }

        if (Object.keys(errors).length > 0) {
            setValidationErrors(errors);
            setLoading(false);
            return;
        }

        try {
            const data = {
                ...formData,
                vorname: formData.vorname.trim(),
                nachname: formData.nachname.trim(),
                betrieb: formData.betrieb.trim(),
                abteilung: formData.abteilung.trim(),
                telefon: formData.telefon.trim(),
                mobiltelefon: formData.mobiltelefon.trim(),
                email: formData.email.trim().toLowerCase(),
                beschreibung: formData.beschreibung.trim(),
                active: Boolean(formData.active)
            };

            if (import.meta.env.DEV) {
                console.log('Submitting data:', data);
            }

            let result;
            if (initialDataRef.current.id) {
                result = await pb.collection('kontakt').update(initialDataRef.current.id, data);
            } else {
                result = await pb.collection('kontakt').create(data);
            }

            if (import.meta.env.DEV) {
                console.log('Submission successful:', result);
            }

            onSuccess(result);
            onClose();
        } catch (err) {
            console.error('Submission error:', err);
            setError(err.message || 'Fehler beim Speichern des Kontakts');
        } finally {
            setLoading(false);
        }
    }, [formData, loading, validateEmail, onSuccess, onClose]);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content">
                <div className="modal-header">
                    <h3>{initialDataRef.current.id ? 'Kontakt bearbeiten' : 'Neuer Kontakt'}</h3>
                    <button className="modal-close" onClick={onClose} title="Abbrechen">
                        <FaTimes />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="kontakt-form">
                    <div className="form-grid">
                        {/* Vorname */}
                        <div className="form-group">
                            <label>
                                <FaUser /> Vorname
                            </label>
                            <input
                                type="text"
                                value={formData.vorname}
                                onChange={handleChange('vorname')}
                                disabled={loading}
                                placeholder="Optional"
                            />
                        </div>

                        {/* Nachname */}
                        <div className={`form-group ${validationErrors.nachname ? 'error' : ''}`}>
                            <label>
                                <FaUser /> Nachname *
                            </label>
                            <input
                                type="text"
                                value={formData.nachname}
                                onChange={handleChange('nachname')}
                                disabled={loading}
                                placeholder="Pflichfeld"
                            />
                            {validationErrors.nachname && 
                                <span className="error-text">{validationErrors.nachname}</span>}
                        </div>

                        {/* Betrieb */}
                        <div className="form-group">
                            <label>Betrieb</label>
                            <input
                                type="text"
                                value={formData.betrieb}
                                onChange={handleChange('betrieb')}
                                disabled={loading}
                            />
                        </div>

                        {/* Abteilung */}
                        <div className="form-group">
                            <label>Abteilung</label>
                            <input
                                type="text"
                                value={formData.abteilung}
                                onChange={handleChange('abteilung')}
                                disabled={loading}
                            />
                        </div>

                        {/* Telefon */}
                        <div className="form-group">
                            <label>
                                <FaPhone /> Telefon
                            </label>
                            <input
                                type="tel"
                                value={formData.telefon}
                                onChange={handleChange('telefon')}
                                disabled={loading}
                                placeholder="+49 (0) ..."
                            />
                        </div>

                        {/* Mobiltelefon */}
                        <div className="form-group">
                            <label>
                                <FaPhone /> Mobiltelefon
                            </label>
                            <input
                                type="tel"
                                value={formData.mobiltelefon}
                                onChange={handleChange('mobiltelefon')}
                                disabled={loading}
                                placeholder="+49 (0) ..."
                            />
                        </div>

                        {/* Email */}
                        <div className={`form-group ${validationErrors.email ? 'error' : ''}`}>
                            <label>
                                <FaEnvelope /> E-Mail
                            </label>
                            <input
                                type="email"
                                value={formData.email}
                                onChange={handleChange('email')}
                                disabled={loading}
                                placeholder="beispiel@domain.de"
                            />
                            {validationErrors.email && 
                                <span className="error-text">{validationErrors.email}</span>}
                        </div>

                        {/* Beschreibung */}
                        <div className="form-group full-width">
                            <label>Beschreibung</label>
                            <textarea
                                value={formData.beschreibung}
                                onChange={handleChange('beschreibung')}
                                disabled={loading}
                                rows="3"
                                placeholder="Zusätzliche Informationen"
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

ModalKontakt.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    initialData: PropTypes.shape({
        id: PropTypes.string,
        vorname: PropTypes.string,
        nachname: PropTypes.string,
        betrieb: PropTypes.string,
        abteilung: PropTypes.string,
        telefon: PropTypes.string,
        mobiltelefon: PropTypes.string,
        email: PropTypes.string,
        beschreibung: PropTypes.string,
        active: PropTypes.bool
    }),
    onSuccess: PropTypes.func
};

export default ModalKontakt;
