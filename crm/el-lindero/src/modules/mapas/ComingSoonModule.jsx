import React, { useState } from 'react';
import Navbar from '../../shared/components/Navbar';
import Sidebar from '../../shared/components/Sidebar';
import './ComingSoonModule.css';

function ComingSoonModule({ user, darkMode, setDarkMode, setUser }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const toggleDarkMode = () => setDarkMode(!darkMode);

  return (
    <div className={`app ${darkMode ? 'dark' : 'light'}`}>
      <Navbar
        user={user}
        darkMode={darkMode}
        toggleDarkMode={toggleDarkMode}
        onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        connectionStatus="connected"
      />
      <div className="app-container">
        <Sidebar
          user={user}
          isMobileOpen={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
          onUserUpdate={setUser}
        />
        <div className="main-content">
          <div className="maps-soon-page">
            <div className="maps-soon-header">
              <h1>Mapas y zonas</h1>
              <p>Visualizacion de distribucion y configuracion de espacios.</p>
            </div>

            <section className="maps-soon-card" aria-labelledby="maps-soon-title">
              <div className="maps-soon-badge">Modulo temporalmente inactivo</div>
              <h2 id="maps-soon-title">Esta funcionalidad esta temporalmente desactivada.</h2>
              <p>
                Estamos redisenando esta seccion para que se integre con el nuevo flujo
                operativo del CRM.
              </p>

              <div className="maps-soon-footer">
                <span className="maps-soon-pulse" aria-hidden="true" />
                <span>Coming soon.</span>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ComingSoonModule;
