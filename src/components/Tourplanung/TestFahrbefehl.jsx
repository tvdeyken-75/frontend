import { useState } from 'react';
import ModalReportTouren from './ModalReportTouren';
import '@components/Tourplanung/tourplanung.css';
import '@components/Tourplanung/fahrbefehl-styles.css';   

const TestFahrbefehl = () => {
    const [showModal, setShowModal] = useState(false);
    
    // Test data provided by you
    const testTourData = {  
        id: "test123",
        tournummer: "T-2025-123",
        tourdatum: "2025-03-27",
        tourzeit: "08:00",
        status: "geplant",
        kunde: "Test Kunde",
        fahrer: "Max Mustermann",
        fahrzeug: "MAN TGX",
        auflieger: "Kühlauflieger",
        hinweise: "Test Hinweise",
        tourstrecken: [
            {
                "adresse": "75qxq0lhpyewt94",
                "erwartete_ankunftzeit": "2025-03-27T12:30",
                "gewichtladen": "8T",
                "gewichtliefern": "",
                "hinweise": "",
                "laden_card": {
                    "gewicht": "8T",
                    "hinweise": "",
                    "menge": "",
                    "temperatur_anforderungen": "Max. 18°C",
                    "verpackungsart": "Sonstiges",
                    "waren": "Blumen"
                },
                "laden_liefern": "touranfang",
                "mengeladen": "",
                "mengeliefern": "",
                "packungladen": "Sonstiges",
                "packungliefern": "Kisten",
                "strecke_kilometer": 0,
                "templaden": "Max. 18°C",
                "templiefern": "",
                "volgnummer": 1,
                "warenladen": "Blumen",
                "warenliefern": "Fleisch"
            },
            {
                "adresse": "gq1c528010w3b84",
                "erwartete_ankunftzeit": "2025-03-27T15:30",
                "gewichtladen": "",
                "gewichtliefern": "5t",
                "hinweise": "",
                "laden_card": {
                    "gewicht": "",
                    "hinweise": "",
                    "menge": "580",
                    "temperatur_anforderungen": "Max 4°C",
                    "verpackungsart": "Sonstiges",
                    "waren": "Leergut"
                },
                "laden_liefern": "laden_und_liefern",
                "liefern_card": {
                    "gewicht": "5t",
                    "hinweise": "",
                    "menge": "",
                    "temperatur_anforderungen": "",
                    "verpackungsart": "Sonstiges",
                    "waren": "Blumen"
                },
                "mengeladen": "580",
                "mengeliefern": "",
                "packungladen": "Sonstiges",
                "packungliefern": "Sonstiges",
                "strecke_kilometer": "210",
                "templaden": "Max 4°C",
                "templiefern": "",
                "volgnummer": 2,
                "warenladen": "Leergut",
                "warenliefern": "Blumen"
            },
            {
                "adresse": "75qxq0lhpyewt94",
                "erwartete_ankunftzeit": "2025-03-27T17:30",
                "gewichtladen": "",
                "gewichtliefern": "",
                "hinweise": "",
                "laden_card": {
                    "gewicht": "",
                    "hinweise": "",
                    "menge": "",
                    "temperatur_anforderungen": "",
                    "verpackungsart": "Kisten",
                    "waren": "Fleisch"
                },
                "laden_liefern": "tourende",
                "liefern": true,
                "liefern_card": {
                    "gewicht": "",
                    "hinweise": "",
                    "menge": "850",
                    "temperatur_anforderungen": "",
                    "verpackungsart": "Kisten",
                    "waren": "Leergut"
                },
                "mengeladen": "",
                "mengeliefern": "850",
                "packungladen": "Kisten",
                "packungliefern": "Kisten",
                "strecke_kilometer": 0,
                "templaden": "",
                "templiefern": "",
                "volgnummer": 3,
                "warenladen": "Fleisch",
                "warenliefern": "Leergut"
            }
        ]
    };

    return (
        <div className="test-container">
            <h1>Fahrbefehl Test</h1>
            <button 
                className="button primary-button"
                onClick={() => setShowModal(true)}
            >
                Show Fahrbefehl Report
            </button>
            
            {showModal && (
                <ModalReportTouren 
                    tourData={testTourData} 
                    onClose={() => setShowModal(false)} 
                />
            )}
        </div>
    );
};

export default TestFahrbefehl;
