import React, { useState } from 'react';
import { useSwipeable } from 'react-swipeable';
import { Trash2 } from 'lucide-react';
import { Typography } from '../../design-system/components';
import { ContextEntry } from '../../types';
import './ContextModal.css';

export interface ContextModalProps {
  contextEntries: ContextEntry[];
  onDelete?: (id: string) => void;
  onEdit?: (entry: ContextEntry) => void;
}

const formatDateTime = (date: string, time: string): string => {
  // Форматируем дату и время вместе
  // Убеждаемся, что дата в правильном формате YYYY-MM-DD
  try {
    const dateObj = new Date(`${date}T${time}:00`);
    if (isNaN(dateObj.getTime())) {
      // Если дата невалидна, возвращаем исходные значения
      return `${date} ${time}`;
    }
    const formattedDate = dateObj.toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    return `${formattedDate} ${time}`;
  } catch (error) {
    // В случае ошибки возвращаем исходные значения
    return `${date} ${time}`;
  }
};

const truncateText = (text: string, maxLength: number = 20): string => {
  if (text.length <= maxLength) {
    return text;
  }
  return text.substring(0, maxLength).trim() + '...';
};

export const ContextModal: React.FC<ContextModalProps> = ({ contextEntries, onDelete, onEdit }) => {
  const [swipedId, setSwipedId] = useState<string | null>(null);

  // Сортируем записи по дате создания (новые сверху)
  const sortedEntries = [...contextEntries].sort((a, b) => {
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  if (sortedEntries.length === 0) {
    return (
      <div className="context-modal__empty">
        <Typography variant="body" className="context-modal__empty-text" as="div">
          Нет контекстных записей
        </Typography>
      </div>
    );
  }

  return (
    <div className="context-modal">
      <div className="context-modal__list">
        {sortedEntries.map((entry) => {
          const swipeHandlers = useSwipeable({
            onSwipedLeft: () => {
              if (onDelete) {
                setSwipedId(entry.id);
              }
            },
            onSwipedRight: () => {
              if (swipedId === entry.id) {
                setSwipedId(null);
              }
            },
            onTap: () => {
              // Если запись свайпнута, удаляем при тапе
              if (swipedId === entry.id && onDelete) {
                onDelete(entry.id);
                setSwipedId(null);
              } 
              // Если запись не свайпнута, открываем на редактирование (для touch устройств)
              else if (swipedId !== entry.id && onEdit) {
                onEdit(entry);
              }
            },
            trackMouse: true,
            preventScrollOnSwipe: true,
            touchEventOptions: { passive: false },
          });

          const handleItemClick = (e: React.MouseEvent) => {
            // Не открываем запись, если был свайп для удаления
            if (swipedId === entry.id) {
              return;
            }
            // Открываем запись на редактирование (для мыши)
            if (onEdit) {
              onEdit(entry);
            }
          };

          return (
          <div 
            key={entry.id} 
            className={`context-modal__item ${swipedId === entry.id ? 'context-modal__item--swiped' : ''}`}
            {...swipeHandlers}
            onClick={handleItemClick}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && swipedId !== entry.id && onEdit) {
                e.preventDefault();
                onEdit(entry);
              }
            }}
          >
            <div className="context-modal__item-header">
              <Typography variant="caption" className="context-modal__item-date" as="div">
                {formatDateTime(entry.date, entry.time)}
              </Typography>
            </div>
            <Typography variant="body" className="context-modal__item-text" as="div">
              {truncateText(entry.text, 20)}
            </Typography>
            {(entry.tags.length > 0 || entry.influences.length > 0 || entry.emotionalBackground.length > 0) && (
              <div className="context-modal__item-meta">
                {entry.tags.length > 0 && (
                  <div className="context-modal__item-tags">
                    {entry.tags.slice(0, 3).map((tag) => (
                      <span key={tag} className="context-modal__tag">#{tag}</span>
                    ))}
                    {entry.tags.length > 3 && (
                      <span className="context-modal__tag-more">+{entry.tags.length - 3}</span>
                    )}
                  </div>
                )}
              </div>
            )}
            {swipedId === entry.id && onDelete && (
              <div className="context-modal__delete">
                <Trash2 size={20} />
              </div>
            )}
          </div>
          );
        })}
      </div>
    </div>
  );
};

