import { useState, useEffect, useCallback, useRef } from 'react';
import { FaPlus, FaSearch, FaCog, FaSync } from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@styles/module-styles.css';

const ModuleFuhrpark = () => {
  const [activeTab, setActiveTab] = useState('Fahrzeuge');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isColumnSettingsModalOpen, setIsColumnSettingsModalOpen] = useState(false);
  
  // Fahrzeuge and Auflieger state
  const [fahrzeuge, setFahrzeuge] = useState([]);
  const [auflieger, setAuflieger] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showInactiveRecords, setShowInactiveRecords] = useState(false);

  // Current record being edited/created
  const [currentRecord, setCurrentRecord] = useState({
    // Fahrzeug fields
    kennzeichen: '',
    FIN: '',
    hersteller: '',
    modell: '',
    baujahr: '',
    erstzulassung: '',
    kraftstoff: '',
    RTI_schuessel: '',
    versicherung: '',
    versicherungsnummer: '',
    tollcollect: false,
    tollcollect_datum: '',
    active: true,

    // Auflieger fields
    kategorie: '',
    kaeltemaschine: false
  });

  // State to track editing mode
  const [isEditing, setIsEditing] = useState(false);
  const [selectedRecordId, setSelectedRecordId] = useState(null);

  // Column visibility state (existing code)
  const [columnVisibility, setColumnVisibility] = useState(() => {
    const savedFahrzeugVisibility = localStorage.getItem('fahrzeugTableColumnVisibility');
    const savedAufliegerVisibility = localStorage.getItem('aufliegerTableColumnVisibility');
    
    return {
      fahrzeug: savedFahrzeugVisibility 
        ? JSON.parse(savedFahrzeugVisibility) 
        : {
            kennzeichen: true,
            FIN: true,
            hersteller: true,
            modell: true,
            baujahr: true,
            erstzulassung: true,
            kraftstoff: true,
            RTI_schuessel: true,
            versicherung: true,
            versicherungsnummer: true,
            tollcollect: true,
            tollcollect_datum: true,
            active: true,
            actions: true
          },
      auflieger: savedAufliegerVisibility 
        ? JSON.parse(savedAufliegerVisibility) 
        : {
            kennzeichen: true,
            FIN: true,
            kategorie: true,
            hersteller: true,
            modell: true,
            baujahr: true,
            kaeltemaschine: true,
            RTI_schluessel: true,
            versicherung: true,
            versicherungsnummer: true,
            active: true,
            actions: true
          }
    };
  });

  // Kraftstoff and Kategorie options
  const kraftstoffOptions = ['Benzin', 'Diesel', 'Elektro', 'Hybrid'];
  const aufliegerKategorieOptions = ['Kühlauflieger', 'Planenauflieger', 'Containerauflieger', 'Sonstige'];

  // Reset current record
  const resetCurrentRecord = () => {
    setCurrentRecord({
      kennzeichen: '',
      FIN: '',
      hersteller: '',
      modell: '',
      baujahr: '',
      erstzulassung: '',
      kraftstoff: '',
      RTI_schuessel: '',
      versicherung: '',
      versicherungsnummer: '',
      tollcollect: false,
      tollcollect_datum: '',
      active: true,
      kategorie: '',
      kaeltemaschine: false
    });
  };

  // Check if record with same kennzeichen exists
  const checkKennzeichenExists = async (kennzeichen, excludeId = null) => {
    try {
      const collection = activeTab === 'Fahrzeuge' ? 'fahrzeug' : 'auflieger';
      const filter = excludeId 
        ? `kennzeichen = "${kennzeichen}" && id != "${excludeId}"` 
        : `kennzeichen = "${kennzeichen}"`;
      
      const existingRecords = await pb.collection(collection).getList(1, 1, {
        filter: filter
      });
      
      return existingRecords.totalItems > 0;
    } catch (error) {
      console.error('Error checking kennzeichen:', error);
      return false;
    }
  };

  // Create or update record
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate required fields
    if (!currentRecord.kennzeichen?.trim()) {
      alert('Kennzeichen ist erforderlich');
      return;
    }

    // Check if kennzeichen already exists
    const kennzeichenExists = await checkKennzeichenExists(
      currentRecord.kennzeichen, 
      isEditing ? selectedRecordId : null
    );

    if (kennzeichenExists) {
      alert(`${activeTab === 'Fahrzeuge' ? 'Fahrzeug' : 'Auflieger'} mit diesem Kennzeichen existiert bereits`);
      return;
    }

    try {
      const collection = activeTab === 'Fahrzeuge' ? 'fahrzeug' : 'auflieger';
      
      if (isEditing) {
        // Update existing record
        await pb.collection(collection).update(selectedRecordId, currentRecord);
      } else {
        // Create new record
        await pb.collection(collection).create(currentRecord);
      }

      // Refresh records
      if (activeTab === 'Fahrzeuge') {
        await refreshRecords();
      } else {
        await refreshRecords();
      }

      // Close modal and reset form
      setIsModalOpen(false);
      resetCurrentRecord();
      setIsEditing(false);
      setSelectedRecordId(null);
    } catch (error) {
      console.error('Error saving record:', error);
      alert(`Fehler beim Speichern des ${activeTab === 'Fahrzeuge' ? 'Fahrzeugs' : 'Aufliegers'}: ` + error.message);
    }
  };

  // Open modal for creating new record
  const handleCreateNew = () => {
    resetCurrentRecord();
    setIsEditing(false);
    setSelectedRecordId(null);
    setIsModalOpen(true);
  };

  // Open modal for editing existing record
  const handleEdit = (record) => {
    setCurrentRecord(record);
    setIsEditing(true);
    setSelectedRecordId(record.id);
    setIsModalOpen(true);
  };

  // Render form for Fahrzeug/Auflieger modal
  const renderRecordModal = () => {
    const isFahrzeug = activeTab === 'Fahrzeuge';
    
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        backgroundColor: 'rgba(0,0,0,0.5)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000,
        padding: '20px',
        boxSizing: 'border-box',
      }}>
        <div style={{
          backgroundColor: '#ffffff',
          borderRadius: '8px',
          width: '600px',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '20px',
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid #8FBC8F',
            paddingBottom: '10px',
            marginBottom: '20px',
          }}>
            <h2 style={{
              color: '#2F4F4F',
              margin: 0,
              fontSize: '1.2em',
            }}>
              {isEditing 
                ? `${isFahrzeug ? 'Fahrzeug' : 'Auflieger'} bearbeiten` 
                : `Neues ${isFahrzeug ? 'Fahrzeug' : 'Auflieger'}`}
            </h2>
            <button 
              onClick={() => setIsModalOpen(false)}
              style={{
                background: 'none',
                border: 'none',
                fontSize: '1.5em',
                cursor: 'pointer',
                color: '#2F4F4F',
              }}
            >
              ×
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '15px',
            }}>
              {/* Shared Fields */}
              <div>
                <label style={labelStyle}>Kennzeichen *</label>
                <input 
                  type="text" 
                  value={currentRecord.kennzeichen} 
                  onChange={(e) => setCurrentRecord(prev => ({
                    ...prev, 
                    kennzeichen: e.target.value.toUpperCase()
                  }))}
                  style={inputStyle}
                  required 
                />
              </div>
              <div>
                <label style={labelStyle}>FIN</label>
                <input 
                  type="text" 
                  value={currentRecord.FIN} 
                  onChange={(e) => setCurrentRecord(prev => ({
                    ...prev, 
                    FIN: e.target.value
                  }))}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Hersteller</label>
                <input 
                  type="text" 
                  value={currentRecord.hersteller} 
                  onChange={(e) => setCurrentRecord(prev => ({
                    ...prev, 
                    hersteller: e.target.value
                  }))}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Modell</label>
                <input 
                  type="text" 
                  value={currentRecord.modell} 
                  onChange={(e) => setCurrentRecord(prev => ({
                    ...prev, 
                    modell: e.target.value
                  }))}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Baujahr</label>
                <input 
                  type="number" 
                  value={currentRecord.baujahr} 
                  onChange={(e) => setCurrentRecord(prev => ({
                    ...prev, 
                    baujahr: e.target.value
                  }))}
                  style={inputStyle}
                  min="1900"
                  max={new Date().getFullYear()}
                />
              </div>

              {/* Fahrzeug Specific Fields */}
              {isFahrzeug && (
                <>
                  <div>
                    <label style={labelStyle}>Erstzulassung</label>
                    <input 
                      type="date" 
                      value={currentRecord.erstzulassung} 
                      onChange={(e) => setCurrentRecord(prev => ({
                        ...prev, 
                        erstzulassung: e.target.value
                      }))}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Kraftstoff</label>
                    <select 
                      value={currentRecord.kraftstoff} 
                      onChange={(e) => setCurrentRecord(prev => ({
                        ...prev, 
                        kraftstoff: e.target.value
                      }))}
                      style={inputStyle}
                    >
                      <option value="">Auswählen</option>
                      {kraftstoffOptions.map(option => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>RTI Schlüssel</label>
                    <input 
                      type="text" 
                      value={currentRecord.RTI_schuessel} 
                      onChange={(e) => setCurrentRecord(prev => ({
                        ...prev, 
                        RTI_schuessel: e.target.value
                      }))}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Toll Collect</label>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      marginTop: '5px',
                    }}>
                      <input 
                        type="checkbox" 
                        checked={currentRecord.tollcollect} 
                        onChange={(e) => setCurrentRecord(prev => ({
                          ...prev, 
                          tollcollect: e.target.checked
                        }))}
                        style={{marginRight: '10px'}}
                      />
                      <span style={{color: '#2F4F4F'}}>Aktiviert</span>
                    </div>
                  </div>
                  {currentRecord.tollcollect && (
                    <div>
                      <label style={labelStyle}>Toll Collect Datum</label>
                      <input 
                        type="date" 
                        value={currentRecord.tollcollect_datum} 
                        onChange={(e) => setCurrentRecord(prev => ({
                          ...prev, 
                          tollcollect_datum: e.target.value
                        }))}
                        style={inputStyle}
                      />
                    </div>
                  )}
                </>
              )}

              {/* Auflieger Specific Fields */}
              {!isFahrzeug && (
                <>
                  <div>
                    <label style={labelStyle}>Kategorie</label>
                    <select 
                      value={currentRecord.kategorie} 
                      onChange={(e) => setCurrentRecord(prev => ({
                        ...prev, 
                        kategorie: e.target.value
                      }))}
                      style={inputStyle}
                    >
                      <option value="">Auswählen</option>
                      {aufliegerKategorieOptions.map(option => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Kältemaschine</label>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      marginTop: '5px',
                    }}>
                      <input 
                        type="checkbox" 
                        checked={currentRecord.kaeltemaschine} 
                        onChange={(e) => setCurrentRecord(prev => ({
                          ...prev, 
                          kaeltemaschine: e.target.checked
                        }))}
                        style={{marginRight: '10px'}}
                      />
                      <span style={{color: '#2F4F4F'}}>Vorhanden</span>
                    </div>
                  </div>
                </>
              )}

              {/* Versicherung Fields */}
              <div>
                <label style={labelStyle}>Versicherung</label>
                <input 
                  type="text" 
                  value={currentRecord.versicherung} 
                  onChange={(e) => setCurrentRecord(prev => ({
                    ...prev, 
                    versicherung: e.target.value
                  }))}
                  style={inputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Versicherungsnummer</label>
                <input 
                  type="text" 
                  value={currentRecord.versicherungsnummer} 
                  onChange={(e) => setCurrentRecord(prev => ({
                    ...prev, 
                    versicherungsnummer: e.target.value
                  }))}
                  style={inputStyle}
                />
              </div>

              {/* Active Toggle */}
              <div style={{
                gridColumn: '1 / -1',
                display: 'flex',
                alignItems: 'center',
                marginTop: '10px',
              }}>
                <input 
                  type="checkbox" 
                  checked={currentRecord.active} 
                  onChange={(e) => setCurrentRecord(prev => ({
                    ...prev, 
                    active: e.target.checked
                  }))}
                  style={{marginRight: '10px'}}
                />
                <label style={{color: '#2F4F4F'}}>
                  {isFahrzeug ? 'Fahrzeug aktiv' : 'Auflieger aktiv'}
                </label>
              </div>
            </div>

            {/* Submit Button */}
            <div style={{
              marginTop: '20px',
              display: 'flex',
              justifyContent: 'flex-end',
            }}>
              <button 
                type="submit"
                style={{
                  backgroundColor: '#4F7F6F',
                  color: '#F5F5DC',
                  border: 'none',
                  padding: '10px 20px',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '1em',
                }}
              >
                {isEditing ? 'Aktualisieren' : 'Erstellen'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  // Styling for form elements
  const labelStyle = {
    display: 'block',
    marginBottom: '5px',
    color: '#2F4F4F',
    fontSize: '0.9em',
  };

  const inputStyle = {
    width: '100%',
    padding: '8px',
    borderRadius: '4px',
    border: '1px solid #8FBC8F',
    backgroundColor: '#f9f9f9',
    color: '#2F4F4F',
    boxSizing: 'border-box',
  };

  const useRequestManager = () => {
    const activeRequests = useRef(new Set());

    const makeRequest = async (requestFn) => {
      const requestId = Symbol('request');
      activeRequests.current.add(requestId);

      try {
        const result = await requestFn();
        if (activeRequests.current.has(requestId)) {
          return result;
        }
        return null;
      } finally {
        activeRequests.current.delete(requestId);
      }
    };

    const cancelAllRequests = () => {
      activeRequests.current.clear();
    };

    useEffect(() => {
      return () => {
        cancelAllRequests();
      };
    }, []);

    return { makeRequest, cancelAllRequests };
  };

  const { makeRequest } = useRequestManager();

  const isMounted = useRef(true);

  const [isLoading, setIsLoading] = useState(false);

  const loadInitialData = useCallback(async () => {
    if (isLoading) return;

    setIsLoading(true);
    try {
      await makeRequest(async () => {
        // Load Fahrzeuge data
        const fahrzeugeRecords = await pb.collection('fahrzeug').getList(1, 50, {
          sort: 'kennzeichen',
          filter: showInactiveRecords ? '' : 'active = true'
        });
        setFahrzeuge(fahrzeugeRecords.items);

        // Load Auflieger data
        const aufliegerRecords = await pb.collection('auflieger').getList(1, 50, {
          sort: 'kennzeichen',
          filter: showInactiveRecords ? '' : 'active = true'
        });
        setAuflieger(aufliegerRecords.items);
      });
    } catch (error) {
      if (!error.message?.includes('autocancelled')) {
        console.error('Error loading initial data:', error);
        alert('Error loading initial data: ' + error.message);
      }
    } finally {
      setIsLoading(false);
    }
  }, [showInactiveRecords, makeRequest, isLoading]);

  useEffect(() => {
    console.log('Component mounted - loading initial data');
    loadInitialData();

    return () => {
      console.log('Component unmounted');
    };
  }, []); // Empty dependency array ensures this runs only once

  const refreshRecords = useCallback(async () => {
    console.log('Manual refresh triggered');
    if (isLoading) {
      console.log('Refresh skipped - already loading');
      return;
    }

    setIsLoading(true);
    try {
      await makeRequest(async () => {
        console.log('Fetching records for:', activeTab);
        // Check database connection
        await pb.collection('fahrzeug').getList(1, 1);

        // Fetch records based on active tab
        const collection = activeTab === 'Fahrzeuge' ? 'fahrzeug' : 'auflieger';
        const records = await pb.collection(collection).getList(1, 50, {
          sort: 'kennzeichen',
          filter: showInactiveRecords ? '' : 'active = true'
        });

        if (activeTab === 'Fahrzeuge') {
          setFahrzeuge(records.items);
        } else {
          setAuflieger(records.items);
        }
      });
    } catch (error) {
      console.error('Refresh error:', error);
    } finally {
      console.log('Refresh completed');
      setIsLoading(false);
    }
  }, [activeTab, showInactiveRecords, makeRequest, isLoading]);

  const handleManualRefresh = useCallback(() => {
    refreshRecords();
  }, [refreshRecords]);

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Filter records based on search term and active status
  const filterRecords = useCallback((records) => {
    return records.filter(record => {
      const matchesSearch = searchTerm === '' || 
        Object.values(record)
          .join(' ')
          .toLowerCase()
          .includes(searchTerm.toLowerCase());
      return matchesSearch;
    });
  }, [searchTerm]);

  // Display filtered records
  const displayedFahrzeuge = filterRecords(fahrzeuge);
  const displayedAuflieger = filterRecords(auflieger);

  // Toggle column visibility
  const toggleColumnVisibility = (column) => {
    const updatedVisibility = {
      ...columnVisibility[activeTab === 'Fahrzeuge' ? 'fahrzeug' : 'auflieger'],
      [column]: !columnVisibility[activeTab === 'Fahrzeuge' ? 'fahrzeug' : 'auflieger'][column]
    };

    setColumnVisibility(prev => ({
      ...prev,
      [activeTab === 'Fahrzeuge' ? 'fahrzeug' : 'auflieger']: updatedVisibility
    }));

    // Save to localStorage
    localStorage.setItem(
      activeTab === 'Fahrzeuge' ? 'fahrzeugTableColumnVisibility' : 'aufliegerTableColumnVisibility', 
      JSON.stringify(updatedVisibility)
    );
  };

  // Column settings modal
  const renderColumnSettingsModal = () => {
    const currentColumns = activeTab === 'Fahrzeuge' 
      ? Object.keys(columnVisibility.fahrzeug)
      : Object.keys(columnVisibility.auflieger);

    const currentVisibility = activeTab === 'Fahrzeuge' 
      ? columnVisibility.fahrzeug 
      : columnVisibility.auflieger;

    return (
      <div className="premium-modal-overlay">
        <div className="premium-modal-container">
          <div className="premium-modal-header">
            <h2 className="premium-modal-title">
              Spalten Einstellungen
            </h2>
            <button 
              onClick={() => setIsColumnSettingsModalOpen(false)}
              className="premium-close-button"
            >
              ×
            </button>
          </div>
          <div className="premium-modal-content">
            {currentColumns.map((column) => (
              <div 
                key={column} 
                className="premium-modal-row"
              >
                <span className="premium-modal-label">
                  {column === 'FIN' ? 'FIN' : 
                   column === 'RTI_schuessel' ? 'RTI Schlüssel' : 
                   column === 'RTI_schluessel' ? 'RTI Schlüssel' : 
                   column.charAt(0).toUpperCase() + column.slice(1).replace(/_/g, ' ')}
                </span>
                <label className="premium-switch">
                  <input
                    type="checkbox"
                    checked={currentVisibility[column]}
                    onChange={() => toggleColumnVisibility(column)}
                    style={{ opacity: 0, width: 0, height: 0 }}
                  />
                  <span className="premium-switch-slider"></span>
                </label>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // Render table for Fahrzeug
  const renderFahrzeugTable = () => {
    const visibleColumns = columnVisibility.fahrzeug;
    
    return (
      <div className="premium-table-container">
        <div className="premium-table-wrapper">
          <table className="premium-table">
            <thead>
              <tr>
                {visibleColumns.kennzeichen && <th>Kennzeichen</th>}
                {visibleColumns.FIN && <th>FIN</th>}
                {visibleColumns.hersteller && <th>Hersteller</th>}
                {visibleColumns.modell && <th>Modell</th>}
                {visibleColumns.baujahr && <th>Baujahr</th>}
                {visibleColumns.erstzulassung && <th>Erstzulassung</th>}
                {visibleColumns.kraftstoff && <th>Kraftstoff</th>}
                {visibleColumns.RTI_schuessel && <th>RTI Schlüssel</th>}
                {visibleColumns.versicherung && <th>Versicherung</th>}
                {visibleColumns.versicherungsnummer && <th>Versicherungsnummer</th>}
                {visibleColumns.tollcollect && <th>Toll Collect</th>}
                {visibleColumns.tollcollect_datum && <th>Toll Collect Datum</th>}
                {visibleColumns.active && <th>Aktiv</th>}
                {visibleColumns.actions && <th>Aktionen</th>}
              </tr>
            </thead>
            <tbody>
              {displayedFahrzeuge.length === 0 ? (
                <tr>
                  <td colSpan="15" className="premium-table-cell" style={{ textAlign: 'center' }}>
                    Keine Fahrzeuge gefunden
                  </td>
                </tr>
              ) : (
                displayedFahrzeuge.map((fahrzeug) => (
                  <tr key={fahrzeug.id} className={!fahrzeug.active ? "premium-inactive-row" : ""}>
                    {visibleColumns.kennzeichen && <td className="premium-table-cell">{fahrzeug.kennzeichen}</td>}
                    {visibleColumns.FIN && <td className="premium-table-cell">{fahrzeug.FIN}</td>}
                    {visibleColumns.hersteller && <td className="premium-table-cell">{fahrzeug.hersteller}</td>}
                    {visibleColumns.modell && <td className="premium-table-cell">{fahrzeug.modell}</td>}
                    {visibleColumns.baujahr && <td className="premium-table-cell">{fahrzeug.baujahr}</td>}
                    {visibleColumns.erstzulassung && <td className="premium-table-cell">
                      {fahrzeug.erstzulassung ? new Date(fahrzeug.erstzulassung).toLocaleDateString() : ''}
                    </td>}
                    {visibleColumns.kraftstoff && <td className="premium-table-cell">{fahrzeug.kraftstoff}</td>}
                    {visibleColumns.RTI_schuessel && <td className="premium-table-cell">{fahrzeug.RTI_schuessel}</td>}
                    {visibleColumns.versicherung && <td className="premium-table-cell">{fahrzeug.versicherung}</td>}
                    {visibleColumns.versicherungsnummer && <td className="premium-table-cell">{fahrzeug.versicherungsnummer}</td>}
                    {visibleColumns.tollcollect && <td className="premium-table-cell">{fahrzeug.tollcollect ? 'Ja' : 'Nein'}</td>}
                    {visibleColumns.tollcollect_datum && <td className="premium-table-cell">
                      {fahrzeug.tollcollect_datum ? new Date(fahrzeug.tollcollect_datum).toLocaleDateString() : ''}
                    </td>}
                    {visibleColumns.active && <td className="premium-table-cell">{fahrzeug.active ? 'Ja' : 'Nein'}</td>}
                    {visibleColumns.actions && <td className="premium-table-cell">
                      <button
                        className="premium-edit-button"
                        onClick={() => handleEdit(fahrzeug)}
                      >
                        Bearbeiten
                      </button>
                    </td>}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  // Render table for Auflieger
  const renderAufliegerTable = () => {
    const visibleColumns = columnVisibility.auflieger;
    
    return (
      <div className="premium-table-container">
        <div className="premium-table-wrapper">
          <table className="premium-table">
            <thead>
              <tr>
                {visibleColumns.kennzeichen && <th>Kennzeichen</th>}
                {visibleColumns.FIN && <th>FIN</th>}
                {visibleColumns.kategorie && <th>Kategorie</th>}
                {visibleColumns.hersteller && <th>Hersteller</th>}
                {visibleColumns.modell && <th>Modell</th>}
                {visibleColumns.baujahr && <th>Baujahr</th>}
                {visibleColumns.kaeltemaschine && <th>Kältemaschine</th>}
                {visibleColumns.RTI_schluessel && <th>RTI Schlüssel</th>}
                {visibleColumns.versicherung && <th>Versicherung</th>}
                {visibleColumns.versicherungsnummer && <th>Versicherungsnr.</th>}
                {visibleColumns.active && <th>Aktiv</th>}
                {visibleColumns.actions && <th>Aktionen</th>}
              </tr>
            </thead>
            <tbody>
              {displayedAuflieger.map((auflieger) => (
                <tr key={auflieger.id}>
                  {visibleColumns.kennzeichen && <td className="premium-table-cell">{auflieger.kennzeichen}</td>}
                  {visibleColumns.FIN && <td className="premium-table-cell">{auflieger.FIN}</td>}
                  {visibleColumns.kategorie && <td className="premium-table-cell">{auflieger.kategorie}</td>}
                  {visibleColumns.hersteller && <td className="premium-table-cell">{auflieger.hersteller}</td>}
                  {visibleColumns.modell && <td className="premium-table-cell">{auflieger.modell}</td>}
                  {visibleColumns.baujahr && <td className="premium-table-cell">{auflieger.baujahr}</td>}
                  {visibleColumns.kaeltemaschine && <td className="premium-table-cell">
                    {auflieger.kaeltemaschine ? '✓' : '✗'}
                  </td>}
                  {visibleColumns.RTI_schluessel && <td className="premium-table-cell">{auflieger.RTI_schluessel}</td>}
                  {visibleColumns.versicherung && <td className="premium-table-cell">{auflieger.versicherung}</td>}
                  {visibleColumns.versicherungsnummer && <td className="premium-table-cell">{auflieger.versicherungsnummer}</td>}
                  {visibleColumns.active && <td className="premium-table-cell">
                    {auflieger.active ? '✓' : '✗'}
                  </td>}
                  {visibleColumns.actions && <td className="premium-table-cell">
                    <button className="premium-edit-button" onClick={() => handleEdit(auflieger)}>Bearbeiten</button>
                  </td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const handleTabChange = useCallback((tab) => {
    setSearchTerm(''); // Reset search when switching tabs
    setActiveTab(tab);
    refreshRecords(); // Refresh records when switching tabs
  }, [refreshRecords]);

  return (
    <div className="premium-module-container">
      {/* User Header */}
      <div className="premium-user-header">
        Fuhrpark
      </div>

      <div className="premium-module-content">
        <h1 className="premium-module-title">
          Fuhrpark
        </h1>

        {/* Tabs and New Button Container */}
        <div className="premium-tabs-container">
          {/* Tab Buttons */}
          <div className="premium-tab-buttons">
            <button 
              className={`premium-tab-button ${activeTab === 'Fahrzeuge' ? 'premium-tab-active' : ''}`}
              onClick={() => handleTabChange('Fahrzeuge')}
            >
              Fahrzeuge
            </button>
            <button 
              className={`premium-tab-button ${activeTab === 'Auflieger' ? 'premium-tab-active' : ''}`}
              onClick={() => handleTabChange('Auflieger')}
            >
              Auflieger
            </button>
          </div>

          {/* Neu Button */}
          <button 
            className="premium-action-button"
            onClick={handleCreateNew}
          >
            <FaPlus /> Neu
          </button>
        </div>

        {/* Search and Filter Container */}
        <div className="premium-filter-container">
          <div className="premium-search-container">
            <FaSearch className="premium-search-icon" />
            <input
              type="text"
              placeholder="Suchen..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="premium-search-input"
            />
          </div>
          <div className="premium-filter-options">
            <input
              type="checkbox"
              id="showInactive"
              checked={showInactiveRecords}
              onChange={(e) => setShowInactiveRecords(e.target.checked)}
              className="premium-checkbox"
            />
            <label htmlFor="showInactive" className="premium-checkbox-label">
              Inaktive anzeigen
            </label>
            <button 
              className="premium-settings-button"
              onClick={() => setIsColumnSettingsModalOpen(true)}
            >
              <FaCog />
            </button>
            <button 
              className="premium-refresh-button"
              onClick={handleManualRefresh}
            >
              <FaSync />
            </button>
          </div>
        </div>

        {/* Tab Content */}
        <div className="premium-tab-content">
          {/* Left Column - Liste */}
          <div className="premium-content-container">
            <div className="premium-content-title">
              <h2>{activeTab === 'Fahrzeuge' ? 'Fahrzeuge' : 'Auflieger'}</h2>
            </div>
            {/* Table Content */}
            <div style={{
              flex: 1, 
              display: 'flex', 
              flexDirection: 'column', 
              overflow: 'hidden'
            }}>
              {activeTab === 'Fahrzeuge' 
                ? renderFahrzeugTable() 
                : renderAufliegerTable()}
            </div>
          </div>
        </div>

        {/* Modal for New Entry (Placeholder) */}
        {isModalOpen && renderRecordModal()}

        {/* Column Settings Modal */}
        {isColumnSettingsModalOpen && renderColumnSettingsModal()}
      </div>
    </div>
  );
};

export default ModuleFuhrpark;
