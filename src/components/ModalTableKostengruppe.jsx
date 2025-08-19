import React, { useState, useEffect, useCallback } from 'react';
import { FaSearch, FaTimes, FaCheck, FaMoneyCheckAlt } from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@styles/modal-styles.css';

const ModalTableKostengruppe = ({ 
    isOpen, 
    onClose, 
    onSelect, 
    selectedId = null
}) => {
    const [kostengruppen, setKostengruppen] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [error, setError] = useState(null);

    // Fetch kostengruppen with optional filtering
    const fetchKostengruppen = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            // Construct filter based on search query
            const filter = searchQuery 
                ? `(gruppe_name ~ "${searchQuery}" || beschreibung ~ "${searchQuery}")`
                : '';

            const resultList = await pb.collection('kostengruppe').getList(1, 50, {
                filter: filter,
                sort: 'gruppe_name'
            });

            setKostengruppen(resultList.items);
        } catch (err) {
            setError(err.message || 'Fehler beim Laden der Kostengruppen');
        } finally {
            setLoading(false);
        }
    }, [searchQuery]);

    // Initial and search-triggered fetch
    useEffect(() => {
        if (isOpen) {
            fetchKostengruppen();
        }
    }, [isOpen, fetchKostengruppen]);

    // Debounce search
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (isOpen) fetchKostengruppen();
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [searchQuery, isOpen, fetchKostengruppen]);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content wide-modal">
                <div className="modal-header">
                    <h3>Kostengruppe auswählen</h3>
                    <button className="icon-button" onClick={onClose} title="Abbrechen">
                        <FaTimes />
                    </button>
                </div>

                {/* Search Bar */}
                <div className="search-container">
                    <FaSearch className="search-icon" />
                    <input
                        type="text"
                        placeholder="Suchen nach Gruppenname oder Beschreibung"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="search-input"
                    />
                </div>

                {/* Error Handling */}
                {error && <div className="error-message">{error}</div>}

                {/* Loading State */}
                {loading && <div className="loading-spinner"></div>}

                {/* Kostengruppen Table */}
                {!loading && (
                    <div className="table-responsive">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Auswahl</th>
                                    <th>
                                        <FaMoneyCheckAlt /> Gruppenname
                                    </th>
                                    <th>Beschreibung</th>
                                </tr>
                            </thead>
                            <tbody>
                                {kostengruppen.map((gruppe) => (
                                    <tr 
                                        key={gruppe.id} 
                                        className={selectedId === gruppe.id ? 'selected-row' : ''}
                                        onClick={() => onSelect(gruppe)}
                                    >
                                        <td>
                                            <input
                                                type="radio"
                                                checked={selectedId === gruppe.id}
                                                onChange={() => onSelect(gruppe)}
                                            />
                                        </td>
                                        <td>{gruppe.gruppe_name}</td>
                                        <td>{gruppe.beschreibung}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {kostengruppen.length === 0 && !loading && (
                            <div className="no-results">
                                Keine Kostengruppen gefunden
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
                            const selectedGruppe = kostengruppen.find(a => a.id === selectedId);
                            if (selectedGruppe) {
                                onSelect(selectedGruppe);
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

export default ModalTableKostengruppe;
