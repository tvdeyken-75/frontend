import React, { useState, useEffect, useCallback } from 'react';
import { FaSearch, FaTimes, FaCheck } from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@styles/modal-styles.css';

const KATEGORIEN = [
    'Kühlauflieger',
    'Planenauflieger', 
    'Sattelauflieger', 
    'Tankauflieger'
];

const ModalTableAuflieger = ({ 
    isOpen, 
    onClose, 
    onSelect, 
    selectedId = null,
    filterActive = true 
}) => {
    const [auflieger, setAuflieger] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [error, setError] = useState(null);
    const [filterKategorie, setFilterKategorie] = useState('');

    // Fetch auflieger with optional filtering
    const fetchAuflieger = useCallback(async () => {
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

            if (filterKategorie) {
                filter.push(`kategorie = "${filterKategorie}"`);
            }

            const filterString = filter.length > 0 ? filter.join(' && ') : '';

            const resultList = await pb.collection('auflieger').getList(1, 50, {
                filter: filterString,
                sort: 'kennzeichen'
            });

            setAuflieger(resultList.items);
        } catch (err) {
            setError(err.message || 'Fehler beim Laden der Auflieger');
        } finally {
            setLoading(false);
        }
    }, [searchQuery, filterActive, filterKategorie]);

    // Initial and search-triggered fetch
    useEffect(() => {
        if (isOpen) {
            fetchAuflieger();
        }
    }, [isOpen, fetchAuflieger]);

    // Debounce search
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (isOpen) fetchAuflieger();
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [searchQuery, filterKategorie, isOpen, fetchAuflieger]);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content wide-modal">
                <div className="modal-header">
                    <h3>Auflieger auswählen</h3>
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

                    {/* Kategorie Filter */}
                    <div className="kategorie-filter">
                        <select
                            value={filterKategorie}
                            onChange={(e) => setFilterKategorie(e.target.value)}
                        >
                            <option value="">Alle Kategorien</option>
                            {KATEGORIEN.map((kat) => (
                                <option key={kat} value={kat}>{kat}</option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Error Handling */}
                {error && <div className="error-message">{error}</div>}

                {/* Loading State */}
                {loading && <div className="loading-spinner"></div>}

                {/* Auflieger Table */}
                {!loading && (
                    <div className="table-responsive">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Auswahl</th>
                                    <th>Kennzeichen</th>
                                    <th>FIN</th>
                                    <th>Kategorie</th>
                                    <th>Hersteller</th>
                                    <th>Modell</th>
                                    <th>Baujahr</th>
                                </tr>
                            </thead>
                            <tbody>
                                {auflieger.map((trailer) => (
                                    <tr 
                                        key={trailer.id} 
                                        className={selectedId === trailer.id ? 'selected-row' : ''}
                                        onClick={() => onSelect(trailer)}
                                    >
                                        <td>
                                            <input
                                                type="radio"
                                                checked={selectedId === trailer.id}
                                                onChange={() => onSelect(trailer)}
                                            />
                                        </td>
                                        <td>{trailer.kennzeichen}</td>
                                        <td>{trailer.FIN}</td>
                                        <td>{trailer.kategorie}</td>
                                        <td>{trailer.hersteller}</td>
                                        <td>{trailer.modell}</td>
                                        <td>{trailer.baujahr}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {auflieger.length === 0 && !loading && (
                            <div className="no-results">
                                Keine Auflieger gefunden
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
                            const selectedTrailer = auflieger.find(a => a.id === selectedId);
                            if (selectedTrailer) {
                                onSelect(selectedTrailer);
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

export default ModalTableAuflieger;
