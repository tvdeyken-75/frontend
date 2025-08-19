import pb from '@services/pocketbase';
import '@styles/modules.css';
import '@styles/ModuleDashboard.css';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useState } from 'react';

// Fix for default marker icons in React-Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: '/marker-icon-2x.png',
  iconUrl: '/marker-icon.png',
  shadowUrl: '/marker-shadow.png',
});

const ModuleDashboard = () => {
  const user = pb.authStore.model;
  const defaultCenter = [51.3397, 12.3731]; // Leipzig coordinates
  
  const [tours, setTours] = useState([]);
  const [vehicles, setVehicles] = useState([
    { id: 1, position: [51.3397, 12.3731], name: "Truck 1", info: "At Leipzig Zentrum" },
    { id: 2, position: [51.3580, 12.4036], name: "Truck 2", info: "Near Leipzig Volksgarten" },
    { id: 3, position: [51.3233, 12.3336], name: "Truck 3", info: "Near Leipzig-Plagwitz" },
    { id: 4, position: [51.3505, 12.4005], name: "Van 1", info: "Near Leipzig Hauptbahnhof" }
  ]);

  useEffect(() => {
    const fetchTours = async () => {
      try {
        const recordService = pb.collection('tourplanung');
        recordService.client.autoCancellation = false;
        const response = await recordService.getFullList({ filter: 'status="gestartet"' });
        console.log(response); // Log the fetched tours
        setTours(response);
      } catch (error) {
        console.error(error);
      }
    };
    fetchTours();
  }, []);

  const openFullscreenMap = () => {
    window.open('/fullscreen-map', '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="dashboard-container">
      <div className="user-header">
        {user?.name || 'Welcome User'}
      </div>

      <div className="dashboard-content">
        <h1>Dashboard</h1>
        <div className="dashboard-layout">
          <div className="left-column">
            <div className="telematik-map">
              <div className="header">
                <h3>Telematik Map</h3>
                <span></span>
                <button onClick={openFullscreenMap}>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M3 3V6H4V4H6V3H3ZM13 3H10V4H12V6H13V3ZM4 12V10H3V13H6V12H4ZM12 12H10V13H13V10H12V12Z" fill="currentColor"/>
                  </svg>
                  Expand Map
                </button>
              </div>
              <MapContainer 
                center={defaultCenter} 
                zoom={13} 
                className="leaflet-map"
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                />
                {vehicles.map(vehicle => (
                  <Marker 
                    key={vehicle.id} 
                    position={vehicle.position}
                  >
                    <Popup>
                      <strong>{vehicle.name}</strong><br/>
                      {vehicle.info}
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            </div>

            <div className="aktuelle-touren">
              <div className="header">  
                <h3>Aktuelle Touren</h3>
                <span></span>
                
              </div>
              
              <div className="tours-placeholder">
                <table>
                  <thead>
                    <tr>
                      <th>Tournummer</th>
                      <th>Kundenreferenz</th>
                      <th>Fahrer</th>
                      <th>Fahrzeug (Auflieger)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tours.filter(tour => tour.status === 'gestartet').map(tour => (
                      <tr key={tour.id}>
                        <td>{tour.tournummer}</td>
                        <td>{tour.kundenreferenz}</td>
                        <td>{tour.fahrer}</td>
                        <td>{tour.fahrzeug}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="right-column">
            <div className="tourberichten">
              <h3>Tourberichten</h3>
              <div className="reports-placeholder">Tour Reports Coming Soon</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Define prop types (if you plan to add props in the future)
ModuleDashboard.propTypes = {
    // Define any expected prop types here
};

export default ModuleDashboard;
