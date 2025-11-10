import React, { useState, useRef, useEffect } from 'react';
import { 
  Bell, 
  Search, 
  Plus, 
  Send, 
  Calendar, 
  Briefcase, 
  Heart, 
  HeartPulse, 
  Sparkles,
  Hand
} from 'lucide-react';
import { Typography } from '../../design-system/components';
import { ChatMessage, EnergyDayBlock, Chip } from '../../components';
import { EnergyTheme } from '../../components/EnergyDayBlock';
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
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const energyThemes: EnergyTheme[] = [
    { name: 'Коммуникация', level: 75, color: '#3B82F6' },
    { name: 'Карьера', level: 60, color: '#10B981' },
    { name: 'Отношения', level: 85, color: '#EF4444' },
  ];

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

  const handleSendMessage = () => {
    if (!inputValue.trim()) return;

    const newMessage = {
      text: inputValue,
      isUser: true,
      timestamp: new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, newMessage]);
    setInputValue('');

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

  const handleEnergyDayTap = () => {
    // Переход к календарю
    console.log('Navigate to calendar');
  };

  return (
    <div className="chat-screen">
      {/* Верхний бар */}
      <header className="chat-screen__header">
        <div className="chat-screen__header-content">
          <div>
            <Typography variant="body" className="chat-screen__greeting" as="div">
              Привет, Пользователь! <Hand size={20} className="chat-screen__greeting-icon" />
            </Typography>
            <Typography variant="caption" className="chat-screen__status" as="div">
              Благоприятный день для коммуникации
            </Typography>
          </div>
          <button className="chat-screen__notifications" aria-label="Уведомления">
            <Bell size={20} />
          </button>
        </div>
      </header>

      {/* Блок энергии дня */}
      <EnergyDayBlock themes={energyThemes} onTap={handleEnergyDayTap} />

      {/* Горизонтальная лента быстрых шаблонов */}
      <div className="chat-screen__templates">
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

      {/* Пространство чата */}
      <div className="chat-screen__messages">
        {messages.map((message, index) => (
          <ChatMessage
            key={index}
            message={message.text}
            isUser={message.isUser}
            timestamp={message.timestamp}
          />
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Умное поле ввода */}
      <div className="chat-screen__input-container">
        <button className="chat-screen__input-button" aria-label="Поиск">
          <Search size={20} />
        </button>
        <input
          type="text"
          className="chat-screen__input"
          placeholder="Задайте вопрос астрологу..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
        />
        <button
          className="chat-screen__input-button"
          aria-label="Дополнительные функции"
          onClick={() => console.log('Additional menu')}
        >
          <Plus size={20} />
        </button>
        <button
          className="chat-screen__send-button"
          onClick={handleSendMessage}
          disabled={!inputValue.trim()}
          aria-label="Отправить"
        >
          <Send size={20} />
        </button>
      </div>
    </div>
  );
};

