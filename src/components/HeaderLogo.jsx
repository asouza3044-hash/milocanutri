import React from 'react';
import { Leaf } from 'lucide-react';

export default function HeaderLogo({ subtitle }) {
  return (
    <div className="auth-header">
      <div className="logo-badge">
        <div className="logo-icon-wrapper">
          <Leaf size={24} strokeWidth={2.5} />
        </div>
        <span className="logo-text">Miloca Nutri</span>
      </div>
      {subtitle && <p className="auth-subtitle">{subtitle}</p>}
    </div>
  );
}
