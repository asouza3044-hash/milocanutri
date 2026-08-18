import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ArrowLeft,
  User,
  HeartPulse,
  Coffee,
  Calendar,
  Phone,
  Mail,
  Scale,
  Activity,
  Plus,
  X,
  FileText,
  Sparkles,
  Save,
  CheckCircle2,
  AlertCircle,
  Clock,
  ChevronRight,
  Eye,
  RefreshCw,
  Utensils
} from 'lucide-react';
import {
  getPacienteById,
  updatePaciente,
  getConsultasByPaciente,
  getPlanosByPaciente
} from '../lib/neon';
import { calculateAge, calculateIMC, formatTimeInput, formatPhone } from '../lib/formatters';
import WeightEvolutionChart from './WeightEvolutionChart';
import NovaConsultaModal from './NovaConsultaModal';

const OBJETIVOS_PRESET = [
  'Emagrecer',
  'Ganhar massa',
  'Controlar diabetes',
  'Saúde geral',
  'Performance esportiva',
  'Reeducação alimentar',
];

const NIVEIS_ATIVIDADE = [
  'Sedentário',
  'Levemente ativo',
  'Moderadamente ativo',
  'Muito ativo',
  'Extremamente ativo',
];

const PATOLOGIAS_PRESET = [
  'Diabetes',
  'Hipertensão',
  'Hipotireoidismo',
  'Hipertireoidismo',
  'Síndrome do ovário policístico',
  'Doença celíaca',
  'Colesterol alto',
];

const RESTRICOES_PRESET = [
  'Lactose',
  'Glúten',
  'Açúcar',
  'Carne vermelha',
  'Frutos do mar',
];

const ALERGIAS_PRESET = [
  'Amendoim',
  'Leite',
  'Ovo',
  'Soja',
  'Trigo',
  'Frutos do mar',
];

