import { useState, useEffect, useCallback } from 'react';
import {
  FaBuilding, FaUsers, FaTruck, FaFileInvoiceDollar,
  FaMoneyBillWave, FaUserTie, FaGlobe, FaAddressBook, FaPhoneAlt,
  FaLayerGroup, FaChartPie, FaCreditCard, FaGasPump, FaTrailer
} from 'react-icons/fa';
import pb from '@services/pocketbase';
import '@styles/module-modal-test.css';

// Import all modal components
import ModalFormUmsatz from '@components/ModalFormUmsatz';
import ModalTableUmsatz from '@components/ModalTableUmsatz';
import ModalFormZahlungsbedingung from './ModalFormZahlungsbedingung';
import ModalTableZahlungsbedingung from './ModalTableZahlungsbedingung';
import ModalFormRechnung from './ModalFormRechnung';
import ModalTableRechnung from './ModalTableRechnung';
import ModalFormRechnungsposition from './ModalFormRechnungsposition';
import ModalTableRechnungsposition from './ModalTableRechnungsposition';
import ModalFormMitarbeiter from './ModalFormMitarbeiter';
import ModalTableMitarbeiter from './ModalTableMitarbeiter';
import ModalFormAdresse from './ModalFormAdresse';
import ModalTableAdresse from './ModalTableAdresse';
import ModalFormAuflieger from './ModalFormAuflieger';
import ModalTableAuflieger from './ModalTableAuflieger';
import ModalFormDieselfloater from './ModalFormDieselfloater';
import ModalTableDieselfloater from './ModalTableDieselfloater';
import ModalFormFahrzeug from './ModalFormFahrzeug';
import ModalTableFahrzeug from './ModalTableFahrzeug';
import ModalFormKontakt from './ModalFormKontakt';
import ModalTableKontakt from './ModalTableKontakt';
import ModalFormKostengruppe from './ModalFormKostengruppe';
import ModalTableKostengruppe from './ModalTableKostengruppe';
import ModalFormKostenstelle from './ModalFormKostenstelle';
import ModalTableKostenstelle from './ModalTableKostenstelle';
import ModalFormKunde from '@components/Kunden/ModalFormKunde';
import ModalTableKunde from './ModalTableKunde';
import ModalFormLieferant from './ModalFormLieferant';
import ModalTableLieferant from './ModalTableLieferant';
import ModalFormLaender from './ModalFormLaender';

