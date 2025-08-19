import React, { useState, useEffect, useCallback } from 'react';
import { FaSearch, FaTimes, FaCheck, FaUser, FaEnvelope, FaPhone } from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@styles/modal-styles.css';

const ModalTableKontakt = ({ 
    isOpen, 
    onClose, 
    onSelect, 
    selectedId = null,
    filterActive = true 
}) => {
    const [kontakte, setKontakte] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [error, setError] = useState(null);
    const [filterOptions, setFilterOptions] = useState({
        betrieb: '',
        abteilung: ''
    });

    // Fetch kontakte with optional filtering
    const fetchKontakte = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            // Construct filter based on search query and active status
            const filter = [];
            if (filterActive) filter.push('active = true');
            
            if (searchQuery) {
                filter.push(`(
                    vorname ~ "${searchQuery}" || 
                    nachname ~ "${searchQuery}" || 
                    email ~ "${searchQuery}" || 
                    telefon ~ "${searchQuery}" || 
                    mobiltelefon ~ "${searchQuery}"
                )`);
            }

            // Additional filter options
            if (filterOptions.betrieb) {
                filter.push(`betrieb ~ "${filterOptions.betrieb}"`);
            }

            if (filterOptions.abteilung) {
                filter.push(`abteilung ~ "${filterOptions.abteilung}"`);
            }

            const filterString = filter.length > 0 ? filter.join(' && ') : '';

            const resultList = await pb.collection('kontakt').getList(1, 50, {
                filter: filterString,
                sort: 'nachname,vorname'
            });

            setKontakte(resultList.items);
        } catch (err) {
            setError(err.message || 'Fehler beim Laden der Kontakte');
        } finally {
            setLoading(false);
        }
    }, [searchQuery, filterActive, filterOptions]);

    // Initial and search-triggered fetch
    useEffect(() => {
        if (isOpen) {
            fetchKontakte();
        }
    }, [isOpen, fetchKontakte]);

    // Debounce search
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (isOpen) fetchKontakte();
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [searchQuery, filterOptions, isOpen, fetchKontakte]);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content wide-modal">
                <div className="modal-header">
                    <h3>Kontakt auswählen</h3>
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
                            placeholder="Suchen nach Name, E-Mail, Telefon"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="search-input"
                        />
                    </div>

                    {/* Advanced Filters */}
                    <div className="advanced-filters">
                        {/* Betrieb Filter */}
                        <input
                            type="text"
                            placeholder="Betrieb"
                            value={filterOptions.betrieb}
                            onChange={(e) => setFilterOptions(prev => ({
                                ...prev, 
                                betrieb: e.target.value
                            }))}
                        />

                        {/* Abteilung Filter */}
                        <input
                            type="text"
                            placeholder="Abteilung"
                            value={filterOptions.abteilung}
                            onChange={(e) => setFilterOptions(prev => ({
                                ...prev, 
                                abteilung: e.target.value
                            }))}
                        />
                    </div>
                </div>

                {/* Error Handling */}
                {error && <div className="error-message">{error}</div>}

                {/* Loading State */}
                {loading && <div className="loading-spinner"></div>}

                {/* Kontakte Table */}
                {!loading && (
                    <div className="table-responsive">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Auswahl</th>
                                    <th>Name</th>
                                    <th>Betrieb</th>
                                    <th>Abteilung</th>
                                    <th>
                                        <FaEnvelope /> E-Mail
                                    </th>
                                    <th>
                                        <FaPhone /> Telefon
                                    </th>
                                    <th>
                                        <FaPhone /> Mobil
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {kontakte.map((kontakt) => (
                                    <tr 
                                        key={kontakt.id} 
                                        className={selectedId === kontakt.id ? 'selected-row' : ''}
                                        onClick={() => onSelect(kontakt)}
                                    >
                                        <td>
                                            <input
                                                type="radio"
                                                checked={selectedId === kontakt.id}
                                                onChange={() => onSelect(kontakt)}
                                            />
                                        </td>
                                        <td>
                                            {kontakt.vorname} {kontakt.nachname}
                                        </td>
                                        <td>{kontakt.betrieb}</td>
                                        <td>{kontakt.abteilung}</td>
                                        <td>{kontakt.email}</td>
                                        <td>{kontakt.telefon}</td>
                                        <td>{kontakt.mobiltelefon}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {kontakte.length === 0 && !loading && (
                            <div className="no-results">
                                Keine Kontakte gefunden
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
                            const selectedKontakt = kontakte.find(a => a.id === selectedId);
                            if (selectedKontakt) {
                                onSelect(selectedKontakt);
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

export default ModalTableKontakt;
