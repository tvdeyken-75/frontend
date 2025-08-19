import { useState } from 'react';
import '@styles/ModuleQMS.css';
import { FaCog, FaFileAlt, FaCheckCircle, FaExclamationTriangle } from 'react-icons/fa';

const ModuleQMS = () => {
    const [activeTab, setActiveTab] = useState('dokumente');
    const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
    const [qmsSettings, setQmsSettings] = useState({
        defaultAuditInterval: '6 Monate',
        defaultRiskLevel: 'Mittel',
        documentVersioningEnabled: true,
        notificationEmail: '',
        language: 'de'
    });
    const [dokumente, setDokumente] = useState([
        {
            id: 1,
            titel: 'Arbeitsanweisung Fahrzeugwartung',
            version: '1.2',
            status: 'Gültig',
            gueltigAb: '2025-01-01',
            verantwortlicher: 'Max Mustermann'
        },
        {
            id: 2,
            titel: 'Sicherheitsrichtlinie Ladungssicherung',
            version: '1.1',
            status: 'Überarbeitung',
            gueltigAb: '2024-12-15',
            verantwortlicher: 'Anna Schmidt'
        }
    ]);
    const [isDocumentModalOpen, setIsDocumentModalOpen] = useState(false);
    const [currentDokument, setCurrentDokument] = useState(null);

    const handleSettingsSave = () => {
        // Validate settings if needed
        setIsSettingsModalOpen(false);
    };

    const handleAddDokument = () => {
        setCurrentDokument({
            id: dokumente.length + 1,
            titel: '',
            version: '1.0',
            status: 'Entwurf',
            gueltigAb: new Date().toISOString().split('T')[0],
            verantwortlicher: ''
        });
        setIsDocumentModalOpen(true);
    };

    const handleEditDokument = (dokument) => {
        setCurrentDokument({...dokument});
        setIsDocumentModalOpen(true);
    };

    const handleSaveDokument = () => {
        if (currentDokument.id) {
            const updatedDokumente = dokumente.map(d => 
                d.id === currentDokument.id ? currentDokument : d
            );
            setDokumente(updatedDokumente);
        } else {
            setDokumente([...dokumente, currentDokument]);
        }
        setIsDocumentModalOpen(false);
        setCurrentDokument(null);
    };

    const handleDeleteDokument = (dokumentId) => {
        if (window.confirm('Möchten Sie dieses Dokument wirklich löschen?')) {
            setDokumente(dokumente.filter(d => d.id !== dokumentId));
        }
    };

    const renderContent = () => {
        switch (activeTab) {
            case 'dokumente':
                return (
                    <div className="qms-table-container">
                        <button 
                            className="add-button" 
                            onClick={handleAddDokument}
                        >
                            <FaFileAlt /> Dokument Hinzufügen
                        </button>
                        <table className="qms-table">
                            <thead>
                                <tr>
                                    <th>Titel</th>
                                    <th>Version</th>
                                    <th>Status</th>
                                    <th>Gültig ab</th>
                                    <th>Verantwortlicher</th>
                                    <th>Aktionen</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dokumente.map(dokument => (
                                    <tr key={dokument.id}>
                                        <td>{dokument.titel}</td>
                                        <td>{dokument.version}</td>
                                        <td>
                                            {dokument.status === 'Gültig' ? 
                                                <span className="status-valid">
                                                    <FaCheckCircle /> Gültig
                                                </span> : 
                                                <span className="status-review">
                                                    <FaExclamationTriangle /> Überarbeitung
                                                </span>
                                            }
                                        </td>
                                        <td>{dokument.gueltigAb}</td>
                                        <td>{dokument.verantwortlicher}</td>
                                        <td>
                                            <div className="action-buttons">
                                                <button 
                                                    className="edit-button"
                                                    onClick={() => handleEditDokument(dokument)}
                                                >
                                                    Bearbeiten
                                                </button>
                                                <button 
                                                    className="delete-button"
                                                    onClick={() => handleDeleteDokument(dokument.id)}
                                                >
                                                    Löschen
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                );
            case 'audits':
                return (
                    <div className="qms-audits-container">
                        <h3>Interne Audits</h3>
                        <p>Funktionalität für Audit-Management wird in Zukunft implementiert.</p>
                    </div>
                );
            case 'risiken':
                return (
                    <div className="qms-risks-container">
                        <h3>Risikomanagement</h3>
                        <p>Funktionalität für Risikobewertung wird in Zukunft implementiert.</p>
                    </div>
                );
            default:
                return null;
        }
    };

    return (
        <div className="qms-container">
            <div className="qms-header">
                <h2 className="qms-title">Qualitätsmanagement</h2>
                <FaCog
                    className="settings-icon"
                    onClick={() => setIsSettingsModalOpen(true)}
                />
            </div>

            <div className="tabs-container">
                <button
                    className={`tab-button ${activeTab === 'dokumente' ? 'active' : ''}`}
                    onClick={() => setActiveTab('dokumente')}
                >
                    Dokumente
                </button>
                <button
                    className={`tab-button ${activeTab === 'audits' ? 'active' : ''}`}
                    onClick={() => setActiveTab('audits')}
                >
                    Audits
                </button>
                <button
                    className={`tab-button ${activeTab === 'risiken' ? 'active' : ''}`}
                    onClick={() => setActiveTab('risiken')}
                >
                    Risiken
                </button>
            </div>

            <div className="content-container">
                {renderContent()}
            </div>

            {/* Settings Modal */}
            {isSettingsModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3 className="modal-title">QMS Einstellungen</h3>
                            <button 
                                className="close-button"
                                onClick={() => setIsSettingsModalOpen(false)}
                            >
                                ×
                            </button>
                        </div>
                        <div className="form-group">
                            <label>Standard Audit-Intervall</label>
                            <select
                                value={qmsSettings.defaultAuditInterval}
                                onChange={(e) => setQmsSettings({
                                    ...qmsSettings,
                                    defaultAuditInterval: e.target.value
                                })}
                            >
                                <option value="3 Monate">3 Monate</option>
                                <option value="6 Monate">6 Monate</option>
                                <option value="12 Monate">12 Monate</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label>Standard Risikostufe</label>
                            <select
                                value={qmsSettings.defaultRiskLevel}
                                onChange={(e) => setQmsSettings({
                                    ...qmsSettings,
                                    defaultRiskLevel: e.target.value
                                })}
                            >
                                <option value="Niedrig">Niedrig</option>
                                <option value="Mittel">Mittel</option>
                                <option value="Hoch">Hoch</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label>
                                <input 
                                    type="checkbox"
                                    checked={qmsSettings.documentVersioningEnabled}
                                    onChange={(e) => setQmsSettings({
                                        ...qmsSettings,
                                        documentVersioningEnabled: e.target.checked
                                    })}
                                />
                                Dokumentenversionierung aktivieren
                            </label>
                        </div>
                        <div className="form-group">
                            <label>Benachrichtigungs-Email</label>
                            <input 
                                type="email"
                                placeholder="Email für QMS-Benachrichtigungen"
                                value={qmsSettings.notificationEmail}
                                onChange={(e) => setQmsSettings({
                                    ...qmsSettings,
                                    notificationEmail: e.target.value
                                })}
                            />
                        </div>
                        <div className="form-group">
                            <label>Sprache</label>
                            <select
                                value={qmsSettings.language}
                                onChange={(e) => setQmsSettings({
                                    ...qmsSettings,
                                    language: e.target.value
                                })}
                            >
                                <option value="de">Deutsch</option>
                                <option value="en">Englisch</option>
                            </select>
                        </div>
                        <div className="form-actions">
                            <button 
                                className="edit-button"
                                onClick={handleSettingsSave}
                            >
                                Speichern
                            </button>
                            <button 
                                className="delete-button"
                                onClick={() => setIsSettingsModalOpen(false)}
                            >
                                Abbrechen
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Document Modal */}
            {isDocumentModalOpen && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3 className="modal-title">
                                {currentDokument.id ? 'Dokument Bearbeiten' : 'Neues Dokument'}
                            </h3>
                            <button 
                                className="close-button"
                                onClick={() => setIsDocumentModalOpen(false)}
                            >
                                ×
                            </button>
                        </div>
                        <div className="form-group">
                            <label>Titel *</label>
                            <input 
                                type="text" 
                                placeholder="Dokumententitel"
                                value={currentDokument.titel}
                                onChange={(e) => setCurrentDokument({
                                    ...currentDokument,
                                    titel: e.target.value
                                })}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Version</label>
                            <input 
                                type="text" 
                                placeholder="Dokumentenversion"
                                value={currentDokument.version}
                                onChange={(e) => setCurrentDokument({
                                    ...currentDokument,
                                    version: e.target.value
                                })}
                            />
                        </div>
                        <div className="form-group">
                            <label>Status</label>
                            <select
                                value={currentDokument.status}
                                onChange={(e) => setCurrentDokument({
                                    ...currentDokument,
                                    status: e.target.value
                                })}
                            >
                                <option value="Entwurf">Entwurf</option>
                                <option value="Gültig">Gültig</option>
                                <option value="Überarbeitung">Überarbeitung</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label>Gültig ab</label>
                            <input 
                                type="date" 
                                value={currentDokument.gueltigAb}
                                onChange={(e) => setCurrentDokument({
                                    ...currentDokument,
                                    gueltigAb: e.target.value
                                })}
                            />
                        </div>
                        <div className="form-group">
                            <label>Verantwortlicher</label>
                            <input 
                                type="text" 
                                placeholder="Name des Verantwortlichen"
                                value={currentDokument.verantwortlicher}
                                onChange={(e) => setCurrentDokument({
                                    ...currentDokument,
                                    verantwortlicher: e.target.value
                                })}
                            />
                        </div>
                        <div className="form-actions">
                            <button 
                                className="edit-button"
                                onClick={handleSaveDokument}
                                disabled={!currentDokument.titel}
                            >
                                Speichern
                            </button>
                            <button 
                                className="delete-button"
                                onClick={() => setIsDocumentModalOpen(false)}
                            >
                                Abbrechen
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ModuleQMS;
