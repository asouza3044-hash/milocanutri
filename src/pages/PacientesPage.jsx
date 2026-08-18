import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  UserPlus,
  Search,
  Calendar,
  Phone,
  Mail,
  AlertCircle,
  RefreshCw,
  ChevronRight,
  Target,
  Clock,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getPacientes } from '../lib/neon';
import PacienteCadastro from '../components/PacienteCadastro';
import PacientePerfil from '../components/PacientePerfil';

export default function PacientesPage({ selectedPatientId, onBackToDashboard }) {
  const { user } = useAuth();

  // View state: 'list' | 'create' | 'profile'
  const [view, setView] = useState(selectedPatientId ? 'profile' : 'list');
  const [currentPatientId, setCurrentPatientId] = useState(selectedPatientId || null);

  const [pacientes, setPacientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Synchronize when external selectedPatientId changes (e.g. from Dashboard)
  useEffect(() => {
    if (selectedPatientId) {
      setCurrentPatientId(selectedPatientId);
      setView('profile');
    }
  }, [selectedPatientId]);

  const fetchPacientes = useCallback(async () => {
    if (!user?.email) return;
    try {
      setLoading(true);
      setError(null);
      const rows = await getPacientes(user.email);
      setPacientes(rows || []);
    } catch (err) {
      console.error('Error fetching pacientes:', err);
      setError('Não foi possível carregar a lista de pacientes do banco de dados.');
    } finally {
      setLoading(false);
    }
  }, [user?.email]);

  useEffect(() => {
    fetchPacientes();
  }, [fetchPacientes]);

  const filteredPacientes = pacientes.filter((p) => {
    const q = searchTerm.toLowerCase();
    const nome = (p.nome || '').toLowerCase();
    const email = (p.email || '').toLowerCase();
    const tel = (p.whatsapp || p.telefone || '').toLowerCase();
    const obj = (Array.isArray(p.objetivos) ? p.objetivos.join(' ') : (p.objetivo_texto || '')).toLowerCase();
    return nome.includes(q) || email.includes(q) || tel.includes(q) || obj.includes(q);
  });

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Nenhuma consulta';
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
    } catch {
      return dateStr;
    }
  };

  const getPatientObjective = (p) => {
    if (Array.isArray(p.objetivos) && p.objetivos.length > 0) {
      return p.objetivos.join(', ');
    }
    if (p.objetivo_texto) {
      return p.objetivo_texto;
    }
    return 'Não definido';
  };

  // Switch to Patient Profile
  const handleSelectPatient = (id) => {
    setCurrentPatientId(id);
    setView('profile');
  };

  // After creating a new patient, navigate straight to their profile
  const handleCreatedPatient = (newId) => {
    fetchPacientes();
    setCurrentPatientId(newId);
    setView('profile');
  };

  // Back to list view
  const handleBackToList = () => {
    setCurrentPatientId(null);
    setView('list');
    fetchPacientes();
  };

  // RENDER VIEW: Cadastro
  if (view === 'create') {
    return (
      <PacienteCadastro
        onCancel={handleBackToList}
        onSuccessRedirect={handleCreatedPatient}
      />
    );
  }

  // RENDER VIEW: Perfil
  if (view === 'profile' && currentPatientId) {
    return (
      <PacientePerfil
        pacienteId={currentPatientId}
        onBackToList={handleBackToList}
      />
    );
  }

  // RENDER VIEW: Listagem de Pacientes
  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Pacientes</h1>
          <p className="page-subtitle">
            Gerencie prontuários, planos alimentares e histórico de consultas.
          </p>
        </div>

        <div className="page-header-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={fetchPacientes}
            disabled={loading}
            title="Atualizar lista"
          >
            <RefreshCw size={16} className={loading ? 'spin' : ''} />
            <span>Atualizar</span>
          </button>

          <button
            type="button"
            className="btn-primary"
            onClick={() => setView('create')}
            id="btn-novo-paciente"
          >
            <UserPlus size={18} />
            <span>Novo Paciente</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="alert-error" style={{ marginBottom: '24px' }}>
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Search Bar */}
      <div className="pacientes-search-card">
        <div className="search-bar-wrapper">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Buscar por nome do paciente..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
            id="input-busca-pacientes"
          />
          {searchTerm && (
            <button
              type="button"
              className="clear-search-btn"
              onClick={() => setSearchTerm('')}
            >
              Limpar
            </button>
          )}
        </div>
      </div>

      {/* Patients List Grid / Table */}
      <div className="pacientes-content-wrapper">
        {loading ? (
          <div className="loading-state" style={{ minHeight: '260px' }}>
            <div className="spinner-green"></div>
            <p>Carregando pacientes...</p>
          </div>
        ) : pacientes.length === 0 ? (
          /* Empty state when database has 0 patients */
          <div className="empty-state-box card-style">
            <div className="empty-state-icon-box">
              <Users size={44} color="var(--primary-600)" />
            </div>
            <p className="empty-state-title">Nenhum paciente cadastrado ainda</p>
            <p className="empty-state-sub">
              Comece cadastrando seu primeiro paciente para registrar consultas e acompanhar a evolução.
            </p>
            <button
              type="button"
              className="btn-primary"
              style={{ marginTop: '16px' }}
              onClick={() => setView('create')}
            >
              <UserPlus size={18} />
              <span>Cadastrar Primeiro Paciente</span>
            </button>
          </div>
        ) : filteredPacientes.length === 0 ? (
          /* Empty state when search returns no match */
          <div className="empty-state-box card-style">
            <Users size={36} color="var(--neutral-400)" />
            <p className="empty-state-title">Nenhum paciente encontrado</p>
            <p className="empty-state-sub">
              Não encontramos nenhum paciente correspondente ao termo "{searchTerm}".
            </p>
          </div>
        ) : (
          /* Patient Cards List */
          <div className="pacientes-cards-grid">
            {filteredPacientes.map((p) => {
              const objetivo = getPatientObjective(p);
              return (
                <div
                  key={p.id}
                  className="paciente-profile-card"
                  onClick={() => handleSelectPatient(p.id)}
                  title={`Clique para abrir o perfil de ${p.nome}`}
                >
                  <div className="card-top-row">
                    <div className="card-avatar">
                      {(p.nome || 'P')[0].toUpperCase()}
                    </div>
                    <div className="card-identity">
                      <h3 className="card-patient-name">{p.nome}</h3>
                      <span className="card-contact">
                        {p.whatsapp || p.email || 'Sem contato cadastrado'}
                      </span>
                    </div>
                    <div className="card-arrow-badge">
                      <ChevronRight size={18} />
                    </div>
                  </div>

                  <div className="card-details-divider"></div>

                  <div className="card-bottom-info">
                    {/* Objetivo */}
                    <div className="card-info-item">
                      <div className="info-item-label">
                        <Target size={14} />
                        <span>Objetivo:</span>
                      </div>
                      <span className="info-item-value" title={objetivo}>
                        {objetivo}
                      </span>
                    </div>

                    {/* Data da Última Consulta */}
                    <div className="card-info-item">
                      <div className="info-item-label">
                        <Calendar size={14} />
                        <span>Última Consulta:</span>
                      </div>
                      <span className="info-item-value">
                        {formatDate(p.ultima_consulta)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
