import React, { useState, useEffect, useCallback } from 'react';
import { Users, Calendar, AlertTriangle, RefreshCw, ChevronRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getDashboardStats } from '../lib/neon';

export default function DashboardPage({ onNavigatePacientes, onSelectPatient }) {
  const { user } = useAuth();

  const [stats, setStats] = useState({
    totalPacientes: 0,
    consultasSemana: 0,
    pacientesSemRetorno: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStats = useCallback(async () => {
    if (!user?.email) return;

    try {
      setLoading(true);
      setError(null);
      const data = await getDashboardStats(user.email);
      setStats(data);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      setError('Ocorreu um erro ao carregar os dados em tempo real do banco Neon.');
    } finally {
      setLoading(false);
    }
  }, [user?.email]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handlePatientClick = (patientId) => {
    if (onSelectPatient) {
      onSelectPatient(patientId);
    } else if (onNavigatePacientes) {
      onNavigatePacientes();
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Sem registro';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="page-container">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">
            Bem-vinda(o), {user?.name || 'Nutricionista'}! 👋
          </h1>
          <p className="page-subtitle">
            Visão geral em tempo real dos seus atendimentos e pacientes.
          </p>
        </div>

        <button
          onClick={fetchStats}
          className="btn-secondary"
          disabled={loading}
          id="btn-refresh-dashboard"
          title="Recarregar dados do banco"
        >
          <RefreshCw size={16} className={loading ? 'spin' : ''} />
          <span>{loading ? 'Atualizando...' : 'Atualizar'}</span>
        </button>
      </div>

      {error && (
        <div className="alert-error" style={{ marginBottom: '24px' }}>
          <AlertCircle size={18} style={{ shrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      {/* Main 3 Dashboard Cards Grid */}
      <div className="dashboard-grid">
        {/* Card 1 — Total de Pacientes Ativos */}
        <div className="dashboard-stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Total de pacientes ativos</span>
            <div className="stat-card-icon icon-users">
              <Users size={22} />
            </div>
          </div>
          <div className="stat-card-body">
            <span className="stat-card-number">
              {loading ? '...' : stats.totalPacientes}
            </span>
            <span className="stat-card-subtext">
              {stats.totalPacientes === 1
                ? '1 paciente cadastrado'
                : `${stats.totalPacientes} pacientes cadastrados`}
            </span>
          </div>
        </div>

        {/* Card 2 — Consultas da semana */}
        <div className="dashboard-stat-card">
          <div className="stat-card-header">
            <span className="stat-card-title">Consultas da semana</span>
            <div className="stat-card-icon icon-calendar">
              <Calendar size={22} />
            </div>
          </div>
          <div className="stat-card-body">
            <span className="stat-card-number">
              {loading ? '...' : stats.consultasSemana}
            </span>
            <span className="stat-card-subtext">
              {stats.consultasSemana === 1
                ? '1 consulta nesta semana'
                : `${stats.consultasSemana} consultas nesta semana`}
            </span>
          </div>
        </div>

        {/* Card 3 — Pacientes sem retorno */}
        <div className="dashboard-stat-card sem-retorno-card">
          <div className="stat-card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="stat-card-title">Pacientes sem retorno</span>
              {stats.pacientesSemRetorno.length > 0 && (
                <span className="badge-warning">
                  {stats.pacientesSemRetorno.length}
                </span>
              )}
            </div>
            <div className="stat-card-icon icon-alert">
              <AlertTriangle size={22} />
            </div>
          </div>

          <div className="stat-card-body sem-retorno-body">
            {loading ? (
              <div className="loading-state-inline">
                <div className="spinner-green"></div>
                <span>Buscando pacientes no Neon...</span>
              </div>
            ) : stats.pacientesSemRetorno.length === 0 ? (
              <div className="sem-retorno-empty">
                <div className="empty-icon-wrapper">
                  <CheckCircle2 size={24} color="var(--primary-600)" />
                </div>
                <p className="empty-text">Nenhum paciente sem retorno no momento</p>
                <p className="empty-subtext">
                  Todos os pacientes estão com retornos em dia ou consultas recentes!
                </p>
              </div>
            ) : (
              <div className="sem-retorno-list">
                <p className="sem-retorno-list-header">
                  Última consulta realizada há mais de 30 dias sem retorno futuro agendado:
                </p>
                <ul>
                  {stats.pacientesSemRetorno.map((paciente) => (
                    <li key={paciente.id}>
                      <button
                        type="button"
                        className="sem-retorno-item-btn"
                        onClick={() => handlePatientClick(paciente.id)}
                        title={`Clique para ver o perfil de ${paciente.nome}`}
                      >
                        <div className="patient-btn-info">
                          <span className="patient-btn-name">{paciente.nome}</span>
                          <span className="patient-btn-date">
                            Última consulta: {formatDate(paciente.ultima_consulta)}
                          </span>
                        </div>
                        <ChevronRight size={18} className="patient-btn-arrow" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
