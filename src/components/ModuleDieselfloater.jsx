import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import { 
    FaPlus, 
    FaEdit, 
    FaTrash, 
    FaExclamationCircle, 
    FaSpinner 
} from 'react-icons/fa';
import pb from '@services/pocketbase';
import ModalFormDieselfloater from '@components/ModalFormDieselfloater';
import '@styles/StammdatenStyles.css';

const ModuleDieselfloater = ({ 
    initialData = [], 
    onDataChange = () => {} 
}) => {
    const [dieselfloaters, setDieselfloaters] = useState(initialData);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedDieselfloater, setSelectedDieselfloater] = useState(null);

    useEffect(() => {
        setDieselfloaters(initialData);
    }, [initialData]);

    // --- Utility functions for number formatting ---
    function toEuropeanFormat(number) {
        if (typeof number !== 'number' || isNaN(number)) return '';
        return number.toFixed(2).replace('.', ',');
    }

    const handleRefresh = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const records = await pb.collection('dieselfloater').getFullList({
                sort: '-created',
                expand: ''
            });
            setDieselfloaters(records);
            onDataChange();
        } catch (err) {
            console.error('Fehler beim Laden der Dieselfloater-Daten:', err);
            setError(`Laden fehlgeschlagen: ${err?.message || 'Unbekannter Fehler'}`);
        } finally {
            setIsLoading(false);
        }
    };

    const handleAddNew = () => {
        setSelectedDieselfloater(null);
        setIsModalOpen(true);
    };

    const handleEditDieselfloater = (dieselfloater) => {
        setSelectedDieselfloater(dieselfloater);
        setIsModalOpen(true);
    };

    const handleDeleteDieselfloater = async (id) => {
        const confirmDelete = window.confirm('Möchten Sie diesen Dieselfloater wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.');
        
        if (confirmDelete) {
            try {
                await pb.collection('dieselfloater').delete(id);
                await handleRefresh();
            } catch (err) {
                console.error('Löschfehler:', err);
                setError(`Löschen fehlgeschlagen: ${err?.message || 'Unbekannter Fehler'}`);
            }
        }
    };

    const handleModalSuccess = async () => {
        await handleRefresh();
        setIsModalOpen(false);
    };

    return (
        <div className="stammdaten-container">
            <div className="stammdaten-header">
                <h2>Dieselfloater Übersicht</h2>
                <button 
                    onClick={handleAddNew} 
                    className="add-button"
                    title="Neuen Dieselfloater hinzufügen"
                >
                    <FaPlus /> Hinzufügen
                </button>
            </div>

            {error && (
                <div className="error-message">
                    <FaExclamationCircle />
                    {error}
                </div>
            )}
            
            {isLoading ? (
                <div className="loading-message">
                    <FaSpinner /> Daten werden geladen...
                </div>
            ) : (
                <table className="stammdaten-table">
                    <thead>
                        <tr>
                            <th>Dieselpreis</th>
                            <th>Dieselfloater (%)</th>
                            <th>Von Datum</th>
                            <th>Bis Datum</th>
                            <th>Status</th>
                            <th>Aktionen</th>
                        </tr>
                    </thead>
                    <tbody>
                        {dieselfloaters.map(dieselfloater => (
                            <tr 
                                key={dieselfloater.id} 
                                className={dieselfloater.active ? 'active-row' : 'inactive-row'}
                            >
                                <td>{toEuropeanFormat(dieselfloater.dieselpreise)} €</td>
                                <td>{toEuropeanFormat(dieselfloater.dieselfloater)} %</td>
                                <td>{new Date(dieselfloater.von_datum).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })}</td>
                                <td>{new Date(dieselfloater.bis_datum).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })}</td>
                                <td>
                                    {dieselfloater.active ? 'Aktiv' : 'Inaktiv'}
                                </td>
                                <td className="action-buttons">
                                    <button 
                                        onClick={() => handleEditDieselfloater(dieselfloater)}
                                        className="edit-button"
                                        title="Bearbeiten"
                                    >
                                        <FaEdit /> Bearbeiten
                                    </button>
                                    <button 
                                        onClick={() => handleDeleteDieselfloater(dieselfloater.id)}
                                        className="delete-button"
                                        title="Löschen"
                                    >
                                        <FaTrash /> Löschen
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            <ModalFormDieselfloater
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                initialData={selectedDieselfloater || {}}
                onSuccess={handleModalSuccess}
            />
        </div>
    );
};

ModuleDieselfloater.propTypes = {
    initialData: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        dieselpreise: PropTypes.number.isRequired,
        dieselfloater: PropTypes.number.isRequired,
        von_datum: PropTypes.string.isRequired,
        bis_datum: PropTypes.string.isRequired,
        active: PropTypes.bool.isRequired,
        created: PropTypes.string.isRequired
    })),
    onDataChange: PropTypes.func
};

export default ModuleDieselfloater;
