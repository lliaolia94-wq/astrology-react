import React, { useState, KeyboardEvent, useRef, useEffect } from 'react';
import { X } from 'lucide-react';
import { Typography } from '../../design-system/components';
import './TagsInput.css';

export interface TagsInputProps {
  tags: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
  label?: string;
}

export const TagsInput: React.FC<TagsInputProps> = ({
  tags,
  onChange,
  placeholder = 'Введите тег и нажмите Enter...',
  label,
}) => {
  const [inputValue, setInputValue] = useState('#');
  const inputRef = useRef<HTMLInputElement>(null);
  const prevInputValueRef = useRef('#');

  const prevTagsLengthRef = useRef(tags.length);

  useEffect(() => {
    // Когда добавляется новый тег, сбрасываем поле ввода на #
    if (tags.length > prevTagsLengthRef.current) {
      setInputValue('#');
      prevInputValueRef.current = '#';
      // Устанавливаем курсор после #
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.setSelectionRange(1, 1);
        }
      }, 0);
    }
    prevTagsLengthRef.current = tags.length;
  }, [tags.length]);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && inputValue.trim() && inputValue.trim() !== '#') {
      e.preventDefault();
      // Убираем все # из начала
      let tag = inputValue.trim().replace(/^#+\s*/, '').trim();
      if (tag) {
        // Разделяем по пробелам для множественного ввода
        const words = tag.split(/\s+/);
        const newTags: string[] = [];
        words.forEach(word => {
          if (word && !tags.includes(word) && !newTags.includes(word)) {
            newTags.push(word);
          }
        });
        if (newTags.length > 0) {
          onChange([...tags, ...newTags]);
          setInputValue('#');
          prevInputValueRef.current = '#';
        }
      }
    } else if (e.key === 'Backspace') {
      if (inputValue === '#' || (inputValue.length === 1 && inputValue === '#')) {
        // Если остался только #, не даем его удалить, но удаляем последний тег
        if (tags.length > 0) {
          e.preventDefault();
          onChange(tags.slice(0, -1));
        }
      }
    }
  };

  const handleRemove = (tagToRemove: string) => {
    onChange(tags.filter(tag => tag !== tagToRemove));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;
    const cursorPos = e.target.selectionStart || 0;
    
    // Если поле пустое или пользователь удалил # в начале, добавляем его
    if (value === '' || (!value.startsWith('#') && cursorPos === 0)) {
      if (value && !value.startsWith('#')) {
        value = '#' + value;
      } else if (value === '') {
        value = '#';
      }
    }
    
    // Автоматически добавляем # после каждого пробела, если после него нет #
    // Собираем новую строку по частям для корректной обработки
    let newValue = '';
    let addedCharsBeforeCursor = 0;
    
    for (let i = 0; i < value.length; i++) {
      const char = value[i];
      newValue += char;
      
      // Если это пробел и следующий символ не #, добавляем #
      if (char === ' ') {
        if (i + 1 >= value.length || value[i + 1] !== '#') {
          newValue += '#';
          // Если этот пробел был до позиции курсора, учитываем добавленный символ
          if (i < cursorPos) {
            addedCharsBeforeCursor++;
          }
        }
      }
    }
    
    value = newValue;
    
    // Обновляем позицию курсора с учетом добавленных символов
    if (addedCharsBeforeCursor > 0 && inputRef.current) {
      const newCursorPos = cursorPos + addedCharsBeforeCursor;
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.setSelectionRange(newCursorPos, newCursorPos);
        }
      }, 0);
    }
    
    prevInputValueRef.current = value;
    setInputValue(value);
  };

  const handleFocus = () => {
    // При фокусе, если поле содержит только #, устанавливаем курсор после #
    if (inputRef.current && inputValue === '#') {
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.setSelectionRange(1, 1);
        }
      }, 0);
    }
  };

  return (
    <div className="tags-input">
      {label && (
        <Typography variant="body" className="tags-input__label" as="div">
          {label}
        </Typography>
      )}
      <div className="tags-input__container">
        <div className="tags-input__tags">
          {tags.map((tag) => (
            <span key={tag} className="tags-input__tag">
              #{tag}
              <button
                type="button"
                className="tags-input__tag-remove"
                onClick={() => handleRemove(tag)}
                aria-label={`Удалить тег ${tag}`}
              >
                <X size={14} />
              </button>
            </span>
          ))}
          <input
            ref={inputRef}
            type="text"
            className="tags-input__input"
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onFocus={handleFocus}
            placeholder={tags.length === 0 && inputValue === '#' ? placeholder : ''}
          />
        </div>
      </div>
    </div>
  );
};

