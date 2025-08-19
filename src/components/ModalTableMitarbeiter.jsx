import React, { useState, useEffect, useCallback } from 'react';
import { FaSearch, FaTimes, FaCheck, FaUser, FaEnvelope, FaPhone } from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@styles/modal-styles.css';

const ModalTableMitarbeiter = ({ 
    isOpen, 
    onClose, 
    onSelect, 
    selectedId = null,
    filterActive = true 
}) => {
    const [mitarbeiter, setMitarbeiter] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [error, setError] = useState(null);
    const [filterOptions, setFilterOptions] = useState({
        heimadresse: '',
        kostenstelle: '',
        geschlecht: ''
    });

    // Fetch related collections for filtering
    const [adressen, setAdressen] = useState([]);
    const [kostenstellen, setKostenstellen] = useState([]);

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

    // Fetch mitarbeiter with optional filtering
    const fetchMitarbeiter = useCallback(async () => {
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
                    vorname ~ "${searchQuery}" || 
                    nachname ~ "${searchQuery}" || 
                    mitarbeiternummer ~ "${searchQuery}" || 
                    email ~ "${searchQuery}"
                )`);
            }

            // Heimadresse filter
            if (filterOptions.heimadresse) {
                filter.push(`heimadresse = "${filterOptions.heimadresse}"`);
            }

            // Kostenstelle filter
            if (filterOptions.kostenstelle) {
                filter.push(`kostenstelle = "${filterOptions.kostenstelle}"`);
            }

            // Geschlecht filter
            if (filterOptions.geschlecht) {
                filter.push(`geschlecht = "${filterOptions.geschlecht}"`);
            }

            const filterString = filter.length > 0 ? filter.join(' && ') : '';

            const resultList = await pb.collection('mitarbeiter').getList(1, 50, {
                filter: filterString,
                sort: 'nachname,vorname',
                expand: 'heimadresse,kostenstelle'
            });

            setMitarbeiter(resultList.items);
        } catch (err) {
            setError(err.message || 'Fehler beim Laden der Mitarbeiter');
        } finally {
            setLoading(false);
        }
    }, [searchQuery, filterActive, filterOptions]);

    // Initial and search-triggered fetch
    useEffect(() => {
        if (isOpen) {
            fetchRelatedCollections();
            fetchMitarbeiter();
        }
    }, [isOpen, fetchMitarbeiter, fetchRelatedCollections]);

    // Debounce search
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (isOpen) fetchMitarbeiter();
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [searchQuery, filterOptions, isOpen, fetchMitarbeiter]);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content wide-modal">
                <div className="modal-header">
                    <h3>Mitarbeiter auswählen</h3>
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
                            placeholder="Suchen nach Name, Mitarbeiternummer, E-Mail"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="search-input"
                        />
                    </div>

                    {/* Advanced Filters */}
                    <div className="advanced-filters">
                        {/* Heimadresse Filter */}
                        <select
                            value={filterOptions.heimadresse}
                            onChange={(e) => setFilterOptions(prev => ({
                                ...prev, 
                                heimadresse: e.target.value
                            }))}
                        >
                            <option value="">Alle Adressen</option>
                            {adressen.map((adresse) => (
                                <option key={adresse.id} value={adresse.id}>
                                    {`${adresse.strasse}, ${adresse.plz} ${adresse.ort}`}
                                </option>
                            ))}
                        </select>

                        {/* Kostenstelle Filter */}
                        <select
                            value={filterOptions.kostenstelle}
                            onChange={(e) => setFilterOptions(prev => ({
                                ...prev, 
                                kostenstelle: e.target.value
                            }))}
                        >
                            <option value="">Alle Kostenstellen</option>
                            {kostenstellen.map((stelle) => (
                                <option key={stelle.id} value={stelle.id}>
                                    {stelle.kostenstelle}
                                </option>
                            ))}
                        </select>

                        {/* Geschlecht Filter */}
                        <select
                            value={filterOptions.geschlecht}
                            onChange={(e) => setFilterOptions(prev => ({
                                ...prev, 
                                geschlecht: e.target.value
                            }))}
                        >
                            <option value="">Alle Geschlechter</option>
                            <option value="Männlich">Männlich</option>
                            <option value="Weiblich">Weiblich</option>
                            <option value="Unbekannt">Unbekannt</option>
                        </select>
                    </div>
                </div>

                {/* Error Handling */}
                {error && <div className="error-message">{error}</div>}

                {/* Loading State */}
                {loading && <div className="loading-spinner"></div>}

                {/* Mitarbeiter Table */}
                {!loading && (
                    <div className="table-responsive">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Auswahl</th>
                                    <th>Mitarbeiternummer</th>
                                    <th>
                                        <FaUser /> Vorname
                                    </th>
                                    <th>Nachname</th>
                                    <th>Geschlecht</th>
                                    <th>
                                        <FaEnvelope /> E-Mail
                                    </th>
                                    <th>
                                        <FaPhone /> Mobiltelefon
                                    </th>
                                    <th>Heimadresse</th>
                                    <th>Kostenstelle</th>
                                </tr>
                            </thead>
                            <tbody>
                                {mitarbeiter.map((ma) => (
                                    <tr 
                                        key={ma.id} 
                                        className={selectedId === ma.id ? 'selected-row' : ''}
                                        onClick={() => onSelect(ma)}
                                    >
                                        <td>
                                            <input
                                                type="radio"
                                                checked={selectedId === ma.id}
                                                onChange={() => onSelect(ma)}
                                            />
                                        </td>
                                        <td>{ma.mitarbeiternummer}</td>
                                        <td>{ma.vorname}</td>
                                        <td>{ma.nachname}</td>
                                        <td>{ma.geschlecht}</td>
                                        <td>{ma.email}</td>
                                        <td>{ma.telefon_mobiel}</td>
                                        <td>
                                            {ma.expand?.heimadresse 
                                                ? `${ma.expand.heimadresse.strasse}, ${ma.expand.heimadresse.plz} ${ma.expand.heimadresse.ort}` 
                                                : 'Keine Adresse'}
                                        </td>
                                        <td>
                                            {ma.expand?.kostenstelle 
                                                ? ma.expand.kostenstelle.kostenstelle 
                                                : 'Keine Kostenstelle'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {mitarbeiter.length === 0 && !loading && (
                            <div className="no-results">
                                Keine Mitarbeiter gefunden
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
                            const selectedMitarbeiter = mitarbeiter.find(a => a.id === selectedId);
                            if (selectedMitarbeiter) {
                                onSelect(selectedMitarbeiter);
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

export default ModalTableMitarbeiter;
