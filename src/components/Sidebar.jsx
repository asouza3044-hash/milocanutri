import React from 'react';
import { Leaf, LayoutDashboard, Users, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Sidebar({ currentTab, onSelectTab }) {
  const { user, logout } = useAuth();

  const getInitials = (name) => {
    if (!name || typeof name !== 'string') return 'N';
    return name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase() || 'N';
  };

  return (
    <aside className="sidebar">
      {/* Sidebar Header with Logo */}
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="logo-icon-wrapper sidebar-logo-icon">
            <Leaf size={22} strokeWidth={2.5} />
          </div>
          <span className="sidebar-logo-text">Miloca nutri</span>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="sidebar-nav">
        <div className="nav-section-title">Menu Principal</div>
        
        <button
          type="button"
          className={`sidebar-nav-item ${currentTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => onSelectTab('dashboard')}
          id="nav-dashboard"
        >
          <LayoutDashboard size={20} className="nav-icon" />
          <span>Dashboard</span>
        </button>

        <button
          type="button"
          className={`sidebar-nav-item ${currentTab === 'pacientes' ? 'active' : ''}`}
          onClick={() => onSelectTab('pacientes')}
          id="nav-pacientes"
        >
          <Users size={20} className="nav-icon" />
          <span>Pacientes</span>
        </button>
      </nav>

      {/* User Profile & Logout at Bottom */}
      <div className="sidebar-footer">
        <div className="sidebar-user-card">
          <div className="sidebar-avatar">{getInitials(user?.name)}</div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user?.name || 'Nutricionista'}</div>
            <div className="sidebar-user-email">{user?.email}</div>
          </div>
        </div>

        <button
          onClick={logout}
          className="sidebar-logout-btn"
          id="btn-sidebar-logout"
          title="Sair do sistema"
        >
          <LogOut size={18} />
          <span>Sair da conta</span>
        </button>
      </div>
    </aside>
  );
}
