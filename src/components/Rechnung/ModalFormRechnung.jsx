import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import pb from '@services/pocketbase';
import { FaSave, FaTimes } from 'react-icons/fa';
import PropTypes from 'prop-types';
import TourSelectionModal from './TourSelectionModal';

const parseEuropeanNumber = (value) => {
  if (value === null || value === undefined || value === '') return 0;
  if (typeof value !== 'string') return value;
  return parseFloat(value.replace(/\./g, '').replace(',', '.')) || 0;
};

const formatNumberEuropean = (value) => {
  if (value === null || value === undefined || value === '') return '';
  return new Intl.NumberFormat('de-DE', { 
    minimumFractionDigits: 2, 
    maximumFractionDigits: 2 
  }).format(value);
};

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
    zIndex: 99999
  },
  content: {
    backgroundColor: '#fff',
    padding: '30px',
    borderRadius: '8px',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
    width: '90%',
    maxWidth: '800px',
    maxHeight: '90vh',
    overflowY: 'auto',
    position: 'relative',
    zIndex: 100000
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
  }
};

const ModalFormRechnung = ({ rechnung, onClose, generateNextRechnungsnummer }) => {
  const [formData, setFormData] = useState({
    rechnungsnummer: '',
    kundennummer: '',
    kundenname: '',
    kundenadresse: '',
    kundenplz: '',
    kundenstadt: '',
    kundenland: '',
    tournummer: '',
    kundenreferenz: '',
    rechnungsdatum: new Date().toISOString().split('T')[0],
    versanddatum: new Date().toISOString().split('T')[0],
    faelligkeitsdatum: '',
    zahlungsfrist: '',
    summe: 0,
    mwst: 19.00,
    total: 0,
    notiz: '',
    status: 'Offen',
    activitaet_status: '',
    rechnungsnummer_stornierte: '',
    storno: false,
    rechnungspositionen: [
      {
        leistung: '',
        leistungsdatum: new Date().toISOString().split('T')[0],
        beschreibung: '',
        gesamtbetrag: '',
        info: false,
        info_spallte: ''
      }
    ]
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const isMounted = useRef(false);
  const [kunden, setKunden] = useState([]);
  const [kundenLoading, setKundenLoading] = useState(false);
  const [zahlungsbedingungen, setZahlungsbedingungen] = useState([]);
  const [zahlungsbedingungenLoading, setZahlungsbedingungenLoading] = useState(false);
  const [isLoadingRechnungsnummer, setIsLoadingRechnungsnummer] = useState(false);
  const [portalElement, setPortalElement] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTourModalOpen, setIsTourModalOpen] = useState(false);

  // Helper function to format dates for HTML date inputs
  const formatDateForInput = (dateString) => {
    if (!dateString) return '';
    try {
      // Convert any ISO date string to YYYY-MM-DD format for date inputs
      const date = new Date(dateString);
      return date.toISOString().split('T')[0];
    } catch (error) {
      console.error('Error formatting date:', dateString, error);
      return '';
    }
  };

  // Stel isMounted in bij montage
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Check authentication on mount
  useEffect(() => {
    const checkAndSetAuth = async () => {
      try {
        console.log('Checking authentication status...');
        
        // Check if we're already authenticated
        if (pb.authStore.isValid) {
          console.log('Already authenticated with valid token');
          return;
        }
        
        // Try to get token from localStorage
        const token = localStorage.getItem('token');
        if (!token) {
          console.log('No token found in localStorage');
          return;
        }
        
        // Get user data
        const userData = JSON.parse(localStorage.getItem('user') || '{}');
        
        // Set auth data in PocketBase
        pb.authStore.save(token, userData.record || {});
        
        console.log('Authentication set from localStorage');
        
        // Verify auth by making a simple API call
        try {
          const authCheck = await fetch('http://localhost:8090/api/collections/users/auth-refresh', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          
          if (authCheck.ok) {
            console.log('Authentication verified successfully');
          } else {
            console.log('Authentication verification failed:', authCheck.status);
            // Clear invalid auth
            pb.authStore.clear();
          }
        } catch (verifyErr) {
          console.error('Error verifying authentication:', verifyErr);
        }
      } catch (err) {
        console.error('Error checking authentication:', err);
      }
    };
    
    checkAndSetAuth();
  }, []);

  // Zoek portal root bij montage
  useEffect(() => {
    const element = document.getElementById('portal-root') || document.body;
    if (element) {
      setPortalElement(element);
    }
    return () => {
      setPortalElement(null);
    };
  }, []);

  // Initialiseer formuliergegevens
  useEffect(() => {
    if (!isMounted.current) return;

    console.log('Initializing form data with rechnung:', rechnung);

    if (rechnung) {
      console.log('Rechnung data available, setting form data', {
        id: rechnung.id,
        rechnungsnummer: rechnung.rechnungsnummer,
        kundennummer: rechnung.kundennummer,
        rechnungsdatum: rechnung.rechnungsdatum,
        versanddatum: rechnung.versanddatum,
        faelligkeitsdatum: rechnung.faelligkeitsdatum,
        expand: rechnung.expand
      });
      
      // Parse any European formatted numbers to ensure proper handling
      const summe = typeof rechnung.summe === 'string' 
        ? parseEuropeanNumber(rechnung.summe) 
        : (rechnung.summe || 0);
        
      const mwst = typeof rechnung.mwst === 'string' 
        ? parseEuropeanNumber(rechnung.mwst) 
        : (rechnung.mwst || 19);
        
      const total = typeof rechnung.total === 'string' 
        ? parseEuropeanNumber(rechnung.total) 
        : (rechnung.total || 0);
      
      // Make sure to properly handle the expanded customer data
      setFormData({
        id: rechnung.id || '',
        rechnungsnummer: rechnung.rechnungsnummer || '',
        kundennummer: rechnung.kundennummer || '',
        rechnungsdatum: formatDateForInput(rechnung.rechnungsdatum),
        versanddatum: formatDateForInput(rechnung.versanddatum),
        faelligkeitsdatum: formatDateForInput(rechnung.faelligkeitsdatum),
        zahlungsfrist: rechnung.zahlungsfrist || '',
        summe: summe,
        mwst: mwst,
        total: total,
        notiz: rechnung.notiz || '',
        status: rechnung.status || 'Offen',
        rechnungsnummer_stornierte: rechnung.rechnungsnummer_stornierte || '',
        storno: rechnung.storno || false,
        rechnungspositionen: Array.isArray(rechnung.rechnungspositionen) && rechnung.rechnungspositionen.length > 0
          ? rechnung.rechnungspositionen.map(pos => ({
              ...pos,
              leistungsdatum: formatDateForInput(pos.leistungsdatum),
              gesamtbetrag: typeof pos.gesamtbetrag === 'string' 
                ? pos.gesamtbetrag 
                : formatNumberEuropean(pos.gesamtbetrag || 0)
            }))
          : [
              {
                leistung: '',
                leistungsdatum: formatDateForInput(new Date()),
                beschreibung: '',
                gesamtbetrag: '',
                info: false,
                info_spallte: ''
              }
            ]
      });
    } else {
      console.log('No rechnung data, initializing with defaults');
      const currentDate = new Date().toISOString().split('T')[0];
      setFormData(prev => ({
        ...prev,
        rechnungsdatum: currentDate,
        versanddatum: currentDate,
        rechnungspositionen: [
          {
            leistung: '',
            leistungsdatum: currentDate,
            beschreibung: '',
            gesamtbetrag: '',
            info: false,
            info_spallte: ''
          }
        ]
      }));
    }
  }, [rechnung]);

  useEffect(() => {
    if (!isMounted.current) return;

    const fetchData = async () => {
      try {
        setKundenLoading(true);
        setZahlungsbedingungenLoading(true);
        
        // Gebruik pb.collection direct, auto-cancellation is nu globaal uitgeschakeld
        const kundenCollection = pb.collection('kunde');
        const zahlungsbedingungCollection = pb.collection('zahlungsbedingung');
        
        // Schakel auto-cancellation uit voor deze specifieke verzoeken
        kundenCollection.client.autoCancellation = false;
        zahlungsbedingungCollection.client.autoCancellation = false;
        
        // Probeer eerst klanten op te halen
        try {
          const kundenRes = await kundenCollection.getList(1, 50, {
            sort: '-created'
          });
          if (isMounted.current) {
            console.log('Kunden loaded:', kundenRes);
            setKunden(kundenRes.items);
            setKundenLoading(false);
          }
        } catch (kundenErr) {
          console.error('Error fetching customers:', kundenErr);
          if (isMounted.current) {
            setKunden([]);
            setKundenLoading(false);
          }
        }

        // Haal vervolgens betalingsvoorwaarden op
        try {
          const zahlungsRes = await zahlungsbedingungCollection.getList(1, 50, {
            sort: '-created'
          });
          if (isMounted.current) {
            console.log('Zahlungsbedingungen loaded:', zahlungsRes);
            setZahlungsbedingungen(zahlungsRes.items);
            setZahlungsbedingungenLoading(false);
          }
        } catch (zahlungsErr) {
          console.error('Error fetching payment terms:', zahlungsErr);
          if (isMounted.current) {
            setZahlungsbedingungen([]);
            setZahlungsbedingungenLoading(false);
          }
        }

        // Als dit een nieuwe factuur is, genereer dan het volgende nummer
        if (!rechnung && typeof generateNextRechnungsnummer === 'function') {
          setIsLoadingRechnungsnummer(true);
          try {
            const nextNumber = await generateNextRechnungsnummer();
            if (isMounted.current) {
              setFormData(prev => ({
                ...prev,
                rechnungsnummer: nextNumber
              }));
            }
          } catch (err) {
            console.error('Error generating next Rechnungsnummer:', err);
            if (isMounted.current) {
              setError('Fehler beim Generieren der nächsten Rechnungsnummer');
            }
          } finally {
            if (isMounted.current) {
              setIsLoadingRechnungsnummer(false);
            }
          }
        }
      } catch (err) {
        console.error('Error in main try-catch:', err);
        if (isMounted.current) {
          setError('Ein Fehler ist aufgetreten beim Laden der Daten');
          setKundenLoading(false);
          setZahlungsbedingungenLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      console.log('ModalFormRechnung unmounting');
    };
  }, [rechnung, generateNextRechnungsnummer]);

  useEffect(() => {
    if (!isMounted.current) return;

    const summe = formData.rechnungspositionen.reduce(
      (total, pos) => total + parseEuropeanNumber(pos.gesamtbetrag),
      0
    );
    const total = summe * (1 + parseFloat(formData.mwst || 19) / 100);

    setFormData(prev => ({
      ...prev,
      summe: summe,
      total: total
    }));
  }, [formData.rechnungspositionen, formData.mwst]);

  /**
   * Verwerkt het indienen van het formulier voor het maken of bijwerken van een factuur
   * @param {Event} e - Het formulier indieningsgebeurtenis
   */
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (loading) {
      console.log('Already submitting, please wait...');
      return;
    }
    
    console.log('Submitting form data:', formData);
    setLoading(true);
    setIsSubmitting(true);
    setError(null);
    
    try {
      // Fetch customer data from related collections
      if (formData.kundennummer) {
        try {
          // Create new instances of collections to avoid auto-cancellation issues
          const kundeService = pb.collection('kunde');
          kundeService.client.autoCancellation = false;
          
          // Fetch kunde record
          const kundeRecord = await kundeService.getOne(formData.kundennummer, {
            expand: 'hauptadresse,hauptadresse.land'
          });
          
          console.log('Fetched kunde record:', kundeRecord);
          
          // Update formData with kunde information
          formData.kundenname = kundeRecord.betriebsname || '';
          
          // If hauptadresse exists, get address details
          if (kundeRecord.hauptadresse && kundeRecord.expand && kundeRecord.expand.hauptadresse) {
            const adresse = kundeRecord.expand.hauptadresse;
            formData.kundenadresse = adresse.strasse || '';
            formData.kundenplz = adresse.plz || '';
            formData.kundenstadt = adresse.ort || '';
            
            // If land exists, get land name
            if (adresse.land && adresse.expand && adresse.expand.land) {
              formData.kundenland = adresse.expand.land.name || 'Deutschland';
            } else {
              formData.kundenland = 'Deutschland'; // Default value
            }
          }
          
          console.log('Updated formData with kunde information:', formData);
        } catch (kundeError) {
          console.error('Error fetching kunde information:', kundeError);
          // Continue with submission even if kunde fetch fails
        }
      }
      
      // Prepare data for submission
      const dataToSubmit = {
        ...formData,
        // Convert European formatted numbers to standard format for storage
        summe: parseEuropeanNumber(formData.summe),
        mwst: parseEuropeanNumber(formData.mwst),
        total: parseEuropeanNumber(formData.total),
        // Ensure rechnungspositionen is properly formatted
        rechnungspositionen: formData.rechnungspositionen.map(pos => ({
          ...pos,
          gesamtbetrag: parseEuropeanNumber(pos.gesamtbetrag)
        }))
      };
      
      console.log('Prepared data for submission:', dataToSubmit);
      
      // Create a new instance of the collection for this specific API call
      const recordService = pb.collection('rechnung');
      // Disable auto-cancellation for this specific request
      recordService.client.autoCancellation = false;
      
      let result;
      
      if (formData.id) {
        // Update existing record
        console.log(`Updating record with ID: ${formData.id}`);
        result = await recordService.update(formData.id, dataToSubmit);
        console.log('Update successful:', result);
      } else {
        // Create new record
        console.log('Creating new record');
        result = await recordService.create(dataToSubmit);
        console.log('Creation successful:', result);
      }
      
      // Close modal and trigger data refresh
      console.log('Operation successful, closing modal and refreshing data');
      onClose(true); // Pass true to indicate successful submission and trigger refresh
      
    } catch (err) {
      console.error('Error submitting form:', err);
      // Log detailed error information
      if (err.data) {
        console.error('Detailed error data:', err.data);
      }
      setError(`Fehler beim Speichern: ${err.message}`);
    } finally {
      setLoading(false);
      setIsSubmitting(false);
    }
  };

  const handleAddPosition = () => {
    setFormData(prev => {
      const updatedPositions = [
        ...prev.rechnungspositionen,
        {
          leistung: '',
          leistungsdatum: new Date().toISOString().split('T')[0],
          beschreibung: '',
          gesamtbetrag: '',
          info: false,
          info_spallte: ''
        }
      ];
      
      // Bereken nieuwe summe op basis van alle posities
      const summe = updatedPositions.reduce(
        (total, pos) => total + parseEuropeanNumber(pos.gesamtbetrag), 
        0
      );
      
      return { 
        ...prev, 
        rechnungspositionen: updatedPositions,
        summe: summe,
        total: summe * (1 + parseFloat(prev.mwst) / 100)
      };
    });
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    const newValue = type === 'checkbox' ? checked : value;
    
    setFormData(prev => {
      const updatedData = { ...prev, [name]: newValue };
      
      // Herbereken totaal wanneer mwst verandert
      if (name === 'mwst') {
        updatedData.total = prev.summe * (1 + parseFloat(newValue) / 100);
      }
      
      // Stel versanddatum in op rechnungsdatum als rechnungsdatum verandert en versanddatum leeg is
      if (name === 'rechnungsdatum' && !prev.versanddatum) {
        updatedData.versanddatum = value;
      }
      
      // Bereken faelligkeitsdatum op basis van versanddatum en zahlungsfrist
      if (name === 'zahlungsfrist' || name === 'versanddatum') {
        if (updatedData.versanddatum && updatedData.zahlungsfrist) {
          // Zoek de geselecteerde zahlungsbedingung
          const selectedZahlungsbedingung = zahlungsbedingungen.find(z => z.id === updatedData.zahlungsfrist);
          if (selectedZahlungsbedingung) {
            // Bereken de faelligkeitsdatum door de anzahl_tagen toe te voegen aan de versanddatum
            const versandDate = new Date(updatedData.versanddatum);
            versandDate.setDate(versandDate.getDate() + selectedZahlungsbedingung.anzahl_tagen);
            updatedData.faelligkeitsdatum = versandDate.toISOString().split('T')[0];
          }
        }
      }
      
      return updatedData;
    });
  };

  const handlePositionChange = (index, field, value) => {
    if (field === 'gesamtbetrag') {
      // Sta alleen cijfers, komma's en punten toe voor decimale scheiding
      if (!/^[\d.,]*$/.test(value) && value !== '') return;
    }
    
    setFormData(prev => {
      const updatedPositions = [...prev.rechnungspositionen];
      updatedPositions[index] = {
        ...updatedPositions[index],
        [field]: value
      };
      return {
        ...prev,
        rechnungspositionen: updatedPositions
      };
    });
  };

  const handleTourSelect = (tour) => {
    console.log('Selected tour:', tour);
    
    try {
      // Log the current kunden array to verify available options
      console.log('Available customers:', kunden.map(k => ({ id: k.id, name: k.kurzname || k.name })));
      
      // Update form data with tour information
      setFormData(prev => {
        // Create a copy of the previous form data
        const updatedData = { ...prev };
        
        // Set the tour number
        updatedData.tournummer = tour.tournummer || '';
        
        // Set customer reference if available
        updatedData.kundenreferenz = tour.kundenreferenz || '';
        
        // Set customer ID from the tour
        if (tour.kunde_id) {
          console.log('Setting customer ID from tour:', tour.kunde_id);
          
          // Check if the customer exists in the kunden array
          const customerExists = kunden.some(k => k.id === tour.kunde_id);
          console.log('Customer exists in dropdown:', customerExists);
          
          if (customerExists) {
            updatedData.kundennummer = tour.kunde_id;
          } else {
            console.warn('Customer ID from tour not found in kunden array:', tour.kunde_id);
            // Try to find a customer with a matching name if ID doesn't match
            const customerByName = kunden.find(k => 
              (k.kurzname && tour.kunde && k.kurzname.toLowerCase() === tour.kunde.toLowerCase()) ||
              (k.name && tour.kunde && k.name.toLowerCase() === tour.kunde.toLowerCase())
            );
            
            if (customerByName) {
              console.log('Found customer by name:', customerByName);
              updatedData.kundennummer = customerByName.id;
            } else {
              console.warn('Could not find matching customer by name either');
            }
          }
        } else {
          console.log('No kunde_id found in tour:', tour);
        }
        
        // Determine the tour date - check multiple possible date fields
        let tourDate = null;
        
        // Log all possible date fields for debugging
        console.log('Date fields in tour:', {
          tourdatum: tour.tourdatum,
          datum: tour.datum,
          date: tour.date,
          created: tour.created,
          updated: tour.updated
        });
        
        // Try different date fields in order of preference
        if (tour.tourdatum) {
          tourDate = tour.tourdatum;
          console.log('Using tourdatum:', tourDate);
        } else if (tour.datum) {
          tourDate = tour.datum;
          console.log('Using datum:', tourDate);
        } else if (tour.date) {
          tourDate = tour.date;
          console.log('Using date:', tourDate);
        } else if (tour.created) {
          tourDate = tour.created;
          console.log('Using created date:', tourDate);
        }
        
        // Format the date for the leistungsdatum field
        let formattedDate = new Date().toISOString().split('T')[0]; // Default to today
        
        if (tourDate) {
          try {
            // Try to parse the date - handle different formats
            const dateObj = new Date(tourDate);
            if (!isNaN(dateObj.getTime())) {
              formattedDate = dateObj.toISOString().split('T')[0];
              console.log('Formatted date for leistungsdatum:', formattedDate);
            } else {
              console.log('Invalid date format, using default date');
            }
          } catch (dateErr) {
            console.error('Error formatting date:', dateErr);
          }
        }
        
        // Create a single invoice position with the tour data
        const rechnungsposition = {
          leistung: tour.tournummer || 'Transportleistung',
          leistungsdatum: formattedDate,
          beschreibung: `Tour nach Auftrag gefahren mit Referenz ${tour.kundenreferenz || ''}`,
          gesamtbetrag: tour.rohertrag_dieselfloater ? formatNumberEuropean(tour.rohertrag_dieselfloater) : '',
          info: false,
          info_spallte: ''
        };
        
        // Set the invoice positions array with the new position
        updatedData.rechnungspositionen = [rechnungsposition];
        
        // Calculate totals
        const summe = parseEuropeanNumber(rechnungsposition.gesamtbetrag);
        updatedData.summe = summe;
        updatedData.total = summe * (1 + parseFloat(updatedData.mwst || 19) / 100);
        
        console.log('Updated form data with tour information:', updatedData);
        return updatedData;
      });
      
      // Force a re-render to ensure the customer dropdown is updated
      setTimeout(() => {
        console.log('Current form data after timeout:', formData);
      }, 100);
      
      console.log('Updated form data with tour information');
    } catch (err) {
      console.error('Error importing tour data:', err);
      setError('Fehler beim Importieren der Tourdaten: ' + err.message);
    }
  };

  if (!portalElement) return null;

  return createPortal(
    <div style={modalStyles.overlay} onClick={(e) => {
      if (e.target === e.currentTarget) {
        onClose();
      }
    }}>
      <div style={modalStyles.content}>
        <div style={modalStyles.header}>
          <h2>{rechnung ? 'Rechnung bearbeiten' : 'Neue Rechnung'}</h2>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button 
              type="button" 
              style={{
                ...modalStyles.closeButton,
                backgroundColor: '#f0f0f0',
                padding: '5px 10px',
                fontSize: '0.8rem',
                display: 'flex',
                alignItems: 'center',
                gap: '5px'
              }} 
              onClick={() => setIsTourModalOpen(true)}
            >
              Tour importieren
            </button>
            <button style={modalStyles.closeButton} onClick={onClose}>
              <FaTimes />
            </button>
          </div>
        </div>
        {isTourModalOpen && (
          <TourSelectionModal
            onClose={() => setIsTourModalOpen(false)}
            onSelect={handleTourSelect}
          />
        )}
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>Rechnungsnummer</label>
              <input 
                type="text" 
                name="rechnungsnummer"
                value={formData.rechnungsnummer} 
                onChange={handleInputChange}
                disabled={true}
              />
              {isLoadingRechnungsnummer && <span className="loading-indicator">Rechnungsnummer wird generiert...</span>}
            </div>
            
            <div className="form-group">
              <label>Kunde</label>
              <select 
                name="kundennummer"
                value={formData.kundennummer} 
                onChange={handleInputChange}
                required
              >
                <option value="">-- Kunde auswählen --</option>
                {kundenLoading ? (
                  <option value="">Laden...</option>
                ) : (
                  kunden.map(kunde => (
                    <option key={kunde.id} value={kunde.id}>
                      {kunde.kurzname}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Rechnungsdatum</label>
              <input 
                type="date" 
                name="rechnungsdatum"
                value={formData.rechnungsdatum} 
                onChange={handleInputChange}
                required
              />
            </div>
            
            <div className="form-group">
              <label>Zahlungsbedingung</label>
              <select 
                name="zahlungsfrist"
                value={formData.zahlungsfrist} 
                onChange={handleInputChange}
              >
                <option value="">-- Zahlungsbedingung auswählen --</option>
                {zahlungsbedingungenLoading ? (
                  <option value="">Laden...</option>
                ) : (
                  zahlungsbedingungen.map(bedingung => (
                    <option key={bedingung.id} value={bedingung.id}>
                      {bedingung.zahlungsfrist} ({bedingung.anzahl_tagen} Tage)
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Versanddatum</label>
              <input 
                type="date" 
                name="versanddatum"
                value={formData.versanddatum} 
                onChange={handleInputChange}
              />
            </div>
            
            <div className="form-group">
              <label>Fälligkeitsdatum</label>
              <input 
                type="date" 
                name="faelligkeitsdatum"
                value={formData.faelligkeitsdatum} 
                onChange={handleInputChange}
                disabled={true}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Status</label>
              <select 
                name="status"
                value={formData.status} 
                onChange={handleInputChange}
                required
              >
                <option value="Offen">Offen</option>
                <option value="Bezahlt">Bezahlt</option>
                <option value="Storniert">Storniert</option>
              </select>
            </div>
            
            <div className="form-group">
              <label>MwSt (%)</label>
              <input 
                type="number" 
                name="mwst"
                value={formData.mwst} 
                onChange={handleInputChange}
                step="0.01"
                min="0"
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group full-width">
              <label>Notiz</label>
              <textarea 
                name="notiz"
                value={formData.notiz} 
                onChange={handleInputChange}
                rows="3"
              />
            </div>
          </div>

          <h4>Rechnungspositionen</h4>
          
          {formData.rechnungspositionen.map((position, index) => (
            <div key={index} className="position-container">
              <div className="position-header">
                <h5>Position {index + 1}</h5>
                {formData.rechnungspositionen.length > 1 && (
                  <button 
                    type="button" 
                    className="remove-position-button"
                    onClick={() => {
                      setFormData(prev => {
                        const updatedPositions = prev.rechnungspositionen.filter((_, i) => i !== index);
                        const summe = updatedPositions.reduce(
                          (total, pos) => total + parseEuropeanNumber(pos.gesamtbetrag), 
                          0
                        );
                        return {
                          ...prev,
                          rechnungspositionen: updatedPositions,
                          summe: summe,
                          total: summe * (1 + parseFloat(prev.mwst) / 100)
                        };
                      });
                    }}
                  >
                    Entfernen
                  </button>
                )}
              </div>
              
              <div className="form-row">
                <div className="form-group">
                  <label>Leistung</label>
                  <input
                    type="text"
                    placeholder="Leistung"
                    value={position.leistung}
                    onChange={(e) => handlePositionChange(index, 'leistung', e.target.value)}
                    required={!position.info}
                  />
                </div>
                
                <div className="form-group">
                  <label>Leistungsdatum</label>
                  <input
                    type="date"
                    value={position.leistungsdatum}
                    onChange={(e) => handlePositionChange(index, 'leistungsdatum', e.target.value)}
                    required={!position.info}
                  />
                </div>
              </div>
              
              <div className="form-row">
                <div className="form-group full-width">
                  <label>Beschreibung</label>
                  <textarea
                    placeholder="Beschreibung"
                    value={position.beschreibung}
                    onChange={(e) => handlePositionChange(index, 'beschreibung', e.target.value)}
                    rows="2"
                    required={!position.info}
                  />
                </div>
              </div>
              
              <div className="form-row">
                <div className="form-group">
                  <label>Gesamtbetrag (€)</label>
                  <input
                    type="text"
                    placeholder="0,00"
                    value={position.gesamtbetrag}
                    onChange={(e) => handlePositionChange(index, 'gesamtbetrag', e.target.value)}
                    required={!position.info}
                  />
                </div>
                
                <div className="form-group">
                  <label>Info</label>
                  <input
                    type="checkbox"
                    checked={position.info}
                    onChange={(e) => handlePositionChange(index, 'info', e.target.checked)}
                  />
                </div>
                
                {position.info && (
                  <div className="form-group">
                    <label>Info Spalte</label>
                    <input
                      type="text"
                      placeholder="Info Spalte"
                      value={position.info_spallte}
                      onChange={(e) => handlePositionChange(index, 'info_spallte', e.target.value)}
                      required={position.info}
                    />
                  </div>
                )}
              </div>
            </div>
          ))}
          
          <button 
            type="button" 
            className="add-position-button"
            onClick={handleAddPosition}
          >
            Position hinzufügen
          </button>
          
          <div className="summary">
            <div className="summary-row">
              <span>Summe (netto):</span>
              <span>{formatNumberEuropean(formData.summe)}</span>
            </div>
            <div className="summary-row">
              <span>MwSt ({formData.mwst}%):</span>
              <span>{formatNumberEuropean(formData.summe * formData.mwst / 100)}</span>
            </div>
            <div className="summary-row total">
              <span>Gesamtbetrag:</span>
              <span>{formatNumberEuropean(formData.total)}</span>
            </div>
          </div>

          <div className="form-actions">
            <button type="button" onClick={onClose} className="button-secondary">
              Abbrechen
            </button>
            <button type="submit" disabled={loading} className="button-primary">
              <FaSave /> {isSubmitting ? 'Speichern...' : 'Speichern'}
            </button>
          </div>
        </form>

        {error && (
          <div className="error-message">{error}</div>
        )}
      </div>
    </div>,
    portalElement
  );
};

ModalFormRechnung.propTypes = {
  rechnung: PropTypes.shape({
    id: PropTypes.string,
    rechnungsnummer: PropTypes.string,
    kundennummer: PropTypes.string,
    rechnungsdatum: PropTypes.string,
    versanddatum: PropTypes.string,
    faelligkeitsdatum: PropTypes.string,
    zahlungsfrist: PropTypes.string,
    summe: PropTypes.number,
    mwst: PropTypes.number,
    total: PropTypes.number,
    notiz: PropTypes.string,
    status: PropTypes.string,
    rechnungsnummer_stornierte: PropTypes.string,
    storno: PropTypes.bool,
    rechnungspositionen: PropTypes.array,
    expand: PropTypes.object
  }),
  onClose: PropTypes.func.isRequired,
  generateNextRechnungsnummer: PropTypes.func.isRequired
};

export default ModalFormRechnung;
