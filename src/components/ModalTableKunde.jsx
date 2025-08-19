import React, { useState, useEffect, useCallback } from 'react';
import { FaSearch, FaTimes, FaCheck, FaUser, FaEnvelope, FaPhone } from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@styles/modal-styles.css';

const ModalTableKunde = ({ 
    isOpen, 
    onClose, 
    onSelect, 
    selectedId = null,
    filterActive = true 
}) => {
    const [kunden, setKunden] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [error, setError] = useState(null);
    const [filterOptions, setFilterOptions] = useState({
        adresse: '',
        zahlungsbedingung: ''
    });

    // Fetch related collections for filtering
    const [adressen, setAdressen] = useState([]);
    const [zahlungsbedingungen, setZahlungsbedingungen] = useState([]);

    const fetchRelatedCollections = useCallback(async () => {
        try {
            const [adressenList, zahlungsList] = await Promise.all([
                pb.collection('adresse').getList(1, 50, { sort: 'strasse' }),
                pb.collection('zahlungsbedingung').getList(1, 50, { sort: 'bezeichnung' })
            ]);

            setAdressen(adressenList.items);
            setZahlungsbedingungen(zahlungsList.items);
        } catch (err) {
            console.error('Fehler beim Laden der Referenzdaten', err);
        }
    }, []);

    // Fetch kunden with optional filtering
    const fetchKunden = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            // Construct filter based on search query and active status
            const filter = [];
            
            // Active filter
            if (filterActive) filter.push('active = true');
            
            // Search query filter
            if (searchQuery) {
                filter.push(`(
                    kurzname ~ "${searchQuery}" || 
                    betriebsname ~ "${searchQuery}" || 
                    kundennummer ~ "${searchQuery}" || 
                    haupt_email ~ "${searchQuery}"
                )`);
            }

            // Hauptadresse filter
            if (filterOptions.adresse) {
                filter.push(`hauptadresse = "${filterOptions.adresse}"`);
            }

            // Zahlungsbedingung filter
            if (filterOptions.zahlungsbedingung) {
                filter.push(`zahlungsfrist = "${filterOptions.zahlungsbedingung}"`);
            }

            const filterString = filter.length > 0 ? filter.join(' && ') : '';

            const resultList = await pb.collection('kunde').getList(1, 50, {
                filter: filterString,
                sort: 'kurzname',
                expand: 'hauptadresse,zahlungsfrist'
            });

            setKunden(resultList.items);
        } catch (err) {
            setError(err.message || 'Fehler beim Laden der Kunden');
        } finally {
            setLoading(false);
        }
    }, [searchQuery, filterActive, filterOptions]);

    // Initial and search-triggered fetch
    useEffect(() => {
        if (isOpen) {
            fetchRelatedCollections();
            fetchKunden();
        }
    }, [isOpen, fetchKunden, fetchRelatedCollections]);

    // Debounce search
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (isOpen) fetchKunden();
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [searchQuery, filterOptions, isOpen, fetchKunden]);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content wide-modal">
                <div className="modal-header">
                    <h3>Kunde auswählen</h3>
                    <button className="icon-button" onClick={onClose} title="Abbrechen">
                        <FaTimes />
                    </button>
                </div>

                {/* Filter and Search Container */}
                <div className="filter-search-container">
                    {/* Search Bar */}
                    <div className="search-container">
                        <FaSearch className="search-icon" />
                        <input
                            type="text"
                            placeholder="Suchen nach Kurzname, Betriebsname, Kundennummer"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="search-input"
                        />
                    </div>

                    {/* Advanced Filters */}
                    <div className="advanced-filters">
                        {/* Hauptadresse Filter */}
                        <select
                            value={filterOptions.adresse}
                            onChange={(e) => setFilterOptions(prev => ({
                                ...prev, 
                                adresse: e.target.value
                            }))}
                        >
                            <option value="">Alle Adressen</option>
                            {adressen.map((adresse) => (
                                <option key={adresse.id} value={adresse.id}>
                                    {`${adresse.strasse}, ${adresse.plz} ${adresse.ort}`}
                                </option>
                            ))}
                        </select>

                        {/* Zahlungsbedingung Filter */}
                        <select
                            value={filterOptions.zahlungsbedingung}
                            onChange={(e) => setFilterOptions(prev => ({
                                ...prev, 
                                zahlungsbedingung: e.target.value
                            }))}
                        >
                            <option value="">Alle Zahlungsbedingungen</option>
                            {zahlungsbedingungen.map((bedingung) => (
                                <option key={bedingung.id} value={bedingung.id}>
                                    {bedingung.bezeichnung}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Error Handling */}
                {error && <div className="error-message">{error}</div>}

                {/* Loading State */}
                {loading && <div className="loading-spinner"></div>}

                {/* Kunden Table */}
                {!loading && (
                    <div className="table-responsive">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Auswahl</th>
                                    <th>Kundennummer</th>
                                    <th>
                                        <FaUser /> Kurzname
                                    </th>
                                    <th>Betriebsname</th>
                                    <th>
                                        <FaEnvelope /> Haupt-E-Mail
                                    </th>
                                    <th>
                                        <FaPhone /> Telefon
                                    </th>
                                    <th>Hauptadresse</th>
                                    <th>Zahlungsbedingung</th>
                                </tr>
                            </thead>
                            <tbody>
                                {kunden.map((kunde) => (
                                    <tr 
                                        key={kunde.id} 
                                        className={selectedId === kunde.id ? 'selected-row' : ''}
                                        onClick={() => onSelect(kunde)}
                                    >
                                        <td>
                                            <input
                                                type="radio"
                                                checked={selectedId === kunde.id}
                                                onChange={() => onSelect(kunde)}
                                            />
                                        </td>
                                        <td>{kunde.kundennummer}</td>
                                        <td>{kunde.kurzname}</td>
                                        <td>{kunde.betriebsname}</td>
                                        <td>{kunde.haupt_email}</td>
                                        <td>{kunde.telefon}</td>
                                        <td>
                                            {kunde.expand?.hauptadresse 
                                                ? `${kunde.expand.hauptadresse.strasse}, ${kunde.expand.hauptadresse.plz} ${kunde.expand.hauptadresse.ort}` 
                                                : 'Keine Adresse'}
                                        </td>
                                        <td>
                                            {kunde.expand?.zahlungsfrist 
                                                ? kunde.expand.zahlungsfrist.bezeichnung 
                                                : 'Keine Bedingung'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {kunden.length === 0 && !loading && (
                            <div className="no-results">
                                Keine Kunden gefunden
                            </div>
                        )}
                    </div>
                )}

                {/* Actions */}
                <div className="form-actions">
                    <button 
                        className="button-secondary" 
                        onClick={onClose}
                    >
                        <FaTimes /> Abbrechen
                    </button>
                    <button 
                        className="button-primary" 
                        onClick={() => {
                            const selectedKunde = kunden.find(a => a.id === selectedId);
                            if (selectedKunde) {
                                onSelect(selectedKunde);
                                onClose();
                            }
                        }}
                        disabled={!selectedId}
                    >
                        <FaCheck /> Auswählen
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ModalTableKunde;
