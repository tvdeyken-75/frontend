import React from 'react';
import { useNavigate } from 'react-router-dom';
import pb from '@services/pocketbase';
import ModuleAdressen from '@components/ModuleAdressen';
import ModuleKunden from '@components/Kunden/ModuleKunden';
import ModuleFuhrpark from '@components/ModuleFuhrpark';
import ModuleRechnungen from '@components/Rechnung/ModuleRechnungen';
import ModuleStammdaten from '@components/ModuleStammdaten';
import ModuleQMS from '@components/ModuleQMS';
import ModuleMitarbeiter from '@components/Mitarbeiter/ModuleMitarbeiter';
import ModuleModalTest from '@components/ModuleModalTest';
import ModuleDashboard from '@components/ModuleDashboard';
import ModuleTourplanung from '@components/Tourplanung/ModuleTourplanung';
import ModuleLieferanten from '@components/Lieferant/ModuleLieferanten';
import '@styles/MainPage.css';

function MainPage() {
  const navigate = useNavigate();
  const [activeModule, setActiveModule] = React.useState('dashboard');

  const handleLogout = () => {
    pb.authStore.clear();
    navigate('/login');
  };

  const renderContent = () => {
    switch (activeModule) {
      case 'dashboard':
        return <ModuleDashboard />;
      case 'Adressen':
        return <ModuleAdressen />;
      case 'Kunden':
        return <ModuleKunden />;
      case 'Fuhrpark':
        return <ModuleFuhrpark />;
      case 'Rechnungen':
        return <ModuleRechnungen />;
      case 'Stammdaten':
        return <ModuleStammdaten />;
      case 'QMS':
        return <ModuleQMS />;
      case 'Mitarbeiter':
        return <ModuleMitarbeiter />;
      case 'Lieferanten':
        return <ModuleLieferanten />;
      case 'ModalTest':
        return <ModuleModalTest />;
      case 'Tourplanung':
        return <ModuleTourplanung />;
      default:
        return <div>Module not found</div>;
    }
  };

  return (
    <div className="main-page-container" style={{
      display: 'flex',
      height: '100vh',
      width: '100vw',
      backgroundColor: '#F5F5DC',
    }}>
      <div className="sidebar">
        <div className="logo-container">
          <img 
            src="/src/assets/tms-logo.png" 
            alt="Ambient-TMS Logo"
          />
        </div>

        <nav className="nav-menu">
          <button 
            onClick={() => setActiveModule('dashboard')}
            className={`menu-button ${activeModule === 'dashboard' ? 'active' : ''}`}
          >
            Dashboard
          </button>
          <button 
            onClick={() => setActiveModule('Tourplanung')}
            className={`menu-button ${activeModule === 'Tourplanung' ? 'active' : ''}`}
          >
            <span>Tourplanung</span>
          </button>
          {/* <button 
            onClick={() => setActiveModule('Adressen')}
            className={`menu-button ${activeModule === 'Adressen' ? 'active' : ''}`}
          >
            Adressen
          </button> */}
          <button 
            onClick={() => setActiveModule('Stammdaten')}
            className={`menu-button ${activeModule === 'Stammdaten' ? 'active' : ''}`}
          >
            Stammdaten
          </button>
          <button 
            onClick={() => setActiveModule('Rechnungen')}
            className={`menu-button ${activeModule === 'Rechnungen' ? 'active' : ''}`}
          >
            Rechnungen
          </button>
          <button 
            onClick={() => setActiveModule('Kunden')}
            className={`menu-button ${activeModule === 'Kunden' ? 'active' : ''}`}
          >
            Kunden
          </button>


          {/* <button
            onClick={() => setActiveModule('QMS')}
            className={`menu-button ${activeModule === 'QMS' ? 'active' : ''}`}
          >
            QMS
          </button> */}
          <button 
            onClick={() => setActiveModule('Mitarbeiter')}
            className={`menu-button ${activeModule === 'Mitarbeiter' ? 'active' : ''}`}
          >
            <span>Mitarbeiter</span>
          </button>
          <button 
            onClick={() => setActiveModule('Lieferanten')}
            className={`menu-button ${activeModule === 'Lieferanten' ? 'active' : ''}`}
          >
            <span>Lieferanten</span>
          </button>

          <button 
            onClick={() => setActiveModule('Fuhrpark')}
            className={`menu-button ${activeModule === 'Fuhrpark' ? 'active' : ''}`}
          >
            Fuhrpark
          </button>
          {/*<button 
            onClick={() => setActiveModule('ModalTest')}
            className={`menu-button ${activeModule === 'ModalTest' ? 'active' : ''}`}
          >
            <span>Modal Test</span>
          </button>*/}

          <div className="nav-spacer"></div>
          <button 
            onClick={handleLogout}
            className="menu-button logout-button"
          >
            Abmelden
          </button>
        </nav>
        <div className="copyright">
          2025 Timothy Van der Eyken
        </div>
      </div>

      <div 
        className="main-content" 
        style={{
          flex: 1,
          padding: '20px',
          backgroundColor: '#F5F5DC', // Beige background
          overflowY: 'auto',
          width: '90%', 
        }}
      >
        {renderContent()}
      </div>
    </div>
  );
}

export default MainPage;
