import { MapContainer, TileLayer, Marker, Popup, LayersControl, ZoomControl } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const FullscreenMap = () => {
  const defaultCenter = [51.3397, 12.3731]; // Leipzig coordinates
  
  const vehicles = [
    { id: 1, position: [51.3397, 12.3731], name: "Truck 1", info: "At Leipzig Zentrum" },
    { id: 2, position: [51.3580, 12.4036], name: "Truck 2", info: "Near Leipzig Volksgarten" },
    { id: 3, position: [51.3233, 12.3336], name: "Truck 3", info: "Near Leipzig-Plagwitz" },
    { id: 4, position: [51.3505, 12.4005], name: "Van 1", info: "Near Leipzig Hauptbahnhof" }
  ];

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <MapContainer 
        center={defaultCenter} 
        zoom={13} 
        style={{ width: '100%', height: '100%' }}
        zoomControl={false}
      >
        <ZoomControl position="topright" />
        <LayersControl position="topright">
          <LayersControl.BaseLayer checked name="OpenStreetMap">
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            />
          </LayersControl.BaseLayer>
          <LayersControl.BaseLayer name="Satellite">
            <TileLayer
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              attribution='&copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
            />
          </LayersControl.BaseLayer>
        </LayersControl>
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
  );
};

export default FullscreenMap;
