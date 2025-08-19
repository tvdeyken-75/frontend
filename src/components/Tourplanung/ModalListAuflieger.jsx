import { useState, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import pb from '@lib/pocketbase';
import { FaSearch, FaTimes } from 'react-icons/fa';
import '@components/Tourplanung/tourplanung.css';


const ModalListAuflieger = ({ isOpen, onClose, onSelect }) => {
    const [auflieger, setAuflieger] = useState([]);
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
        const fetchAuflieger = async () => {
            if (loading) return;
            
            setLoading(true);
            setError(null);
            
            try {
                // Create a new instance of the collection for this specific API call
                const recordService = pb.collection('auflieger');
                // Disable auto-cancellation to prevent request cancellation issues
                recordService.client.autoCancellation = false;
                
                const records = await recordService.getFullList({
                    sort: 'kennzeichen',
                    filter: 'active=true'
                });
                
                if (isMountedRef.current) {
                    setAuflieger(records);
                    console.log('Auflieger loaded:', records.length);
                }
            } catch (err) {
                console.error('Error fetching auflieger:', err);
                if (isMountedRef.current) {
                    setError('Fehler beim Laden der Auflieger');
                }
            } finally {
                if (isMountedRef.current) {
                    setLoading(false);
                }
            }
        };

        if (isOpen) {
            fetchAuflieger();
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

    const handleSelect = (auflieger) => {
        onSelect(auflieger);
        onClose();
    };

    const filteredAuflieger = auflieger.filter(item => 
        item.kennzeichen.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.bezeichnung && item.bezeichnung.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-content list-modal" ref={modalRef}>
                <div className="modal-header">
                    <h2>Auflieger</h2>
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
                                {filteredAuflieger.length > 0 ? (
                                    filteredAuflieger.map((item) => (
                                        <tr 
                                            key={item.id} 
                                            onClick={() => handleSelect(item)}
                                            onDoubleClick={() => handleSelect(item)}
                                            className="clickable-row"
                                        >
                                            <td>{item.kennzeichen}</td>
                                            <td>{item.bezeichnung || '-'}</td>
                                            <td>{item.typ || '-'}</td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="3" className="no-data">Keine Auflieger gefunden</td>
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

ModalListAuflieger.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    onSelect: PropTypes.func.isRequired
};

export default ModalListAuflieger;
