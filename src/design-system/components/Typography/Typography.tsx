import React from 'react';
import { typography } from '../../theme';
import './Typography.css';

export type TypographyVariant = keyof typeof typography.styles;
export type TypographyTag = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'span' | 'div';

export interface TypographyProps {
  variant?: TypographyVariant;
  as?: TypographyTag;
  color?: string;
  className?: string;
  children: React.ReactNode;
}

export const Typography: React.FC<TypographyProps> = ({
  variant = 'body',
  as,
  color,
  className = '',
  children,
}) => {
  const Component = as || getDefaultTag(variant);
  const style = {
    color: color || undefined,
  };

  return (
    <Component
      className={`typography typography--${variant} ${className}`}
      style={style}
    >
      {children}
    </Component>
  );
};

function getDefaultTag(variant: TypographyVariant): TypographyTag {
  const tagMap: Record<TypographyVariant, TypographyTag> = {
    h1: 'h1',
    h2: 'h2',
    h3: 'h3',
    h4: 'h4',
    body: 'p',
    bodySmall: 'p',
    caption: 'span',
    button: 'span',
  };
  return tagMap[variant] || 'p';
}