export default function PacientePerfil({ pacienteId, onBackToList }) {
  // Navigation section state
  const [currentSection, setCurrentSection] = useState('dados'); // 'dados' | 'consultas' | 'planos'
  const [dadosTab, setDadosTab] = useState('pessoal'); // 'pessoal' | 'clinico' | 'habitos'

  // Patient Data & Form
  const [paciente, setPaciente] = useState(null);
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState(null);

  // Consultations & Plans State
  const [consultas, setConsultas] = useState([]);
  const [planos, setPlanos] = useState([]);
  const [isConsultaModalOpen, setIsConsultaModalOpen] = useState(false);
  const [selectedPlanoModal, setSelectedPlanoModal] = useState(null);

  // Extra custom input states
  const [customPatologia, setCustomPatologia] = useState('');
  const [customRestricao, setCustomRestricao] = useState('');
  const [customAlergia, setCustomAlergia] = useState('');

  // Fetch full patient data
  const loadPatientData = useCallback(async () => {
    if (!pacienteId) return;
    try {
      setLoading(true);
      setError(null);

      const [patientRes, consultasRes, planosRes] = await Promise.all([
        getPacienteById(pacienteId),
        getConsultasByPaciente(pacienteId),
        getPlanosByPaciente(pacienteId),
      ]);

      if (!patientRes) {
        setError('Paciente não encontrado no banco de dados.');
        return;
      }

      setPaciente(patientRes);
      setFormData({
        nome: patientRes.nome || '',
        data_nascimento: patientRes.data_nascimento ? String(patientRes.data_nascimento).slice(0, 10) : '',
        sexo: patientRes.sexo || 'Feminino',
        telefone: patientRes.telefone || '',
        whatsapp: patientRes.whatsapp || '',
        email: patientRes.email || '',
        peso_inicial: patientRes.peso_inicial || '',
        altura: patientRes.altura || '',
        objetivos: patientRes.objetivos || [],
        objetivo_texto: patientRes.objetivo_texto || '',
        nivel_atividade: patientRes.nivel_atividade || 'Sedentário',
        patologias: patientRes.patologias || [],
        restricoes_alimentares: patientRes.restricoes_alimentares || [],
        alergias: patientRes.alergias || [],
        medicamentos: patientRes.medicamentos || '',
        suplementos: patientRes.suplementos || '',
        refeicoes_por_dia: patientRes.refeicoes_por_dia || '',
        horario_acorda: patientRes.horario_acorda || '',
        horario_dorme: patientRes.horario_dorme || '',
        litros_agua: patientRes.litros_agua || '',
        atividade_fisica: patientRes.atividade_fisica === true,
        atividade_fisica_descricao: patientRes.atividade_fisica_descricao || '',
        observacoes: patientRes.observacoes || '',
      });

      setConsultas(consultasRes || []);
      setPlanos(planosRes || []);
    } catch (err) {
      console.error('Error loading patient profile:', err);
      setError('Erro ao carregar dados do paciente.');
    } finally {
      setLoading(false);
    }
  }, [pacienteId]);

  useEffect(() => {
    loadPatientData();
  }, [loadPatientData]);

  // Derived Calculations
  const calculatedAge = useMemo(
    () => calculateAge(formData.data_nascimento),
    [formData.data_nascimento]
  );

  const imcData = useMemo(
    () => calculateIMC(formData.peso_inicial, formData.altura),
    [formData.peso_inicial, formData.altura]
  );

  // Form Handlers
  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleTogglePill = (field, item) => {
    setFormData((prev) => {
      const currentList = prev[field] || [];
      if (item === 'Nenhum') {
        if (currentList.includes('Nenhum')) {
          return { ...prev, [field]: [] };
        }
        return { ...prev, [field]: ['Nenhum'] };
      }

      let updated = currentList.filter((i) => i !== 'Nenhum');
      if (updated.includes(item)) {
        updated = updated.filter((i) => i !== item);
      } else {
        updated = [...updated, item];
      }
      return { ...prev, [field]: updated };
    });
  };

  const handleAddCustomPill = (field, customValue, setCustomValue) => {
    if (!customValue.trim()) return;
    const item = customValue.trim();
    setFormData((prev) => {
      const currentList = (prev[field] || []).filter((i) => i !== 'Nenhum');
      if (!currentList.includes(item)) {
        return { ...prev, [field]: [...currentList, item] };
      }
      return prev;
    });
    setCustomValue('');
  };

  const handleRemoveCustomPill = (field, item) => {
    setFormData((prev) => ({
      ...prev,
      [field]: (prev[field] || []).filter((i) => i !== item),
    }));
  };

  const handleSaveChanges = async (e) => {
    if (e) e.preventDefault();
    if (!formData.nome.trim()) {
      setError('O campo Nome Completo não pode ficar vazio.');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      setSaveSuccess(false);

      const updated = await updatePaciente(pacienteId, formData);
      setPaciente(updated);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err) {
      console.error('Error saving patient changes:', err);
      setError('Erro ao salvar alterações no banco Neon.');
    } finally {
      setSaving(false);
    }
  };

  const handleConsultaCreated = async (newConsulta) => {
    // Refresh consultations
    const updatedConsultas = await getConsultasByPaciente(pacienteId);
    setConsultas(updatedConsultas || []);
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

  if (loading) {
    return (
      <div className="page-container">
        <div className="loading-state" style={{ minHeight: '300px' }}>
          <div className="spinner-green"></div>
          <p>Carregando perfil do paciente...</p>
        </div>
      </div>
    );
  }

  if (error && !paciente) {
    return (
      <div className="page-container">
        <div className="alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
        <button className="btn-secondary" style={{ marginTop: '16px' }} onClick={onBackToList}>
          <ArrowLeft size={16} />
          <span>Voltar para pacientes</span>
        </button>
      </div>
    );
  }

  return (
    <div className="page-container">
      {/* Top Breadcrumb & Profile Banner */}
      <div className="perfil-top-nav">
        <button type="button" className="btn-back" onClick={onBackToList}>
          <ArrowLeft size={18} />
          <span>Voltar para a lista</span>
        </button>
      </div>

      <div className="perfil-hero-card">
        <div className="perfil-hero-main">
          <div className="perfil-hero-avatar">
            {(paciente?.nome || 'P')[0].toUpperCase()}
          </div>
          <div className="perfil-hero-info">
            <div className="perfil-title-row">
              <h1 className="perfil-name">{paciente?.nome}</h1>
              {calculatedAge !== null && (
                <span className="badge-age">{calculatedAge} anos</span>
              )}
              {formData.sexo && (
                <span className="badge-neutral">{formData.sexo}</span>
              )}
            </div>

            <div className="perfil-quick-meta">
              {paciente?.email && (
                <div className="meta-item">
                  <Mail size={14} />
                  <span>{paciente.email}</span>
                </div>
              )}
              {paciente?.whatsapp && (
                <div className="meta-item">
                  <Phone size={14} />
                  <span>{paciente.whatsapp}</span>
                </div>
              )}
              <div className="meta-item">
                <Calendar size={14} />
                <span>
                  Última consulta: <strong>{formatDate(paciente?.ultima_consulta)}</strong>
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="perfil-hero-actions">
          <button
            type="button"
            className="btn-primary btn-nova-consulta"
            onClick={() => setIsConsultaModalOpen(true)}
            id="btn-hero-nova-consulta"
          >
            <Plus size={18} />
            <span>Nova Consulta</span>
          </button>
        </div>
      </div>

      {saveSuccess && (
        <div className="alert-success" style={{ marginBottom: '20px' }}>
          <CheckCircle2 size={18} />
          <span>Alterações salvas com sucesso no banco de dados!</span>
        </div>
      )}

      {error && (
        <div className="alert-error" style={{ marginBottom: '20px' }}>
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* 3 Main Sections Tabs: Dados do Paciente | Consultas | Planos Alimentares */}
      <div className="perfil-sections-nav">
        <button
          type="button"
          className={`section-tab-btn ${currentSection === 'dados' ? 'active' : ''}`}
          onClick={() => setCurrentSection('dados')}
        >
          <User size={18} />
          <span>Dados do Paciente</span>
        </button>

        <button
          type="button"
          className={`section-tab-btn ${currentSection === 'consultas' ? 'active' : ''}`}
          onClick={() => setCurrentSection('consultas')}
        >
          <Scale size={18} />
          <span>Consultas ({consultas.length})</span>
        </button>

        <button
          type="button"
          className={`section-tab-btn ${currentSection === 'planos' ? 'active' : ''}`}
          onClick={() => setCurrentSection('planos')}
        >
          <Utensils size={18} />
          <span>Planos Alimentares ({planos.length})</span>
        </button>
      </div>

      {/* =======================================================================
          SEÇÃO 1: DADOS DO PACIENTE (Com 3 abas: Pessoal, Clínico, Hábitos)
          ======================================================================= */}
      {currentSection === 'dados' && (
        <div className="perfil-section-card">
          <div className="dados-subtabs-header">
            <div className="subtabs-group">
              <button
                type="button"
                className={`subtab-btn ${dadosTab === 'pessoal' ? 'active' : ''}`}
                onClick={() => setDadosTab('pessoal')}
              >
                <User size={16} />
                <span>Pessoal</span>
              </button>
              <button
                type="button"
                className={`subtab-btn ${dadosTab === 'clinico' ? 'active' : ''}`}
                onClick={() => setDadosTab('clinico')}
              >
                <HeartPulse size={16} />
                <span>Clínico</span>
              </button>
              <button
                type="button"
                className={`subtab-btn ${dadosTab === 'habitos' ? 'active' : ''}`}
                onClick={() => setDadosTab('habitos')}
              >
                <Coffee size={16} />
                <span>Hábitos</span>
              </button>
            </div>

            <button
              type="button"
              className="btn-primary btn-save-dados"
              onClick={handleSaveChanges}
              disabled={saving}
              id="btn-save-dados-top"
            >
              {saving ? (
                <>
                  <div className="spinner-white" style={{ width: '16px', height: '16px' }}></div>
                  <span>Salvando...</span>
                </>
              ) : (
                <>
                  <Save size={16} />
                  <span>Salvar Alterações</span>
                </>
              )}
            </button>
          </div>

          <form onSubmit={handleSaveChanges} className="dados-tab-form">
            {/* SUB-ABA 1: PESSOAL */}
            {dadosTab === 'pessoal' && (
              <div className="tab-pane">
                <div className="form-grid-2">
                  <div className="form-group span-2">
                    <label className="form-label" htmlFor="edit-nome">
                      Nome Completo <span className="req">*</span>
                    </label>
                    <input
                      type="text"
                      id="edit-nome"
                      className="form-input"
                      value={formData.nome}
                      onChange={(e) => handleInputChange('nome', e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-nascimento">
                      Data de Nascimento
                    </label>
                    <div className="input-with-icon">
                      <Calendar size={18} className="input-icon" />
                      <input
                        type="date"
                        id="edit-nascimento"
                        className="form-input"
                        value={formData.data_nascimento}
                        onChange={(e) =>
                          handleInputChange('data_nascimento', e.target.value)
                        }
                      />
                    </div>
                    {calculatedAge !== null && (
                      <div className="input-helper-badge success">
                        <Sparkles size={14} />
                        <span>{calculatedAge} anos</span>
                      </div>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label">Sexo</label>
                    <div className="radio-group-modern">
                      {['Feminino', 'Masculino', 'Outro'].map((s) => (
                        <label
                          key={s}
                          className={`radio-pill ${formData.sexo === s ? 'selected' : ''}`}
                        >
                          <input
                            type="radio"
                            name="edit-sexo"
                            value={s}
                            checked={formData.sexo === s}
                            onChange={(e) => handleInputChange('sexo', e.target.value)}
                          />
                          <span>{s}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-whatsapp">
                      WhatsApp
                    </label>
                    <div className="input-with-icon">
                      <Phone size={18} className="input-icon" />
                      <input
                        type="text"
                        id="edit-whatsapp"
                        className="form-input"
                        placeholder="(11) 99999-9999"
                        value={formData.whatsapp}
                        onChange={(e) =>
                          handleInputChange('whatsapp', formatPhone(e.target.value))
                        }
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-telefone">
                      Telefone Adicional
                    </label>
                    <div className="input-with-icon">
                      <Phone size={18} className="input-icon" />
                      <input
                        type="text"
                        id="edit-telefone"
                        className="form-input"
                        placeholder="(11) 3333-3333"
                        value={formData.telefone}
                        onChange={(e) =>
                          handleInputChange('telefone', formatPhone(e.target.value))
                        }
                      />
                    </div>
                  </div>

                  <div className="form-group span-2">
                    <label className="form-label" htmlFor="edit-email">
                      E-mail
                    </label>
                    <div className="input-with-icon">
                      <Mail size={18} className="input-icon" />
                      <input
                        type="email"
                        id="edit-email"
                        className="form-input"
                        value={formData.email}
                        onChange={(e) => handleInputChange('email', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SUB-ABA 2: CLÍNICO */}
            {dadosTab === 'clinico' && (
              <div className="tab-pane">
                <div className="form-grid-3">
                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-peso">
                      Peso Atual
                    </label>
                    <div className="input-suffix-wrapper">
                      <input
                        type="number"
                        step="0.1"
                        min="1"
                        max="500"
                        id="edit-peso"
                        className="form-input"
                        placeholder="Ex: 72.5"
                        value={formData.peso_inicial}
                        onChange={(e) => handleInputChange('peso_inicial', e.target.value)}
                      />
                      <span className="input-suffix">kg</span>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-altura">
                      Altura
                    </label>
                    <div className="input-suffix-wrapper">
                      <input
                        type="number"
                        step="0.5"
                        min="30"
                        max="250"
                        id="edit-altura"
                        className="form-input"
                        placeholder="Ex: 168"
                        value={formData.altura}
                        onChange={(e) => handleInputChange('altura', e.target.value)}
                      />
                      <span className="input-suffix">cm</span>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">IMC Calculado (Automático)</label>
                    <div className="imc-display-card">
                      {imcData ? (
                        <div className="imc-calc-content">
                          <span className="imc-value">{imcData.value} <small>kg/m²</small></span>
                          <span className={`badge-${imcData.badgeColor}`}>
                            {imcData.classification}
                          </span>
                        </div>
                      ) : (
                        <span className="imc-placeholder">Informe peso e altura</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Objetivos */}
                <div className="form-group-section">
                  <label className="form-label">Objetivo Principal</label>
                  <div className="pills-grid">
                    {OBJETIVOS_PRESET.map((obj) => {
                      const isSelected = (formData.objetivos || []).includes(obj);
                      return (
                        <button
                          type="button"
                          key={obj}
                          className={`pill-btn ${isSelected ? 'selected' : ''}`}
                          onClick={() => handleTogglePill('objetivos', obj)}
                        >
                          {obj}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    className="form-input"
                    style={{ marginTop: '10px' }}
                    placeholder="Objetivo complementar ou texto livre..."
                    value={formData.objetivo_texto}
                    onChange={(e) => handleInputChange('objetivo_texto', e.target.value)}
                  />
                </div>

                {/* Nível de Atividade */}
                <div className="form-group-section">
                  <label className="form-label">Nível de Atividade Física</label>
                  <div className="radio-grid">
                    {NIVEIS_ATIVIDADE.map((lvl) => (
                      <label
                        key={lvl}
                        className={`radio-pill ${formData.nivel_atividade === lvl ? 'selected' : ''}`}
                      >
                        <input
                          type="radio"
                          name="edit-nivel-atividade"
                          value={lvl}
                          checked={formData.nivel_atividade === lvl}
                          onChange={(e) =>
                            handleInputChange('nivel_atividade', e.target.value)
                          }
                        />
                        <span>{lvl}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Patologias */}
                <div className="form-group-section">
                  <label className="form-label">Patologias ou Condições de Saúde</label>
                  <div className="pills-grid">
                    <button
                      type="button"
                      className={`pill-btn pill-special ${(formData.patologias || []).includes('Nenhum') ? 'selected' : ''}`}
                      onClick={() => handleTogglePill('patologias', 'Nenhum')}
                    >
                      Nenhum
                    </button>
                    {PATOLOGIAS_PRESET.map((pat) => {
                      const isSelected = (formData.patologias || []).includes(pat);
                      return (
                        <button
                          type="button"
                          key={pat}
                          className={`pill-btn ${isSelected ? 'selected' : ''}`}
                          onClick={() => handleTogglePill('patologias', pat)}
                        >
                          {pat}
                        </button>
                      );
                    })}
                    {(formData.patologias || [])
                      .filter((p) => !PATOLOGIAS_PRESET.includes(p) && p !== 'Nenhum')
                      .map((custom) => (
                        <span key={custom} className="pill-btn selected custom-pill">
                          {custom}
                          <button
                            type="button"
                            onClick={() => handleRemoveCustomPill('patologias', custom)}
                          >
                            <X size={12} />
                          </button>
                        </span>
                      ))}
                  </div>
                  <div className="add-pill-row">
                    <input
                      type="text"
                      className="form-input form-input-sm"
                      placeholder="Adicionar patologia..."
                      value={customPatologia}
                      onChange={(e) => setCustomPatologia(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomPill('patologias', customPatologia, setCustomPatologia);
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      onClick={() =>
                        handleAddCustomPill('patologias', customPatologia, setCustomPatologia)
                      }
                    >
                      <Plus size={14} />
                      <span>Adicionar</span>
                    </button>
                  </div>
                </div>

                {/* Restrições Alimentares */}
                <div className="form-group-section">
                  <label className="form-label">Restrições Alimentares</label>
                  <div className="pills-grid">
                    <button
                      type="button"
                      className={`pill-btn pill-special ${(formData.restricoes_alimentares || []).includes('Nenhum') ? 'selected' : ''}`}
                      onClick={() => handleTogglePill('restricoes_alimentares', 'Nenhum')}
                    >
                      Nenhum
                    </button>
                    {RESTRICOES_PRESET.map((rest) => {
                      const isSelected = (formData.restricoes_alimentares || []).includes(rest);
                      return (
                        <button
                          type="button"
                          key={rest}
                          className={`pill-btn ${isSelected ? 'selected' : ''}`}
                          onClick={() => handleTogglePill('restricoes_alimentares', rest)}
                        >
                          {rest}
                        </button>
                      );
                    })}
                    {(formData.restricoes_alimentares || [])
                      .filter((r) => !RESTRICOES_PRESET.includes(r) && r !== 'Nenhum')
                      .map((custom) => (
                        <span key={custom} className="pill-btn selected custom-pill">
                          {custom}
                          <button
                            type="button"
                            onClick={() =>
                              handleRemoveCustomPill('restricoes_alimentares', custom)
                            }
                          >
                            <X size={12} />
                          </button>
                        </span>
                      ))}
                  </div>
                  <div className="add-pill-row">
                    <input
                      type="text"
                      className="form-input form-input-sm"
                      placeholder="Adicionar restrição..."
                      value={customRestricao}
                      onChange={(e) => setCustomRestricao(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomPill(
                            'restricoes_alimentares',
                            customRestricao,
                            setCustomRestricao
                          );
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      onClick={() =>
                        handleAddCustomPill(
                          'restricoes_alimentares',
                          customRestricao,
                          setCustomRestricao
                        )
                      }
                    >
                      <Plus size={14} />
                      <span>Adicionar</span>
                    </button>
                  </div>
                </div>

                {/* Alergias Alimentares */}
                <div className="form-group-section">
                  <label className="form-label">Alergias Alimentares</label>
                  <div className="pills-grid">
                    <button
                      type="button"
                      className={`pill-btn pill-special ${(formData.alergias || []).includes('Nenhum') ? 'selected' : ''}`}
                      onClick={() => handleTogglePill('alergias', 'Nenhum')}
                    >
                      Nenhum
                    </button>
                    {ALERGIAS_PRESET.map((alerg) => {
                      const isSelected = (formData.alergias || []).includes(alerg);
                      return (
                        <button
                          type="button"
                          key={alerg}
                          className={`pill-btn ${isSelected ? 'selected' : ''}`}
                          onClick={() => handleTogglePill('alergias', alerg)}
                        >
                          {alerg}
                        </button>
                      );
                    })}
                    {(formData.alergias || [])
                      .filter((a) => !ALERGIAS_PRESET.includes(a) && a !== 'Nenhum')
                      .map((custom) => (
                        <span key={custom} className="pill-btn selected custom-pill">
                          {custom}
                          <button
                            type="button"
                            onClick={() => handleRemoveCustomPill('alergias', custom)}
                          >
                            <X size={12} />
                          </button>
                        </span>
                      ))}
                  </div>
                  <div className="add-pill-row">
                    <input
                      type="text"
                      className="form-input form-input-sm"
                      placeholder="Adicionar alergia..."
                      value={customAlergia}
                      onChange={(e) => setCustomAlergia(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomPill('alergias', customAlergia, setCustomAlergia);
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      onClick={() =>
                        handleAddCustomPill('alergias', customAlergia, setCustomAlergia)
                      }
                    >
                      <Plus size={14} />
                      <span>Adicionar</span>
                    </button>
                  </div>
                </div>

                {/* Medicamentos e Suplementos */}
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-medicamentos">
                      Medicamentos Contínuos
                    </label>
                    <textarea
                      id="edit-medicamentos"
                      className="form-textarea"
                      rows={3}
                      value={formData.medicamentos}
                      onChange={(e) => handleInputChange('medicamentos', e.target.value)}
                    ></textarea>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-suplementos">
                      Suplementos em Uso
                    </label>
                    <textarea
                      id="edit-suplementos"
                      className="form-textarea"
                      rows={3}
                      value={formData.suplementos}
                      onChange={(e) => handleInputChange('suplementos', e.target.value)}
                    ></textarea>
                  </div>
                </div>
              </div>
            )}

            {/* SUB-ABA 3: HÁBITOS */}
            {dadosTab === 'habitos' && (
              <div className="tab-pane">
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-refeicoes">
                      Refeições por Dia
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="12"
                      id="edit-refeicoes"
                      className="form-input"
                      value={formData.refeicoes_por_dia}
                      onChange={(e) =>
                        handleInputChange('refeicoes_por_dia', e.target.value)
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-agua">
                      Quantidade de Água
                    </label>
                    <div className="input-suffix-wrapper">
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="15"
                        id="edit-agua"
                        className="form-input"
                        value={formData.litros_agua}
                        onChange={(e) =>
                          handleInputChange('litros_agua', e.target.value)
                        }
                      />
                      <span className="input-suffix">litros</span>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-acorda">
                      Horário que Acorda
                    </label>
                    <input
                      type="text"
                      id="edit-acorda"
                      className="form-input"
                      value={formData.horario_acorda}
                      onBlur={(e) =>
                        handleInputChange('horario_acorda', formatTimeInput(e.target.value))
                      }
                      onChange={(e) =>
                        handleInputChange('horario_acorda', e.target.value)
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-dorme">
                      Horário que Dorme
                    </label>
                    <input
                      type="text"
                      id="edit-dorme"
                      className="form-input"
                      value={formData.horario_dorme}
                      onBlur={(e) =>
                        handleInputChange('horario_dorme', formatTimeInput(e.target.value))
                      }
                      onChange={(e) =>
                        handleInputChange('horario_dorme', e.target.value)
                      }
                    />
                  </div>
                </div>

                <div className="form-group-section">
                  <label className="form-label">Pratica Atividade Física?</label>
                  <div className="radio-group-modern">
                    <label
                      className={`radio-pill ${formData.atividade_fisica === true ? 'selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name="edit-atividade_fisica"
                        checked={formData.atividade_fisica === true}
                        onChange={() => handleInputChange('atividade_fisica', true)}
                      />
                      <span>Sim</span>
                    </label>
                    <label
                      className={`radio-pill ${formData.atividade_fisica === false ? 'selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name="edit-atividade_fisica"
                        checked={formData.atividade_fisica === false}
                        onChange={() => {
                          handleInputChange('atividade_fisica', false);
                          handleInputChange('atividade_fisica_descricao', '');
                        }}
                      />
                      <span>Não</span>
                    </label>
                  </div>

                  {formData.atividade_fisica && (
                    <div className="conditional-input-box">
                      <label
                        className="form-label"
                        htmlFor="edit-atividade-descricao"
                      >
                        Qual atividade e qual a frequência semanal?
                      </label>
                      <input
                        type="text"
                        id="edit-atividade-descricao"
                        className="form-input"
                        value={formData.atividade_fisica_descricao}
                        onChange={(e) =>
                          handleInputChange(
                            'atividade_fisica_descricao',
                            e.target.value
                          )
                        }
                      />
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="edit-observacoes">
                    Observações Gerais
                  </label>
                  <textarea
                    id="edit-observacoes"
                    className="form-textarea"
                    rows={4}
                    value={formData.observacoes}
                    onChange={(e) => handleInputChange('observacoes', e.target.value)}
                  ></textarea>
                </div>
              </div>
            )}

            {/* Bottom Save Action Button */}
            <div className="form-bottom-bar">
              <button
                type="submit"
                className="btn-primary"
                disabled={saving}
                id="btn-save-dados-bottom"
              >
                {saving ? (
                  <>
                    <div className="spinner-white" style={{ width: '18px', height: '18px' }}></div>
                    <span>Salvando alterações...</span>
                  </>
                ) : (
                  <>
                    <Save size={18} />
                    <span>Salvar Alterações</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =======================================================================
          SEÇÃO 2: CONSULTAS (Gráfico de Evolução + Histórico + Nova Consulta)
          ======================================================================= */}
      {currentSection === 'consultas' && (
        <div className="consultas-section-container">
          {/* 1. Gráfico de Evolução de Peso */}
          <WeightEvolutionChart
            consultas={consultas}
            pesoInicial={paciente?.peso_inicial}
          />

          {/* 2. Cabeçalho de Consultas */}
          <div className="consultas-list-header">
            <div>
              <h3 className="section-subtitle">Histórico de Consultas</h3>
              <p className="section-desc">
                Registro cronológico detalhado de pesagem, medidas antropométricas e orientações.
              </p>
            </div>
            <button
              type="button"
              className="btn-primary btn-sm"
              onClick={() => setIsConsultaModalOpen(true)}
              id="btn-nova-consulta-section"
            >
              <Plus size={16} />
              <span>Nova Consulta</span>
            </button>
          </div>

          {/* 3. Lista de Consultas */}
          {consultas.length === 0 ? (
            <div className="empty-state-box card-style">
              <Activity size={40} color="var(--neutral-300)" />
              <p className="empty-state-title">Nenhuma consulta registrada ainda</p>
              <p className="empty-state-sub">
                Clique no botão "Nova Consulta" para registrar o primeiro atendimento deste paciente.
              </p>
            </div>
          ) : (
            <div className="consultas-timeline">
              {consultas.map((c) => (
                <div key={c.id} className="consulta-card">
                  <div className="consulta-card-header">
                    <div className="consulta-date-badge">
                      <Calendar size={16} />
                      <strong>{formatDate(c.data_consulta)}</strong>
                    </div>

                    {c.proximo_retorno && (
                      <div className="consulta-retorno-badge">
                        <Clock size={14} />
                        <span>Próximo Retorno: <strong>{formatDate(c.proximo_retorno)}</strong></span>
                      </div>
                    )}
                  </div>

                  <div className="consulta-card-metrics">
                    {c.peso && (
                      <div className="metric-box">
                        <span className="metric-label">Peso</span>
                        <span className="metric-value">{c.peso} <small>kg</small></span>
                      </div>
                    )}
                    {c.cintura && (
                      <div className="metric-box">
                        <span className="metric-label">Cintura</span>
                        <span className="metric-value">{c.cintura} <small>cm</small></span>
                      </div>
                    )}
                    {c.quadril && (
                      <div className="metric-box">
                        <span className="metric-label">Quadril</span>
                        <span className="metric-value">{c.quadril} <small>cm</small></span>
                      </div>
                    )}
                    {c.percentual_gordura && (
                      <div className="metric-box">
                        <span className="metric-label">% Gordura</span>
                        <span className="metric-value">{c.percentual_gordura}%</span>
                      </div>
                    )}
                  </div>

                  {c.observacoes && (
                    <div className="consulta-card-obs">
                      <span className="obs-label">Observações da consulta:</span>
                      <p className="obs-text">{c.observacoes}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =======================================================================
          SEÇÃO 3: PLANOS ALIMENTARES
          ======================================================================= */}
      {currentSection === 'planos' && (
        <div className="planos-section-container">
          <div className="planos-section-header">
            <div>
              <h3 className="section-subtitle">Planos Alimentares</h3>
              <p className="section-desc">
                Cardápios e orientações nutricionais personalizados gerados para o paciente.
              </p>
            </div>

            {/* Prominent button for generating meal plan */}
            <button
              type="button"
              className="btn-primary btn-gerar-plano"
              id="btn-gerar-plano-alimentar"
              title="A funcionalidade completa de IA será conectada no próximo passo"
              onClick={() => {
                alert('A geração assistida de Plano Alimentar com IA será conectada no próximo módulo!');
              }}
            >
              <Sparkles size={18} />
              <span>Gerar Plano Alimentar</span>
            </button>
          </div>

          {planos.length === 0 ? (
            <div className="empty-state-box card-style">
              <Utensils size={44} color="var(--neutral-300)" />
              <p className="empty-state-title">Nenhum plano alimentar gerado ainda</p>
              <p className="empty-state-sub">
                Clique no botão "Gerar Plano Alimentar" para criar um plano personalizado para este paciente.
              </p>
            </div>
          ) : (
            <div className="planos-grid">
              {planos.map((plano) => (
                <div
                  key={plano.id}
                  className="plano-card"
                  onClick={() => setSelectedPlanoModal(plano)}
                >
                  <div className="plano-card-top">
                    <div className="plano-icon-badge">
                      <FileText size={20} />
                    </div>
                    <div>
                      <h4 className="plano-card-title">
                        Plano Alimentar
                      </h4>
                      <span className="plano-card-date">
                        Gerado em {formatDate(plano.created_at)}
                      </span>
                    </div>
                  </div>

                  <div className="plano-card-preview">
                    {typeof plano.conteudo === 'string'
                      ? plano.conteudo.slice(0, 140) + '...'
                      : JSON.stringify(plano.conteudo).slice(0, 140) + '...'}
                  </div>

                  <div className="plano-card-footer">
                    <span>Ver detalhes completos</span>
                    <ChevronRight size={16} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Nova Consulta Modal */}
      <NovaConsultaModal
        pacienteId={pacienteId}
        isOpen={isConsultaModalOpen}
        onClose={() => setIsConsultaModalOpen(false)}
        onConsultaCreated={handleConsultaCreated}
      />

      {/* Plano Details Modal */}
      {selectedPlanoModal && (
        <div className="modal-backdrop" onClick={() => setSelectedPlanoModal(null)}>
          <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-box">
                <div className="modal-icon-badge">
                  <FileText size={20} />
                </div>
                <div>
                  <h2 className="modal-title">Plano Alimentar</h2>
                  <p className="modal-subtitle">
                    Gerado em {formatDate(selectedPlanoModal.created_at)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setSelectedPlanoModal(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="modal-body-content">
              <pre className="plano-pre-content">
                {typeof selectedPlanoModal.conteudo === 'string'
                  ? selectedPlanoModal.conteudo
                  : JSON.stringify(selectedPlanoModal.conteudo, null, 2)}
              </pre>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setSelectedPlanoModal(null)}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
