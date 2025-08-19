import { useState } from 'react';
import '@styles/ModuleRechnungen.css';

const TestModal = () => {
  const [showModal, setShowModal] = useState(false);

  const openModal = () => {
    console.log('Opening test modal');
    setShowModal(true);
  };

  const closeModal = () => {
    console.log('Closing test modal');
    setShowModal(false);
  };

  return (
    <div style={{ padding: '20px' }}>
      <h2>Test Modal Component</h2>
      <button 
        className="button-primary" 
        onClick={openModal}
      >
        Open Test Modal
      </button>

      <div style={{ marginTop: '20px' }}>
        <p>Modal state: {showModal ? 'Open' : 'Closed'}</p>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Test Modal</h3>
              <button className="modal-close" onClick={closeModal}>X</button>
            </div>
            <div style={{ padding: '20px' }}>
              <p>This is a test modal to verify that modals work correctly.</p>
              <button 
                className="button-primary" 
                onClick={closeModal}
                style={{ marginTop: '20px' }}
              >
                Close Modal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TestModal;
