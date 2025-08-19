import { useState } from 'react';
import { FaPlus, FaEdit, FaTrash } from 'react-icons/fa';
import PropTypes from 'prop-types';
import pb from '@services/pocketbase';
import ModalFormKontakt from '@components/ModalFormKontakt';

const ModuleKontakte = ({ initialData, onDataChange }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentKontakt, setCurrentKontakt] = useState(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleAdd = () => {
        setCurrentKontakt(null);
        setIsModalOpen(true);
    };

    const handleEdit = (kontakt) => {
        setCurrentKontakt(kontakt);
        setIsModalOpen(true);
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Möchten Sie diesen Kontakt wirklich löschen?')) {
            return;
        }

        try {
            setIsLoading(true);
            await pb.collection('kontakte').delete(id);
            onDataChange();
        } catch (error) {
            console.error('Fehler beim Löschen des Kontakts:', error);
            if (error.status === 404) {
                alert('Der Kontakt wurde nicht gefunden.');
            } else {
                alert('Fehler beim Löschen des Kontakts. Bitte versuchen Sie es erneut.');
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleModalSuccess = () => {
        setIsModalOpen(false);
        onDataChange();
    };

    return (
        <div className="stammdaten-table-container">
            <div className="stammdaten-header">
                <h2 className="stammdaten-title">Kontakte</h2>
            </div>
            <button 
                className="add-button" 
                onClick={handleAdd}
                disabled={isLoading}
                title="Neuen Kontakt hinzufügen"
            >
                <FaPlus /> Kontakt Hinzufügen
            </button>

            <div className="table-container">
                <table className="stammdaten-table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Betrieb</th>
                            <th>Abteilung</th>
                            <th>Telefon</th>
                            <th>Email</th>
                            <th>Status</th>
                            <th>Aktionen</th>
                        </tr>
                    </thead>
                    <tbody>
                        {initialData.map(kontakt => (
                            <tr 
                                key={kontakt.id}
                                className={!kontakt.active ? 'inactive-row' : ''}
                            >
                                <td>{`${kontakt.nachname}, ${kontakt.vorname}`}</td>
                                <td>{kontakt.betrieb || '-'}</td>
                                <td>{kontakt.abteilung || '-'}</td>
                                <td>{kontakt.telefon || '-'}</td>
                                <td>{kontakt.email || '-'}</td>
                                <td>
                                    <span className={`status-badge ${kontakt.active ? 'active' : 'inactive'}`}>
                                        {kontakt.active ? 'Aktiv' : 'Inaktiv'}
                                    </span>
                                </td>
                                <td>
                                    <div className="action-buttons">
                                        <button 
                                            className="edit-button"
                                            onClick={() => handleEdit(kontakt)}
                                            disabled={isLoading}
                                            title="Kontakt bearbeiten"
                                        >
                                            <FaEdit /> Bearbeiten
                                        </button>
                                        <button 
                                            className="delete-button"
                                            onClick={() => handleDelete(kontakt.id)}
                                            disabled={isLoading}
                                            title="Kontakt löschen"
                                        >
                                            <FaTrash /> Löschen
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {initialData.length === 0 && (
                    <div className="no-data-message">
                        Keine Kontakte gefunden
                    </div>
                )}
            </div>

            <ModalFormKontakt
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                initialData={currentKontakt || {}}
                onSuccess={handleModalSuccess}
            />
        </div>
    );
};

ModuleKontakte.propTypes = {
    initialData: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        vorname: PropTypes.string,
        nachname: PropTypes.string.isRequired,
        betrieb: PropTypes.string,
        abteilung: PropTypes.string,
        telefon: PropTypes.string,
        email: PropTypes.string,
        active: PropTypes.bool
    })).isRequired,
    onDataChange: PropTypes.func.isRequired
};

export default ModuleKontakte;
