import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import PacientesPage from './pages/PacientesPage';
import Sidebar from './components/Sidebar';

function AuthenticatedApp() {
  const [currentTab, setCurrentTab] = useState('dashboard'); // 'dashboard' | 'pacientes'
  const [selectedPatientId, setSelectedPatientId] = useState(null);

  const handleSelectPatient = (patientId) => {
    setSelectedPatientId(patientId);
    setCurrentTab('pacientes');
  };

  const handleSelectTab = (tab) => {
    setCurrentTab(tab);
    if (tab === 'dashboard') {
      setSelectedPatientId(null);
    }
  };

  return (
    <div className="app-layout">
      <Sidebar currentTab={currentTab} onSelectTab={handleSelectTab} />
      <main className="app-main">
        {currentTab === 'dashboard' ? (
          <DashboardPage
            onNavigatePacientes={() => setCurrentTab('pacientes')}
            onSelectPatient={handleSelectPatient}
          />
        ) : (
          <PacientesPage
            selectedPatientId={selectedPatientId}
            onBackToDashboard={() => setCurrentTab('dashboard')}
          />
        )}
      </main>
    </div>
  );
}

function AppContent() {
  const { isAuthenticated, loading } = useAuth();
  const [currentScreen, setCurrentScreen] = useState('login'); // 'login' | 'register'

  if (loading) {
    return (
      <div className="auth-container">
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
          <div className="spinner" style={{ width: '32px', height: '32px', borderTopColor: 'var(--primary-600)', borderRightColor: 'transparent', borderBottomColor: 'var(--primary-600)', borderLeftColor: 'transparent' }}></div>
          <p style={{ color: 'var(--neutral-600)', fontWeight: 600 }}>Carregando Miloca Nutri...</p>
        </div>
      </div>
    );
  }

  // Se já estiver logada, redirecionar direto para o app autenticado
  if (isAuthenticated) {
    return <AuthenticatedApp />;
  }

  // Router switch para Login / Cadastro
  if (currentScreen === 'register') {
    return <RegisterPage onNavigateLogin={() => setCurrentScreen('login')} />;
  }

  return <LoginPage onNavigateRegister={() => setCurrentScreen('register')} />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
