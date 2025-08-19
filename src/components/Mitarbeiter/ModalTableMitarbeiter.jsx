import { useState, useEffect, useCallback, useRef } from 'react';
import { FaSearch, FaTimes, FaCheck, FaUser, FaEnvelope, FaPhone } from 'react-icons/fa';
import PropTypes from 'prop-types';
import pb from '@services/pocketbase'; 
import '@components/Mitarbeiter/ModuleMitarbeiter.css';

const ModalTableMitarbeiter = ({ 
    isOpen, 
    onClose, 
    onSelect, 
    selectedId = null,
    filterActive = true 
}) => {
    const [mitarbeiter, setMitarbeiter] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [error, setError] = useState(null);
    const [filterOptions, setFilterOptions] = useState({
        heimadresse: '',
        kostenstelle: '',
        geschlecht: ''
    });
    const isMounted = useRef(true);

    // Fetch related collections for filtering
    const [adressen, setAdressen] = useState([]);
    const [kostenstellen, setKostenstellen] = useState([]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            isMounted.current = false;
        };
    }, []);

    const fetchRelatedCollections = useCallback(async () => {
        try {
            const adresseService = pb.collection('adresse');
            adresseService.client.autoCancellation = false;
            
            const kostenstelleService = pb.collection('kostenstelle');
            kostenstelleService.client.autoCancellation = false;
            
            const [adressenList, kostenstellenList] = await Promise.all([
                adresseService.getList(1, 50, { sort: 'strasse' }),
                kostenstelleService.getList(1, 50, { sort: 'kostenstelle' })
            ]);

            if (isMounted.current) {
                setAdressen(adressenList.items);
                setKostenstellen(kostenstellenList.items);
            }
        } catch (err) {
            console.error('Fehler beim Laden der Referenzdaten', err);
        }
    }, []);

    // Fetch mitarbeiter with optional filtering
    const fetchMitarbeiter = useCallback(async () => {
        if (isMounted.current) {
            setLoading(true);
            setError(null);
        }

        try {
            // Construct filter based on search query and active status
            const filter = [];
            
            // Active filter
            if (filterActive) filter.push('active = true');
            
            // Search query filter
            if (searchQuery) {
                filter.push(`(vorname ~ "${searchQuery}" || nachname ~ "${searchQuery}" || email ~ "${searchQuery}" || telefon_mobiel ~ "${searchQuery}")`);
            }
            
            // Additional filters
            if (filterOptions.heimadresse) {
                filter.push(`heimadresse = "${filterOptions.heimadresse}"`);
            }
            
            if (filterOptions.kostenstelle) {
                filter.push(`kostenstelle = "${filterOptions.kostenstelle}"`);
            }
            
            if (filterOptions.geschlecht) {
                filter.push(`geschlecht = "${filterOptions.geschlecht}"`);
            }
            
            // Combine filters
            const filterString = filter.join(' && ');
            
            // Fetch data
            const mitarbeiterService = pb.collection('mitarbeiter');
            mitarbeiterService.client.autoCancellation = false;
            
            const records = await mitarbeiterService.getList(1, 100, {
                sort: 'nachname,vorname',
                filter: filterString,
                expand: 'heimadresse,kostenstelle'
            });
            
            if (isMounted.current) {
                setMitarbeiter(records.items);
            }
        } catch (err) {
            console.error('Fehler beim Laden der Mitarbeiter', err);
            if (isMounted.current) {
                setError('Fehler beim Laden der Mitarbeiter: ' + err.message);
            }
        } finally {
            if (isMounted.current) {
                setLoading(false);
            }
        }
    }, [searchQuery, filterActive, filterOptions]);

    // Initial load
    useEffect(() => {
        if (isOpen) {
            fetchMitarbeiter();
            fetchRelatedCollections();
        }
    }, [isOpen, fetchMitarbeiter, fetchRelatedCollections]);

    // Handle search input
    const handleSearchChange = (e) => {
        setSearchQuery(e.target.value);
    };

    // Handle search submit
    const handleSearchSubmit = (e) => {
        e.preventDefault();
        fetchMitarbeiter();
    };

    // Handle filter change
    const handleFilterChange = (name, value) => {
        setFilterOptions(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // Apply filters
    const applyFilters = () => {
        fetchMitarbeiter();
    };

    // Reset filters
    const resetFilters = () => {
        setFilterOptions({
            heimadresse: '',
            kostenstelle: '',
            geschlecht: ''
        });
        setSearchQuery('');
    };

    // Handle row selection
    const handleSelect = (mitarbeiter) => {
        if (onSelect) {
            onSelect(mitarbeiter);
        }
    };

    // Format address
    const formatAddress = (adresse) => {
        if (!adresse) return '-';
        return `${adresse.strasse} ${adresse.hausnummer}, ${adresse.plz} ${adresse.ort}`;
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay active">
            <div className="modal-container modal-large">
                <div className="modal-header">
                    <div className="modal-title">
                        <FaUser className="modal-icon" />
                        <h2>Mitarbeiter auswählen</h2>
                    </div>
                    <button 
                        onClick={onClose}
                        className="close-button"
                    >
                        <FaTimes />
                    </button>
                </div>

                <div className="modal-body">
                    {error && <div className="error-message">{error}</div>}
                    
                    {/* Search and filters */}
                    <div className="search-filter-container">
                        <form onSubmit={handleSearchSubmit} className="search-form">
                            <div className="search-input-container">
                                <input
                                    type="text"
                                    placeholder="Suche nach Name, Email, Telefon..."
                                    value={searchQuery}
                                    onChange={handleSearchChange}
                                    className="search-input"
                                />
                                <button type="submit" className="search-button">
                                    <FaSearch />
                                </button>
                            </div>
                        </form>
                        
                        <div className="filter-container">
                            <div className="filter-group">
                                <label>Adresse:</label>
                                <select
                                    value={filterOptions.heimadresse}
                                    onChange={(e) => handleFilterChange('heimadresse', e.target.value)}
                                >
                                    <option value="">Alle</option>
                                    {adressen.map(adresse => (
                                        <option key={adresse.id} value={adresse.id}>
                                            {adresse.strasse} {adresse.hausnummer}, {adresse.plz} {adresse.ort}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            
                            <div className="filter-group">
                                <label>Kostenstelle:</label>
                                <select
                                    value={filterOptions.kostenstelle}
                                    onChange={(e) => handleFilterChange('kostenstelle', e.target.value)}
                                >
                                    <option value="">Alle</option>
                                    {kostenstellen.map(kostenstelle => (
                                        <option key={kostenstelle.id} value={kostenstelle.id}>
                                            {kostenstelle.kostenstelle}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            
                            <div className="filter-group">
                                <label>Geschlecht:</label>
                                <select
                                    value={filterOptions.geschlecht}
                                    onChange={(e) => handleFilterChange('geschlecht', e.target.value)}
                                >
                                    <option value="">Alle</option>
                                    <option value="Männlich">Männlich</option>
                                    <option value="Weiblich">Weiblich</option>
                                    <option value="Unbekannt">Unbekannt</option>
                                </select>
                            </div>
                            
                            <div className="filter-actions">
                                <button onClick={applyFilters} className="apply-filter-button">
                                    <FaCheck /> Anwenden
                                </button>
                                <button onClick={resetFilters} className="reset-filter-button">
                                    <FaTimes /> Zurücksetzen
                                </button>
                            </div>
                        </div>
                    </div>
                    
                    {/* Table */}
                    <div className="table-container">
                        {loading ? (
                            <div className="loading-indicator">Lade Mitarbeiter...</div>
                        ) : (
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Name</th>
                                        <th>Email</th>
                                        <th>Telefon</th>
                                        <th>Adresse</th>
                                        <th>Kostenstelle</th>
                                        <th>Aktion</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {mitarbeiter.length === 0 ? (
                                        <tr>
                                            <td colSpan="6" className="no-data">
                                                Keine Mitarbeiter gefunden
                                            </td>
                                        </tr>
                                    ) : (
                                        mitarbeiter.map(ma => (
                                            <tr 
                                                key={ma.id} 
                                                className={selectedId === ma.id ? 'selected-row' : ''}
                                            >
                                                <td>{ma.vorname} {ma.nachname}</td>
                                                <td>
                                                    {ma.email ? (
                                                        <div className="icon-text">
                                                            <FaEnvelope className="icon-small" />
                                                            <span>{ma.email}</span>
                                                        </div>
                                                    ) : '-'}
                                                </td>
                                                <td>
                                                    {ma.telefon_mobiel ? (
                                                        <div className="icon-text">
                                                            <FaPhone className="icon-small" />
                                                            <span>{ma.telefon_mobiel}</span>
                                                        </div>
                                                    ) : '-'}
                                                </td>
                                                <td>
                                                    {ma.expand?.heimadresse 
                                                        ? formatAddress(ma.expand.heimadresse) 
                                                        : '-'}
                                                </td>
                                                <td>
                                                    {ma.expand?.kostenstelle 
                                                        ? ma.expand.kostenstelle.kostenstelle 
                                                        : '-'}
                                                </td>
                                                <td>
                                                    <button 
                                                        onClick={() => handleSelect(ma)}
                                                        className="select-button"
                                                    >
                                                        Auswählen
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>

                <div className="modal-footer">
                    <button 
                        onClick={onClose}
                        className="cancel-button"
                    >
                        Abbrechen
                    </button>
                </div>
            </div>
        </div>
    );
};

ModalTableMitarbeiter.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    onSelect: PropTypes.func.isRequired,
    selectedId: PropTypes.string,
    filterActive: PropTypes.bool
};

export default ModalTableMitarbeiter;
