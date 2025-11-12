import React, { useState, useRef, useEffect } from 'react';
import { 
  Plus, 
  Send, 
  Calendar, 
  Briefcase, 
  Heart, 
  HeartPulse, 
  Sparkles
} from 'lucide-react';
import { ChatMessage, Chip } from '../../components';
import './ChatScreen.css';

export const ChatScreen: React.FC = () => {
  const [messages, setMessages] = useState<Array<{ text: string; isUser: boolean; timestamp: string }>>([
    {
      text: 'Привет! Я твой астрологический помощник. Чем могу помочь?',
      isUser: false,
      timestamp: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [isTemplatesExpanded, setIsTemplatesExpanded] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);


  const quickTemplates = [
    { id: 'day', label: 'Мой день', icon: <Calendar size={18} /> },
    { id: 'career', label: 'Карьера', icon: <Briefcase size={18} /> },
    { id: 'relationships', label: 'Отношения', icon: <Heart size={18} /> },
    { id: 'health', label: 'Здоровье', icon: <HeartPulse size={18} /> },
    { id: 'natal', label: 'Натальная карта', icon: <Sparkles size={18} /> },
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Автоматическое изменение размера textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const scrollHeight = textareaRef.current.scrollHeight;
      const maxHeight = window.innerHeight * 0.5; // Максимум половина экрана
      textareaRef.current.style.height = `${Math.min(scrollHeight, maxHeight)}px`;
    }
  }, [inputValue]);

  const handleSendMessage = () => {
    if (!inputValue.trim()) return;

    const newMessage = {
      text: inputValue,
      isUser: true,
      timestamp: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, newMessage]);
    setInputValue('');
    
    // Сброс высоты textarea
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    // Имитация ответа ИИ
    setTimeout(() => {
      const aiResponse = {
        text: 'Спасибо за ваш вопрос. Я анализирую астрологическую ситуацию и подготовлю подробный ответ.',
        isUser: false,
        timestamp: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, aiResponse]);
    }, 1000);
  };

  const handleTemplateClick = (templateId: string) => {
    const templateMessages: Record<string, string> = {
      day: 'Расскажи про мой день',
      career: 'Что сегодня важного в карьере?',
      relationships: 'Как сложатся отношения сегодня?',
      health: 'На что обратить внимание в здоровье?',
      natal: 'Покажи мою натальную карту',
    };

    setInputValue(templateMessages[templateId] || '');
  };

  // Предотвращаем распространение свайпа от области шаблонов
  const templatesRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number>(0);
  const touchStartY = useRef<number>(0);

  const handleTemplatesTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTemplatesTouchMove = (e: React.TouchEvent) => {
    if (!templatesRef.current) return;
    
    const touchCurrentX = e.touches[0].clientX;
    const touchCurrentY = e.touches[0].clientY;
    const deltaX = Math.abs(touchCurrentX - touchStartX.current);
    const deltaY = Math.abs(touchCurrentY - touchStartY.current);

    // Если это горизонтальный свайп, предотвращаем распространение
    if (deltaX > deltaY && deltaX > 5) {
      e.stopPropagation();
    }
  };

  const handleTemplatesTouchEnd = (e: React.TouchEvent) => {
    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;
    const deltaX = Math.abs(touchEndX - touchStartX.current);
    const deltaY = Math.abs(touchEndY - touchStartY.current);

    // Если это горизонтальный свайп, предотвращаем распространение
    if (deltaX > deltaY && deltaX > 5) {
      e.stopPropagation();
    }
  };


  return (
    <div className={`chat-screen ${isTemplatesExpanded ? 'chat-screen--templates-expanded' : ''}`}>
      {/* Пространство чата */}
      <div className="chat-screen__messages">
        {messages.map((message, index) => (
          <ChatMessage
            key={index}
            message={message.text}
            isUser={message.isUser}
            timestamp={message.timestamp}
            onDelete={message.isUser ? () => {
              setMessages((prev) => prev.filter((_, i) => i !== index));
            } : undefined}
          />
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Умное поле ввода */}
      <div className={`chat-screen__input-container ${isInputFocused || inputValue ? 'chat-screen__input-container--expanded' : ''}`}>
        <textarea
          ref={textareaRef}
          className="chat-screen__input"
          placeholder="Задайте вопрос астрологу..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onFocus={() => setIsInputFocused(true)}
          onBlur={() => setIsInputFocused(false)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSendMessage();
            }
          }}
          rows={1}
        />
        {(!isInputFocused && !inputValue) && (
          <button
            className="chat-screen__input-button"
            aria-label="Дополнительные функции"
            onClick={() => setIsTemplatesExpanded(!isTemplatesExpanded)}
          >
            <Plus size={20} />
          </button>
        )}
        <button
          className="chat-screen__send-button"
          onClick={handleSendMessage}
          disabled={!inputValue.trim()}
          aria-label="Отправить"
        >
          <Send size={20} />
        </button>
      </div>

      {/* Горизонтальная лента быстрых шаблонов */}
      <div 
        className={`chat-screen__templates ${isTemplatesExpanded ? 'chat-screen__templates--expanded' : 'chat-screen__templates--collapsed'}`}
        ref={templatesRef}
        onTouchStart={handleTemplatesTouchStart}
        onTouchMove={handleTemplatesTouchMove}
        onTouchEnd={handleTemplatesTouchEnd}
      >
        <div className="chat-screen__templates-scroll">
          {quickTemplates.map((template) => (
            <Chip
              key={template.id}
              label={template.label}
              icon={template.icon}
              onClick={() => handleTemplateClick(template.id)}
              variant="outlined"
            />
          ))}
        </div>
      </div>
    </div>
  );
};

