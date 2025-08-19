import { useState, useEffect } from 'react';
import '@components/Tourplanung/tourplanung.css';
import '@components/Tourplanung/fahrbefehl-styles.css';
import logoImage from '@assets/eo-logo.png';

const FahrbefehlPreview = () => {
    const [currentPage, setCurrentPage] = useState(1);
    const [tourDetails, setTourDetails] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    
    // Fetch tour data with expanded relations
    const fetchTourData = async () => {
        try {
            setLoading(true);
            setError(null);
            
            // Create a new instance of the collection for this specific API call
            const recordService = pb.collection('tourplanung');
            recordService.client.autoCancellation = false;
            
            // Fetch tour details with expanded relations
            const tour = await recordService.getOne(tourData.id, {
                expand: 'fahrer,fahrzeug,anhaenger,disponent,kunde,auftraggeber,adresse',
                $autoCancellation: false,
                $force: true
            });
            
            // Process tourstrecken data
            const processedTourstrecken = tour.tourstrecken ? 
                typeof tour.tourstrecken === 'string' 
                    ? JSON.parse(tour.tourstrecken)
                    : tour.tourstrecken
                : [];

            // Fetch address data for each tourstrecke
            const addressService = pb.collection('adresse');
            addressService.client.autoCancellation = false;
            
            const tourstreckenWithAddresses = await Promise.all(processedTourstrecken.map(async (strecke) => {
                try {
                    // Fetch address data with $force to ensure fresh data
                    const address = await addressService.getOne(strecke.adresse, {
                        $autoCancellation: false,
                        $force: true
                    });
                    return {
                        ...strecke,
                        expand: {
                            adresse: address
                        }
                    };
                } catch (err) {
                    console.error(`Error fetching address for ID ${strecke.adresse}:`, err);
                    return strecke;
                }
            }));

            setTourDetails({
                ...tour,
                tourstrecken: tourstreckenWithAddresses
            });
            setLoading(false);
        } catch (err) {
            console.error('Error fetching tour data:', err);
            setError('Fehler beim Laden der Tourdaten');
            setLoading(false);
        }
    };

    useEffect(() => {
        // Fetch fresh data when component mounts or when tourData changes
        const fetchData = async () => {
            // Clear any existing data
            setTourDetails(null);
            // Fetch fresh data
            await fetchTourData();
        };
        
        fetchData();
        
        // Add cleanup
        return () => {
            // Cancel any pending requests
            pb.client.autoCancellation = true;
        };
    }, [tourData.id]); // Re-fetch when tourData.id changes

    // Helper function to format date
    const formatDate = (dateString) => {
        if (!dateString) return '-';
        // Remove time if present (e.g., '2025-05-01 03:00:00' -> '2025-05-01')
        const datePart = dateString.split(' ')[0];
        const [year, month, day] = datePart.split('-');
        if (!year || !month || !day) return '-';
        return `${String(day).padStart(2, '0')}.${String(month).padStart(2, '0')}.${year}`;
    };

    // Helper function to format time
    const formatTime = (dateString) => {
        if (!dateString) return '--:--';
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return '--:--';
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    // Pagination logic
    const itemsPerPage = 3;
    const totalPages = Math.ceil(tourDetails?.tourstrecken?.length / itemsPerPage) || 0;
    
    const getCurrentPageTourstrecken = () => {
        if (!tourDetails?.tourstrecken) return [];
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        return tourDetails.tourstrecken.slice(startIndex, endIndex);
    };

    if (loading) return <div>Loading...</div>;
    if (error) return <div>{error}</div>;
    if (!tourDetails) return <div>No tour data available</div>;

    return (
        <div className="fahrbefehl-preview">
            <div className="fahrbefehl-container">
                <div className="fahrbefehl-header">
                    <div className="logo-container">
                        <img src={logoImage} alt="Company Logo" className="company-logo" />
                    </div>
                    <div className="header-text">
                        <h1>Fahrbefehl</h1>
                        <p>Erstellt am: {new Date().toLocaleDateString('de-DE')}</p>
                    </div>
                </div>
                
                <div className="fahrbefehl-section">
                    <div className="fahrbefehl-section-title">Auftragsbeschreibung:</div>
                    <table className="fahrbefehl-table">
                        <tbody>
                            <tr>
                                <td width="20%"><strong>Tournummer:</strong></td>
                                <td width="30%">{tourDetails.tournummer}</td>
                                <td width="25%"><strong>Auftraggeber + Ref.:</strong></td>
                                <td width="25%">{tourDetails.expand?.kunde?.kurzname || '-'} {tourDetails.kundenreferenz ? `(${tourDetails.kundenreferenz})` : ''}</td>
                            </tr>
                            <tr>
                                <td><strong>Fahrer:</strong></td>
                                <td>
                                    {tourDetails.fahrer || '-'}
                                </td>
                                <td><strong>Fahrzeug ( Auflieger ):</strong></td>
                                <td>
                                    {tourDetails.fahrzeug || '-'} ( {tourDetails.auflieger || ''} )
                                </td>
                            </tr>
                            <tr>
                                <td><strong>Tourdatum:</strong></td>
                                <td>{formatDate(tourDetails.tourdatum)}</td>
                                <td><strong>Tourzeit:</strong></td>
                                <td>{tourDetails.tourzeit || '-'}</td>
                            </tr>
                            {tourDetails.tourkommentare && (
                                <tr>
                                    <td colSpan="1"><strong>Kommentare:</strong></td>
                                    <td colSpan="3">{tourDetails.tourkommentare}</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                
                <div className="fahrbefehl-section">
                    <h3>Tourstrecken</h3>
                    <div className="pdf-page">
                        <div className="fahrbefehl-route-container">
                            {getCurrentPageTourstrecken().map((strecke, index) => {
                                const originalIndex = tourDetails.tourstrecken.indexOf(strecke);
                                const isLastTourstrecke = originalIndex === tourDetails.tourstrecken.length - 1;
                                const displayType = isLastTourstrecke ? 'tourende' : strecke.laden_liefern;
                                
                                const formattedTime = strecke.erwartete_ankunftzeit 
                                    ? formatTime(strecke.erwartete_ankunftzeit)
                                    : '--:--';
                                
                                const formattedDate = strecke.erwartete_ankunftzeit 
                                    ? formatDate(strecke.erwartete_ankunftzeit)
                                    : '';

                                // Get address information from the expanded data
                                const address = strecke.expand?.adresse || {};
                                
                                return (
                                    <div key={index} className={`fahrbefehl-stop-card ${displayType}-card`}>
                                        <div className="stop-header">
                                            <div className="stop-number">{strecke.volgnummer || index + 1}</div>
                                            <div className="stop-type">
                                                {displayType === 'touranfang' && <span className="tag tour-start">Tour Start</span>}
                                                {displayType === 'laden' && <span className="tag laden">Laden</span>}
                                                {displayType === 'liefern' && <span className="tag liefern">Liefern</span>}
                                                {displayType === 'laden_und_liefern' && <span className="tag laden-liefern">Laden & Liefern</span>}
                                                {displayType === 'tourende' && <span className="tag tour-end">Tour Ende</span>}
                                            </div>
                                            <div className="stop-time">
                                                <span className="ankunft-label">Ankunft:</span>
                                                <span className="ankunft-value">{formattedDate} {formattedTime}</span>
                                            </div>
                                        </div>
                                        
                                        <div className="stop-address">
                                            <strong>{address.name || `Adresse ${strecke.volgnummer || index + 1}`}</strong>
                                            <div>{address.strasse || `Straße ${strecke.volgnummer || index + 1}`}</div>
                                            <div>{address.plz || '12345'} {address.ort || `Ort ${strecke.volgnummer || index + 1}`}</div>
                                            <div className="address-phone">Tel: {address.telefon || '0123-456789'}</div>
                                        </div>
                                        
                                        <div className="activity-details">
                                            {/* Laden details */}
                                            {((['touranfang', 'laden', 'laden_und_liefern'].includes(displayType) || 
                                              (displayType === 'tourende' && strecke.laden_card && !strecke.liefern)) && strecke.laden_card) && (
                                                <div className="stop-laden-details">
                                                    <div className="detail-section-title">Laden:</div>
                                                    {strecke.laden_card?.waren && (
                                                        <div className="detail-row">
                                                            <div className="detail-label">Waren:</div>
                                                            <div className="detail-value">
                                                                {strecke.laden_card.waren}
                                                            </div>
                                                        </div>
                                                    )}
                                                    {strecke.laden_card?.temperatur_anforderungen && (
                                                        <div className="detail-row">
                                                            <div className="detail-label">Temperatur:</div>
                                                            <div className="detail-value">
                                                                {strecke.laden_card.temperatur_anforderungen}
                                                            </div>
                                                        </div>
                                                    )}
                                                    {strecke.laden_card?.menge && (
                                                        <div className="detail-row">
                                                            <div className="detail-label">Menge:</div>
                                                            <div className="detail-value">
                                                                {strecke.laden_card.menge} 
                                                                {strecke.laden_card.gewicht && 
                                                                    <span> ({strecke.laden_card.gewicht})</span>
                                                                }
                                                            </div>
                                                        </div>
                                                    )}
                                                    {strecke.laden_card?.verpackungsart && (
                                                        <div className="detail-row">
                                                            <div className="detail-label">Verpackung:</div>
                                                            <div className="detail-value">
                                                                {strecke.laden_card.verpackungsart}
                                                            </div>
                                                        </div>
                                                    )}
                                                    {strecke.laden_card?.hinweise && (
                                                        <div className="detail-row">
                                                            <div className="detail-label">Hinweise:</div>
                                                            <div className="detail-value">
                                                                {strecke.laden_card.hinweise}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )}

                                            {/* Liefern details */}
                                            {((['liefern', 'laden_und_liefern'].includes(displayType) || 
                                              (displayType === 'tourende' && strecke.liefern)) && strecke.liefern_card) && (
                                                <div className="stop-liefern-details">
                                                    <div className="detail-section-title">Liefern:</div>
                                                    <div className="detail-row">
                                                        <div className="detail-label">Waren:</div>
                                                        <div className="detail-value">
                                                            {strecke.liefern_card.waren || '--'}
                                                        </div>
                                                    </div>
                                                    {strecke.liefern_card?.temperatur_anforderungen && (
                                                        <div className="detail-row">
                                                            <div className="detail-label">Temperatur:</div>
                                                            <div className="detail-value">
                                                                {strecke.liefern_card.temperatur_anforderungen}
                                                            </div>
                                                        </div>
                                                    )}
                                                    {strecke.liefern_card?.menge && (
                                                        <div className="detail-row">
                                                            <div className="detail-label">Menge:</div>
                                                            <div className="detail-value">
                                                                {strecke.liefern_card.menge} 
                                                                {strecke.liefern_card.gewicht && 
                                                                    <span> ({strecke.liefern_card.gewicht})</span>
                                                                }
                                                            </div>
                                                        </div>
                                                    )}
                                                    {strecke.liefern_card?.verpackungsart && (
                                                        <div className="detail-row">
                                                            <div className="detail-label">Verpackung:</div>
                                                            <div className="detail-value">
                                                                {strecke.liefern_card.verpackungsart}
                                                            </div>
                                                        </div>
                                                    )}
                                                    {strecke.liefern_card?.hinweise && (
                                                        <div className="detail-row">
                                                            <div className="detail-label">Hinweise:</div>
                                                            <div className="detail-value">
                                                                {strecke.liefern_card.hinweise}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        
                                        {/* COMMENT FIELD: Show comment if present */}
                                        {strecke.comment && (
                                            <div className="stop-notes">
                                                <strong>Kommentar:</strong> {strecke.comment}
                                            </div>
                                        )}
                                        
                                        {strecke.strecke_kilometer > 0 && (
                                            <div className="strecke-kilometer">
                                                <span className="kilometer-label">Strecke:</span> {strecke.strecke_kilometer} km
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
                
                {totalPages > 1 && (
                    <div className="pagination-controls">
                        <button 
                            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                            disabled={currentPage === 1}
                            className="pagination-button"
                        >
                            Vorherige
                        </button>
                        <span className="page-indicator">Seite {currentPage} von {totalPages}</span>
                        <button 
                            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                            disabled={currentPage === totalPages}
                            className="pagination-button"
                        >
                            Nächste
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default FahrbefehlPreview;
