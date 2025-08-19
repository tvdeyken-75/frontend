import { useState, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import pb from '@lib/pocketbase';
import { FaSearch, FaTimes } from 'react-icons/fa';
import '@components/Tourplanung/tourplanung.css';

const ModalListFahrzeug = ({ isOpen, onClose, onSelect }) => {
    const [fahrzeuge, setFahrzeuge] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const isMountedRef = useRef(true);
    const modalRef = useRef(null);

    useEffect(() => {
        // Set up the mounted ref
        isMountedRef.current = true;
        
        // Cleanup function
        return () => {
            isMountedRef.current = false;
        };
    }, []);

    useEffect(() => {
        const fetchFahrzeuge = async () => {
            if (loading) return;
            
            setLoading(true);
            setError(null);
            
            try {
                // Create a new instance of the collection for this specific API call
                const recordService = pb.collection('fahrzeug');
                // Disable auto-cancellation to prevent request cancellation issues
                recordService.client.autoCancellation = false;
                
                const records = await recordService.getFullList({
                    sort: 'kennzeichen',
                    filter: 'active=true'
                });
                
                if (isMountedRef.current) {
                    setFahrzeuge(records);
                    console.log('Fahrzeuge loaded:', records.length);
                }
            } catch (err) {
                console.error('Error fetching fahrzeuge:', err);
                if (isMountedRef.current) {
                    setError('Fehler beim Laden der Fahrzeuge');
                }
            } finally {
                if (isMountedRef.current) {
                    setLoading(false);
                }
            }
        };

        if (isOpen) {
            fetchFahrzeuge();
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen]); // Intentionally excluding 'loading' to prevent infinite loop

    // Handle click outside to close the modal
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (modalRef.current && !modalRef.current.contains(event.target)) {
                onClose();
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen, onClose]);

    const handleSearch = (e) => {
        setSearchTerm(e.target.value);
    };

    const handleSelect = (fahrzeug) => {
        onSelect(fahrzeug);
        onClose();
    };

    const filteredFahrzeuge = fahrzeuge.filter(fahrzeug => 
        fahrzeug.kennzeichen.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (fahrzeug.bezeichnung && fahrzeug.bezeichnung.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content list-modal" ref={modalRef}>
                <div className="modal-header">
                    <h2>Fahrzeuge</h2>
                    <button className="close-button" onClick={onClose}>
                        <FaTimes />
                    </button>
                </div>
                
                <div className="search-container">
                    <FaSearch className="search-icon" />
                    <input
                        type="text"
                        placeholder="Suchen..."
                        value={searchTerm}
                        onChange={handleSearch}
                        className="search-input"
                    />
                </div>
                
                {loading ? (
                    <div className="loading-container">Laden...</div>
                ) : error ? (
                    <div className="error-container">{error}</div>
                ) : (
                    <div className="table-container">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Kennzeichen</th>
                                    <th>Bezeichnung</th>
                                    <th>Typ</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredFahrzeuge.length > 0 ? (
                                    filteredFahrzeuge.map((fahrzeug) => (
                                        <tr 
                                            key={fahrzeug.id} 
                                            onClick={() => handleSelect(fahrzeug)}
                                            onDoubleClick={() => handleSelect(fahrzeug)}
                                            className="clickable-row"
                                        >
                                            <td>{fahrzeug.kennzeichen}</td>
                                            <td>{fahrzeug.bezeichnung || '-'}</td>
                                            <td>{fahrzeug.typ || '-'}</td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="3" className="no-data">Keine Fahrzeuge gefunden</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
                
                <div className="modal-footer">
                    <button className="button secondary" onClick={onClose}>Schließen</button>
                </div>
            </div>
        </div>
    );
};

ModalListFahrzeug.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    onSelect: PropTypes.func.isRequired
};

export default ModalListFahrzeug;
