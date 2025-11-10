import React from 'react';
import { Typography } from '../../design-system/components';
import './ChatMessage.css';

export interface ChatMessageProps {
  message: string;
  isUser: boolean;
  timestamp?: string;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({
  message,
  isUser,
  timestamp,
}) => {
  return (
    <div className={`chat-message ${isUser ? 'chat-message--user' : 'chat-message--ai'}`}>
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

