import React, { useState, useEffect, useCallback } from 'react';
import { FaSearch, FaTimes, FaCheck, FaCalendarAlt, FaFilter } from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@styles/modal-styles.css';

const ModalTableZahlungsbedingung = ({ 
    isOpen, 
    onClose, 
    onSelect, 
    selectedId = null 
}) => {
    const [zahlungsbedingungen, setZahlungsbedingungen] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [error, setError] = useState(null);
    const [filterOptions, setFilterOptions] = useState({
        active: true
    });

    // Fetch Zahlungsbedingungen with optional filtering
    const fetchZahlungsbedingungen = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            // Construct filter based on search query and options
            const filter = [];
            
            // Search query filter
            if (searchQuery) {
                filter.push(`(
                    zahlungsfrist ~ "${searchQuery}" || 
                    beschreibung ~ "${searchQuery}"
                )`);
            }

            // Active filter
            if (filterOptions.active !== undefined) {
                filter.push(`active = ${filterOptions.active}`);
            }

            const filterString = filter.length > 0 ? filter.join(' && ') : '';

            const resultList = await pb.collection('zahlungsbedingung').getList(1, 50, {
                filter: filterString,
                sort: 'zahlungsfrist'
            });

            setZahlungsbedingungen(resultList.items);
        } catch (err) {
            setError(err.message || 'Fehler beim Laden der Zahlungsbedingungen');
        } finally {
            setLoading(false);
        }
    }, [searchQuery, filterOptions]);

    // Initial and search-triggered fetch
    useEffect(() => {
        if (isOpen) {
            fetchZahlungsbedingungen();
        }
    }, [isOpen, fetchZahlungsbedingungen]);

    // Debounce search
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (isOpen) fetchZahlungsbedingungen();
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [searchQuery, filterOptions, isOpen, fetchZahlungsbedingungen]);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content wide-modal">
                <div className="modal-header">
                    <h3>
                        <FaCalendarAlt /> Zahlungsbedingungen
                    </h3>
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
                            placeholder="Suchen nach Zahlungsfrist oder Beschreibung"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="search-input"
                        />
                    </div>

                    {/* Advanced Filters */}
                    <div className="advanced-filters">
                        {/* Active Filter */}
                        <div className="form-group">
                            <label>
                                <FaFilter /> Status
                            </label>
                            <select
                                value={filterOptions.active}
                                onChange={(e) => setFilterOptions(prev => ({
                                    ...prev, 
                                    active: e.target.value === 'true'
                                }))}
                            >
                                <option value="true">Aktive Zahlungsbedingungen</option>
                                <option value="false">Inaktive Zahlungsbedingungen</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Error Handling */}
                {error && <div className="error-message">{error}</div>}

                {/* Loading State */}
                {loading && <div className="loading-spinner"></div>}

                {/* Zahlungsbedingungen Table */}
                {!loading && (
                    <div className="table-responsive">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Auswahl</th>
                                    <th>Zahlungsfrist</th>
                                    <th>Anzahl Tage</th>
                                    <th>Beschreibung</th>
                                    <th>Status</th>
                                    <th>Erstellt</th>
                                </tr>
                            </thead>
                            <tbody>
                                {zahlungsbedingungen.map((bedingung) => (
                                    <tr 
                                        key={bedingung.id} 
                                        className={selectedId === bedingung.id ? 'selected-row' : ''}
                                        onClick={() => onSelect(bedingung)}
                                    >
                                        <td>
                                            <input
                                                type="radio"
                                                checked={selectedId === bedingung.id}
                                                onChange={() => onSelect(bedingung)}
                                            />
                                        </td>
                                        <td>{bedingung.zahlungsfrist}</td>
                                        <td>{bedingung.anzahl_tagen} Tage</td>
                                        <td>{bedingung.beschreibung || '-'}</td>
                                        <td>{bedingung.active ? 'Aktiv' : 'Inaktiv'}</td>
                                        <td>
                                            {new Date(bedingung.created).toLocaleDateString('de-DE', {
                                                day: '2-digit',
                                                month: '2-digit',
                                                year: 'numeric'
                                            })}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {zahlungsbedingungen.length === 0 && !loading && (
                            <div className="no-results">
                                Keine Zahlungsbedingungen gefunden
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
                            const selectedBedingung = zahlungsbedingungen.find(a => a.id === selectedId);
                            if (selectedBedingung) {
                                onSelect(selectedBedingung);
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

export default ModalTableZahlungsbedingung;
