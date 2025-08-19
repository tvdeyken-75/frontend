import React from 'react';
import PropTypes from 'prop-types';
import { FaSave, FaTimes } from 'react-icons/fa';
import pb from '@services/pocketbase';

const ModalFormLieferant = ({ 
    isOpen = false, 
    onClose = () => {}, 
    initialData = {}, 
    onSuccess = () => {} 
}) => {
    const initialDataRef = React.useRef(initialData);

    const createInitialState = React.useCallback((data = {}) => ({
        lieferantennummer: '',
        kurzname: data?.kurzname || '',
        betriebsname: data?.betriebsname || '',
        steuer_id: data?.steuer_id || '',
        hauptadresse: data?.hauptadresse || null,
        andere_adressen: data?.andere_adressen || [],
        kontakten: data?.kontakten || [],
        subunternehmer: data?.subunternehmer || false,
        telefon: data?.telefon || '',
        mobiltelefon: data?.mobiltelefon || '',
        notfall_telefon: data?.notfall_telefon || '',
        haupt_email: data?.haupt_email || '',
        finanz_emails: data?.finanz_emails || [],
        bankname: data?.bankname || '',
        IBAN: data?.IBAN || '',
        BIC: data?.BIC || '',
        zahlungsfrist: data?.zahlungsfrist || null,
        active: data?.active ?? true
    }), []);

    const [formData, setFormData] = React.useState(() => createInitialState(initialData));
    const [loading, setLoading] = React.useState(false);
    const [error, setError] = React.useState(null);
    const [validationErrors, setValidationErrors] = React.useState({});
    const [addresses, setAddresses] = React.useState([]);
    const [paymentTerms, setPaymentTerms] = React.useState([]);
    const [contacts, setContacts] = React.useState([]);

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
        const fetchAddresses = async () => {
            try {
                const records = await pb.collection('adresse').getFullList({
                    sort: 'ort',
                });
                setAddresses(records);
            } catch (err) {
                console.error('Error fetching addresses:', err);
            }
        };
        fetchAddresses();
    }, [isOpen]);

    React.useEffect(() => {
        if (!isOpen) return;
        const fetchPaymentTerms = async () => {
            try {
                const records = await pb.collection('zahlungsbedingung').getFullList({
                    sort: 'zahlungsfrist',
                });
                setPaymentTerms(records);
            } catch (err) {
                console.error('Error fetching payment terms:', err);
            }
        };
        fetchPaymentTerms();
    }, [isOpen]);

    React.useEffect(() => {
        if (!isOpen) return;
        const fetchContacts = async () => {
            try {
                const records = await pb.collection('kontakt').getFullList({
                    sort: 'nachname',
                    filter: 'active = true'
                });
                setContacts(records);
            } catch (err) {
                console.error('Error fetching contacts:', err);
            }
        };
        fetchContacts();
    }, [isOpen]);

    const handleChange = (field) => (event) => {
        const value = event.target.type === 'checkbox' 
            ? event.target.checked 
            : event.target.value;
        setFormData(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const handleContactsChange = (event) => {
        const selectedOptions = Array.from(event.target.selectedOptions, option => option.value);
        setFormData(prev => ({
            ...prev,
            kontakten: selectedOptions
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setValidationErrors({});

        // Validate required fields
        const errors = {};
        if (!formData.kurzname.trim()) {
            errors.kurzname = 'Kurzname ist erforderlich';
        }
        if (!formData.betriebsname.trim()) {
            errors.betriebsname = 'Betriebsname ist erforderlich';
        }
        if (!formData.hauptadresse) {
            errors.hauptadresse = 'Hauptadresse auswählen';
        }

        if (Object.keys(errors).length > 0) {
            setValidationErrors(errors);
            setLoading(false);
            return;
        }

        try {
            // Get the next lieferantennummer if creating new record
            let nextNumber = 'L-00001';
            if (!initialDataRef.current.id) {
                try {
                    const lastRecord = await pb.collection('lieferant').getList(1, 1, {
                        sort: '-lieferantennummer',
                    });
                    if (lastRecord.items.length > 0) {
                        const lastNum = parseInt(lastRecord.items[0].lieferantennummer.split('-')[1]);
                        nextNumber = `L-${String(lastNum + 1).padStart(5, '0')}`;
                    }
                } catch (err) {
                    console.error('Error getting last lieferantennummer:', err);
                }
            }

            const data = {
                ...formData,
                lieferantennummer: initialDataRef.current.id ? formData.lieferantennummer : nextNumber,
                hauptadresse: formData.hauptadresse || null,
                andere_adressen: formData.andere_adressen || [],
                kontakten: formData.kontakten || [],
                subunternehmer: Boolean(formData.subunternehmer),
                finanz_emails: Array.isArray(formData.finanz_emails) ? formData.finanz_emails : [],
                zahlungsfrist: formData.zahlungsfrist || null,
                active: Boolean(formData.active)
            };

            let result;
            if (initialDataRef.current.id) {
                result = await pb.collection('lieferant').update(initialDataRef.current.id, data);
            } else {
                result = await pb.collection('lieferant').create(data);
            }

            onSuccess(result);
            onClose();
        } catch (err) {
            console.error('Submission error:', err);
            setError(err.message || 'Fehler beim Speichern des Lieferanten');
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content wide-modal">
                <div className="modal-header">
                    <h3>{initialDataRef.current.id ? 'Lieferant bearbeiten' : 'Neuer Lieferant'}</h3>
                    <button className="modal-close" onClick={onClose} title="Abbrechen">
                        <FaTimes />
                    </button>
                </div>
                <form onSubmit={handleSubmit}>
                    {error && <div className="error-text">{error}</div>}
                    <div className="form-grid">
                        <div className={`form-group ${validationErrors.kurzname ? 'error' : ''}`}> 
                            <label>Kurzname *</label>
                            <input
                                type="text"
                                value={formData.kurzname}
                                onChange={handleChange('kurzname')}
                                placeholder="z.B. ACME GmbH"
                            />
                            {validationErrors.kurzname && <span className="error-text">{validationErrors.kurzname}</span>}
                        </div>
                        <div className={`form-group ${validationErrors.betriebsname ? 'error' : ''}`}> 
                            <label>Betriebsname *</label>
                            <input
                                type="text"
                                value={formData.betriebsname}
                                onChange={handleChange('betriebsname')}
                                placeholder="Vollständiger Firmenname"
                            />
                            {validationErrors.betriebsname && <span className="error-text">{validationErrors.betriebsname}</span>}
                        </div>
                        <div className="form-group">
                            <label>Steuer-ID</label>
                            <input
                                type="text"
                                value={formData.steuer_id}
                                onChange={handleChange('steuer_id')}
                                placeholder="DE123456789"
                            />
                        </div>
                        <div className="form-group">
                            <label>Hauptadresse *</label>
                            <select
                                value={formData.hauptadresse || ''}
                                onChange={handleChange('hauptadresse')}
                            >
                                <option value="">Bitte wählen</option>
                                {addresses.map(address => (
                                    <option key={address.id} value={address.id}>
                                        {address.kurzname} ({address.ort})
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="form-group">
                            <label>Kontakte</label>
                            <select
                                multiple
                                value={formData.kontakten || []}
                                onChange={handleContactsChange}
                                size="5"
                                style={{
                                    width: '100%',
                                    minHeight: '120px'
                                }}
                            >
                                {contacts.map(contact => (
                                    <option key={contact.id} value={contact.id}>
                                        {contact.nachname}, {contact.vorname}
                                        {contact.abteilung && ` (${contact.abteilung})`}
                                    </option>
                                ))}
                            </select>
                            <small style={{
                                display: 'block',
                                marginTop: '0.25rem',
                                color: 'var(--text-muted)',
                                fontSize: '0.875em'
                            }}>
                                Strg/Cmd + Klick für Mehrfachauswahl
                            </small>
                        </div>
                        <div className="form-group">
                            <label>Telefon</label>
                            <input
                                type="text"
                                value={formData.telefon}
                                onChange={handleChange('telefon')}
                                placeholder="Telefonnummer"
                            />
                        </div>
                        <div className="form-group">
                            <label>Mobiltelefon</label>
                            <input
                                type="text"
                                value={formData.mobiltelefon}
                                onChange={handleChange('mobiltelefon')}
                                placeholder="Mobilnummer"
                            />
                        </div>
                        <div className="form-group">
                            <label>Notfall-Telefon</label>
                            <input
                                type="text"
                                value={formData.notfall_telefon}
                                onChange={handleChange('notfall_telefon')}
                                placeholder="Notfallnummer"
                            />
                        </div>
                        <div className="form-group">
                            <label>Haupt-Email</label>
                            <input
                                type="email"
                                value={formData.haupt_email}
                                onChange={handleChange('haupt_email')}
                                placeholder="info@domain.de"
                            />
                        </div>
                        <div className="form-group">
                            <label>Bankname</label>
                            <input
                                type="text"
                                value={formData.bankname}
                                onChange={handleChange('bankname')}
                                placeholder="Bankname"
                            />
                        </div>
                        <div className="form-group">
                            <label>IBAN</label>
                            <input
                                type="text"
                                value={formData.IBAN}
                                onChange={handleChange('IBAN')}
                                placeholder="IBAN"
                            />
                        </div>
                        <div className="form-group">
                            <label>BIC</label>
                            <input
                                type="text"
                                value={formData.BIC}
                                onChange={handleChange('BIC')}
                                placeholder="BIC"
                            />
                        </div>
                        <div className="form-group">
                            <label>Zahlungsfrist</label>
                            <select
                                value={formData.zahlungsfrist || ''}
                                onChange={handleChange('zahlungsfrist')}
                            >
                                <option value="">Bitte wählen</option>
                                {paymentTerms.map(term => (
                                    <option key={term.id} value={term.id}>
                                        {term.zahlungsfrist}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="form-row checkbox-group">
                            <div className="form-group checkbox-container">
                                <input
                                    type="checkbox"
                                    checked={formData.active}
                                    onChange={handleChange('active')}
                                    disabled={loading}
                                    id="active-checkbox"
                                />
                                <label htmlFor="active-checkbox">Aktiv</label>
                            </div>
                        </div>
                    </div>
                    <div className="modal-footer">
                        <button 
                            type="button" 
                            className="button secondary" 
                            onClick={onClose}
                        >
                            <FaTimes /> Abbrechen
                        </button>
                        <button 
                            type="submit" 
                            className="button primary"
                            disabled={loading}
                        >
                            <FaSave /> Speichern
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

ModalFormLieferant.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    initialData: PropTypes.shape({
        id: PropTypes.string,
        kurzname: PropTypes.string,
        betriebsname: PropTypes.string,
        steuer_id: PropTypes.string,
        hauptadresse: PropTypes.string,
        andere_adressen: PropTypes.array,
        kontakten: PropTypes.array,
        telefon: PropTypes.string,
        mobiltelefon: PropTypes.string,
        notfall_telefon: PropTypes.string,
        haupt_email: PropTypes.string,
        finanz_emails: PropTypes.array,
        bankname: PropTypes.string,
        IBAN: PropTypes.string,
        BIC: PropTypes.string,
        zahlungsfrist: PropTypes.string,
        active: PropTypes.bool
    }),
    onSuccess: PropTypes.func.isRequired
};

export default ModalFormLieferant;
