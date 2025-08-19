import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import pb from '@services/pocketbase';
import { FaPlus, FaFileInvoice } from 'react-icons/fa';
import '@components/Rechnung/ModuleRechnungen.css';
import ModalFormRechnung from '@components/Rechnung/ModalFormRechnung';
import ModalReportRechnung from '@components/Rechnung/ModalReportRechnung';

const ModuleRechnungen = () => {
    const [rechnungen, setRechnungen] = useState([]);
    const [expandedRechnungen, setExpandedRechnungen] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);
    const [selectedRechnung, setSelectedRechnung] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
    const [statusFilter, setStatusFilter] = useState('Alle'); // Default to 'Alle' to show all records
    const [dateFilterOption, setDateFilterOption] = useState('all'); // Default to 'all'
    const isMounted = useRef(true);
    const abortController = useRef(new AbortController());

    // Status options for the dropdown
    const statusOptions = ['Alle', 'Offen', 'Bezahlt', 'Storniert', 'Überfällig'];
    
    // Function to set date range based on selected option
    const setDateRangeFromOption = (option) => {
        const today = new Date();
        let startDate = '';
        let endDate = today.toISOString().split('T')[0]; // Today as YYYY-MM-DD
        
        // Helper function to format date as YYYY-MM-DD
        const formatDate = (date) => date.toISOString().split('T')[0];
        
        switch (option) {
            case 'week': {
                // Calculate start of current week (Monday)
                const startOfWeek = new Date(today);
                // Get the current day of the week (0 = Sunday, 1 = Monday, etc.)
                const dayOfWeek = today.getDay();
                // Calculate how many days to subtract to get to Monday
                // If today is Sunday (0), subtract 6 days to get to previous Monday
                // Otherwise subtract (dayOfWeek - 1) days
                const daysToSubtract = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
                // Set the date to Monday
                startOfWeek.setDate(today.getDate() - daysToSubtract);
                // Reset time to 00:00:00
                startOfWeek.setHours(0, 0, 0, 0);
                // Format as YYYY-MM-DD
                startDate = formatDate(startOfWeek);
                break;
            }
            case 'month': {
                // Start of current month
                const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
                startDate = formatDate(startOfMonth);
                break;
            }
            case 'year': {
                // Start of current year
                const startOfYear = new Date(today.getFullYear(), 0, 1);
                startDate = formatDate(startOfYear);
                break;
            }
            case 'custom': {
                // Keep the current custom range if it exists
                startDate = dateRange.startDate || '';
                endDate = dateRange.endDate || '';
                break;
            }
            default: // 'all'
                startDate = '';
                endDate = '';
                break;
        }
        
        //console.log(`Setting date range for option '${option}':`, { startDate, endDate });
        setDateRange({ startDate, endDate });
        setDateFilterOption(option);
    };
    
    // Handle date filter option change
    const handleDateFilterOptionChange = (e) => {
        const option = e.target.value;
        setDateRangeFromOption(option);
    };
    
    // Handle status filter change
    const handleStatusFilterChange = (e) => {
        setStatusFilter(e.target.value);
    };

    // Simplify the fetchRechnungen function to use a direct API call
    const fetchRechnungen = useCallback(async () => {
        if (!isMounted.current) return;
        
        try {
            // Abort any pending requests
            abortController.current.abort();
            abortController.current = new AbortController();

            setLoading(true);
            setError(null);

            // Verify authentication status
            console.log('Auth status:', pb.authStore.isValid, 'Token:', pb.authStore.token);

            // Create a new instance of the collection for this specific API call
            const recordService = pb.collection('rechnung');
            // Disable auto-cancellation for this specific request
            recordService.client.autoCancellation = false;

            // Fetch records with expanded customer data
            const response = await recordService.getList(1, 50, {
                expand: 'kundennummer'
            });

            console.log('API Response:', {
                status: response?.status,
                items: response?.items?.length,
                firstItem: response?.items?.[0]
            });

            if (!isMounted.current) return;

            if (response?.items?.length > 0) {
                console.log('Setting rechnungen state with items:', response.items);
                setRechnungen(response.items);
            } else {
                console.warn('No records found in API response');
                setRechnungen([]);
            }

            setLoading(false);
        } catch (err) {
            console.error('Error fetching records:', err);

            if (isMounted.current) {
                setError(err.message);
                setLoading(false);
            }
        }
    }, []);

    const handleOpenModal = async (rechnung = null) => {
        // console.log('Opening modal with rechnung:', rechnung);
        
        if (rechnung && rechnung.id) {
            // We're editing an existing invoice - fetch the complete data
            try {
                // console.log('Fetching complete data for rechnung ID:', rechnung.id);
                setLoading(true);
                
                // Create a new instance of the collection for this specific API call
                const recordService = pb.collection('rechnung');
                // Disable auto-cancellation for this specific request
                recordService.client.autoCancellation = false;
                
                const record = await recordService.getOne(rechnung.id, {
                    expand: 'kundennummer'
                });
                
                // console.log('Fetched complete rechnung data:', record);
                setSelectedRechnung(record);
                setLoading(false);
            } catch (error) {
                console.error('Error fetching complete rechnung data:', error);
                // Fall back to using the data we already have
                setSelectedRechnung(rechnung);
                setLoading(false);
            }
        } else {
            // We're creating a new invoice
            setSelectedRechnung(null);
        }
        
        setIsModalOpen(true);
    };

    const handleCloseModal = useCallback((refreshData = false) => {
        // console.log('Closing modal...');
        setIsModalOpen(false);
        setSelectedRechnung(null);
        
        if (refreshData) {
            // console.log('Refreshing data after form submission...');
            fetchRechnungen();
        }
        
        // console.log('Modal closed and data refreshed');
    }, [fetchRechnungen]);

    const handleOpenReportModal = useCallback((rechnung) => {
        // console.log('Opening report modal for rechnung:', rechnung);
        setSelectedRechnung(rechnung);
        setIsReportModalOpen(true);
    }, []);

    const handleCloseReportModal = useCallback(() => {
        // console.log('Closing report modal...');
        setIsReportModalOpen(false);
        setSelectedRechnung(null);
    }, []);

    const handleSearchChange = (e) => {
        setSearchTerm(e.target.value);
    };

    const handleDateRangeChange = (e) => {
        const { name, value } = e.target;
        setDateRange(prev => ({ ...prev, [name]: value }));
    };

    // Add a separate effect to expand customer data after fetching
    useEffect(() => {
        const expandCustomerData = async () => {
            if (rechnungen.length > 0 && isMounted.current) {
                console.log('Starting customer data expansion for', rechnungen.length, 'records');
                try {
                    // Get all unique customer IDs
                    const customerIds = [...new Set(rechnungen
                        .filter(r => r.kundennummer)
                        .map(r => r.kundennummer))];
                    
                    console.log('Found customer IDs:', customerIds);
                    
                    if (customerIds.length === 0) {
                        console.log('No customer IDs found in records');
                        setExpandedRechnungen([...rechnungen]);
                        return;
                    }
                    
                    // Fetch customer data
                    const customerService = pb.collection('kunde');
                    customerService.client.autoCancellation = false;
                    
                    const customerData = await customerService.getList(1, 100, {
                        filter: `id ?~ "${customerIds.join('|')}"`
                    });
                    
                    console.log(`Fetched ${customerData.items.length} customers`);
                    
                    // Create a map of customer ID to customer data
                    const customerMap = {};
                    customerData.items.forEach(customer => {
                        customerMap[customer.id] = customer;
                    });
                    
                    // Expand the records with customer data
                    const expanded = rechnungen.map(rechnung => {
                        if (rechnung.kundennummer && customerMap[rechnung.kundennummer]) {
                            return {
                                ...rechnung,
                                expand: {
                                    ...rechnung.expand,
                                    kundennummer: customerMap[rechnung.kundennummer]
                                }
                            };
                        }
                        return rechnung;
                    });
                    
                    console.log('Expanded records with customer data:', expanded.length);
                    console.log('Sample expanded record:', expanded.length > 0 ? expanded[0] : null);
                    
                    if (isMounted.current) {
                        console.log('Setting expanded rechnungen state');
                        setExpandedRechnungen(expanded);
                    }
                } catch (err) {
                    console.error('Error expanding customer data:', err);
                    // On error, still use the original rechnungen
                    setExpandedRechnungen([...rechnungen]);
                }
            } else {
                // If no rechnungen, clear expanded state
                setExpandedRechnungen([]);
            }
        };
        
        expandCustomerData();
    }, [rechnungen]);

    const filteredRechnungen = useMemo(() => {
        // Check if expandedRechnungen is valid and not empty
        if (!expandedRechnungen || expandedRechnungen.length === 0) {
            console.log('No expandedRechnungen to filter');
            return [];
        }
        
        console.log('Filtering', expandedRechnungen.length, 'rechnungen with filters:', { 
            searchTerm, 
            dateRange, 
            statusFilter 
        });
        
        const filtered = expandedRechnungen.filter(rechnung => {
            // Skip invalid records
            if (!rechnung) return false;
            
            // Check if the record matches the search term
            const matchesSearchTerm = searchTerm === '' || 
                (rechnung.rechnungsnummer && rechnung.rechnungsnummer.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (rechnung.expand?.kundennummer?.name && 
                 rechnung.expand.kundennummer.name.toLowerCase().includes(searchTerm.toLowerCase()));
            
            // Check if the record matches the date range
            const matchesDateRange = 
                !dateRange.startDate || !dateRange.endDate ||
                (rechnung.rechnungsdatum && (() => {
                    const rechnungsdatumDate = new Date(rechnung.rechnungsdatum);
                    const rechnungsdatumFormatted = rechnungsdatumDate.toISOString().split('T')[0];
                    return rechnungsdatumFormatted >= dateRange.startDate && 
                           rechnungsdatumFormatted <= dateRange.endDate;
                })());
            
            // Check if the record matches the status filter
            const matchesStatusFilter = 
                statusFilter === 'Alle' || 
                (rechnung.status && rechnung.status === statusFilter);
            
            return matchesSearchTerm && matchesDateRange && matchesStatusFilter;
        });
        
        console.log('Filtered rechnungen:', filtered.length);
        return filtered;
    }, [expandedRechnungen, searchTerm, dateRange, statusFilter]);

    const generateNextRechnungsnummer = async () => {
        // console.log('Generating next Rechnungsnummer');
        try {
            // Ensure we're authenticated before fetching
            if (!pb.authStore.isValid) {
                const token = localStorage.getItem('token');
                if (token) {
                    // console.log('Setting auth token from localStorage before generating number');
                    try {
                        const userData = JSON.parse(localStorage.getItem('user') || '{}');
                        pb.authStore.save(token, userData.record || {});
                        // console.log('Auth token set successfully');
                    } catch (authErr) {
                        console.error('Error setting auth token:', authErr);
                    }
                }
            }
            
            const rechnungCollection = pb.collection('rechnung');
            rechnungCollection.client.autoCancellation = false;
            
            const response = await rechnungCollection.getList(1, 1, {
                sort: '-rechnungsnummer'
            });
            
            let nextNumber = 'R-25000'; // Default starting number
            
            if (response && response.items && response.items.length > 0) {
                const lastRechnung = response.items[0];
                const lastRechnungsnummer = lastRechnung.rechnungsnummer;
                
                const match = lastRechnungsnummer.match(/R-(\d+)/);
                if (match && match[1]) {
                    const numericPart = parseInt(match[1], 10);
                    nextNumber = `R-${numericPart + 1}`; // Added the hyphen here
                }     
            }
            
            // console.log('Generated next Rechnungsnummer:', nextNumber);
            return nextNumber;
        } catch (err) {
            // console.error('Error generating next Rechnungsnummer:', err);
            // Log detailed error information
            if (err.data) {
               // console.error('Detailed error data:', err.data);
            }
            throw err; 
        }
    };

    const renderModal = () => {
        if (!isModalOpen) return null;
        
        // console.log('Rendering modal component with selectedRechnung:', selectedRechnung);
        
        // Make sure we have all the necessary data before passing it to the modal
        const rechnung = selectedRechnung ? {
            ...selectedRechnung,
            // Ensure rechnungspositionen is an array
            rechnungspositionen: Array.isArray(selectedRechnung.rechnungspositionen) 
                ? selectedRechnung.rechnungspositionen 
                : []
        } : null;
        
        // console.log('Prepared rechnung data for modal:', rechnung);
        
        return (
            <ModalFormRechnung
                key={selectedRechnung ? selectedRechnung.id : 'new'}
                rechnung={rechnung}
                onClose={(refreshData) => handleCloseModal(refreshData)}
                generateNextRechnungsnummer={generateNextRechnungsnummer}
            />
        );
    };

    const renderReportModal = () => {
        if (!isReportModalOpen || !selectedRechnung) return null;
        
        return (
            <ModalReportRechnung
                rechnungData={selectedRechnung}
                onClose={handleCloseReportModal}
            />
        );
    };

    // Main initialization effect
    useEffect(() => {
        console.log('ModuleRechnungen component mounted');
        isMounted.current = true;
        
        // Initial data fetch
        fetchRechnungen();
        
        return () => {
            console.log('ModuleRechnungen component unmounting');
            isMounted.current = false;
            abortController.current.abort();
        };
    }, [fetchRechnungen]);

    // Add a debugging effect to log state changes
    useEffect(() => {
        console.log('rechnungen state updated:', {
            length: rechnungen.length,
            sample: rechnungen.length > 0 ? rechnungen[0] : null
        });
    }, [rechnungen]);

    // Add a debugging effect to log filtered results
    useEffect(() => {
        console.log('filteredRechnungen updated:', {
            length: filteredRechnungen.length,
            sample: filteredRechnungen.length > 0 ? filteredRechnungen[0] : null
        });
    }, [filteredRechnungen]);

    return (
        <div className="rechnungen-container">
            <header className="module-title">
                Rechnungsmodul
            </header>
            
            <div className="rechnungen-header">
                <div className="search-bar">
                    <input
                        type="text"
                        placeholder="Suche nach Rechnungsnummer oder Kunde"
                        value={searchTerm}
                        onChange={handleSearchChange}
                    />
                </div>
                <div className="date-range-filter">
                    <select value={dateFilterOption} onChange={handleDateFilterOptionChange}>
                        <option value="all">Alle Daten</option>
                        <option value="week">Diese Woche</option>
                        <option value="month">Dieser Monat</option>
                        <option value="year">Dieses Jahr</option>
                        <option value="custom">Benutzerdefiniert</option>
                    </select>
                    {dateFilterOption === 'custom' && (
                        <>
                            <input
                                type="date"
                                name="startDate"
                                value={dateRange.startDate}
                                onChange={handleDateRangeChange}
                            />
                            <span>bis</span>
                            <input
                                type="date"
                                name="endDate"
                                value={dateRange.endDate}
                                onChange={handleDateRangeChange}
                            />
                        </>
                    )}
                </div>
                <div className="status-filter">
                    <label>Status:</label>
                    <select value={statusFilter} onChange={handleStatusFilterChange}>
                        {statusOptions.map(option => (
                            <option key={option} value={option}>{option}</option>
                        ))}
                    </select>
                </div>
                <button 
                    className="button-refresh" 
                    onClick={(e) => {
                        e.preventDefault();
                        // console.log('Refresh button clicked');
                        fetchRechnungen();
                    }}
                    title="Daten aktualisieren"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M8 3a5 5 0 1 0 4.546 2.914.5.5 0 0 1 .908-.417A6 6 0 1 1 8 2v1z"/>
                        <path d="M8 4.466V.534a.25.25 0 0 1 .41-.192l2.36 1.966c.12.1.12.284 0 .384L8.41 4.658A.25.25 0 0 1 8 4.466z"/>
                    </svg>
                </button>
                <button 
                    className="button-new" 
                    onClick={(e) => {
                        e.preventDefault();
                        // console.log('New invoice button clicked');
                        handleOpenModal();
                    }}
                >
                    <FaPlus /> Neue Rechnung
                </button>
            </div>
            
            <table className="tour-table">
                <thead>
                    <tr>
                        <th>Rechnungsdatum</th>
                        <th>Rechnungsnummer</th>
                        <th>Kunde</th>
                        <th>Gesamtbetrag</th>
                        <th>Status</th>
                        <th>Aktionen</th>
                    </tr>
                </thead>
                <tbody>
                    {loading ? (
                        <tr>
                            <td colSpan="6">Rechnungen werden geladen...</td>
                        </tr>
                    ) : error ? (
                        <tr>
                            <td colSpan="6" className="error">{error}</td>
                        </tr>
                    ) : filteredRechnungen.length === 0 ? (
                        <tr>
                            <td colSpan="6" className="no-data-message">Keine Rechnungen gefunden. Erstellen Sie eine neue Rechnung, um zu beginnen.</td>
                        </tr>
                    ) : (
                        filteredRechnungen.map(rechnung => (
                            <tr key={rechnung.id}>
                                <td>{rechnung.rechnungsdatum ? new Date(rechnung.rechnungsdatum).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '-'}</td>
                                <td>{rechnung.rechnungsnummer || '-'}</td>
                                <td>
                                    <strong>
                                        {rechnung.expand?.kundennummer?.kurzname || 
                                         rechnung.expand?.kundennummer?.name || 
                                         rechnung.kundenname || '-'}
                                    </strong>
                                </td>
                                <td>{(typeof rechnung.total === 'number' || typeof rechnung.total === 'string') 
                                    ? parseFloat(rechnung.total).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' }) 
                                    : '-'}</td>
                                <td>{rechnung.status || '-'}</td>
                                <td>
                                    <div className="action-buttons">
                                        <button 
                                            className="action-button edit" 
                                            onClick={() => { 
                                                // console.log('Edit button clicked for rechnung:', rechnung);
                                                handleOpenModal(rechnung); 
                                            }}
                                            title="Rechnung bearbeiten"
                                        >
                                            ✎
                                        </button>
                                        <button 
                                            className="action-button print" 
                                            onClick={() => { 
                                                // console.log('Print button clicked for rechnung:', rechnung);
                                                handleOpenReportModal(rechnung); 
                                            }}
                                            title="Rechnung drucken"
                                        >
                                            <FaFileInvoice />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
            
            {renderModal()}
            {renderReportModal()}
        </div>
    );
};

export default ModuleRechnungen;