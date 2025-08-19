import { useState, useEffect, useMemo, useCallback } from 'react';
import pb from '@services/pocketbase';
import '@components/Tourplanung/tourplanung.css';
import ModalFormTouren from '@components/Tourplanung/ModalFormTouren';
import ModalReportTouren from '@components/Tourplanung/ModalReportTouren';
import TransportauftragModal from '@components/Tourplanung/TransportauftragModal';

const ModuleTourplanung = () => {
    const [tours, setTours] = useState([]);
    const [error, setError] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);
    const [selectedTourForReport, setSelectedTourForReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [recordsPerPage, setRecordsPerPage] = useState(10);
    const [currentPage, setCurrentPage] = useState(1);
    const [dateRange, setDateRange] = useState({
        startDate: '',
        endDate: ''
    });
    const [isDateFilterActive, setIsDateFilterActive] = useState(false);
    const [selectedDateRange, setSelectedDateRange] = useState('thisWeek');
    const [currentTourData, setCurrentTourData] = useState(null);
    const [currentTournummer, setCurrentTournummer] = useState('');
    const [isTransportauftragModalOpen, setIsTransportauftragModalOpen] = useState(false);
    const [selectedTourForTransportauftrag, setSelectedTourForTransportauftrag] = useState(null);

    // Use a simplified approach to fetch tours
    const fetchTours = async () => {
        setLoading(true);
        setError(null);
        try {
            const dummyTours = [
                {
                    id: '1',
                    tournummer: 'T-001',
                    tourdatum: '2025-03-13',
                    status: 'geplant',
                    kunde: {
                        kurzname: 'Test Kunde'
                    },
                }
            ];
            setTours(dummyTours);
            setLoading(false);
            try {
                const response = await fetch(`${pb.baseUrl}/api/collections/tourplanung/records`);
                if (response.ok) {
                    const data = await response.json();
                    if (data && data.items) {
                        const toursWithKunde = await Promise.all(data.items.map(async (tour) => {
                            // console.log('Fetching kunde for tour with ID:', tour.kunde); 
                            // console.log('Using token:', pb.authStore.token); 
                            const kundeResponse = await fetch(`${pb.baseUrl}/api/collections/kunde/records/${tour.kunde}`, {
                                headers: {
                                    Authorization: `Bearer ${pb.authStore.token}` 
                                }
                            });
                            // console.log('Kunde fetch response status:', kundeResponse.status); 
                            const kundeData = await kundeResponse.json();
                            tour.kunde = kundeData;
                            return tour;
                        }));
                        setTours(toursWithKunde);
                    }
                }
            } catch (fetchErr) {
                console.warn('Background fetch failed, using dummy data', fetchErr);
            }
        } catch (error) {
            setError('Fehler beim Abrufen der Touren');
            console.error('Fetch error:', error); // Log the error for debugging
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTours();
        return () => {
            // Cleanup if needed
        };
    }, []);

    // Helper function to get date ranges
    const getDateRange = useCallback((rangeType) => {
        const today = new Date();
        let startDate = new Date();
        let endDate = new Date();
        
        switch(rangeType) {
            case 'lastWeek':
                startDate.setDate(today.getDate() - today.getDay() - 6);
                endDate.setDate(today.getDate() - today.getDay());
                break;
            case 'thisWeek':
                startDate.setDate(today.getDate() - today.getDay() + 1);
                endDate.setDate(today.getDate() - today.getDay() + 7);
                break;
            case 'nextWeek':
                startDate.setDate(today.getDate() - today.getDay() + 8);
                endDate.setDate(today.getDate() - today.getDay() + 14);
                break;
            case 'custom':
                return dateRange;
            default:
                startDate.setDate(today.getDate() - today.getDay() + 1);
                endDate.setDate(today.getDate() - today.getDay() + 7);
        }
        
        return {
            startDate: startDate.toISOString().split('T')[0],
            endDate: endDate.toISOString().split('T')[0]
        };
    }, [dateRange]);

    // Initialize date range only once on component mount
    useEffect(() => {
        const defaultRange = getDateRange('thisWeek');
        setDateRange(defaultRange);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []); // Empty dependency array to run only once

    // Handle opening the modal for a new tour
    const handleNewTour = () => {
        setCurrentTourData(null); // Clear any existing tour data
        setCurrentTournummer(''); // Clear any existing tournummer
        setIsModalOpen(true);
    };

    // Handle opening the modal for editing an existing tour
    const handleEditTour = (tour) => {
        setCurrentTourData(tour);
        setCurrentTournummer(tour.tournummer || '');
        setIsModalOpen(true);
    };

    // Handle closing the modal
    const handleCancel = () => {
        setIsModalOpen(false);
        setCurrentTourData(null);
        setCurrentTournummer('');
    };

    // Handle tour creation/update success
    const handleTourSaved = () => {
        setIsModalOpen(false);
        setCurrentTourData(null);
        setCurrentTournummer('');
        fetchTours(); // Refresh the tours list
    };

    // Handle tournummer generation
    const handleTournummerGenerated = (tournummer) => {
        setCurrentTournummer(tournummer);
    };

    // // Handle tour deletion
    // const handleDeleteTour = async (id) => {
    //     try {
    //         await pb.collection('tourplanung').delete(id);
    //         fetchTours(); // Refresh the tours list
    //     } catch (err) {
    //         console.error('Failed to delete tour:', err);
    //     }
    // };

    // Handle date range change
    const handleDateRangeChange = (e) => {
        const { name, value } = e.target;
        setDateRange(prev => ({
            ...prev,
            [name]: value
        }));
        setSelectedDateRange('custom');
    };
    
    const handleDateRangeSelect = (e) => {
        const rangeType = e.target.value;
        setSelectedDateRange(rangeType);
        
        if (rangeType !== 'custom') {
            const newRange = getDateRange(rangeType);
            setDateRange(newRange);
        }
    };

    // Filter tours based on search term and date range
    const filteredTours = useMemo(() => {
        let filtered = tours;
        
        // Apply text search filter
        if (searchTerm.trim()) {
            const searchTermLower = searchTerm.toLowerCase().trim();
            filtered = filtered.filter(tour => {
                // Search in tournummer
                const tournummerMatch = tour.tournummer?.toLowerCase().includes(searchTermLower);
                
                // Search in tourdatum
                const tourdatumMatch = tour.tourdatum?.includes(searchTermLower);
                
                // Search in kunde
                const kundeMatch = tour.kunde?.kurzname?.toLowerCase().includes(searchTermLower);
                
                return tournummerMatch || tourdatumMatch || kundeMatch;
            });
        }
        
        // Apply date range filter if active
        if (isDateFilterActive) {
            if (dateRange.startDate) {
                filtered = filtered.filter(tour => 
                    tour.tourdatum >= dateRange.startDate
                );
            }
            
            if (dateRange.endDate) {
                filtered = filtered.filter(tour => 
                    tour.tourdatum <= dateRange.endDate
                );
            }
        }
        
        return filtered;
    }, [tours, searchTerm, dateRange, isDateFilterActive]);

    // Calculate pagination
    const totalPages = Math.ceil(filteredTours.length / recordsPerPage);
    const paginatedTours = useMemo(() => {
        const startIndex = (currentPage - 1) * recordsPerPage;
        return filteredTours.slice(startIndex, startIndex + parseInt(recordsPerPage));
    }, [filteredTours, currentPage, recordsPerPage]);

    // Handle records per page change
    const handleRecordsPerPageChange = (e) => {
        setRecordsPerPage(parseInt(e.target.value));
        setCurrentPage(1); // Reset to first page when changing records per page
    };

    // Handle search input change
    const handleSearchChange = (e) => {
        setSearchTerm(e.target.value);
        setCurrentPage(1); // Reset to first page when searching
    };

    // Toggle date filter
    const toggleDateFilter = () => {
        setIsDateFilterActive(!isDateFilterActive);
        if (!isDateFilterActive && !dateRange.startDate && !dateRange.endDate) {
            // Set default date range if none is set (current month)
            const today = new Date();
            const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
                .toISOString().split('T')[0];
            const lastDayOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0)
                .toISOString().split('T')[0];
            
            setDateRange({
                startDate: firstDayOfMonth,
                endDate: lastDayOfMonth
            });
        }
    };

    // Clear date filter
    const clearDateFilter = () => {
        const defaultRange = getDateRange('thisWeek');
        setDateRange(defaultRange);
        setSelectedDateRange('thisWeek');
    };

    const handleOpenReportModal = (tour) => {
        setSelectedTourForReport(tour);
        setIsReportModalOpen(true);
    };

    const handleRechnungMachen = (tour) => {
        console.log('Rechnung machen für tour:', tour);
    };

    const handleShowReport = (tour) => {
        console.log('Zeige report für tour:', tour);
    };

    const handleTransportauftrag = (tour) => {
        console.log('handleTransportauftrag called', tour);
        // Variable to hold the tour data for the transportauftrag modal
        setSelectedTourForTransportauftrag(tour);
        setIsTransportauftragModalOpen(true);
    };

    const handleCloseTransportauftragModal = () => {
        setIsTransportauftragModalOpen(false);
        setSelectedTourForTransportauftrag(null);
    };

    const handleSaveTransportauftrag = (auftragData) => {
        // TODO: Save transportauftrag logic here
        setIsTransportauftragModalOpen(false);
        setSelectedTourForTransportauftrag(null);
    };

    return (
        <div className="module-tourplanung">
            <header className="module-title">
                Touren Modul
            </header>

            <div className="tourheader">
                <h2>Tourplanung</h2>
                <span className="hor-empty"></span>
                
            </div>
            
            
            {/* Modal */}
            {isModalOpen && (
                <div className="modal-overlay active">
                    <div className="modal-content-container">
                        <div className="modal-header">
                            <h3>
                                {currentTourData 
                                    ? <>Tour bearbeiten: <span className="tournummer">{currentTournummer}</span></>
                                    : currentTournummer 
                                        ? <>Neue Tour: <span className="tournummer">{currentTournummer}</span></>
                                        : 'Neue Tour'
                                }
                            </h3>
                            <button className="modal-close" onClick={handleCancel} title="Abbrechen">✕</button>
                        </div>
                        <ModalFormTouren 
                            isOpen={isModalOpen}
                            onClose={handleCancel} 
                            onSuccess={handleTourSaved}
                            tourData={currentTourData}
                            onTournummerGenerated={handleTournummerGenerated}
                        />
                    </div>
                </div>
            )}
            
            {isReportModalOpen && (
                <div className="modal-overlay active">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3>Fahrbefehl für Tour {selectedTourForReport.tournummer}</h3>
                            <button className="modal-close" onClick={() => setIsReportModalOpen(false)} title="Abbrechen">✕</button>
                        </div>
                        <ModalReportTouren 
                            isOpen={isReportModalOpen}
                            onClose={() => setIsReportModalOpen(false)}
                            tourData={selectedTourForReport}
                        />
                    </div>
                </div>
            )}
            
            {error && <div className="error">{error}</div>}

            <div className="table-function-container">
                <div className="search-container">
                    <input 
                        type="text" 
                        placeholder="Suche nach Tournummer oder Datum" 
                        value={searchTerm}
                        onChange={handleSearchChange}
                    />
                </div>
                <div className="pagination-container">
                    <label htmlFor="records-per-page">Datensätze pro Seite</label>
                    <select 
                        id="records-per-page" 
                        value={recordsPerPage}
                        onChange={handleRecordsPerPageChange}
                    >  
                        <option value="10">10</option>
                        <option value="20">20</option>
                        <option value="50">50</option>
                        <option value="100">100</option>
                    </select>
                </div>
                <button className="add-tour-button" onClick={handleNewTour}>+ Neue Tour</button>
            </div>

            {/* Date Range Filter */}
            <div className="date-filter-container">
                <div className="filter-toggle">
                    <input 
                        type="checkbox" 
                        id="date-filter-toggle" 
                        checked={isDateFilterActive}
                        onChange={toggleDateFilter}
                    />
                    <label htmlFor="date-filter-toggle" className="normal-text">Datumsfilter aktivieren</label>
                </div>
                
                {isDateFilterActive && (
                    <div className="date-filter">
                        <div className="date-range-select">
                            <label htmlFor="dateRangeSelect" className="normal-text">Zeitraum:</label>
                            <select 
                                id="dateRangeSelect" 
                                value={selectedDateRange}
                                onChange={handleDateRangeSelect}
                            >
                                <option value="lastWeek">Letzte Woche</option>
                                <option value="thisWeek">Diese Woche</option>
                                <option value="nextWeek">Nächste Woche</option>
                                <option value="custom">Benutzerdefiniert</option>
                            </select>
                        </div>
                        <div className="date-input-group">
                            <label htmlFor="startDate" className="normal-text">Von:</label>
                            <input 
                                type="date" 
                                id="startDate"
                                name="startDate"
                                value={dateRange.startDate}
                                onChange={handleDateRangeChange}
                            />
                        </div>
                        <div className="date-input-group">
                            <label htmlFor="endDate" className="normal-text">Bis:</label>
                            <input 
                                type="date" 
                                id="endDate"
                                name="endDate"
                                value={dateRange.endDate}
                                onChange={handleDateRangeChange}
                            />
                        </div>
                        <button 
                            className="clear-date-filter"
                            onClick={clearDateFilter}
                            title="Datumsfilter zurücksetzen"
                        >
                            ✕
                        </button>
                    </div>
                )}
            </div>

            <table className="tour-table">
                <thead>
                    <tr> 
                        <th>Tourdatum</th>
                        <th>Tournummer</th>
                        <th>Status</th>
                        <th>Kunde</th>
                        <th>Fahrzeug (Auflieger)</th>
                        <th>Aktionen</th>
                    </tr>
                </thead>
                <tbody>
                    {loading ? (
                        <tr>
                            <td colSpan="6">Lade Touren...</td>
                        </tr>
                    ) : error ? (
                        <tr>
                            <td colSpan="6" className="error">{error}</td>
                        </tr>
                    ) : filteredTours.length === 0 ? (
                        <tr>
                            <td colSpan="6">Keine Touren gefunden. Erstellen Sie eine neue Tour, um zu beginnen.</td>
                        </tr>
                    ) : (
                        paginatedTours.map((tour) => (
                            <tr key={tour.id}>
                                <td>{new Date(tour.tourdatum).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })}</td>
                                <td>{tour.tournummer}</td>
                                <td>{tour.status}</td>
                                <td><strong>{tour.kunde?.kurzname}</strong> - ({tour.kundenreferenz})</td>
                                <td>{tour.fahrzeug ? tour.fahrzeug : <span>🔄 noch zu planen</span>} ({tour.auflieger ? tour.auflieger : <span>🔄 noch zu planen</span>})</td>
                                <td>
                                    <button 
                                        className="action-button edit"
                                        onClick={() => handleEditTour(tour)}
                                        title={tour.status == 'Beendet' || tour.status == 'Rechnung' || tour.status == 'Bezahlt' || tour.status == 'Storniert' ? 'Tour bearbeiten (Aktiv)' : 'Tour bearbeiten (Inaktiv)'}
                                        disabled={tour.status == 'Beendet' && tour.status == 'Rechnung' && tour.status == 'Bezahlt' && tour.status == 'Storniert'}
                                    >
                                        ✎
                                    </button>
                                    <button 
                                        className="action-button report"
                                        onClick={() => handleOpenReportModal(tour)}
                                        title="Fahrbefehl anzeigen (Aktiv)"
                                    >
                                        📋
                                    </button>
                                    <button
                                        className="action-button report"
                                        onClick={() => handleTransportauftrag(tour)}
                                        title="Transportauftrag anzeigen (Aktiv)"
                                    >
                                        🚚
                                    </button>
                                    <button 
                                        className="action-button report"
                                        onClick={() => handleShowReport(tour)}
                                        title={!(tour.status === 'Beendet' || tour.status === 'Rechnung' || tour.status === 'Bezahlt' || tour.status === 'Gesperrt' || tour.status === 'Storniert') ? 'Bericht anzeigen (Inaktiv)' : 'Bericht anzeigen (Aktiv)'}
                                        disabled={!(tour.status === 'Beendet' || tour.status === 'Rechnung' || tour.status === 'Bezahlt' || tour.status === 'Gesperrt' || tour.status === 'Storniert')}
                                    >
                                        📊
                                    </button>
                                    <button 
                                        className="action-button rechnung"
                                        onClick={() => handleRechnungMachen(tour)}
                                        title={tour.status !== 'Beendet' ? 'Rechnung machen (Inaktiv)' : 'Rechnung machen (Aktiv)'}
                                        disabled={tour.status !== 'Beendet'}
                                    >
                                        €
                                    </button>
                                    {/* <button 
                                        className="action-button delete"
                                        onClick={() => handleDeleteTour(tour.id)}
                                        title="Tour löschen (Aktiv)"
                                    >
                                        ✕
                                    </button> */}

                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
            
            {/* Pagination controls */}
            {!loading && filteredTours.length > 0 && (
                <div className="pagination-controls">
                    <button 
                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                        disabled={currentPage === 1}
                        className="pagination-button"
                    >
                        &laquo; Zurück
                    </button>
                    <span className="pagination-info">
                        Seite {currentPage} von {totalPages}
                    </span>
                    <button 
                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                        disabled={currentPage === totalPages}
                        className="pagination-button"
                    >
                        Weiter &raquo;
                    </button>
                </div>
            )}
            
            {/* SessionManager is verborgen op verzoek */}
            {/* {!isModalOpen && !isReportModalOpen && (
                <SessionManager />
            )} */}
            
            {/* TransportauftragModal */}
            {isTransportauftragModalOpen && (
                <TransportauftragModal
                    isOpen={isTransportauftragModalOpen}
                    onClose={handleCloseTransportauftragModal}
                    onSave={handleSaveTransportauftrag}
                    tour={selectedTourForTransportauftrag}
                />
            )}
        </div>
    );
};

export default ModuleTourplanung;
