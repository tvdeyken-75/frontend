import { useState, useEffect, useCallback, useRef } from 'react';
import { FaPlus, FaEdit, FaTrash } from 'react-icons/fa';
import PropTypes from 'prop-types';
import pb from '@services/pocketbase';
import { fetchCollection } from '@utils/fetchUtils';
import ModalFormKostenstelle from '@components/ModalFormKostenstelle';

const ModuleKostenstellen = ({ initialData = [] }) => {
    const [kostenstellen, setKostenstellen] = useState(initialData);
    const [kostengruppen, setKostengruppen] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentKostenstelle, setCurrentKostenstelle] = useState(null);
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

    // Fetch Kostenstellen using the shared utility with unique request key
    const fetchKostenstellen = useCallback(async () => {
        try {
            const records = await fetchCollection(
                'kostenstelle', 
                { 
                    sort: 'kostenstelle', 
                    expand: 'gruppe',
                    requestKey: `kostenstelle_${Date.now()}_${Math.random()}` 
                }
            );
            if (isMounted.current) {
                safeSetState(setKostenstellen, records);
            }
        } catch (error) {
            if (error.status !== 0) { // Ignore auto-cancellation errors
                console.error('Error fetching Kostenstellen:', error);
                safeSetState(setError, 'Fehler beim Laden der Kostenstellen. Bitte überprüfen Sie Ihre Netzwerkverbindung.');
            }
        }
    }, []);

    // Combined fetch method with loading state
    const loadData = useCallback(async () => {
        if (!isMounted.current) return;
        
        safeSetState(setIsLoading, true);
        safeSetState(setError, null);
        
        try {
            // Sequential fetching to avoid race conditions
            await fetchKostengruppen();
            if (!isMounted.current) return;
            
            await fetchKostenstellen();
            if (!isMounted.current) return;
        } catch (error) {
            if (isMounted.current && error.status !== 0) {
                console.error('Error loading data:', error);
                safeSetState(setError, 'Fehler beim Laden der Daten. Bitte versuchen Sie es später erneut.');
            }
        } finally {
            if (isMounted.current) {
                safeSetState(setIsLoading, false);
            }
        }
    }, [fetchKostengruppen, fetchKostenstellen]);

    // Initial data load
    useEffect(() => {
        isMounted.current = true;
        
        // Use initialData if provided
        if (initialData && initialData.length > 0) {
            setKostenstellen(initialData);
        }
        
        loadData();
        
        // Cleanup function
        return () => {
            isMounted.current = false;
        };
    }, [loadData, initialData]);

    const handleAddKostenstelle = useCallback(() => {
        setCurrentKostenstelle(null);
        setIsModalOpen(true);
    }, []);

    const handleEditKostenstelle = useCallback((kostenstelle) => {
        setCurrentKostenstelle(kostenstelle);
        setIsModalOpen(true);
    }, []);

    const handleDeleteKostenstelle = useCallback(async (id) => {
        if (!window.confirm('Möchten Sie diese Kostenstelle wirklich löschen?')) {
            return;
        }

        setIsLoading(true);
        try {
            await pb.collection('kostenstelle').delete(id);
            setKostenstellen(prevState => prevState.filter(item => item.id !== id));
        } catch (error) {
            console.error('Error deleting Kostenstelle:', error);
            console.log('Full delete error:', JSON.stringify(error, null, 2));
            setError('Fehler beim Löschen der Kostenstelle. Bitte versuchen Sie es später erneut.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    const handleSaveKostenstelle = useCallback(async () => {
        setIsLoading(true);
        try {
            await loadData();
            setIsModalOpen(false);
        } catch (error) {
            console.error('Error refreshing Kostenstellen:', error);
            console.log('Full save error:', JSON.stringify(error, null, 2));
            setError('Fehler beim Aktualisieren der Kostenstellen. Bitte versuchen Sie es später erneut.');
        } finally {
            setIsLoading(false);
        }
    }, [loadData]);

    return (
        <div className="stammdaten-container">
            <div className="stammdaten-header">
                <h2 className="stammdaten-title">Kostenstellen</h2>
                <button 
                    className="add-button" 
                    onClick={handleAddKostenstelle}
                    disabled={isLoading}
                    title="Neue Kostenstelle hinzufügen"
                >
                    <FaPlus /> Kostenstelle Hinzufügen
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
                                    <th>Kostenstelle</th>
                                    <th>Kostengruppe</th>
                                    <th>Aktionen</th>
                                </tr>
                            </thead>
                            <tbody>
                                {kostenstellen.map(kostenstelle => (
                                    <tr key={kostenstelle.id}>
                                        <td>{kostenstelle.kostenstelle}</td>
                                        <td>
                                            {kostenstelle.expand && kostenstelle.expand.gruppe 
                                                ? kostenstelle.expand.gruppe.gruppe_name 
                                                : kostengruppen.find(g => g.id === kostenstelle.gruppe)?.gruppe_name || '-'}
                                        </td>
                                        <td>
                                            <div className="action-buttons">
                                                <button 
                                                    className="edit-button"
                                                    onClick={() => handleEditKostenstelle(kostenstelle)}
                                                    disabled={isLoading}
                                                    title="Kostenstelle bearbeiten"
                                                >
                                                    <FaEdit /> Bearbeiten
                                                </button>
                                                <button 
                                                    className="delete-button"
                                                    onClick={() => handleDeleteKostenstelle(kostenstelle.id)}
                                                    disabled={isLoading}
                                                    title="Kostenstelle löschen"
                                                >
                                                    <FaTrash /> Löschen
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {kostenstellen.length === 0 && !isLoading && (
                            <div className="no-data-message">
                                Keine Kostenstellen gefunden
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

            <ModalFormKostenstelle
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                initialData={currentKostenstelle || {}}
                kostengruppen={kostengruppen}
                onSuccess={handleSaveKostenstelle}
            />
        </div>
    );
};

ModuleKostenstellen.propTypes = {
    initialData: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        kostenstelle: PropTypes.string.isRequired,
        gruppe: PropTypes.string,
        active: PropTypes.bool
    })).isRequired
};

export default ModuleKostenstellen;
