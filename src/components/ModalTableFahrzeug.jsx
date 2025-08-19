import React, { useState, useEffect, useCallback } from 'react';
import { FaSearch, FaTimes, FaCheck } from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@styles/modal-styles.css';

const KRAFTSTOFF_ARTEN = [
    'Diesel',
    'Benzin',
    'Elektro',
    'Hybrid'
];

const ModalTableFahrzeug = ({ 
    isOpen, 
    onClose, 
    onSelect, 
    selectedId = null,
    filterActive = true 
}) => {
    const [fahrzeuge, setFahrzeuge] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [error, setError] = useState(null);
    const [filterOptions, setFilterOptions] = useState({
        kraftstoff: '',
        baujahr: '',
        tollcollect: null
    });

    // Fetch fahrzeuge with optional filtering
    const fetchFahrzeuge = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            // Construct filter based on search query and active status
            const filter = [];
            if (filterActive) filter.push('active = true');
            
            if (searchQuery) {
                filter.push(`(
                    kennzeichen ~ "${searchQuery}" || 
                    FIN ~ "${searchQuery}" || 
                    hersteller ~ "${searchQuery}" || 
                    modell ~ "${searchQuery}"
                )`);
            }

            // Additional filter options
            if (filterOptions.kraftstoff) {
                filter.push(`kraftstoff = "${filterOptions.kraftstoff}"`);
            }

            if (filterOptions.baujahr) {
                const year = parseInt(filterOptions.baujahr);
                if (!isNaN(year)) {
                    filter.push(`baujahr = ${year}`);
                }
            }

            if (filterOptions.tollcollect !== null) {
                filter.push(`tollcollect = ${filterOptions.tollcollect}`);
            }

            const filterString = filter.length > 0 ? filter.join(' && ') : '';

            const resultList = await pb.collection('fahrzeug').getList(1, 50, {
                filter: filterString,
                sort: 'kennzeichen'
            });

            setFahrzeuge(resultList.items);
        } catch (err) {
            setError(err.message || 'Fehler beim Laden der Fahrzeuge');
        } finally {
            setLoading(false);
        }
    }, [searchQuery, filterActive, filterOptions]);

    // Initial and search-triggered fetch
    useEffect(() => {
        if (isOpen) {
            fetchFahrzeuge();
        }
    }, [isOpen, fetchFahrzeuge]);

    // Debounce search
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (isOpen) fetchFahrzeuge();
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [searchQuery, filterOptions, isOpen, fetchFahrzeuge]);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content wide-modal">
                <div className="modal-header">
                    <h3>Fahrzeug auswählen</h3>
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
                            placeholder="Suchen nach Kennzeichen, FIN, Hersteller oder Modell"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="search-input"
                        />
                    </div>

                    {/* Advanced Filters */}
                    <div className="advanced-filters">
                        {/* Kraftstoff Filter */}
                        <select
                            value={filterOptions.kraftstoff}
                            onChange={(e) => setFilterOptions(prev => ({
                                ...prev, 
                                kraftstoff: e.target.value
                            }))}
                        >
                            <option value="">Alle Kraftstoffarten</option>
                            {KRAFTSTOFF_ARTEN.map((art) => (
                                <option key={art} value={art}>{art}</option>
                            ))}
                        </select>

                        {/* Baujahr Filter */}
                        <input
                            type="number"
                            placeholder="Baujahr"
                            value={filterOptions.baujahr}
                            onChange={(e) => setFilterOptions(prev => ({
                                ...prev, 
                                baujahr: e.target.value
                            }))}
                            min="1970"
                            max="2060"
                        />

                        {/* Tollcollect Filter */}
                        <select
                            value={filterOptions.tollcollect ?? ''}
                            onChange={(e) => setFilterOptions(prev => ({
                                ...prev, 
                                tollcollect: e.target.value === '' ? null : 
                                    (e.target.value === 'true')
                            }))}
                        >
                            <option value="">Tollcollect (Alle)</option>
                            <option value="true">Aktiviert</option>
                            <option value="false">Deaktiviert</option>
                        </select>
                    </div>
                </div>

                {/* Error Handling */}
                {error && <div className="error-message">{error}</div>}

                {/* Loading State */}
                {loading && <div className="loading-spinner"></div>}

                {/* Fahrzeuge Table */}
                {!loading && (
                    <div className="table-responsive">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Auswahl</th>
                                    <th>Kennzeichen</th>
                                    <th>FIN</th>
                                    <th>Hersteller</th>
                                    <th>Modell</th>
                                    <th>Baujahr</th>
                                    <th>Kraftstoff</th>
                                    <th>Tollcollect</th>
                                </tr>
                            </thead>
                            <tbody>
                                {fahrzeuge.map((fahrzeug) => (
                                    <tr 
                                        key={fahrzeug.id} 
                                        className={selectedId === fahrzeug.id ? 'selected-row' : ''}
                                        onClick={() => onSelect(fahrzeug)}
                                    >
                                        <td>
                                            <input
                                                type="radio"
                                                checked={selectedId === fahrzeug.id}
                                                onChange={() => onSelect(fahrzeug)}
                                            />
                                        </td>
                                        <td>{fahrzeug.kennzeichen}</td>
                                        <td>{fahrzeug.FIN}</td>
                                        <td>{fahrzeug.hersteller}</td>
                                        <td>{fahrzeug.modell}</td>
                                        <td>{fahrzeug.baujahr}</td>
                                        <td>{fahrzeug.kraftstoff}</td>
                                        <td>{fahrzeug.tollcollect ? 'Ja' : 'Nein'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {fahrzeuge.length === 0 && !loading && (
                            <div className="no-results">
                                Keine Fahrzeuge gefunden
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
                            const selectedFahrzeug = fahrzeuge.find(a => a.id === selectedId);
                            if (selectedFahrzeug) {
                                onSelect(selectedFahrzeug);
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

export default ModalTableFahrzeug;
