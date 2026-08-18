import React, { useState, useMemo } from 'react';
import {
  User,
  HeartPulse,
  Coffee,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Plus,
  X,
  Calendar,
  Phone,
  Mail,
  Scale,
  Sparkles
} from 'lucide-react';
import { calculateAge, calculateIMC, formatTimeInput, formatPhone } from '../lib/formatters';
import { createPaciente } from '../lib/neon';
import { useAuth } from '../context/AuthContext';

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

export default function PacienteCadastro({ onCancel, onSuccessRedirect }) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('pessoal'); // 'pessoal' | 'clinico' | 'habitos'

  // Form State
  const [formData, setFormData] = useState({
    // Aba 1 - Pessoal
    nome: '',
    data_nascimento: '',
    sexo: 'Feminino',
    telefone: '',
    whatsapp: '',
    email: '',

    // Aba 2 - Clínico
    peso_inicial: '',
    altura: '',
    objetivos: [],
    objetivo_texto: '',
    nivel_atividade: 'Sedentário',
    patologias: [],
    restricoes_alimentares: [],
    alergias: [],
    medicamentos: '',
    suplementos: '',

    // Aba 3 - Hábitos
    refeicoes_por_dia: '',
    horario_acorda: '',
    horario_dorme: '',
    litros_agua: '',
    atividade_fisica: false,
    atividade_fisica_descricao: '',
    observacoes: '',
  });

  // Extra custom pill input states
  const [customPatologia, setCustomPatologia] = useState('');
  const [customRestricao, setCustomRestricao] = useState('');
  const [customAlergia, setCustomAlergia] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  // Derived Calculations
  const calculatedAge = useMemo(
    () => calculateAge(formData.data_nascimento),
    [formData.data_nascimento]
  );

  const imcData = useMemo(
    () => calculateIMC(formData.peso_inicial, formData.altura),
    [formData.peso_inicial, formData.altura]
  );

  // Handlers
  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // Toggle multi-select presets with "Nenhum" logic
  const handleTogglePill = (field, item) => {
    setFormData((prev) => {
      const currentList = prev[field] || [];
      if (item === 'Nenhum') {
        if (currentList.includes('Nenhum')) {
          return { ...prev, [field]: [] };
        }
        return { ...prev, [field]: ['Nenhum'] };
      }

      // If selecting a regular item, remove 'Nenhum' if present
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

  // Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nome.trim()) {
      setActiveTab('pessoal');
      setError('O campo Nome Completo é obrigatório.');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Clean WhatsApp & Phone formatting
      const finalData = {
        ...formData,
        nutritionistName: user?.name,
      };

      const newPatient = await createPaciente(user.email, finalData);
      setSuccessMessage('Paciente cadastrado com sucesso!');

      setTimeout(() => {
        if (onSuccessRedirect) {
          onSuccessRedirect(newPatient.id);
        }
      }, 1000);
    } catch (err) {
      console.error('Error saving patient:', err);
      setError('Erro ao salvar paciente no banco Neon. Verifique os dados e tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="cadastro-page-container">
      {/* Top Header */}
      <div className="cadastro-header">
        <button type="button" className="btn-back" onClick={onCancel}>
          <ArrowLeft size={18} />
          <span>Voltar para a lista</span>
        </button>

        <div className="cadastro-header-content">
          <div>
            <h1 className="page-title">Novo Paciente</h1>
            <p className="page-subtitle">
              Preencha os dados cadastrais, clínicos e hábitos do novo paciente.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="alert-error" style={{ marginBottom: '20px' }}>
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {successMessage && (
        <div className="alert-success" style={{ marginBottom: '20px' }}>
          <CheckCircle2 size={18} />
          <span>{successMessage} Redirecionando para o perfil...</span>
        </div>
      )}

      {/* Main Tab Navigation */}
      <div className="form-tabs-card">
        <div className="form-tabs-header">
          <button
            type="button"
            className={`form-tab-btn ${activeTab === 'pessoal' ? 'active' : ''}`}
            onClick={() => setActiveTab('pessoal')}
          >
            <User size={18} />
            <span>1. Pessoal</span>
          </button>
          <button
            type="button"
            className={`form-tab-btn ${activeTab === 'clinico' ? 'active' : ''}`}
            onClick={() => setActiveTab('clinico')}
          >
            <HeartPulse size={18} />
            <span>2. Clínico</span>
          </button>
          <button
            type="button"
            className={`form-tab-btn ${activeTab === 'habitos' ? 'active' : ''}`}
            onClick={() => setActiveTab('habitos')}
          >
            <Coffee size={18} />
            <span>3. Hábitos</span>
          </button>
        </div>

        {/* Tab Form Content */}
        <form onSubmit={handleSubmit} className="form-tabs-body">
          {/* =======================================================================
              ABA 1: DADOS PESSOAIS
              ======================================================================= */}
          {activeTab === 'pessoal' && (
            <div className="tab-pane">
              <div className="pane-title-box">
                <h3 className="pane-title">Dados Pessoais e Contato</h3>
                <p className="pane-subtitle">Identificação básica do paciente.</p>
              </div>

              <div className="form-grid-2">
                {/* Nome Completo */}
                <div className="form-group span-2">
                  <label className="form-label" htmlFor="nome">
                    Nome Completo <span className="req">*</span>
                  </label>
                  <input
                    type="text"
                    id="nome"
                    className="form-input"
                    placeholder="Ex: Maria Clara Souza"
                    value={formData.nome}
                    onChange={(e) => handleInputChange('nome', e.target.value)}
                    required
                  />
                </div>

                {/* Data de Nascimento */}
                <div className="form-group">
                  <label className="form-label" htmlFor="data_nascimento">
                    Data de Nascimento
                  </label>
                  <div className="input-with-icon">
                    <Calendar size={18} className="input-icon" />
                    <input
                      type="date"
                      id="data_nascimento"
                      className="form-input"
                      value={formData.data_nascimento}
                      onChange={(e) => handleInputChange('data_nascimento', e.target.value)}
                    />
                  </div>
                  {calculatedAge !== null && (
                    <div className="input-helper-badge success">
                      <Sparkles size={14} />
                      <span>{calculatedAge} {calculatedAge === 1 ? 'ano' : 'anos'}</span>
                    </div>
                  )}
                </div>

                {/* Sexo */}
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
                          name="sexo"
                          value={s}
                          checked={formData.sexo === s}
                          onChange={(e) => handleInputChange('sexo', e.target.value)}
                        />
                        <span>{s}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* WhatsApp */}
                <div className="form-group">
                  <label className="form-label" htmlFor="whatsapp">
                    WhatsApp
                  </label>
                  <div className="input-with-icon">
                    <Phone size={18} className="input-icon" />
                    <input
                      type="text"
                      id="whatsapp"
                      className="form-input"
                      placeholder="(11) 99999-9999"
                      value={formData.whatsapp}
                      onChange={(e) =>
                        handleInputChange('whatsapp', formatPhone(e.target.value))
                      }
                    />
                  </div>
                </div>

                {/* Telefone */}
                <div className="form-group">
                  <label className="form-label" htmlFor="telefone">
                    Telefone Adicional
                  </label>
                  <div className="input-with-icon">
                    <Phone size={18} className="input-icon" />
                    <input
                      type="text"
                      id="telefone"
                      className="form-input"
                      placeholder="(11) 3333-3333"
                      value={formData.telefone}
                      onChange={(e) =>
                        handleInputChange('telefone', formatPhone(e.target.value))
                      }
                    />
                  </div>
                </div>

                {/* Email */}
                <div className="form-group span-2">
                  <label className="form-label" htmlFor="email">
                    E-mail
                  </label>
                  <div className="input-with-icon">
                    <Mail size={18} className="input-icon" />
                    <input
                      type="email"
                      id="email"
                      className="form-input"
                      placeholder="exemplo@email.com"
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="tab-actions-footer">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setActiveTab('clinico')}
                >
                  <span>Avançar para Clínico →</span>
                </button>
              </div>
            </div>
          )}

          {/* =======================================================================
              ABA 2: DADOS CLÍNICOS
              ======================================================================= */}
          {activeTab === 'clinico' && (
            <div className="tab-pane">
              <div className="pane-title-box">
                <h3 className="pane-title">Avaliação Clínica & Objetivos</h3>
                <p className="pane-subtitle">
                  Medidas antropométricas, patologias, restrições e objetivos de saúde.
                </p>
              </div>

              {/* Antropometria & IMC */}
              <div className="form-grid-3" style={{ alignItems: 'flex-start' }}>
                {/* Peso Inicial */}
                <div className="form-group">
                  <label className="form-label" htmlFor="peso_inicial">
                    Peso Atual
                  </label>
                  <div className="input-suffix-wrapper">
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      max="500"
                      id="peso_inicial"
                      className="form-input"
                      placeholder="Ex: 72.5"
                      value={formData.peso_inicial}
                      onChange={(e) => handleInputChange('peso_inicial', e.target.value)}
                    />
                    <span className="input-suffix">kg</span>
                  </div>
                </div>

                {/* Altura */}
                <div className="form-group">
                  <label className="form-label" htmlFor="altura">
                    Altura
                  </label>
                  <div className="input-suffix-wrapper">
                    <input
                      type="number"
                      step="0.5"
                      min="30"
                      max="250"
                      id="altura"
                      className="form-input"
                      placeholder="Ex: 168"
                      value={formData.altura}
                      onChange={(e) => handleInputChange('altura', e.target.value)}
                    />
                    <span className="input-suffix">cm</span>
                  </div>
                </div>

                {/* IMC Calculado */}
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
                <label className="form-label">Objetivo Principal (Múltipla Escolha)</label>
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
                  placeholder="Objetivo complementar ou observação livre sobre a meta..."
                  value={formData.objetivo_texto}
                  onChange={(e) => handleInputChange('objetivo_texto', e.target.value)}
                />
              </div>

              {/* Nível de Atividade Física */}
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
                        name="nivel_atividade"
                        value={lvl}
                        checked={formData.nivel_atividade === lvl}
                        onChange={(e) => handleInputChange('nivel_atividade', e.target.value)}
                      />
                      <span>{lvl}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Patologias ou Condições de Saúde */}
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
                  {/* Custom pills */}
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
                    placeholder="Adicionar outra patologia..."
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
                    placeholder="Adicionar outra restrição..."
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
                    placeholder="Adicionar outra alergia..."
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

              {/* Medicamentos & Suplementos */}
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="medicamentos">
                    Medicamentos Contínuos
                  </label>
                  <textarea
                    id="medicamentos"
                    className="form-textarea"
                    rows={3}
                    placeholder="Ex: Levotiroxina 50mcg em jejum..."
                    value={formData.medicamentos}
                    onChange={(e) => handleInputChange('medicamentos', e.target.value)}
                  ></textarea>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="suplementos">
                    Suplementos em Uso
                  </label>
                  <textarea
                    id="suplementos"
                    className="form-textarea"
                    rows={3}
                    placeholder="Ex: Whey protein, Creatina 5g, Vitamina D..."
                    value={formData.suplementos}
                    onChange={(e) => handleInputChange('suplementos', e.target.value)}
                  ></textarea>
                </div>
              </div>

              <div className="tab-actions-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setActiveTab('pessoal')}
                >
                  ← Voltar para Pessoal
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setActiveTab('habitos')}
                >
                  <span>Avançar para Hábitos →</span>
                </button>
              </div>
            </div>
          )}

          {/* =======================================================================
              ABA 3: HÁBITOS & ROTINA
              ======================================================================= */}
          {activeTab === 'habitos' && (
            <div className="tab-pane">
              <div className="pane-title-box">
                <h3 className="pane-title">Hábitos e Rotina Diária</h3>
                <p className="pane-subtitle">
                  Horários, hidratação, refeições e nível de exercício do paciente.
                </p>
              </div>

              <div className="form-grid-2">
                {/* Refeições por dia */}
                <div className="form-group">
                  <label className="form-label" htmlFor="refeicoes_por_dia">
                    Quantas Refeições Faz por Dia?
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="12"
                    id="refeicoes_por_dia"
                    className="form-input"
                    placeholder="Ex: 4"
                    value={formData.refeicoes_por_dia}
                    onChange={(e) => handleInputChange('refeicoes_por_dia', e.target.value)}
                  />
                </div>

                {/* Quantidade de água */}
                <div className="form-group">
                  <label className="form-label" htmlFor="litros_agua">
                    Quantidade de Água por Dia
                  </label>
                  <div className="input-suffix-wrapper">
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="15"
                      id="litros_agua"
                      className="form-input"
                      placeholder="Ex: 2.5"
                      value={formData.litros_agua}
                      onChange={(e) => handleInputChange('litros_agua', e.target.value)}
                    />
                    <span className="input-suffix">litros</span>
                  </div>
                </div>

                {/* Horário que acorda */}
                <div className="form-group">
                  <label className="form-label" htmlFor="horario_acorda">
                    Horário que Acorda
                  </label>
                  <input
                    type="text"
                    id="horario_acorda"
                    className="form-input"
                    placeholder="Ex: 6 ou 06:30"
                    value={formData.horario_acorda}
                    onBlur={(e) =>
                      handleInputChange('horario_acorda', formatTimeInput(e.target.value))
                    }
                    onChange={(e) => handleInputChange('horario_acorda', e.target.value)}
                  />
                  <span className="input-hint">Digite o horário (ex: 6 ou 630 para 06:30)</span>
                </div>

                {/* Horário que dorme */}
                <div className="form-group">
                  <label className="form-label" htmlFor="horario_dorme">
                    Horário que Dorme
                  </label>
                  <input
                    type="text"
                    id="horario_dorme"
                    className="form-input"
                    placeholder="Ex: 23 ou 22:30"
                    onBlur={(e) =>
                      handleInputChange('horario_dorme', formatTimeInput(e.target.value))
                    }
                    value={formData.horario_dorme}
                    onChange={(e) => handleInputChange('horario_dorme', e.target.value)}
                  />
                  <span className="input-hint">Digite o horário (ex: 23 ou 2230 para 22:30)</span>
                </div>
              </div>

              {/* Pratica Atividade Física */}
              <div className="form-group-section">
                <label className="form-label">Pratica Atividade Física?</label>
                <div className="radio-group-modern">
                  <label
                    className={`radio-pill ${formData.atividade_fisica === true ? 'selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="atividade_fisica"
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
                      name="atividade_fisica"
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
                    <label className="form-label" htmlFor="atividade_fisica_descricao">
                      Qual atividade e qual a frequência semanal?
                    </label>
                    <input
                      type="text"
                      id="atividade_fisica_descricao"
                      className="form-input"
                      placeholder="Ex: Musculação 4x na semana e corrida 1x"
                      value={formData.atividade_fisica_descricao}
                      onChange={(e) =>
                        handleInputChange('atividade_fisica_descricao', e.target.value)
                      }
                    />
                  </div>
                )}
              </div>

              {/* Observações Gerais */}
              <div className="form-group">
                <label className="form-label" htmlFor="observacoes">
                  Observações Gerais
                </label>
                <textarea
                  id="observacoes"
                  className="form-textarea"
                  rows={4}
                  placeholder="Informações extras sobre rotina, preferências alimentares, histórico familiar, etc."
                  value={formData.observacoes}
                  onChange={(e) => handleInputChange('observacoes', e.target.value)}
                ></textarea>
              </div>

              {/* Form Action Footer */}
              <div className="tab-actions-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setActiveTab('clinico')}
                >
                  ← Voltar para Clínico
                </button>
                <button
                  type="submit"
                  className="btn-primary btn-save-main"
                  disabled={loading}
                  id="btn-submit-paciente"
                >
                  {loading ? (
                    <>
                      <div className="spinner-white" style={{ width: '18px', height: '18px' }}></div>
                      <span>Salvando paciente...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={18} />
                      <span>Salvar e Concluir Cadastro</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
