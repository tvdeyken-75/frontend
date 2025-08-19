// Import necessary React hooks and libraries
import { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom'; // Used for rendering the modal outside the normal DOM hierarchy
import pb from '@services/pocketbase'; // PocketBase client for API calls
import PropTypes from 'prop-types'; // Type checking for component props
import { FaTimes } from 'react-icons/fa'; // Icon for the close button

// Define styles for the modal and its components
const modalStyles = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100vw',
    height: '100vh',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100000
  },
  content: {
    backgroundColor: '#fff',
    padding: '30px',
    borderRadius: '8px',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
    width: '90%',
    maxWidth: '700px',
    maxHeight: '90vh',
    overflowY: 'auto',
    position: 'relative',
    zIndex: 100001
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
    paddingBottom: '15px',
    borderBottom: '1px solid #dee2e6'
  },
  closeButton: {
    background: 'none',
    border: 'none',
    fontSize: '1.5rem',
    cursor: 'pointer',
    color: '#666',
    padding: '5px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  tourList: {
    listStyle: 'none',
    padding: 0,
    margin: 0
  },
  tourItem: {
    color: '#333',
    padding: '12px 15px',
    borderBottom: '1px solid #eee',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  tourItemHover: {
    backgroundColor: '#f8f9fa'
  },
  noTours: {
    padding: '20px',
    textAlign: 'center',
    color: '#666'
  },
  loadingSpinner: {
    textAlign: 'center',
    padding: '20px',
    color: '#666'
  },
  searchBar: {
    marginBottom: '20px',
    padding: '10px',
    width: '100%',
    border: '1px solid #ddd',
    borderRadius: '4px',
    fontSize: '16px'
  }
};

/**
 * TourSelectionModal Component
 * 
 * This modal displays a list of completed tours that can be selected for invoice creation.
 * It fetches tour data from the 'tourplanung' collection and displays it in a searchable list.
 * When a tour is selected, it passes the tour data back to the parent component.
 * 
 * @param {Object} props - Component props
 * @param {Function} props.onClose - Function to close the modal
 * @param {Function} props.onSelect - Function to handle tour selection
 */
