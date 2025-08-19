import { useState, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import pb from '@services/pocketbase';
import '@components/Rechnung/ModuleRechnungen.css';
import logoImage from '@assets/eo-logo.png';
import html2pdf from 'html2pdf.js';
import { FaPrint, FaWindowClose } from 'react-icons/fa';
import companyRechnungsdaten from '@components/companydaten/company_rechnungsdaten.json';

const ModalReportRechnung = ({ rechnungData, onClose }) => {
    // Destructure company data to create individual variables
    const {
        companyname,
        companyceo,
        companystrasse,
        companyplz,
        companyort,
        companyland,
        companyemail,
        companyphone,
        companysteuerid,
        companysteuernr,
        companyfinanzdaten: {
            bankname,
            bankiban,
            bankbic
        } = {},
        rechnungdaten: {
            title,
            thx,
            text1,
            text2
        } = {}
    } = companyRechnungsdaten;

    const [loading, setLoading] = useState(true);
    const [rechnungDetails, setRechnungDetails] = useState(null);
    const [error, setError] = useState(null);
    const [zahlungsbedingung, setZahlungsbedingung] = useState(null);
    const reportRef = useRef(null);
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

    // Load invoice data with expanded kunde information
    useEffect(() => {
        if (rechnungData && rechnungData.id) {
            const fetchRechnungDetails = async () => {
                try {
                    // Create a new instance of the collection to avoid auto-cancellation issues
                    const recordService = pb.collection('rechnung');
                    recordService.client.autoCancellation = false;
                    
                    console.log('Fetching invoice details with ID:', rechnungData.id);
                    
                    // Fetch invoice details with expanded relations
                    const record = await recordService.getOne(rechnungData.id, {
                        expand: 'kundennummer,zahlungsfrist'
                    });
                    
                    if (isMounted.current) {
                        console.log('Fetched invoice details:', record);
                        setRechnungDetails(record);
                        
                        // If zahlungsfrist is set, fetch the zahlungsbedingung details
                        if (record.zahlungsfrist) {
                            try {
                                const zahlungsbedingungService = pb.collection('zahlungsbedingung');
                                zahlungsbedingungService.client.autoCancellation = false;
                                
                                const zahlungsbedingungRecord = await zahlungsbedingungService.getOne(record.zahlungsfrist);
                                
                                if (isMounted.current) {
                                    console.log('Fetched zahlungsbedingung:', zahlungsbedingungRecord);
                                    setZahlungsbedingung(zahlungsbedingungRecord);
                                }
                            } catch (zahlungsbedingungError) {
                                console.error('Error fetching zahlungsbedingung:', zahlungsbedingungError);
                            }
                        } else if (record.expand && record.expand.zahlungsfrist) {
                            // If zahlungsfrist is already expanded, use that data
                            console.log('Using expanded zahlungsfrist data:', record.expand.zahlungsfrist);
                            setZahlungsbedingung(record.expand.zahlungsfrist);
                        }
                        
                        setLoading(false);
                    }
                } catch (error) {
                    console.error('Error fetching invoice details:', error);
                    if (isMounted.current) {
                        setError('Fehler beim Laden der Rechnungsdaten');
                        setLoading(false);
                    }
                }
            };
            
            fetchRechnungDetails();
        }
    }, [rechnungData]);

    // Format date function
    const formatDate = (dateString) => {
        if (!dateString) return '-';
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
        } catch (error) {
            console.error('Error formatting date:', error);
            return dateString || '-';
        }
    };

    // Get positions from rechnungspositionen and split into pages if needed
    const getRechnungspositionen = () => {
        if (!rechnungDetails || !rechnungDetails.rechnungspositionen) {
            // Return 7 empty positions if no data
            return {
                firstPage: Array(7).fill().map(() => ({
                    leistung: '',
                    leistungsdatum: '',
                    beschreibung: '',
                    gesamtbetrag: ''
                })),
                secondPage: [],
                hasMultiplePages: false
            };
        }
        
        let positionen;
        
        try {
            // If it's a string, try to parse it
            if (typeof rechnungDetails.rechnungspositionen === 'string') {
                positionen = JSON.parse(rechnungDetails.rechnungspositionen);
            } else if (Array.isArray(rechnungDetails.rechnungspositionen)) {
                // If it's already an array, use it directly
                positionen = rechnungDetails.rechnungspositionen;
            } else {
                console.error('Unexpected rechnungspositionen data type:', typeof rechnungDetails.rechnungspositionen);
                positionen = [];
            }
            
            // Process positions - for info positions, only use info_spallte as beschreibung
            positionen = positionen.map(pos => {
                if (pos.info) {
                    return {
                        leistung: '',
                        leistungsdatum: '',
                        beschreibung: pos.info_spallte || '',
                        gesamtbetrag: '',
                        info: true
                    };
                }
                return pos;
            });
            
            // Check if we need multiple pages (more than 7 positions)
            if (positionen.length <= 7) {
                // If we have fewer than 7 positions, add empty ones to reach 7
                const emptyPositionsNeeded = 7 - positionen.length;
                const emptyPositions = Array(emptyPositionsNeeded).fill().map(() => ({
                    leistung: '',
                    leistungsdatum: '',
                    beschreibung: '',
                    gesamtbetrag: ''
                }));
                
                return {
                    firstPage: [...positionen, ...emptyPositions],
                    secondPage: [],
                    hasMultiplePages: false
                };
            } else {
                // We have more than 7 positions, split them into pages
                const secondPagePositions = positionen.slice(7);
                
                return {
                    firstPage: positionen.slice(0, 7),
                    secondPage: secondPagePositions,
                    hasMultiplePages: secondPagePositions.length > 0
                };
            }
        } catch (error) {
            console.error('Error processing rechnungspositionen:', error);
            // Return 7 empty positions on error
            return {
                firstPage: Array(7).fill().map(() => ({
                    leistung: '',
                    leistungsdatum: '',
                    beschreibung: '',
                    gesamtbetrag: ''
                })),
                secondPage: [],
                hasMultiplePages: false
            };
        }
    };

    // Function to export the PDF
    const handleExportPDF = () => {
        if (!reportRef.current) return;
        
        // Get invoice positions and check if we need multiple pages
        const { hasMultiplePages, secondPage } = getRechnungspositionen();
        
        // Create a container for all pages
        const container = document.createElement('div');
        
        // Clone the report element for the first page
        const firstPage = reportRef.current.cloneNode(true);
        
        // Set styles for the container
        container.style.width = '210mm';
        container.style.backgroundColor = 'white';
        
        // Ensure each page fills A4 dimensions without margins
        firstPage.style.width = '210mm';
        firstPage.style.height = '297mm';
        firstPage.style.padding = '15mm 15mm';
        firstPage.style.margin = '0';
        firstPage.style.boxSizing = 'border-box';
        firstPage.style.backgroundColor = 'white';
        firstPage.style.position = 'relative';
        firstPage.style.overflow = 'hidden';
        firstPage.style.display = 'flex';
        firstPage.style.flexDirection = 'column';
        
        // Only add page break if we have a second page
        if (hasMultiplePages) {
            firstPage.style.pageBreakAfter = 'always';
        }
        
        // Add the first page to the container
        container.appendChild(firstPage);
        
        // If we need a second page, create and add it
        if (hasMultiplePages && secondPage.length > 0) {
            // Create a second page with the same header but different positions
            const secondPageElement = reportRef.current.cloneNode(true);
            
            // Set the same styles as the first page
            secondPageElement.style.width = '210mm';
            secondPageElement.style.height = '297mm';
            secondPageElement.style.padding = '15mm 15mm';
            secondPageElement.style.margin = '0';
            secondPageElement.style.boxSizing = 'border-box';
            secondPageElement.style.backgroundColor = 'white';
            secondPageElement.style.position = 'relative';
            secondPageElement.style.overflow = 'hidden';
            secondPageElement.style.display = 'flex';
            secondPageElement.style.flexDirection = 'column';
            
            // Update the title to indicate it's the second part
            const titleElement = secondPageElement.querySelector('.rechnung-title h2');
            if (titleElement) {
                titleElement.textContent = `Rechnung: ${rechnungDetails.rechnungsnummer} (2.Teil)`;
            }
            
            // Replace the positions table with only the second page positions
            const positionsTable = secondPageElement.querySelector('.rechnung-positions tbody');
            if (positionsTable) {
                // Clear existing rows
                positionsTable.innerHTML = '';
                
                // Add only the second page positions
                secondPage.forEach(position => {
                    if (position.info) {
                        // Create an info row with info_spallte only in the description column
                        const row = document.createElement('tr');
                        row.className = 'info-row';
                        
                        // Empty cell for leistung
                        const emptyLeistungCell = document.createElement('td');
                        emptyLeistungCell.textContent = '\u00A0';
                        
                        // Empty cell for datum
                        const emptyDatumCell = document.createElement('td');
                        emptyDatumCell.textContent = '\u00A0';
                        
                        // Info cell for beschreibung
                        const infoCell = document.createElement('td');
                        infoCell.className = 'info-cell';
                        infoCell.textContent = position.beschreibung || '\u00A0';
                        
                        // Empty cell for price
                        const emptyPreisCell = document.createElement('td');
                        emptyPreisCell.textContent = '\u00A0';
                        
                        // Add cells to the row
                        row.appendChild(emptyLeistungCell);
                        row.appendChild(emptyDatumCell);
                        row.appendChild(infoCell);
                        row.appendChild(emptyPreisCell);
                        
                        positionsTable.appendChild(row);
                    } else {
                        const row = document.createElement('tr');
                        
                        // Create cells for each field
                        const leistungCell = document.createElement('td');
                        leistungCell.textContent = position.leistung || '\u00A0';
                        
                        const datumCell = document.createElement('td');
                        datumCell.textContent = position.leistungsdatum ? formatDate(position.leistungsdatum) : '\u00A0';
                        
                        const beschreibungCell = document.createElement('td');
                        beschreibungCell.textContent = position.beschreibung || '\u00A0';
                        
                        const preisCell = document.createElement('td');
                        preisCell.className = 'amount';
                        preisCell.textContent = position.gesamtbetrag ? formatCurrency(position.gesamtbetrag) : '\u00A0';
                        
                        // Add cells to the row
                        row.appendChild(leistungCell);
                        row.appendChild(datumCell);
                        row.appendChild(beschreibungCell);
                        row.appendChild(preisCell);
                        
                        // Add row to the table
                        positionsTable.appendChild(row);
                    }
                });
            }
            
            // Hide the summary section on the second page (it should only be on the last page)
            const summarySection = secondPageElement.querySelector('.rechnung-summary');
            if (summarySection) {
                summarySection.style.display = 'none';
            }
            
            // Add the second page to the container
            container.appendChild(secondPageElement);
        }
        
        // Adjust font sizes to ensure everything fits
        const style = document.createElement('style');
        style.textContent = `
            .positions-table { font-size: 11px; }
            .positions-table th, .positions-table td { padding: 5px; }
            .rechnung-footer { font-size: 10px; }
            .company-details { font-size: 9px; }
            @page { size: 210mm 297mm; margin: 0; }
        `;
        container.appendChild(style);
        
        // Configuration for html2pdf
        const options = {
            margin: 0,
            filename: `Rechnung-${rechnungDetails.rechnungsnummer}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { 
                scale: 2, // Higher resolution for better quality
                useCORS: true,
                logging: false,
                windowWidth: 1000 // Ensure consistent rendering
            },
            jsPDF: { 
                unit: 'mm', 
                format: 'a4', 
                orientation: 'portrait',
                compress: true,
                hotfixes: ['px_scaling']
            },
            pagebreak: { mode: 'avoid-all' }
        };
        
        // Generate the PDF from the container with all pages
        html2pdf().set(options).from(container).save();
    };

    // Format currency
    const formatCurrency = (value) => {
        if (value === undefined || value === null) return '-';
        return parseFloat(value).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
    };

    return (
        <div className="modal-report">
            <div className="modal-body">
                {loading ? (
                    <div className="loading">Laden der Rechnungsdaten...</div>
                ) : error ? (
                    <div className="error">{error}</div>
                ) : (
                    <div className="report-container">
                        <div className="report-actions">
                            <button className="print-button" onClick={handleExportPDF}>
                                <FaPrint /> PDF Drucken
                            </button>
                            <button className="cancel-button" onClick={onClose}>
                                <FaWindowClose /> Schließen
                            </button>
                        </div>
                        
                        <div className="rechnung-report" ref={reportRef}>
                            <div className="rechnung-header">
                                <div className="company-info">
                                    <div className="company-name">{companyname} | {companystrasse} | {companyplz} {companyort} | {companyland}</div>
                                </div>
                                <div className="logo-container">
                                    <img src={logoImage} alt={`${companyname} Logo`} className="rechnung-logo" />
                                </div>
                            </div>
                            
                            <div className="rechnung-addresses">
                                <div className="customer-address">
                                    <strong>
                                        {rechnungDetails.kundenname || 'Kunde'}
                                    </strong>
                                    <div>{rechnungDetails.kundenadresse || ''}</div>
                                    <div>
                                        {rechnungDetails.kundenplz || ''} {rechnungDetails.kundenstadt || ''}
                                    </div>
                                    <div>{rechnungDetails.kundenland || 'Deutschland'}</div>
                                </div>
                                
                                <div className="invoice-info">
                                    <div><strong>Rechnung #:</strong> {rechnungDetails.rechnungsnummer}</div>
                                    <div><strong>Datum:</strong> {formatDate(rechnungDetails.rechnungsdatum)}</div>
                                    <div><strong>Zustellung:</strong> per e-Mail</div>
                                </div>
                            </div>
                            
                            <div className="rechnung-title">
                                <h2>Rechnung: {rechnungDetails.rechnungsnummer}</h2>
                            </div>
                            
                            <div className="rechnung-greeting">
                                <p>{title}</p>
                                <p>{thx}</p>
                            </div>
                            
                            <div className="rechnung-positions">
                                <table className="positions-table">
                                    <thead>
                                        <tr>
                                            <th>Leistung</th>
                                            <th>Datum</th>
                                            <th>Referenz / Beschreibung</th>
                                            <th>Preis</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {getRechnungspositionen().firstPage.map((position, index) => (
                                            position.info ? (
                                                <tr key={index} className="info-row">
                                                    <td>{'\u00A0'}</td>
                                                    <td>{'\u00A0'}</td>
                                                    <td className="info-cell">{position.beschreibung || '\u00A0'}</td>
                                                    <td>{'\u00A0'}</td>
                                                </tr>
                                            ) : (
                                                <tr key={index}>
                                                    <td>{position.leistung || '\u00A0'}</td>
                                                    <td>{position.leistungsdatum ? formatDate(position.leistungsdatum) : '\u00A0'}</td>
                                                    <td>{position.beschreibung || '\u00A0'}</td>
                                                    <td className="amount">{position.gesamtbetrag ? formatCurrency(position.gesamtbetrag) : '\u00A0'}</td>
                                                </tr>
                                            )
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            
                            <div className="rechnung-summary">
                                <div className="summary-row">
                                    <div className="summary-label">Zwischensumme</div>
                                    <div className="summary-value">{formatCurrency(rechnungDetails.summe)}</div>
                                </div>
                                <div className="summary-row">
                                    <div className="summary-label">zzgl. MwSt.</div>
                                    <div className="summary-value">USt. {rechnungDetails.mwst}%</div>
                                    <div className="summary-value">{formatCurrency(rechnungDetails.summe * (rechnungDetails.mwst / 100))}</div>
                                </div>
                                <div className="summary-row total-row">
                                    <div className="summary-label">Gesamtsumme</div>
                                    <div className="summary-value">{formatCurrency(rechnungDetails.total)}</div>
                                </div>
                            </div>
                            
                            <div className="rechnung-footer">
                                <div className="payment-terms">
                                    <p>Zahlungsbedingungen: {zahlungsbedingung ? zahlungsbedingung.beschreibung : 'Zahlen ohne Abzüge nach Rechnungseingang'}</p>
                                    <p>{text1}</p>
                                </div>
                                
                                <div className="signature">
                                    <p>{text2}</p>
                                    <div className="signature-line">{companyceo}</div>
                                </div>
                                
                                <div className="company-details">
                                    <div className="company-column">
                                        <p>{companyname}</p>
                                        <p>{companystrasse}</p>
                                        <p>{companyplz} {companyort}</p>
                                        <p>Telefon: {companyphone}</p>
                                        <p>E-Mail: {companyemail}</p>
                                    </div>
                                    <div className="company-column">
                                        <p>{bankname}</p>
                                        <p>IBAN: {bankiban}</p>
                                        <p>BIC: {bankbic}</p>
                                        <p>USt-ID Nr.: {companysteuerid}</p>
                                        <p>Steuer-Nr.: {companysteuernr}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

ModalReportRechnung.propTypes = {
    rechnungData: PropTypes.object.isRequired,
    onClose: PropTypes.func.isRequired
};

export default ModalReportRechnung;
