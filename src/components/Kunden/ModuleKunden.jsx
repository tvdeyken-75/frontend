import { useState, useEffect, useCallback } from 'react';
import { FaPlus, FaEdit, FaTrash, FaCog } from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@styles/theme.css';
import '@styles/module-styles.css';
import '@kunden/StyleKunden.css';
import ModalFormKunde from '@kunden/ModalFormKunde';

const ModuleKunden = () => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentKunde, setCurrentKunde] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [kunden, setKunden] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
    const [showInactiveRecords, setShowInactiveRecords] = useState(false);
    
    // Column visibility state with local storage
    const [columnVisibility, setColumnVisibility] = useState(() => {
        const savedVisibility = localStorage.getItem('kundenTableColumnVisibility');
        return savedVisibility 
            ? JSON.parse(savedVisibility) 
            : {
                kundennummer: true,
                kurzname: true,
                betriebsname: true,
                hauptadresse: true,
                telefon: true,
                email: true
            };
    });

    
        // NL: fetchKunden is een met useCallback gememoiseerde async functie die een paginagewijzigde lijst van klanten ("kunden") ophaalt uit de backend via Pocketbase.
    // DE: fetchKunden ist eine mit useCallback gememoisierte asynchrone Funktion, die eine paginierte Liste von Kunden ("kunden") aus dem Backend über Pocketbase abruft.
    const fetchKunden = useCallback(async (signal) => {
        try {
            const records = await pb.collection('kunde').getList(1, 50, {
                                // NL: Sorteert de resultaten op "kundennummer" (klantnummer).
                // DE: Sortiert die Ergebnisse nach "kundennummer" (Kundennummer).
                sort: 'kundennummer',
                                // NL: Filtert inactieve records eruit, tenzij "showInactiveRecords" waar is.
                // DE: Filtert inaktive Datensätze heraus, es sei denn, "showInactiveRecords" ist wahr.
                filter: showInactiveRecords ? '' : 'active = true',
                                // NL: Haalt gerelateerde velden op: "hauptadresse" (hoofdadres), "kontakten" (contacten), en "zahlungsfrist" (betalingstermijn).
                // DE: Holt verwandte Felder: "hauptadresse" (Hauptadresse), "kontakten" (Kontakte), und "zahlungsfrist" (Zahlungsfrist).
                expand: 'hauptadresse,kontakten,zahlungsfrist',
                signal
            });
                        // NL: Slaat de opgehaalde klant-items op in de lokale state via setKunden.
            // DE: Speichert die abgerufenen Kunden-Elemente im lokalen State mit setKunden.
            setKunden(records.items);
        } catch (error) {
                        // NL: Als er een fout optreedt (anders dan een abort), wordt een foutmelding in de console gelogd.
            // DE: Wenn ein Fehler auftritt (außer bei Abbruch), wird eine Fehlermeldung in der Konsole ausgegeben.
            if (!error.name === 'AbortError') {
                console.error('Fehler beim Laden der Kunden:', error);
            }
        }
        // NL: De functie is afhankelijk van "showInactiveRecords", dus deze zal updaten als die waarde verandert.
    // DE: Die Funktion hängt von "showInactiveRecords" ab und wird aktualisiert, wenn sich dieser Wert ändert.
}, [showInactiveRecords]);
    
    useEffect(() => {
        const abortController = new AbortController();
        fetchKunden(abortController.signal);
        return () => {
            abortController.abort();
        };
    }, [fetchKunden]);
    
    const handleAdd = async () => {
        setCurrentKunde(null);
        setIsModalOpen(true);
    };

    const handleEdit = (kunde) => {
        setCurrentKunde(kunde);
        setIsModalOpen(true);
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Möchten Sie diesen Kunden wirklich deaktivieren?')) {
            return;
        }

        const previousKunden = [...kunden];

        try {
            setIsLoading(true);
            await pb.collection('kunde').update(id, {
                active: false
            });
            await fetchKunden();
        } catch (error) {
            console.error('Fehler beim Deaktivieren des Kunden:', error);
            alert('Fehler beim Deaktivieren des Kunden. Bitte versuchen Sie es erneut.');
            setKunden(previousKunden); // Rollback to previous state
        } finally {
            setIsLoading(false);
        }
    };

    // Settings modal content
    const renderSettingsModalContent = () => {
        return (
            <div className="module-kunden-settings-modal-content">
                <h4 style={{ marginBottom: '15px', color: 'var(--dark-green)' }}>Tabelleneinstellungen</h4>
                
                <div className="module-kunden-checkbox-group" style={{ marginBottom: '20px' }}>
                    <input
                        type="checkbox"
                        id="showInactiveRecords"
                        checked={showInactiveRecords}
                        onChange={(e) => setShowInactiveRecords(e.target.checked)}
                        className="module-kunden-checkbox"
                    />
                    <label htmlFor="showInactiveRecords">Inaktive Kunden anzeigen</label>
                </div>
                
                <h4 style={{ marginBottom: '10px', color: 'var(--dark-green)' }}>Spalten anzeigen</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {Object.keys(columnVisibility).map(column => (
                        <label key={column} className="module-kunden-checkbox-group">
                            <input
                                type="checkbox"
                                checked={columnVisibility[column]}
                                onChange={() => {
                                    const newVisibility = {
                                        ...columnVisibility,
                                        [column]: !columnVisibility[column]
                                    };
                                    setColumnVisibility(newVisibility);
                                    localStorage.setItem('kundenTableColumnVisibility', JSON.stringify(newVisibility));
                                }}
                                className="module-kunden-checkbox"
                                style={{ marginRight: '10px' }}
                            />
                            {column === 'kundennummer' ? 'Kundennummer' :
                             column === 'kurzname' ? 'Kurzname' :
                             column === 'betriebsname' ? 'Betriebsname' :
                             column === 'hauptadresse' ? 'Hauptadresse' :
                             column === 'telefon' ? 'Telefon' :
                             column === 'email' ? 'Email' : column}
                        </label>
                    ))}
                </div>
            </div>
        );
    };

    return (
        <div className="module-container">
            {/* Header */}
            <div className="module-header">
                <span className="module-empty" />
                <h2 className="module-header-title">Kundenmodul</h2>
                <span className="module-empty" />
                <FaCog className="module-cog" onClick={() => setIsSettingsModalOpen(true)} />
            </div>

            {/* Main Content */}
            <div className="module-content">
                <h1 className="module-content-title">Kundenübersicht</h1>

                {/* Search and Add Button */}
                <div className="module-search-container">
                    <div className="module-search-wrapper">
                        <div style={{ position: 'relative' }}>
                            <input 
                                type="text"
                                placeholder="Suche nach Kurzname..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="module-search-input"
                            />
                            {searchTerm && (
                                <button
                                    onClick={() => setSearchTerm('')}
                                    className="module-clear-search"
                                    title="Suche löschen"
                                >
                                    ✕
                                </button>
                            )}
                        </div>
                    </div>
                    <button onClick={handleAdd} className="module-add-button">
                        <FaPlus /> <span>Neuer Kunde</span>
                    </button>
                </div>

                {/* Kunden Table */}
                <div className="module-table-wrapper">
                    <table className="module-table">
                        <thead>
                            <tr>
                                {columnVisibility.kundennummer && <th>#</th>}
                                {columnVisibility.kurzname && <th>Kurzname</th>}
                                {columnVisibility.betriebsname && <th>Betriebsname</th>}
                                {columnVisibility.hauptadresse && <th>Hauptadresse</th>}
                                {columnVisibility.telefon && <th>Telefon</th>}
                                {columnVisibility.email && <th>Email</th>}
                                <th>Aktionen</th>
                            </tr>
                        </thead>
                        <tbody>
                            {kunden
                                .filter(kunde => 
                                    searchTerm === '' || 
                                    kunde.kurzname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                    kunde.betriebsname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                    kunde.kundennummer?.includes(searchTerm)
                                )
                                .map(kunde => (
                                <tr key={kunde.id} className={kunde.active ? '' : 'module-inactive-row'}>
                                    {columnVisibility.kundennummer && <td>{kunde.kundennummer}</td>}
                                    {columnVisibility.kurzname && <td>{kunde.kurzname}</td>}
                                    {/* Betriebsname should have fixed width */}
                                    {columnVisibility.betriebsname && <td style={{ width: '400px' }}>{kunde.betriebsname}</td>}
                                    {/* Hauptadresse: kurzname + (plz Ort) */}
                                    {columnVisibility.hauptadresse && <td>{kunde.expand?.hauptadresse?.kurzname + ' (' + kunde.expand?.hauptadresse?.plz + ' ' + kunde.expand?.hauptadresse?.ort + ')' || '-'}</td>}
                                    {columnVisibility.telefon && <td>{kunde.telefon || kunde.mobiltelefon || '-'}</td>}
                                    {columnVisibility.email && <td>{kunde.haupt_email || '-'}</td>}
                                    <td>
                                        <div className="module-action-buttons">
                                            <button 
                                                className="module-edit-button"
                                                onClick={() => handleEdit(kunde)}
                                                disabled={isLoading}
                                            >
                                                <FaEdit />
                                            </button>
                                            <button 
                                                className="module-delete-button"
                                                onClick={() => handleDelete(kunde.id)}
                                                disabled={isLoading}
                                            >
                                                <FaTrash />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {kunden.length === 0 && (
                        <div className="module-no-results">
                            Keine Kunden gefunden
                        </div>
                    )}
                </div>
            </div>

            {isModalOpen && (
                <ModalFormKunde
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    initialData={currentKunde || {}}
                    onSuccess={async () => {
                        setIsModalOpen(false);
                        await fetchKunden();
                    }}
                />
            )}

            {/* Settings Modal */}
            {isSettingsModalOpen && (
                <div className="module-settings-modal">
                    <div className="module-settings-modal-content">
                        <h2>Einstellungen</h2>
                        
                        {renderSettingsModalContent()}
                        
                        <div className="module-settings-modal-actions">
                            <button
                                onClick={() => {
                                    setIsSettingsModalOpen(false);  
                                    fetchKunden();
                                }}
                                className="module-settings-modal-close-button"
                            >
                                Schließen
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ModuleKunden;
