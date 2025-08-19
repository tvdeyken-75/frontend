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
import ModalFormZahlungsbedingung from '@components/ModalFormZahlungsbedingung';
import '@styles/StammdatenStyles.css';

const ModuleZahlungsbedingung = ({ 
    initialData = [], 
    onDataChange = () => {} 
}) => {
    const [zahlungsbedingungen, setZahlungsbedingungen] = useState(
        initialData.map(item => ({
            id: item.id || '',
            zahlungsfrist: item.zahlungsfrist || 'Nicht definiert',
            anzahl_tagen: item.anzahl_tagen || 0,
            beschreibung: item.beschreibung || '',
            active: item.active !== undefined ? item.active : true,
            created: item.created || new Date().toISOString(),
            updated: item.updated || new Date().toISOString()
        }))
    );
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedZahlungsbedingung, setSelectedZahlungsbedingung] = useState(null);

    useEffect(() => {
        setZahlungsbedingungen(
            initialData.map(item => ({
                id: item.id || '',
                zahlungsfrist: item.zahlungsfrist || 'Nicht definiert',
                anzahl_tagen: item.anzahl_tagen || 0,
                beschreibung: item.beschreibung || '',
                active: item.active !== undefined ? item.active : true,
                created: item.created || new Date().toISOString(),
                updated: item.updated || new Date().toISOString()
            }))
        );
    }, [initialData]);

    const handleRefresh = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const records = await pb.collection('zahlungsbedingung').getFullList({
                sort: '-created',
                expand: ''
            });
            setZahlungsbedingungen(
                records.map(item => ({
                    id: item.id || '',
                    zahlungsfrist: item.zahlungsfrist || 'Nicht definiert',
                    anzahl_tagen: item.anzahl_tagen || 0,
                    beschreibung: item.beschreibung || '',
                    active: item.active !== undefined ? item.active : true,
                    created: item.created || new Date().toISOString(),
                    updated: item.updated || new Date().toISOString()
                }))
            );
            onDataChange();
        } catch (err) {
            console.error('Fehler beim Laden der Zahlungsbedingungen:', err);
            setError(`Laden fehlgeschlagen: ${err?.message || 'Unbekannter Fehler'}`);
        } finally {
            setIsLoading(false);
        }
    };

    const handleAddNew = () => {
        setSelectedZahlungsbedingung(null);
        setIsModalOpen(true);
    };

    const handleEditZahlungsbedingung = (zahlungsbedingung) => {
        setSelectedZahlungsbedingung(zahlungsbedingung);
        setIsModalOpen(true);
    };

    const handleDeleteZahlungsbedingung = async (id) => {
        const confirmDelete = window.confirm('Möchten Sie diese Zahlungsbedingung wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.');
        
        if (confirmDelete) {
            try {
                await pb.collection('zahlungsbedingung').delete(id);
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
                <h2>Zahlungsbedingungen Übersicht</h2>
                <button 
                    onClick={handleAddNew} 
                    className="add-button"
                    title="Neue Zahlungsbedingung hinzufügen"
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
                            <th>Zahlungsfrist</th>
                            <th>Anzahl Tage</th>
                            <th>Beschreibung</th>
                            <th>Status</th>
                            <th>Aktionen</th>
                        </tr>
                    </thead>
                    <tbody>
                        {zahlungsbedingungen.map(zahlungsbedingung => (
                            <tr 
                                key={zahlungsbedingung.id || 'unknown'} 
                                className={zahlungsbedingung.active ? 'active-row' : 'inactive-row'}
                            >
                                <td>{zahlungsbedingung.zahlungsfrist}</td>
                                <td>{zahlungsbedingung.anzahl_tagen} Tage</td>
                                <td>{zahlungsbedingung.beschreibung || 'Keine Beschreibung'}</td>
                                <td>
                                    {zahlungsbedingung.active ? 'Aktiv' : 'Inaktiv'}
                                </td>
                                <td className="action-buttons">
                                    <button 
                                        onClick={() => handleEditZahlungsbedingung(zahlungsbedingung)}
                                        className="edit-button"
                                        title="Bearbeiten"
                                    >
                                        <FaEdit /> Bearbeiten
                                    </button>
                                    <button 
                                        onClick={() => handleDeleteZahlungsbedingung(zahlungsbedingung.id)}
                                        className="delete-button"
                                        title="Löschen"
                                        disabled={!zahlungsbedingung.id}
                                    >
                                        <FaTrash /> Löschen
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            <ModalFormZahlungsbedingung
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                initialData={selectedZahlungsbedingung || {
                    zahlungsfrist: '',
                    anzahl_tagen: 0,
                    beschreibung: '',
                    active: true
                }}
                onSuccess={handleModalSuccess}
            />
        </div>
    );
};

ModuleZahlungsbedingung.propTypes = {
    initialData: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string,
        zahlungsfrist: PropTypes.string,
        anzahl_tagen: PropTypes.number,
        beschreibung: PropTypes.string,
        active: PropTypes.bool,
        created: PropTypes.string,
        updated: PropTypes.string
    })),
    onDataChange: PropTypes.func
};

export default ModuleZahlungsbedingung;
