import { useState, useEffect, useCallback } from 'react';
import { FaPlus, FaEdit, FaTrash, FaSearch, FaCog } from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@styles/modules.css';
import '@styles/module-styles.css';
import './ModuleMitarbeiter.css';
import ModalFormMitarbeiter from './ModalFormMitarbeiter';

const ModuleMitarbeiter = () => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentMitarbeiter, setCurrentMitarbeiter] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [mitarbeiter, setMitarbeiter] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
    const [showInactiveRecords, setShowInactiveRecords] = useState(false);
    
    // Column visibility state with local storage
    const [columnVisibility, setColumnVisibility] = useState(() => {
        const savedVisibility = localStorage.getItem('mitarbeiterTableColumnVisibility');
        return savedVisibility 
            ? JSON.parse(savedVisibility) 
            : {
                mitarbeiternummer: true,
                vorname: true,
                nachname: true,
                kostenstelle: true,
                telefon_mobiel: true,
                email: true
            };
    });

    const fetchMitarbeiter = useCallback(async () => {
        try {
            setIsLoading(true);
            const recordService = pb.collection('mitarbeiter');
            recordService.client.autoCancellation = false;
            
            const records = await recordService.getList(1, 50, {
                sort: 'mitarbeiternummer',
                filter: showInactiveRecords ? '' : 'active = true',
                expand: 'heimadresse,kostenstelle'
            });
            
            if (records) {
                setMitarbeiter(records.items);
            }
        } catch (error) {
            console.error('Fehler beim Laden der Mitarbeiter:', error);
        } finally {
            setIsLoading(false);
        }
    }, [showInactiveRecords]);
    
    useEffect(() => {
        fetchMitarbeiter();
    }, [fetchMitarbeiter]);

    const handleAdd = () => {
        setCurrentMitarbeiter(null);
        setIsModalOpen(true);
    };

    const handleEdit = (mitarbeiter) => {
        setCurrentMitarbeiter(mitarbeiter);
        setIsModalOpen(true);
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Möchten Sie diesen Mitarbeiter wirklich deaktivieren?')) {
            return;
        }

        const previousMitarbeiter = [...mitarbeiter];

        try {
            setIsLoading(true);
            const recordService = pb.collection('mitarbeiter');
            recordService.client.autoCancellation = false;
            
            await recordService.update(id, {
                active: false
            });
            await fetchMitarbeiter();
        } catch (error) {
            console.error('Fehler beim Deaktivieren des Mitarbeiters:', error);
            alert('Fehler beim Deaktivieren des Mitarbeiters. Bitte versuchen Sie es erneut.');
            setMitarbeiter(previousMitarbeiter);
        } finally {
            setIsLoading(false);
        }
    };

    const filteredMitarbeiter = mitarbeiter.filter(ma => {
        if (!searchTerm) return true;
        
        const searchLower = searchTerm.toLowerCase();
        return (
            (ma.mitarbeiternummer && ma.mitarbeiternummer.toLowerCase().includes(searchLower)) ||
            (ma.vorname && ma.vorname.toLowerCase().includes(searchLower)) ||
            (ma.nachname && ma.nachname.toLowerCase().includes(searchLower)) ||
            (ma.email && ma.email.toLowerCase().includes(searchLower))
        );
    });

    // Settings modal content
    const renderSettingsModalContent = () => {
        return (
            <div className="module-mitarbeiter-settings-modal-content">
                <h4 style={{ marginBottom: '15px', color: 'var(--dark-green)' }}>Tabelleneinstellungen</h4>
                
                <div className="module-mitarbeiter-checkbox-group" style={{ marginBottom: '20px' }}>
                    <input
                        type="checkbox"
                        id="showInactiveRecords"
                        checked={showInactiveRecords}
                        onChange={(e) => setShowInactiveRecords(e.target.checked)}
                        className="module-mitarbeiter-checkbox"
                    />
                    <label htmlFor="showInactiveRecords">Inaktive Mitarbeiter anzeigen</label>
                </div>
                
                <h4 style={{ marginBottom: '10px', color: 'var(--dark-green)' }}>Spalten anzeigen</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {Object.keys(columnVisibility).map(column => (
                        <label key={column} className="module-mitarbeiter-checkbox-group">
                            <input
                                type="checkbox"
                                checked={columnVisibility[column]}
                                onChange={() => {
                                    const newVisibility = {
                                        ...columnVisibility,
                                        [column]: !columnVisibility[column]
                                    };
                                    setColumnVisibility(newVisibility);
                                    localStorage.setItem('mitarbeiterTableColumnVisibility', JSON.stringify(newVisibility));
                                }}
                                className="module-mitarbeiter-checkbox"
                                style={{ marginRight: '10px' }}
                            />
                            {column === 'mitarbeiternummer' ? 'Mitarbeiternummer' :
                             column === 'vorname' ? 'Vorname' :
                             column === 'nachname' ? 'Nachname' :
                             column === 'kostenstelle' ? 'Kostenstelle' :
                             column === 'telefon_mobiel' ? 'Telefon' :
                             column === 'email' ? 'Email' : column}
                        </label>
                    ))}
                </div>
            </div>
        );
    };

    return (
        <div className="mitarbeiter-container">
            {/* Header */}
            <div className="mitarbeiter-header">
                <h2>Mitarbeiterübersicht</h2>
                <FaCog 
                    className="settings-icon"
                    onClick={() => setIsSettingsModalOpen(true)} 
                />
            </div>

            {/* Main Content */}
            <div className="mitarbeiter-content">
                {/* Search and Add Button */}
                <div className="search-container">
                    <div className="search-wrapper">
                        <div className="search-icon">
                            <FaSearch />
                        </div>
                        <div className="search-input-wrapper">
                            <input 
                                type="text"
                                placeholder="Suche nach Mitarbeiter..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="search-input"
                            />
                            {searchTerm && (
                                <button
                                    onClick={() => setSearchTerm('')}
                                    className="clear-search"
                                    title="Suche löschen"
                                >
                                    ✕
                                </button>
                            )}
                        </div>
                    </div>
                    <button 
                        onClick={handleAdd}
                        className="add-button"
                    >
                        <FaPlus /> Neuer Mitarbeiter
                    </button>
                </div>

                {/* Table */}
                <div className="table-container">
                    {isLoading ? (
                        <div className="loading-indicator">Lade Mitarbeiterdaten...</div>
                    ) : (
                        <table className="data-table">
                            <thead>
                                <tr>
                                    {columnVisibility.mitarbeiternummer && <th>Mitarbeiternummer</th>}
                                    {columnVisibility.vorname && <th>Vorname</th>}
                                    {columnVisibility.nachname && <th>Nachname</th>}
                                    {columnVisibility.kostenstelle && <th>Kostenstelle</th>}
                                    {columnVisibility.telefon_mobiel && <th>Telefon</th>}
                                    {columnVisibility.email && <th>Email</th>}
                                    <th>Aktionen</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredMitarbeiter.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" style={{ textAlign: 'center' }}>
                                            Keine Mitarbeiter gefunden
                                        </td>
                                    </tr>
                                ) : (
                                    filteredMitarbeiter.map((ma) => (
                                        <tr key={ma.id} className={!ma.active ? 'inactive-row' : ''}>
                                            {columnVisibility.mitarbeiternummer && <td>{ma.mitarbeiternummer || '-'}</td>}
                                            {columnVisibility.vorname && <td>{ma.vorname || '-'}</td>}
                                            {columnVisibility.nachname && <td>{ma.nachname || '-'}</td>}
                                            {columnVisibility.kostenstelle && (
                                                <td>{ma.expand?.kostenstelle?.kostenstelle || '-'}</td>
                                            )}
                                            {columnVisibility.telefon_mobiel && <td>{ma.telefon_mobiel || '-'}</td>}
                                            {columnVisibility.email && <td>{ma.email || '-'}</td>}
                                            <td className="action-buttons">
                                                <button 
                                                    onClick={() => handleEdit(ma)}
                                                    className="edit-button"
                                                    title="Bearbeiten"
                                                >
                                                    <FaEdit />
                                                </button>
                                                <button 
                                                    onClick={() => handleDelete(ma.id)}
                                                    className="delete-button"
                                                    title="Löschen"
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

            {/* Modals */}
            {isModalOpen && (
                <ModalFormMitarbeiter
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    currentMitarbeiter={currentMitarbeiter}
                    onSuccess={() => {
                        setIsModalOpen(false);
                        fetchMitarbeiter();
                    }}
                />
            )}

            {isSettingsModalOpen && (
                <div className="modal-overlay active">
                    <div className="modal-container">
                        <div className="modal-header">
                            <h3>Einstellungen</h3>
                            <button 
                                className="modal-close"
                                onClick={() => setIsSettingsModalOpen(false)}
                            >
                                ✕
                            </button>
                        </div>
                        <div className="modal-body">
                            {renderSettingsModalContent()}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ModuleMitarbeiter;