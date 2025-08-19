// ModuleMitarbeiter.jsx
// Manages employee (Mitarbeiter) records in the Transportation Management System

import { useState, useEffect, useCallback, useRef } from 'react';
import '@styles/modules.css';
import '@styles/ModuleMitarbeiter.css';
import { FaPlus, FaEdit, FaTrash, FaSearch, FaCog } from 'react-icons/fa';
import pb from '@services/pocketbase';
import ModalFormMitarbeiter from '@components/ModalFormMitarbeiter';

const ModuleMitarbeiter = () => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentMitarbeiter, setCurrentMitarbeiter] = useState({
        mitarbeiternummer: '',
        vorname: '',
        nachname: '',
        kostenstelle: '',
        telefon_mobiel: '',
        email: '',
        active: true
    });
    const [isLoading, setIsLoading] = useState(false);
    const [mitarbeiter, setMitarbeiter] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
    const [showInactiveRecords, setShowInactiveRecords] = useState(false);
    const [error, setError] = useState(null);
    const [isEditing, setIsEditing] = useState(false);
    const isMounted = useRef(true);
    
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
            setError(null);
            
            // Create a new instance of the collection for this specific API call
            const mitarbeiterService = pb.collection('mitarbeiter');
            // Disable auto-cancellation to prevent request cancellation issues
            mitarbeiterService.client.autoCancellation = false;
            
            const records = await mitarbeiterService.getList(1, 100, {
                sort: 'mitarbeiternummer',
                filter: showInactiveRecords ? '' : 'active = true',
                expand: 'heimadresse,kostenstelle'
            });
            
            if (isMounted.current) {
                setMitarbeiter(records.items);
                setIsLoading(false);
            }
        } catch (error) {
            console.error('Fehler beim Laden der Mitarbeiter:', error);
            if (isMounted.current) {
                setError('Fehler beim Laden der Mitarbeiterdaten: ' + error.message);
                setIsLoading(false);
            }
        }
    }, [showInactiveRecords]);

    useEffect(() => {
        fetchMitarbeiter();
        
        // Cleanup function
        return () => {
            isMounted.current = false;
        };
    }, [fetchMitarbeiter]);

    const handleOpenModal = (mitarbeiter = null) => {
        if (mitarbeiter) {
            setCurrentMitarbeiter(mitarbeiter);
            setIsEditing(true);
        } else {
            setCurrentMitarbeiter({
                mitarbeiternummer: '',
                vorname: '',
                nachname: '',
                kostenstelle: '',
                telefon_mobiel: '',
                email: '',
                active: true
            });
            setIsEditing(false);
        }
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
    };

    const handleSaveMitarbeiter = async (mitarbeiterData) => {
        try {
            // Create a new instance of the collection for this specific API call
            const mitarbeiterService = pb.collection('mitarbeiter');
            // Disable auto-cancellation to prevent request cancellation issues
            mitarbeiterService.client.autoCancellation = false;
            
            if (isEditing) {
                await mitarbeiterService.update(mitarbeiterData.id, mitarbeiterData);
            } else {
                await mitarbeiterService.create(mitarbeiterData);
            }
            
            if (isMounted.current) {
                fetchMitarbeiter();
                setIsModalOpen(false);
            }
        } catch (error) {
            console.error('Fehler beim Speichern des Mitarbeiters:', error);
            if (isMounted.current) {
                setError('Fehler beim Speichern: ' + error.message);
            }
        }
    };

    const handleDeleteMitarbeiter = async (id) => {
        if (window.confirm('Sind Sie sicher, dass Sie diesen Mitarbeiter löschen möchten?')) {
            try {
                // Create a new instance of the collection for this specific API call
                const mitarbeiterService = pb.collection('mitarbeiter');
                // Disable auto-cancellation to prevent request cancellation issues
                mitarbeiterService.client.autoCancellation = false;
                
                await mitarbeiterService.delete(id);
                
                if (isMounted.current) {
                    fetchMitarbeiter();
                }
            } catch (error) {
                console.error('Fehler beim Löschen des Mitarbeiters:', error);
                if (isMounted.current) {
                    setError('Fehler beim Löschen: ' + error.message);
                }
            }
        }
    };

    const handleSearchChange = (e) => {
        setSearchTerm(e.target.value);
    };

    const filteredMitarbeiter = mitarbeiter.filter(m => {
        const searchLower = searchTerm.toLowerCase();
        return (
            (m.mitarbeiternummer && m.mitarbeiternummer.toLowerCase().includes(searchLower)) ||
            (m.vorname && m.vorname.toLowerCase().includes(searchLower)) ||
            (m.nachname && m.nachname.toLowerCase().includes(searchLower)) ||
            (m.expand?.kostenstelle?.kostenstelle && m.expand.kostenstelle.kostenstelle.toLowerCase().includes(searchLower)) ||
            (m.telefon_mobiel && m.telefon_mobiel.toLowerCase().includes(searchLower)) ||
            (m.email && m.email.toLowerCase().includes(searchLower))
        );
    });

    const toggleColumnVisibility = (column) => {
        const newVisibility = {
            ...columnVisibility,
            [column]: !columnVisibility[column]
        };
        setColumnVisibility(newVisibility);
        localStorage.setItem('mitarbeiterTableColumnVisibility', JSON.stringify(newVisibility));
    };

    const toggleShowInactiveRecords = () => {
        setShowInactiveRecords(!showInactiveRecords);
    };

    return (
        <div className="mitarbeiter-container">
            <div className="mitarbeiter-header">
                Mitarbeiter Verwaltung
            </div>
            
            <div className="search-container">
                <div className="search-input-wrapper" style={{ position: 'relative', flex: 1 }}>
                    <input
                        type="text"
                        className="search-input"
                        placeholder="Suchen..."
                        value={searchTerm}
                        onChange={handleSearchChange}
                    />
                    <FaSearch className="search-icon" />
                </div>
                
                <button className="add-button" onClick={() => handleOpenModal()}>
                    <FaPlus /> Neu
                </button>
                
                <button className="settings-button" onClick={() => setIsSettingsModalOpen(true)}>
                    <FaCog />
                </button>
            </div>
            
            {isLoading ? (
                <div className="loading">Daten werden geladen...</div>
            ) : error ? (
                <div className="error">{error}</div>
            ) : (
                <div className="mitarbeiter-table-container">
                    <table className="mitarbeiter-table">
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
                            {filteredMitarbeiter.length > 0 ? (
                                filteredMitarbeiter.map((m) => (
                                    <tr key={m.id}>
                                        {columnVisibility.mitarbeiternummer && <td>{m.mitarbeiternummer}</td>}
                                        {columnVisibility.vorname && <td>{m.vorname}</td>}
                                        {columnVisibility.nachname && <td>{m.nachname}</td>}
                                        {columnVisibility.kostenstelle && <td>{m.expand?.kostenstelle?.kostenstelle || '-'}</td>}
                                        {columnVisibility.telefon_mobiel && <td>{m.telefon_mobiel}</td>}
                                        {columnVisibility.email && <td>{m.email}</td>}
                                        <td className="action-cell">
                                            <button className="edit-button" onClick={() => handleOpenModal(m)}>
                                                <FaEdit />
                                            </button>
                                            <button className="delete-button" onClick={() => handleDeleteMitarbeiter(m.id)}>
                                                <FaTrash />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="7" style={{ textAlign: 'center' }}>
                                        Keine Mitarbeiter gefunden
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
            
            {isModalOpen && (
                <ModalFormMitarbeiter
                    isOpen={isModalOpen}
                    onClose={handleCloseModal}
                    onSave={handleSaveMitarbeiter}
                    mitarbeiter={currentMitarbeiter}
                    isEditing={isEditing}
                />
            )}
            
            {isSettingsModalOpen && (
                <div className="modal-overlay">
                    <div className="settings-modal">
                        <h2>Einstellungen</h2>
                        
                        <div className="checkbox-group">
                            <div className="checkbox-item">
                                <input
                                    type="checkbox"
                                    id="showInactiveRecords"
                                    checked={showInactiveRecords}
                                    onChange={toggleShowInactiveRecords}
                                />
                                <label htmlFor="showInactiveRecords">Inaktive Mitarbeiter anzeigen</label>
                            </div>
                        </div>
                        
                        <h3>Spalten anzeigen</h3>
                        <div className="checkbox-group">
                            <div className="checkbox-item">
                                <input
                                    type="checkbox"
                                    id="colMitarbeiternummer"
                                    checked={columnVisibility.mitarbeiternummer}
                                    onChange={() => toggleColumnVisibility('mitarbeiternummer')}
                                />
                                <label htmlFor="colMitarbeiternummer">Mitarbeiternummer</label>
                            </div>
                            <div className="checkbox-item">
                                <input
                                    type="checkbox"
                                    id="colVorname"
                                    checked={columnVisibility.vorname}
                                    onChange={() => toggleColumnVisibility('vorname')}
                                />
                                <label htmlFor="colVorname">Vorname</label>
                            </div>
                            <div className="checkbox-item">
                                <input
                                    type="checkbox"
                                    id="colNachname"
                                    checked={columnVisibility.nachname}
                                    onChange={() => toggleColumnVisibility('nachname')}
                                />
                                <label htmlFor="colNachname">Nachname</label>
                            </div>
                            <div className="checkbox-item">
                                <input
                                    type="checkbox"
                                    id="colKostenstelle"
                                    checked={columnVisibility.kostenstelle}
                                    onChange={() => toggleColumnVisibility('kostenstelle')}
                                />
                                <label htmlFor="colKostenstelle">Kostenstelle</label>
                            </div>
                            <div className="checkbox-item">
                                <input
                                    type="checkbox"
                                    id="colTelefon"
                                    checked={columnVisibility.telefon_mobiel}
                                    onChange={() => toggleColumnVisibility('telefon_mobiel')}
                                />
                                <label htmlFor="colTelefon">Telefon</label>
                            </div>
                            <div className="checkbox-item">
                                <input
                                    type="checkbox"
                                    id="colEmail"
                                    checked={columnVisibility.email}
                                    onChange={() => toggleColumnVisibility('email')}
                                />
                                <label htmlFor="colEmail">Email</label>
                            </div>
                        </div>
                        
                        <div className="button-group">
                            <button
                                className="cancel-button"
                                onClick={() => setIsSettingsModalOpen(false)}
                            >
                                Abbrechen
                            </button>
                            <button
                                className="save-button"
                                onClick={() => setIsSettingsModalOpen(false)}
                            >
                                Speichern
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ModuleMitarbeiter;
