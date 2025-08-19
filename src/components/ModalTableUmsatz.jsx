import React, { useState, useEffect, useCallback } from 'react';
import { FaSearch, FaTimes, FaCheck, FaMoneyBillWave, FaFilter } from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@styles/modal-styles.css';

const RICHTUNG_OPTIONS = [
    'eingehender Betrag', 
    'ausgehender Betrag'
];

const ModalTableUmsatz = ({ 
    isOpen, 
    onClose, 
    onSelect, 
    selectedId = null 
}) => {
    const [umsaetze, setUmsaetze] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [error, setError] = useState(null);
    const [filterOptions, setFilterOptions] = useState({
        richtung: '',
        kostenstelleId: null,
        active: true
    });

    // State for related collections
    const [kostenstellen, setKostenstellen] = useState([]);

    // Fetch related collections
    const fetchRelatedCollections = useCallback(async () => {
        try {
            const kostenstellenList = await pb.collection('kostenstelle').getList(1, 50, { sort: 'kostenstelle' });
            setKostenstellen(kostenstellenList.items);
        } catch (err) {
            console.error('Fehler beim Laden der Kostenstellen', err);
        }
    }, []);

    // Fetch Umsaetze with optional filtering
    const fetchUmsaetze = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            // Construct filter based on search query and options
            const filter = [];
            
            // Search query filter
            if (searchQuery) {
                filter.push(`(
                    finanztransaktion ~ "${searchQuery}" || 
                    beschreibung ~ "${searchQuery}"
                )`);
            }

            // Richtung filter
            if (filterOptions.richtung) {
                filter.push(`richtung = "${filterOptions.richtung}"`);
            }

            // Kostenstelle filter
            if (filterOptions.kostenstelleId) {
                filter.push(`kostenstelle = "${filterOptions.kostenstelleId}"`);
            }

            // Active filter
            if (filterOptions.active !== undefined) {
                filter.push(`active = ${filterOptions.active}`);
            }

            const filterString = filter.length > 0 ? filter.join(' && ') : '';

            const resultList = await pb.collection('umsatz').getList(1, 50, {
                filter: filterString,
                sort: '-created',
                expand: 'kostenstelle'
            });

            setUmsaetze(resultList.items);
        } catch (err) {
            setError(err.message || 'Fehler beim Laden der Umsätze');
        } finally {
            setLoading(false);
        }
    }, [searchQuery, filterOptions]);

    // Initial and search-triggered fetch
    useEffect(() => {
        if (isOpen) {
            fetchUmsaetze();
            fetchRelatedCollections();
        }
    }, [isOpen, fetchUmsaetze, fetchRelatedCollections]);

    // Debounce search
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (isOpen) fetchUmsaetze();
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [searchQuery, filterOptions, isOpen, fetchUmsaetze]);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content wide-modal">
                <div className="modal-header">
                    <h3>
                        <FaMoneyBillWave /> Umsätze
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
                            placeholder="Suchen nach Finanztransaktion oder Beschreibung"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="search-input"
                        />
                    </div>

                    {/* Advanced Filters */}
                    <div className="advanced-filters">
                        {/* Richtung Filter */}
                        <div className="form-group">
                            <label>
                                <FaFilter /> Transaktionsrichtung
                            </label>
                            <select
                                value={filterOptions.richtung}
                                onChange={(e) => setFilterOptions(prev => ({
                                    ...prev, 
                                    richtung: e.target.value
                                }))}
                            >
                                <option value="">Alle Richtungen</option>
                                {RICHTUNG_OPTIONS.map((option) => (
                                    <option key={option} value={option}>
                                        {option}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Kostenstelle Filter */}
                        <div className="form-group">
                            <label>Kostenstelle</label>
                            <select
                                value={filterOptions.kostenstelleId || ''}
                                onChange={(e) => setFilterOptions(prev => ({
                                    ...prev, 
                                    kostenstelleId: e.target.value || null
                                }))}
                            >
                                <option value="">Alle Kostenstellen</option>
                                {kostenstellen.map((stelle) => (
                                    <option key={stelle.id} value={stelle.id}>
                                        {stelle.kostenstelle}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Active Filter */}
                        <div className="form-group">
                            <label>Status</label>
                            <select
                                value={filterOptions.active}
                                onChange={(e) => setFilterOptions(prev => ({
                                    ...prev, 
                                    active: e.target.value === 'true'
                                }))}
                            >
                                <option value="true">Aktive Transaktionen</option>
                                <option value="false">Inaktive Transaktionen</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Error Handling */}
                {error && <div className="error-message">{error}</div>}

                {/* Loading State */}
                {loading && <div className="loading-spinner"></div>}

                {/* Umsätze Table */}
                {!loading && (
                    <div className="table-responsive">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Auswahl</th>
                                    <th>Finanztransaktion</th>
                                    <th>Betrag</th>
                                    <th>Richtung</th>
                                    <th>Kostenstelle</th>
                                    <th>Beschreibung</th>
                                    <th>Status</th>
                                    <th>Erstellt</th>
                                </tr>
                            </thead>
                            <tbody>
                                {umsaetze.map((umsatz) => (
                                    <tr 
                                        key={umsatz.id} 
                                        className={selectedId === umsatz.id ? 'selected-row' : ''}
                                        onClick={() => onSelect(umsatz)}
                                    >
                                        <td>
                                            <input
                                                type="radio"
                                                checked={selectedId === umsatz.id}
                                                onChange={() => onSelect(umsatz)}
                                            />
                                        </td>
                                        <td>{umsatz.finanztransaktion}</td>
                                        <td>
                                            {Number(umsatz.betrag).toLocaleString('de-DE', { 
                                                style: 'currency', 
                                                currency: 'EUR' 
                                            })}
                                        </td>
                                        <td>{umsatz.richtung}</td>
                                        <td>
                                            {umsatz.expand?.kostenstelle 
                                                ? umsatz.expand.kostenstelle.kostenstelle 
                                                : '-'}
                                        </td>
                                        <td>{umsatz.beschreibung || '-'}</td>
                                        <td>{umsatz.active ? 'Aktiv' : 'Inaktiv'}</td>
                                        <td>
                                            {new Date(umsatz.created).toLocaleDateString('de-DE', {
                                                day: '2-digit',
                                                month: '2-digit',
                                                year: 'numeric'
                                            })}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {umsaetze.length === 0 && !loading && (
                            <div className="no-results">
                                Keine Umsätze gefunden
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
                            const selectedUmsatz = umsaetze.find(a => a.id === selectedId);
                            if (selectedUmsatz) {
                                onSelect(selectedUmsatz);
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

export default ModalTableUmsatz;
