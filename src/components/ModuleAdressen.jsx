/* eslint-disable no-unused-vars */
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import '@styles/modules.css';
import '@styles/ModuleAdressen.css';
import { Settings } from 'lucide-react';
import { FaEdit, FaTrash } from 'react-icons/fa';
import pb from '@services/pocketbase';
import ModalFormAdresse from '@components/ModalFormAdresse';

const ModuleAdressen = () => {
  const user = pb.authStore.model;
  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [totalItems, setTotalItems] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentAddress, setCurrentAddress] = useState({
    kurzname: '',
    firma_pers: '',
    strasse: '',
    plz: '',
    ort: '',
    land: null,
    koordinaten: '',
    tour: false,
    active: true
  });
  const [isEditing, setIsEditing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [pagination, setPagination] = useState({
    page: 1,
    perPage: 8
  });
  const [countries, setCountries] = useState([]);
  const [isNewCountryModalOpen, setIsNewCountryModalOpen] = useState(false);
  const [newCountry, setNewCountry] = useState({ name: '', iso_code: '', beschreibung: '' });
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [showInactiveRecords, setShowInactiveRecords] = useState(false);

  // Column visibility state with local storage
  const [columnVisibility, setColumnVisibility] = useState(() => {
    const savedVisibility = localStorage.getItem('addressTableColumnVisibility');
    return savedVisibility 
      ? JSON.parse(savedVisibility) 
      : {
          kurzname: true,
          firmaPers: true,
          strasse: true,
          plz: true,
          ort: true,
          land: true,
          koordinaten: true,
          tour: true,
          active: true,
          actions: true
        };
  });

  // Save column visibility to local storage
  const saveColumnVisibility = (newVisibility) => {
    localStorage.setItem('addressTableColumnVisibility', JSON.stringify(newVisibility));
    setColumnVisibility(newVisibility);
  };

  // Render column settings in the modal
  const renderColumnSettings = () => (
    <div>
      <h3 style={{color: '#2F4F4F', marginBottom: '15px'}}>Spalten anzeigen/ausblenden</h3>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: '10px'
      }}>
        {Object.entries({
          kurzname: 'Kurzname',
          firmaPers: 'Firma/Person',
          strasse: 'Straße',
          plz: 'PLZ',
          ort: 'Ort',
          land: 'Land',
          koordinaten: 'Koordinaten',
          tour: 'Tour',
          active: 'Aktiv',
          actions: 'Aktionen'
        }).map(([key, label]) => (
          <label 
            key={key} 
            style={{
              display: 'flex', 
              alignItems: 'center', 
              color: '#2F4F4F'
            }}
          >
            <input
              type="checkbox"
              checked={columnVisibility[key]}
              onChange={() => {
                const newVisibility = {
                  ...columnVisibility,
                  [key]: !columnVisibility[key]
                };
                saveColumnVisibility(newVisibility);
              }}
              style={{marginRight: '10px'}}
            />
            {label}
          </label>
        ))}
      </div>
    </div>
  );

  // Utility function to format koordinaten
  const formatKoordinaten = (koordinaten) => {
    if (!koordinaten) return '';
    
    // Split the koordinaten into latitude and longitude
    const [lat, lon] = koordinaten.split(',').map(coord => coord.trim());
    
    // Parse and format to 6 decimal places
    const formattedLat = lat ? parseFloat(lat).toFixed(6) : '';
    const formattedLon = lon ? parseFloat(lon).toFixed(6) : '';
    
    // Combine without space
    return formattedLat && formattedLon 
      ? `${formattedLat},${formattedLon}` 
      : koordinaten;
  };

  // Check if kurzname already exists
  const checkKurznameExists = async (kurzname, excludeId = null) => {
    try {
      // Construct filter to check for existing kurzname, excluding current address if updating
      const filter = excludeId 
        ? `kurzname = "${kurzname}" && id != "${excludeId}"` 
        : `kurzname = "${kurzname}"`;
      
      const existingAddresses = await pb.collection('adresse').getList(1, 1, {
        filter: filter
      });
      
      return existingAddresses.totalItems > 0;
    } catch (error) {
      console.error('Error checking kurzname:', error);
      return false;
    }
  };

  // Fetch addresses
  const fetchAddresses = useCallback(async () => {
    try {
      // Disable auto-cancellation for this specific API call
      const adresseService = pb.collection('adresse');
      adresseService.client.autoCancellation = false;
      
      // Create a more comprehensive filter for multiple fields
      let filter = '';
      if (searchTerm) {
        filter = `kurzname ~ "${searchTerm}" || firma_pers ~ "${searchTerm}" || strasse ~ "${searchTerm}" || plz ~ "${searchTerm}" || ort ~ "${searchTerm}"`;
      }

      const records = await adresseService.getList(pagination.page, pagination.perPage, {
        sort: 'kurzname',
        expand: 'land',
        filter: filter
      });
      
      setAddresses(records.items);
      setTotalItems(records.totalItems);
    } catch (error) {
      if (!error.isAbort) {
        console.error('Error fetching addresses:', error);
        alert('Fehler beim Laden der Adressen: ' + error.message);
      }
    }
  }, [searchTerm, pagination.page, pagination.perPage]);

  useEffect(() => {
    fetchAddresses();
  }, [fetchAddresses]);

  // Fetch countries
  useEffect(() => {
    let isSubscribed = true;

    const fetchCountries = async () => {
      try {
        const records = await pb.collection('laender').getFullList({
          sort: 'name'
        });
        if (isSubscribed) {
          setCountries(records);
        }
      } catch (error) {
        if (!error.isAbort && isSubscribed) {
          console.error('Error fetching countries:', error);
          alert('Fehler beim Laden der Länder: ' + error.message);
        }
      }
    };

    fetchCountries();

    return () => {
      isSubscribed = false;
    };
  }, []);

  // Create new address
  const handleCreate = async (e) => {
    e.preventDefault();
    
    // Validate required fields
    if (!currentAddress.kurzname?.trim()) {
      alert('Kurzname ist erforderlich');
      return;
    }
    if (!currentAddress.firma_pers?.trim()) {
      alert('Firma/Person ist erforderlich');
      return;
    }
    if (!currentAddress.plz?.trim()) {
      alert('PLZ ist erforderlich');
      return;
    }

    // Check if kurzname already exists
    const kurznameExists = await checkKurznameExists(currentAddress.kurzname.trim());
    if (kurznameExists) {
      alert(`Der Kurzname "${currentAddress.kurzname.trim()}" existiert bereits. Bitte wählen Sie einen anderen.`);
      return;
    }

    // Prepare data object with default values
    const addressData = {
      kurzname: currentAddress.kurzname.trim(),
      firma_pers: currentAddress.firma_pers.trim(),
      strasse: currentAddress.strasse?.trim() || '',
      plz: currentAddress.plz.trim(),
      ort: currentAddress.ort?.trim() || '',
      land: currentAddress.land || null, // Explicitly handle null/undefined
      koordinaten: formatKoordinaten(currentAddress.koordinaten) || '', // Handle empty koordinaten
      tour: Boolean(currentAddress.tour),
      active: currentAddress.active !== false // defaults to true if not explicitly set to false
    };

    try {
      console.log('Creating address with data:', JSON.stringify(addressData, null, 2));
      
      // Validate data before submission
      const requiredFields = ['kurzname', 'firma_pers', 'plz'];
      const missingFields = requiredFields.filter(field => !addressData[field]);
      if (missingFields.length > 0) {
        throw new Error(`Fehlende erforderliche Felder: ${missingFields.join(', ')}`);
      }

      const record = await pb.collection('adresse').create(addressData);
      console.log('Created record:', JSON.stringify(record, null, 2));
      
      // Update addresses state and close modal
      setAddresses(prev => [...prev, record]);
      setIsModalOpen(false);
      
      // Reset current address
      setCurrentAddress({
        kurzname: '',
        firma_pers: '',
        strasse: '',
        plz: '',
        ort: '',
        land: null,
        koordinaten: '',
        tour: false,
        active: true
      });

      // Refresh list to get proper sorting
      await fetchAddresses();
    } catch (error) {
      console.error('Full error object:', error);
      console.error('Error creating address:', error.message);
      
      let errorMessage = 'Fehler beim Erstellen der Adresse: ';
      
      if (error.response?.data) {
        console.error('Detailed error response:', error.response.data);
        
        // Handle PocketBase validation errors
        if (error.response.data.data) {
          const fieldErrors = Object.entries(error.response.data.data)
            .map(([field, fieldError]) => `${field}: ${fieldError.message}`)
            .join('\n');
          errorMessage += `\n${fieldErrors}`;
        } else if (error.response.data.message) {
          errorMessage += error.response.data.message;
        }
      } else {
        errorMessage += error.message || 'Unbekannter Fehler';
      }
      
      alert(errorMessage);
    }
  };

  // Update existing address
  const handleUpdate = async (e) => {
    e.preventDefault();
    
    // Validate required fields
    if (!currentAddress.kurzname || !currentAddress.firma_pers || !currentAddress.plz) {
      alert('Bitte füllen Sie alle erforderlichen Felder aus.');
      return;
    }

    // Check if kurzname already exists (excluding current address)
    const kurznameExists = await checkKurznameExists(
      currentAddress.kurzname.trim(), 
      currentAddress.id
    );
    if (kurznameExists) {
      alert(`Der Kurzname "${currentAddress.kurzname.trim()}" existiert bereits. Bitte wählen Sie einen anderen.`);
      return;
    }

    try {
      // Prepare update data
      const updateData = {
        kurzname: currentAddress.kurzname.trim(),
        firma_pers: currentAddress.firma_pers.trim(),
        strasse: currentAddress.strasse?.trim() || '',
        plz: currentAddress.plz.trim(),
        ort: currentAddress.ort?.trim() || '',
        land: currentAddress.land || null, // Explicitly handle null/undefined
        koordinaten: formatKoordinaten(currentAddress.koordinaten) || '',
        tour: Boolean(currentAddress.tour),
        active: currentAddress.active !== false
      };

      console.log('Updating address with data:', JSON.stringify(updateData, null, 2));
      
      const record = await pb.collection('adresse').update(currentAddress.id, updateData);
      console.log('Updated record:', JSON.stringify(record, null, 2));
      
      // Update addresses in state
      setAddresses(prev => 
        prev.map(addr => addr.id === currentAddress.id ? record : addr)
      );
      
      // Close modal and reset
      setIsModalOpen(false);
      setCurrentAddress({
        kurzname: '',
        firma_pers: '',
        strasse: '',
        plz: '',
        ort: '',
        land: null,
        koordinaten: '',
        tour: false,
        active: true
      });

      // Refresh list
      await fetchAddresses();
    } catch (error) {
      console.error('Error updating address:', error);
      
      let errorMessage = 'Fehler beim Aktualisieren der Adresse: ';
      
      if (error.response?.data) {
        console.error('Detailed error response:', error.response.data);
        
        // Handle PocketBase validation errors
        if (error.response.data.data) {
          const fieldErrors = Object.entries(error.response.data.data)
            .map(([field, fieldError]) => `${field}: ${fieldError.message}`)
            .join('\n');
          errorMessage += `\n${fieldErrors}`;
        } else if (error.response.data.message) {
          errorMessage += error.response.data.message;
        }
      } else {
        errorMessage += error.message || 'Unbekannter Fehler';
      }
      
      alert(errorMessage);
    }
  };

  // Create new country
  const handleCreateCountry = async (e) => {
    e.preventDefault();
    
    // Validate required fields
    if (!newCountry.name || !newCountry.iso_code) {
      alert('Name und ISO-Code sind erforderlich.');
      return;
    }

    try {
      // Create the new country in the database
      const record = await pb.collection('laender').create({
        name: newCountry.name.trim(),
        iso_code: newCountry.iso_code.trim().toUpperCase(),
        beschreibung: newCountry.beschreibung?.trim() || ''
      });

      // Update the countries list
      setCountries(prev => [...prev, record]);

      // Set the newly created country as the selected land in the current address
      setCurrentAddress(prev => ({ ...prev, land: record.id }));

      // Close the new country modal
      setIsNewCountryModalOpen(false);

      // Reset the new country form
      setNewCountry({ name: '', iso_code: '', beschreibung: '' });
    } catch (error) {
      console.error('Error creating country:', error);
      alert('Fehler beim Erstellen des Landes: ' + error.message);
    }
  };

  // Delete address (set to inactive)
  const handleDelete = async (id) => {
    if (!window.confirm('Möchten Sie diese Adresse wirklich deaktivieren?')) {
      return;
    }

    try {
      // Fetch the current address to get its details
      const currentAddress = addresses.find(addr => addr.id === id);
      
      if (!currentAddress) {
        alert('Adresse nicht gefunden.');
        return;
      }

      // Update the address to set active to false
      const updatedRecord = await pb.collection('adresse').update(id, {
        ...currentAddress,
        active: false
      });

      // Update addresses in state
      setAddresses(prev => 
        prev.map(addr => addr.id === id ? { ...addr, active: false } : addr)
      );

      // Optional: Refresh the list to ensure consistency
      await fetchAddresses();

      // Optionally, reset selected address if it was the deleted one
      if (selectedAddress?.id === id) {
        setSelectedAddress(null);
      }
    } catch (error) {
      console.error('Error deactivating address:', error);
      alert('Fehler beim Deaktivieren der Adresse: ' + error.message);
    }
  };

  // Edit address
  const handleEdit = (address) => {
    setCurrentAddress({
      ...address,
      koordinaten: formatKoordinaten(address.koordinaten) // Format koordinaten
    });
    setIsEditing(true);
    setIsModalOpen(true);
  };

  // View address details
  const handleDetails = (address) => {
    alert(JSON.stringify(address, null, 2));
  };

  // Filtered addresses based on active status
  const filteredAddresses = useMemo(() => {
    return addresses.filter(address => 
      showInactiveRecords || address.active
    );
  }, [addresses, showInactiveRecords]);

  // Calculate total pages
  const totalPages = Math.ceil(totalItems / pagination.perPage);

  // Handle page change
  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setPagination({ ...pagination, page: newPage });
    }
  };

  return (
    <div style={{
      backgroundColor: '#f4f4f4',
      borderRadius: '8px',
      overflow: 'hidden',
      height: '100%',
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Header */}
      <div style={{
        backgroundColor: '#4F7F6F', 
        color: '#F5F5DC', 
        textAlign: 'center',
        padding: '5px', 
        fontWeight: 'bold',
        marginBottom: '15px',
        position: 'relative', // Ensure relative positioning
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <span id="address-header-title">Adressübersicht</span>
        <div 
          onClick={() => setIsSettingsModalOpen(true)}
          style={{
            position: 'absolute',
            right: '10px', 
            top: '50%',
            transform: 'translateY(-50%)', 
            cursor: 'pointer',
            padding: '5px', 
            borderRadius: '4px', 
            transition: 'all 0.2s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.2)';
            e.currentTarget.style.transform = 'translateY(-50%) scale(1.1)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
            e.currentTarget.style.transform = 'translateY(-50%) scale(1)';
          }}
        >
          <Settings size={24} color="#F5F5DC" />
        </div>
      </div>

      {/* Main Content */}
      <div id="adress-main-content-container" style={{
        padding: '0 20px 10px 20px', 
        flex: 1,
        display: 'flex',
        flexDirection: 'column'
      }}>
        <h1 id="adress-page-title" style={{ 
          color: '#2F4F4F', 
          marginBottom: '15px', 
          borderBottom: '2px solid #8FBC8F',
          paddingBottom: '8px', 
          fontSize: '1.25em', 
        }}>
          Adressübersicht
        </h1>

        {/* Search and Add Button */}
        <div style={{
          display: 'flex',
          alignItems: 'center', 
          justifyContent: 'space-between',
          marginBottom: '6px',
          gap: '10px' 
        }}>
          <style>{`
            .search-input::placeholder {
              color: #2F4F4F;
              opacity: 0.7;
              font-weight: 500;
            }
          `}</style>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            flex: 1, 
            position: 'relative' 
          }}>
            <input 
              type="text" 
              placeholder="Suche nach Kurzname, Firma, Straße, PLZ, Ort..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                flex: 1,
                marginRight: '10px',
                padding: '8px',
                paddingRight: '40px', // Space for clear button
                borderRadius: '4px',
                border: '1px solid #8FBC8F',
                backgroundColor: '#F0FFF0',
                color: '#2F4F4F',
                height: '50px'
              }}
              className="search-input"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                style={{
                  position: 'absolute',
                  right: '15px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#CD5C5C',
                  fontSize: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '30px',
                  height: '100%'
                }}
                title="Suche löschen"
              >
                ✕
              </button>
            )}
          </div>
          <button 
            className="new-address-button"
            onClick={() => {
              setCurrentAddress({
                kurzname: '',
                firma_pers: '',
                strasse: '',
                plz: '',
                ort: '',
                land: null,
                koordinaten: '',
                tour: false,
                active: true
              });
              setIsEditing(false);
              setIsModalOpen(true);
            }} 
            style={{
              backgroundColor: '#8FBC8F',
              color: '#2F4F4F',
              border: 'none',
              padding: '10px 15px',
              borderRadius: '4px',
              cursor: 'pointer',
              height: '50px',
              whiteSpace: 'nowrap'
            }}
          >
            + Neue Adresse
          </button>
        </div>

        {/* Adressen Table */}
        <div style={{
          backgroundColor: '#F0FFF0',
          borderRadius: '8px',
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
          overflow: 'hidden'
        }}>
          <style>{`
            .addresses-table {
              width: 100%;
              border-collapse: separate;
              border-spacing: 0;
            }
            .addresses-table th {
              background-color: #2F4F4F;
              color: #F0FFF0;
              text-align: left;
              padding: 12px 15px;
              font-weight: 600;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .addresses-table tr {
              transition: background-color 0.3s ease;
            }
            .addresses-table tr:hover {
              background-color: rgba(143, 188, 143, 0.1);
            }
            .addresses-table td {
              padding: 12px 15px;
              border-bottom: 1px solid #8FBC8F;
              vertical-align: middle;
            }
            .addresses-table tr:last-child td {
              border-bottom: none;
            }
            .inactive-address {
              color: #CD5C5C;
              opacity: 0.7;
            }
            .action-buttons {
              display: flex;
              gap: 8px;
              justify-content: flex-end;
            }
            .action-buttons button {
              width: 36px;
              height: 36px;
              display: flex;
              align-items: center;
              justify-content: center;
              border-radius: 4px;
              border: none;
              cursor: pointer;
              font-size: 1em;
              transition: all 0.3s ease;
            }
            .edit-button {
              background-color: #8FBC8F;
              color: white;
            }
            .delete-button {
              background-color: #CD5C5C;
              color: white;
            }
            .edit-button:hover {
              background-color: #2F4F4F;
              transform: scale(1.05);
            }
            .delete-button:hover {
              background-color: #8B0000;
              transform: scale(1.05);
            }
          `}</style>
          <table className="addresses-table">
            <thead>
              <tr>
                <th>Kurzname</th>
                <th>Firma/Person</th>
                <th>Straße</th>
                <th>PLZ</th>
                <th>Ort</th>
                <th>Land</th>
                <th>Aktionen</th>
              </tr>
            </thead>
            <tbody>
              {filteredAddresses.map((address) => (
                <tr 
                  key={address.id}
                  className={!address.active ? 'inactive-address' : ''}
                  style={{
                    backgroundColor: selectedAddress?.id === address.id 
                      ? 'rgba(143, 188, 143, 0.2)' 
                      : 'transparent'
                  }}
                  onClick={() => setSelectedAddress(address)}
                >
                  <td>{address.kurzname}</td>
                  <td>{address.firma_pers}</td>
                  <td>{address.strasse}</td>
                  <td>{address.plz}</td>
                  <td>{address.ort}</td>
                  <td>{address.expand?.land?.name || 'N/A'}</td>
                  <td>
                    <div className="action-buttons">
                      <button 
                        className="edit-button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCurrentAddress(address);
                          setIsEditing(true);
                          setIsModalOpen(true);
                        }}
                        title="Bearbeiten"
                      >
                        <FaEdit />
                      </button>
                      <button 
                        className="delete-button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(address.id);
                        }}
                        title="Deaktivieren"
                      >
                        <FaTrash />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredAddresses.length === 0 && (
            <div style={{
              textAlign: 'center', 
              padding: '20px', 
              color: '#2F4F4F',
              fontStyle: 'italic'
            }}>
              Keine Adressen gefunden
            </div>
          )}
          <div style={{display: 'flex', justifyContent: 'flex-end', padding: '10px'}}>
            <button 
              onClick={() => handlePageChange(pagination.page - 1)}
              disabled={pagination.page === 1}
              style={{
                backgroundColor: '#8FBC8F',
                color: '#2F4F4F',
                border: 'none',
                padding: '10px 15px',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Vorherige Seite
            </button>
            <span style={{padding: '10px', fontSize: '1.2em'}}>{pagination.page} von {totalPages}</span>
            <button 
              onClick={() => handlePageChange(pagination.page + 1)}
              disabled={pagination.page === totalPages}
              style={{
                backgroundColor: '#8FBC8F',
                color: '#2F4F4F',
                border: 'none',
                padding: '10px 15px',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Nächste Seite
            </button>
          </div>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <ModalFormAdresse
          isOpen={isModalOpen}
          onClose={() => {
            console.log('Closing modal from ModuleAdressen');
            setIsModalOpen(false);
            setCurrentAddress({
              kurzname: '',
              firma_pers: '',
              strasse: '',
              plz: '',
              ort: '',
              land: null,
              koordinaten: '',
              tour: false,
              active: true
            });
          }}
          initialData={isEditing ? currentAddress : {}}
          laender={countries}
          onSuccess={(result) => {
            console.log('Address saved successfully', result);
            setIsModalOpen(false);
            fetchAddresses(); // Refresh the address list
          }}
        />
      )}
      
      {/* New Country Modal */}
      {isNewCountryModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '8px',
            padding: '20px',
            width: '400px',
            border: '1px solid #8FBC8F'
          }}>
            <h2 style={{
              color: '#2F4F4F',
              marginBottom: '15px',
              borderBottom: '1px solid #8FBC8F',
              paddingBottom: '10px'
            }}>Neues Land hinzufügen</h2>
            
            <form onSubmit={handleCreateCountry}>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '5px', 
                  color: '#2F4F4F' 
                }}>Name *</label>
                <input
                  type="text"
                  value={newCountry.name}
                  onChange={(e) => setNewCountry(prev => ({ ...prev, name: e.target.value }))}
                  required
                  className="modal-input"
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '4px',
                    border: '1px solid #8FBC8F',
                    backgroundColor: '#F0FFF0',
                    color: '#2F4F4F',
                    height: '50px'
                  }}
                />
              </div>
              
              <div style={{ marginBottom: '15px' }}>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '5px', 
                  color: '#2F4F4F' 
                }}>ISO-Code *</label>
                <input
                  type="text"
                  value={newCountry.iso_code}
                  onChange={(e) => setNewCountry(prev => ({ ...prev, iso_code: e.target.value }))}
                  required
                  maxLength="2"
                  pattern="[A-Z]{2}"
                  className="modal-input"
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '4px',
                    border: '1px solid #8FBC8F',
                    backgroundColor: '#F0FFF0',
                    color: '#2F4F4F',
                    height: '50px',
                    appearance: 'none', // Remove default browser styling
                    WebkitAppearance: 'none',
                    MozAppearance: 'none',
                    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath d='M1 4l5 5 5-5' fill='none' stroke='%232F4F4F' stroke-width='2'/%3E%3C/svg%3E")`,
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: 'right 10px center'
                  }}
                />
              </div>
              
              <div style={{ marginBottom: '15px' }}>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '5px', 
                  color: '#2F4F4F' 
                }}>Beschreibung</label>
                <textarea
                  value={newCountry.beschreibung}
                  onChange={(e) => setNewCountry(prev => ({ ...prev, beschreibung: e.target.value }))}
                  className="modal-input"
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '4px',
                    border: '1px solid #8FBC8F',
                    backgroundColor: '#F0FFF0',
                    color: '#2F4F4F',
                    minHeight: '100px',
                    resize: 'vertical'
                  }}
                />
              </div>
              
              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button
                  type="button"
                  onClick={() => setIsNewCountryModalOpen(false)}
                  style={{
                    flex: 1,
                    backgroundColor: '#CD5C5C',
                    color: '#F5F5DC',
                    border: 'none',
                    padding: '10px 15px',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  style={{
                    flex: 1,
                    backgroundColor: '#8FBC8F',
                    color: '#2F4F4F',
                    border: 'none',
                    padding: '10px 15px',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                >
                  Speichern
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* Settings Modal */}
      {isSettingsModalOpen && (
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
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: '#F5F5DC',
            padding: '20px',
            borderRadius: '8px',
            width: '500px',
            maxHeight: '80vh',
            overflowY: 'auto'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '1px solid #8FBC8F',
              paddingBottom: '10px',
              marginBottom: '15px'
            }}>
              <h2 style={{
                color: '#2F4F4F',
                margin: 0
              }}>Adresseinstellungen</h2>
              <button
                onClick={() => setIsSettingsModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.5em',
                  cursor: 'pointer',
                  color: '#CD5C5C'
                }}
              >
                ✕
              </button>
            </div>
            
            {/* Settings Content */}
            <div>
              {/* Add your settings options here */}
              <p style={{color: '#2F4F4F'}}>Hier können Sie Einstellungen für die Adressübersicht konfigurieren.</p>
              
              {/* Example settings */}
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px'
              }}>
                <label style={{color: '#2F4F4F'}}>
                  <input type="checkbox" /> Standardsortierung
                </label>
                <label style={{color: '#2F4F4F'}}>
                  <input 
                    type="checkbox" 
                    checked={showInactiveRecords}
                    onChange={(e) => setShowInactiveRecords(e.target.checked)}
                  /> Inaktive Adressen anzeigen
                </label>
              </div>

              {/* Column visibility settings */}
              {renderColumnSettings()}
            </div>
            
            <div style={{
              marginTop: '20px',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '10px'
            }}>
              <button
                onClick={() => setIsSettingsModalOpen(false)}
                style={{
                  backgroundColor: '#CD5C5C',
                  color: '#F5F5DC',
                  border: 'none',
                  padding: '10px 15px',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                Abbrechen
              </button>
              <button
                onClick={() => {
                  // Save settings logic
                  setIsSettingsModalOpen(false);
                }}
                style={{
                  backgroundColor: '#8FBC8F',
                  color: '#2F4F4F',
                  border: 'none',
                  padding: '10px 15px',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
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

export default ModuleAdressen;
