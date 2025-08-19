import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { FaSave, FaTimes } from 'react-icons/fa';
import pb from '@services/pocketbase';

const ModalFormAdresseKunde = ({
    isOpen = false,
    onClose = () => {},
    onSuccess = () => {},
    laender = []
}) => {
    const [formData, setFormData] = useState({
        kurzname: '',
        firma_pers: '',
        strasse: '',
        plz: '',
        ort: '',
        land: '', // moet ID zijn van een bestaand land-record als het een relation is.
        koordinates: '',
        active: true
    });
    
    const [loading, setLoading] = useState(false);
    
    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        console.log('Submitting form data:', formData);
        
        try {
            const recordService = pb.collection('adresse');
            recordService.client.autoCancellation = false;
            
            console.log('Attempting to create record in adresse collection');
            const record = await recordService.create(formData);
            console.log('Record created successfully:', record);
            onSuccess(record);
            onClose();
        } catch (err) {
            console.error('Error creating address:', err);
        } finally {
            setLoading(false);
        }
    };
    
    ModalFormAdresseKunde.propTypes = {
        isOpen: PropTypes.bool,
        onClose: PropTypes.func,
        onSuccess: PropTypes.func,
        laender: PropTypes.array
    };
    
    return (
        <div className="module-modal-overlay active">
            <div className="module-modal-content">
                <div className="module-modal-header">
                    <h3>Neue Adresse</h3>
                    <button className="module-modal-close" onClick={onClose} title="Abbrechen">
                        <FaTimes />
                    </button>
                </div>
                
                <form onSubmit={handleSubmit} className="module-form">
                    <div className="module-form-section">
                        <div className="module-form-section-row">
                            <div className="module-form-group">
                                <label><span>Kurzname</span></label>
                                <input 
                                    type="text" 
                                    name="kurzname" 
                                    value={formData.kurzname}
                                    onChange={(e) => setFormData({...formData, kurzname: e.target.value})}
                                    className="module-form-input"
                                />
                            </div>
                            
                            <div className="module-form-group">
                                <label><span>Firma/Person</span></label>
                                <input 
                                    type="text" 
                                    name="firma_pers" 
                                    value={formData.firma_pers}
                                    onChange={(e) => setFormData({...formData, firma_pers: e.target.value})}
                                    className="module-form-input"
                                />
                            </div>
                        </div>
                        
                        <div className="module-form-section-row">
                            <div className="module-form-group">
                                <label><span>Straße</span></label>
                                <input 
                                    type="text" 
                                    name="strasse" 
                                    value={formData.strasse}
                                    onChange={(e) => setFormData({...formData, strasse: e.target.value})}
                                    className="module-form-input"
                                />
                            </div>
                            
                            <div className="module-form-group">
                                <label><span>PLZ</span></label>
                                <input 
                                    type="text" 
                                    name="plz" 
                                    value={formData.plz}
                                    onChange={(e) => setFormData({...formData, plz: e.target.value})}
                                    className="module-form-input"
                                />
                            </div>
                        </div>
                        
                        <div className="module-form-section-row">
                            <div className="module-form-group">
                                <label><span>Ort</span></label>
                                <input 
                                    type="text" 
                                    name="ort" 
                                    value={formData.ort}
                                    onChange={(e) => setFormData({...formData, ort: e.target.value})}
                                    className="module-form-input"
                                />
                            </div>
                            
                            <div className="module-form-group">
                                <label><span>Land</span></label>
                                <select 
                                    name="land" 
                                    value={formData.land}
                                    onChange={(e) => setFormData({...formData, land: e.target.value})}
                                    className="module-form-select"
                                    required
                                >
                                    <option value="">Bitte wählen</option>
                                    {laender && laender.length > 0 ? (
                                        laender.map(land => (
                                            <option key={land.id} value={land.id}>
                                                {land.name || land.code}
                                            </option>
                                        ))
                                    ) : (
                                        <option value="" disabled>Keine Länder verfügbar</option>
                                    )}
                                </select>
                            </div>
                        </div>
                        
                        <div className="module-form-section-row">
                            <div className="module-form-group">
                                <label><span>Koordinaten</span></label>
                                <input 
                                    type="text" 
                                    name="koordinates" 
                                    value={formData.koordinates}
                                    onChange={(e) => setFormData({...formData, koordinates: e.target.value})}
                                    className="module-form-input"
                                />
                            </div>
                            
                            <div className="module-form-group checkbox-container">
                                <input 
                                    type="checkbox" 
                                    name="active" 
                                    checked={formData.active}
                                    onChange={(e) => setFormData({...formData, active: e.target.checked})}
                                    className="module-checkbox"
                                />
                                <label><span>Aktiv</span></label>
                            </div>
                        </div>
                    </div>
                    
                    <div className="module-modal-footer">
                        <button type="button" onClick={onClose} className="module-button secondary">Abbrechen</button>
                        <button type="submit" className="module-button primary" disabled={loading}>
                            {loading ? 'Bezig...' : <><FaSave /> Speichern</>}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ModalFormAdresseKunde;
