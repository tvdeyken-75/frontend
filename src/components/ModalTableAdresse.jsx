import React, { useState, useEffect, useCallback } from 'react';
import { FaSearch, FaTimes, FaCheck } from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@styles/modal-styles.css';

const ModalTableAdresse = ({ 
    isOpen, 
    onClose, 
    onSelect, 
    selectedId = null,
    filterActive = true 
}) => {
    const [addresses, setAddresses] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [error, setError] = useState(null);

    // Fetch addresses with optional filtering
    const fetchAddresses = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            // Construct filter based on search query and active status
            const filter = [];
            if (filterActive) filter.push('active = true');
            
            if (searchQuery) {
                filter.push(`(
                    kurzname ~ "${searchQuery}" || 
                    firma_pers ~ "${searchQuery}" || 
                    strasse ~ "${searchQuery}" || 
                    plz ~ "${searchQuery}" || 
                    ort ~ "${searchQuery}"
                )`);
            }

            const filterString = filter.length > 0 ? filter.join(' && ') : '';

            const resultList = await pb.collection('adresse').getList(1, 50, {
                filter: filterString,
                sort: 'kurzname',
                expand: 'land'
            });

            setAddresses(resultList.items);
        } catch (err) {
            setError(err.message || 'Fehler beim Laden der Adressen');
        } finally {
            setLoading(false);
        }
    }, [searchQuery, filterActive]);

    // Initial and search-triggered fetch
    useEffect(() => {
        if (isOpen) {
            fetchAddresses();
        }
    }, [isOpen, fetchAddresses]);

    // Debounce search
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (isOpen) fetchAddresses();
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [searchQuery, isOpen, fetchAddresses]);

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content wide-modal">
                <div className="modal-header">
                    <h3>Adresse auswählen</h3>
                    <button className="icon-button" onClick={onClose} title="Abbrechen">
                        <FaTimes />
                    </button>
                </div>

                {/* Search Bar */}
                <div className="search-container">
                    <FaSearch className="search-icon" />
                    <input
                        type="text"
                        placeholder="Suchen nach Kurzname, Firma, Straße, PLZ oder Ort"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="search-input"
                    />
                </div>

                {/* Error Handling */}
                {error && <div className="error-message">{error}</div>}

                {/* Loading State */}
                {loading && <div className="loading-spinner"></div>}

                {/* Address Table */}
                {!loading && (
                    <div className="table-responsive">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Auswahl</th>
                                    <th>Kurzname</th>
                                    <th>Firma/Name</th>
                                    <th>Straße</th>
                                    <th>PLZ</th>
                                    <th>Ort</th>
                                    <th>Land</th>
                                </tr>
                            </thead>
                            <tbody>
                                {addresses.map((address) => (
                                    <tr 
                                        key={address.id} 
                                        className={selectedId === address.id ? 'selected-row' : ''}
                                        onClick={() => onSelect(address)}
                                    >
                                        <td>
                                            <input
                                                type="radio"
                                                checked={selectedId === address.id}
                                                onChange={() => onSelect(address)}
                                            />
                                        </td>
                                        <td>{address.kurzname}</td>
                                        <td>{address.firma_pers}</td>
                                        <td>{address.strasse}</td>
                                        <td>{address.plz}</td>
                                        <td>{address.ort}</td>
                                        <td>{address.expand?.land?.name || ''}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {addresses.length === 0 && !loading && (
                            <div className="no-results">
                                Keine Adressen gefunden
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
                            const selectedAddress = addresses.find(a => a.id === selectedId);
                            if (selectedAddress) {
                                onSelect(selectedAddress);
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

export default ModalTableAdresse;
