/**
 * Utility functions for calculations and formatting in Miloca Nutri
 */

// Calculate age from birth date string (YYYY-MM-DD)
export function calculateAge(birthDateStr) {
  if (!birthDateStr) return null;
  const today = new Date();
  const birth = new Date(birthDateStr);
  if (isNaN(birth.getTime())) return null;

  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age >= 0 ? age : null;
}

// Calculate IMC from weight (kg) and height (cm)
export function calculateIMC(weightKg, heightCm) {
  if (!weightKg || !heightCm) return null;
  const w = parseFloat(weightKg);
  const h = parseFloat(heightCm) / 100; // to meters

  if (w <= 0 || h <= 0) return null;
  const imc = w / (h * h);
  if (isNaN(imc) || !isFinite(imc)) return null;

  let classification = '';
  let badgeColor = 'info';

  if (imc < 18.5) {
    classification = 'Abaixo do peso';
    badgeColor = 'warning';
  } else if (imc < 24.9) {
    classification = 'Peso normal / Adequado';
    badgeColor = 'success';
  } else if (imc < 29.9) {
    classification = 'Sobrepeso';
    badgeColor = 'warning';
  } else if (imc < 34.9) {
    classification = 'Obesidade Grau I';
    badgeColor = 'danger';
  } else if (imc < 39.9) {
    classification = 'Obesidade Grau II';
    badgeColor = 'danger';
  } else {
    classification = 'Obesidade Grau III';
    badgeColor = 'danger';
  }

  return {
    value: imc.toFixed(1),
    classification,
    badgeColor,
  };
}

// Format raw number/string into HH:MM (e.g. 6 -> "06:00", 630 -> "06:30", 23 -> "23:00", 2230 -> "22:30")
export function formatTimeInput(val) {
  if (!val) return '';
  const digits = String(val).replace(/\D/g, '');
  if (!digits) return '';

  if (digits.length === 1) {
    return `0${digits}:00`;
  }
  if (digits.length === 2) {
    const num = parseInt(digits, 10);
    if (num <= 24) {
      return `${num === 24 ? '00' : String(num).padStart(2, '0')}:00`;
    }
    return `0${digits[0]}:${digits[1]}0`;
  }
  if (digits.length === 3) {
    const h = digits.slice(0, 1).padStart(2, '0');
    const m = digits.slice(1, 3);
    return `${h}:${m}`;
  }
  if (digits.length >= 4) {
    const h = digits.slice(0, 2);
    const m = digits.slice(2, 4);
    return `${h}:${m}`;
  }
  return val;
}

// Format phone number to (99) 99999-9999 or (99) 9999-9999
export function formatPhone(val) {
  if (!val) return '';
  const digits = String(val).replace(/\D/g, '');
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
}

// Format date to Brazilian locale DD/MM/YYYY
export function formatDate(dateStr) {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) {
      const parts = String(dateStr).split('T')[0].split('-');
      if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
      return String(dateStr);
    }
    return d.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
  } catch {
    return String(dateStr);
  }
}

// Format date value to YYYY-MM-DD for HTML <input type="date">
export function formatDateForInput(dateVal) {
  if (!dateVal) return '';
  if (dateVal instanceof Date) {
    if (isNaN(dateVal.getTime())) return '';
    return dateVal.toISOString().split('T')[0];
  }
  const str = String(dateVal).trim();
  const ymdMatch = str.match(/^(\d{4}-\d{2}-\d{2})/);
  if (ymdMatch) return ymdMatch[1];

  const d = new Date(str);
  if (!isNaN(d.getTime())) {
    return d.toISOString().split('T')[0];
  }
  return '';
}


