import React, { useState } from 'react';
import { X, Calendar, Scale, Activity, FileText, CheckCircle2, AlertCircle } from 'lucide-react';
import { createConsulta } from '../lib/neon';

export default function NovaConsultaModal({ pacienteId, isOpen, onClose, onConsultaCreated }) {
  const getTodayString = () => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const [formData, setFormData] = useState({
    data_consulta: getTodayString(),
    peso: '',
    cintura: '',
    quadril: '',
    percentual_gordura: '',
    observacoes: '',
    proximo_retorno: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.data_consulta) {
      setError('A data da consulta é obrigatória.');
      return;
    }
    if (!formData.peso || parseFloat(formData.peso) <= 0) {
      setError('Por favor, informe o peso registrado na consulta.');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const nova = await createConsulta({
        paciente_id: pacienteId,
        data_consulta: formData.data_consulta,
        peso: formData.peso,
        cintura: formData.cintura,
        quadril: formData.quadril,
        percentual_gordura: formData.percentual_gordura,
        observacoes: formData.observacoes,
        proximo_retorno: formData.proximo_retorno,
      });

      if (onConsultaCreated) {
        onConsultaCreated(nova);
      }
      onClose();
    } catch (err) {
      console.error('Error creating consulta:', err);
      setError('Não foi possível salvar a consulta no banco de dados.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div className="modal-title-box">
            <div className="modal-icon-badge">
              <Calendar size={20} />
            </div>
            <div>
              <h2 className="modal-title">Nova Consulta</h2>
              <p className="modal-subtitle">Registre as medições e observações do atendimento de hoje.</p>
            </div>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            title="Fechar"
          >
            <X size={20} />
          </button>
        </div>

        {error && (
          <div className="alert-error" style={{ margin: '16px 24px 0 24px' }}>
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="modal-body-form">
          <div className="form-grid-2">
            {/* Data da consulta */}
            <div className="form-group">
              <label className="form-label" htmlFor="data_consulta">
                Data da Consulta <span className="req">*</span>
              </label>
              <div className="input-with-icon">
                <Calendar size={18} className="input-icon" />
                <input
                  type="date"
                  id="data_consulta"
                  name="data_consulta"
                  className="form-input"
                  value={formData.data_consulta}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            {/* Peso */}
            <div className="form-group">
              <label className="form-label" htmlFor="peso">
                Peso Atual <span className="req">*</span>
              </label>
              <div className="input-suffix-wrapper">
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  max="500"
                  id="peso"
                  name="peso"
                  className="form-input"
                  placeholder="Ex: 68.5"
                  value={formData.peso}
                  onChange={handleChange}
                  required
                />
                <span className="input-suffix">kg</span>
              </div>
            </div>
          </div>

          <div className="form-grid-3">
            {/* Cintura */}
            <div className="form-group">
              <label className="form-label" htmlFor="cintura">
                Cintura
              </label>
              <div className="input-suffix-wrapper">
                <input
                  type="number"
                  step="0.1"
                  min="10"
                  max="300"
                  id="cintura"
                  name="cintura"
                  className="form-input"
                  placeholder="Ex: 75.0"
                  value={formData.cintura}
                  onChange={handleChange}
                />
                <span className="input-suffix">cm</span>
              </div>
            </div>

            {/* Quadril */}
            <div className="form-group">
              <label className="form-label" htmlFor="quadril">
                Quadril
              </label>
              <div className="input-suffix-wrapper">
                <input
                  type="number"
                  step="0.1"
                  min="10"
                  max="300"
                  id="quadril"
                  name="quadril"
                  className="form-input"
                  placeholder="Ex: 98.0"
                  value={formData.quadril}
                  onChange={handleChange}
                />
                <span className="input-suffix">cm</span>
              </div>
            </div>

            {/* % de Gordura */}
            <div className="form-group">
              <label className="form-label" htmlFor="percentual_gordura">
                % de Gordura
              </label>
              <div className="input-suffix-wrapper">
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  max="90"
                  id="percentual_gordura"
                  name="percentual_gordura"
                  className="form-input"
                  placeholder="Ex: 22.4"
                  value={formData.percentual_gordura}
                  onChange={handleChange}
                />
                <span className="input-suffix">%</span>
              </div>
            </div>
          </div>

          <div className="form-grid-2">
            {/* Próximo retorno */}
            <div className="form-group">
              <label className="form-label" htmlFor="proximo_retorno">
                Próximo Retorno
              </label>
              <div className="input-with-icon">
                <Calendar size={18} className="input-icon" />
                <input
                  type="date"
                  id="proximo_retorno"
                  name="proximo_retorno"
                  className="form-input"
                  value={formData.proximo_retorno}
                  onChange={handleChange}
                />
              </div>
            </div>
          </div>

          {/* Observações */}
          <div className="form-group">
            <label className="form-label" htmlFor="observacoes">
              Observações da Consulta
            </label>
            <textarea
              id="observacoes"
              name="observacoes"
              className="form-textarea"
              rows={3}
              placeholder="Ex: Paciente relatou melhora na disposição, aumento do consumo de água e boa adesão à rotina."
              value={formData.observacoes}
              onChange={handleChange}
            ></textarea>
          </div>

          {/* Modal Footer */}
          <div className="modal-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={loading}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={loading}
              id="btn-save-consulta"
            >
              {loading ? (
                <>
                  <div className="spinner-white" style={{ width: '16px', height: '16px' }}></div>
                  <span>Salvando...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={18} />
                  <span>Salvar Consulta</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
