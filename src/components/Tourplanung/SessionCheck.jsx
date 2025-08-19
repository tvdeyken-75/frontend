import { useState, useEffect } from 'react';
import pb from '@services/pocketbase';

const SessionCheck = () => {
    const [sessionStatus, setSessionStatus] = useState({
        isValid: false,
        token: '',
        model: null,
        error: null
    });

    useEffect(() => {
        const checkSession = () => {
            try {
                // Check if the auth store is valid
                const isValid = pb.authStore.isValid;
                const token = pb.authStore.token;
                const model = pb.authStore.model;
                
                // Only update state if values have changed to prevent infinite loops
                setSessionStatus(prevStatus => {
                    // Only update if values have changed
                    if (prevStatus.isValid !== isValid || 
                        prevStatus.token !== (token ? token.substring(0, 20) + '...' : '') ||
                        prevStatus.model !== model) {
                        return {
                            isValid,
                            token: token ? token.substring(0, 20) + '...' : '',
                            model,
                            error: null
                        };
                    }
                    return prevStatus;
                });
                
                // If not valid, log the issue
                if (!isValid) {
                    console.log('Session is not valid, session expired or not authenticated');
                }
            } catch (error) {
                console.error('Error checking session:', error);
                setSessionStatus(prev => {
                    // Only update if error has changed
                    if (prev.error !== error.message) {
                        return {
                            ...prev,
                            error: error.message
                        };
                    }
                    return prev;
                });
            }
        };
        
        checkSession();
        
        // Check session status every 30 seconds
        const intervalId = setInterval(checkSession, 30000);
        
        return () => clearInterval(intervalId);
    }, []); // Empty dependency array to run only once on mount

    return (
        <div style={{ 
            background: sessionStatus.isValid ? '#4CAF50' : '#f44336',
            color: 'white',
            padding: '10px',
            borderRadius: '5px',
            width: '250px'
        }}>
            <h4 style={{ margin: '0 0 8px 0', fontSize: '14px' }}>Session Status</h4>
            <p style={{ margin: '4px 0', fontSize: '12px' }}>Valid: {sessionStatus.isValid ? 'Yes' : 'No'}</p>
            {sessionStatus.model && (
                <p style={{ margin: '4px 0', fontSize: '12px' }}>
                    User: {sessionStatus.model.email}
                </p>
            )}
            {sessionStatus.error && (
                <p style={{ margin: '4px 0', fontSize: '12px', color: '#ffcccc' }}>
                    Error: {sessionStatus.error}
                </p>
            )}
        </div>
    );
};

export default SessionCheck;
