import React from 'react';
import PropTypes from 'prop-types';

export default function ModalTemperaturAnforderung({ isOpen, onClose, onSelect, temperaturAnforderungen = [], loading }) {
  console.log('RENDER ModalTemperaturAnforderung', isOpen, temperaturAnforderungen, loading);
  if (!isOpen) return null;
  return (
    <div className="temperature-modal-overlay" style={{ zIndex: 30000, background: 'rgba(255,0,0,0.2)' }} onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Temperatur Anforderungen</h3>
          <button type="button" className="close-button" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          {loading ? (
            <div>Loading...</div>
          ) : temperaturAnforderungen.length === 0 ? (
            <div>Geen temperatuur-anforderingen gevonden</div>
          ) : (
            <div className="temperatur-list">
              {temperaturAnforderungen.map(anf => (
                <div
                  key={anf.id}
                  className="temperatur-item"
                  onClick={() => {
                    onSelect(anf.temperatur_anforderung);
                    onClose();
                  }}
                >
                  {anf.temperatur_anforderung}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

ModalTemperaturAnforderung.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSelect: PropTypes.func.isRequired,
  temperaturAnforderungen: PropTypes.array,
  loading: PropTypes.bool,
};
