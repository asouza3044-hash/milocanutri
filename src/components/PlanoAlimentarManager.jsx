import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Sparkles,
  Calendar,
  Save,
  Plus,
  Trash2,
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Eye,
  X,
  ChevronRight,
  Utensils,
  Coffee,
  Sun,
  Sunset,
  Moon,
  Copy,
  Edit3,
  Download,
  Printer
} from 'lucide-react';
import { savePlanoAlimentar, getPlanosByPaciente, deletePlanoAlimentar } from '../lib/neon';
import { formatDate } from '../lib/formatters';

const DIAS_SEMANA = [
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
  'Domingo'
];

const REFEICOES_KEYS = [
  { key: 'cafe_da_manha', label: 'Café da Manhã', icon: Coffee, time: '07:00 - 08:30' },
  { key: 'lanche_manha', label: 'Lanche da Manhã', icon: Sun, time: '10:00 - 10:30' },
  { key: 'almoco', label: 'Almoço', icon: Utensils, time: '12:00 - 13:30' },
  { key: 'lanche_tarde', label: 'Lanche da Tarde', icon: Sunset, time: '16:00 - 17:00' },
  { key: 'jantar', label: 'Jantar', icon: Moon, time: '19:30 - 21:00' }
];

const LOADING_MESSAGES = [
  'Buscando histórico e dados clínicos do paciente...',
  'Analisando objetivos, restrições e alergias...',
  'IA calculando equilíbrio calórico e macronutrientes...',
  'Elaborando opções diversificadas da culinária brasileira...',
  'Finalizando cardápio semanal completo...'
];

/**
 * Creates an empty or template Brazilian meal plan structure
 */
function createEmptyMealPlanTemplate(paciente = {}) {
  const isVegetariano = paciente.restricoes_alimentares?.some(r => /carne/i.test(r));
  const isSemLactose = paciente.restricoes_alimentares?.some(r => /lactose/i.test(r)) || paciente.alergias?.some(a => /leite/i.test(a));
  const isSemGluten = paciente.restricoes_alimentares?.some(r => /gl[uú]ten/i.test(r)) || paciente.patologias?.some(p => /cel[ií]aca/i.test(p));

  const leite = isSemLactose ? 'Bebida vegetal ou leite sem lactose' : 'Leite desnatado ou iogurte natural';
  const pao = isSemGluten ? 'Pão sem glúten ou tapioca' : 'Pão integral ou tapioca';
  const proteina = isVegetariano ? 'Ovos mexidos, tofu grelhado ou grão-de-bico' : 'Peito de frango grelhado ou carne magra';

  return {
    plano_semanal: DIAS_SEMANA.map((dia, index) => ({
      dia,
      refeicoes: {
        cafe_da_manha: [
          `1 xícara de café com ${leite.toLowerCase()}`,
          `2 fatias de ${pao.toLowerCase()} com queijo branco`,
          '1 porção de fruta fresca (mamão ou banana com aveia)',
          '1 ovo mexido ou cozido com chia',
          'Suco verde natural sem açúcar (couve, limão e gengibre)'
        ],
        lanche_manha: [
          '1 maçã média ou pera higienizada',
          'Mix de 4 castanhas-do-pará ou nozes',
          'Iogurte natural desnatado com canela em pó',
          '1 fatia de melancia ou melão fresco',
          'Água de coco natural (200ml)'
        ],
        almoco: [
          'Salada de folhas verdes à vontade com azeite extravirgem',
          '3 colheres de sopa de arroz integral',
          '1 concha média de feijão carioca bem temperado',
          `120g de ${proteina.toLowerCase()}`,
          'Legumes no vapor (brócolis, cenoura e abobrinha)'
        ],
        lanche_tarde: [
          '1 copo de vitamina de frutas com aveia',
          '1 fatia de bolo caseiro integral de banana',
          '2 torradas integrais com pasta de amendoim ou ricota',
          '1 punhado de amêndoas torradas',
          '1 taça de salada de frutas com semente de linhaça'
        ],
        jantar: [
          'Sopa leve de legumes com proteína desfiada',
          'Omelete de 2 ovos com espinafre e tomate',
          'Prato de salada colorida com atum ou frango em cubos',
          '1 prato fundo de creme de abóbora com gengibre',
          '1 wrap integral com recheio leve de queijo e folhas'
        ]
      }
    }))
  };
}

