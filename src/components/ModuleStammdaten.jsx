import { useState, useEffect, useRef } from 'react';
import '@styles/ModuleStammdaten.css';
import { fetchCollection, fetchFullCollection } from '@utils/fetchUtils';
import ModuleKostenstellen from '@components/ModuleKostenstellen';
import ModuleKostengruppen from '@components/ModuleKostengruppen';
import ModuleKontakte from '@components/ModuleKontakte';
import ModuleAdressen from '@components/ModuleAdressen';
import ModuleDieselfloater from '@components/ModuleDieselfloater';
import ModuleLaender from '@components/ModuleLaender';
import ModuleZahlungsbedingung from '@components/ModuleZahlungsbedingung';

const ModuleStammdaten = () => {
    const [activeTab, setActiveTab] = useState('adresse');
    const [adresse, setAdresse] = useState([]);
    const [dieselfloater, setDieselfloater] = useState([]);
    const [laender, setLaender] = useState([]);
    const [zahlungsbedingung, setZahlungsbedingung] = useState([]);
    const [kostenstellen, setKostenstellen] = useState([]);
    const [kostengruppen, setKostengruppen] = useState([]);
    const [kontakte, setKontakte] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const isMounted = useRef(true);

    // Safely update state only if component is still mounted
    const safeSetState = (stateSetter, value) => {
        if (isMounted.current) {
            stateSetter(value);
        }
    };

    useEffect(() => {
        // Set mounted flag
        isMounted.current = true;

        const loadData = async () => {
            safeSetState(setIsLoading, true);
            safeSetState(setError, null);

            try {
                // Sequential fetching to avoid overwhelming the server
                const adresseData = await fetchCollection('adresse', { 
                    sort: 'kurzname',
                    requestKey: `adresse_${Date.now()}_${Math.random()}`
                });
                if (!isMounted.current) return;
                safeSetState(setAdresse, adresseData);

                const dieselfloaterData = await fetchCollection('dieselfloater', { 
                    sort: 'von_datum',
                    requestKey: `dieselfloater_${Date.now()}_${Math.random()}`
                });
                if (!isMounted.current) return;
                safeSetState(setDieselfloater, dieselfloaterData);

                const laenderData = await fetchCollection('laender', { 
                    sort: 'name',
                    requestKey: `laender_${Date.now()}_${Math.random()}`
                });
                if (!isMounted.current) return;
                safeSetState(setLaender, laenderData);

                const zahlungsbedingungData = await fetchCollection('zahlungsbedingung', { 
                    sort: 'zahlungsfrist',
                    requestKey: `zahlungsbedingung_${Date.now()}_${Math.random()}`
                });
                if (!isMounted.current) return;
                safeSetState(setZahlungsbedingung, zahlungsbedingungData);

                const kostengruppenData = await fetchCollection('kostengruppe', { 
                    sort: 'gruppe_name',
                    requestKey: `kostengruppe_${Date.now()}_${Math.random()}`
                });
                if (!isMounted.current) return;
                safeSetState(setKostengruppen, kostengruppenData);

                const kostenstellenData = await fetchCollection('kostenstelle', { 
                    sort: 'kostenstelle', 
                    expand: 'gruppe',
                    requestKey: `kostenstelle_${Date.now()}_${Math.random()}`
                });
                if (!isMounted.current) return;
                safeSetState(setKostenstellen, kostenstellenData);

                const kontakteData = await fetchFullCollection('kontakt', { 
                    sort: 'nachname', 
                    expand: 'betrieb',
                    requestKey: `kontakt_${Date.now()}_${Math.random()}`
                });
                if (!isMounted.current) return;
                safeSetState(setKontakte, kontakteData);
            } catch (error) {
                if (isMounted.current) {
                    // Only log and set errors that aren't auto-cancellation
                    if (error.status !== 0) {
                        console.error('Error loading data:', error);
                        safeSetState(setError, error.message || 'Fehler beim Laden der Daten');
                    }
                }
            } finally {
                if (isMounted.current) {
                    safeSetState(setIsLoading, false);
                }
            }
        };

        loadData();

        // Cleanup function
        return () => {
            isMounted.current = false;
        };
    }, []); // Only load on mount

    const handleRefreshData = async () => {
        if (isLoading) return;
        
        safeSetState(setIsLoading, true);
        safeSetState(setError, null);
        
        try {
            // Sequential fetching to avoid overwhelming the server
            const adresseData = await fetchCollection('adresse', { 
                sort: 'kurzname',
                requestKey: `adresse_${Date.now()}_${Math.random()}`
            });
            if (!isMounted.current) return;
            safeSetState(setAdresse, adresseData);

            const dieselfloaterData = await fetchCollection('dieselfloater', { 
                sort: 'von_datum',
                requestKey: `dieselfloater_${Date.now()}_${Math.random()}`
            });
            if (!isMounted.current) return;
            safeSetState(setDieselfloater, dieselfloaterData);

            const laenderData = await fetchCollection('laender', { 
                sort: 'name',
                requestKey: `laender_${Date.now()}_${Math.random()}`
            });
            if (!isMounted.current) return;
            safeSetState(setLaender, laenderData);

            const zahlungsbedingungData = await fetchCollection('zahlungsbedingung', { 
                sort: 'zahlungsfrist',
                requestKey: `zahlungsbedingung_${Date.now()}_${Math.random()}`
            });
            if (!isMounted.current) return;
            safeSetState(setZahlungsbedingung, zahlungsbedingungData);

            const kostengruppenData = await fetchCollection('kostengruppe', { 
                sort: 'gruppe_name',
                requestKey: `kostengruppe_${Date.now()}_${Math.random()}`
            });
            if (!isMounted.current) return;
            safeSetState(setKostengruppen, kostengruppenData);

            const kostenstellenData = await fetchCollection('kostenstelle', { 
                sort: 'kostenstelle', 
                expand: 'gruppe',
                requestKey: `kostenstelle_${Date.now()}_${Math.random()}`
            });
            if (!isMounted.current) return;
            safeSetState(setKostenstellen, kostenstellenData);

            const kontakteData = await fetchFullCollection('kontakt', { 
                sort: 'nachname', 
                expand: 'betrieb',
                requestKey: `kontakt_${Date.now()}_${Math.random()}`
            });
            if (!isMounted.current) return;
            safeSetState(setKontakte, kontakteData);
        } catch (error) {
            if (isMounted.current) {
                // Only log and set errors that aren't auto-cancellation
                if (error.status !== 0) {
                    console.error('Error refreshing data:', error);
                    safeSetState(setError, error.message || 'Fehler beim Aktualisieren der Daten');
                }
            }
        } finally {
            if (isMounted.current) {
                safeSetState(setIsLoading, false);
            }
        }
    };

    return (
        <div className="stammdaten-container">
            <div className="tabs-container">
                <button
                    className={`tab-button ${activeTab === 'adresse' ? 'active' : ''}`}
                    onClick={() => setActiveTab('adresse')}
                    disabled={isLoading}
                >
                    Adresse
                </button>
                <button
                    className={`tab-button ${activeTab === 'dieselfloater' ? 'active' : ''}`}
                    onClick={() => setActiveTab('dieselfloater')}
                    disabled={isLoading}
                >
                    Dieselfloater
                </button>
                <button
                    className={`tab-button ${activeTab === 'laender' ? 'active' : ''}`}
                    onClick={() => setActiveTab('laender')}
                    disabled={isLoading}
                >
                    Länder
                </button>
                <button
                    className={`tab-button ${activeTab === 'zahlungsbedingung' ? 'active' : ''}`}
                    onClick={() => setActiveTab('zahlungsbedingung')}
                    disabled={isLoading}
                >
                    Zahlungsbedingung
                </button>
                <button
                    className={`tab-button ${activeTab === 'kostenstellen' ? 'active' : ''}`}
                    onClick={() => setActiveTab('kostenstellen')}
                    disabled={isLoading}
                >
                    Kostenstellen
                </button>
                <button
                    className={`tab-button ${activeTab === 'kostengruppen' ? 'active' : ''}`}
                    onClick={() => setActiveTab('kostengruppen')}
                    disabled={isLoading}
                >
                    Kostengruppen
                </button>
                <button
                    className={`tab-button ${activeTab === 'kontakte' ? 'active' : ''}`}
                    onClick={() => setActiveTab('kontakte')}
                    disabled={isLoading}
                >
                    Kontakte
                </button>
            </div>

            {error && (
                <div className="error-message">
                    {error}
                    <button 
                        className="retry-button" 
                        onClick={handleRefreshData}
                        disabled={isLoading}
                    >
                        Erneut versuchen
                    </button>
                </div>
            )}

            <div className="content-container">
                {isLoading ? (
                    <div className="loading-message">Laden...</div>
                ) : (
                    <>
                        {activeTab === 'adresse' && (
                            <ModuleAdressen 
                                initialData={adresse} 
                                onDataChange={handleRefreshData}
                            />
                        )}
                        {activeTab === 'dieselfloater' && (
                            <ModuleDieselfloater 
                                initialData={dieselfloater}
                                onDataChange={handleRefreshData}
                            />
                        )}
                        {activeTab === 'laender' && (
                            <ModuleLaender 
                                initialData={laender}
                                onDataChange={handleRefreshData}
                            />
                        )}
                        {activeTab === 'zahlungsbedingung' && (
                            <ModuleZahlungsbedingung 
                                initialData={zahlungsbedingung}
                                onDataChange={handleRefreshData}
                            />
                        )}
                        {activeTab === 'kostenstellen' && (
                            <ModuleKostenstellen 
                                initialData={kostenstellen} 
                                onDataChange={handleRefreshData}
                            />
                        )}
                        {activeTab === 'kostengruppen' && (
                            <ModuleKostengruppen 
                                initialData={kostengruppen}
                                onDataChange={handleRefreshData}
                            />
                        )}
                        {activeTab === 'kontakte' && (
                            <ModuleKontakte 
                                initialData={kontakte}
                                onDataChange={handleRefreshData}
                            />
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default ModuleStammdaten;
