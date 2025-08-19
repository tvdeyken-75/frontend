import React from 'react';
import PropTypes from 'prop-types';
import { 
  FaSave, 
  FaTimes, 
  FaUser, 
  FaBuilding, 
  FaIdCard, 
  FaMapMarkerAlt, 
  FaPhone, 
  FaMobileAlt, 
  FaPhoneAlt, 
  FaEnvelope, 
  FaClock, 
  FaPlus,
} from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@kunden/StyleKunden.css';
import '@styles/modal-viewport-fix.css'; // Import de viewport fix CSS
// import modal for addresses
import ModalFormAdresseKunde from '@components/Kunden/ModalFormAdresseKunde';
// import modal for kontakten
import ModalFormKontakt from '@components/ModalFormKontakt';
// import modal for payment terms
import ModalFormZahlungsbedingung from '@components/ModalFormZahlungsbedingung';


const ModalFormKunde = ({ 
    isOpen = false, 
    onClose = () => {}, 
    initialData = {}, 
    onSuccess = () => {} 
}) => {
    const initialDataRef = React.useRef(initialData);

    const createInitialState = React.useCallback((data = {}) => ({
        kundennummer: data?.kundennummer || '',  
        kurzname: data?.kurzname || '',
        betriebsname: data?.betriebsname || '',
        steuer_id: data?.steuer_id || '',
        hauptadresse: data?.hauptadresse || null,
        andere_adressen: data?.andere_adressen || [],
        kontakt: data?.kontakt || '',
        disponent: data?.disponent || '',
        telefon: data?.telefon || '',
        mobiltelefon: data?.mobiltelefon || '',
        notfall_telefon: data?.notfall_telefon || '',
        haupt_email: data?.haupt_email || '',
        finanz_emails: data?.finanz_emails || [],
        bankname: data?.bankname || '',
        IBAN: data?.IBAN || '',
        BIC: data?.BIC || '',
        zahlungsfrist: data?.zahlungsfrist || null,
        maut: data?.maut ?? false,
        active: data?.active ?? true
    }), []);

    const [formData, setFormData] = React.useState(() => createInitialState(initialData));
    const [loading, setLoading] = React.useState(false);
    const [error, setError] = React.useState(null);
    const [validationErrors, setValidationErrors] = React.useState({});
    const [addresses, setAddresses] = React.useState([]);
    const [paymentTerms, setPaymentTerms] = React.useState([]);
    const [contacts, setContacts] = React.useState([]);
    const [laender, setLaender] = React.useState([]); // State voor landen
    const isMounted = React.useRef(true);
    
    // State voor de adres modal
    const [isAdresseModalOpen, setIsAdresseModalOpen] = React.useState(false);

    // Handler voor het openen van de adres modal
    const handleOpenAdresseModal = () => {
        setIsAdresseModalOpen(true);
    };

    // Handler voor het sluiten van de adres modal
    const handleCloseAdresseModal = () => {
        setIsAdresseModalOpen(false);
    };

    // Handler voor het succesvol toevoegen van een adres
    const handleAdresseSuccess = async (newAdresse) => {
        try {
            // Maak een nieuwe service instance
            const addressService = pb.collection('adresse');
            addressService.client.autoCancellation = false;
            
            // Haal de nieuwste adressen op
            const addressesResponse = await addressService.getFullList({
                sort: 'kurzname',
                filter: 'active = true',
                signal: new AbortController().signal
            });
            
            if (isMounted.current) {
                // Update de addresses state
                setAddresses(addressesResponse);
                
                // Log voor debugging
                console.log('New address added:', newAdresse);
                console.log('Updated addresses list:', addressesResponse);
                
                // Selecteer automatisch het nieuwe adres als hoofdadres
                setFormData(prev => ({
                    ...prev,
                    hauptadresse: newAdresse.id
                }));
            }
        } catch (error) {
            console.error('Error handling new address:', error);
            // Toon een foutmelding aan de gebruiker indien nodig
        } finally {
            // Sluit de modal
            handleCloseAdresseModal();
        }
    };

    // State voor de kontakt modal
    const [isKontaktModalOpen, setIsKontaktModalOpen] = React.useState(false);

    // Handler voor het openen van de kontakt modal
    const handleOpenKontaktModal = () => {
        setIsKontaktModalOpen(true);
    };

    // Handler voor het sluiten van de kontakt modal
    const handleCloseKontaktModal = () => {
        setIsKontaktModalOpen(false);
    };

    // Handler voor het succesvol toevoegen van een kontakt
    const handleKontaktSuccess = async (newKontakt) => {
        // Haal de contacten opnieuw op om het nieuwe contact in de lijst te krijgen
        if (isMounted.current) {
            const contactService = pb.collection('kontakt');
            contactService.client.autoCancellation = false;
            
            try {
                const contactsResponse = await contactService.getFullList({
                    sort: 'nachname',
                    signal: new AbortController().signal
                });
                
                if (isMounted.current) {
                    setContacts(contactsResponse);
                    // Selecteer automatisch het nieuwe contact als er nog geen is
                    if (!formData.kontakt) {
                        setFormData(prev => ({
                            ...prev,
                            kontakt: newKontakt.id
                        }));
                    }
                }
            } catch (error) {
                console.error('Error fetching contacts after adding new one:', error);
            }
        }
        
        // Sluit de modal
        handleCloseKontaktModal();
    };

    // State voor de zahlungsbedingung modal
    const [isZahlungsbedingungModalOpen, setIsZahlungsbedingungModalOpen] = React.useState(false);

    // Handler voor het openen van de zahlungsbedingung modal
    const handleOpenZahlungsbedingungModal = () => {
        setIsZahlungsbedingungModalOpen(true);
    };

    // Handler voor het sluiten van de zahlungsbedingung modal
    const handleCloseZahlungsbedingungModal = () => {
        setIsZahlungsbedingungModalOpen(false);
    };

    // Handler voor het succesvol toevoegen van een zahlungsbedingung
    const handleZahlungsbedingungSuccess = async (newZahlungsbedingung) => {
        // Haal de zahlungsbedingungen opnieuw op om het nieuwe zahlungsbedingung in de lijst te krijgen
        if (isMounted.current) {
            const paymentTermService = pb.collection('zahlungsbedingung');
            paymentTermService.client.autoCancellation = false;
            
            try {
                const paymentTermsResponse = await paymentTermService.getFullList({
                    sort: 'anzahl_tagen',
                    filter: 'active = true'
                });
                
                if (isMounted.current) {
                    setPaymentTerms(paymentTermsResponse);
                    // Selecteer automatisch het nieuwe zahlungsbedingung als er nog geen is
                    if (!formData.zahlungsfrist) {
                        setFormData(prev => ({
                            ...prev,
                            zahlungsfrist: newZahlungsbedingung.id
                        }));
                    }
                }
            } catch (error) {
                console.error('Error fetching payment terms after adding new one:', error);
            }
        }
        
        // Sluit de modal
        handleCloseZahlungsbedingungModal();
    };

    const generateNextKundennummer = async () => {
        const result = await pb.collection('kunde').getList(1, 1, {
            sort: '-kundennummer'
        });
        return result.items.length === 0 
            ? 'K-0001' 
            : `K-${(parseInt(result.items[0].kundennummer.split('-')[1]) + 1).toString().padStart(4, '0')}`;
    };

    React.useEffect(() => {
        return () => {
            isMounted.current = false;
        };
    }, []);

    React.useEffect(() => {
        initialDataRef.current = initialData;
    }, [initialData]);

    React.useEffect(() => {
        if (!isOpen) return;
        setFormData(createInitialState(initialDataRef.current));
        setError(null);
        setValidationErrors({});
    }, [isOpen, createInitialState]);

    React.useEffect(() => {
        if (!isOpen) return;
        
        const abortController = new AbortController();
        
        const fetchData = async () => {
            try {
                // Create new instances of the collections for each API call
                const addressService = pb.collection('adresse');
                const paymentTermService = pb.collection('zahlungsbedingung');
                const contactService = pb.collection('kontakt');
                const landService = pb.collection('laender');
                
                // Disable auto-cancellation for these specific instances
                addressService.client.autoCancellation = false;
                paymentTermService.client.autoCancellation = false;
                contactService.client.autoCancellation = false;
                landService.client.autoCancellation = false;
                
                // Create new AbortController for each request
                const addressAbortController = new AbortController();
                const paymentTermAbortController = new AbortController();
                const contactAbortController = new AbortController();
                const landAbortController = new AbortController();
                
                console.log("Fetching data from collections:", {
                    address: addressService.collectionIdOrName,
                    paymentTerm: paymentTermService.collectionIdOrName,
                    contact: contactService.collectionIdOrName,
                    land: landService.collectionIdOrName
                });
                
                // Verify collection names
                const validCollections = ['adresse', 'zahlungsbedingung', 'kontakt', 'laender'];
                if (!validCollections.includes(addressService.collectionIdOrName) ||
                    !validCollections.includes(paymentTermService.collectionIdOrName) ||
                    !validCollections.includes(contactService.collectionIdOrName) ||
                    !validCollections.includes(landService.collectionIdOrName)) {
                    throw new Error('Invalid collection name');
                }
                
                const [addressesResponse, paymentTermsResponse, contactsResponse, laenderResponse] = await Promise.all([
                    addressService.getFullList({
                        sort: 'kurzname',
                        filter: 'active = true',
                        signal: addressAbortController.signal
                    }).catch(error => {
                        console.error('Address fetch error:', error);
                        return [];
                    }),
                    paymentTermService.getFullList({
                        sort: 'anzahl_tagen',
                        filter: 'active = true',
                        signal: paymentTermAbortController.signal
                    }).catch(error => {
                        console.error('Payment term fetch error:', error);
                        return [];
                    }),
                    contactService.getFullList({
                        sort: 'nachname',
                        signal: contactAbortController.signal
                    }).catch(error => {
                        console.error('Contact fetch error:', error);
                        return [];
                    }),
                    landService.getFullList({
                        sort: 'name',
                        signal: landAbortController.signal
                    }).catch(error => {
                        console.error('Land fetch error:', error);
                        return [];
                    })
                ]);
                
                console.log("API Responses:", {
                    addresses: addressesResponse,
                    paymentTerms: paymentTermsResponse,
                    contacts: contactsResponse,
                    laender: laenderResponse
                });
                
                console.log("Raw payment terms data:", paymentTermsResponse);
                console.log("Payment terms data structure:", {
                    length: paymentTermsResponse.length,
                    firstItem: paymentTermsResponse[0] || null,
                    hasExpectedFields: paymentTermsResponse[0] && 'beschreibung' in paymentTermsResponse[0]
                });
                
                // Directly update state with the response data
                setAddresses(addressesResponse);
                setPaymentTerms(paymentTermsResponse);
                setContacts(contactsResponse);
                setLaender(laenderResponse);

                // Log the state after updates
                console.log('State after updates:', {
                    addresses,
                    paymentTerms,
                    contacts,
                    laender
                });
            } catch (error) {
                console.error('Error fetching data:', error);
                if (error.name !== 'AbortError' && isMounted.current) {
                    setError('Fehler beim Laden der Daten');
                }
            }
        };

        fetchData();
        return () => {
            abortController.abort();
        };
    }, [isOpen, isMounted, setAddresses, setPaymentTerms, setContacts, setLaender]);

    React.useEffect(() => {
        console.log('Current payment terms state:', {
            length: paymentTerms.length,
            firstItem: paymentTerms[0] || null
        });
    }, [paymentTerms]);

    const handleChange = (field) => (event) => {
        let value = event.target.type === 'checkbox' 
            ? event.target.checked 
            : event.target.value;

        // For select boxes, ensure we only store the ID
        if (field === 'hauptadresse' || field === 'kontakt' || field === 'zahlungsfrist') {
            value = value || null; // Convert empty string to null
        }

        setFormData(prev => ({
            ...prev,
            [field]: value
        }));

        // Clear validation error when field is changed
        if (validationErrors[field]) {
            setValidationErrors(prev => ({
                ...prev,
                [field]: null
            }));
        }
    };

    const prepareFormData = () => {
        const data = { ...formData };
        
        // Ensure active is a boolean
        data.active = Boolean(data.active);
        
        // Ensure select fields only contain IDs
        data.hauptadresse = data.hauptadresse || null;
        data.kontakt = data.kontakt || null;
        data.zahlungsfrist = data.zahlungsfrist || null;
        
        return data;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        
        // Validation
        const errors = {};
        if (!formData.kurzname) errors.kurzname = 'Kurzname ist erforderlich';
        if (!formData.betriebsname) errors.betriebsname = 'Betriebsname ist erforderlich';
        
        if (Object.keys(errors).length > 0) {
            setValidationErrors(errors);
            return;
        }
        
        setLoading(true);
        setError(null);
        setValidationErrors({});
        
        try {
            // Create a new instance of the collection for the API call
            const kundeService = pb.collection('kunde');
            
            // Disable auto-cancellation
            kundeService.client.autoCancellation = false;
            
            const data = prepareFormData();
            
            if (initialDataRef.current?.id) {
                await kundeService.update(initialDataRef.current.id, data);
            } else {
                // Generate kundennummer for new customers
                if (!data.kundennummer) {
                    data.kundennummer = await generateNextKundennummer();
                }
                await kundeService.create(data);
            }
            
            onSuccess();
        } catch (error) {
            console.error('Error saving kunde:', error);
            setError('Fehler beim Speichern des Kunden');
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="module-modal-overlay active">
            <div className="module-modal-content wide-modal">
                <div className="module-modal-header">
                    <h3>{initialDataRef.current.id ? 'Kunde bearbeiten' : 'Neuer Kunde'}</h3>
                    <button className="module-modal-close" onClick={onClose} title="Abbrechen">
                        <FaTimes />
                    </button>
                </div>
                <form onSubmit={handleSubmit}>
                    {error && <div className="module-error-text">{error}</div>}
                    <div className="module-form-section">
                        <div className="module-form-section-row">
                            <div className="module-form-group">
                                <label><span><FaUser /></span><span>Kurzname</span><span>*</span></label>
                                <input
                                    type="text"
                                    value={formData.kurzname}
                                    onChange={handleChange('kurzname')}
                                    placeholder="z.B. ACME GmbH"
                                    className="module-form-group"
                                />
                                {validationErrors.kurzname && <span className="module-error-text">{validationErrors.kurzname}</span>}
                            </div>
                            <div className="module-form-group">
                                <label><span><FaBuilding /></span><span>Betriebsname</span><span>*</span></label>
                                <input
                                    type="text"
                                    value={formData.betriebsname}
                                    onChange={handleChange('betriebsname')}
                                    placeholder="Vollständiger Firmenname"
                                    className="module-form-group"
                                />
                                {validationErrors.betriebsname && <span className="module-error-text">{validationErrors.betriebsname}</span>}
                            </div>
                        </div>
                        <div className="module-form-section-row">
                        <div className="module-form-group">
                                <label><span><FaIdCard /></span><span>Steuer-ID</span></label>
                                <input
                                    type="text"
                                    value={formData.steuer_id}
                                    onChange={handleChange('steuer_id')}
                                    placeholder="DE123456789"
                                    className="module-form-group"
                                />
                            </div>
                            <div className="module-form-group">
                                <label><span><FaMapMarkerAlt /></span><span>Hauptadresse</span><span>*</span></label>
                                <select
                                    value={formData.hauptadresse || ''}
                                    onChange={(e) => setFormData(prev => ({ ...prev, hauptadresse: e.target.value }))}
                                    className="module-form-select-modal"
                                >
                                    <option value="">Bitte wählen</option>
                                    {addresses && addresses.map(address => (
                                        <option key={address.id} value={address.id}>
                                            {address.kurzname} - {address.firma_pers}, {address.strasse} {address.hausnummer}, {address.plz} {address.ort}
                                        </option>
                                    ))}
                                </select>
                                {validationErrors.hauptadresse && <div className="module-error">{validationErrors.hauptadresse}</div>}
                                {/* Add adresse button met een plus icon */}
                                <button type="button" className="modal-add-new-button" onClick={handleOpenAdresseModal}>
                                    <FaPlus />
                                </button>
                            </div>
                        </div>
                    </div>
                    <div className="module-form-section">
                        <div className="module-form-section-row">
                            <div className="module-form-group">
                                <label><span><FaPhone /></span><span>Telefon</span></label>
                                <input
                                    type="text"
                                    value={formData.telefon}
                                    onChange={handleChange('telefon')}
                                    placeholder="Telefonnummer"
                                    className="module-form-group"
                                />
                            </div>
                            <div className="module-form-group">
                                <label><span><FaMobileAlt /></span><span>Mobiltelefon</span></label>
                                <input
                                    type="text"
                                    value={formData.mobiltelefon}
                                    onChange={handleChange('mobiltelefon')}
                                    placeholder="Mobilnummer"
                                    className="module-form-group"
                                />
                            </div>
                        </div>
                        <div className="module-form-section-row">
                            <div className="module-form-group">
                                <label><span><FaPhoneAlt /></span><span>Notfall-Telefon</span></label>
                                <input
                                    type="text"
                                    value={formData.notfall_telefon}
                                    onChange={handleChange('notfall_telefon')}
                                    placeholder="Notfallnummer"
                                    className="module-form-group"
                                />
                            </div>
                            <div className="module-form-group">
                                <label><span><FaEnvelope /></span><span>Haupt-Email</span></label>
                                <input
                                    type="email"
                                    value={formData.haupt_email}
                                    onChange={handleChange('haupt_email')}
                                    placeholder="info@domain.de"
                                    className="module-form-group"
                                />
                            </div>
                        </div>
                    </div>
                    <div className="module-form-section">
                        <div className="module-form-section-row">
                            <div className="module-form-group">
                                <label><span><FaUser /></span><span>Kontaktperson</span></label>
                                <select
                                    value={formData.kontakt || ''}
                                    onChange={(e) => setFormData(prev => ({ ...prev, kontakt: e.target.value }))}
                                    className="module-form-select-modal"
                                >
                                    <option value="">Bitte wählen</option>
                                    {contacts && contacts.map(contact => (
                                        <option key={contact.id} value={contact.id}>
                                            {contact.vorname} {contact.nachname} ({contact.betrieb})
                                        </option>
                                    ))}
                                </select>
                                {contacts && contacts.length === 0 && (
                                    <div style={{color: 'red', marginTop: '5px'}}>Keine Kontakte verfügbar</div>
                                )}
                                {/* Add contact button met een plus icon */}
                                <button type="button" className="modal-add-new-button" onClick={handleOpenKontaktModal}>
                                    <FaPlus />
                                </button>
                                {isKontaktModalOpen && (
                                    <ModalFormKontakt
                                        isOpen={isKontaktModalOpen}
                                        onClose={handleCloseKontaktModal}
                                        onSuccess={handleKontaktSuccess}
                                    />
                                )}
                            </div>
                            <div className="module-form-group">
                                <label><span><FaUser /></span><span>Disponent</span></label>
                                <select
                                    value={formData.disponent || ''}
                                    onChange={(e) => setFormData(prev => ({ ...prev, disponent: e.target.value }))}
                                    className="module-form-select-modal"
                                >
                                    <option value="">Bitte wählen</option>
                                    {contacts && contacts.map(contact => (
                                        <option key={contact.id} value={contact.id}>
                                            {contact.vorname} {contact.nachname} ({contact.betrieb})
                                        </option>
                                    ))}
                                </select>
                                {/* Add contact button met een plus icon */}
                                <button type="button" className="modal-add-new-button" onClick={handleOpenKontaktModal}>
                                    <FaPlus />
                                </button>
                                {isKontaktModalOpen && (
                                    <ModalFormKontakt
                                        isOpen={isKontaktModalOpen}
                                        onClose={handleCloseKontaktModal}
                                        onSuccess={handleKontaktSuccess}
                                    />
                                )}
                            </div>
                        </div>
                    </div>
                    <div className="module-form-section">
                        <div className="module-form-section-row">
                            <div className="module-form-group">
                                <label><span><FaBuilding /></span><span>Bankname</span></label>
                                <input
                                    type="text"
                                    value={formData.bankname}
                                    onChange={handleChange('bankname')}
                                    placeholder="Bankname"
                                    className="module-form-group"
                                />
                            </div>
                            <div className="module-form-group">
                                <label><span><FaBuilding /></span><span>IBAN</span></label>
                                <input
                                    type="text"
                                    value={formData.IBAN}
                                    onChange={handleChange('IBAN')}
                                    placeholder="IBAN"
                                    className="module-form-group"
                                />
                            </div>
                        </div>
                        <div className="module-form-section-row">
                            <div className="module-form-group">
                                <label><span><FaBuilding /></span><span>BIC</span></label>
                                <input
                                    type="text"
                                    value={formData.BIC}
                                    onChange={handleChange('BIC')}
                                    placeholder="BIC"
                                    className="module-form-group"
                                />
                            </div>
                            <div className="module-form-group">
                                <label><span><FaClock /></span><span>Zahlungsfrist</span></label>
                                <select
                                    value={formData.zahlungsfrist || ''}
                                    onChange={(e) => setFormData(prev => ({ 
                                        ...prev, 
                                        zahlungsfrist: e.target.value === '' ? null : e.target.value 
                                    }))}
                                    className="module-form-select-modal"
                                >
                                    <option value="">Bitte wählen</option>
                                    {paymentTerms && paymentTerms.length > 0 ? (
                                        paymentTerms.map(term => (
                                            <option key={term.id} value={term.id}>
                                                {term.beschreibung} ({term.anzahl_tagen} Tage)
                                            </option>
                                        ))
                                    ) : (
                                        <option value="" disabled>No payment terms available</option>
                                    )}
                                </select>
                                {/* Add payment term button met een plus icon */}
                                <button type="button" className="modal-add-new-button" onClick={handleOpenZahlungsbedingungModal}>
                                    <FaPlus />
                                </button>
                                {isZahlungsbedingungModalOpen && (
                                    <ModalFormZahlungsbedingung
                                        isOpen={isZahlungsbedingungModalOpen}
                                        onClose={handleCloseZahlungsbedingungModal}
                                        onSuccess={handleZahlungsbedingungSuccess}
                                    />
                                )}
                            </div>
                        </div>
                    </div>
                    <div className="module-form-section">
                        <div className="module-form-section-row">
                        <div className="module-form-group checkbox-container">
                                <input
                                    type="checkbox"
                                    checked={formData.maut}
                                    onChange={handleChange('maut')}
                                    disabled={loading}
                                    id="maut-checkbox"
                                />
                                <label htmlFor="maut-checkbox">
                                    <span>
                                        Maut?
                                        {formData.maut && <span> (zusätzliche 12,5% zur Tourpreis)</span>}
                                    </span>
                                </label>
                            </div>
                            <div className="module-form-group checkbox-container">
                                <input
                                    type="checkbox"
                                    checked={formData.active}
                                    onChange={handleChange('active')}
                                    disabled={loading}
                                    id="active-checkbox"
                                />
                                <label htmlFor="active-checkbox">
                                    <span>Activ?</span>
                                </label>
                            </div>
                        </div>
                    </div>
                    <div className="module-modal-footer">
                        <button type="button" onClick={onClose} className="module-button secondary">Abbrechen</button>
                        <button type="submit" className="module-button primary" disabled={loading}>
                            {loading ? <span>Loading...</span> : <FaSave />}
                            Speichern
                        </button>
                    </div>
                </form> {/* Closing form tag */}

                {/* ModalFormAdresseKunde hier geplaatst, buiten de form */}
                {isAdresseModalOpen && (
                    <ModalFormAdresseKunde
                        isOpen={isAdresseModalOpen}
                        onClose={handleCloseAdresseModal}
                        onSuccess={handleAdresseSuccess}
                        laender={laender} // Zorg dat laender wordt doorgegeven
                    />
                )}

            </div>
        </div>
    );
};

ModalFormKunde.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    initialData: PropTypes.shape({
        id: PropTypes.string,
        kundennummer: PropTypes.string,
        kurzname: PropTypes.string,
        betriebsname: PropTypes.string,
        steuer_id: PropTypes.string,
        hauptadresse: PropTypes.string,
        andere_adressen: PropTypes.arrayOf(PropTypes.string),
        kontakt: PropTypes.string,
        disponent: PropTypes.string,
        telefon: PropTypes.string,
        mobiltelefon: PropTypes.string,
        notfall_telefon: PropTypes.string,
        haupt_email: PropTypes.string,
        finanz_emails: PropTypes.oneOfType([
            PropTypes.arrayOf(PropTypes.string),
            PropTypes.string
        ]),
        bankname: PropTypes.string,
        IBAN: PropTypes.string,
        BIC: PropTypes.string,
        zahlungsfrist: PropTypes.string,
        active: PropTypes.bool
    }),
    onSuccess: PropTypes.func.isRequired
};

export default ModalFormKunde;
