import React from 'react';
import './Toggle.css';

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  className?: string;
}

export const Toggle: React.FC<ToggleProps> = ({
  checked,
  onChange,
  label,
  disabled = false,
  className = '',
}) => {
  const handleToggle = () => {
    if (!disabled) {
      onChange(!checked);
    }
  };

  return (
    <div className={`toggle ${className}`}>
      {label && (
        <label className="toggle__label" onClick={handleToggle}>
          {label}
        </label>
      )}
      <button
        type="button"
        className={`toggle__switch ${checked ? 'toggle__switch--checked' : ''} ${
          disabled ? 'toggle__switch--disabled' : ''
        }`}
        onClick={handleToggle}
        disabled={disabled}
        aria-checked={checked}
        role="switch"
      >
        <span className="toggle__slider" />
      </button>
    </div>
  );
};

