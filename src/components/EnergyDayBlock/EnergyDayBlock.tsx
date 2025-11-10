import React from 'react';
import { Typography } from '../../design-system/components';
import './EnergyDayBlock.css';

export interface EnergyTheme {
  name: string;
  level: number; // 0-100
  color: string;
}

export interface EnergyDayBlockProps {
  themes: EnergyTheme[];
  onTap?: () => void;
}

export const EnergyDayBlock: React.FC<EnergyDayBlockProps> = ({
  themes,
  onTap,
}) => {
  return (
    <div className="energy-day-block" onClick={onTap}>
      <Typography variant="body" className="energy-day-block__title" as="div">
        Энергия дня
      </Typography>
      <div className="energy-day-block__themes">
        {themes.map((theme, index) => (
          <div key={index} className="energy-day-block__theme">
            <div className="energy-day-block__theme-header">
              <Typography variant="body" className="energy-day-block__theme-name" as="div">
                {theme.name}
              </Typography>
              <Typography variant="caption" className="energy-day-block__theme-level" as="div">
                {theme.level}%
              </Typography>
            </div>
            <div className="energy-day-block__bar">
              <div
                className="energy-day-block__bar-fill"
                style={{
                  width: `${theme.level}%`,
                  backgroundColor: theme.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

