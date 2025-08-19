import { useState, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { 
    FaSave, 
    FaTimes, 
    FaUser, 
    FaIdCard, 
    FaMapMarkerAlt, 
    FaMobileAlt, 
    FaPhoneAlt, 
    FaEnvelope, 
    FaBirthdayCake, 
    FaGlobe, 
    FaPassport, 
    FaHeart, 
    FaMedkit, 
    FaUniversity, 
    FaMoneyBill, 
    FaFileAlt 
} from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@components/Mitarbeiter/ModuleMitarbeiter.css';
import '@styles/modal-viewport-fix.css';

const GESCHLECHT_OPTIONS = [
    'Männlich',
    'Weiblich',
    'Unbekannt'
];

const ModalFormMitarbeiter = ({ 
    currentMitarbeiter, 
    onClose, 
    onSuccess,
    isOpen = false 
}) => {
    // State for form data
    const [formData, setFormData] = useState({
        mitarbeiternummer: '',
        vorname: '',
        nachname: '',
        geschlecht: '',
        heimadresse: '',
        telefon_mobiel: '',
        notfall_telefon: '',
        email: '',
        geburtsdatum: '',
        geburtsland_ort: '',
        staatangehoerigkeit: '',
        steuer_id: '',
        familienzustand: '',
        krankenkasse: '',
        krankenkassenummer: '',
        bankname: '',
        IBAN: '',
        BIC: '',
        kostenstelle: '',
        beschreibung: '',
        active: true,
        ...(currentMitarbeiter || {})
    });
    
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [validationErrors, setValidationErrors] = useState({});
    const isMounted = useRef(true);

    // State for related collections
    const [adressen, setAdressen] = useState([]);
    const [kostenstellen, setKostenstellen] = useState([]);
    const [adressenLoading, setAdressenLoading] = useState(true);
    const [kostenstellenLoading, setKostenstellenLoading] = useState(true);

    useEffect(() => {
        // Set up a flag to track if the component is mounted
        isMounted.current = true;
        
        // Fetch data when component mounts
        const fetchData = async () => {
            if (!isMounted.current) return;
            
            try {
                setAdressenLoading(true);
                setKostenstellenLoading(true);
                
                // Create separate instances for each collection to prevent auto-cancellation issues
                const adressenService = pb.collection('adresse');
                adressenService.client.autoCancellation = false;
                
                const kostenstellenService = pb.collection('kostenstelle');
                kostenstellenService.client.autoCancellation = false;
                
                // Fetch data in parallel
                const [adressenResponse, kostenstellenResponse] = await Promise.all([
                    adressenService.getList(1, 100, {
                        sort: 'ort,strasse'
                    }),
                    kostenstellenService.getList(1, 100, {
                        sort: 'kostenstelle'
                    })
                ]);
                
                console.log('Fetched addresses:', adressenResponse.items);
                console.log('Fetched kostenstellen:', kostenstellenResponse.items);
                
                // Only update state if component is still mounted
                if (isMounted.current) {
                    setAdressen(adressenResponse.items);
                    setKostenstellen(kostenstellenResponse.items);
                    setAdressenLoading(false);
                    setKostenstellenLoading(false);
                }
            } catch (error) {
                console.error('Fehler beim Laden der Daten:', error);
                if (isMounted.current) {
                    setError('Fehler beim Laden der Daten: ' + error.message);
                    setAdressenLoading(false);
                    setKostenstellenLoading(false);
                }
            }
        };
        
        fetchData();
        
        // Clean up function
        return () => {
            isMounted.current = false;
        };
    }, []); // Empty dependency array means this runs once on mount

    // Debug state updates with more detail
    useEffect(() => {
        console.log('Current adressen state:', adressen);
        console.log('Adressen length:', adressen.length);
        console.log('First adresse item:', adressen[0]);
    }, [adressen]);

    useEffect(() => {
        console.log('Current kostenstellen state:', kostenstellen);
        console.log('Kostenstellen length:', kostenstellen.length);
        console.log('First kostenstelle item:', kostenstellen[0]);
    }, [kostenstellen]);

    // Handle input changes
    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        
        // For checkboxes, use the checked property
        const newValue = type === 'checkbox' ? checked : value;
        
        setFormData(prev => ({
            ...prev,
            [name]: newValue
        }));
        
        // Clear validation error when field is changed
        if (validationErrors[name]) {
            setValidationErrors(prev => ({
                ...prev,
                [name]: null
            }));
        }
    };

    // Handle select changes for related records
    const handleSelectChange = (name, value) => {
        console.log(`Updating ${name} to:`, value);
        
        setFormData(prev => ({
            ...prev,
            [name]: value === '' ? null : value
        }));
        
        // Clear validation error when field is changed
        if (validationErrors[name]) {
            setValidationErrors(prev => ({
                ...prev,
                [name]: null
            }));
        }
    };

    // Validate form
    const validateForm = () => {
        const errors = {};
        
        if (!formData.vorname) {
            errors.vorname = 'Vorname ist erforderlich';
        }
        
        if (!formData.nachname) {
            errors.nachname = 'Nachname ist erforderlich';
        }
        
        // Remove mitarbeiternummer validation as it will be auto-generated
        
        // if (!formData.email) {
        //     errors.email = 'Email ist erforderlich';
        // } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
        //     errors.email = 'Ungültiges Email-Format';
        // }
        
        setValidationErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Handle form submission
    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!validateForm()) {
            return;
        }
        
        setLoading(true);
        setError(null);
        
        try {
            // Prepare data for submission
            const dataToSubmit = {
                ...formData
            };
            
            // Generate mitarbeiternummer if it's a new record
            if (!currentMitarbeiter?.id) {
                try {
                    // Get the latest mitarbeiter to determine the next number
                    const mitarbeiterService = pb.collection('mitarbeiter');
                    mitarbeiterService.client.autoCancellation = false;
                    
                    const records = await mitarbeiterService.getList(1, 1, {
                        sort: '-mitarbeiternummer',
                    });
                    
                    let nextNumber = 1; // Default start number
                    
                    if (records && records.items.length > 0) {
                        const latestMitarbeiter = records.items[0];
                        const latestNumber = latestMitarbeiter.mitarbeiternummer;
                        
                        // Extract number part if it follows the M-XXX format
                        if (latestNumber && latestNumber.startsWith('M-')) {
                            const numberPart = parseInt(latestNumber.substring(2), 10);
                            if (!isNaN(numberPart)) {
                                nextNumber = numberPart + 1;
                            }
                        }
                    }
                    
                    // Format with exactly 3 digits (e.g., M-001, M-002, M-003)
                    dataToSubmit.mitarbeiternummer = `M-${nextNumber.toString().padStart(3, '0')}`;
                    console.log('Generated mitarbeiternummer:', dataToSubmit.mitarbeiternummer);
                } catch (error) {
                    console.error('Error generating mitarbeiternummer:', error);
                    // Fallback to a timestamp-based ID if there's an error
                    const timestamp = new Date().getTime();
                    dataToSubmit.mitarbeiternummer = `M-${timestamp.toString().slice(-4)}`;
                }
            }
            
            // Handle relation fields - ensure they're valid IDs or null
            if (formData.heimadresse === '') {
                dataToSubmit.heimadresse = null;
            }
            
            if (formData.kostenstelle === '') {
                dataToSubmit.kostenstelle = null;
            }
            
            console.log('Submitting data:', dataToSubmit);
            
            const mitarbeiterService = pb.collection('mitarbeiter');
            mitarbeiterService.client.autoCancellation = false;
            
            let response;
            
            if (currentMitarbeiter?.id) {
                response = await mitarbeiterService.update(currentMitarbeiter.id, dataToSubmit);
            } else {
                response = await mitarbeiterService.create(dataToSubmit);
            }
            
            console.log('Response from server:', response);
            
            if (isMounted.current) {
                if (onSuccess) {
                    onSuccess(response);
                }
                onClose();
            }
        } catch (error) {
            console.error('Fehler beim Speichern:', error);
            
            // Get more detailed error information
            if (error.data && error.data.data) {
                console.error('Detailed error data:', error.data.data);
                
                // Update validation errors with server-side validation errors
                const serverErrors = {};
                for (const field in error.data.data) {
                    serverErrors[field] = error.data.data[field].message;
                }
                
                if (Object.keys(serverErrors).length > 0) {
                    setValidationErrors(prev => ({
                        ...prev,
                        ...serverErrors
                    }));
                }
            }
            
            if (isMounted.current) {
                setError('Fehler beim Speichern: ' + error.message);
                setLoading(false);
            }
        }
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="module-modal-content wide-modal">
                <div className="module-modal-header">
                    <h3>
                        <FaUser /> {currentMitarbeiter?.id ? 'Mitarbeiter bearbeiten' : 'Neuer Mitarbeiter'}
                    </h3>
                    <button className="module-modal-close" onClick={onClose}>
                        <FaTimes />
                    </button>
                </div>
                
                <div className="module-modal-body">
                    {error && <div className="module-error-message">{error}</div>}
                    
                    <form onSubmit={handleSubmit} className="module-form">
                        <div className="module-form-content">
                            {/* Persönliche Daten */}
                            <div className="module-form-section">
                                
                                <div className="module-form-section-row">
                                    {currentMitarbeiter?.id && (
                                        <div className="module-form-group">
                                            <label htmlFor="mitarbeiternummer"><FaIdCard /> Mitarbeiternummer</label>
                                            <input
                                                type="text"
                                                id="mitarbeiternummer"
                                                name="mitarbeiternummer"
                                                value={formData.mitarbeiternummer || 'Wird automatisch generiert'}
                                                readOnly
                                                className="module-input readonly"
                                            />
                                        </div>
                                    )}
                                </div>
                                
                                <div className="module-form-section-row">
                                    <div className={`module-form-group ${validationErrors.vorname ? 'error' : ''}`}>
                                        <label htmlFor="vorname"><FaUser /> Vorname *</label>
                                        <input
                                            type="text"
                                            id="vorname"
                                            name="vorname"
                                            value={formData.vorname}
                                            onChange={handleChange}
                                            className="module-input"
                                        />
                                        {validationErrors.vorname && (
                                            <div className="module-error-text">{validationErrors.vorname}</div>
                                        )}
                                    </div>
                                    
                                    <div className={`module-form-group ${validationErrors.nachname ? 'error' : ''}`}>
                                        <label htmlFor="nachname"><FaUser /> Nachname *</label>
                                        <input
                                            type="text"
                                            id="nachname"
                                            name="nachname"
                                            value={formData.nachname}
                                            onChange={handleChange}
                                            className="module-input"
                                        />
                                        {validationErrors.nachname && (
                                            <div className="module-error-text">{validationErrors.nachname}</div>
                                        )}
                                    </div>
                                </div>
                                
                                <div className="module-form-section-row">
                                    <div className="module-form-group">
                                        <label htmlFor="geschlecht"><FaUser /> Geschlecht</label>
                                        <select
                                            id="geschlecht"
                                            name="geschlecht"
                                            value={formData.geschlecht}
                                            onChange={handleChange}
                                            className="module-select"
                                        >
                                            <option value="">Bitte wählen...</option>
                                            {GESCHLECHT_OPTIONS.map(option => (
                                                <option key={option} value={option}>
                                                    {option}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    
                                    <div className="module-form-group">
                                        <label htmlFor="heimadresse"><FaMapMarkerAlt /> Heimadresse</label>
                                        <select
                                            id="heimadresse"
                                            name="heimadresse"
                                            value={formData.heimadresse || ''}
                                            onChange={(e) => handleSelectChange('heimadresse', e.target.value)}
                                            className="module-select"
                                        >
                                            <option value="">Bitte wählen...</option>
                                            {adressenLoading ? (
                                                <option value="" disabled>Laden...</option>
                                            ) : adressen && adressen.length > 0 ? adressen.map(adresse => (
                                                <option key={adresse.id} value={adresse.id}>
                                                    {adresse.strasse || ''}, {adresse.plz || ''} {adresse.ort || ''}
                                                </option>
                                            )) : <option value="" disabled>Keine Adressen verfügbar</option>}
                                        </select>
                                        {adressen && adressen.length === 0 && !adressenLoading && <div className="module-info-text">Keine Adressen verfügbar</div>}
                                    </div>
                                </div>
                            </div>
                            
                            {/* Kontaktdaten */}
                            <div className="module-form-section">
                                
                                <div className="module-form-section-row">
                                    <div className="module-form-group">
                                        <label htmlFor="telefon_mobiel"><FaMobileAlt /> Mobiltelefon</label>
                                        <input
                                            type="text"
                                            id="telefon_mobiel"
                                            name="telefon_mobiel"
                                            value={formData.telefon_mobiel}
                                            onChange={handleChange}
                                            className="module-input"
                                        />
                                    </div>
                                    
                                    <div className="module-form-group">
                                        <label htmlFor="notfall_telefon"><FaPhoneAlt /> Notfall Telefon</label>
                                        <input
                                            type="text"
                                            id="notfall_telefon"
                                            name="notfall_telefon"
                                            value={formData.notfall_telefon}
                                            onChange={handleChange}
                                            className="module-input"
                                        />
                                    </div>
                                </div>
                                
                                <div className="module-form-section-row">
                                    <div className={`module-form-group ${validationErrors.email ? 'error' : ''}`}>
                                        <label htmlFor="email"><FaEnvelope /> Email *</label>
                                        <input
                                            type="email"
                                            id="email"
                                            name="email"
                                            value={formData.email}
                                            onChange={handleChange}
                                            className="module-input"
                                        />
                                        {validationErrors.email && (
                                            <div className="module-error-text">{validationErrors.email}</div>
                                        )}
                                    </div>
                                </div>
                            </div>
                            
                            {/* Persönliche Informationen */}
                            <div className="module-form-section">
                                
                                <div className="module-form-section-row">
                                    <div className="module-form-group">
                                        <label htmlFor="geburtsdatum"><FaBirthdayCake /> Geburtsdatum</label>
                                        <input
                                            type="date"
                                            id="geburtsdatum"
                                            name="geburtsdatum"
                                            value={formData.geburtsdatum}
                                            onChange={handleChange}
                                            className="module-input"
                                        />
                                    </div>
                                    
                                    <div className="module-form-group">
                                        <label htmlFor="geburtsland_ort"><FaGlobe /> Geburtsland/Ort</label>
                                        <input
                                            type="text"
                                            id="geburtsland_ort"
                                            name="geburtsland_ort"
                                            value={formData.geburtsland_ort}
                                            onChange={handleChange}
                                            className="module-input"
                                        />
                                    </div>
                                </div>
                                
                                <div className="module-form-section-row">
                                    <div className="module-form-group">
                                        <label htmlFor="staatangehoerigkeit"><FaPassport /> Staatsangehörigkeit</label>
                                        <input
                                            type="text"
                                            id="staatangehoerigkeit"
                                            name="staatangehoerigkeit"
                                            value={formData.staatangehoerigkeit}
                                            onChange={handleChange}
                                            className="module-input"
                                        />
                                    </div>
                                    
                                    <div className="module-form-group">
                                        <label htmlFor="steuer_id"><FaIdCard /> Steuer ID</label>
                                        <input
                                            type="text"
                                            id="steuer_id"
                                            name="steuer_id"
                                            value={formData.steuer_id}
                                            onChange={handleChange}
                                            className="module-input"
                                        />
                                    </div>
                                </div>
                                
                                <div className="module-form-section-row">
                                    <div className="module-form-group">
                                        <label htmlFor="familienzustand"><FaHeart /> Familienzustand</label>
                                        <input
                                            type="text"
                                            id="familienzustand"
                                            name="familienzustand"
                                            value={formData.familienzustand}
                                            onChange={handleChange}
                                            className="module-input"
                                        />
                                    </div>
                                    
                                    <div className="module-form-group">
                                        <label htmlFor="kostenstelle"><FaMoneyBill /> Kostenstelle</label>
                                        <select
                                            id="kostenstelle"
                                            name="kostenstelle"
                                            value={formData.kostenstelle || ''}
                                            onChange={(e) => handleSelectChange('kostenstelle', e.target.value)}
                                            className="module-select"
                                        >
                                            <option value="">Bitte wählen...</option>
                                            {kostenstellenLoading ? (
                                                <option value="" disabled>Laden...</option>
                                            ) : kostenstellen && kostenstellen.length > 0 ? (
                                                kostenstellen.map(kostenstelle => (
                                                    <option key={kostenstelle.id} value={kostenstelle.id}>
                                                        {kostenstelle.kostenstelle || ''}
                                                    </option>
                                                ))
                                            ) : (
                                                <option value="" disabled>Keine Kostenstellen verfügbar</option>
                                            )}
                                        </select>
                                        {kostenstellen && kostenstellen.length === 0 && !kostenstellenLoading && 
                                            <div className="module-info-text">Keine Kostenstellen verfügbar</div>
                                        }
                                    </div>
                                </div>
                            </div>
                            
                            {/* Krankenversicherung */}
                            <div className="module-form-section">
                                
                                <div className="module-form-section-row">
                                    <div className="module-form-group">
                                        <label htmlFor="krankenkasse"><FaMedkit /> Krankenkasse</label>
                                        <input
                                            type="text"
                                            id="krankenkasse"
                                            name="krankenkasse"
                                            value={formData.krankenkasse}
                                            onChange={handleChange}
                                            className="module-input"
                                        />
                                    </div>
                                    
                                    <div className="module-form-group">
                                        <label htmlFor="krankenkassenummer"><FaMedkit /> Krankenkassennummer</label>
                                        <input
                                            type="text"
                                            id="krankenkassenummer"
                                            name="krankenkassenummer"
                                            value={formData.krankenkassenummer}
                                            onChange={handleChange}
                                            className="module-input"
                                        />
                                    </div>
                                </div>
                            </div>
                            
                            {/* Bankdaten */}
                            <div className="module-form-section">
                                
                                <div className="module-form-section-row">
                                    <div className="module-form-group">
                                        <label htmlFor="bankname"><FaUniversity /> Bankname</label>
                                        <input
                                            type="text"
                                            id="bankname"
                                            name="bankname"
                                            value={formData.bankname}
                                            onChange={handleChange}
                                            className="module-input"
                                        />
                                    </div>
                                    
                                    <div className="module-form-group">
                                        <label htmlFor="IBAN"><FaMoneyBill /> IBAN</label>
                                        <input
                                            type="text"
                                            id="IBAN"
                                            name="IBAN"
                                            value={formData.IBAN}
                                            onChange={handleChange}
                                            className={`module-input ${validationErrors.IBAN ? 'error' : ''}`}
                                        />
                                        {validationErrors.IBAN && (
                                            <div className="module-error-text">{validationErrors.IBAN}</div>
                                        )}
                                    </div>
                                </div>
                                
                                <div className="module-form-section-row">
                                    <div className="module-form-group">
                                        <label htmlFor="BIC"><FaMoneyBill /> BIC</label>
                                        <input
                                            type="text"
                                            id="BIC"
                                            name="BIC"
                                            value={formData.BIC}
                                            onChange={handleChange}
                                            className="module-input"
                                        />
                                    </div>
                                </div>
                            </div>
                            
                            {/* Zusätzliche Informationen */}
                            <div className="module-form-section">

                                <div className="module-form-section-row">
                                    <div className="module-form-group full-width">
                                        <label htmlFor="beschreibung"><FaFileAlt /> Beschreibung</label>
                                        <textarea
                                            id="beschreibung"
                                            name="beschreibung"
                                            value={formData.beschreibung}
                                            onChange={handleChange}
                                            rows="4"
                                            className="module-textarea"
                                        ></textarea>
                                    </div>
                                </div>
                                
                                <div className="module-form-section-row">
                                    <div className="module-form-group checkbox-container">
                                        <input
                                            type="checkbox"
                                            id="active-checkbox"
                                            name="active"
                                            checked={formData.active}
                                            onChange={handleChange}
                                        />
                                        <label htmlFor="active-checkbox">
                                            <span>Aktiv</span>
                                        </label>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <div className="module-modal-footer">
                            <button
                                type="button"
                                onClick={onClose}
                                className="module-button secondary"
                                disabled={loading}
                            >
                                <FaTimes /> Abbrechen
                            </button>
                            <button
                                type="submit"
                                className="module-button primary"
                                disabled={loading}
                            >
                                <FaSave /> {loading ? 'Speichern...' : 'Speichern'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

ModalFormMitarbeiter.propTypes = {
    currentMitarbeiter: PropTypes.object,
    onClose: PropTypes.func.isRequired,
    onSuccess: PropTypes.func,
    isOpen: PropTypes.bool
};

export default ModalFormMitarbeiter;
