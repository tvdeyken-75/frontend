import { useState, useEffect, useRef, useCallback } from 'react';
import { FaCog, FaPlus, FaEdit, FaTrash } from 'react-icons/fa';
import ModalFormLieferant from '@components/Lieferant/ModalFormLieferant';
import pb from '@services/pocketbase';
import '@components/Lieferant/ModuleLieferanten.css';

const ModuleLieferanten = () => {
    const [showModal, setShowModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [lieferanten, setLieferanten] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedLieferant, setSelectedLieferant] = useState(null);
    const isMounted = useRef(true);

    const fetchLieferanten = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            
            const recordService = pb.collection('lieferant');
            recordService.client.autoCancellation = false;
            
            const records = await recordService.getList(1, 50, {
                sort: 'kurzname',
                filter: searchTerm ? `kurzname ~ "${searchTerm}" || betriebsname ~ "${searchTerm}"` : '',
                expand: 'hauptadresse,hauptadresse.land'
            });
            
            if (isMounted.current) {
                setLieferanten(records.items);
            }
        } catch (err) {
            console.error('Error fetching lieferanten:', err);
            if (isMounted.current) {
                setError('Fehler beim Laden der Lieferanten');
            }
        } finally {
            if (isMounted.current) {
                setLoading(false);
            }
        }
    }, [searchTerm]);

    useEffect(() => {
        fetchLieferanten();
        
        return () => {
            isMounted.current = false;
        };
    }, [fetchLieferanten]);

    const handleAddLieferant = () => {
        setSelectedLieferant(null);
        setShowModal(true);
    };

    const handleEditLieferant = (lieferant) => {
        setSelectedLieferant(lieferant);
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedLieferant(null);
    };

    const handleSuccess = () => {
        fetchLieferanten();
    };

    const handleSearch = (e) => {
        setSearchTerm(e.target.value);
        // Debounce search
        setTimeout(() => {
            if (isMounted.current) {
                fetchLieferanten();
            }
        }, 300);
    };

    return (
        <div className='module-lieferanten'>
            {/* Header */}
            <div className='lieferanten-header'>
                <h2>Lieferantenübersicht</h2>
                <FaCog style={{ cursor: 'pointer', fontSize: '18px', color: 'beige' }} />
            </div>
            
            {/* Content */}
            <div className='lieferanten-content'>
                <h1 className='lieferanten-title'>Lieferantenübersicht</h1>
                
                {/* Search and Add Button */}
                <div className='search-container'>
                    <div className='search-wrapper'>
                        <input 
                            type='text'
                            placeholder='Suche nach Kurzname...'
                            value={searchTerm}
                            onChange={handleSearch}
                            className='search-input'
                        />
                        {searchTerm && (
                            <button
                                onClick={() => {
                                    setSearchTerm('');
                                    fetchLieferanten();
                                }}
                                style={{
                                    position: 'absolute',
                                    right: '10px',
                                    background: 'none',
                                    border: 'none',
                                    cursor: 'pointer',
                                    color: '#2F4F4F'
                                }}
                            >
                                ×
                            </button>
                        )}
                    </div>
                    <button onClick={handleAddLieferant} className='add-button'>
                        <FaPlus /> Neuer Lieferant
                    </button>
                </div>
                
                {/* Table */}
                <div className='table-container'>
                    {error && <div className="error-text">{error}</div>}
                    {loading ? (
                        <p>Lade Lieferanten...</p>
                    ) : (
                        <table>
                            <thead>
                                <tr>
                                    <th>Kurzname</th>
                                    <th>Betriebsname</th>
                                    <th>Haupt Email</th>
                                    <th>Aktionen</th>
                                </tr>
                            </thead>
                            <tbody>
                                {lieferanten.length === 0 ? (
                                    <tr>
                                        <td colSpan="4" style={{ textAlign: 'center' }}>
                                            Keine Lieferanten gefunden
                                        </td>
                                    </tr>
                                ) : (
                                    lieferanten.map(lieferant => (
                                        <tr key={lieferant.id}>
                                            <td>{lieferant.kurzname}</td>
                                            <td>{lieferant.betriebsname}</td>
                                            <td>{lieferant.haupt_email}</td>
                                            <td>
                                                <button 
                                                    onClick={() => handleEditLieferant(lieferant)}
                                                    style={{ 
                                                        background: 'none', 
                                                        border: 'none', 
                                                        cursor: 'pointer',
                                                        color: 'var(--primary-dark)',
                                                        marginRight: '10px'
                                                    }}
                                                >
                                                    <FaEdit />
                                                </button>
                                                <button 
                                                    style={{ 
                                                        background: 'none', 
                                                        border: 'none', 
                                                        cursor: 'pointer',
                                                        color: 'var(--error-color)'
                                                    }}
                                                >
                                                    <FaTrash />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
            
            {showModal && (
                <ModalFormLieferant 
                    isOpen={showModal}
                    onClose={handleCloseModal}
                    initialData={selectedLieferant || {}}
                    onSuccess={handleSuccess}
                />
            )}
        </div>
    );
};

export default ModuleLieferanten;
