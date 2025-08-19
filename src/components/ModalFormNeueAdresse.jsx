import React, { useState } from 'react';
import PropTypes from 'prop-types';
import pb from '@lib/pocketbase';
import { FaTimes } from 'react-icons/fa';

const ModalFormNeueAdresse = ({ 
    isOpen, 
    onClose, 
    onSave, 
    laender,
    initialAddressData = {} 
}) => {
    const [addressFormData, setAddressFormData] = useState({
        kurzname: '',
        firma_pers: '',
        strasse: '',
        plz: '',
        ort: '',
        land: '',
        koordinaten: '',
        tour: false,
        active: true,
        ...initialAddressData
    });

    const [error, setError] = useState(null);

    // Handle input changes with type conversion
    const handleInputChange = (field, value) => {
        // Special handling for coordinates
        if (field === 'koordinaten') {
            // Trim and format coordinate input
            value = value.replace(/\s/g, '');
        }

        setAddressFormData(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const handleSaveAddress = async (e) => {
        e.preventDefault();
        try {
            // Validate coordinates if provided
            if (addressFormData.koordinaten) {
                const [lat, lon] = addressFormData.koordinaten.split(',').map(x => x.trim());
                if (!lat || !lon || isNaN(lat) || isNaN(lon)) {
                    setError('Koordinaten müssen im Format "Latitude,Longitude" sein (z.B. 52.520008,13.404954)');
                    return;
                }
                // Format coordinates to 6 decimal places
                const formattedLat = Number(lat).toFixed(6);
                const formattedLon = Number(lon).toFixed(6);
                addressFormData.koordinaten = `${formattedLat},${formattedLon}`;
            }

            // Call onSave prop with address data
            await onSave(addressFormData);

            // Reset form and close modal
            setError(null);
            onClose();
        } catch (err) {
            setError(`Fehler beim Speichern der Adresse: ${err.message || err.toString()}`);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="modal neue-adresse-modal">
            <div className="modal-content">
                <div className="modal-header">
                    <h2>Neue Adresse erstellen</h2>
                    <button className="close-button" onClick={onClose}>
                        <FaTimes />
                    </button>
                </div>

                <form onSubmit={handleSaveAddress}>
                    {/* Kurzname (Short Name) */}
                    <div className="form-group">
                        <label>Kurzname</label>
                        <input
                            type="text"
                            value={addressFormData.kurzname}
                            onChange={(e) => handleInputChange('kurzname', e.target.value)}
                            required
                        />
                    </div>

                    {/* Firma/Person */}
                    <div className="form-group">
                        <label>Firma/Person</label>
                        <input
                            type="text"
                            value={addressFormData.firma_pers}
                            onChange={(e) => handleInputChange('firma_pers', e.target.value)}
                            required
                        />
                    </div>

                    {/* Straße */}
                    <div className="form-group">
                        <label>Straße</label>
                        <input
                            type="text"
                            value={addressFormData.strasse}
                            onChange={(e) => handleInputChange('strasse', e.target.value)}
                            required
                        />
                    </div>

                    {/* PLZ */}
                    <div className="form-group">
                        <label>Postleitzahl</label>
                        <input
                            type="text"
                            value={addressFormData.plz}
                            onChange={(e) => handleInputChange('plz', e.target.value)}
                            required
                        />
                    </div>

                    {/* Ort */}
                    <div className="form-group">
                        <label>Ort</label>
                        <input
                            type="text"
                            value={addressFormData.ort}
                            onChange={(e) => handleInputChange('ort', e.target.value)}
                            required
                        />
                    </div>

                    {/* Land */}
                    <div className="form-group">
                        <label>Land</label>
                        <select
                            value={addressFormData.land}
                            onChange={(e) => handleInputChange('land', e.target.value)}
                            required
                        >
                            <option value="">Land auswählen</option>
                            {laender.map(land => (
                                <option key={land.id} value={land.id}>
                                    {land.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Koordinaten (Optional) */}
                    <div className="form-group">
                        <label>Koordinaten (optional)</label>
                        <input
                            type="text"
                            value={addressFormData.koordinaten}
                            onChange={(e) => handleInputChange('koordinaten', e.target.value)}
                            placeholder="Latitude,Longitude (z.B. 52.520008,13.404954)"
                            pattern="^-?\d+(\.\d+)?,-?\d+(\.\d+)?$"
                            title="Koordinaten müssen im Format 'Latitude,Longitude' eingegeben werden"
                        />
                    </div>

                    {/* Tour Checkbox */}
                    <div className="form-group checkbox-group">
                        <label>
                            <input
                                type="checkbox"
                                checked={addressFormData.tour}
                                onChange={(e) => handleInputChange('tour', e.target.checked)}
                            />
                            Für Tour verfügbar
                        </label>
                    </div>

                    {/* Active Checkbox */}
                    <div className="form-group checkbox-group">
                        <label>
                            <input
                                type="checkbox"
                                checked={addressFormData.active}
                                onChange={(e) => handleInputChange('active', e.target.checked)}
                            />
                            Aktiv
                        </label>
                    </div>

                    {/* Error Display */}
                    {error && (
                        <div className="error-message">
                            {error}
                        </div>
                    )}

                    {/* Action Buttons */}
                    <div className="modal-actions">
                        <button type="submit" className="save-button">
                            Adresse speichern
                        </button>
                        <button type="button" className="cancel-button" onClick={onClose}>
                            Abbrechen
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

ModalFormNeueAdresse.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    onSave: PropTypes.func.isRequired,
    laender: PropTypes.array.isRequired,
    initialAddressData: PropTypes.object
};

export default ModalFormNeueAdresse;
