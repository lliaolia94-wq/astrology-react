import React from 'react';
import { Typography } from '../Typography';
import './Button.css';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'text';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  isLoading?: boolean;
  children: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  isLoading = false,
  disabled,
  className = '',
  children,
  ...props
}) => {
  const isDisabled = disabled || isLoading;

  return (
    <button
      className={`button button--${variant} button--${size} ${
        fullWidth ? 'button--fullWidth' : ''
      } ${isLoading ? 'button--loading' : ''} ${className}`}
      disabled={isDisabled}
      {...props}
    >
      {isLoading && <span className="button__spinner" />}
      <Typography variant="button" className="button__text">
        {children}
      </Typography>
    </button>
  );
};

