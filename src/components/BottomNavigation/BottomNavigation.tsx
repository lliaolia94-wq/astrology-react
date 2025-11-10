import React from 'react';
import './BottomNavigation.css';

export interface NavigationItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  path: string;
}

export interface BottomNavigationProps {
  items: NavigationItem[];
  activeItemId: string;
  onItemClick: (itemId: string, path: string) => void;
}

export const BottomNavigation: React.FC<BottomNavigationProps> = ({
  items,
  activeItemId,
  onItemClick,
}) => {
  return (
    <nav className="bottom-navigation">
      {items.map((item) => {
        const isActive = item.id === activeItemId;
        return (
          <button
            key={item.id}
            className={`bottom-navigation__item ${
              isActive ? 'bottom-navigation__item--active' : ''
            }`}
            onClick={() => onItemClick(item.id, item.path)}
            aria-label={item.label}
          >
            <span className="bottom-navigation__icon">{item.icon}</span>
            <span className="bottom-navigation__label">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};

