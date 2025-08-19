import { useState, useEffect, useRef, useCallback } from 'react';
import PropTypes from 'prop-types';
import pb from '@services/pocketbase';
import '@components/Tourplanung/tourplanung.css';
import { FaPlus, FaSearch, FaCalculator, FaTemperatureHigh } from 'react-icons/fa';
import ModalFormKunde from '@components/Kunden/ModalFormKunde';
import ModalFormFahrzeug from '@components/ModalFormFahrzeug';
import ModalFormAuflieger from '@components/ModalFormAuflieger';
import ModalFormMitarbeiter from '@components/ModalFormMitarbeiter';
import ModalListFahrzeug from '@components/Tourplanung/ModalListFahrzeug';
import ModalListAuflieger from '@components/Tourplanung/ModalListAuflieger';
import ModalListMitarbeiter from '@components/Tourplanung/ModalListMitarbeiter';
import ModalTemperaturAnforderung from '@components/Tourplanung/ModalTemperaturAnforderung';
import ModalAdresse from '@components/ModalFormAdresse';
import { getDistanceFromCoordinates } from '@components/Tourplanung/calcTourStrecke';
import { debounce } from 'lodash';
import { object, string, number } from 'yup';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { de } from 'date-fns/locale';
import { format, parse } from 'date-fns';

// Function to parse European formatted numbers
const parseEuropeanNumber = (value) => {
    if (value === null || value === undefined || value === '') return 0;
    if (typeof value !== 'string') return value;
    return parseFloat(value.replace(/\./g, '').replace(',', '.')) || 0;
};

// Add a function to format numbers in European style
const formatNumberEuropean = (value) => {
    if (value === null || value === undefined || value === '') return '';
    return new Intl.NumberFormat('de-DE', { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: 2 
    }).format(value);
};

// Add date validation function
const isValidDate = (dateString) => {
    const date = new Date(dateString);
    return !isNaN(date.getTime());
};

// Add German date formatting function
const formatGermanDate = (dateString) => {
    if (!isValidDate(dateString)) return 'Keine Zeit';
    const date = new Date(dateString);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const formattedDate = `${date.getDate().toString().padStart(2, '0')}.${(date.getMonth() + 1).toString().padStart(2, '0')}.${date.getFullYear().toString().slice(-2)}`;
    return `${formattedDate} ${hours}:${minutes}`;
};

// Add validation schema
const validationSchema = object().shape({
    tourdatum: string().required('Tourdatum ist erforderlich'),
    kunde: string().required('Kunde ist erforderlich'),
    rohertrag: number().required('Rohertrag ist erforderlich'),
    fahrzeug: string(),
    auflieger: string(),
    fahrer: string(),
    tourstrecke_km: number().min(0, 'Strecke muss positiv sein'),
    brutto: number().min(0, 'Brutto muss positiv sein'),
    rohertrag_dieselfloater: number().min(0, 'Rohertrag mit Dieselfloater muss positiv sein'),
    kilometerpreise: number().min(0, 'Kilometerpreise müssen positiv sein')
});

