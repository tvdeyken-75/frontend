import { useState, useEffect, useCallback, useRef } from 'react';
import { FaPlus, FaEdit, FaTrash } from 'react-icons/fa';
import PropTypes from 'prop-types';
import pb from '@services/pocketbase';
import { fetchCollection } from '@utils/fetchUtils';
import ModalFormKostengruppe from '@components/ModalFormKostengruppe';

const ModuleKostengruppen = ({ initialData = [] }) => {
    const [kostengruppen, setKostengruppen] = useState(initialData);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentKostengruppe, setCurrentKostengruppe] = useState(null);
    const isMounted = useRef(true);

    // Safely update state only if component is still mounted
    const safeSetState = (stateSetter, value) => {
        if (isMounted.current) {
            stateSetter(value);
        }
    };

    // Fetch Kostengruppen using the shared utility with unique request key
    const fetchKostengruppen = useCallback(async () => {
        try {
            const records = await fetchCollection(
                'kostengruppe', 
                { 
                    sort: 'gruppe_name',
                    requestKey: `kostengruppe_${Date.now()}_${Math.random()}`
                }
            );
            if (isMounted.current) {
                safeSetState(setKostengruppen, records);
            }
        } catch (error) {
            if (error.status !== 0) { // Ignore auto-cancellation errors
                console.error('Error fetching Kostengruppen:', error);
                safeSetState(setError, 'Fehler beim Laden der Kostengruppen. Bitte überprüfen Sie Ihre Netzwerkverbindung.');
            }
        }
    }, []);

    // Initial data load
    useEffect(() => {
        isMounted.current = true;
        
        // Use initialData if provided
        if (initialData && initialData.length > 0) {
            setKostengruppen(initialData);
        }
        
        fetchKostengruppen();
        
        // Cleanup function
        return () => {
            isMounted.current = false;
        };
    }, [fetchKostengruppen, initialData]);

    const handleAddKostengruppe = useCallback(() => {
        setCurrentKostengruppe(null);
        setIsModalOpen(true);
    }, []);

    const handleEditKostengruppe = useCallback((kostengruppe) => {
        setCurrentKostengruppe(kostengruppe);
        setIsModalOpen(true);
    }, []);

    const handleDeleteKostengruppe = useCallback(async (id) => {
        if (!window.confirm('Möchten Sie diese Kostengruppe wirklich löschen?')) {
            return;
        }

        safeSetState(setIsLoading, true);
        try {
            await pb.collection('kostengruppe').delete(id);
            safeSetState(setKostengruppen, prevState => prevState.filter(item => item.id !== id));
        } catch (error) {
            if (isMounted.current) {
                console.error('Error deleting Kostengruppe:', error);
                console.log('Full delete error:', JSON.stringify(error, null, 2));
                safeSetState(setError, 'Fehler beim Löschen der Kostengruppe. Bitte versuchen Sie es später erneut.');
            }
        } finally {
            if (isMounted.current) {
                safeSetState(setIsLoading, false);
            }
        }
    }, []);

    const handleSaveKostengruppe = useCallback(async () => {
        if (!isMounted.current) return;
        
        safeSetState(setIsLoading, true);
        try {
            const records = await fetchCollection(
                'kostengruppe', 
                { 
                    sort: 'gruppe_name',
                    requestKey: `kostengruppe_save_${Date.now()}_${Math.random()}`
                }
            );
            if (isMounted.current) {
                safeSetState(setKostengruppen, records);
                safeSetState(setIsModalOpen, false);
            }
        } catch (error) {
            if (isMounted.current && error.status !== 0) {
                console.error('Error refreshing Kostengruppen:', error);
                console.log('Full save error:', JSON.stringify(error, null, 2));
                safeSetState(setError, 'Fehler beim Aktualisieren der Kostengruppen. Bitte versuchen Sie es später erneut.');
            }
        } finally {
            if (isMounted.current) {
                safeSetState(setIsLoading, false);
            }
        }
    }, []);

    return (
        <div className="stammdaten-container">
            <div className="stammdaten-header">
                <h2 className="stammdaten-title">Kostengruppen</h2>
                <button 
                    className="add-button" 
                    onClick={handleAddKostengruppe}
                    disabled={isLoading}
                    title="Neue Kostengruppe hinzufügen"
                >
                    <FaPlus /> Kostengruppe Hinzufügen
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
                                    <th>Gruppenname</th>
                                    <th>Beschreibung</th>
                                    <th>Aktionen</th>
                                </tr>
                            </thead>
                            <tbody>
                                {kostengruppen.map(kostengruppe => (
                                    <tr key={kostengruppe.id}>
                                        <td>{kostengruppe.gruppe_name}</td>
                                        <td>{kostengruppe.beschreibung || '-'}</td>
                                        <td>
                                            <div className="action-buttons">
                                                <button 
                                                    className="edit-button"
                                                    onClick={() => handleEditKostengruppe(kostengruppe)}
                                                    disabled={isLoading}
                                                    title="Kostengruppe bearbeiten"
                                                >
                                                    <FaEdit /> Bearbeiten
                                                </button>
                                                <button 
                                                    className="delete-button"
                                                    onClick={() => handleDeleteKostengruppe(kostengruppe.id)}
                                                    disabled={isLoading}
                                                    title="Kostengruppe löschen"
                                                >
                                                    <FaTrash /> Löschen
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {kostengruppen.length === 0 && !isLoading && (
                            <div className="no-data-message">
                                Keine Kostengruppen gefunden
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

            <ModalFormKostengruppe
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                initialData={currentKostengruppe || {}}
                onSuccess={handleSaveKostengruppe}
            />
        </div>
    );
};

ModuleKostengruppen.propTypes = {
    initialData: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        gruppe_name: PropTypes.string.isRequired,
        beschreibung: PropTypes.string
    })).isRequired
};

export default ModuleKostengruppen;
