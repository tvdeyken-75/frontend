import { useState, useEffect, useCallback } from 'react';
import { FaPlus, FaEdit, FaTrash } from 'react-icons/fa';
import PropTypes from 'prop-types';
import pb from '@services/pocketbase';
import ModalFormLaender from '@components/ModalFormLaender';
import '@styles/StammdatenStyles.css';

const ModuleLaender = ({ initialData = [] }) => {
    const [laender, setLaender] = useState(initialData);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentLand, setCurrentLand] = useState(null);

    useEffect(() => {
        setLaender(initialData);
    }, [initialData]);

    const handleAddLand = useCallback(() => {
        setCurrentLand(null);
        setIsModalOpen(true);
    }, []);

    const handleEditLand = useCallback((land) => {
        setCurrentLand(land);
        setIsModalOpen(true);
    }, []);

    const handleDeleteLand = useCallback(async (id) => {
        if (!window.confirm('Möchten Sie dieses Land wirklich löschen?')) {
            return;
        }

        setIsLoading(true);
        try {
            await pb.collection('laender').delete(id);
            setLaender(prevState => prevState.filter(item => item.id !== id));
        } catch (error) {
            console.error('Error deleting land:', error);
            setError('Fehler beim Löschen des Landes');
        } finally {
            setIsLoading(false);
        }
    }, []);

    const handleSaveLand = useCallback(async () => {
        setIsLoading(true);
        try {
            const records = await pb.collection('laender').getList(1, 50, {
                sort: 'name'
            });
            setLaender(records.items);
            setIsModalOpen(false);
        } catch (error) {
            console.error('Error refreshing laender:', error);
            setError('Fehler beim Aktualisieren der Länder');
        } finally {
            setIsLoading(false);
        }
    }, []);

    return (
        <div className="stammdaten-container">
            <div className="stammdaten-header">
                <h2 className="stammdaten-title">Länder</h2>
                <button 
                    className="add-button" 
                    onClick={handleAddLand}
                    disabled={isLoading}
                    title="Neues Land hinzufügen"
                >
                    <FaPlus /> Land Hinzufügen
                </button>
            </div>

            <div className="content-container">
                {error && (
                    <div className="error-message">{error}</div>
                )}

                <div className="stammdaten-table-container">
                    <div className="table-container">
                        <table className="stammdaten-table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Ländercode</th>
                                    <th>Beschreibung</th>
                                    <th>Aktionen</th>
                                </tr>
                            </thead>
                            <tbody>
                                {laender.map(land => (
                                    <tr key={land.id}>
                                        <td>{land.name}</td>
                                        <td>{land.iso_code}</td>
                                        <td>{land.beschreibung || '-'}</td>
                                        <td>
                                            <div className="action-buttons">
                                                <button 
                                                    className="edit-button"
                                                    onClick={() => handleEditLand(land)}
                                                    disabled={isLoading}
                                                    title="Land bearbeiten"
                                                >
                                                    <FaEdit /> Bearbeiten
                                                </button>
                                                <button 
                                                    className="delete-button"
                                                    onClick={() => handleDeleteLand(land.id)}
                                                    disabled={isLoading}
                                                    title="Land löschen"
                                                >
                                                    <FaTrash /> Löschen
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {laender.length === 0 && !isLoading && (
                            <div className="no-data-message">
                                Keine Länder gefunden
                            </div>
                        )}
                    </div>
                </div>

                {isLoading && (
                    <div className="loading-spinner">
                        Laden...
                    </div>
                )}
            </div>

            <ModalFormLaender
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                initialData={currentLand || {}}
                onSuccess={handleSaveLand}
            />
        </div>
    );
};

ModuleLaender.propTypes = {
    initialData: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        iso_code: PropTypes.string.isRequired,
        beschreibung: PropTypes.string
    })).isRequired
};

export default ModuleLaender;
