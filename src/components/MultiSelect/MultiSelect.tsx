import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { Typography } from '../../design-system/components';
import './MultiSelect.css';

export interface MultiSelectProps {
  options: string[];
  selectedValues: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  label?: string;
}

export const MultiSelect: React.FC<MultiSelectProps> = ({
  options,
  selectedValues,
  onChange,
  placeholder = 'Выберите...',
  label,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleToggle = () => {
    setIsOpen(!isOpen);
  };

  const handleOptionClick = (option: string) => {
    if (selectedValues.includes(option)) {
      onChange(selectedValues.filter(v => v !== option));
    } else {
      onChange([...selectedValues, option]);
    }
  };

  const handleRemove = (value: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(selectedValues.filter(v => v !== value));
  };

  return (
    <div className="multi-select" ref={containerRef}>
      {label && (
        <Typography variant="body" className="multi-select__label" as="div">
          {label}
        </Typography>
      )}
      <div className="multi-select__container" onClick={handleToggle}>
        <div className="multi-select__selected">
          {selectedValues.length === 0 ? (
            <span className="multi-select__placeholder">{placeholder}</span>
          ) : (
            <div className="multi-select__tags">
              {selectedValues.map((value) => (
                <span key={value} className="multi-select__tag">
                  {value}
                  <button
                    type="button"
                    className="multi-select__tag-remove"
                    onClick={(e) => handleRemove(value, e)}
                    aria-label={`Удалить ${value}`}
                  >
                    <X size={14} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
        <ChevronDown 
          size={20} 
          className={`multi-select__arrow ${isOpen ? 'multi-select__arrow--open' : ''}`} 
        />
      </div>
      {isOpen && (
        <div className="multi-select__dropdown">
          {options.map((option) => (
            <div
              key={option}
              className={`multi-select__option ${
                selectedValues.includes(option) ? 'multi-select__option--selected' : ''
              }`}
              onClick={() => handleOptionClick(option)}
            >
              <input
                type="checkbox"
                checked={selectedValues.includes(option)}
                onChange={() => {}}
                className="multi-select__checkbox"
              />
              <span className="multi-select__option-text">{option}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

