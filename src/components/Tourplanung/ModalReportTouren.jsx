import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import pb from '@services/pocketbase';
import '@components/Tourplanung/fahrbefehl.css';
import logoImage from '@assets/eo-logo.png';
import html2pdf from 'html2pdf.js';
import { FaPrint, FaWindowClose } from 'react-icons/fa';

const ModalReportTouren = ({ tourData, onClose }) => {
    const [loading, setLoading] = useState(true);
    const [tourDetails, setTourDetails] = useState(null);
    const [error, setError] = useState(null);
    const reportRef = useRef(null);
    const [currentPage, setCurrentPage] = useState(1); 
    const streckenPerPage = 4; 
    const isMounted = useRef(true);

    // Add cleanup effect at the beginning of the component
    useEffect(() => {
        // Set mounted flag to true when component mounts
        isMounted.current = true;
        
        // Cleanup function to run when component unmounts
        return () => {
            isMounted.current = false;
        };
    }, []);

    // Load tour data with expanded kunde information
    useEffect(() => {
        if (tourData && tourData.id) {
            const fetchTourDetails = async () => {
                try {
                    // Clear any existing data
                    setTourDetails(null);
                    setLoading(true);
                    setError(null);
                    
                    // Create a new instance of the collection to avoid auto-cancellation issues
                    const recordService = pb.collection('tourplanung');
                    recordService.client.autoCancellation = false;
                    
                    console.log('Fetching tour details with ID:', tourData.id);
                    
                    // Fetch fresh tour details with expanded relations
                    const record = await recordService.getOne(tourData.id, {
                        expand: 'fahrer,fahrzeug,anhaenger,disponent,kunde,auftraggeber',
                        $autoCancellation: false,
                        $force: true
                    });
                    
                    if (isMounted.current) {
                        console.log('Fetched tour details:', record);
                        setTourDetails(record);
                        setLoading(false);
                        
                        // Fetch fresh address data for tourstrecken
                        if (record.tourstrecken) {
                            const addressService = pb.collection('adresse');
                            addressService.client.autoCancellation = false;
                            
                            const tourstreckenWithAddresses = await Promise.all(
                                record.tourstrecken.map(async (strecke) => {
                                    try {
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
                                })
                            );
                            
                            if (isMounted.current) {
                                setTourDetails({
                                    ...record,
                                    tourstrecken: tourstreckenWithAddresses
                                });
                            }
                        }
                    }
                } catch (error) {
                    console.error('Error fetching tour details:', error);
                    if (isMounted.current) {
                        setError('Fehler beim Laden der Tourdaten');
                        setLoading(false);
                    }
                }
            };
            
            fetchTourDetails();
        }
    }, [tourData.id]); // Re-fetch when tourData.id changes

    // Fetch tour data from PocketBase
    const fetchTourData = useCallback(async () => {
        try {
            if (!tourData || !tourData.id) {
                console.error('No tour data provided');
                setError('Keine Tourdaten verfügbar');
                setLoading(false);
                return;
            }
            
            // Clear any existing data
            setTourDetails(null);
            setLoading(true);
            setError(null);
            
            // Create a new instance of the collection to avoid auto-cancellation issues
            const recordService = pb.collection('tourplanung');
            recordService.client.autoCancellation = false;
            
            // Fetch fresh tour details with expanded relations
            const record = await recordService.getOne(tourData.id, {
                expand: 'fahrer,fahrzeug,anhaenger,disponent,kunde,auftraggeber,tourstrecken.adresse',
                $autoCancellation: false,
                $force: true
            });
            
            if (isMounted.current) {
                console.log('Fetched tour data in fetchTourData:', record);
                
                // Check if we have a kunde field that needs to be expanded
                if (record.kunde && !record.expand?.kunde) {
                    try {
                        const kundeService = pb.collection('kunde');
                        kundeService.client.autoCancellation = false;
                        
                        const kundeRecord = await kundeService.getOne(record.kunde, {
                            $autoCancellation: false,
                            $force: true
                        });
                        
                        if (isMounted.current) {
                            setTourDetails({
                                ...record,
                                expand: {
                                    ...record.expand,
                                    kunde: kundeRecord
                                }
                            });
                        }
                    } catch (err) {
                        console.error('Error fetching kunde details:', err);
                    }
                } else {
                    setTourDetails(record);
                }
                
                setLoading(false);
            }
        } catch (error) {
            console.error('Error fetching tour data:', error);
            if (isMounted.current) {
                setError('Fehler beim Laden der Tourdaten');
                setLoading(false);
            }
        }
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

    // Robust helper to format date as DD.MM.YY from any valid date string
    const formatDateShort = (dateString) => {
        if (!dateString) return '-';
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return '-';
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = String(date.getFullYear()).slice(-2);
        return `${day}.${month}.${year}`;
    };

    // Robust helper to format time as hh:mm
    const formatTimeShort = (dateString) => {
        if (!dateString) return '--:--';
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return '--:--';
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    };

    // Helper to get inline style for PDF export tag
    const getPdfTagStyle = (type) => {
        switch(type) {
            case 'tour-start':
                return 'background:#64b5f6;color:#fff;border:1px solid #0d47a1;border-radius:3px;padding:1mm 3mm;font-size:6pt;font-weight:500;text-transform:uppercase;letter-spacing:0.25px;';
            case 'laden':
                return 'background:#ff9800;color:#fff;border:1px solid #e65100;border-radius:3px;padding:1mm 3mm;font-size:6pt;font-weight:500;text-transform:uppercase;letter-spacing:0.25px;';
            case 'liefern':
                return 'background:#43a047;color:#fff;border:1px solid #1b5e20;border-radius:3px;padding:1mm 3mm;font-size:6pt;font-weight:500;text-transform:uppercase;letter-spacing:0.25px;';
            case 'laden-liefern':
                return 'background:#8e24aa;color:#fff;border:1px solid #4a148c;border-radius:3px;padding:1mm 3mm;font-size:6pt;font-weight:500;text-transform:uppercase;letter-spacing:0.25px;';
            case 'tour-end':
                return 'background:#0d47a1;color:#fff;border:1px solid #64b5f6;border-radius:3px;padding:1mm 3mm;font-size:6pt;font-weight:500;text-transform:uppercase;letter-spacing:0.25px;';
            default:
                return '';
        }
    };

    // Helper to get tag class for preview/timeline
    const getTagClass = (type) => {
        switch(type) {
            case 'touranfang': return 'tour-start';
            case 'laden': return 'laden';
            case 'liefern': return 'liefern';
            case 'laden_und_liefern': return 'laden-liefern';
            case 'tourende': return 'tour-end';
            default: return '';
        }
    };

    // Helper to get tag label
    const getTagLabel = (type) => {
        switch(type) {
            case 'touranfang': return 'Start';
            case 'laden': return 'Laden';
            case 'liefern': return 'Liefern';
            case 'laden_und_liefern': return 'L+L';
            case 'tourende': return 'Ende';
            default: return '';
        }
    };

    // Functie om de PDF te exporteren
    const handleExportPDF = () => {
        if (!reportRef.current) return;
        
        // Maak een kopie van het rapport element
        const reportElement = reportRef.current.cloneNode(true);
        
        // Zorg ervoor dat het rapport de volledige pagina vult zonder marges
        reportElement.style.padding = '0';
        reportElement.style.margin = '0';
        reportElement.style.width = '297mm';
        reportElement.style.height = '210mm';
        reportElement.style.boxSizing = 'border-box';
        reportElement.style.overflow = 'hidden';
        
        // Haal alle tourstrecken op
        const tourstrecken = getTourstrecken();
        
        // Bepaal hoeveel tourstrecken er per pagina passen
        // Voor A4 landscape met kleinere marges kunnen we 9 tourstrecken tonen
        const streckenPerPage = 9;
        
        // Als er meer tourstrecken zijn dan op één pagina passen,
        // moeten we de tourstrecken verdelen over meerdere pagina's
        if (tourstrecken.length > streckenPerPage) {
            // Verwijder de bestaande tourstrecken tabel
            const tableContainer = reportElement.querySelector('.fahrbefehl-route-container');
            if (tableContainer) {
                tableContainer.innerHTML = '';
                
                // Verdeel de tourstrecken over pagina's
                for (let i = 0; i < tourstrecken.length; i += streckenPerPage) {
                    // Maak een paginacontainer
                    const pageContainer = document.createElement('div');
                    pageContainer.className = 'pdf-page';
                    pageContainer.style.width = '100%';
                    pageContainer.style.padding = '5mm';
                    pageContainer.style.boxSizing = 'border-box';
                    
                    // Voeg een page break toe tussen pagina's (behalve de eerste)
                    if (i > 0) {
                        pageContainer.style.pageBreakBefore = 'always';
                        
                        // Voeg een herhalende header toe voor vervolgpagina's
                        const headerClone = document.createElement('div');
                        headerClone.className = 'fahrbefehl-header';
                        headerClone.style.marginBottom = '5mm';
                        headerClone.innerHTML = `
                            <img src="${logoImage}" alt="Otto Spedition Logo" class="fahrbefehl-logo" />
                            <div class="fahrbefehl-title-container">
                                <div class="fahrbefehl-title">Fahrbefehl (vervolg)</div>
                                <div class="fahrbefehl-tournummer">${tourDetails.tournummer}</div>
                            </div>
                            <span class="empty-space"></span>
                            <div class="fahrbefehl-qrcode">
                                <img src="${generateQRCode()}" alt="Tour QR Code" width="75" height="75" />
                            </div>
                        `;
                        pageContainer.appendChild(headerClone);
                    }
                    
                    // Maak een nieuwe tabel voor deze pagina
                    const table = document.createElement('table');
                    table.className = 'fahrbefehl-route-table';
                    table.style.fontSize = '8pt'; // Kleinere lettergrootte voor PDF
                    table.style.width = '100%';
                    
                    // Voeg de tabelheader toe
                    const thead = document.createElement('thead');
                    thead.innerHTML = `
                        <tr>
                            <th width="3%">Nr:</th>
                            <th width="25%">Adresse:</th>
                            <th width="10%">Anfahrt:</th>
                            <th width="15%">Waren:</th>
                            <th width="10%">Temp.:</th>
                            <th width="7%">Menge:</th>
                            <th width="10%">Verpackung:</th>
                            <th width="7%">Strecke in Kilometer</th>
                            <th style="text-align:center;vertical-align:middle;width:50%;max-width:50%;padding-left:8px;padding-right:8px;">
                                <div style="display:flex;justify-content:center;align-items:center;width:100%;">
                                    <div style="width:100%;max-width:100%;text-align:center;margin:0 auto;">
                                        Kommentar / Bemerkung:
                                    </div>
                                </div>
                            </th>
                        </tr>
                    `;
                    table.appendChild(thead);
                    
                    // Voeg de tabelrijen toe voor deze pagina
                    const tbody = document.createElement('tbody');
                    
                    // Bereken het aantal tourstrecken voor deze pagina
                    const pageStrecken = tourstrecken.slice(i, i + streckenPerPage);
                    
                    // Voeg elke tourstrecke toe aan de tabel
                    pageStrecken.forEach((strecke, index) => {
                        const warenType = strecke.waren === 'Sonstiges' && strecke.sonstiges_waren ? 
                            strecke.sonstiges_waren : strecke.waren;
                        const leergutInfo = strecke.waren === 'Leergut' && strecke.leergut_info ? 
                            ` (${strecke.leergut_info})` : '';
                        
                        const tr = document.createElement('tr');
                        
                        // Bereken het echte index nummer (gebaseerd op de originele positie)
                        const realIndex = i + index;
                        
                        // Find the tag type for the current row:
                        const tagType = strecke.laden_liefern === 'touranfang' ? 'tour-start'
                            : strecke.laden_liefern === 'laden' ? 'laden'
                            : strecke.laden_liefern === 'liefern' ? 'liefern'
                            : strecke.laden_liefern === 'laden_und_liefern' ? 'laden-liefern'
                            : (strecke.laden_liefern && strecke.laden_liefern.includes('tourende')) || realIndex === tourstrecken.length - 1 ? 'tour-end'
                            : '';
                        const tagLabel = getTagLabel(strecke.laden_liefern);
                        
                        tr.innerHTML = `
                            <td style="${getPdfTagStyle(tagType)}">
                                <span style="font-weight:500;text-transform:uppercase;letter-spacing:0.25px;">${tagLabel}</span>
                            </td>
                            <td>
                                ${strecke.expand?.abholadresse ? 
                                    `<strong>${strecke.expand.abholadresse.kurzname || strecke.expand.abholadresse.firma_pers || 'Onbekend'}</strong><br />
                                    ${strecke.expand.abholadresse.strasse || 'Geen straat'}<br />
                                    ${strecke.expand.abholadresse.plz || ''} ${strecke.expand.abholadresse.ort || ''}, ${strecke.expand.abholadresse.land?.name || ''}` : 
                                strecke.adresse ? 
                                    `<strong>${strecke.adresse.kurzname || strecke.adresse.firma_pers || 'Onbekend'}</strong><br />
                                    ${strecke.adresse.strasse || ''}<br />
                                    ${strecke.adresse.plz || ''} ${strecke.adresse.ort || ''}` : 
                                    '<strong>Geen adres beschikbaar</strong>'}
                            </td>
                            <td>
                                ${formatDateShort(tourDetails.tourdatum)}<br />
                                ${formatTimeShort(strecke.erwartete_ankunftzeit || strecke.abholzeit || '--:--')}
                            </td>
                            <td>
                                ${warenType || 'Onbekend'}${leergutInfo}
                            </td>
                            <td>
                                ${strecke.temperatur_anforderungen || strecke.temperatur || '-'}
                            </td>
                            <td>
                                ${strecke.menge || '-'}
                                ${strecke.gewicht ? `<div>${strecke.gewicht}</div>` : ''}
                            </td>
                            <td>
                                ${strecke.verpackungsart || '-'}
                            </td>
                            <td style="text-align:center;vertical-align:middle;width:7%;max-width:7%;">${strecke.strecke_kilometer || strecke.kilometer || '-'}</td>
                            <td style="text-align:center;vertical-align:middle;width:50%;max-width:50%;padding-left:8px;padding-right:8px;">
                                <div style="display:flex;justify-content:center;align-items:center;width:100%;">
                                    <div style="width:100%;max-width:100%;text-align:center;margin:0 auto;">
                                        <span class="kommentar-label">Kommentar:</span>
                                        <span class="kommentar-value">{strecke.comment || strecke.kommentar}</span>
                                    </div>
                                </div>
                            </td>
                        `;
                        
                        tbody.appendChild(tr);
                    });
                    
                    table.appendChild(tbody);
                    pageContainer.appendChild(table);
                    tableContainer.appendChild(pageContainer);
                }
            } else {
                // Als er maar één pagina is, voeg padding toe aan de bestaande container
                const container = reportElement.querySelector('.fahrbefehl-report');
                if (container) {
                    container.style.padding = '5mm';
                }
            }
        }
        
        // Configuratie voor html2pdf
        const options = {
            margin: 0, // Geen marges
            filename: `Fahrbefehl-${tourDetails.tournummer}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { 
                scale: 2, // Hogere resolutie voor betere kwaliteit
                useCORS: true,
                logging: false,
                width: 297 * 3.78, // A4 breedte in pixels (297mm * 3.78 pixels per mm)
                height: 210 * 3.78 // A4 hoogte in pixels
            },
            jsPDF: { 
                unit: 'mm', 
                format: 'a4', 
                orientation: 'landscape',
                compress: true,
                precision: 16
            },
            pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
        };
        
        // Genereer de PDF
        html2pdf().set(options).from(reportElement).save();
    };

    // Genereert een QR code URL voor de tour
    const generateQRCode = () => {
        // In een echte implementatie zou je hier een echte QR code genereren
        // Voor nu gebruiken we een placeholder QR code service
        const qrData = `${tourDetails.tournummer}`;
        return `https://api.qrserver.com/v1/create-qr-code/?size=80x80&data=${encodeURIComponent(qrData)}`;
    };

    // Get tourstrecken data with improved error handling
    const getTourstrecken = useCallback(() => {
        if (!tourDetails) {
            console.log('No tour details available');
            return [];
        }

        console.log('Getting tourstrecken from tourDetails:', tourDetails);
        
        // Handle case where tourstrecken is not available
        if (!tourDetails.tourstrecken) {
            console.log('No tourstrecken data in tourDetails');
            return [];
        }
        
        // Handle different data structures
        let tourstreckenData;
        
        try {
            // If it's a string, try to parse it
            if (typeof tourDetails.tourstrecken === 'string') {
                try {
                    tourstreckenData = JSON.parse(tourDetails.tourstrecken);
                    console.log('Parsed tourstrecken from string:', tourstreckenData);
                } catch (error) {
                    console.error('Error parsing tourstrecken string:', error);
                    tourstreckenData = [];
                }
            } else if (Array.isArray(tourDetails.tourstrecken)) {
                // If it's already an array, use it directly
                tourstreckenData = tourDetails.tourstrecken;
                console.log('Using tourstrecken array directly:', tourstreckenData);
            } else {
                // If it's something else, log it and return an empty array
                console.error('Unexpected tourstrecken data type:', typeof tourDetails.tourstrecken);
                tourstreckenData = [];
            }
            
            // Ensure each tourstrecke has the necessary properties and sort them
            const processedTourstrecken = tourstreckenData.map(strecke => {
                // Ensure all required properties exist
                const processedStrecke = {
                    ...strecke,
                    volgnummer: strecke.volgnummer || strecke.position || strecke.volgnummer,
                    position: strecke.position || strecke.volgnummer || strecke.position,
                    laden_liefern: strecke.laden_liefern || 'laden',
                    laden_card: strecke.laden_card || {},
                    liefern_card: strecke.liefern_card || {},
                    expand: strecke.expand || { 
                        adresse: strecke.expand?.adresse || {
                            kurzname: `Adresse ${strecke.volgnummer}`,
                            firma_pers: '',
                            strasse: '',
                            plz: '',
                            ort: ''
                        }
                    }
                };
                
                // Log the processed strecke for debugging
                console.log(`Processed tourstrecke ${strecke.volgnummer}:`, processedStrecke);
                
                return processedStrecke;
            });
            
            // Sort the tourstrecken by position/volgnummer
            const sortedTourstrecken = processedTourstrecken.sort((a, b) => 
                (a.position || a.volgnummer || 0) - (b.position || b.volgnummer || 0)
            );
            
            console.log('Final sorted tourstrecken:', sortedTourstrecken);
            return sortedTourstrecken;
        } catch (error) {
            console.error('Error processing tourstrecken:', error);
            return [];
        }
    }, [tourDetails]);

    // Get tourstrecken for current page with debug logging
    const getCurrentPageTourstrecken = useCallback(() => {
        const allTourstrecken = getTourstrecken();
        console.log('All tourstrecken:', allTourstrecken);
        
        const start = (currentPage - 1) * streckenPerPage;
        const end = start + streckenPerPage;
        const pageTourstrecken = allTourstrecken.slice(start, end);
        
        console.log(`Page ${currentPage} tourstrecken (${start}-${end}):`, pageTourstrecken);
        return pageTourstrecken;
    }, [currentPage, streckenPerPage, getTourstrecken]);

    // Process all tourstrecken to ensure they have card data
    useEffect(() => {
        if (tourDetails && tourDetails.tourstrecken) {
            // If tourstrecken already has the correct structure, don't modify it
            const tourstreckenData = typeof tourDetails.tourstrecken === 'string' 
                ? JSON.parse(tourDetails.tourstrecken) 
                : tourDetails.tourstrecken;
            
            // Check if the data already has card structures
            const hasCardStructure = tourstreckenData.some(strecke => 
                strecke.laden_card || strecke.liefern_card
            );
            
            // Only process if needed
            if (!hasCardStructure) {
                const updatedTourstrecken = tourstreckenData.map(strecke => {
                    // Create a copy to avoid mutating the original
                    const updatedStrecke = { ...strecke };
                    
                    // Create laden_card if needed
                    if (['touranfang', 'laden', 'laden_und_liefern'].includes(updatedStrecke.laden_liefern) || 
                        (updatedStrecke.laden_liefern === 'tourende' && !updatedStrecke.liefern)) {
                        
                        if (!updatedStrecke.laden_card) {
                            updatedStrecke.laden_card = {
                                waren: updatedStrecke.warenladen || 'Fleisch',
                                temperatur: updatedStrecke.templaden || '',
                                verpackungsart: updatedStrecke.packungladen || 'Kisten',
                                gewicht: updatedStrecke.gewichtladen || '',
                                menge: updatedStrecke.mengeladen || '',
                                hinweise: updatedStrecke.hinweise || ''
                            };
                        } else if (!updatedStrecke.laden_card.temperatur && updatedStrecke.templaden) {
                            // Ensure temperatur is set if templaden exists
                            updatedStrecke.laden_card.temperatur = updatedStrecke.templaden;
                        }
                    }
                    
                    // Create liefern_card if needed
                    if (['liefern', 'laden_und_liefern'].includes(updatedStrecke.laden_liefern) || 
                        (updatedStrecke.laden_liefern === 'tourende' && updatedStrecke.liefern)) {
                        
                        if (!updatedStrecke.liefern_card) {
                            updatedStrecke.liefern_card = {
                                waren: updatedStrecke.warenliefern || 'Fleisch',
                                temperatur: updatedStrecke.templiefern || '',
                                verpackungsart: updatedStrecke.packungliefern || 'Kisten',
                                gewicht: updatedStrecke.gewichtliefern || '',
                                menge: updatedStrecke.mengeliefern || '',
                                hinweise: updatedStrecke.hinweise || ''
                            };
                        } else if (!updatedStrecke.liefern_card.temperatur && updatedStrecke.templiefern) {
                            // Ensure temperatur is set if templiefern exists
                            updatedStrecke.liefern_card.temperatur = updatedStrecke.templiefern;
                        }
                    }
                    
                    return updatedStrecke;
                });
                
                // Create a new instance of the collection to avoid auto-cancellation issues
                const recordService = pb.collection('tourplanung');
                recordService.client.autoCancellation = false;
                
                setTourDetails(prev => ({
                    ...prev,
                    tourstrecken: updatedTourstrecken
                }));
            }
        }
    }, [tourDetails]);

    useEffect(() => {
        if (tourDetails && tourDetails.tourstrecken) {
            // Removed unused code for pagination calculation
            // We're using direct calculations in the render function
        }
    }, [tourDetails, getTourstrecken]);

    // Add debug logging to the render section
    useEffect(() => {
        if (tourDetails) {
            console.log('Current tourDetails:', tourDetails);
            console.log('Tourstrecken type:', typeof tourDetails.tourstrecken);
            console.log('Tourstrecken value:', tourDetails.tourstrecken);
        }
    }, [tourDetails]);

    // Add debug logging for the tourstrecken data
    useEffect(() => {
        if (tourDetails && tourDetails.tourstrecken) {
            const tourstrecken = getTourstrecken();
            console.log('Processed tourstrecken:', tourstrecken);
            
            // Check for temperature fields
            tourstrecken.forEach(strecke => {
                console.log(`Tourstrecke ${strecke.volgnummer}:`, {
                    temperatur: strecke.temperatur,
                    laden_card: strecke.laden_card,
                    liefern_card: strecke.liefern_card,
                    templaden: strecke.templaden,
                    templiefern: strecke.templiefern
                });
            });
        }
    }, [tourDetails, getTourstrecken]);

    // Function to check if a card has actual data
    const hasCardData = (card) => {
        // Exclude temperatur from the check so we can still show empty cards if needed
        const cardWithoutTemp = { ...card };
        delete cardWithoutTemp.temperatur;
        return Object.values(cardWithoutTemp).some(value => value !== '' && value !== null && value !== undefined);
    };

    // Function to ensure we always show a section if it has temperature data
    const shouldShowCard = useCallback((card, type, displayType) => {
        if (!card) return false;
        
        // For tourende, only show liefern
        if (displayType === 'tourende') {
            return type === 'liefern';
        }
        
        // Check if card has any data (excluding temperatur)
        const hasData = hasCardData(card);
        
        // For empty cards, only show if it's the right type for the display type
        if (!hasData) {
            if (displayType === 'laden') return type === 'laden';
            if (displayType === 'liefern') return type === 'liefern';
            if (displayType === 'laden_und_liefern') return true;
            return false;
        }
        
        return true;
    }, []);

    // Calculate total kilometers from all tourstrecken
    const calculateTotalKilometers = useCallback(() => {
        const tourstrecken = getTourstrecken();
        if (!tourstrecken || tourstrecken.length === 0) return 0;
        
        let totalKm = 0;
        tourstrecken.forEach(strecke => {
            // Check all possible fields for kilometer data
            const kmValue = strecke.strecke_kilometer || strecke.kilometer || 0;
            totalKm += parseFloat(kmValue) || 0;
        });
        
        return totalKm.toFixed(1);
    }, [getTourstrecken]);

    // Enhanced Tour Overview Section - Now the main display for tour route information
    const renderTourRoute = useCallback(() => {
        const tourstrecken = getCurrentPageTourstrecken();
        
        if (!tourstrecken || tourstrecken.length === 0) {
            return (
                <div className="no-tourstrecken">
                    <p>Keine Tourstrecken verfügbar</p>
                </div>
            );
        }
        
        return (
            <>
                <div className="timeline-container">
                    {tourstrecken.map((strecke, index) => {
                        // Get the original index in the full array
                        const allTourstrecken = getTourstrecken();
                        
                        // Determine if this is the last tourstrecke in the full array
                        const isLastTourstrecke = index === allTourstrecken.length - 1;
                        
                        // For the last tourstrecke, we'll always show it as tourende
                        const displayType = isLastTourstrecke ? 'tourende' : strecke.laden_liefern;
                        
                        // Format the time for better readability
                        const formattedTime = strecke.erwartete_ankunftzeit 
                            ? new Date(strecke.erwartete_ankunftzeit).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
                            : '--:--';
                        
                        // Get address information
                        const address = strecke.expand?.adresse || {};
                        const addressName = address.kurzname || address.firma_pers || `Adresse ${strecke.volgnummer || index + 1}`;
                        const kundeKurzname = strecke.kunde_kurzname || (strecke.expand?.kunde?.kurzname) || '';
                        const auftraggeber = strecke.auftraggeber || (strecke.expand?.auftraggeber?.name) || '';
                        
                        return (
                            <div key={index} className={`fahrbefehl-stop-card ${displayType}-card`}>
                                <div className="stop-card-grid">
                                    {/* Left column - Stop info and address */}
                                    <div className="stop-info-column">
                                        <div className="stop-header">
                                            <div className="stop-number">{strecke.volgnummer || index + 1}</div>
                                            <div className="stop-type">
                                                <span className={`tag ${getTagClass(displayType)}`}>{getTagLabel(displayType)}</span>
                                            </div>
                                            <div className="stop-time">
                                                <span className="ankunft-label">Ankunft:</span>
                                                <span className="ankunft-value">{formatDateShort(strecke.erwartete_ankunftzeit)} {formatTimeShort(strecke.erwartete_ankunftzeit)}</span>
                                            </div>
                                        </div>
                                        
                                        <div className="stop-address">
                                            <strong>{addressName}</strong>
                                            <div className="client-info">
                                                {kundeKurzname && <span className="kunde-kurzname">Kunde: {kundeKurzname}</span>}
                                                {auftraggeber && <span className="auftraggeber">Auftraggeber: {auftraggeber}</span>}
                                            </div>
                                            <div className="address-details">
                                                {address.strasse && <span>{address.strasse}</span>}
                                                <span>
                                                    {address.plz || ''} {address.ort || ''}
                                                    {address.land?.name && `, ${address.land.name}`}
                                                </span>
                                                {(address.telefon || address.email) && (
                                                    <span className="address-contact">
                                                        {address.telefon && <span>Tel: {address.telefon}</span>}
                                                        {address.telefon && address.email && <span> | </span>}
                                                        {address.email && <span>Email: {address.email}</span>}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    
                                    {/* Right column - All tourstrecke data */}
                                    <div className="tourstrecke-data-column">
                                        {/* Basic tourstrecke fields */}
                                        <div className="basic-data-grid">
                                            {strecke.ansprechpartner && (
                                                <div className="data-item">
                                                    <span className="data-label">Ansprechp.:</span>
                                                    <span className="data-value">{strecke.ansprechpartner}</span>
                                                </div>
                                            )}
                                            {strecke.waren && (
                                                <div className="data-item">
                                                    <span className="data-label">Waren:</span>
                                                    <span className="waren-field">{strecke.waren || '--'}</span>
                                                </div>
                                            )}
                                            {strecke.menge && (
                                                <div className="data-item">
                                                    <span className="data-label">Menge:</span>
                                                    <span className="data-value">{strecke.menge}</span>
                                                </div>
                                            )}
                                            {strecke.temperatur && (
                                                <div className="data-item">
                                                    <span className="data-label">Temp:</span>
                                                    <span className="data-value temperature-value">{strecke.temperatur}</span>
                                                </div>
                                            )}
                                            {(strecke.kilometer || strecke.strecke_kilometer) && (
                                                <div className="tourstrecke-items">
                                                    <div className="tourstrecke-item-1">
                                                        <span className="km-label">Strecke in Km:</span>
                                                        <span className="km-value">{strecke.strecke_kilometer || strecke.kilometer}</span>
                                                    </div>
                                                    <div className="tourstrecke-item-2">
                                                    {(strecke.comment || strecke.kommentar) && (
                                                        <span className="kommentar-label">
                                                            Kommentar:
                                                            <span className="kommentar-value">{strecke.comment || strecke.kommentar}</span>
                                                        </span>
                                                    )}
                                                    </div>
                                                </div>
                                            )}
                                            {strecke.hinweise && (
                                                <div className="data-item hinweise-item">
                                                    <span className="data-label">Hinweise:</span>
                                                    <span className="data-value hinweise-value">{strecke.hinweise}</span>
                                                </div>
                                            )}
                                        </div>
                                        
                                        {/* Always use the Laden and Liefern card layout */}
                                        <div className="laden-liefern-container">
                                            {/* Laden section - only show if needed */}
                                            {strecke.laden_card && shouldShowCard(strecke.laden_card, 'laden', displayType) && (
                                                <div className="section-container laden-section">
                                                    <div className="section-header">Laden</div>
                                                    <div className="section-data-grid">
                                                        {strecke.laden_card.ladedatum && (
                                                            <div className="data-item">
                                                                <span className="data-label">Datum:</span>
                                                                <span className="data-value">{formatDate(strecke.laden_card.ladedatum)}</span>
                                                            </div>
                                                        )}
                                                        {strecke.laden_card.ladezeit && (
                                                            <div className="data-item">
                                                                <span className="data-label">Zeit:</span>
                                                                <span className="data-value">{strecke.laden_card.ladezeit}</span>
                                                            </div>
                                                        )}
                                                        {strecke.laden_card.referenz && (
                                                            <div className="data-item">
                                                                <span className="data-label">Ref:</span>
                                                                <span className="data-value">{strecke.laden_card.referenz}</span>
                                                            </div>
                                                        )}
                                                        {strecke.laden_card.waren && (
                                                            <div className="data-item">
                                                                <span className="data-label">Waren:</span>
                                                                <span className="data-value">{strecke.laden_card.waren}</span>
                                                            </div>
                                                        )}
                                                        {strecke.laden_card.menge && (
                                                            <div className="data-item">
                                                                <span className="data-label">Menge:</span>
                                                                <span className="data-value">{strecke.laden_card.menge}</span>
                                                            </div>
                                                        )}
                                                        {strecke.laden_card.gewicht && (
                                                            <div className="data-item">
                                                                <span className="data-label">Gewicht:</span>
                                                                <span className="data-value">{strecke.laden_card.gewicht}</span>
                                                            </div>
                                                        )}
                                                        {strecke.laden_card.lademeter && (
                                                            <div className="data-item">
                                                                <span className="data-label">Ladem:</span>
                                                                <span className="data-value">{strecke.laden_card.ladekilometer}</span>
                                                            </div>
                                                        )}
                                                        {strecke.laden_card.paletten && (
                                                            <div className="data-item">
                                                                <span className="data-label">Pal:</span>
                                                                <span className="data-value">{strecke.laden_card.paletten}</span>
                                                            </div>
                                                        )}
                                                        {strecke.laden_card.verpackungsart && (
                                                            <div className="data-item">
                                                                <span className="data-label">Verpackung:</span>
                                                                <span className="data-value">{strecke.laden_card.verpackungsart}</span>
                                                            </div>
                                                        )}
                                                        {/* Always show temperature for Laden, even if empty */}
                                                        <div className="data-item">
                                                            <span className="data-label">Temp:</span>
                                                            <span className="data-value temperature-value">
                                                                {strecke.laden_card.temperatur || strecke.templaden || '—'} {(strecke.laden_card.temperatur || strecke.templaden) ? '' : ''}
                                                            </span>
                                                        </div>
                                                        {strecke.laden_card.hinweise && (
                                                            <div className="data-item hinweise-item">
                                                                <span className="data-label">Hinweise:</span>
                                                                <span className="data-value hinweise-value">{strecke.laden_card.hinweise}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                            
                                            {/* Liefern section - only show if needed */}
                                            {strecke.liefern_card && shouldShowCard(strecke.liefern_card, 'liefern', displayType) && (
                                                <div className="section-container liefern-section">
                                                    <div className="section-header">Liefern</div>
                                                    <div className="section-data-grid">
                                                        {strecke.liefern_card.lieferdatum && (
                                                            <div className="data-item">
                                                                <span className="data-label">Datum:</span>
                                                                <span className="data-value">{formatDate(strecke.liefern_card.lieferdatum)}</span>
                                                            </div>
                                                        )}
                                                        {strecke.liefern_card.lieferzeit && (
                                                            <div className="data-item">
                                                                <span className="data-label">Zeit:</span>
                                                                <span className="data-value">{strecke.liefern_card.lieferzeit}</span>
                                                            </div>
                                                        )}
                                                        {strecke.liefern_card.referenz && (
                                                            <div className="data-item">
                                                                <span className="data-label">Ref:</span>
                                                                <span className="data-value">{strecke.liefern_card.referenz}</span>
                                                            </div>
                                                        )}
                                                        {strecke.liefern_card.waren && (
                                                            <div className="data-item">
                                                                <span className="data-label">Waren:</span>
                                                                <span className="data-value">{strecke.liefern_card.waren}</span>
                                                            </div>
                                                        )}
                                                        {strecke.liefern_card.menge && (
                                                            <div className="data-item">
                                                                <span className="data-label">Menge:</span>
                                                                <span className="data-value">{strecke.liefern_card.menge}</span>
                                                            </div>
                                                        )}
                                                        {strecke.liefern_card.gewicht && (
                                                            <div className="data-item">
                                                                <span className="data-label">Gewicht:</span>
                                                                <span className="data-value">{strecke.liefern_card.gewicht}</span>
                                                            </div>
                                                        )}
                                                        {strecke.liefern_card.lademeter && (
                                                            <div className="data-item">
                                                                <span className="data-label">Ladem:</span>
                                                                <span className="data-value">{strecke.liefern_card.lademeter}</span>
                                                            </div>
                                                        )}
                                                        {strecke.liefern_card.paletten && (
                                                            <div className="data-item">
                                                                <span className="data-label">Pal:</span>
                                                                <span className="data-value">{strecke.liefern_card.paletten}</span>
                                                            </div>
                                                        )}
                                                        {strecke.liefern_card.verpackungsart && (
                                                            <div className="data-item">
                                                                <span className="data-label">Verpackung:</span>
                                                                <span className="data-value">{strecke.liefern_card.verpackungsart}</span>
                                                            </div>
                                                        )}
                                                        {/* Always show temperature for Liefern, even if empty */}
                                                        <div className="data-item">
                                                            <span className="data-label">Temp:</span>
                                                            <span className="data-value temperature-value">
                                                                {strecke.liefern_card.temperatur || strecke.templiefern || '—'} {(strecke.liefern_card.temperatur || strecke.templiefern) ? '' : ''}
                                                            </span>
                                                        </div>
                                                        {strecke.liefern_card.hinweise && (
                                                            <div className="data-item hinweise-item">
                                                                <span className="data-label">Hinweise:</span>
                                                                <span className="data-value hinweise-value">{strecke.liefern_card.hinweise}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
                
                {/* Pagination controls */}
                {getTourstrecken().length > streckenPerPage && (
                    <div className="pagination">
                        <button 
                            className="pagination-button"
                            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                            disabled={currentPage === 1}
                        >
                            ←
                        </button>
                        <div className="pagination-info">
                            Seite {currentPage} von {Math.ceil(getTourstrecken().length / streckenPerPage)}
                        </div>
                        <button 
                            className="pagination-button"
                            onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(getTourstrecken().length / streckenPerPage)))}
                            disabled={currentPage === Math.ceil(getTourstrecken().length / streckenPerPage)}
                        >
                            →
                        </button>
                    </div>
                )}
            </>
        );
    }, [currentPage, getCurrentPageTourstrecken, getTourstrecken, streckenPerPage, shouldShowCard]);

    const totalTourstrecken = useMemo(() => {
        const tourstrecken = getTourstrecken();
        return tourstrecken ? tourstrecken.length : 0;
    }, [getTourstrecken]);

    const totalPages = useMemo(() => {
        return Math.ceil(totalTourstrecken / streckenPerPage);
    }, [totalTourstrecken, streckenPerPage]);

    const goToNextPage = useCallback(() => {
        if (currentPage < totalPages) {
            setCurrentPage(prev => prev + 1);
        }
    }, [currentPage, totalPages]);

    const goToPrevPage = useCallback(() => {
        if (currentPage > 1) {
            setCurrentPage(prev => prev - 1);
        }
    }, [currentPage]);

    return (
        <div className="modal-report">
            <div className="modal-body">
                {loading ? (
                    <div className="loading">Laden van tourgegevens...</div>
                ) : error ? (
                    <div className="error">{error}</div>
                ) : (
                    <div className="report-container">
                        <div className="report-actions">
                            <button className="print-button" onClick={handleExportPDF}>
                                <FaPrint /> - PDF Drucken
                            </button>
                            <button className="cancel-button" onClick={onClose}>
                                <FaWindowClose /> - Schließen
                            </button>
                        </div>
                        
                        <div className="fahrbefehl-report" ref={reportRef}>
                            <div className="fahrbefehl-header">
                                <img src={logoImage} alt="Otto Spedition Logo" className="fahrbefehl-logo" />
                                <span className="empty-space"></span>
                                <div className="fahrbefehl-title-container">
                                    <div className="fahrbefehl-title">Fahrbefehl</div>
                                    <div className="fahrbefehl-tournummer">{tourDetails.tournummer}</div>
                                </div>
                                <span className="empty-space"></span>
                                <div className="fahrbefehl-qrcode">
                                    <img src={generateQRCode()} alt="Tour QR Code" width="75" height="75" />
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
                                            <td width="25%">
                                                {(() => {
                                                    // Try all possible sources for kunde name
                                                    if (tourDetails.expand?.kunde?.kurzname) {
                                                        return tourDetails.expand.kunde.kurzname;
                                                    } else if (tourDetails.kunde_kurzname) {
                                                        return tourDetails.kunde_kurzname;
                                                    } else if (typeof tourDetails.kunde === 'object' && tourDetails.kunde?.kurzname) {
                                                        return tourDetails.kunde.kurzname;
                                                    } else if (typeof tourDetails.kunde === 'string') {
                                                        return tourDetails.kunde;
                                                    } else {
                                                        return '-';
                                                    }
                                                })()}
                                                {tourDetails.kundenreferenz ? ` (${tourDetails.kundenreferenz})` : ''}
                                            </td>
                                        </tr>
                                        <tr>
                                            <td><strong>Fahrer:</strong></td>
                                            <td>{tourDetails.fahrer || '-'}</td>
                                            <td><strong>Fahrzeug ( Auflieger ):</strong></td>
                                            <td>
                                                {tourDetails.fahrzeug || '-'} ( {tourDetails.auflieger || ''} )
                                            </td>
                                        </tr>
                                        <tr>
                                            <td><strong>Tourdatum:</strong></td>
                                            <td>{formatDate(tourDetails.tourdatum)}</td>
                                            <td><strong>Gesamtkilometer:</strong></td>
                                            <td className='subtitle-km'>{calculateTotalKilometers()} km</td>
                                        </tr>
                                        {tourDetails.tourkommentare && (
                                            <tr className='subtitle-kommentar'>
                                                <td colSpan="1"><strong>Kommentare:</strong></td>
                                                <td colSpan="3">{tourDetails.tourkommentare}</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Enhanced Tour Overview Section */}
                            <div className="fahrbefehl-section tour-route">
                                <h3>Tourübersicht</h3>
                                {renderTourRoute()}
                            </div>

                            <div className="fahrbefehl-footer">
                                Bitte alle Belege (Fahrerchecklist, Fahrbefehl, Lieferscheine) fotografieren und an Verwaltung senden.
                            </div>
                        </div>
                    </div>
                )}
            </div>
            

            <div className="pagination-controls">
                <div className="pagination-info">
                    Seite {currentPage} von {totalPages}
                </div>
                <div className="pagination-buttons">
                    <button 
                        className="pagination-button prev-button" 
                        onClick={goToPrevPage}
                        disabled={currentPage <= 1}
                    >
                        Vorherige Seite
                    </button>
                    <button 
                        className="pagination-button next-button" 
                        onClick={goToNextPage}
                        disabled={currentPage >= totalPages}
                    >
                        Nächste Seite
                    </button>
                </div>
            </div>
        </div>
    );
};

// Define prop types for the component
ModalReportTouren.propTypes = {
    tourData: PropTypes.shape({
        id: PropTypes.string,
        tournummer: PropTypes.string,
        datum: PropTypes.string,
        fahrer: PropTypes.string,
        kunde: PropTypes.string,
        tourstrecken: PropTypes.oneOfType([
            PropTypes.string,
            PropTypes.array
        ]),
        auftragsbeschreibung: PropTypes.string,
        besonderheiten: PropTypes.string
    }).isRequired,
    onClose: PropTypes.func.isRequired
};

export default ModalReportTouren;