export default function PlanoAlimentarManager({ paciente, onPlanoSaved }) {
  // Historical plans
  const [planos, setPlanos] = useState([]);
  const [loadingList, setLoadingList] = useState(true);

  // Active generation / editing state
  const [isEditing, setIsEditing] = useState(false);
  const [currentPlano, setCurrentPlano] = useState(null);
  const [activeDiaIndex, setActiveDiaIndex] = useState(0);

  // Loading & generation state
  const [generating, setGenerating] = useState(false);
  const [loadingMsgIndex, setLoadingMsgIndex] = useState(0);
  const [saving, setSaving] = useState(false);

  // Toast / alerts
  const [toast, setToast] = useState(null); // { type: 'success'|'error'|'warning', message, actionLabel, onAction }
  const [viewingPlanoModal, setViewingPlanoModal] = useState(null);
  const [copiedNotification, setCopiedNotification] = useState(false);

  // Load historical plans on mount or when patient changes
  const loadPlanos = useCallback(async () => {
    if (!paciente?.id) return;
    try {
      setLoadingList(true);
      const rows = await getPlanosByPaciente(paciente.id);
      setPlanos(rows || []);
    } catch (err) {
      console.error('Erro ao carregar histórico de planos:', err);
    } finally {
      setLoadingList(false);
    }
  }, [paciente?.id]);

  useEffect(() => {
    loadPlanos();
  }, [loadPlanos]);

  // Loading message cycling animation
  useEffect(() => {
    let interval;
    if (generating) {
      interval = setInterval(() => {
        setLoadingMsgIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
      }, 2500);
    } else {
      setLoadingMsgIndex(0);
    }
    return () => clearInterval(interval);
  }, [generating]);

  // Auto-dismiss success toast
  useEffect(() => {
    if (toast && toast.type === 'success') {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  /**
   * Generates a new meal plan using backend AI
   */
  const handleGerarComIA = async () => {
    if (generating) return;
    setGenerating(true);
    setToast(null);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 120000); // 120s timeout for slower network/API response

    try {
      const response = await fetch('/api/gerar-plano', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ paciente }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Erro HTTP ${response.status}`);
      }

      const data = await response.json();

      // Validate structure
      if (!data || !Array.isArray(data.plano_semanal) || data.plano_semanal.length === 0) {
        throw new Error('Retorno da IA não contém a estrutura semanal esperada.');
      }

      // Ensure each day has exactly 7 days and all 5 meals with arrays
      const normalizedDays = DIAS_SEMANA.map((diaNome, idx) => {
        const found = data.plano_semanal.find(
          (d) => d.dia?.toLowerCase() === diaNome.toLowerCase()
        ) || data.plano_semanal[idx] || {};

        const refeicoes = found.refeicoes || {};
        return {
          dia: diaNome,
          refeicoes: {
            cafe_da_manha: Array.isArray(refeicoes.cafe_da_manha) && refeicoes.cafe_da_manha.length > 0 ? refeicoes.cafe_da_manha : ['Opção personalizada 1', 'Opção 2', 'Opção 3', 'Opção 4', 'Opção 5'],
            lanche_manha: Array.isArray(refeicoes.lanche_manha) && refeicoes.lanche_manha.length > 0 ? refeicoes.lanche_manha : ['Opção 1', 'Opção 2', 'Opção 3', 'Opção 4', 'Opção 5'],
            almoco: Array.isArray(refeicoes.almoco) && refeicoes.almoco.length > 0 ? refeicoes.almoco : ['Opção 1', 'Opção 2', 'Opção 3', 'Opção 4', 'Opção 5'],
            lanche_tarde: Array.isArray(refeicoes.lanche_tarde) && refeicoes.lanche_tarde.length > 0 ? refeicoes.lanche_tarde : ['Opção 1', 'Opção 2', 'Opção 3', 'Opção 4', 'Opção 5'],
            jantar: Array.isArray(refeicoes.jantar) && refeicoes.jantar.length > 0 ? refeicoes.jantar : ['Opção 1', 'Opção 2', 'Opção 3', 'Opção 4', 'Opção 5'],
          },
        };
      });

      const structuredPlan = { plano_semanal: normalizedDays };
      setCurrentPlano(structuredPlan);
      setActiveDiaIndex(0);
      setIsEditing(true);
      setToast({
        type: 'success',
        message: '✨ Plano alimentar gerado com sucesso pela IA! Você pode revisar e editar cada refeição abaixo antes de salvar.',
      });
    } catch (err) {
      console.error('Falha ao gerar plano alimentar com IA:', err);
      const isAbort = err.name === 'AbortError';
      setToast({
        type: 'error',
        message: isAbort
          ? 'O tempo de resposta expirou devido à conexão lenta. Deseja tentar novamente ou criar um Plano Manual?'
          : 'Não foi possível gerar o plano com IA no momento. Deseja tentar novamente ou criar um Plano Manual?',
        actionLabel: 'Criar Plano Manual',
        onAction: () => handleIniciarPlanoManual(),
        retryAction: () => handleGerarComIA(),
      });
    } finally {
      clearTimeout(timeoutId);
      setGenerating(false);
    }
  };

  /**
   * Initializes a manual meal plan
   */
  const handleIniciarPlanoManual = () => {
    const template = createEmptyMealPlanTemplate(paciente);
    setCurrentPlano(template);
    setActiveDiaIndex(0);
    setIsEditing(true);
    setToast({
      type: 'success',
      message: 'Plano manual iniciado com modelo balanceado. Preencha e personalize as opções desejadas.',
    });
  };

  /**
   * Handles editing a specific meal option input
   */
  const handleOptionChange = (mealKey, optionIndex, newValue) => {
    setCurrentPlano((prev) => {
      if (!prev) return prev;
      const updatedDays = [...prev.plano_semanal];
      const activeDay = { ...updatedDays[activeDiaIndex] };
      const updatedRefeicoes = { ...activeDay.refeicoes };
      const currentOptions = [...(updatedRefeicoes[mealKey] || [])];

      currentOptions[optionIndex] = newValue;
      updatedRefeicoes[mealKey] = currentOptions;
      activeDay.refeicoes = updatedRefeicoes;
      updatedDays[activeDiaIndex] = activeDay;

      return { ...prev, plano_semanal: updatedDays };
    });
  };

  /**
   * Adds an extra option row to a meal
   */
  const handleAddOption = (mealKey) => {
    setCurrentPlano((prev) => {
      if (!prev) return prev;
      const updatedDays = [...prev.plano_semanal];
      const activeDay = { ...updatedDays[activeDiaIndex] };
      const updatedRefeicoes = { ...activeDay.refeicoes };
      const currentOptions = [...(updatedRefeicoes[mealKey] || [])];

      currentOptions.push('');
      updatedRefeicoes[mealKey] = currentOptions;
      activeDay.refeicoes = updatedRefeicoes;
      updatedDays[activeDiaIndex] = activeDay;

      return { ...prev, plano_semanal: updatedDays };
    });
  };

  /**
   * Removes an option row from a meal
   */
  const handleRemoveOption = (mealKey, optionIndex) => {
    setCurrentPlano((prev) => {
      if (!prev) return prev;
      const updatedDays = [...prev.plano_semanal];
      const activeDay = { ...updatedDays[activeDiaIndex] };
      const updatedRefeicoes = { ...activeDay.refeicoes };
      const currentOptions = [...(updatedRefeicoes[mealKey] || [])];

      currentOptions.splice(optionIndex, 1);
      updatedRefeicoes[mealKey] = currentOptions;
      activeDay.refeicoes = updatedRefeicoes;
      updatedDays[activeDiaIndex] = activeDay;

      return { ...prev, plano_semanal: updatedDays };
    });
  };

  /**
   * Saves the current plan to neon database
   */
  const handleSavePlano = async () => {
    if (!currentPlano || !paciente?.id) return;
    try {
      setSaving(true);
      await savePlanoAlimentar(paciente.id, currentPlano);
      await loadPlanos();
      setIsEditing(false);
      setCurrentPlano(null);
      if (onPlanoSaved) onPlanoSaved();
      setToast({
        type: 'success',
        message: '🎉 Plano alimentar salvo com sucesso no histórico do paciente!',
      });
    } catch (err) {
      console.error('Erro ao salvar plano alimentar no banco:', err);
      setToast({
        type: 'error',
        message: `Falha ao salvar plano no banco de dados: ${err.message || 'Erro desconhecido'}`,
      });
    } finally {
      setSaving(false);
    }
  };

  /**
   * Deletes a plan from history
   */
  const handleDeletePlano = async (planoId, e) => {
    e.stopPropagation();
    if (!window.confirm('Tem certeza que deseja excluir este plano alimentar do histórico?')) return;
    try {
      await deletePlanoAlimentar(planoId);
      await loadPlanos();
      if (viewingPlanoModal?.id === planoId) {
        setViewingPlanoModal(null);
      }
      setToast({
        type: 'success',
        message: 'Plano alimentar excluído com sucesso.',
      });
    } catch (err) {
      console.error('Erro ao excluir plano alimentar:', err);
    }
  };

  /**
   * Parses stored json content safely
   */
  const parsePlanoConteudo = (conteudo) => {
    if (!conteudo) return null;
    if (typeof conteudo === 'object') return conteudo;
    try {
      return JSON.parse(conteudo);
    } catch {
      return null;
    }
  };

  /**
   * Exports or copies current plan text format
   */
  const handleCopyPlanText = (planoData) => {
    const data = parsePlanoConteudo(planoData?.conteudo || planoData);
    if (!data || !Array.isArray(data.plano_semanal)) return;

    let text = `📋 PLANO ALIMENTAR SEMANAL - ${paciente?.nome || 'PACIENTE'}\n`;
    text += `Gerado em: ${new Date().toLocaleDateString('pt-BR')}\n\n`;

    data.plano_semanal.forEach((diaObj) => {
      text += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
      text += `📅 ${diaObj.dia.toUpperCase()}\n`;
      text += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;

      REFEICOES_KEYS.forEach(({ key, label }) => {
        const options = diaObj.refeicoes?.[key] || [];
        if (options.length > 0) {
          text += `\n[${label}]\n`;
          options.forEach((opt, i) => {
            if (opt.trim()) {
              text += `  • Opção ${i + 1}: ${opt}\n`;
            }
          });
        }
      });
      text += `\n`;
    });

    navigator.clipboard.writeText(text);
    setCopiedNotification(true);
    setTimeout(() => setCopiedNotification(false), 2500);
  };

  const activeDia = currentPlano?.plano_semanal?.[activeDiaIndex] || {
    dia: DIAS_SEMANA[0],
    refeicoes: { cafe_da_manha: [], lanche_manha: [], almoco: [], lanche_tarde: [], jantar: [] },
  };

  return (
    <div className="planos-alimentares-wrapper">
      {/* Toast Alert Notification */}
      {toast && (
        <div className={`toast-notification toast-${toast.type}`}>
          <div className="toast-content">
            {toast.type === 'success' ? (
              <CheckCircle2 size={20} className="toast-icon" />
            ) : (
              <AlertCircle size={20} className="toast-icon" />
            )}
            <div className="toast-message">{toast.message}</div>
          </div>
          <div className="toast-actions">
            {toast.retryAction && (
              <button
                type="button"
                className="btn-toast-retry"
                onClick={toast.retryAction}
              >
                Tentar Novamente
              </button>
            )}
            {toast.onAction && (
              <button
                type="button"
                className="btn-toast-action"
                onClick={toast.onAction}
              >
                {toast.actionLabel}
              </button>
            )}
            <button
              type="button"
              className="toast-close"
              onClick={() => setToast(null)}
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Main Header with Actions */}
      <div className="planos-section-header">
        <div>
          <h3 className="section-subtitle">Planos Alimentares Semanais</h3>
          <p className="section-desc">
            Gere cardápios completos e diversificados com Inteligência Artificial ou estruture manualmente.
          </p>
        </div>

        {!isEditing && (
          <div className="planos-header-buttons">
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={handleIniciarPlanoManual}
              disabled={generating}
              id="btn-plano-manual"
            >
              <Plus size={16} />
              <span>Criar Manualmente</span>
            </button>

            <button
              type="button"
              className="btn-primary btn-gerar-plano-ia"
              onClick={handleGerarComIA}
              disabled={generating}
              id="btn-gerar-plano-ia"
            >
              {generating ? (
                <>
                  <div className="spinner-white" style={{ width: '18px', height: '18px' }} />
                  <span>Gerando com IA...</span>
                </>
              ) : (
                <>
                  <Sparkles size={18} />
                  <span>✨ Gerar Plano com IA</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Loading Overlay / Progress Card when AI is generating */}
      {generating && (
        <div className="ia-generating-card">
          <div className="ia-generating-icon-box">
            <Sparkles size={32} className="ia-pulse-icon" />
          </div>
          <div className="ia-generating-body">
            <h4 className="ia-generating-title">A Inteligência Artificial está preparando o cardápio</h4>
            <p className="ia-generating-status">{LOADING_MESSAGES[loadingMsgIndex]}</p>
            <div className="ia-progress-bar">
              <div className="ia-progress-fill" />
            </div>
            <span className="ia-generating-hint">
              Isso leva cerca de 10 a 15 segundos. O cardápio levará em conta todas as alergias e metas do paciente.
            </span>
          </div>
        </div>
      )}

      {/* =======================================================================
          MODO 1: EDITOR DE PLANO ALIMENTAR (Abas dos 7 dias da semana + 5 Refeições)
          ======================================================================= */}
      {isEditing && currentPlano && (
        <div className="plano-editor-container card-style">
          <div className="plano-editor-header">
            <div className="plano-editor-badge-box">
              <span className="badge-ia-status">
                <Edit3 size={15} />
                <span>Modo de Edição do Cardápio</span>
              </span>
              <span className="plano-patient-name">Paciente: <strong>{paciente?.nome}</strong></span>
            </div>

            <div className="plano-editor-top-actions">
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => {
                  if (window.confirm('Deseja descartar as alterações deste plano?')) {
                    setIsEditing(false);
                    setCurrentPlano(null);
                  }
                }}
              >
                <X size={15} />
                <span>Descartar</span>
              </button>

              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => handleCopyPlanText(currentPlano)}
                title="Copiar texto do cardápio"
              >
                <Copy size={15} />
                <span>{copiedNotification ? 'Copiado!' : 'Copiar Texto'}</span>
              </button>

              <button
                type="button"
                className="btn-primary btn-sm btn-save-plano"
                onClick={handleSavePlano}
                disabled={saving}
                id="btn-salvar-plano-alimentar"
              >
                {saving ? (
                  <>
                    <div className="spinner-white" style={{ width: '16px', height: '16px' }} />
                    <span>Salvando...</span>
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    <span>Salvar Plano Alimentar</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Abas dos Dias da Semana */}
          <div className="dias-tabs-bar">
            {DIAS_SEMANA.map((dia, idx) => {
              const isSelected = activeDiaIndex === idx;
              return (
                <button
                  key={dia}
                  type="button"
                  className={`dia-tab-btn ${isSelected ? 'active' : ''}`}
                  onClick={() => setActiveDiaIndex(idx)}
                >
                  <Calendar size={15} />
                  <span>{dia}</span>
                </button>
              );
            })}
          </div>

          {/* Conteúdo do Dia Ativo - Cards de Refeições */}
          <div className="refeicoes-cards-grid">
            {REFEICOES_KEYS.map(({ key, label, icon: MealIcon, time }) => {
              const options = activeDia.refeicoes?.[key] || [];

              return (
                <div key={key} className="refeicao-card">
                  <div className="refeicao-card-header">
                    <div className="refeicao-icon-title">
                      <div className="meal-icon-wrapper">
                        <MealIcon size={18} />
                      </div>
                      <div>
                        <h4 className="refeicao-title">{label}</h4>
                        <span className="refeicao-suggested-time">{time}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="btn-add-option"
                      onClick={() => handleAddOption(key)}
                      title="Adicionar mais uma opção nesta refeição"
                    >
                      <Plus size={14} />
                      <span>Adicionar Opção</span>
                    </button>
                  </div>

                  <div className="refeicao-options-list">
                    {options.map((optValue, optIdx) => (
                      <div key={optIdx} className="refeicao-option-row">
                        <span className="option-label-badge">Opção {optIdx + 1}</span>
                        <input
                          type="text"
                          className="form-input option-input"
                          placeholder={`Descreva a opção ${optIdx + 1} para ${label.toLowerCase()}...`}
                          value={optValue}
                          onChange={(e) => handleOptionChange(key, optIdx, e.target.value)}
                        />
                        {options.length > 1 && (
                          <button
                            type="button"
                            className="btn-remove-option"
                            onClick={() => handleRemoveOption(key, optIdx)}
                            title="Remover esta opção"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    ))}

                    {options.length === 0 && (
                      <div className="empty-meal-placeholder">
                        <p>Nenhuma opção cadastrada para esta refeição.</p>
                        <button
                          type="button"
                          className="btn-text-action"
                          onClick={() => handleAddOption(key)}
                        >
                          + Adicionar primeira opção
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Bar in Editor */}
          <div className="plano-editor-bottom-bar">
            <div className="dia-nav-buttons">
              <button
                type="button"
                className="btn-secondary btn-sm"
                disabled={activeDiaIndex === 0}
                onClick={() => setActiveDiaIndex((prev) => Math.max(0, prev - 1))}
              >
                ← Dia Anterior
              </button>
              <span className="current-dia-indicator">
                {activeDiaIndex + 1} de {DIAS_SEMANA.length} ({DIAS_SEMANA[activeDiaIndex]})
              </span>
              <button
                type="button"
                className="btn-secondary btn-sm"
                disabled={activeDiaIndex === DIAS_SEMANA.length - 1}
                onClick={() => setActiveDiaIndex((prev) => Math.min(DIAS_SEMANA.length - 1, prev + 1))}
              >
                Próximo Dia →
              </button>
            </div>

            <button
              type="button"
              className="btn-primary btn-save-plano"
              onClick={handleSavePlano}
              disabled={saving}
            >
              {saving ? (
                <>
                  <div className="spinner-white" style={{ width: '16px', height: '16px' }} />
                  <span>Salvando Plano...</span>
                </>
              ) : (
                <>
                  <Save size={18} />
                  <span>Salvar Plano Alimentar Completo</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* =======================================================================
          MODO 2: LISTA DE HISTÓRICO DE PLANOS SALVOS
          ======================================================================= */}
      {!isEditing && (
        <div className="planos-history-section">
          {loadingList ? (
            <div className="loading-state-box">
              <div className="spinner-green" />
              <span>Carregando histórico de planos...</span>
            </div>
          ) : planos.length === 0 ? (
            <div className="empty-state-box card-style">
              <Utensils size={44} color="var(--neutral-300)" />
              <p className="empty-state-title">Nenhum plano alimentar gerado ainda</p>
              <p className="empty-state-sub">
                Clique no botão <strong>"✨ Gerar Plano com IA"</strong> acima para criar um cardápio personalizado baseado nas metas e restrições de {paciente?.nome || 'deste paciente'}.
              </p>
              <div className="empty-state-actions">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleGerarComIA}
                  disabled={generating}
                >
                  <Sparkles size={16} />
                  <span>Gerar Primeiro Plano com IA</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="planos-grid">
              {planos.map((plano) => {
                const parsedContent = parsePlanoConteudo(plano.conteudo);
                const diasCount = parsedContent?.plano_semanal?.length || 7;

                return (
                  <div
                    key={plano.id}
                    className="plano-card-item card-style"
                    onClick={() => setViewingPlanoModal(plano)}
                  >
                    <div className="plano-card-top">
                      <div className="plano-icon-badge">
                        <FileText size={20} />
                      </div>
                      <div className="plano-card-info">
                        <h4 className="plano-card-title">Plano Alimentar Semanal</h4>
                        <span className="plano-card-date">
                          <Calendar size={13} />
                          <span>Gerado em {formatDate(plano.created_at)}</span>
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn-delete-plano-mini"
                        onClick={(e) => handleDeletePlano(plano.id, e)}
                        title="Excluir este plano"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <div className="plano-card-preview-tags">
                      <span className="preview-tag">{diasCount} Dias da semana</span>
                      <span className="preview-tag">5 Refeições / dia</span>
                      <span className="preview-tag tag-success">Completo</span>
                    </div>

                    <div className="plano-card-snippet">
                      {parsedContent?.plano_semanal?.[0]?.refeicoes?.almoco?.[0] ? (
                        <p>
                          <strong>Almoço sugerido:</strong> {parsedContent.plano_semanal[0].refeicoes.almoco[0]}
                        </p>
                      ) : (
                        <p>Clique para visualizar a estrutura detalhada de todas as refeições.</p>
                      )}
                    </div>

                    <div className="plano-card-footer">
                      <span className="btn-view-details">
                        <Eye size={15} />
                        <span>Ver Cardápio Completo</span>
                      </span>
                      <ChevronRight size={16} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =======================================================================
          MODAL DE VISUALIZAÇÃO COMPLETA DO PLANO SALVO
          ======================================================================= */}
      {viewingPlanoModal && (
        <PlanoVisualizadorModal
          plano={viewingPlanoModal}
          paciente={paciente}
          onClose={() => setViewingPlanoModal(null)}
          onEdit={(planoData) => {
            setCurrentPlano(planoData);
            setActiveDiaIndex(0);
            setIsEditing(true);
            setViewingPlanoModal(null);
          }}
          onCopy={() => handleCopyPlanText(viewingPlanoModal)}
          copied={copiedNotification}
        />
      )}
    </div>
  );
}

/**
 * Modal to view saved meal plan with tabs and printing support
 */
function PlanoVisualizadorModal({ plano, paciente, onClose, onEdit, onCopy, copied }) {
  const parsedData = useMemo(() => {
    if (!plano?.conteudo) return null;
    if (typeof plano.conteudo === 'object') return plano.conteudo;
    try {
      return JSON.parse(plano.conteudo);
    } catch {
      return null;
    }
  }, [plano]);

  const [activeTabDia, setActiveTabDia] = useState(0);

  const diasList = parsedData?.plano_semanal || [];
  const currentDia = diasList[activeTabDia] || diasList[0];

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content modal-extra-large" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-box">
            <div className="modal-icon-badge">
              <Utensils size={22} />
            </div>
            <div>
              <h2 className="modal-title">Plano Alimentar Semanal</h2>
              <p className="modal-subtitle">
                Paciente: <strong>{paciente?.nome}</strong> • Gerado em {formatDate(plano.created_at)}
              </p>
            </div>
          </div>

          <div className="modal-header-actions">
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={onCopy}
              title="Copiar texto formatado"
            >
              <Copy size={15} />
              <span>{copied ? 'Copiado!' : 'Copiar Texto'}</span>
            </button>

            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={handlePrint}
              title="Imprimir cardápio"
            >
              <Printer size={15} />
              <span>Imprimir</span>
            </button>

            {parsedData && (
              <button
                type="button"
                className="btn-primary btn-sm"
                onClick={() => onEdit(parsedData)}
              >
                <Edit3 size={15} />
                <span>Editar no Formulário</span>
              </button>
            )}

            <button
              type="button"
              className="modal-close-btn"
              onClick={onClose}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="modal-body-content modal-plano-view-body">
          {parsedData && Array.isArray(diasList) && diasList.length > 0 ? (
            <div className="plano-view-tabs-container">
              {/* Day selection tabs */}
              <div className="dias-tabs-bar view-tabs">
                {diasList.map((d, idx) => (
                  <button
                    key={d.dia || idx}
                    type="button"
                    className={`dia-tab-btn ${activeTabDia === idx ? 'active' : ''}`}
                    onClick={() => setActiveTabDia(idx)}
                  >
                    <Calendar size={14} />
                    <span>{d.dia}</span>
                  </button>
                ))}
              </div>

              {/* Day's Meal Options View */}
              {currentDia && (
                <div className="view-meals-grid">
                  {REFEICOES_KEYS.map(({ key, label, icon: MealIcon, time }) => {
                    const options = currentDia.refeicoes?.[key] || [];

                    return (
                      <div key={key} className="view-meal-card">
                        <div className="view-meal-header">
                          <div className="meal-icon-wrapper">
                            <MealIcon size={18} />
                          </div>
                          <div>
                            <h4 className="view-meal-title">{label}</h4>
                            <span className="view-meal-time">{time}</span>
                          </div>
                        </div>

                        <ul className="view-options-list">
                          {options.map((opt, oIdx) => (
                            <li key={oIdx} className="view-option-item">
                              <span className="view-option-num">{oIdx + 1}</span>
                              <span className="view-option-text">{opt}</span>
                            </li>
                          ))}
                          {options.length === 0 && (
                            <li className="view-option-empty">Nenhum alimento registrado</li>
                          )}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="raw-plano-fallback">
              <pre className="plano-pre-content">
                {typeof plano.conteudo === 'string'
                  ? plano.conteudo
                  : JSON.stringify(plano.conteudo, null, 2)}
              </pre>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
