import { useState, useRef, useEffect } from 'react';
import PropTypes from 'prop-types';
import { FaSave, FaTimes, FaBuilding, FaIdCard, FaMapMarkerAlt, FaPhone, FaMobileAlt, FaPhoneAlt, FaEnvelope, FaMoneyBill, FaUniversity } from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@components/Lieferant/ModuleLieferanten.css';
import '@styles/modal-viewport-fix.css';

const ModalFormLieferant = ({ 
    isOpen = true, 
    onClose, 
    initialData = {}, 
    onSuccess = () => {} 
}) => {
    const initialDataRef = useRef(initialData);
    const isMounted = useRef(true);
    
    const [formData, setFormData] = useState({
        kurzname: initialData?.kurzname || '',
        betriebsname: initialData?.betriebsname || '',
        steuer_id: initialData?.steuer_id || '',
        hauptadresse: initialData?.hauptadresse || '',
        andere_adressen: initialData?.andere_adressen || [],
        kontakten: initialData?.kontakten || [],
        telefon: initialData?.telefon || '',
        mobiltelefon: initialData?.mobiltelefon || '',
        notfall_telefon: initialData?.notfall_telefon || '',
        haupt_email: initialData?.haupt_email || '',
        finanz_emails: initialData?.finanz_emails || '',
        bankname: initialData?.bankname || '',
        IBAN: initialData?.IBAN || '',
        BIC: initialData?.BIC || '',
        zahlungsfrist: initialData?.zahlungsfrist || '',
        active: initialData?.active !== false
    });
    
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [validationErrors, setValidationErrors] = useState({});
    const [adressen, setAdressen] = useState([]);

    useEffect(() => {
        const fetchAdressen = async () => {
            if (!isOpen) return;
            
            try {
                setLoading(true);
                console.log('Fetching addresses...');
                const recordService = pb.collection('adresse');
                recordService.client.autoCancellation = false;
                
                const records = await recordService.getList(1, 100, {
                    sort: 'kurzname',
                    filter: 'active = true',
                    expand: 'land',
                    fields: 'id,kurzname,firma_pers,strasse,plz,ort,land,expand.land.name'
                });
                
                console.log('Fetched addresses:', records.items);
                
                if (isMounted.current) {
                    setAdressen(records.items);
                    setLoading(false);
                }
            } catch (err) {
                console.error('Error fetching addresses:', err);
                if (isMounted.current) {
                    setError('Fehler beim Laden der Adressen');
                    setLoading(false);
                }
            }
        };

        fetchAdressen();

        return () => {
            isMounted.current = false;
        };
    }, [isOpen]);

    useEffect(() => {
        console.log('Current addresses in state:', adressen);
        console.log('Current formData:', formData);
    }, [adressen, formData]);

    const handleChange = (field) => (e) => {
        const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
        setFormData(prev => ({ ...prev, [field]: value }));
        
        // Clear validation error when field is edited
        if (validationErrors[field]) {
            setValidationErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[field];
                return newErrors;
            });
        }
    };

    const validateForm = () => {
        const errors = {};
        
        if (!formData.kurzname.trim()) {
            errors.kurzname = 'Kurzname ist erforderlich';
        }
        
        if (!formData.betriebsname.trim()) {
            errors.betriebsname = 'Betriebsname ist erforderlich';
        }
        
        if (!formData.hauptadresse) {
            errors.hauptadresse = 'Hauptadresse ist erforderlich';
        }
        
        if (!formData.haupt_email.trim()) {
            errors.haupt_email = 'Haupt Email ist erforderlich';
        } else if (!/\S+@\S+\.\S+/.test(formData.haupt_email)) {
            errors.haupt_email = 'Bitte geben Sie eine gültige E-Mail-Adresse ein';
        }
        
        setValidationErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!validateForm()) {
            return;
        }
        
        setLoading(true);
        setError(null);
        
        try {
            const recordService = pb.collection('lieferant');
            recordService.client.autoCancellation = false;
            
            let response;
            if (initialDataRef.current.id) {
                response = await recordService.update(initialDataRef.current.id, formData);
            } else {
                response = await recordService.create(formData);
            }
            
            if (isMounted.current) {
                onSuccess(response);
                onClose();
            }
        } catch (err) {
            console.error('Submission error:', err);
            if (isMounted.current) {
                setError(err.message || 'Fehler beim Speichern des Lieferanten');
            }
        } finally {
            if (isMounted.current) {
                setLoading(false);
            }
        }
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="module-modal-content wide-modal">
                <div className="module-modal-header">
                    <h3><FaBuilding /> {initialDataRef.current.id ? 'Lieferant bearbeiten' : 'Neuer Lieferant'}</h3>
                    <button className="module-modal-close" onClick={onClose} title="Abbrechen">
                        <FaTimes />
                    </button>
                </div>
                
                <form onSubmit={handleSubmit} className="module-form">
                    {error && <div className="module-error-message">{error}</div>}
                    
                    <div className="module-form-section">
                        <div className="module-form-section-row">
                            <div className={`module-form-group ${validationErrors.kurzname ? 'error' : ''}`}>
                                <label><FaBuilding /> Kurzname *</label>
                                <input
                                    type="text"
                                    value={formData.kurzname}
                                    onChange={handleChange('kurzname')}
                                    placeholder="z.B. ACME GmbH"
                                    disabled={loading}
                                    className="module-input"
                                />
                                {validationErrors.kurzname && <span className="module-error-text">{validationErrors.kurzname}</span>}
                            </div>
                            
                            <div className={`module-form-group ${validationErrors.betriebsname ? 'error' : ''}`}>
                                <label><FaBuilding /> Betriebsname *</label>
                                <input
                                    type="text"
                                    value={formData.betriebsname}
                                    onChange={handleChange('betriebsname')}
                                    placeholder="Vollständiger Firmenname"
                                    disabled={loading}
                                    className="module-input"
                                />
                                {validationErrors.betriebsname && <span className="module-error-text">{validationErrors.betriebsname}</span>}
                            </div>
                        </div>
                        
                        <div className="module-form-section-row">
                            <div className="module-form-group">
                                <label><FaIdCard /> Steuer ID</label>
                                <input
                                    type="text"
                                    value={formData.steuer_id}
                                    onChange={handleChange('steuer_id')}
                                    placeholder="Steuer-ID"
                                    disabled={loading}
                                    className="module-input"
                                />
                            </div>
                            
                            <div className={`module-form-group ${validationErrors.hauptadresse ? 'error' : ''}`}>
                                <label><FaMapMarkerAlt /> Hauptadresse *</label>
                                <select
                                    value={formData.hauptadresse}
                                    onChange={handleChange('hauptadresse')}
                                    disabled={loading}
                                    className="module-select"
                                >
                                    <option value="">Bitte wählen...</option>
                                    {Array.isArray(adressen) && adressen.length > 0 ? (
                                        adressen.map(adresse => (
                                            <option key={adresse.id} value={adresse.id}>
                                                {adresse.kurzname} - {adresse.firma_pers}, {adresse.strasse}, {adresse.plz} {adresse.ort}
                                                {adresse.expand?.land?.name ? `, ${adresse.expand.land.name}` : ''}
                                            </option>
                                        ))
                                    ) : (
                                        <option value="" disabled>Keine Adressen verfügbar</option>
                                    )}
                                </select>
                                {validationErrors.hauptadresse && <span className="module-error-text">{validationErrors.hauptadresse}</span>}
                            </div>
                        </div>
                    </div>
                    
                    <div className="module-form-section">
                        <h4>Kontaktdaten</h4>
                        <div className="module-form-section-row">
                            <div className="module-form-group">
                                <label><FaPhone /> Telefon</label>
                                <input
                                    type="text"
                                    value={formData.telefon}
                                    onChange={handleChange('telefon')}
                                    placeholder="Telefonnummer"
                                    disabled={loading}
                                    className="module-input"
                                />
                            </div>
                            
                            <div className="module-form-group">
                                <label><FaMobileAlt /> Mobiltelefon</label>
                                <input
                                    type="text"
                                    value={formData.mobiltelefon}
                                    onChange={handleChange('mobiltelefon')}
                                    placeholder="Mobilnummer"
                                    disabled={loading}
                                    className="module-input"
                                />
                            </div>
                        </div>
                        
                        <div className="module-form-section-row">
                            <div className="module-form-group">
                                <label><FaPhoneAlt /> Notfall Telefon</label>
                                <input
                                    type="text"
                                    value={formData.notfall_telefon}
                                    onChange={handleChange('notfall_telefon')}
                                    placeholder="Notfallnummer"
                                    disabled={loading}
                                    className="module-input"
                                />
                            </div>
                            
                            <div className={`module-form-group ${validationErrors.haupt_email ? 'error' : ''}`}>
                                <label><FaEnvelope /> Haupt Email *</label>
                                <input
                                    type="email"
                                    value={formData.haupt_email}
                                    onChange={handleChange('haupt_email')}
                                    placeholder="hauptkontakt@beispiel.de"
                                    disabled={loading}
                                    className="module-input"
                                />
                                {validationErrors.haupt_email && <span className="module-error-text">{validationErrors.haupt_email}</span>}
                            </div>
                        </div>
                        
                        <div className="module-form-section-row">
                            <div className="module-form-group">
                                <label><FaEnvelope /> Finanz Emails</label>
                                <input
                                    type="text"
                                    value={formData.finanz_emails}
                                    onChange={handleChange('finanz_emails')}
                                    placeholder="finanzen@beispiel.de"
                                    disabled={loading}
                                    className="module-input"
                                />
                            </div>
                        </div>
                    </div>
                    
                    <div className="module-form-section">
                        <h4>Bankdaten</h4>
                        <div className="module-form-section-row">
                            <div className="module-form-group">
                                <label><FaUniversity /> Bankname</label>
                                <input
                                    type="text"
                                    value={formData.bankname}
                                    onChange={handleChange('bankname')}
                                    placeholder="Name der Bank"
                                    disabled={loading}
                                    className="module-input"
                                />
                            </div>
                            
                            <div className="module-form-group">
                                <label><FaMoneyBill /> IBAN</label>
                                <input
                                    type="text"
                                    value={formData.IBAN}
                                    onChange={handleChange('IBAN')}
                                    placeholder="DE12 3456 7890 1234 5678 90"
                                    disabled={loading}
                                    className="module-input"
                                />
                            </div>
                        </div>
                        
                        <div className="module-form-section-row">
                            <div className="module-form-group">
                                <label><FaMoneyBill /> BIC</label>
                                <input
                                    type="text"
                                    value={formData.BIC}
                                    onChange={handleChange('BIC')}
                                    placeholder="ABCDEFGHIJK"
                                    disabled={loading}
                                    className="module-input"
                                />
                            </div>
                            
                            <div className="module-form-group">
                                <label><FaMoneyBill /> Zahlungsfrist</label>
                                <input
                                    type="text"
                                    value={formData.zahlungsfrist}
                                    onChange={handleChange('zahlungsfrist')}
                                    placeholder="z.B. 30 Tage"
                                    disabled={loading}
                                    className="module-input"
                                />
                            </div>
                        </div>
                    </div>
                    
                    <div className="module-form-section">
                        <div className="module-form-section-row">
                            <div className="module-form-group checkbox-container">
                                <input
                                    type="checkbox"
                                    checked={formData.active}
                                    onChange={handleChange('active')}
                                    disabled={loading}
                                    id="active-checkbox"
                                />
                                <label htmlFor="active-checkbox">
                                    <span>Aktiv</span>
                                </label>
                            </div>
                        </div>
                    </div>
                    
                    <div className="module-modal-footer">
                        <button type="button" onClick={onClose} className="module-button secondary" disabled={loading}>
                            <FaTimes /> Abbrechen
                        </button>
                        <button type="submit" className="module-button primary" disabled={loading}>
                            {loading ? <span>Loading...</span> : <FaSave />}
                            Speichern
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

ModalFormLieferant.propTypes = {
    isOpen: PropTypes.bool,
    onClose: PropTypes.func.isRequired,
    initialData: PropTypes.object,
    onSuccess: PropTypes.func
};

export default ModalFormLieferant;
