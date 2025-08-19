import React, { useState, useEffect, useCallback } from 'react';
import { FaSearch, FaTimes, FaCheck, FaFileInvoice, FaInfoCircle, FaMoneyBillWave } from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@styles/modal-styles.css';

const ModalTableRechnungsposition = ({ 
    isOpen, 
    onClose, 
    onSelect, 
    rechnungId = null,  // Filter positions for specific invoice
    selectedId = null 
}) => {
    const [positionen, setPositionen] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [error, setError] = useState(null);
    const [filterOptions, setFilterOptions] = useState({
        infoOnly: false,
        dateFrom: '',
        dateTo: ''
    });

    // Fetch rechnungsposition with optional filtering
    const fetchPositionen = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            // Construct filter based on search query and options
            const filter = [];
            
            // Rechnungsnummer filter (mandatory)
            if (!rechnungId) {
                setError('Bitte wählen Sie zuerst eine Rechnung');
                setLoading(false);
                return;
            }
            filter.push(`rechnungsnummer = "${rechnungId}"`);
            
            // Search query filter
            if (searchQuery) {
                filter.push(`(
                    leistung ~ "${searchQuery}" || 
                    beschreibung ~ "${searchQuery}"
                )`);
            }

            // Info-only filter
            if (filterOptions.infoOnly) {
                filter.push('info = true');
            }

            // Date range filter
            if (filterOptions.dateFrom) {
                filter.push(`leistungsdatum >= "${filterOptions.dateFrom}"`);
            }
            if (filterOptions.dateTo) {
                filter.push(`leistungsdatum <= "${filterOptions.dateTo}"`);
            }

            const filterString = filter.length > 0 ? filter.join(' && ') : '';

            const resultList = await pb.collection('rechnungsposition').getList(1, 50, {
                filter: filterString,
                sort: 'volgnummer'
            });

            setPositionen(resultList.items);
        } catch (err) {
            setError(err.message || 'Fehler beim Laden der Rechnungspositionen');
        } finally {
            setLoading(false);
        }
    }, [rechnungId, searchQuery, filterOptions]);

    // Initial and search-triggered fetch
    useEffect(() => {
        if (isOpen && rechnungId) {
            fetchPositionen();
        }
    }, [isOpen, rechnungId, fetchPositionen]);

    // Debounce search
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (isOpen && rechnungId) fetchPositionen();
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [searchQuery, filterOptions, isOpen, rechnungId, fetchPositionen]);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content wide-modal">
                <div className="modal-header">
                    <h3>
                        <FaFileInvoice /> Rechnungspositionen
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
                            placeholder="Suchen nach Leistung oder Beschreibung"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="search-input"
                        />
                    </div>

                    {/* Advanced Filters */}
                    <div className="advanced-filters">
                        {/* Info-Only Filter */}
                        <label>
                            <input
                                type="checkbox"
                                checked={filterOptions.infoOnly}
                                onChange={(e) => setFilterOptions(prev => ({
                                    ...prev, 
                                    infoOnly: e.target.checked
                                }))}
                            />
                            <FaInfoCircle /> Nur Informationspositionen
                        </label>

                        {/* Date Range Filters */}
                        <div className="date-range-filter">
                            <label>Von:</label>
                            <input
                                type="date"
                                value={filterOptions.dateFrom}
                                onChange={(e) => setFilterOptions(prev => ({
                                    ...prev, 
                                    dateFrom: e.target.value
                                }))}
                            />
                            <label>Bis:</label>
                            <input
                                type="date"
                                value={filterOptions.dateTo}
                                onChange={(e) => setFilterOptions(prev => ({
                                    ...prev, 
                                    dateTo: e.target.value
                                }))}
                            />
                        </div>
                    </div>
                </div>

                {/* Error Handling */}
                {error && <div className="error-message">{error}</div>}

                {/* Loading State */}
                {loading && <div className="loading-spinner"></div>}

                {/* Rechnungspositionen Table */}
                {!loading && (
                    <div className="table-responsive">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Auswahl</th>
                                    <th>Positionsnummer</th>
                                    <th>Leistung</th>
                                    <th>Leistungsdatum</th>
                                    <th>
                                        <FaMoneyBillWave /> Gesamtbetrag
                                    </th>
                                    <th>
                                        <FaInfoCircle /> Info
                                    </th>
                                    <th>Beschreibung</th>
                                </tr>
                            </thead>
                            <tbody>
                                {positionen.map((position) => (
                                    <tr 
                                        key={position.id} 
                                        className={selectedId === position.id ? 'selected-row' : ''}
                                        onClick={() => onSelect(position)}
                                    >
                                        <td>
                                            <input
                                                type="radio"
                                                checked={selectedId === position.id}
                                                onChange={() => onSelect(position)}
                                            />
                                        </td>
                                        <td>{position.volgnummer}</td>
                                        <td>{position.leistung}</td>
                                        <td>
                                            {position.leistungsdatum 
                                                ? new Date(position.leistungsdatum).toLocaleDateString() 
                                                : '-'}
                                        </td>
                                        <td>
                                            {Number(position.gesamtbetrag).toLocaleString('de-DE', { 
                                                style: 'currency', 
                                                currency: 'EUR' 
                                            })}
                                        </td>
                                        <td>{position.info ? 'Ja' : 'Nein'}</td>
                                        <td>{position.beschreibung || '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {positionen.length === 0 && !loading && (
                            <div className="no-results">
                                Keine Rechnungspositionen gefunden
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
                            const selectedPosition = positionen.find(a => a.id === selectedId);
                            if (selectedPosition) {
                                onSelect(selectedPosition);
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

export default ModalTableRechnungsposition;
