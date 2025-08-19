import { useState, useCallback } from 'react';
import pb from '@services/pocketbase';

const RefreshSession = () => {
    const [status, setStatus] = useState({
        message: '',
        error: null,
        loading: false
    });

    const handleRefreshSession = useCallback(async () => {
        setStatus({
            message: 'Refreshing session...',
            error: null,
            loading: true
        });

        try {
            // Clear the current session
            pb.authStore.clear();
            localStorage.removeItem('pb_auth');
            
            // Try to login with admin credentials
            const authData = await pb.collection('users').authWithPassword(
                'admin@example.com',
                'password123'
            );
            
            setStatus({
                message: `Session refreshed successfully. User: ${authData.record.email}`,
                error: null,
                loading: false
            });
            
            // Reload the page after a short delay
            setTimeout(() => {
                window.location.reload();
            }, 2000);
        } catch (error) {
            console.error('Error refreshing session:', error);
            setStatus({
                message: '',
                error: `Failed to refresh session: ${error.message}`,
                loading: false
            });
        }
    }, []); // Empty dependency array since this doesn't depend on any props or state

    return (
        <div style={{ 
            background: '#333',
            color: 'white',
            padding: '10px',
            borderRadius: '5px',
            width: '250px'
        }}>
            <h4 style={{ margin: '0 0 8px 0', fontSize: '14px' }}>Session Management</h4>
            <button 
                onClick={handleRefreshSession}
                disabled={status.loading}
                style={{
                    background: '#4CAF50',
                    color: 'white',
                    border: 'none',
                    padding: '8px 12px',
                    borderRadius: '3px',
                    cursor: status.loading ? 'not-allowed' : 'pointer',
                    opacity: status.loading ? 0.7 : 1,
                    width: '100%'
                }}
            >
                {status.loading ? 'Refreshing...' : 'Refresh Session'}
            </button>
            
            {status.message && (
                <p style={{ marginTop: '8px', fontSize: '12px' }}>
                    {status.message}
                </p>
            )}
            
            {status.error && (
                <p style={{ 
                    marginTop: '8px', 
                    color: '#ff6b6b',
                    fontSize: '12px'
                }}>
                    {status.error}
                </p>
            )}
        </div>
    );
};

export default RefreshSession;
