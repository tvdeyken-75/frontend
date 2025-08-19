import { useState, useEffect, useCallback } from 'react';
import PropTypes from 'prop-types';
import { FaSave, FaTimes, FaUser, FaIdCard } from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@styles/modal-styles.css';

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
        vorname: '',
        nachname: '',
        geschlecht: '',
        heimadresse: null,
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
        kostenstelle: null,
        beschreibung: '',
        active: true,
        ...(currentMitarbeiter || {})
    });
    
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [validationErrors, setValidationErrors] = useState({});

    // State for related collections
    const [adressen, setAdressen] = useState([]);
    const [kostenstellen, setKostenstellen] = useState([]);

    // Fetch related collections
    const fetchRelatedCollections = useCallback(async () => {
        try {
            const [adressenList, kostenstellenList] = await Promise.all([
                pb.collection('adresse').getList(1, 50, { sort: 'strasse' }),
                pb.collection('kostenstelle').getList(1, 50, { sort: 'kostenstelle' })
            ]);

            setAdressen(adressenList.items);
            setKostenstellen(kostenstellenList.items);
        } catch (err) {
            console.error('Fehler beim Laden der Referenzdaten', err);
        }
    }, []);

    // Generate next mitarbeiternummer if creating new employee
    const generateMitarbeiternummer = useCallback(async () => {
        if (currentMitarbeiter) return; // Skip if editing existing
        
        try {
            const records = await pb.collection('mitarbeiter').getList(1, 1, {
                sort: '-mitarbeiternummer'
            });
            
            if (records.items.length === 0) {
                setFormData(prev => ({...prev, mitarbeiternummer: 'M-001'}));
                return;
            }
            
            const lastNumber = records.items[0].mitarbeiternummer;
            if (!lastNumber || !lastNumber.startsWith('M-')) {
                setFormData(prev => ({...prev, mitarbeiternummer: 'M-001'}));
                return;
            }
            
            const numPart = lastNumber.substring(2);
            const nextNum = parseInt(numPart, 10) + 1;
            const nextMitarbeiternummer = `M-${nextNum.toString().padStart(3, '0')}`;
            
            setFormData(prev => ({...prev, mitarbeiternummer: nextMitarbeiternummer}));
        } catch (err) {
            console.error('Fehler bei der Generierung der Mitarbeiternummer:', err);
            setFormData(prev => ({...prev, mitarbeiternummer: 'M-???'}));
        }
    }, [currentMitarbeiter]);

    // Handle form submission
    const handleSubmit = useCallback(async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setValidationErrors({});

        // Validate required fields
        const errors = {};
        if (!formData.vorname.trim()) {
            errors.vorname = 'Vorname ist erforderlich';
        }
        if (!formData.nachname.trim()) {
            errors.nachname = 'Nachname ist erforderlich';
        }
        if (!formData.geschlecht) {
            errors.geschlecht = 'Geschlecht auswählen';
        }
        if (!formData.heimadresse) {
            errors.heimadresse = 'Heimadresse auswählen';
        }

        if (Object.keys(errors).length > 0) {
            setValidationErrors(errors);
            setLoading(false);
            return;
        }

        // Prepare data for submission
        const data = {
            mitarbeiternummer: formData.mitarbeiternummer,
            vorname: formData.vorname.trim(),
            nachname: formData.nachname.trim(),
            geschlecht: formData.geschlecht,
            heimadresse: formData.heimadresse,
            telefon_mobiel: formData.telefon_mobiel?.trim() || '',
            notfall_telefon: formData.notfall_telefon?.trim() || '',
            email: formData.email?.trim() || '',
            geburtsdatum: formData.geburtsdatum || null,
            geburtsland_ort: formData.geburtsland_ort?.trim() || '',
            staatangehoerigkeit: formData.staatangehoerigkeit?.trim() || '',
            steuer_id: formData.steuer_id?.trim() || '',
            familienzustand: formData.familienzustand?.trim() || '',
            krankenkasse: formData.krankenkasse?.trim() || '',
            krankenkassenummer: formData.krankenkassenummer?.trim() || '',
            bankname: formData.bankname?.trim() || '',
            IBAN: formData.IBAN?.trim() || '',
            BIC: formData.BIC?.trim() || '',
            kostenstelle: formData.kostenstelle || null,
            beschreibung: formData.beschreibung?.trim() || '',
            active: true
        };

        let savedMitarbeiter;
        
        try {
            // Create a new instance of the collection for this specific API call
            const recordService = pb.collection('mitarbeiter');
            // Disable auto-cancellation to prevent request cancellation issues
            recordService.client.autoCancellation = false;
            
            if (currentMitarbeiter?.id) {
                savedMitarbeiter = await recordService.update(currentMitarbeiter.id, data);
            } else {
                savedMitarbeiter = await recordService.create(data);
            }

            // Pass the saved mitarbeiter data to the onSuccess callback
            if (onSuccess) {
                onSuccess(savedMitarbeiter);
            }
            onClose();
        } catch (err) {
            setError(err.message || 'Fehler beim Speichern des Mitarbeiters');
        } finally {
            setLoading(false);
        }
    }, [formData, currentMitarbeiter, onClose, onSuccess]);

    // Init form when opening
    useEffect(() => {
        setFormData({
            vorname: '',
            nachname: '',
            geschlecht: '',
            heimadresse: null,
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
            kostenstelle: null,
            beschreibung: '',
            active: true,
            ...(currentMitarbeiter || {})
        });
        setError(null);
        setValidationErrors({});
        fetchRelatedCollections();
        
        if (!currentMitarbeiter) {
            generateMitarbeiternummer();
        }
    }, [currentMitarbeiter, fetchRelatedCollections, generateMitarbeiternummer]);

    // If the modal is not open, don't render anything
    if (!isOpen) {
        return null;
    }

    return (
        <div className="modal-overlay active">
            <div className="modal-content wide-modal">
                <div className="modal-header">
                    <h3>{currentMitarbeiter ? 'Mitarbeiter bearbeiten' : 'Neuer Mitarbeiter'}</h3>
                    <button className="modal-close" onClick={onClose} title="Abbrechen">
                        <FaTimes />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="mitarbeiter-form">
                    <div className="form-grid">
                        {/* Mitarbeiternummer */}
                        <div className="form-group">
                            <label>Mitarbeiternummer</label>
                            <input
                                type="text"
                                value={formData.mitarbeiternummer || ''}
                                onChange={(e) => setFormData({...formData, mitarbeiternummer: e.target.value})}
                                disabled={true}
                                placeholder="Wird automatisch generiert"
                            />
                        </div>
                        
                        {/* Vorname */}
                        <div className={`form-group ${validationErrors.vorname ? 'error' : ''}`}>
                            <label>
                                <FaUser /> Vorname *
                            </label>
                            <input
                                type="text"
                                value={formData.vorname}
                                onChange={(e) => setFormData({...formData, vorname: e.target.value})}
                                disabled={loading}
                                placeholder="Vorname des Mitarbeiters"
                            />
                            {validationErrors.vorname && 
                                <span className="error-text">{validationErrors.vorname}</span>}
                        </div>

                        {/* Nachname */}
                        <div className={`form-group ${validationErrors.nachname ? 'error' : ''}`}>
                            <label>Nachname *</label>
                            <input
                                type="text"
                                value={formData.nachname}
                                onChange={(e) => setFormData({...formData, nachname: e.target.value})}
                                disabled={loading}
                                placeholder="Nachname des Mitarbeiters"
                            />
                            {validationErrors.nachname && 
                                <span className="error-text">{validationErrors.nachname}</span>}
                        </div>

                        {/* Geschlecht */}
                        <div className={`form-group ${validationErrors.geschlecht ? 'error' : ''}`}>
                            <label>Geschlecht *</label>
                            <select
                                value={formData.geschlecht}
                                onChange={(e) => setFormData({...formData, geschlecht: e.target.value})}
                                disabled={loading}
                            >
                                <option value="">Geschlecht auswählen</option>
                                {GESCHLECHT_OPTIONS.map((option) => (
                                    <option key={option} value={option}>
                                        {option}
                                    </option>
                                ))}
                            </select>
                            {validationErrors.geschlecht && 
                                <span className="error-text">{validationErrors.geschlecht}</span>}
                        </div>

                        {/* Heimadresse */}
                        <div className={`form-group ${validationErrors.heimadresse ? 'error' : ''}`}>
                            <label>Heimadresse *</label>
                            <select
                                value={formData.heimadresse || ''}
                                onChange={(e) => setFormData({...formData, heimadresse: e.target.value})}
                                disabled={loading}
                            >
                                <option value="">Heimadresse auswählen</option>
                                {adressen.map((adresse) => (
                                    <option key={adresse.id} value={adresse.id}>
                                        {`${adresse.strasse}, ${adresse.plz} ${adresse.ort}`}
                                    </option>
                                ))}
                            </select>
                            {validationErrors.heimadresse && 
                                <span className="error-text">{validationErrors.heimadresse}</span>}
                        </div>

                        {/* Kommunikation */}
                        <div className="form-group">
                            <label>Mobiltelefon</label>
                            <input
                                type="tel"
                                value={formData.telefon_mobiel}
                                onChange={(e) => setFormData({...formData, telefon_mobiel: e.target.value})}
                                disabled={loading}
                                placeholder="Mobiltelefonnummer"
                            />
                        </div>
                        <div className="form-group">
                            <label>Notfalltelefon</label>
                            <input
                                type="tel"
                                value={formData.notfall_telefon}
                                onChange={(e) => setFormData({...formData, notfall_telefon: e.target.value})}
                                disabled={loading}
                                placeholder="Notfallkontaktnummer"
                            />
                        </div>
                        <div className="form-group">
                            <label>E-Mail</label>
                            <input
                                type="email"
                                value={formData.email}
                                onChange={(e) => setFormData({...formData, email: e.target.value})}
                                disabled={loading}
                                placeholder="Geschäfts-E-Mail"
                            />
                        </div>

                        {/* Persönliche Informationen */}
                        <div className="form-group">
                            <label>Geburtsdatum</label>
                            <input
                                type="date"
                                value={formData.geburtsdatum}
                                onChange={(e) => setFormData({...formData, geburtsdatum: e.target.value})}
                                disabled={loading}
                            />
                        </div>
                        <div className="form-group">
                            <label>Geburtsland/Ort</label>
                            <input
                                type="text"
                                value={formData.geburtsland_ort}
                                onChange={(e) => setFormData({...formData, geburtsland_ort: e.target.value})}
                                disabled={loading}
                                placeholder="Geburtsort"
                            />
                        </div>
                        <div className="form-group">
                            <label>Staatsangehörigkeit</label>
                            <input
                                type="text"
                                value={formData.staatangehoerigkeit}
                                onChange={(e) => setFormData({...formData, staatangehoerigkeit: e.target.value})}
                                disabled={loading}
                                placeholder="Nationalität"
                            />
                        </div>

                        {/* Steuer und Versicherung */}
                        <div className="form-group">
                            <label>Steuer-ID</label>
                            <input
                                type="text"
                                value={formData.steuer_id}
                                onChange={(e) => setFormData({...formData, steuer_id: e.target.value})}
                                disabled={loading}
                                placeholder="Steueridentifikationsnummer"
                            />
                        </div>
                        <div className="form-group">
                            <label>Familienzustand</label>
                            <input
                                type="text"
                                value={formData.familienzustand}
                                onChange={(e) => setFormData({...formData, familienzustand: e.target.value})}
                                disabled={loading}
                                placeholder="z.B. Verheiratet, Ledig"
                            />
                        </div>
                        <div className="form-group">
                            <label>Krankenkasse</label>
                            <input
                                type="text"
                                value={formData.krankenkasse}
                                onChange={(e) => setFormData({...formData, krankenkasse: e.target.value})}
                                disabled={loading}
                                placeholder="Name der Krankenkasse"
                            />
                        </div>
                        <div className="form-group">
                            <label>Krankenkassennummer</label>
                            <input
                                type="text"
                                value={formData.krankenkassenummer}
                                onChange={(e) => setFormData({...formData, krankenkassenummer: e.target.value})}
                                disabled={loading}
                                placeholder="Versichertennummer"
                            />
                        </div>

                        {/* Bankdaten */}
                        <div className="form-group">
                            <label>Bankname</label>
                            <input
                                type="text"
                                value={formData.bankname}
                                onChange={(e) => setFormData({...formData, bankname: e.target.value})}
                                disabled={loading}
                                placeholder="Name der Bank"
                            />
                        </div>
                        <div className="form-group">
                            <label>IBAN</label>
                            <input
                                type="text"
                                value={formData.IBAN}
                                onChange={(e) => setFormData({...formData, IBAN: e.target.value})}
                                disabled={loading}
                                placeholder="Internationale Bankkontonummer"
                            />
                        </div>
                        <div className="form-group">
                            <label>BIC</label>
                            <input
                                type="text"
                                value={formData.BIC}
                                onChange={(e) => setFormData({...formData, BIC: e.target.value})}
                                disabled={loading}
                                placeholder="Bank Identifier Code"
                            />
                        </div>

                        {/* Kostenstelle */}
                        <div className="form-group">
                            <label>
                                <FaIdCard /> Kostenstelle
                            </label>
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
                        </div>

                        {/* Beschreibung */}
                        <div className="form-group full-width">
                            <label>Beschreibung</label>
                            <textarea
                                value={formData.beschreibung}
                                onChange={(e) => setFormData({...formData, beschreibung: e.target.value})}
                                disabled={loading}
                                rows="3"
                                placeholder="Zusätzliche Informationen über den Mitarbeiter"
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

ModalFormMitarbeiter.propTypes = {
    currentMitarbeiter: PropTypes.object,
    onClose: PropTypes.func.isRequired,
    onSuccess: PropTypes.func,
    isOpen: PropTypes.bool
};

export default ModalFormMitarbeiter;
