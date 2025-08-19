import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import pb from '@services/pocketbase';
function Login() {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Validate input
      if (!name.trim() || !password.trim()) {
        setError('Bitte geben Sie Benutzername und Passwort ein');
        setLoading(false);
        return;
      }

      // Attempt authentication
      const authData = await pb.collection('users').authWithPassword(
        name, 
        password
      );

      // Store user data in local storage
      localStorage.setItem('user', JSON.stringify(authData));
      localStorage.setItem('token', authData.token); // Store API token in local storage

      // Use authData for some operation, e.g., set user state
      // navigate('/dashboard'); // Redirect to dashboard after login

      // Check if authentication was successful
      if (pb.authStore.isValid) {
        // Navigate to main page
        navigate('/main'); // Redirect to MainPage after login
      } else {
        setError('Anmeldung fehlgeschlagen. Bitte überprüfen Sie Ihre Anmeldedaten.');
      }
    } catch (err) {
      // Detailed error handling
      console.error('Login Error:', err);
      
      if (err.status === 400) {
        setError('Ungültige Anmeldeinformationen');
      } else if (err.status === 404) {
        setError('Benutzer nicht gefunden');
      } else if (err.status === 403) {
        setError('Zugriff verweigert');
      } else {
        setError('Ein unerwarteter Fehler ist aufgetreten. Bitte versuchen Sie es später erneut.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '100vh',
      width: '100vw',
      backgroundColor: '#F5F5DC', // Beige background
      fontFamily: 'Arial, sans-serif',
    }}>
      <div style={{
        backgroundColor: '#2F4F4F', // Dark green
        padding: '40px',
        borderRadius: '10px',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
        width: '350px',
        textAlign: 'center',
      }}>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          marginBottom: '20px' 
        }}>
          <img 
            src="/src/assets/tms-logo.png" 
            alt="MicroTMS Ultra25 Logo" 
            style={{ 
              maxWidth: '200px', 
              height: 'auto' 
            }} 
          />
        </div>
        
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column' }}>
          <input 
            type="text" 
            placeholder="Benutzername" 
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{
              margin: '10px 0',
              padding: '10px',
              borderRadius: '5px',
              border: '1px solid #ddd',
            }}
            disabled={loading}
          />
          <input 
            type="password" 
            placeholder="Passwort" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{
              margin: '10px 0',
              padding: '10px',
              borderRadius: '5px',
              border: '1px solid #ddd',
            }}
            disabled={loading}
          />
          {error && (
            <div style={{
              color: '#ff4d4d',
              marginBottom: '10px',
              fontSize: '0.9em'
            }}>
              {error}
            </div>
          )}
          <button 
            type="submit" 
            disabled={loading}
            style={{
              backgroundColor: loading ? '#cccccc' : '#4CAF50',
              color: 'white',
              padding: '10px',
              border: 'none',
              borderRadius: '5px',
              cursor: loading ? 'not-allowed' : 'pointer',
              marginTop: '10px'
            }}
          >
            {loading ? 'Anmelden...' : 'Anmelden'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Login;
