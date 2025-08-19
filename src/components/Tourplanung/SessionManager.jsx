import { useState } from 'react';
import SessionCheck from './SessionCheck';
import RefreshSession from './RefreshSession';

const SessionManager = () => {
    const [isVisible, setIsVisible] = useState(false);

    const toggleVisibility = () => {
        setIsVisible(!isVisible);
    };

    return (
        <div className="session-manager">
            <button 
                onClick={toggleVisibility}
                style={{
                    position: 'fixed',
                    bottom: '10px',
                    right: '10px',
                    background: '#333',
                    color: 'white',
                    border: 'none',
                    padding: '8px 12px',
                    borderRadius: '5px',
                    cursor: 'pointer',
                    zIndex: 9998
                }}
            >
                {isVisible ? 'Hide Session Tools' : 'Show Session Tools'}
            </button>
            
            {isVisible && (
                <div style={{ position: 'fixed', bottom: '60px', right: '10px', zIndex: 9999 }}>
                    <SessionCheck />
                    <div style={{ height: '10px' }}></div>
                    <RefreshSession />
                </div>
            )}
        </div>
    );
};

export default SessionManager;
