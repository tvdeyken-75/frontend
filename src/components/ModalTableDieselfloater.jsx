import React, { useState, useEffect, useCallback } from 'react';
import { FaSearch, FaTimes, FaCheck, FaGasPump } from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@styles/modal-styles.css';

const ModalTableDieselfloater = ({ 
    isOpen, 
    onClose, 
    onSelect, 
    selectedId = null,
    filterActive = true 
}) => {
    const [dieselfloater, setDieselfloater] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [error, setError] = useState(null);
    const [dateFilter, setDateFilter] = useState({
        fromDate: '',
        toDate: ''
    });

    // Fetch dieselfloater with optional filtering
    const fetchDieselfloater = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            // Construct filter based on search query and active status
            const filter = [];
            if (filterActive) filter.push('active = true');
            
            // Numeric search for diesel prices
            if (searchQuery) {
                const numericSearch = parseFloat(searchQuery);
                if (!isNaN(numericSearch)) {
                    filter.push(`(
                        dieselpreise >= ${numericSearch - 0.5} && 
                        dieselpreise <= ${numericSearch + 0.5}
                    )`);
                }
            }

            // Date range filter
            if (dateFilter.fromDate) {
                filter.push(`von_datum >= "${dateFilter.fromDate}"`);
            }
            if (dateFilter.toDate) {
                filter.push(`bis_datum <= "${dateFilter.toDate}"`);
            }

            const filterString = filter.length > 0 ? filter.join(' && ') : '';

            const resultList = await pb.collection('dieselfloater').getList(1, 50, {
                filter: filterString,
                sort: '-von_datum'
            });

            setDieselfloater(resultList.items);
        } catch (err) {
            setError(err.message || 'Fehler beim Laden der Dieselfloater');
        } finally {
            setLoading(false);
        }
    }, [searchQuery, filterActive, dateFilter]);

    // Initial and search-triggered fetch
    useEffect(() => {
        if (isOpen) {
            fetchDieselfloater();
        }
    }, [isOpen, fetchDieselfloater]);

    // Debounce search
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (isOpen) fetchDieselfloater();
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [searchQuery, dateFilter, isOpen, fetchDieselfloater]);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content wide-modal">
                <div className="modal-header">
                    <h3>Dieselfloater auswählen</h3>
                    <button className="icon-button" onClick={onClose} title="Abbrechen">
                        <FaTimes />
                    </button>
                </div>

                {/* Filter and Search Container */}
                <div className="filter-search-container">
                    {/* Search Bar */}
                    <div className="search-container">
                        <FaGasPump className="search-icon" />
                        <input
                            type="text"
                            placeholder="Suchen nach Dieselpreis"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="search-input"
                        />
                    </div>

                    {/* Date Range Filters */}
                    <div className="date-filter-container">
                        <div className="date-filter">
                            <label>Von</label>
                            <input
                                type="date"
                                value={dateFilter.fromDate}
                                onChange={(e) => setDateFilter(prev => ({
                                    ...prev, 
                                    fromDate: e.target.value
                                }))}
                            />
                        </div>
                        <div className="date-filter">
                            <label>Bis</label>
                            <input
                                type="date"
                                value={dateFilter.toDate}
                                onChange={(e) => setDateFilter(prev => ({
                                    ...prev, 
                                    toDate: e.target.value
                                }))}
                            />
                        </div>
                    </div>
                </div>

                {/* Error Handling */}
                {error && <div className="error-message">{error}</div>}

                {/* Loading State */}
                {loading && <div className="loading-spinner"></div>}

                {/* Dieselfloater Table */}
                {!loading && (
                    <div className="table-responsive">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Auswahl</th>
                                    <th>Dieselpreis (€/L)</th>
                                    <th>Dieselfloater (%)</th>
                                    <th>Gültig von</th>
                                    <th>Gültig bis</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dieselfloater.map((floater) => (
                                    <tr 
                                        key={floater.id} 
                                        className={selectedId === floater.id ? 'selected-row' : ''}
                                        onClick={() => onSelect(floater)}
                                    >
                                        <td>
                                            <input
                                                type="radio"
                                                checked={selectedId === floater.id}
                                                onChange={() => onSelect(floater)}
                                            />
                                        </td>
                                        <td>{floater.dieselpreise.toFixed(2)}</td>
                                        <td>{floater.dieselfloater.toFixed(2)}%</td>
                                        <td>{new Date(floater.von_datum).toLocaleDateString('de-DE')}</td>
                                        <td>{new Date(floater.bis_datum).toLocaleDateString('de-DE')}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {dieselfloater.length === 0 && !loading && (
                            <div className="no-results">
                                Keine Dieselfloater gefunden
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
                            const selectedFloater = dieselfloater.find(a => a.id === selectedId);
                            if (selectedFloater) {
                                onSelect(selectedFloater);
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

export default ModalTableDieselfloater;
