import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { Typography } from '../../design-system/components';
import './Select.css';

export interface SelectProps {
  options: string[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  searchable?: boolean;
}

export const Select: React.FC<SelectProps> = ({
  options,
  value,
  onChange,
  placeholder = 'Выберите...',
  label,
  searchable = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchQuery('');
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      if (searchable && inputRef.current) {
        inputRef.current.focus();
      }
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, searchable]);

  const handleToggle = () => {
    setIsOpen(!isOpen);
    if (!isOpen) {
      setSearchQuery('');
    }
  };

  const handleOptionClick = (option: string) => {
    onChange(option);
    setIsOpen(false);
    setSearchQuery('');
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
    setSearchQuery('');
  };

  const filteredOptions = searchable && searchQuery
    ? options.filter(option =>
        option.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : options;

  const selectedOption = options.find(opt => opt === value);

  return (
    <div className="select" ref={containerRef}>
      {label && (
        <Typography variant="body" className="select__label" as="div">
          {label}
        </Typography>
      )}
      <div className="select__container" onClick={handleToggle}>
        <div className="select__selected">
          {!value ? (
            <span className="select__placeholder">{placeholder}</span>
          ) : (
            <span className="select__value">{selectedOption}</span>
          )}
        </div>
        <div className="select__actions">
          {value && (
            <button
              type="button"
              className="select__clear"
              onClick={handleClear}
              aria-label="Очистить"
            >
              <X size={16} />
            </button>
          )}
          <ChevronDown 
            size={20} 
            className={`select__arrow ${isOpen ? 'select__arrow--open' : ''}`} 
          />
        </div>
      </div>
      {isOpen && (
        <div className="select__dropdown">
          {searchable && (
            <div className="select__search">
              <input
                ref={inputRef}
                type="text"
                className="select__search-input"
                placeholder="Поиск..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          )}
          <div className="select__options">
            {filteredOptions.length === 0 ? (
              <div className="select__no-results">
                <Typography variant="bodySmall" as="div">
                  Ничего не найдено
                </Typography>
              </div>
            ) : (
              filteredOptions.map((option) => (
                <div
                  key={option}
                  className={`select__option ${
                    value === option ? 'select__option--selected' : ''
                  }`}
                  onClick={() => handleOptionClick(option)}
                >
                  <span className="select__option-text">{option}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

