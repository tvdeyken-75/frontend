import React, { useState, useEffect, useCallback } from 'react';
import { FaSearch, FaTimes, FaCheck, FaFileInvoice, FaMoneyBillWave } from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@styles/modal-styles.css';

const INVOICE_STATUS = [
    'Offen',
    'Versandt',
    'Bezahlt',
    'Überfällig',
    'Storniert'
];

const ModalTableRechnung = ({ 
    isOpen, 
    onClose, 
    onSelect, 
    selectedId = null,
    filterActive = true 
}) => {
    const [rechnungen, setRechnungen] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [error, setError] = useState(null);
    const [filterOptions, setFilterOptions] = useState({
        kunde: '',
        status: '',
        storno: null,
        dateFrom: '',
        dateTo: ''
    });

    // Fetch related collections for filtering
    const [kunden, setKunden] = useState([]);

    const fetchRelatedCollections = useCallback(async () => {
        try {
            const kundenList = await pb.collection('kunde').getList(1, 50, { sort: 'kurzname' });
            setKunden(kundenList.items);
        } catch (err) {
            console.error('Fehler beim Laden der Referenzdaten', err);
        }
    }, []);

    // Fetch rechnungen with optional filtering
    const fetchRechnungen = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            // Construct filter based on search query and options
            const filter = [];
            
            // Search query filter
            if (searchQuery) {
                filter.push(`(
                    rechnungsnummer ~ "${searchQuery}" || 
                    kundenname ~ "${searchQuery}" || 
                    kundennummer ~ "${searchQuery}"
                )`);
            }

            // Kunde filter
            if (filterOptions.kunde) {
                filter.push(`kundennummer = "${filterOptions.kunde}"`);
            }

            // Status filter
            if (filterOptions.status) {
                filter.push(`status = "${filterOptions.status}"`);
            }

            // Storno filter
            if (filterOptions.storno !== null) {
                filter.push(`storno = ${filterOptions.storno}`);
            }

            // Date range filter
            if (filterOptions.dateFrom) {
                filter.push(`rechnungsdatum >= "${filterOptions.dateFrom}"`);
            }
            if (filterOptions.dateTo) {
                filter.push(`rechnungsdatum <= "${filterOptions.dateTo}"`);
            }

            const filterString = filter.length > 0 ? filter.join(' && ') : '';

            const resultList = await pb.collection('rechnung').getList(1, 50, {
                filter: filterString,
                sort: '-rechnungsdatum',
                expand: 'kundennummer'
            });

            setRechnungen(resultList.items);
        } catch (err) {
            setError(err.message || 'Fehler beim Laden der Rechnungen');
        } finally {
            setLoading(false);
        }
    }, [searchQuery, filterOptions]);

    // Initial and search-triggered fetch
    useEffect(() => {
        if (isOpen) {
            fetchRelatedCollections();
            fetchRechnungen();
        }
    }, [isOpen, fetchRechnungen, fetchRelatedCollections]);

    // Debounce search
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (isOpen) fetchRechnungen();
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [searchQuery, filterOptions, isOpen, fetchRechnungen]);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content wide-modal">
                <div className="modal-header">
                    <h3>
                        <FaFileInvoice /> Rechnung auswählen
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
                            placeholder="Suchen nach Rechnungsnummer, Kundenname"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="search-input"
                        />
                    </div>

                    {/* Advanced Filters */}
                    <div className="advanced-filters">
                        {/* Kunde Filter */}
                        <select
                            value={filterOptions.kunde}
                            onChange={(e) => setFilterOptions(prev => ({
                                ...prev, 
                                kunde: e.target.value
                            }))}
                        >
                            <option value="">Alle Kunden</option>
                            {kunden.map((kunde) => (
                                <option key={kunde.id} value={kunde.id}>
                                    {`${kunde.kurzname} - ${kunde.betriebsname}`}
                                </option>
                            ))}
                        </select>

                        {/* Status Filter */}
                        <select
                            value={filterOptions.status}
                            onChange={(e) => setFilterOptions(prev => ({
                                ...prev, 
                                status: e.target.value
                            }))}
                        >
                            <option value="">Alle Status</option>
                            {INVOICE_STATUS.map((status) => (
                                <option key={status} value={status}>
                                    {status}
                                </option>
                            ))}
                        </select>

                        {/* Storno Filter */}
                        <select
                            value={filterOptions.storno ?? ''}
                            onChange={(e) => setFilterOptions(prev => ({
                                ...prev, 
                                storno: e.target.value === '' ? null : 
                                    (e.target.value === 'true')
                            }))}
                        >
                            <option value="">Alle Rechnungen</option>
                            <option value="true">Nur Stornierte</option>
                            <option value="false">Nicht Stornierte</option>
                        </select>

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

                {/* Rechnungen Table */}
                {!loading && (
                    <div className="table-responsive">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Auswahl</th>
                                    <th>Rechnungsnummer</th>
                                    <th>
                                        <FaFileInvoice /> Kunde
                                    </th>
                                    <th>Rechnungsdatum</th>
                                    <th>Fälligkeitsdatum</th>
                                    <th>
                                        <FaMoneyBillWave /> Summe
                                    </th>
                                    <th>MwSt</th>
                                    <th>Gesamtbetrag</th>
                                    <th>Status</th>
                                    <th>Storniert</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rechnungen.map((rechnung) => (
                                    <tr 
                                        key={rechnung.id} 
                                        className={selectedId === rechnung.id ? 'selected-row' : ''}
                                        onClick={() => onSelect(rechnung)}
                                    >
                                        <td>
                                            <input
                                                type="radio"
                                                checked={selectedId === rechnung.id}
                                                onChange={() => onSelect(rechnung)}
                                            />
                                        </td>
                                        <td>{rechnung.rechnungsnummer}</td>
                                        <td>{rechnung.kundenname}</td>
                                        <td>{new Date(rechnung.rechnungsdatum).toLocaleDateString()}</td>
                                        <td>{rechnung.faelligkeitsdatum 
                                            ? new Date(rechnung.faelligkeitsdatum).toLocaleDateString() 
                                            : '-'}</td>
                                        <td>{Number(rechnung.summe).toLocaleString('de-DE', { 
                                            style: 'currency', 
                                            currency: 'EUR' 
                                        })}</td>
                                        <td>{`${rechnung.mwst}%`}</td>
                                        <td>{Number(rechnung.total).toLocaleString('de-DE', { 
                                            style: 'currency', 
                                            currency: 'EUR' 
                                        })}</td>
                                        <td>{rechnung.status}</td>
                                        <td>{rechnung.storno ? 'Ja' : 'Nein'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {rechnungen.length === 0 && !loading && (
                            <div className="no-results">
                                Keine Rechnungen gefunden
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
                            const selectedRechnung = rechnungen.find(a => a.id === selectedId);
                            if (selectedRechnung) {
                                onSelect(selectedRechnung);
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

export default ModalTableRechnung;
