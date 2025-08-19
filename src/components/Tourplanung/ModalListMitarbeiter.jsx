import { useState, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import pb from '@lib/pocketbase';
import { FaSearch, FaTimes } from 'react-icons/fa';
import '@components/Tourplanung/tourplanung.css';


const ModalListMitarbeiter = ({ isOpen, onClose, onSelect }) => {
    const [mitarbeiter, setMitarbeiter] = useState([]);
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
        const fetchMitarbeiter = async () => {
            if (loading) return;
            
            setLoading(true);
            setError(null);
            
            try {
                // Create a new instance of the collection for this specific API call
                const recordService = pb.collection('mitarbeiter');
                // Disable auto-cancellation to prevent request cancellation issues
                recordService.client.autoCancellation = false;
                
                const records = await recordService.getFullList({
                    sort: 'nachname',
                    filter: 'active=true'
                });
                
                if (isMountedRef.current) {
                    setMitarbeiter(records);
                    console.log('Mitarbeiter loaded:', records.length);
                }
            } catch (err) {
                console.error('Error fetching mitarbeiter:', err);
                if (isMountedRef.current) {
                    setError('Fehler beim Laden der Mitarbeiter');
                }
            } finally {
                if (isMountedRef.current) {
                    setLoading(false);
                }
            }
        };

        if (isOpen) {
            fetchMitarbeiter();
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

    const handleSelect = (mitarbeiter) => {
        onSelect(mitarbeiter);
        onClose();
    };

    const filteredMitarbeiter = mitarbeiter.filter(item => 
        (item.vorname && item.vorname.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.nachname && item.nachname.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.personalnummer && item.personalnummer.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content list-modal" ref={modalRef}>
                <div className="modal-header">
                    <h2>Fahrer</h2>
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
                                    <th>Personalnummer</th>
                                    <th>Vorname</th>
                                    <th>Nachname</th>
                                    <th>Telefon</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredMitarbeiter.length > 0 ? (
                                    filteredMitarbeiter.map((item) => (
                                        <tr 
                                            key={item.id} 
                                            onClick={() => handleSelect(item)}
                                            onDoubleClick={() => handleSelect(item)}
                                            className="clickable-row"
                                        >
                                            <td>{item.personalnummer || '-'}</td>
                                            <td>{item.vorname || '-'}</td>
                                            <td>{item.nachname || '-'}</td>
                                            <td>{item.telefon_mobiel || '-'}</td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="4" className="no-data">Keine Mitarbeiter gefunden</td>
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

ModalListMitarbeiter.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    onSelect: PropTypes.func.isRequired
};

export default ModalListMitarbeiter;
