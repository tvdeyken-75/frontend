import React, { useState, useEffect, useCallback } from 'react';
import { FaSave, FaTimes, FaFileInvoice, FaCalculator } from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@styles/modal-styles.css';

const INVOICE_STATUS = [
    'Offen',
    'Versandt',
    'Bezahlt',
    'Überfällig',
    'Storniert'
];

const ModalFormRechnung = ({ 
    isOpen, 
    onClose, 
    initialData = {}, 
    onSuccess 
}) => {
    // State for form data
    const [formData, setFormData] = useState({
        kundennummer: '',
        kundenname: '',
        kundenadresse: '',
        kundenplz: '',
        kundenstadt: '',
        kundenland: '',
        rechnungsdatum: new Date().toISOString().split('T')[0],
        versanddatum: null,
        faelligkeitsdatum: null,
        zahlungsfrist: null,
        summe: 0,
        mwst: 19.00,
        total: 0,
        notiz: '',
        status: 'Offen',
        rechnungsnummer_stornierte: '',
        storno: false,
        ...initialData
    });
    
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [validationErrors, setValidationErrors] = useState({});

    // State for related collections
    const [kunden, setKunden] = useState([]);
    const [zahlungsbedingungen, setZahlungsbedingungen] = useState([]);

    // Fetch related collections
    const fetchRelatedCollections = useCallback(async () => {
        try {
            const [kundenList, zahlungsList] = await Promise.all([
                pb.collection('kunde').getList(1, 50, { sort: 'kurzname' }),
                pb.collection('zahlungsbedingung').getList(1, 50, { sort: 'bezeichnung' })
            ]);

            setKunden(kundenList.items);
            setZahlungsbedingungen(zahlungsList.items);
        } catch (err) {
            console.error('Fehler beim Laden der Referenzdaten', err);
        }
    }, []);

    // Calculate total with tax
    const calculateTotal = useCallback((summe, mwstRate) => {
        const mwstAmount = summe * (mwstRate / 100);
        return Number((summe + mwstAmount).toFixed(2));
    }, []);

    // Handle customer selection
    const handleCustomerSelect = useCallback((kunde) => {
        if (kunde) {
            setFormData(prev => ({
                ...prev,
                kundennummer: kunde.id,
                kundenname: kunde.betriebsname,
                kundenadresse: kunde.expand?.hauptadresse?.strasse || '',
                kundenplz: kunde.expand?.hauptadresse?.plz || '',
                kundenstadt: kunde.expand?.hauptadresse?.ort || '',
                kundenland: kunde.expand?.hauptadresse?.land || ''
            }));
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
        if (!formData.kundennummer) {
            errors.kundennummer = 'Kunde auswählen';
        }
        if (!formData.summe || formData.summe <= 0) {
            errors.summe = 'Gültige Summe eingeben';
        }

        if (Object.keys(errors).length > 0) {
            setValidationErrors(errors);
            setLoading(false);
            return;
        }

        try {
            // Prepare data for submission
            const data = {
                kundennummer: formData.kundennummer,
                kundenname: formData.kundenname,
                kundenadresse: formData.kundenadresse,
                kundenplz: formData.kundenplz,
                kundenstadt: formData.kundenstadt,
                kundenland: formData.kundenland,
                rechnungsdatum: formData.rechnungsdatum || new Date().toISOString().split('T')[0],
                versanddatum: formData.versanddatum,
                faelligkeitsdatum: formData.faelligkeitsdatum,
                zahlungsfrist: formData.zahlungsfrist,
                summe: Number(formData.summe).toFixed(2),
                mwst: Number(formData.mwst).toFixed(2),
                total: calculateTotal(Number(formData.summe), Number(formData.mwst)),
                notiz: formData.notiz?.trim() || '',
                status: formData.status,
                rechnungsnummer_stornierte: formData.rechnungsnummer_stornierte?.trim() || '',
                storno: formData.storno || false
            };

            if (initialData.id) {
                await pb.collection('rechnung').update(initialData.id, data);
            } else {
                await pb.collection('rechnung').create(data);
            }

            onSuccess?.();
            onClose();
        } catch (err) {
            setError(err.message || 'Fehler beim Speichern der Rechnung');
        } finally {
            setLoading(false);
        }
    }, [formData, initialData.id, onClose, onSuccess, calculateTotal]);

    // Reset form when opening/closing
    useEffect(() => {
        if (isOpen) {
            setFormData({
                kundennummer: '',
                kundenname: '',
                kundenadresse: '',
                kundenplz: '',
                kundenstadt: '',
                kundenland: '',
                rechnungsdatum: new Date().toISOString().split('T')[0],
                versanddatum: null,
                faelligkeitsdatum: null,
                zahlungsfrist: null,
                summe: 0,
                mwst: 19.00,
                total: 0,
                notiz: '',
                status: 'Offen',
                rechnungsnummer_stornierte: '',
                storno: false,
                ...initialData
            });
            setError(null);
            setValidationErrors({});
            fetchRelatedCollections();
        }
    }, [isOpen, initialData, fetchRelatedCollections]);

    // Update total when summe or mwst changes
    useEffect(() => {
        const newTotal = calculateTotal(Number(formData.summe), Number(formData.mwst));
        setFormData(prev => ({
            ...prev,
            total: newTotal
        }));
    }, [formData.summe, formData.mwst, calculateTotal]);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content wide-modal">
                <div className="modal-header">
                    <h3>
                        <FaFileInvoice /> 
                        {initialData.id ? 'Rechnung bearbeiten' : 'Neue Rechnung'}
                    </h3>
                    <button className="modal-close" onClick={onClose} title="Abbrechen">
                        <FaTimes />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="rechnung-form">
                    <div className="form-grid">
                        {/* Kunde Selection */}
                        <div className={`form-group ${validationErrors.kundennummer ? 'error' : ''}`}>
                            <label>Kunde *</label>
                            <select
                                value={formData.kundennummer || ''}
                                onChange={(e) => {
                                    const selectedKunde = kunden.find(k => k.id === e.target.value);
                                    handleCustomerSelect(selectedKunde);
                                }}
                                disabled={loading}
                            >
                                <option value="">Kunde auswählen</option>
                                {kunden.map((kunde) => (
                                    <option key={kunde.id} value={kunde.id}>
                                        {`${kunde.kurzname} - ${kunde.betriebsname}`}
                                    </option>
                                ))}
                            </select>
                            {validationErrors.kundennummer && 
                                <span className="error-text">{validationErrors.kundennummer}</span>}
                        </div>

                        {/* Kundeninformationen */}
                        <div className="form-group">
                            <label>Kundenname</label>
                            <input
                                type="text"
                                value={formData.kundenname}
                                readOnly
                                disabled
                            />
                        </div>
                        <div className="form-group">
                            <label>Kundenadresse</label>
                            <input
                                type="text"
                                value={formData.kundenadresse}
                                readOnly
                                disabled
                            />
                        </div>
                        <div className="form-group">
                            <label>PLZ</label>
                            <input
                                type="text"
                                value={formData.kundenplz}
                                readOnly
                                disabled
                            />
                        </div>
                        <div className="form-group">
                            <label>Stadt</label>
                            <input
                                type="text"
                                value={formData.kundenstadt}
                                readOnly
                                disabled
                            />
                        </div>
                        <div className="form-group">
                            <label>Land</label>
                            <input
                                type="text"
                                value={formData.kundenland}
                                readOnly
                                disabled
                            />
                        </div>

                        {/* Rechnungsdaten */}
                        <div className="form-group">
                            <label>Rechnungsdatum</label>
                            <input
                                type="date"
                                value={formData.rechnungsdatum}
                                onChange={(e) => setFormData({...formData, rechnungsdatum: e.target.value})}
                                disabled={loading}
                            />
                        </div>
                        <div className="form-group">
                            <label>Versanddatum</label>
                            <input
                                type="date"
                                value={formData.versanddatum || ''}
                                onChange={(e) => setFormData({...formData, versanddatum: e.target.value})}
                                disabled={loading}
                            />
                        </div>
                        <div className="form-group">
                            <label>Fälligkeitsdatum</label>
                            <input
                                type="date"
                                value={formData.faelligkeitsdatum || ''}
                                onChange={(e) => setFormData({...formData, faelligkeitsdatum: e.target.value})}
                                disabled={loading}
                            />
                        </div>

                        {/* Zahlungsbedingung */}
                        <div className="form-group">
                            <label>Zahlungsbedingung</label>
                            <select
                                value={formData.zahlungsfrist || ''}
                                onChange={(e) => setFormData({...formData, zahlungsfrist: e.target.value})}
                                disabled={loading}
                            >
                                <option value="">Zahlungsbedingung auswählen</option>
                                {zahlungsbedingungen.map((bedingung) => (
                                    <option key={bedingung.id} value={bedingung.id}>
                                        {bedingung.bezeichnung}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Finanzielle Details */}
                        <div className={`form-group ${validationErrors.summe ? 'error' : ''}`}>
                            <label>
                                <FaCalculator /> Summe *
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                value={formData.summe}
                                onChange={(e) => setFormData({...formData, summe: e.target.value})}
                                disabled={loading}
                                placeholder="Nettobetrag"
                            />
                            {validationErrors.summe && 
                                <span className="error-text">{validationErrors.summe}</span>}
                        </div>
                        <div className="form-group">
                            <label>MwSt (%)</label>
                            <input
                                type="number"
                                step="0.01"
                                value={formData.mwst}
                                onChange={(e) => setFormData({...formData, mwst: e.target.value})}
                                disabled={loading}
                                placeholder="MwSt-Satz"
                            />
                        </div>
                        <div className="form-group">
                            <label>Gesamtbetrag</label>
                            <input
                                type="number"
                                step="0.01"
                                value={formData.total}
                                readOnly
                                disabled
                            />
                        </div>

                        {/* Status */}
                        <div className="form-group">
                            <label>Status</label>
                            <select
                                value={formData.status}
                                onChange={(e) => setFormData({...formData, status: e.target.value})}
                                disabled={loading}
                            >
                                {INVOICE_STATUS.map((status) => (
                                    <option key={status} value={status}>
                                        {status}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Storno Optionen */}
                        <div className="form-group">
                            <label>
                                <input
                                    type="checkbox"
                                    checked={formData.storno}
                                    onChange={(e) => setFormData({...formData, storno: e.target.checked})}
                                    disabled={loading}
                                />
                                Storniert
                            </label>
                        </div>
                        {formData.storno && (
                            <div className="form-group">
                                <label>Stornierte Rechnungsnummer</label>
                                <input
                                    type="text"
                                    value={formData.rechnungsnummer_stornierte}
                                    onChange={(e) => setFormData({...formData, rechnungsnummer_stornierte: e.target.value})}
                                    disabled={loading}
                                    placeholder="Ursprüngliche Rechnungsnummer"
                                />
                            </div>
                        )}

                        {/* Notiz */}
                        <div className="form-group full-width">
                            <label>Notiz</label>
                            <textarea
                                value={formData.notiz}
                                onChange={(e) => setFormData({...formData, notiz: e.target.value})}
                                disabled={loading}
                                rows="3"
                                placeholder="Zusätzliche Anmerkungen zur Rechnung"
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

export default ModalFormRechnung;