const ModuleModalTest = () => {
  const [activeModals, setActiveModals] = useState({
    LänderForm: false,
    AdresseForm: false,
    AdresseTable: false,
    AufliegerForm: false,
    AufliegerTable: false,
    KontaktForm: false,
    KontaktTable: false,
    KundeForm: false,
    KundeTable: false,
    LieferantForm: false,
    LieferantTable: false,
    FahrzeugForm: false,
    FahrzeugTable: false,
    DieselfloaterForm: false,
    DieselfloaterTable: false,
    RechnungForm: false,
    RechnungTable: false,
    RechnungspositionForm: false,
    RechnungspositionTable: false,
    UmsatzForm: false,
    UmsatzTable: false,
    ZahlungsbedingungForm: false,
    ZahlungsbedingungTable: false,
    KostengruppeForm: false,
    KostengruppeTable: false,
    KostenstelleForm: false,
    KostenstelleTable: false,
    MitarbeiterForm: false,
    MitarbeiterTable: false,
  });
  const [laender, setLaender] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchLaender = useCallback(async () => {
    try {
      const records = await pb.collection('laender').getFullList();
      return records;
    } catch (err) {
      if (err.message.includes('autocancelled')) {
        console.log('Request was cancelled');
        return [];
      }
      console.error('Fehler beim Laden der Länder:', err);
      throw new Error('Fehler beim Laden der Länder. Bitte versuchen Sie es später erneut.');
    }
  }, []);

  useEffect(() => {
    const loadLaender = async () => {
      try {
        setLoading(true);
        const records = await fetchLaender();
        setLaender(records);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadLaender();
  }, [fetchLaender]);

  const toggleModal = useCallback((modalName) => {
    setActiveModals(prev => ({
      ...prev,
      [modalName]: !prev[modalName]
    }));
  }, []);

  const handleSuccess = useCallback(async (modalName) => {
    if (modalName === 'LänderForm') {
      try {
        const records = await fetchLaender();
        setLaender(records);
      } catch (err) {
        console.error('Fehler beim Aktualisieren der Länder:', err);
      }
    }
    toggleModal(modalName);
  }, [fetchLaender, toggleModal]);

  const modalGroups = [
    {
      title: "Stammdaten",
      icon: <FaBuilding />,
      color: "#4a90e2",
      modals: [
        { name: "Länder", form: ModalFormLaender, icon: <FaGlobe /> },
        { name: "Adresse", form: ModalFormAdresse, table: ModalTableAdresse, icon: <FaAddressBook /> },
        { name: "Kontakt", form: ModalFormKontakt, table: ModalTableKontakt, icon: <FaPhoneAlt /> }
      ]
    },
    {
      title: "Kunden & Lieferanten",
      icon: <FaUsers />,
      color: "#50c878",
      modals: [
        { name: "Kunde", form: ModalFormKunde, table: ModalTableKunde, icon: <FaUsers /> },
        { name: "Lieferant", form: ModalFormLieferant, table: ModalTableLieferant, icon: <FaBuilding /> }
      ]
    },
    {
      title: "Fuhrpark",
      icon: <FaTruck />,
      color: "#f39c12",
      modals: [
        { name: "Fahrzeug", form: ModalFormFahrzeug, table: ModalTableFahrzeug, icon: <FaTruck /> },
        { name: "Auflieger", form: ModalFormAuflieger, table: ModalTableAuflieger, icon: <FaTrailer /> },
        { name: "Dieselfloater", form: ModalFormDieselfloater, table: ModalTableDieselfloater, icon: <FaGasPump /> }
      ]
    },
    {
      title: "Finanzen",
      icon: <FaFileInvoiceDollar />,
      color: "#e74c3c",
      modals: [
        { name: "Rechnung", form: ModalFormRechnung, table: ModalTableRechnung, icon: <FaFileInvoiceDollar /> },
        { name: "Rechnungsposition", form: ModalFormRechnungsposition, table: ModalTableRechnungsposition, icon: <FaFileInvoiceDollar /> },
        { name: "Umsatz", form: ModalFormUmsatz, table: ModalTableUmsatz, icon: <FaMoneyBillWave /> },
        { name: "Zahlungsbedingung", form: ModalFormZahlungsbedingung, table: ModalTableZahlungsbedingung, icon: <FaCreditCard /> }
      ]
    },
    {
      title: "Kostenstellen",
      icon: <FaChartPie />,
      color: "#27ae60",
      modals: [
        { name: "Kostengruppe", form: ModalFormKostengruppe, table: ModalTableKostengruppe, icon: <FaLayerGroup /> },
        { name: "Kostenstelle", form: ModalFormKostenstelle, table: ModalTableKostenstelle, icon: <FaChartPie /> }
      ]
    },
    {
      title: "Personal",
      icon: <FaUserTie />,
      color: "#34495e",
      modals: [
        { name: "Mitarbeiter", form: ModalFormMitarbeiter, table: ModalTableMitarbeiter, icon: <FaUserTie /> }
      ]
    }
  ];

  if (loading) {
    return (
      <div className="loading">
        <div className="loading-spinner"></div>
        <p>Lade Daten...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-container">
        <div className="error-message">{error}</div>
        <button 
          className="retry-button"
          onClick={() => {
            setLoading(true);
            setError(null);
          }}
        >
          Erneut versuchen
        </button>
      </div>
    );
  }

  return (
    <div className="module-modal-test">
      <div className="modal-test-header">
        <h1>Modal Test Übersicht</h1>
        <p>Hier können Sie alle Modal-Komponenten testen und überprüfen</p>
      </div>

      <div className="modal-groups-container">
        {modalGroups.map((group, groupIndex) => (
          <div 
            key={groupIndex} 
            className="modal-group"
            style={{ '--group-color': group.color }}
          >
            <div className="group-header">
              {group.icon}
              <h2>{group.title}</h2>
            </div>
            <div className="modal-buttons">
              {group.modals.map((modal, modalIndex) => (
                <div key={modalIndex} className="modal-button-row">
                  <div className="modal-name">
                    {modal.icon}
                    <span>{modal.name}</span>
                  </div>
                  <div className="modal-actions">
                    {modal.form && (
                      <button
                        onClick={() => toggleModal(`${modal.name}Form`)}
                        className="modal-test-button form-button"
                      >
                        Form
                      </button>
                    )}
                    {modal.table && (
                      <button
                        onClick={() => toggleModal(`${modal.name}Table`)}
                        className="modal-test-button table-button"
                      >
                        Table
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {modalGroups.flatMap(group => 
        group.modals.flatMap(modal => [
          modal.form && (
            <modal.form
              key={`${modal.name}Form`}
              isOpen={activeModals[`${modal.name}Form`]}
              onClose={() => toggleModal(`${modal.name}Form`)}
              onSuccess={() => handleSuccess(`${modal.name}Form`)}
              laender={laender}
            />
          ),
          modal.table && (
            <modal.table
              key={`${modal.name}Table`}
              isOpen={activeModals[`${modal.name}Table`]}
              onClose={() => toggleModal(`${modal.name}Table`)}
              onSuccess={() => handleSuccess(`${modal.name}Table`)}
              laender={laender}
            />
          )
        ].filter(Boolean))
      )}
    </div>
  );
};

export default ModuleModalTest;
