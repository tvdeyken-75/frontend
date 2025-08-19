import React, { useState, useEffect } from 'react';
import '@components/Tourplanung/tourplanung.css';
import pb from '@services/pocketbase';

const TransportauftragModal = ({ isOpen, onClose, onSave, tour }) => {
  console.log("TransportauftragModal mount", { isOpen, tour });
  console.log("TransportauftragModal rendered", { isOpen, tour });
  if (!isOpen) return null;
  const [auftragData, setAuftragData] = useState({
    auftragnummer: '',
    kunde: '',
    tournummer: '',
    beschreibung: '',
    extra_information: '',
    dokumenten: [],
  });
  const [kundenOptions, setKundenOptions] = useState([]);
  const [tournummerOptions, setTournummerOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  // Debug state
  const [showDebug, setShowDebug] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAuftragData({
        auftragnummer: '',
        kunde: '',
        tournummer: tour?.tournummer || '',
        beschreibung: '',
        extra_information: '',
        dokumenten: [],
      });
      fetchKunden();
      fetchTournummers();
    }
    // eslint-disable-next-line
  }, [isOpen]);

  const fetchKunden = async () => {
  console.log("Fetching Kunden...");
    setLoading(true);
    try {
      const kunden = await pb.collection('kunde').getFullList({ sort: 'kurzname' });
      setKundenOptions(kunden);
    console.log("Kunden fetched:", kunden);
      if (showDebug) console.log('[DEBUG] Kunden geladen:', kunden);
    } catch (err) {
      setKundenOptions([]);
      if (showDebug) console.error('[DEBUG] Fehler beim Laden der Kunden:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTournummers = async () => {
  console.log("Fetching Tournummers...");
    setLoading(true);
    try {
      const touren = await pb.collection('tourplanung').getFullList({ sort: '-created' });
      setTournummerOptions(touren);
    console.log("Tournummers fetched:", touren);
      if (showDebug) console.log('[DEBUG] Tournummern geladen:', touren);
    } catch (err) {
      setTournummerOptions([]);
      if (showDebug) console.error('[DEBUG] Fehler beim Laden der Tournummern:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setAuftragData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFileChange = (e) => {
    setAuftragData((prev) => ({
      ...prev,
      dokumenten: Array.from(e.target.files),
    }));
  };

  const handleSubmit = (e) => {
  console.log("Submitting Transportauftrag:", auftragData);
    e.preventDefault();
    if (showDebug) console.log('[DEBUG] Form submitted:', auftragData);
    onSave(auftragData);
  };

  const modalContent = (
    <div className="modal-overlay transportauftrag-modal-overlay">
      <div className="modal-content transportauftrag-modal-content">
        <button className="modal-close" onClick={onClose}>&times;</button>
        <h2>Transportauftrag hinzufügen</h2>
        <form onSubmit={handleSubmit} className="transportauftrag-form">
          <label>
            Auftragsnummer:
            <input
              type="text"
              name="auftragnummer"
              value={auftragData.auftragnummer}
              onChange={handleChange}
              required
            />
          </label>
          <label>
            Kunde:
            <select
              name="kunde"
              value={auftragData.kunde}
              onChange={handleChange}
              required
            >
              <option value="">Bitte wählen</option>
              {kundenOptions.map((kunde) => (
                <option key={kunde.id} value={kunde.id}>{kunde.kurzname}</option>
              ))}
            </select>
          </label>
          <label>
            Tournummer:
            <select
              name="tournummer"
              value={auftragData.tournummer}
              onChange={handleChange}
              required
            >
              <option value="">Bitte wählen</option>
              {tournummerOptions.map((tour) => (
                <option key={tour.id} value={tour.tournummer}>{tour.tournummer}</option>
              ))}
            </select>
          </label>
          <label>
            Beschreibung:
            <textarea
              name="beschreibung"
              value={auftragData.beschreibung}
              onChange={handleChange}
              required
            />
          </label>
          <label>
            Extra Information:
            <textarea
              name="extra_information"
              value={auftragData.extra_information}
              onChange={handleChange}
            />
          </label>
          <label>
            Dokumente:
            <input
              type="file"
              name="dokumenten"
              multiple
              onChange={handleFileChange}
            />
          </label>
          <button type="submit" className="modal-save" disabled={loading}>Speichern</button>
        </form>
        {/* Debug toggle and info */}
        <div style={{marginTop: 16}}>
          <button type="button" onClick={() => setShowDebug((v) => !v)} style={{fontSize: '0.9em'}}>
            {showDebug ? 'Debug verbergen' : 'Debug tonen'}
          </button>
          {showDebug && (
            <pre style={{background: '#f9f9f9', color: '#333', fontSize: '0.85em', padding: 8, borderRadius: 4, marginTop: 8}}>
{JSON.stringify({auftragData, kundenOptions, tournummerOptions, loading, tour}, null, 2)}
            </pre>
          )}
        </div>
      </div>
    </div>
  );

  // Direct return instead of using portal
  return modalContent;
};

export default TransportauftragModal;
