import React from 'react';
import './Chip.css';

export interface ChipProps {
  label: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  variant?: 'default' | 'outlined' | 'filled';
  size?: 'sm' | 'md';
  className?: string;
}

export const Chip: React.FC<ChipProps> = ({
  label,
  icon,
  onClick,
  variant = 'default',
  size = 'md',
  className = '',
}) => {
  return (
    <button
      className={`chip chip--${variant} chip--${size} ${className}`}
      onClick={onClick}
      type="button"
    >
      {icon && <span className="chip__icon">{icon}</span>}
      <span className="chip__label">{label}</span>
    </button>
  );
};

