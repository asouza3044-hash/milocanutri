import React, { useState } from 'react';
import { User, Mail, Lock, AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import HeaderLogo from '../components/HeaderLogo';

export default function RegisterPage({ onNavigateLogin }) {
  const { register } = useAuth();

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validation rules
    if (!nome.trim()) {
      setError('Por favor, informe seu nome completo.');
      return;
    }
    if (!email.trim()) {
      setError('Por favor, informe seu e-mail.');
      return;
    }
    if (password.length < 8) {
      setError('A senha deve ter no mínimo 8 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setError('As senhas não coincidem. Digite novamente.');
      return;
    }

    try {
      setLoading(true);
      await register(nome.trim(), email.trim(), password);
    } catch (err) {
      setError(err.message || 'Falha ao criar conta. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <HeaderLogo subtitle="Crie sua conta no Miloca Nutri" />

        <h2 className="auth-title" style={{ textAlign: 'center', marginBottom: '24px' }}>
          Cadastro de Nutricionista
        </h2>

        {error && (
          <div className="alert-error">
            <AlertCircle size={18} style={{ shrink: 0, marginTop: '2px' }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="nome">
              Nome completo
            </label>
            <div className="input-wrapper">
              <input
                id="nome"
                type="text"
                className="form-input"
                placeholder="Dra. Mariana Silva"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                disabled={loading}
                autoComplete="name"
              />
              <User className="input-icon" size={18} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-email">
              E-mail profissional
            </label>
            <div className="input-wrapper">
              <input
                id="reg-email"
                type="email"
                className="form-input"
                placeholder="mariana@nutri.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                autoComplete="email"
              />
              <Mail className="input-icon" size={18} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-password">
              Senha (mínimo 8 caracteres)
            </label>
            <div className="input-wrapper">
              <input
                id="reg-password"
                type="password"
                className="form-input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                autoComplete="new-password"
              />
              <Lock className="input-icon" size={18} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="confirmPassword">
              Confirmar senha
            </label>
            <div className="input-wrapper">
              <input
                id="confirmPassword"
                type="password"
                className="form-input"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={loading}
                autoComplete="new-password"
              />
              <Lock className="input-icon" size={18} />
            </div>
          </div>

          <button type="submit" className="btn-primary" disabled={loading} id="btn-register">
            {loading ? (
              <>
                <div className="spinner"></div>
                Criando conta...
              </>
            ) : (
              <>
                Criar conta
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        <div className="auth-footer">
          Já tem conta?
          <button
            type="button"
            className="auth-link"
            onClick={onNavigateLogin}
            id="link-login"
          >
            Faça login
          </button>
        </div>
      </div>
    </div>
  );
}
