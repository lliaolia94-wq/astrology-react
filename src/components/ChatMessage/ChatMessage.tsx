import React, { useState } from 'react';
import { useSwipeable } from 'react-swipeable';
import { Trash2 } from 'lucide-react';
import { Typography } from '../../design-system/components';
import './ChatMessage.css';

export interface ChatMessageProps {
  message: string;
  isUser: boolean;
  timestamp?: string;
  onDelete?: () => void;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({
  message,
  isUser,
  timestamp,
  onDelete,
}) => {
  const [swiped, setSwiped] = useState(false);

  const swipeHandlers = useSwipeable({
    onSwipedLeft: () => {
      if (isUser && onDelete) {
        setSwiped(true);
      }
    },
    onSwipedRight: () => {
      if (swiped) {
        setSwiped(false);
      }
    },
    onTap: () => {
      if (swiped && onDelete) {
        onDelete();
        setSwiped(false);
      }
    },
    trackMouse: true,
  });

  return (
    <div 
      className={`chat-message ${isUser ? 'chat-message--user' : 'chat-message--ai'} ${swiped ? 'chat-message--swiped' : ''}`}
      {...swipeHandlers}
    >
      {swiped && isUser && onDelete && (
        <div className="chat-message__delete">
          <Trash2 size={20} />
        </div>
      )}
      <div className="chat-message__bubble">
        <Typography variant="body" className="chat-message__text">
          {message}
        </Typography>
        {timestamp && (
          <Typography variant="caption" className="chat-message__timestamp">
            {timestamp}
          </Typography>
        )}
      </div>
    </div>
  );
};

