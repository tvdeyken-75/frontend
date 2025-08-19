import React, { useState, useEffect, useCallback } from 'react';
import { FaSearch, FaTimes, FaCheck, FaUser, FaEnvelope, FaPhone } from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@styles/modal-styles.css';

const ModalTableLieferant = ({ 
    isOpen, 
    onClose, 
    onSelect, 
    selectedId = null,
    filterActive = true 
}) => {
    const [lieferanten, setLieferanten] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [error, setError] = useState(null);
    const [filterOptions, setFilterOptions] = useState({
        adresse: '',
        zahlungsbedingung: '',
        subunternehmer: null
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

    // Fetch lieferanten with optional filtering
    const fetchLieferanten = useCallback(async () => {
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
                    lieferantennummer ~ "${searchQuery}" || 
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

            // Subunternehmer filter
            if (filterOptions.subunternehmer !== null) {
                filter.push(`subunternehmer = ${filterOptions.subunternehmer}`);
            }

            const filterString = filter.length > 0 ? filter.join(' && ') : '';

            const resultList = await pb.collection('lieferant').getList(1, 50, {
                filter: filterString,
                sort: 'kurzname',
                expand: 'hauptadresse,zahlungsfrist'
            });

            setLieferanten(resultList.items);
        } catch (err) {
            setError(err.message || 'Fehler beim Laden der Lieferanten');
        } finally {
            setLoading(false);
        }
    }, [searchQuery, filterActive, filterOptions]);

    // Initial and search-triggered fetch
    useEffect(() => {
        if (isOpen) {
            fetchRelatedCollections();
            fetchLieferanten();
        }
    }, [isOpen, fetchLieferanten, fetchRelatedCollections]);

    // Debounce search
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (isOpen) fetchLieferanten();
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [searchQuery, filterOptions, isOpen, fetchLieferanten]);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content wide-modal">
                <div className="modal-header">
                    <h3>Lieferant auswählen</h3>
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
                            placeholder="Suchen nach Kurzname, Betriebsname, Lieferantennummer"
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

                        {/* Subunternehmer Filter */}
                        <select
                            value={filterOptions.subunternehmer ?? ''}
                            onChange={(e) => setFilterOptions(prev => ({
                                ...prev, 
                                subunternehmer: e.target.value === '' ? null : 
                                    (e.target.value === 'true')
                            }))}
                        >
                            <option value="">Alle Lieferanten</option>
                            <option value="true">Nur Subunternehmer</option>
                            <option value="false">Keine Subunternehmer</option>
                        </select>
                    </div>
                </div>

                {/* Error Handling */}
                {error && <div className="error-message">{error}</div>}

                {/* Loading State */}
                {loading && <div className="loading-spinner"></div>}

                {/* Lieferanten Table */}
                {!loading && (
                    <div className="table-responsive">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Auswahl</th>
                                    <th>Lieferantennummer</th>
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
                                    <th>Subunternehmer</th>
                                </tr>
                            </thead>
                            <tbody>
                                {lieferanten.map((lieferant) => (
                                    <tr 
                                        key={lieferant.id} 
                                        className={selectedId === lieferant.id ? 'selected-row' : ''}
                                        onClick={() => onSelect(lieferant)}
                                    >
                                        <td>
                                            <input
                                                type="radio"
                                                checked={selectedId === lieferant.id}
                                                onChange={() => onSelect(lieferant)}
                                            />
                                        </td>
                                        <td>{lieferant.lieferantennummer}</td>
                                        <td>{lieferant.kurzname}</td>
                                        <td>{lieferant.betriebsname}</td>
                                        <td>{lieferant.haupt_email}</td>
                                        <td>{lieferant.telefon}</td>
                                        <td>
                                            {lieferant.expand?.hauptadresse 
                                                ? `${lieferant.expand.hauptadresse.strasse}, ${lieferant.expand.hauptadresse.plz} ${lieferant.expand.hauptadresse.ort}` 
                                                : 'Keine Adresse'}
                                        </td>
                                        <td>
                                            {lieferant.expand?.zahlungsfrist 
                                                ? lieferant.expand.zahlungsfrist.bezeichnung 
                                                : 'Keine Bedingung'}
                                        </td>
                                        <td>{lieferant.subunternehmer ? 'Ja' : 'Nein'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {lieferanten.length === 0 && !loading && (
                            <div className="no-results">
                                Keine Lieferanten gefunden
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
                            const selectedLieferant = lieferanten.find(a => a.id === selectedId);
                            if (selectedLieferant) {
                                onSelect(selectedLieferant);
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

export default ModalTableLieferant;
