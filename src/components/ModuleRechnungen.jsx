// ModuleRechnungen.jsx
// This component handles the invoice management functionality in the TMS system.

import { useState, useEffect, useCallback, useMemo } from 'react';
import pb from '@services/pocketbase';
import { FaCog, FaPlus, FaTrash, FaEdit, FaSave, FaTimes } from 'react-icons/fa';
import '@styles/ModuleRechnungen.css';

const ModuleRechnungen = () => {
    // State for managing invoices and related data
    const [rechnungen, setRechnungen] = useState([]);
    const [kunden, setKunden] = useState([]);
    const [zahlungsbedingungen, setZahlungsbedingungen] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // State for invoice form
    const [isNewRechnungPage, setIsNewRechnungPage] = useState(false);
    const [formData, setFormData] = useState({
        rechnungsnummer: '',
        kundennummer: '',
        kundenname: '',
        kundenadresse: '',
        kundenplz: '',
        kundenstadt: '',
        kundenland: '',
        rechnungsdatum: new Date().toISOString().slice(0, 10),
        versanddatum: new Date().toISOString().slice(0, 10),
        faelligkeitsdatum: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        zahlungsfrist: '',
        summe: 0.00,
        mwst: 19.00,
        total: 0.00,
        notiz: '',
        status: 'Offen',
        storno: false
    });

    // State for invoice positions
    const [rechnungspositionen, setRechnungspositionen] = useState([]);
    const [rechnungspositionFormData, setRechnungspositionFormData] = useState({
        volgnummer: '1',
        leistung: '',
        leistungsdatum: new Date().toISOString().slice(0, 10),
        beschreibung: '',
        gesamtbetrag: 0.00,
        info: false,
        info_spallte: ''
    });

    // Fetch initial data
    const fetchInitialData = useCallback(async () => {
        try {
            setLoading(true);
            
            // Fetch invoices
            const rechnungenResponse = await pb.collection('rechnung').getList(1, 1000, {
                sort: '-rechnungsdatum',
                filter: 'storno=false'
            });
            setRechnungen(rechnungenResponse.items);

            // Fetch customers
            const kundenResponse = await pb.collection('kunde').getList(1, 1000, {
                sort: 'kundenname'
            });
            setKunden(kundenResponse.items);

            // Fetch payment terms
            const zahlungsbedingungResponse = await pb.collection('zahlungsbedingung').getList(1, 1000);
            setZahlungsbedingungen(zahlungsbedingungResponse.items);

            setLoading(false);
        } catch (err) {
            setError('Fehler beim Laden der Daten: ' + (err.message || err.toString()));
            setLoading(false);
        }
    }, []);

    // Generate next invoice number
    const generateNextRechnungsnummer = useCallback(async () => {
        try {
            const lastRechnung = await pb.collection('rechnung').getList(1, 1, { 
                sort: '-rechnungsnummer',
                fields: 'rechnungsnummer'
            });

            if (lastRechnung.items.length > 0) {
                const lastNumber = parseInt(lastRechnung.items[0].rechnungsnummer.replace(/\D/g, ''), 10);
                return `RE-${(lastNumber + 1).toString().padStart(5, '0')}`;
            }
            return 'RE-00001';
        } catch (err) {
            console.error('Fehler beim Generieren der Rechnungsnummer:', err);
            return 'RE-00001';
        }
    }, []);

    // Add invoice position
    const addRechnungsposition = () => {
        const newPosition = {
            ...rechnungspositionFormData,
            volgnummer: (rechnungspositionen.length + 1).toString()
        };

        setRechnungspositionen(prev => [...prev, newPosition]);
        
        // Reset position form
        setRechnungspositionFormData({
            volgnummer: (rechnungspositionen.length + 2).toString(),
            leistung: '',
            leistungsdatum: new Date().toISOString().slice(0, 10),
            beschreibung: '',
            gesamtbetrag: 0.00,
            info: false,
            info_spallte: ''
        });
    };

    // Save invoice
    const saveRechnung = async (e) => {
        e.preventDefault();
        try {
            // Validate required fields
            if (!formData.kundennummer) {
                setError('Bitte wählen Sie einen Kunden');
                return;
            }

            // Generate invoice number if not set
            const rechnungsnummer = formData.rechnungsnummer || await generateNextRechnungsnummer();

            // Prepare invoice data
            const rechnungData = {
                ...formData,
                rechnungsnummer,
                summe: parseFloat(formData.summe.toFixed(2)),
                mwst: parseFloat(formData.mwst.toFixed(2)),
                total: parseFloat(formData.total.toFixed(2))
            };

            // Save invoice
            const savedRechnung = await pb.collection('rechnung').create(rechnungData);

            // Save invoice positions
            for (const position of rechnungspositionen) {
                await pb.collection('rechnungsposition').create({
                    ...position,
                    rechnungsnummer: savedRechnung.id
                });
            }

            // Refresh data and reset form
            await fetchInitialData();
            setIsNewRechnungPage(false);
            resetForm();
        } catch (err) {
            setError('Fehler beim Speichern der Rechnung: ' + (err.message || err.toString()));
        }
    };

    // Reset form to initial state
    const resetForm = () => {
        setFormData({
            rechnungsnummer: '',
            kundennummer: '',
            kundenname: '',
            kundenadresse: '',
            kundenplz: '',
            kundenstadt: '',
            kundenland: '',
            rechnungsdatum: new Date().toISOString().slice(0, 10),
            versanddatum: new Date().toISOString().slice(0, 10),
            faelligkeitsdatum: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
            zahlungsfrist: '',
            summe: 0.00,
            mwst: 19.00,
            total: 0.00,
            notiz: '',
            status: 'Offen',
            storno: false
        });
        setRechnungspositionen([]);
    };

    // Lifecycle effect to fetch initial data
    useEffect(() => {
        fetchInitialData();
    }, [fetchInitialData]);

    // Filtered and sorted invoices based on search query
    const filteredRechnungen = useMemo(() => {
        return rechnungen.filter(rechnung => 
            rechnung.rechnungsnummer.toLowerCase().includes(searchQuery.toLowerCase()) ||
            rechnung.kundenname.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [rechnungen, searchQuery]);

    // Render function
    return (
        <div className="rechnungen-container">
            <div className="rechnungen-header">
                <div className="header-section">
                    <div className="search-section">
                        <input
                            type="text"
                            placeholder="Rechnungen suchen..."
                            className="search-input"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <div className="header-actions">
                        <button 
                            className="button-primary" 
                            onClick={() => setIsNewRechnungPage(true)}
                        >
                            <FaPlus /> Neue Rechnung
                        </button>
                        <button 
                            className="button-icon"
                        >
                            <FaCog />
                        </button>
                    </div>
                </div>
            </div>

            {loading ? (
                <div>Laden...</div>
            ) : error ? (
                <div className="error-message">
                    {error}
                    <button onClick={() => setError(null)}><FaTimes /></button>
                </div>
            ) : !isNewRechnungPage ? (
                <div className="rechnung-list">
                    <table>
                        <thead>
                            <tr>
                                <th>Rechnungsnummer</th>
                                <th>Kunde</th>
                                <th>Rechnungsdatum</th>
                                <th>Status</th>
                                <th>Betrag</th>
                                <th>Aktionen</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredRechnungen.map(rechnung => (
                                <tr key={rechnung.id}>
                                    <td>{rechnung.rechnungsnummer}</td>
                                    <td>{rechnung.kundenname}</td>
                                    <td>{new Date(rechnung.rechnungsdatum).toLocaleDateString()}</td>
                                    <td>
                                        <span className={`status-cell status-${rechnung.status.toLowerCase()}`}>
                                            {rechnung.status}
                                        </span>
                                    </td>
                                    <td>{rechnung.total.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })}</td>
                                    <td>
                                        <div className="action-buttons">
                                            <button 
                                                className="button-icon edit" 
                                                onClick={() => {
                                                    // TODO: Implement edit functionality
                                                }}
                                            >
                                                <FaEdit />
                                            </button>
                                            <button 
                                                className="button-icon delete" 
                                                onClick={() => {
                                                    // TODO: Implement delete functionality
                                                }}
                                            >
                                                <FaTrash />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className="new-rechnung-form">
                    <form onSubmit={saveRechnung}>
                        <div className="form-section">
                            <div className="section-header">
                                Rechnungsdetails
                            </div>
                            <div className="section-content">
                                {/* Customer Selection */}
                                <div className="form-group">
                                    <label>Kunde</label>
                                    <select
                                        value={formData.kundennummer}
                                        onChange={(e) => {
                                            const selectedKunde = kunden.find(k => k.id === e.target.value);
                                            setFormData(prev => ({
                                                ...prev,
                                                kundennummer: e.target.value,
                                                kundenname: selectedKunde.kundenname,
                                                kundenadresse: selectedKunde.adresse,
                                                kundenplz: selectedKunde.plz,
                                                kundenstadt: selectedKunde.ort,
                                                kundenland: selectedKunde.land
                                            }));
                                        }}
                                    >
                                        <option value="">Kunde auswählen</option>
                                        {kunden.map(kunde => (
                                            <option key={kunde.id} value={kunde.id}>
                                                {kunde.kundenname}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Invoice Dates and Payment Terms */}
                                <div className="form-row">
                                    <div className="form-group">
                                        <label>Rechnungsdatum</label>
                                        <input
                                            type="date"
                                            value={formData.rechnungsdatum}
                                            onChange={(e) => setFormData(prev => ({
                                                ...prev,
                                                rechnungsdatum: e.target.value
                                            }))}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Zahlungsfrist</label>
                                        <select
                                            value={formData.zahlungsfrist}
                                            onChange={(e) => setFormData(prev => ({
                                                ...prev,
                                                zahlungsfrist: e.target.value
                                            }))}
                                        >
                                            <option value="">Zahlungsbedingung wählen</option>
                                            {zahlungsbedingungen.map(term => (
                                                <option key={term.id} value={term.id}>
                                                    {term.bezeichnung}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Invoice Positions Section */}
                        <div className="form-section">
                            <div className="section-header">
                                Rechnungspositionen
                            </div>
                            <div className="section-content">
                                {rechnungspositionen.map((position, index) => (
                                    <div key={index} className="rechnungsposition-item">
                                        <input 
                                            type="text" 
                                            placeholder="Leistung" 
                                            value={position.leistung}
                                            readOnly
                                        />
                                        <input 
                                            type="number" 
                                            placeholder="Betrag" 
                                            value={position.gesamtbetrag}
                                            readOnly
                                        />
                                    </div>
                                ))}

                                {/* New Position Form */}
                                <div className="new-position-form">
                                    <input 
                                        type="text" 
                                        placeholder="Leistung" 
                                        value={rechnungspositionFormData.leistung}
                                        onChange={(e) => setRechnungspositionFormData(prev => ({
                                            ...prev, 
                                            leistung: e.target.value
                                        }))}
                                    />
                                    <input 
                                        type="number" 
                                        placeholder="Betrag" 
                                        step="0.01"
                                        value={rechnungspositionFormData.gesamtbetrag}
                                        onChange={(e) => setRechnungspositionFormData(prev => ({
                                            ...prev, 
                                            gesamtbetrag: parseFloat(e.target.value)
                                        }))}
                                    />
                                    <button 
                                        type="button" 
                                        className="button-primary" 
                                        onClick={addRechnungsposition}
                                    >
                                        <FaPlus /> Position
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Form Actions */}
                        <div className="form-actions">
                            <button 
                                type="submit" 
                                className="button-primary"
                            >
                                <FaSave /> Speichern
                            </button>
                            <button 
                                type="button" 
                                className="button-secondary" 
                                onClick={() => setIsNewRechnungPage(false)}
                            >
                                Abbrechen
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
};

export default ModuleRechnungen;