const ModalFormTouren = ({ isOpen, onClose, onSuccess, tourData }) => {
    const isEditMode = !!tourData;
    
    const [costCenters, setCostCenters] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [customersLoading, setCustomersLoading] = useState(false);
    const [costCentersLoading, setCostCentersLoading] = useState(false);
    const [addresses, setAddresses] = useState([]);
    const [addressesLoading, setAddressesLoading] = useState(false);

    const [formData, setFormData] = useState(() => {
        const initialData = {
            // Only set tournummer if editing, otherwise leave empty for auto-generation
            tournummer: isEditMode && tourData && tourData.tournummer ? tourData.tournummer : '',
            tourdatum: '',
            status: 'geplant',
            kunde: '',
            kundenreferenz: '',
            fahrzeug: '',
            auflieger: '',
            fahrer: '',
            subunternehmer: false,
            subunternehmer_name: '',
            vereinbarter_preis_sub: '',
            rohertrag: '',
            dieselfloater_procent: '',
            maut_procent: '',
            brutto: 0,
            rohertrag_dieselfloater: 0,
            tourstrecke_km: 0,
            kilometerpreise: 0,
            kostenstelle: '',
            tourkommentare: '',
            tourstrecken: [],
        };

        // Set Allgemeine Kosten as default only when creating a new tour
        if (!isEditMode && costCenters.length > 0) {
            const allgemeineKosten = costCenters.find(center => center.kostenstelle === 'Allgemeine Kosten');
            if (allgemeineKosten) {
                initialData.kostenstelle = allgemeineKosten.id;
            }
        }

        return initialData;
    });

    // Separate state for calculated values to prevent infinite loops
    const [calculatedValues, setCalculatedValues] = useState({
        brutto: 0,
        rohertrag_dieselfloater: 0,
        kilometerpreise: 0
    });

    const [expandedTourstrecke, setExpandedTourstrecke] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [isLoadingTournummer, setIsLoadingTournummer] = useState(false);
    const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
    const [isFahrzeugModalOpen, setIsFahrzeugModalOpen] = useState(false);
    const [isAufliegerModalOpen, setIsAufliegerModalOpen] = useState(false);
    const [isMitarbeiterModalOpen, setIsMitarbeiterModalOpen] = useState(false);
    const [isFahrzeugListModalOpen, setIsFahrzeugListModalOpen] = useState(false);
    const [isAufliegerListModalOpen, setIsAufliegerListModalOpen] = useState(false);
    const [isMitarbeiterListModalOpen, setIsMitarbeiterListModalOpen] = useState(false);
    const [isCalculatingDistances, setIsCalculatingDistances] = useState(false);
    const [dieselfloater, setDieselfloater] = useState(null);
    const [dieselfloaterLoading, setDieselfloaterLoading] = useState(false);
    const [isTemperaturModalOpen, setIsTemperaturModalOpen] = useState(false);
    const [selectedTourstreckeIndex, setSelectedTourstreckeIndex] = useState(null);
    const [selectedTemperatureType, setSelectedTemperatureType] = useState('templiefern');
    const [temperaturAnforderungen, setTemperaturAnforderungen] = useState([]);
    const [temperaturAnforderungenLoading, setTemperaturAnforderungenLoading] = useState(false);
    const [isAdresseModalOpen, setIsAdresseModalOpen] = useState(false);
    const [adresseModalCallbackIndex, setAdresseModalCallbackIndex] = useState(null);
    const [laender, setLaender] = useState([]);

    // Initialize the isMountedRef at the component level
    const isMountedRef = useRef(true);

    // Add timeout ref for distance calculation
    const distanceCalcTimeout = useRef(null);

    // Cleanup timeouts on unmount
    useEffect(() => {
        return () => {
            if (distanceCalcTimeout.current) {
                clearTimeout(distanceCalcTimeout.current);
            }
        };
    }, []);

    // Initialize debounced distance calculation
    const debouncedCalculateDistances = useCallback(
        debounce(async () => {
            if (formData.tourstrecken.length < 2) return;

            // Check that all required coordinates exist before calculating
            const allHaveCoords = formData.tourstrecken.every(t => t.koordinaten && typeof t.koordinaten === 'string' && t.koordinaten.includes(','));
            if (!allHaveCoords) {
                // wait for all coordinates to be set
                await new Promise(resolve => setTimeout(resolve, 100));
                return;
            }

            setIsCalculatingDistances(true);
            try {
                const result = await getDistanceFromCoordinates(formData.tourstrecken, (index, distance, totalDistance) => {
                    if (isMountedRef.current) {
                        // Update only the specific tourstrecke that changed
                        setFormData(prevData => {
                            const updatedTourstrecken = [...prevData.tourstrecken];
                            updatedTourstrecken[index] = {
                                ...updatedTourstrecken[index],
                                strecke_kilometer: distance
                            };
                            // Only update total distance if it's the last update
                            if (index === formData.tourstrecken.length - 1) {
                                return {
                                    ...prevData,
                                    tourstrecken: updatedTourstrecken,
                                    tourstrecke_km: totalDistance
                                };
                            }
                            return {
                                ...prevData,
                                tourstrecken: updatedTourstrecken
                            };
                        });
                    }
                });

                // Only update if result is not null
                if (result && isMountedRef.current) {
                    setFormData(prevData => ({
                        ...prevData,
                        tourstrecke_km: result.totalDistance
                    }));
                }
            } catch (error) {
                console.error('Error calculating distances:', error);
                setError('Fehler bei der Berechnung der Distanzen. Bitte versuchen Sie es später erneut.');
            } finally {
                if (isMountedRef.current) {
                    setIsCalculatingDistances(false);
                }
            }
        }, 500),
        [formData.tourstrecken, isMountedRef]
    );

    const handleTourstreckeChange = useCallback((index, e) => {
        const { name, value } = e.target;
        const newTourstrecken = [...formData.tourstrecken];
        const tourstrecke = { ...newTourstrecken[index] };

        // Special handling for tourende toggle (checkbox for liefern)
        if (name === 'liefern') {
            tourstrecke.liefern = value === true || value === 'true' || value === true || value === 'on' || value === true || value === 1 || value === '1' || value === 'checked';
            // Optionally: clear laden/liefern fields when toggling
            // If switching to liefern, clear laden fields
            if (tourstrecke.liefern) {
                tourstrecke.warenladen = '';
                tourstrecke.gewichtladen = '';
                tourstrecke.mengeladen = '';
            } else { // If switching to laden, clear liefern fields
                tourstrecke.warenliefern = '';
                tourstrecke.gewichtliefern = '';
                tourstrecke.mengeliefern = '';
            }
        } else {
            tourstrecke[name] = value;
        }
        newTourstrecken[index] = tourstrecke;

        // Only trigger distance calculation if address changes
        if (name === 'adresse') {
            // Clear existing timeout if it exists
            if (distanceCalcTimeout.current) {
                clearTimeout(distanceCalcTimeout.current);
            }
            // Set new timeout to prevent multiple calculations
            distanceCalcTimeout.current = setTimeout(() => {
                debouncedCalculateDistances();
            }, 1000);
        }
        
        setFormData(prev => ({...prev, tourstrecken: newTourstrecken}));
    }, [formData.tourstrecken, debouncedCalculateDistances]);

    const addTourstrecke = useCallback(() => {
        const isFirstTourstrecke = formData.tourstrecken.length === 0;
        const defaultLadenLiefern = isFirstTourstrecke ? 'touranfang' : 'laden';
        
        const newTourstrecke = {
            volgnummer: formData.tourstrecken.length + 1,
            adresse: '',
            erwartete_ankunftzeit: '',
            laden_liefern: defaultLadenLiefern,
            strecke_kilometer: 0,
            hinweise: '',
            laden_card: {
                waren: 'Fleisch',
                temperatur_anforderungen: '',
                verpackungsart: 'Kisten',
                gewicht: '',
                menge: '',
                hinweise: ''
            },
            comment: ''
        };
        
        setFormData(prevData => ({
            ...prevData,
            tourstrecken: [...prevData.tourstrecken, newTourstrecke]
        }));
        
        // Only trigger distance calculation after adding new tourstrecke
        if (formData.tourstrecken.length > 0) {
            debouncedCalculateDistances();
        }
    }, [formData.tourstrecken, debouncedCalculateDistances]);

    const toggleTourstrecke = (index) => {
        setExpandedTourstrecke(expandedTourstrecke === index ? null : index);
    };

    const removeTourstrecke = (indexToRemove) => {
        // Show confirmation dialog
        if (!window.confirm(`Möchten Sie Tourstrecke ${formData.tourstrecken[indexToRemove].volgnummer} wirklich löschen?`)) {
            return; // User cancelled the operation
        }
        
        const newTourstrecken = formData.tourstrecken.filter((_, index) => index !== indexToRemove);
        const updatedTourstrecken = newTourstrecken.map((tourstrecke, index) => ({
            ...tourstrecke,
            volgnummer: index + 1
        }));
        setFormData({
            ...formData,
            tourstrecken: updatedTourstrecken
        });
        if (expandedTourstrecke !== null) {
            if (expandedTourstrecke === indexToRemove) {
                setExpandedTourstrecke(null);
            } else if (expandedTourstrecke > indexToRemove) {
                setExpandedTourstrecke(expandedTourstrecke - 1);
            }
        }
    };

    // Calculate derived values when relevant fields change
    useEffect(() => {
        // Parse European formatted values to numbers for calculation
        const rohertragValue = parseEuropeanNumber(formData.rohertrag);
        const dieselfloaterValue = parseEuropeanNumber(formData.dieselfloater_procent);
        const tourstreckeValue = parseEuropeanNumber(formData.tourstrecke_km);
        
        // Calculate brutto (rohertrag + 19%)
        const brutto = rohertragValue * 1.19;
        
        // Calculate rohertrag_dieselfloater (rohertrag + dieselfloater_procent)
        const rohertrag_dieselfloater = rohertragValue * (1 + dieselfloaterValue / 100);
        
        // Calculate kilometerpreise (rohertrag_dieselfloater / tourstrecke_km)
        const kilometerpreise = tourstreckeValue > 0 
            ? rohertrag_dieselfloater / tourstreckeValue 
            : 0;
        
        setCalculatedValues({
            brutto: parseFloat(brutto.toFixed(2)),
            rohertrag_dieselfloater: parseFloat(rohertrag_dieselfloater.toFixed(2)),
            kilometerpreise: parseFloat(kilometerpreise.toFixed(2))
        });
    }, [formData.rohertrag, formData.dieselfloater_procent, formData.tourstrecke_km]);

    const handleChange = (e) => {
        const { name, value, type } = e.target;

        // Special handling for numeric fields that need European formatting
        if (name === 'rohertrag' || name === 'vereinbarter_preis_sub' || name === 'dieselfloater_procent' || name === 'maut_procent') {
            // Allow only numbers, commas, and control characters
            if (/^[\d,]*$/.test(value) || value === '') {
                setFormData(prev => ({
                    ...prev,
                    [name]: value
                }));
            }
        }
        // Convert numeric inputs to numbers
        else if (type === 'number') {
            setFormData(prev => ({
                ...prev,
                [name]: parseFloat(value) || 0
            }));
        } else {
            setFormData(prev => ({
                ...prev,
                [name]: value
            }));
        }

        // --- Custom logic: if tourdatum is changed, update erwartete_ankunftzeit for first tourstrecke ---
        if (name === 'tourdatum') {
            setFormData(prev => {
                const updatedTourstrecken = [...prev.tourstrecken];
                if (updatedTourstrecken.length > 0) {
                    updatedTourstrecken[0] = {
                        ...updatedTourstrecken[0],
                        erwartete_ankunftzeit: value
                    };
                }
                return {
                    ...prev,
                    tourstrecken: updatedTourstrecken
                };
            });
        }
    };

    const handleCustomerChange = async (e) => {
        const kundeId = e.target.value;
        handleChange(e);
        
        if (kundeId) {
            try {
                // Fetch kunde with expanded hauptadresse
                const kunde = await pb.collection('kunde').getOne(kundeId, { expand: 'hauptadresse' });
                let hauptAdresseId = '';
                if (kunde.expand && kunde.expand.hauptadresse && kunde.expand.hauptadresse.id) {
                    hauptAdresseId = kunde.expand.hauptadresse.id;
                } else if (kunde.hauptadresse) {
                    hauptAdresseId = kunde.hauptadresse;
                }

                setFormData(prev => {
                    const updatedTourstrecken = [...prev.tourstrecken];
                    if (updatedTourstrecken.length === 0) {
                        updatedTourstrecken.push({ volgnummer: 1, adresse: hauptAdresseId });
                    } else {
                        updatedTourstrecken[0] = {
                            ...updatedTourstrecken[0],
                            adresse: hauptAdresseId
                        };
                    }
                    return {
                        ...prev,
                        kunde: kundeId,
                        tourstrecken: updatedTourstrecken
                    };
                });

                // Set maut_procent if needed
                const mautValue = kunde.maut ? '12,50' : '0,00';
                setFormData(prev => ({
                    ...prev,
                    maut_procent: mautValue
                }));
            } catch (err) {
                console.error('Error fetching customer:', err);
            }
        }
    };

    const validateForm = async (data) => {
        try {
            await validationSchema.validate(data, { abortEarly: false });
            return true;
        } catch (err) {
            if (err.inner) {
                const errors = err.inner.reduce((acc, error) => ({
                    ...acc,
                    [error.path]: error.message
                }), {});
                setError(Object.values(errors).join('\n'));
                console.error('Validation errors:', errors);
            } else {
                setError(err.message);
                console.error('Validation error:', err.message);
            }
            return false;
        }
    };

    const generateTournummer = async () => {
        console.log('[generateTournummer] START at', new Date().toISOString());
        setIsLoadingTournummer(true);
        try {
            // Fetch the latest tournummer from PocketBase
            console.log('[generateTournummer] Fetching latest tournummer from PocketBase...');
            const recordService = pb.collection('tourplanung');
            const fetchStart = performance.now();
            const result = await recordService.getList(1, 1, {
                sort: '-created',
                filter: 'tournummer != ""',
            });
            const fetchEnd = performance.now();
            console.log(`[generateTournummer] PocketBase fetch took ${(fetchEnd - fetchStart).toFixed(2)} ms`);
            let lastTournummer = null;
            if (result && result.items && result.items.length > 0) {
                lastTournummer = result.items[0].tournummer;
                console.log('[generateTournummer] Last tournummer:', lastTournummer);
            } else {
                console.log('[generateTournummer] No previous tournummer found, starting at T-0001');
            }
            let nextNumber = 1;
            if (lastTournummer && /^T-(\d{4})$/.test(lastTournummer)) {
                nextNumber = parseInt(lastTournummer.slice(2), 10) + 1;
            } else if (lastTournummer && /^T-(\d{4,})$/.test(lastTournummer)) {
                nextNumber = parseInt(lastTournummer.slice(2), 10) + 1;
            }
            const newTournummer = `T-${nextNumber.toString().padStart(4, '0')}`;
            console.log('[generateTournummer] Generated new tournummer:', newTournummer);
            setFormData(prev => ({...prev, tournummer: newTournummer}));
            return newTournummer;
        } catch (err) {
            console.error('[generateTournummer] Error generating tournummer:', err);
            return '';
        } finally {
            setIsLoadingTournummer(false);
            console.log('[generateTournummer] END at', new Date().toISOString());
        }
    };

    useEffect(() => {
        if (isOpen && !isEditMode) {
            setFormData(prev => ({
                ...prev,
                tourstrecken: [
                    {
                        volgnummer: 1,
                        adresse: '',
                        erwartete_ankunftzeit: '',
                        laden_liefern: 'touranfang',
                        strecke_kilometer: 0,
                        hinweise: '',
                        laden_card: {
                            waren: 'Fleisch',
                            temperatur_anforderungen: '',
                            verpackungsart: 'Kisten',
                            gewicht: '',
                            menge: '',
                            hinweise: ''
                        },
                        comment: ''
                    }
                ]
            }));
            generateTournummer();
        }
        // Only run on open/create
    }, [isOpen, isEditMode]);

    useEffect(() => {
        let isMounted = true;
        pb.collection('laender').getFullList({ sort: 'name' })
            .then(data => {
                if (isMounted) setLaender(data);
            })
            .catch(err => {
                if (isMounted) setLaender([]);
            });
        return () => { isMounted = false; };
    }, []);

    useEffect(() => {
        if (isEditMode && tourData) {
            // If tourstrecken is a string, parse it, otherwise use as is
            let parsedTourstrecken = [];
            if (typeof tourData.tourstrecken === 'string') {
                try {
                    parsedTourstrecken = JSON.parse(tourData.tourstrecken);
                } catch (e) {
                    parsedTourstrecken = [];
                }
            } else if (Array.isArray(tourData.tourstrecken)) {
                parsedTourstrecken = tourData.tourstrecken;
            }
            // Ensure all laden/liefern fields are present for each tourstrecke
            const completeTourstrecken = (parsedTourstrecken || []).map(ensureAllTourstreckeFields);
            setFormData(prev => ({
                ...prev,
                ...tourData,
                tourstrecken: completeTourstrecken,
            }));
        }
    }, [isEditMode, tourData]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (loadingStates.form) return;

        setLoadingState('form', true);
        setError(null);

        try {
            let currentFormData = { ...formData };
            // First validate the form
            const isValid = await validateForm(currentFormData);
            if (!isValid) {
                console.error('Form validation failed:', currentFormData);
                setLoadingState('form', false);
                return;
            }
            // Convert European formatted numbers to US format for database
            const cleanedTourstrecken = formData.tourstrecken.map(ensureAllTourstreckeFields);
            const submissionData = {
                ...currentFormData,
                tourdatum: currentFormData.tourdatum ? new Date(currentFormData.tourdatum).toISOString() : null,
                rohertrag: parseEuropeanNumber(currentFormData.rohertrag),
                vereinbarter_preis_sub: currentFormData.subunternehmer ? parseEuropeanNumber(currentFormData.vereinbarter_preis_sub) : null,
                dieselfloater_procent: parseEuropeanNumber(currentFormData.dieselfloater_procent),
                maut_procent: parseEuropeanNumber(currentFormData.maut_procent),
                brutto: calculatedValues.brutto,
                rohertrag_dieselfloater: calculatedValues.rohertrag_dieselfloater,
                kilometerpreise: calculatedValues.kilometerpreise,
                tourstrecken: cleanedTourstrecken
            };
            const recordService = pb.collection('tourplanung');
            recordService.client.autoCancellation = false;
            if (!isEditMode) {
                await recordService.create(submissionData);
            } else {
                await recordService.update(tourData.id, submissionData);
            }
            if (isMountedRef.current) {
                onSuccess();
                onClose();
            }
        } catch (err) {
            handleError(err);
            console.error('Error during save:', err);
        } finally {
            setLoadingState('form', false);
        }
    };

    // Helper function to ensure all tourstrecke fields are present
    const ensureAllTourstreckeFields = (ts) => ({
        warenladen: '', gewichtladen: '', mengeladen: '', templaden: '', packungladen: '',
        warenliefern: '', gewichtliefern: '', mengeliefern: '', templiefern: '', packungliefern: '',
        comment: '', // Kommentare
        liefern: false,
        ...ts
    });

    // Handler for when a new address is created
    const handleAdresseCreated = (newAdresse) => {
        setAddresses(prev => [...prev, newAdresse]);
        // Directly set the new address for the correct tourstrecke
        setFormData(prev => ({
            ...prev,
            tourstrecken: prev.tourstrecken.map((tourstrecke, i) =>
                i === adresseModalCallbackIndex ? { ...tourstrecke, adresse: newAdresse.id } : tourstrecke
            )
        }));
        setIsAdresseModalOpen(false);
        setAdresseModalCallbackIndex(null);
    };

    // Handle new kunde creation success
    const handleKundeCreated = (newKunde) => {
        // Add the new kunde to the kunden list
        setCustomers(prevCustomers => [...prevCustomers, newKunde]);

        // Select the new kunde in the form
        setFormData(prevData => ({
            ...prevData,
            kunde: newKunde.id
        }));

        // Close the kunde modal
        setIsCustomerModalOpen(false);
    };

    // Handle new fahrzeug creation success
    const handleFahrzeugCreated = (newFahrzeug) => {
        setFormData(prevData => ({
            ...prevData,
            fahrzeug: newFahrzeug.kennzeichen
        }));
        setIsFahrzeugModalOpen(false);
    };

    // Handle new auflieger creation success
    const handleAufliegerCreated = (newAuflieger) => {
        setFormData(prev => ({
            ...prev,
            auflieger: newAuflieger.kennzeichen
        }));
        setIsAufliegerModalOpen(false);
    };

    // Handle new mitarbeiter (fahrer) creation success
    const handleMitarbeiterCreated = (newMitarbeiter) => {
        if (!newMitarbeiter) {
            setIsMitarbeiterModalOpen(false);
            return;
        }
        setFormData(prev => ({
            ...prev,
            fahrer: `${newMitarbeiter.vorname} ${newMitarbeiter.nachname}`
        }));
        setIsMitarbeiterModalOpen(false);
    };

    const handleTemperaturOpen = useCallback((index, type) => {
        console.log('Attempting to open temperature modal for index:', index, 'type:', type);
        console.log('Current state before update:', { isTemperaturModalOpen, selectedTourstreckeIndex, selectedTemperatureType });
        setSelectedTourstreckeIndex(index);
        setSelectedTemperatureType(type);
        setIsTemperaturModalOpen(true);
        console.log('State updated to open modal');
    }, [isTemperaturModalOpen, selectedTourstreckeIndex, selectedTemperatureType]);

    const handleTemperaturSelect = useCallback((temperature) => {
        setFormData(prev => ({
            ...prev,
            tourstrecken: prev.tourstrecken.map((tourstrecke, i) => {
                if (i === selectedTourstreckeIndex) {
                    return {
                        ...tourstrecke,
                        [selectedTemperatureType]: temperature
                    };
                }
                return tourstrecke;
            })
        }));
    }, [selectedTourstreckeIndex, selectedTemperatureType]);

    const handleTemperaturClose = useCallback(() => {
        console.log('Closing temperature modal');
        setIsTemperaturModalOpen(false);
    }, []);

    const fetchTemperaturAnforderungen = useCallback(async () => {
        try {
            setTemperaturAnforderungenLoading(true);
            const records = await pb.collection('temperatur_anforderung').getFullList({
                sort: 'temperatur_anforderung'
            });
            setTemperaturAnforderungen(records);
        } catch (err) {
            console.error('Error fetching temperatur anforderungen:', err);
        } finally {
            setTemperaturAnforderungenLoading(false);
        }
    }, []);

    useEffect(() => {
        console.log('Current modal open state:', isTemperaturModalOpen);
        if (isTemperaturModalOpen) {
            console.log('Modal is open, fetching temperature requirements');
            fetchTemperaturAnforderungen();
        }
    }, [isTemperaturModalOpen, fetchTemperaturAnforderungen]);

    // VERPACKUNGSARTEN STATE
    const [verpackungsarten, setVerpackungsarten] = useState([]);
    const [verpackungsartenLoading, setVerpackungsartenLoading] = useState(false);

    const fetchVerpackungsarten = useCallback(async () => {
        try {
            setVerpackungsartenLoading(true);
            const records = await pb.collection('verpackungsart').getFullList({ sort: 'verpackungsname' });
            setVerpackungsarten(records);
        } catch (err) {
            console.error('Error fetching verpackungsarten:', err);
        } finally {
            setVerpackungsartenLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchVerpackungsarten();
    }, [fetchVerpackungsarten]);

    // WAREN STATE
    const [warenList, setWarenList] = useState([]);
    const [warenListLoading, setWarenListLoading] = useState(false);

    const fetchWarenList = useCallback(async () => {
        try {
            setWarenListLoading(true);
            const records = await pb.collection('waren').getFullList({ sort: 'warenname' });
            setWarenList(records);
        } catch (err) {
            console.error('Error fetching waren:', err);
        } finally {
            setWarenListLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchWarenList();
    }, [fetchWarenList]);

    // DEBUG: Show if modal should be visible
    if (isTemperaturModalOpen) {
        console.log('DEBUG: Modal should be visible! Props:', {
            isTemperaturModalOpen,
            temperaturAnforderungen,
            temperaturAnforderungenLoading
        });
    }

    // Status options from the collection schema
    const statusOptions = [
        { value: 'geplant', label: 'Geplant' },
        { value: 'geändert', label: 'Geändert' },
        { value: 'gestartet', label: 'Gestartet' },
        { value: 'beendet', label: 'Beendet' },
        { value: 'rechnung', label: 'Rechnung' },
        { value: 'bezahlt', label: 'Bezahlt' },
        { value: 'gesperrt', label: 'Gesperrt' },
        { value: 'storniert', label: 'Storniert' }
    ];

    // Loading states for individual operations
    const [loadingStates, setLoadingStates] = useState({
        form: false,
        distance: false,
        customers: false,
        costCenters: false,
        addresses: false
    });

    const setLoadingState = (key, value) => {
        setLoadingStates(prev => ({
            ...prev,
            [key]: value
        }));
    };

    // State for select options
    const [customer, setCustomer] = useState([]);
    const [address, setAddress] = useState([]);
    const [costCenter, setCostCenter] = useState([]);

    // Data fetching functions
    const fetchCustomers = useCallback(async () => {
        try {
            const response = await pb.collection('kunde').getFullList();
            setCustomers(response.filter(item => item.active === true));
        } catch (err) {
            console.error('Error fetching customers:', err);
        }
    }, []);

    const fetchAddresses = useCallback(async () => {
        try {
            const response = await pb.collection('adresse').getFullList();
            setAddresses(response.filter(item => item.active === true));
        } catch (err) {
            console.error('Error fetching addresses:', err);
        }
    }, []);

    const fetchCostCenters = useCallback(async () => {
        try {
            const response = await pb.collection('kostenstelle').getFullList();
            setCostCenters(response.filter(item => item.active === true));
        } catch (err) {
            console.error('Error fetching cost centers:', err);
        }
    }, []);

    const fetchDieselfloater = useCallback(async () => {
        try {
            setDieselfloaterLoading(true);
            const response = await pb.collection('dieselfloater').getFirstListItem(
                'active=true',
                {
                    sort: '-created',
                    limit: 1
                }
            );
            if (response) {
                // Convert to European format (12.34 -> 12,34)
                const europeanFormat = response.dieselfloater.toString().replace('.', ',');
                setDieselfloater(europeanFormat);
                if (!isEditMode) {
                    setFormData(prev => ({
                        ...prev,
                        dieselfloater_procent: europeanFormat
                    }));
                }
            }
        } catch (err) {
            console.error('Error fetching dieselfloater:', err);
        } finally {
            setDieselfloaterLoading(false);
        }
    }, [isEditMode]);

    useEffect(() => {
        if (isOpen) {
            fetchCustomers();
            fetchAddresses();
            fetchCostCenters();
            fetchDieselfloater();
        }
    }, [isOpen, fetchCustomers, fetchAddresses, fetchCostCenters, fetchDieselfloater]);

    useEffect(() => {
        if (isEditMode && tourData) {
            // Handle both ISO format (2025-04-11T00:00:00) and PocketBase format (2025-04-11 00:00:00)
            let formattedDateTime = '';
            if (tourData.tourdatum) {
                const dateStr = tourData.tourdatum.includes('T') ? 
                    tourData.tourdatum : 
                    tourData.tourdatum.replace(' ', 'T');
                const dateObj = new Date(dateStr);
                // Format as YYYY-MM-DDTHH:MM for datetime-local input
                formattedDateTime = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}T${String(dateObj.getHours()).padStart(2, '0')}:${String(dateObj.getMinutes()).padStart(2, '0')}`;
            }
            
            setFormData(prev => ({
                ...prev,
                tournummer: tourData.tournummer, // Make sure this is set
                tourdatum: formattedDateTime,
                status: tourData.status,
                kunde: tourData.kunde?.id || '',
                kundenreferenz: tourData.kundenreferenz || '',
                fahrzeug: tourData.fahrzeug || '',
                auflieger: tourData.auflieger || '',
                fahrer: tourData.fahrer || '',
                subunternehmer: tourData.subunternehmer || false,
                subunternehmer_name: tourData.subunternehmer_name || '',
                vereinbarter_preis_sub: tourData.vereinbarter_preis_sub || '',
                rohertrag: tourData.rohertrag || '',
                dieselfloater_procent: tourData.dieselfloater_procent || '',
                maut_procent: tourData.maut_procent || '',
                brutto: tourData.brutto || 0,
                rohertrag_dieselfloater: tourData.rohertrag_dieselfloater || 0,
                tourstrecke_km: tourData.tourstrecke_km || 0,
                kilometerpreise: tourData.kilometerpreise || 0,
                kostenstelle: tourData.kostenstelle || '',
                tourstrecken: tourData.tourstrecken || []
            }));
        }
    }, [tourData, isEditMode]);

    const handleTourDateDoubleClick = () => {
        const now = new Date();
        const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        setFormData(prev => ({
            ...prev,
            tourdatum: formattedDate
        }));
    };

    // Sums all strecke_kilometer from tourstrecken and sets tourstrecke_km
    const handleSumTourstreckeKm = () => {
        const total = (formData.tourstrecken || []).reduce((sum, t) => {
            const val = parseFloat(t.strecke_kilometer) || 0;
            return sum + val;
        }, 0);
        setFormData(prev => ({ ...prev, tourstrecke_km: total }));
    };

    // Calculate distance between previous and current tourstrecke addresses
    const handleCalculateStreckeKm = async (index) => {
        if (index < 1) return;
        
        const prevAdresseId = formData.tourstrecken[index - 1]?.adresse;
        console.log('Previous Adresse ID:', prevAdresseId);
        const currAdresseId = formData.tourstrecken[index]?.adresse;
        console.log('Current Adresse ID:', currAdresseId);
        if (!prevAdresseId || !currAdresseId) {
            alert('Beide Adressen müssen ausgewählt sein.');
            return;
        }
        try {
            // use the pocketbase collection adresse to get the coordinates of each ID.
            const prevAdresse = await pb.collection('adresse').getFirstListItem(`id="${prevAdresseId}"`);
            const currAdresse = await pb.collection('adresse').getFirstListItem(`id="${currAdresseId}"`);

            // now get the coordinates from the response and show them in console log
            const prevKoordinaten = prevAdresse.koordinaten;
            console.log('Previous Koordinaten:', prevKoordinaten);
            const currKoordinaten = currAdresse.koordinaten;
            console.log('Current Koordinaten:', currKoordinaten);

            // Split koordinaten string into lat/lon for each address
            const [lat1, lon1] = prevKoordinaten.split(',');
            const [lat2, lon2] = currKoordinaten.split(',');
            // use calcTourStrecke.js to calculate the distance between the two addresses and fill it in Strecke Kilometer of the current tourstrecke
            const distance = await getDistanceFromCoordinates(lat1, lon1, lat2, lon2);
            if (distance) {
                setFormData(prev => ({
                    ...prev,
                    tourstrecken: prev.tourstrecken.map((t, i) =>
                        i === index ? { ...t, strecke_kilometer: distance } : t
                    )
                }));
            } else {
                alert('Keine Distanz gefunden.');
            }
            handleSumTourstreckeKm();
        } catch (err) {
            alert('Fehler bei der Distanzberechnung.');
        }
    };

    if (!isOpen) return null;

    return (
        <div className="module-modal-content tour-modal">
            <form className="modal-form" onSubmit={handleSubmit}>
                {error && <div className="error-message">{error}</div>}
                <div className="panels">
                    <div className="panel-left">
                        <div className="form-group">
                            <div className="inline-fields">
                                <div className={isEditMode ? '' : 'hidden-field'}>
                                    <label className="modal-form-label">Tournummer</label>
                                    <input 
                                        type="text" 
                                        name="tournummer" 
                                        value={formData.tournummer || ''} 
                                        onChange={handleChange} 
                                        placeholder="Tournummer" 
                                        disabled={true} 
                                    />
                                </div>
                                <div>
                                    <label className="modal-form-label">Tourdatum</label>
                                    <DatePicker
                                        selected={formData.tourdatum ? new Date(formData.tourdatum) : null}
                                        onChange={(date) => {
                                            if (date) {
                                                setFormData(prev => {
                                                    const isoDate = date.toISOString();
                                                    const updatedTourstrecken = [...prev.tourstrecken];
                                                    if (updatedTourstrecken.length > 0) {
                                                        updatedTourstrecken[0] = {
                                                            ...updatedTourstrecken[0],
                                                            erwartete_ankunftzeit: isoDate
                                                        };
                                                    }
                                                    return {
                                                        ...prev,
                                                        tourdatum: isoDate,
                                                        tourstrecken: updatedTourstrecken
                                                    };
                                                });
                                            }
                                        }}
                                        showTimeSelect
                                        dateFormat="dd.MM.yyyy HH:mm"
                                        timeFormat="HH:mm"
                                        timeIntervals={15}
                                        locale={de}
                                        disabled={isLoadingTournummer}
                                        className="form-control"
                                        placeholderText="Datum und Uhrzeit auswählen"
                                        minDate={new Date()}
                                        onDoubleClick={handleTourDateDoubleClick}
                                    />
                                    {isLoadingTournummer && <span className="loading-indicator">Tournummer wird generiert...</span>}
                                </div>
                                <div>
                                    <label className="modal-form-label">Status</label>
                                    <select 
                                        name="status"
                                        className="status-input"
                                        value={formData.status} 
                                        onChange={handleChange}
                                        disabled={isLoadingTournummer}
                                    >
                                        {statusOptions.map(option => (
                                            <option key={option.value} value={option.value}>
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div className="form-group">
                            <div className="inline-fields">
                                <div>
                                    <label className="modal-form-label">Kunde <button 
                                        type="button" 
                                        className="icon-button add-button" 
                                        onClick={() => setIsCustomerModalOpen(true)}
                                        title="Neuen Kunden hinzufügen"
                                    >
                                        <FaPlus />
                                    </button></label>
                                    <select 
                                        name="kunde" 
                                        value={formData.kunde} 
                                        onChange={handleCustomerChange} 
                                        required
                                        disabled={loadingStates.customers}
                                    >
                                        <option value="">Kunde auswählen</option>
                                        {customers.map((customer) => (
                                            <option key={customer.id} value={customer.id}>
                                                {customer.kurzname}
                                            </option>
                                        ))}
                                    </select>
                                    {loadingStates.customers && <span className="loading-indicator">Laden...</span>}
                                </div>
                                <div>
                                    <label className="modal-form-label">Kundenreferenz</label>
                                    <input type="text" name="kundenreferenz" value={formData.kundenreferenz} onChange={handleChange} placeholder="Kundenreferenz" />
                                </div>
                            </div>
                        </div>
                        <div className="form-group">
                            <div className="inline-fields">
                                <div>
                                    <label className="modal-form-label">Fahrzeug <button 
                                        type="button" 
                                        className="icon-button add-button" 
                                        onClick={() => setIsFahrzeugModalOpen(true)}
                                        title="Neues Fahrzeug hinzufügen"
                                    >
                                        <FaPlus />
                                    </button><button 
                                        type="button" 
                                        className="icon-button list-button" 
                                        onClick={() => setIsFahrzeugListModalOpen(true)}
                                        title="Fahrzeug auswählen"
                                    >
                                        <FaSearch />
                                    </button></label>
                                    <input 
                                        type="text" 
                                        name="fahrzeug" 
                                        value={formData.fahrzeug} 
                                        onChange={handleChange} 
                                        placeholder="Fahrzeug" 
                                    />
                                </div>
                                <div>
                                    <label className="modal-form-label">Auflieger <button 
                                        type="button" 
                                        className="icon-button add-button" 
                                        onClick={() => setIsAufliegerModalOpen(true)}
                                        title="Neuen Auflieger hinzufügen"
                                    >
                                        <FaPlus />
                                    </button><button 
                                        type="button" 
                                        className="icon-button list-button" 
                                        onClick={() => setIsAufliegerListModalOpen(true)}
                                        title="Auflieger auswählen"
                                    >
                                        <FaSearch />
                                    </button></label>
                                    <input type="text" name="auflieger" value={formData.auflieger} onChange={handleChange} placeholder="Auflieger" />
                                </div>
                                <div>
                                    <label className="modal-form-label">Fahrer <button 
                                        type="button" 
                                        className="icon-button add-button" 
                                        onClick={() => setIsMitarbeiterModalOpen(true)}
                                        title="Neuen Fahrer hinzufügen"
                                    >
                                        <FaPlus />
                                    </button><button 
                                        type="button" 
                                        className="icon-button list-button" 
                                        onClick={() => setIsMitarbeiterListModalOpen(true)}
                                        title="Fahrer auswählen"
                                    >
                                        <FaSearch />
                                    </button></label>
                                    <input type="text" name="fahrer" value={formData.fahrer} onChange={handleChange} placeholder="Fahrer" />
                                </div>
                            </div>
                        </div>
                        <div className="form-group">
                            <div className="checkbox-container">
                                <input 
                                    type="checkbox" 
                                    id="subunternehmer"
                                    name="subunternehmer" 
                                    checked={formData.subunternehmer} 
                                    onChange={(e) => setFormData({ ...formData, subunternehmer: e.target.checked })} 
                                />
                                <label htmlFor="subunternehmer">Subunternehmer</label>
                            </div>
                            {formData.subunternehmer && (
                                <div className="inline-fields">
                                    <div>
                                        <label className="modal-form-label">Subunternehmer Name</label>
                                        <input type="text" name="subunternehmer_name" value={formData.subunternehmer_name} onChange={handleChange} placeholder="Subunternehmer Name" />
                                    </div>
                                    <div>
                                        <label className="modal-form-label">Vereinbarter Preis</label>
                                        <input 
                                            type="text" 
                                            name="vereinbarter_preis_sub" 
                                            value={formData.vereinbarter_preis_sub} 
                                            onChange={handleChange} 
                                            placeholder="Vereinbarter Preis" 
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className="form-group">
                            <div className="inline-fields">
                                <div>
                                    <label className="modal-form-label">Rohertrag (€)</label>
                                    <input 
                                        type="text" 
                                        name="rohertrag" 
                                        placeholder='0,00'
                                        value={formData.rohertrag} 
                                        onChange={handleChange} 
                                        required 
                                    />
                                </div>
                                <div>
                                    <label className="modal-form-label">Dieselfloater (%)</label>
                                    <input 
                                        type="text" 
                                        name="dieselfloater_procent"
                                        placeholder='0,00'
                                        value={formData.dieselfloater_procent} 
                                        onChange={handleChange} 
                                        disabled={dieselfloaterLoading}
                                    />
                                    {dieselfloaterLoading && <span className="loading-indicator">Laden...</span>}
                                </div>
                                <div>
                                    <label className="modal-form-label">Maut (%)</label>
                                    <input 
                                        type="text" 
                                        name="maut_procent"
                                        placeholder='0,00'
                                        value={formData.maut_procent} 
                                        onChange={handleChange} 
                                    />
                                </div>
                            </div>
                            
                            <div className="inline-fields">
                                <div>
                                    <label className="modal-form-label">Brutto (€)</label>
                                    <input 
                                        type="text" 
                                        name="brutto" 
                                        value={formatNumberEuropean(calculatedValues.brutto)} 
                                        readOnly 
                                        disabled 
                                        className="readonly-field" 
                                    />
                                </div>
                                <div>
                                    <label className="modal-form-label">Rohertrag mit Dieselfloater (€)</label>
                                    <input 
                                        type="text" 
                                        name="rohertrag_dieselfloater" 
                                        value={formatNumberEuropean(calculatedValues.rohertrag_dieselfloater)} 
                                        readOnly 
                                        disabled 
                                        className="readonly-field" 
                                    />
                                </div>
                            </div>
                            
                            <div className="inline-fields">
                                <div>
                                    <label className="modal-form-label">Tourstrecke (km)</label>
                                    <div className="input-with-button">
                                        <input 
                                            type="text" 
                                            name="tourstrecke_km" 
                                            value={formData.tourstrecke_km} 
                                            onChange={handleChange} 
                                            min="0" 
                                        />
                                        <button 
                                            type="button" 
                                            className="icon-button calc-button" 
                                            onClick={handleSumTourstreckeKm}
                                            disabled={isCalculatingDistances}
                                            title="Distanzen berechnen"
                                        >
                                            <FaCalculator />
                                            {isCalculatingDistances && <span className="loading-spinner"></span>}
                                        </button>
                                    </div>
                                </div>
                                <div>
                                    <label className="modal-form-label">Kilometerpreis (€/km)</label>
                                    <input 
                                        type="text" 
                                        name="kilometerpreise" 
                                        value={formatNumberEuropean(calculatedValues.kilometerpreise)} 
                                        readOnly 
                                        disabled 
                                        className="readonly-field" 
                                    />
                                </div>
                                <div>
                                    <label className="modal-form-label">Kostenstelle</label>
                                    <select 
                                        name="kostenstelle" 
                                        value={formData.kostenstelle} 
                                        onChange={handleChange}
                                        disabled={loadingStates.costCenters}
                                    >
                                        <option value="">Kostenstelle auswählen</option>
                                        {costCenters.map((costCenter) => (
                                            <option key={costCenter.id} value={costCenter.id}>
                                                {costCenter.kostenstelle}
                                            </option>
                                        ))}
                                    </select>
                                    {loadingStates.costCenters && <span className="loading-indicator">Laden...</span>}
                                </div>
                            </div>
                        </div>
                        <div className="form-group">
                            <label className="modal-form-label">Tourkommentare</label>
                            <textarea
                                name="tourkommentare"
                                value={formData.tourkommentare}
                                onChange={handleChange}
                                placeholder="Allgemeiner Kommentar zur Tour..."
                                className="tourstrecke-comment-field"
                                rows={2}
                                style={{ width: '100%', resize: 'none', minHeight: '2.5em', maxHeight: '2.5em', overflow: 'hidden' }}
                            />
                        </div>
                    </div>
                    <div className="panel-right">
                        <div className="form-group">
                            <h3>Tourstrecken</h3>
                            <button type="button" className="add-tourstrecke-button" onClick={addTourstrecke}>+ Tourstrecke hinzufügen</button>
                            {formData.tourstrecken.map((tourstrecke, index) => (
                                <div key={index} className="tourstrecke-item">
                                    <div className="tourstrecke-header" onClick={() => toggleTourstrecke(index)}>
                                        <h4>Tourstrecke {tourstrecke.volgnummer}{tourstrecke.adresse ? ` - ${addresses.find(addr => addr.id === tourstrecke.adresse)?.kurzname || tourstrecke.adresse} (${formatGermanDate(tourstrecke.erwartete_ankunftzeit)})` : ' - Keine Adresse'}</h4>
                                        {/* Action-specific waren/gewicht/menge display */}
                                        {(() => {
                                            const ladenParts = [];
                                            if (tourstrecke.warenladen) ladenParts.push(tourstrecke.warenladen);
                                            if (tourstrecke.gewichtladen) ladenParts.push(tourstrecke.gewichtladen);
                                            if (tourstrecke.mengeladen) ladenParts.push(tourstrecke.mengeladen);

                                            const liefernParts = [];
                                            if (tourstrecke.warenliefern) liefernParts.push(tourstrecke.warenliefern);
                                            if (tourstrecke.gewichtliefern) liefernParts.push(tourstrecke.gewichtliefern);
                                            if (tourstrecke.mengeliefern) liefernParts.push(tourstrecke.mengeliefern);

                                            const action = tourstrecke.laden_liefern;
                                            // Always show for the first tourstrecke if any data is present
                                            if (index === 0 && (ladenParts.length > 0 || liefernParts.length > 0)) {
                                                return (
                                                    <>
                                                        {ladenParts.length > 0 && (
                                                            <div style={{ fontSize: '0.8em', color: '#888', marginTop: '2px' }}>
                                                                <b>Laden:</b> {ladenParts.join(' | ')}
                                                            </div>
                                                        )}
                                                        {liefernParts.length > 0 && (
                                                            <div style={{ fontSize: '0.8em', color: '#888', marginTop: '2px' }}>
                                                                <b>Liefern:</b> {liefernParts.join(' | ')}
                                                            </div>
                                                        )}
                                                    </>
                                                );
                                            }
                                            // For other tourstrecken, show based on action
                                            return (
                                                <>
                                                    {(action === 'laden' || action === 'laden_und_liefern') && ladenParts.length > 0 && (
                                                        <div style={{ fontSize: '0.8em', color: '#888', marginTop: '2px' }}>
                                                            <b>Laden:</b> {ladenParts.join(' | ')}
                                                        </div>
                                                    )}
                                                    {(action === 'liefern' || action === 'laden_und_liefern') && liefernParts.length > 0 && (
                                                        <div style={{ fontSize: '0.8em', color: '#888', marginTop: '2px' }}>
                                                            <b>Liefern:</b> {liefernParts.join(' | ')}
                                                        </div>
                                                    )}
                                                </>
                                            );
                                        })()}
                                        <div className="tourstrecke-actions">
                                            {index > 0 && (
                                                <button 
                                                    type="button" 
                                                    className="remove-tourstrecke-button"
                                                    onClick={(e) => {
                                                        e.stopPropagation(); // Prevent expanding/collapsing when clicking the button
                                                        removeTourstrecke(index);
                                                    }}
                                                    title="Tourstrecke entfernen"
                                                >
                                                    ✕
                                                </button>
                                            )}
                                            <span className="expand-icon">{expandedTourstrecke === index ? '−' : '+'}</span>
                                        </div>
                                    </div>
                                    {expandedTourstrecke === index && (
                                        <div className="tourstrecke-details">
                                            <div className="tourstrecke-cards-wrapper">
                                                <div className="cards-container">
                                                    {/* Main Info Card - always shown */}
                                                    <div className="card info-card">
                                                        <h5>Tourstrecke Information</h5>
                                                        <div className="card-content">
                                                            <div className="modal-form-adresse-container">
                                                                <label className="modal-form-label">Adresse</label>
                                                                <div className='modal-form-adresse-tourstrecke'>
                                                                    <select
                                                                        name="adresse"
                                                                        value={tourstrecke.adresse}
                                                                        onChange={(e) => handleTourstreckeChange(index, e)}
                                                                        disabled={loadingStates.addresses}
                                                                        className="small-input"
                                                                    >
                                                                        <option value="">Adresse auswählen</option>
                                                                        {addresses.map((address) => (
                                                                            <option key={address.id} value={address.id}>
                                                                                {address.kurzname} - {address.plz} {address.ort}
                                                                            </option>
                                                                        ))}
                                                                    </select>
                                                                    <button
                                                                        type="button"
                                                                        className="adresse-plus-button"
                                                                        title="Neue Adresse anlegen"
                                                                        style={{marginLeft:'4px'}} 
                                                                        onClick={() => {
                                                                            setAdresseModalCallbackIndex(index);
                                                                            setIsAdresseModalOpen(true);
                                                                        }}
                                                                        disabled={loadingStates.addresses}
                                                                    >
                                                                        <FaPlus />
                                                                    </button>
                                                                    {loadingStates.addresses && <span className="loading-indicator">Laden...</span>}
                                                                </div>
                                                            </div>
                                                            <div>
                                                                <label className="modal-form-label">Erwartete Ankunftszeit</label>
                                                                <DatePicker
                                                                    selected={tourstrecke.erwartete_ankunftzeit ? new Date(tourstrecke.erwartete_ankunftzeit) : null}
                                                                    onChange={(date) => {
                                                                        if (date) {
                                                                            // Use the date object directly
                                                                            setFormData(prev => ({
                                                                                ...prev,
                                                                                tourstrecken: prev.tourstrecken.map((tourstrecke, i) => {
                                                                                    if (i === index) {
                                                                                        return {
                                                                                            ...tourstrecke,
                                                                                            erwartete_ankunftzeit: date.toISOString()
                                                                                        };
                                                                                    }
                                                                                    return tourstrecke;
                                                                                })
                                                                            }));
                                                                        }
                                                                    }}
                                                                    showTimeSelect
                                                                    dateFormat="dd.MM.yyyy HH:mm"
                                                                    timeFormat="HH:mm"
                                                                    timeIntervals={15}
                                                                    locale={de}
                                                                    disabled={isLoadingTournummer}
                                                                    className="form-control"
                                                                    placeholderText="Datum und Uhrzeit auswählen"
                                                                    minDate={formData.tourdatum ? new Date(formData.tourdatum) : new Date()}
                                                                />
                                                            </div>
                                                            <div>
                                                                <label className="modal-form-label">Laden/Liefern</label>
                                                                <select 
                                                                    name="laden_liefern" 
                                                                    value={tourstrecke.laden_liefern} 
                                                                    onChange={(e) => handleTourstreckeChange(index, e)}
                                                                    disabled={index === 0 && tourstrecke.laden_liefern === 'touranfang'}
                                                                    className="small-input"
                                                                >
                                                                    {index === 0 && (
                                                                        <option value="touranfang">Touranfang</option>
                                                                    )}
                                                                    <option value="laden">Laden</option>
                                                                    <option value="liefern">Liefern</option>
                                                                    <option value="laden_und_liefern">Liefern und Laden</option>
                                                                    <option value="tourende">Tourende</option>
                                                                </select>
                                                            </div>
                                                            <div>
                                                                <label className="modal-form-label">Strecke Kilometer</label>
                                                                <div style={{display:'flex',alignItems:'center',gap:'0.5em'}}>
                                                                    <input 
                                                                        type="text" 
                                                                        name="strecke_kilometer" 
                                                                        value={tourstrecke.strecke_kilometer} 
                                                                        onChange={(e) => handleTourstreckeChange(index, e)} 
                                                                        placeholder="Strecke Kilometer" 
                                                                        disabled={tourstrecke.laden_liefern === 'touranfang'}
                                                                        className="small-input"
                                                                    />
                                                                    {index > 0 && (
                                                                        <button
                                                                            type="button"
                                                                            className="icon-button calc-button"
                                                                            title="Strecke automatisch berechnen"
                                                                            onClick={() => handleCalculateStreckeKm(index)}
                                                                            disabled={tourstrecke.laden_liefern === 'touranfang'}
                                                                        >
                                                                            <FaCalculator />
                                                                        </button>
                                                                    )}
                                                                </div>
                                                                
                                                            </div>
                                                            <div>
                                                                <label className="modal-form-label">Kommentar</label>
                                                                <textarea
                                                                    name="comment"
                                                                    value={tourstrecke.comment || ''}
                                                                    onChange={(e) => handleTourstreckeChange(index, e)}
                                                                    placeholder="Kommentar zu dieser Tourstrecke..."
                                                                    className="tourstrecke-comment-field"
                                                                    rows={2}
                                                                    style={{ width: '100%', resize: 'none', minHeight: '2.5em', maxHeight: '2.5em', overflow: 'hidden' }}
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Liefern Card - shown for liefern, laden_und_liefern, or tourende with liefern=true */}
                                                    {(['liefern', 'laden_und_liefern'].includes(tourstrecke.laden_liefern) || 
                                                    (tourstrecke.laden_liefern === 'tourende' && tourstrecke.liefern)) && (
                                                        <div className="card liefern-card">
                                                            <h5>Zu liefern (To Deliver)</h5>
                                                            <div className="card-content">
                                                                <div>
                                                                    <label className="modal-form-label">Waren</label>
                                                                    <select 
                                                                        name="warenliefern" 
                                                                        value={tourstrecke.warenliefern} 
                                                                        onChange={(e) => handleTourstreckeChange(index, e)}
                                                                        className="small-input"
                                                                    >
                                                                        <option value="">Wählen Sie eine Ware</option>
                                                                        {warenListLoading ? (
                                                                            <option disabled>Loading...</option>
                                                                        ) : (
                                                                            warenList.map((w) => (
                                                                                <option key={w.id} value={w.warenname}>
                                                                                    {w.warenname}
                                                                                </option>
                                                                            ))
                                                                        )}
                                                                    </select>
                                                                </div>
                                                                <div>
                                                                    <label className="modal-form-label">Temperatur Anforderungen</label>
                                                                    <div className="temperature-input-container">
                                                                        <input 
                                                                            type="text" 
                                                                            name="templiefern" 
                                                                            value={tourstrecke.templiefern || ''} 
                                                                            onChange={(e) => handleTourstreckeChange(index, e)}
                                                                            placeholder="Temperatur" 
                                                                            className="small-input"
                                                                        />
                                                                        <button 
                                                                            type="button" 
                                                                            className="select-button"
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                handleTemperaturOpen(index, 'templiefern');
                                                                            }}
                                                                        >
                                                                            <FaTemperatureHigh />
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                                <div>
                                                                    <label className="modal-form-label">Verpackungsart</label>
                                                                    <select 
                                                                        name="packungliefern" 
                                                                        value={tourstrecke.packungliefern} 
                                                                        onChange={(e) => handleTourstreckeChange(index, e)}
                                                                        className="small-input"
                                                                    >
                                                                        <option value="">Wählen Sie eine Verpackungsart</option>
                                                                        {verpackungsartenLoading ? (
                                                                            <option disabled>Loading...</option>
                                                                        ) : (
                                                                            verpackungsarten.map((art) => (
                                                                                <option key={art.id} value={art.verpackungsname}>
                                                                                    {art.verpackungsname}
                                                                                </option>
                                                                            ))
                                                                        )}
                                                                    </select>
                                                                </div>
                                                                <div>
                                                                    <label className="modal-form-label">Gewicht</label>
                                                                    <input 
                                                                        type="text" 
                                                                        name="gewichtliefern" 
                                                                        value={tourstrecke.gewichtliefern} 
                                                                        onChange={(e) => handleTourstreckeChange(index, e)} 
                                                                        placeholder="Gewicht" 
                                                                        className="small-input"
                                                                    />
                                                                </div>
                                                                <div>
                                                                    <label className="modal-form-label">Menge</label>
                                                                    <input 
                                                                        type="text" 
                                                                        name="mengeliefern" 
                                                                        value={tourstrecke.mengeliefern} 
                                                                        onChange={(e) => handleTourstreckeChange(index, e)} 
                                                                        placeholder="Menge" 
                                                                        className="small-input"
                                                                    />
                                                                </div>
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* Laden Card - shown for touranfang, laden, laden_und_liefern, or tourende with liefern=false */}
                                                    {(['touranfang', 'laden', 'laden_und_liefern'].includes(tourstrecke.laden_liefern) || 
                                                    (tourstrecke.laden_liefern === 'tourende' && !tourstrecke.liefern)) && (
                                                        <div className="card laden-card">
                                                            <h5>Zu laden (To Load)</h5>
                                                            <div className="card-content">
                                                                <div>
                                                                    <label className="modal-form-label">Waren</label>
                                                                    <select 
                                                                        name="warenladen" 
                                                                        value={tourstrecke.warenladen} 
                                                                        onChange={(e) => handleTourstreckeChange(index, e)}
                                                                        className="small-input"
                                                                    >
                                                                        <option value="">Wählen Sie eine Ware</option>
                                                                        {warenListLoading ? (
                                                                            <option disabled>Loading...</option>
                                                                        ) : (
                                                                            warenList.map((w) => (
                                                                                <option key={w.id} value={w.warenname}>
                                                                                    {w.warenname}
                                                                                </option>
                                                                            ))
                                                                        )}
                                                                    </select>
                                                                </div>
                                                                <div>
                                                                    <label className="modal-form-label">Temperatur Anforderungen</label>
                                                                    <div className="temperature-input-container">
                                                                        <input 
                                                                            type="text" 
                                                                            name="templaden" 
                                                                            value={tourstrecke.templaden || ''} 
                                                                            onChange={(e) => handleTourstreckeChange(index, e)}
                                                                            placeholder="Temperatur" 
                                                                            className="small-input"
                                                                        />
                                                                        <button 
                                                                            type="button" 
                                                                            className="select-button"
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                handleTemperaturOpen(index, 'templaden');
                                                                            }}
                                                                        >
                                                                            <FaTemperatureHigh />
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                                <div>
                                                                    <label className="modal-form-label">Verpackungsart</label>
                                                                    <select 
                                                                        name="packungladen" 
                                                                        value={tourstrecke.packungladen} 
                                                                        onChange={(e) => handleTourstreckeChange(index, e)}
                                                                        className="small-input"
                                                                    >
                                                                        <option value="">Wählen Sie eine Verpackungsart</option>
                                                                        {verpackungsartenLoading ? (
                                                                            <option disabled>Loading...</option>
                                                                        ) : (
                                                                            verpackungsarten.map((art) => (
                                                                                <option key={art.id} value={art.verpackungsname}>
                                                                                    {art.verpackungsname}
                                                                                </option>
                                                                            ))
                                                                        )}
                                                                    </select>
                                                                </div>
                                                                <div>
                                                                    <label className="modal-form-label">Gewicht</label>
                                                                    <input 
                                                                        type="text" 
                                                                        name="gewichtladen" 
                                                                        value={tourstrecke.gewichtladen} 
                                                                        onChange={(e) => handleTourstreckeChange(index, e)} 
                                                                        placeholder="Gewicht" 
                                                                        className="small-input"
                                                                    />
                                                                </div>
                                                                <div>
                                                                    <label className="modal-form-label">Menge</label>
                                                                    <input 
                                                                        type="text" 
                                                                        name="mengeladen" 
                                                                        value={tourstrecke.mengeladen} 
                                                                        onChange={(e) => handleTourstreckeChange(index, e)} 
                                                                        placeholder="Menge" 
                                                                        className="small-input"
                                                                    />
                                                                </div>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Toggle for Tourende to switch between Laden and Liefern */}
                                                {tourstrecke.laden_liefern === 'tourende' && (
                                                    <div className="toggle-container">
                                                        <label className="modal-form-label">
                                                            <input
                                                                type="checkbox"
                                                                name="liefern"
                                                                checked={tourstrecke.liefern}
                                                                onChange={(e) => handleTourstreckeChange(index, {
                                                                    target: {
                                                                        name: 'liefern',
                                                                        value: e.target.checked
                                                                    }
                                                                })}
                                                            />
                                                            Liefern (wenn aktiviert) / Laden (wenn deaktiviert)
                                                        </label>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
                <div className="modal-buttons">
                    <button 
                        type="button" 
                        className="cancel" 
                        onClick={onClose}
                        disabled={loadingStates.form || isLoadingTournummer}
                    >
                        Abbrechen
                    </button>
                    <span className="hor-empty"></span>
                    <button 
                        type="submit" 
                        className="submit" 
                        disabled={loadingStates.form || isLoadingTournummer}
                    >
                        {loadingStates.form ? 'Tour Speichern...' : 'Tour Speichern'}
                    </button>
                </div>
            </form>
            
            {isTemperaturModalOpen && (
                <>
                    <div style={{position:'fixed',top:0,left:0,zIndex:20000,background:'rgba(255,0,0,0.1)',color:'red',fontWeight:'bold',padding:'8px'}}>DEBUG: Temperatur Modal Open</div>
                    <ModalTemperaturAnforderung
                        isOpen={isTemperaturModalOpen}
                        onClose={handleTemperaturClose}
                        onSelect={handleTemperaturSelect}
                        temperaturAnforderungen={temperaturAnforderungen}
                        loading={temperaturAnforderungenLoading}
                    />
                </>
            )}
            
            {/* Modal for adding a new customer */}
            <ModalFormKunde 
                isOpen={isCustomerModalOpen}
                onClose={() => setIsCustomerModalOpen(false)}
                onSuccess={handleKundeCreated}
            />
            {/* Modal for adding a new fahrzeug */}
            <ModalFormFahrzeug 
                isOpen={isFahrzeugModalOpen}
                onClose={() => setIsFahrzeugModalOpen(false)}
                onSuccess={handleFahrzeugCreated}
            />
            {/* Modal for adding a new auflieger */}
            <ModalFormAuflieger 
                isOpen={isAufliegerModalOpen}
                onClose={() => setIsAufliegerModalOpen(false)}
                onSuccess={handleAufliegerCreated}
            />
            {/* Modal for adding a new mitarbeiter (fahrer) */}
            <ModalFormMitarbeiter 
                isOpen={isMitarbeiterModalOpen}
                onClose={() => setIsMitarbeiterModalOpen(false)}
                onSuccess={handleMitarbeiterCreated}
            />
            {/* Modal for selecting a fahrzeug from the list */}
            <ModalListFahrzeug 
                isOpen={isFahrzeugListModalOpen}
                onClose={() => setIsFahrzeugListModalOpen(false)}
                onSelect={(selectedFahrzeug) => {
                    setFormData(prevData => ({
                        ...prevData,
                        fahrzeug: selectedFahrzeug.kennzeichen
                    }));
                    setIsFahrzeugListModalOpen(false);
                }}
            />
            {/* Modal for selecting an auflieger from the list */}
            <ModalListAuflieger 
                isOpen={isAufliegerListModalOpen}
                onClose={() => setIsAufliegerListModalOpen(false)}
                onSelect={(selectedAuflieger) => {
                    setFormData(prev => ({
                        ...prev,
                        auflieger: selectedAuflieger.kennzeichen
                    }));
                    setIsAufliegerListModalOpen(false);
                }}
            />
            {/* Modal for selecting a mitarbeiter from the list */}
            <ModalListMitarbeiter 
                isOpen={isMitarbeiterListModalOpen}
                onClose={() => setIsMitarbeiterListModalOpen(false)}
                onSelect={(selectedMitarbeiter) => {
                    setFormData(prev => ({
                        ...prev,
                        fahrer: `${selectedMitarbeiter.vorname} ${selectedMitarbeiter.nachname}`
                    }));
                    setIsMitarbeiterListModalOpen(false);
                }}
            />
            {/* Modal for adding a new adresse */}
            <ModalAdresse
                isOpen={isAdresseModalOpen}
                onClose={() => setIsAdresseModalOpen(false)}
                onSuccess={handleAdresseCreated}
                laender={laender}
            />
        </div>
    );
};

ModalFormTouren.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    onSuccess: PropTypes.func.isRequired,
    tourData: PropTypes.object,
};

export default ModalFormTouren;