const TourSelectionModal = ({ onClose, onSelect }) => {
  // State for storing the list of tours
  const [tours, setTours] = useState([]);
  // State for tracking loading status
  const [loading, setLoading] = useState(true);
  // State for storing any error messages
  const [error, setError] = useState(null);
  // State for the search input value
  const [searchTerm, setSearchTerm] = useState('');
  // State for the DOM element where the portal will be rendered
  const [portalElement, setPortalElement] = useState(null);
  // Ref to track if the component is mounted (for avoiding state updates after unmount)
  const isMounted = useRef(true);
  // State for tracking which tour item is being hovered
  const [hoveredIndex, setHoveredIndex] = useState(null);

  // Effect for component initialization and data fetching
  useEffect(() => {
    // Set the mounted flag to true when the component mounts
    isMounted.current = true;
    
    // Find the portal root element in the DOM
    const element = document.getElementById('portal-root') || document.body;
    if (element) {
      setPortalElement(element);
    }

    /**
     * Fetches completed tours from the PocketBase API
     * Uses the 'expand' parameter to include the full customer object
     * referenced by the kunde_id field in each tour
     */
    const fetchTours = async () => {
      try {
        setLoading(true);
        setError(null);

        // Create a new instance of the collection for this specific API call
        // This helps prevent auto-cancellation issues with PocketBase
        const tourService = pb.collection('tourplanung');
        // Disable auto-cancellation for this specific request
        tourService.client.autoCancellation = false;

        // Fetch tours with status "beendet" (completed)
        // The 'expand' parameter tells PocketBase to include the full customer object
        // referenced by the kunde_id field in each tour
        const toursResponse = await tourService.getList(1, 100, {
          filter: 'status = "beendet"',
          sort: '-created', // Sort by creation date, newest first
          expand: 'kunde_id' // Expand the customer data
        });

        // Log the tour records for debugging
        console.log('Tour records:', toursResponse.items);
        
        // Log detailed information about the first tour to understand its structure
        if (toursResponse.items.length > 0) {
          console.log('First tour structure:', toursResponse.items[0]);
          console.log('Available fields in tour:', Object.keys(toursResponse.items[0]));
          
          // Log the expanded customer data if available
          if (toursResponse.items[0].expand?.kunde_id) {
            console.log('Expanded kunde_id structure:', toursResponse.items[0].expand.kunde_id);
            console.log('Available fields in kunde_id:', Object.keys(toursResponse.items[0].expand.kunde_id));
          }
        }

        // Update state only if the component is still mounted
        if (isMounted.current) {
          setTours(toursResponse.items);
          setLoading(false);
        }
      } catch (err) {
        console.error('Error fetching tours:', err);
        // Update error state only if the component is still mounted
        if (isMounted.current) {
          setError('Fehler beim Laden der Touren: ' + err.message);
          setLoading(false);
        }
      }
    };

    // Call the fetchTours function when the component mounts
    fetchTours();
    
    // Cleanup function to set the mounted flag to false when the component unmounts
    return () => {
      isMounted.current = false;
    };
  }, []); // Empty dependency array means this effect runs once on mount

  /**
   * Handles the selection of a tour
   * Logs the selected tour details and passes the tour data to the parent component
   * 
   * @param {Object} tour - The selected tour object
   */
  const handleSelectTour = (tour) => {
    // Log the selected tour details for debugging
    console.log('Selected tour details:', {
      id: tour.id,
      tournummer: tour.tournummer,
      kunde: tour.kunde, // This might be a direct customer field on the tour
      kunde_id: tour.kunde_id, // This is the ID of the customer in the kunde collection
      kundenreferenz: tour.kundenreferenz,
      tourdatum: tour.tourdatum,
      datum: tour.datum,
      date: tour.date,
      created: tour.created,
      rohertrag_dieselfloater: tour.rohertrag_dieselfloater,
      expand: tour.expand // This contains the expanded customer data
    });
    
    // Pass the selected tour to the parent component
    onSelect(tour);
    // Close the modal
    onClose();
  };

  /**
   * Handles changes to the search input
   * Updates the searchTerm state which is used for filtering tours
   * 
   * @param {Event} e - The input change event
   */
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  /**
   * Filters the tours based on the search term
   * Searches in tournummer, kunde, kundenreferenz, and expanded customer data
   */
  const filteredTours = tours.filter(tour => {
    const searchLower = searchTerm.toLowerCase();
    return (
      // Search in the tour number
      (tour.tournummer && tour.tournummer.toLowerCase().includes(searchLower)) ||
      // Search in the direct kunde field (if available)
      (tour.kunde && tour.kunde.toLowerCase().includes(searchLower)) ||
      // Search in the customer reference
      (tour.kundenreferenz && tour.kundenreferenz.toLowerCase().includes(searchLower)) ||
      // Search in the customer short name from expanded data
      (tour.expand?.kunde_id?.kurzname && tour.expand.kunde_id.kurzname.toLowerCase().includes(searchLower)) ||
      // Search in the customer full name from expanded data
      (tour.expand?.kunde_id?.name && tour.expand.kunde_id.name.toLowerCase().includes(searchLower))
    );
  });

  // If the portal element is not available, don't render anything
  if (!portalElement) return null;

  // Render the modal using createPortal to place it outside the normal DOM hierarchy
  return createPortal(
    <div style={modalStyles.overlay} onClick={onClose}>
      <div style={modalStyles.content} onClick={(e) => e.stopPropagation()}>
        <div style={modalStyles.header}>
          <h2>Tour für Rechnung auswählen</h2>
          <button style={modalStyles.closeButton} onClick={onClose}>
            <FaTimes />
          </button>
        </div>

        {/* Search input for filtering tours */}
        <input
          type="text"
          placeholder="Suche nach Tournummer, Kunde oder Datum..."
          value={searchTerm}
          onChange={handleSearchChange}
          style={modalStyles.searchBar}
        />

        {/* Conditional rendering based on loading and error states */}
        {loading ? (
          <div style={modalStyles.loadingSpinner}>Touren werden geladen...</div>
        ) : error ? (
          <div style={{ color: 'red', padding: '20px' }}>{error}</div>
        ) : filteredTours.length === 0 ? (
          <div style={modalStyles.noTours}>
            {searchTerm ? 'Keine Touren gefunden, die Ihren Suchkriterien entsprechen.' : 'Keine abgeschlossenen Touren gefunden.'}
          </div>
        ) : (
          // List of filtered tours
          <ul style={modalStyles.tourList}>
            {filteredTours.map((tour, index) => {
              return (
                <li
                  key={tour.id}
                  style={{
                    ...modalStyles.tourItem,
                    ...(hoveredIndex === index ? modalStyles.tourItemHover : {})
                  }}
                  onClick={() => handleSelectTour(tour)}
                  onMouseEnter={() => setHoveredIndex(index)}
                  onMouseLeave={() => setHoveredIndex(null)}
                >
                  <div>
                    {/* Display the tour number */}
                    <strong>{tour.tournummer || 'Keine Tournummer'}</strong>
                    <div>
                      {/* Display customer information with fallbacks:
                          1. First try to use the customer short name (kurzname) from expanded data
                          2. Then try the customer full name from expanded data
                          3. Then try the direct kunde field on the tour
                          4. Finally, use a default text if none are available */}
                      {tour.expand?.kunde_id?.kurzname || tour.expand?.kunde_id?.name || tour.kunde || 'Kein Kunde angegeben'}
                    </div>
                    {/* Display customer reference if available */}
                    {tour.kundenreferenz && (
                      <div style={{ fontSize: '0.9em', color: '#666' }}>
                        Ref: {tour.kundenreferenz}
                      </div>
                    )}
                  </div>
                  <div>
                    {/* Display the tour date (using created date as fallback) */}
                    {tour.created ? new Date(tour.created).toLocaleDateString('de-DE') : 'Kein Datum'}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {/* Cancel button */}
        <div style={{ marginTop: '20px', textAlign: 'right' }}>
          <button
            style={{
              padding: '8px 16px',
              backgroundColor: '#f0f0f0',
              border: '1px solid #ddd',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
            onClick={onClose}
          >
            Abbrechen
          </button>
        </div>
      </div>
    </div>,
    portalElement
  );
};

// Type checking for component props
TourSelectionModal.propTypes = {
  onClose: PropTypes.func.isRequired,
  onSelect: PropTypes.func.isRequired
};

export default TourSelectionModal;
