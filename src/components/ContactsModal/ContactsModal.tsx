import React, { useState } from 'react';
import { useSwipeable } from 'react-swipeable';
import { Trash2 } from 'lucide-react';
import { Typography } from '../../design-system/components';
import { Contact } from '../../types';
import './ContactsModal.css';

export interface ContactsModalProps {
  contacts: Contact[];
  onDelete?: (id: string) => void;
}

export const ContactsModal: React.FC<ContactsModalProps> = ({ contacts, onDelete }) => {
  const [swipedId, setSwipedId] = useState<string | null>(null);

  if (contacts.length === 0) {
    return (
      <div className="contacts-modal__empty">
        <Typography variant="body" className="contacts-modal__empty-text" as="div">
          Нет контактов
        </Typography>
      </div>
    );
  }

  return (
    <div className="contacts-modal">
      <div className="contacts-modal__list">
        {contacts.map((contact) => {
          const swipeHandlers = useSwipeable({
            onSwipedLeft: () => {
              if (onDelete) {
                setSwipedId(contact.id);
              }
            },
            onSwipedRight: () => {
              if (swipedId === contact.id) {
                setSwipedId(null);
              }
            },
            onTap: () => {
              if (swipedId === contact.id && onDelete) {
                onDelete(contact.id);
                setSwipedId(null);
              }
            },
            trackMouse: true,
          });

          return (
            <div 
              key={contact.id} 
              className={`contacts-modal__item ${swipedId === contact.id ? 'contacts-modal__item--swiped' : ''}`}
              {...swipeHandlers}
            >
              <Typography variant="body" className="contacts-modal__item-text" as="div">
                {contact.name} - {contact.relationshipType}
              </Typography>
              {swipedId === contact.id && onDelete && (
                <div className="contacts-modal__delete">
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

