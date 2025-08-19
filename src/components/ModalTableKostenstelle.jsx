import React, { useState, useEffect, useCallback } from 'react';
import { FaSearch, FaTimes, FaCheck, FaMoneyCheckAlt } from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@styles/modal-styles.css';

const ModalTableKostenstelle = ({ 
    isOpen, 
    onClose, 
    onSelect, 
    selectedId = null,
    filterActive = true,
    filterKostengruppe = null
}) => {
    const [kostenstellen, setKostenstellen] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [error, setError] = useState(null);
    const [kostengruppen, setKostengruppen] = useState([]);

    // Fetch kostengruppen for filtering
    const fetchKostengruppen = useCallback(async () => {
        try {
            const resultList = await pb.collection('kostengruppe').getList(1, 50, {
                sort: 'gruppe_name'
            });
            setKostengruppen(resultList.items);
        } catch (err) {
            console.error('Fehler beim Laden der Kostengruppen', err);
        }
    }, []);

    // Fetch kostenstellen with optional filtering
    const fetchKostenstellen = useCallback(async () => {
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
                    kostenstelle ~ "${searchQuery}"
                )`);
            }

            // Kostengruppe filter
            if (filterKostengruppe) {
                filter.push(`gruppe = "${filterKostengruppe}"`);
            }

            const filterString = filter.length > 0 ? filter.join(' && ') : '';

            const resultList = await pb.collection('kostenstelle').getList(1, 50, {
                filter: filterString,
                sort: 'kostenstelle',
                expand: 'gruppe'
            });

            setKostenstellen(resultList.items);
        } catch (err) {
            setError(err.message || 'Fehler beim Laden der Kostenstellen');
        } finally {
            setLoading(false);
        }
    }, [searchQuery, filterActive, filterKostengruppe]);

    // Initial and search-triggered fetch
    useEffect(() => {
        if (isOpen) {
            fetchKostengruppen();
            fetchKostenstellen();
        }
    }, [isOpen, fetchKostenstellen, fetchKostengruppen]);

    // Debounce search
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (isOpen) fetchKostenstellen();
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [searchQuery, isOpen, fetchKostenstellen]);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content wide-modal">
                <div className="modal-header">
                    <h3>Kostenstelle auswählen</h3>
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
                            placeholder="Suchen nach Kostenstelle"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="search-input"
                        />
                    </div>

                    {/* Kostengruppe Filter */}
                    <div className="advanced-filters">
                        <select
                            value={filterKostengruppe ?? ''}
                            onChange={(e) => {
                                const selectedGruppe = e.target.value || null;
                                fetchKostenstellen();
                            }}
                        >
                            <option value="">Alle Kostengruppen</option>
                            {kostengruppen.map((gruppe) => (
                                <option key={gruppe.id} value={gruppe.id}>
                                    {gruppe.gruppe_name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Error Handling */}
                {error && <div className="error-message">{error}</div>}

                {/* Loading State */}
                {loading && <div className="loading-spinner"></div>}

                {/* Kostenstellen Table */}
                {!loading && (
                    <div className="table-responsive">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Auswahl</th>
                                    <th>
                                        <FaMoneyCheckAlt /> Kostenstelle
                                    </th>
                                    <th>Kostengruppe</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {kostenstellen.map((stelle) => (
                                    <tr 
                                        key={stelle.id} 
                                        className={selectedId === stelle.id ? 'selected-row' : ''}
                                        onClick={() => onSelect(stelle)}
                                    >
                                        <td>
                                            <input
                                                type="radio"
                                                checked={selectedId === stelle.id}
                                                onChange={() => onSelect(stelle)}
                                            />
                                        </td>
                                        <td>{stelle.kostenstelle}</td>
                                        <td>
                                            {stelle.expand?.gruppe 
                                                ? stelle.expand.gruppe.gruppe_name 
                                                : 'Keine Gruppe'}
                                        </td>
                                        <td>{stelle.active ? 'Aktiv' : 'Inaktiv'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {kostenstellen.length === 0 && !loading && (
                            <div className="no-results">
                                Keine Kostenstellen gefunden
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
                            const selectedStelle = kostenstellen.find(a => a.id === selectedId);
                            if (selectedStelle) {
                                onSelect(selectedStelle);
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

export default ModalTableKostenstelle;
