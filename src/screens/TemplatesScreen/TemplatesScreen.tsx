import React, { useState } from 'react';
import { useSwipeable } from 'react-swipeable';
import { Calendar, Briefcase, Heart, Sparkles, HeartPulse, Users, Search, Star } from 'lucide-react';
import { Typography } from '../../design-system/components';
import { Chip } from '../../components';
import './TemplatesScreen.css';

interface Template {
  id: string;
  title: string;
  description: string;
  category: string;
  icon: React.ReactNode;
  isFavorite: boolean;
}

export const TemplatesScreen: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const categories = ['Все', 'Ежедневные', 'Карьера', 'Отношения', 'Анализ'];

  const templates: Template[] = [
    {
      id: '1',
      title: 'Мой день',
      description: 'Общий обзор дня с рекомендациями',
      category: 'Ежедневные',
      icon: <Calendar size={22} />,
      isFavorite: true,
    },
    {
      id: '2',
      title: 'Карьерный рост',
      description: 'Анализ перспектив в карьере',
      category: 'Карьера',
      icon: <Briefcase size={22} />,
      isFavorite: false,
    },
    {
      id: '3',
      title: 'Отношения',
      description: 'Астрологический анализ отношений',
      category: 'Отношения',
      icon: <Heart size={22} />,
      isFavorite: true,
    },
    {
      id: '4',
      title: 'Натальная карта',
      description: 'Подробный анализ натальной карты',
      category: 'Анализ',
      icon: <Sparkles size={22} />,
      isFavorite: false,
    },
    {
      id: '5',
      title: 'Здоровье',
      description: 'Рекомендации по здоровью',
      category: 'Ежедневные',
      icon: <HeartPulse size={22} />,
      isFavorite: false,
    },
    {
      id: '6',
      title: 'Синастрия',
      description: 'Совместимость с партнером',
      category: 'Отношения',
      icon: <Users size={22} />,
      isFavorite: false,
    },
  ];

  const filteredTemplates = templates.filter((template) => {
    const matchesSearch = template.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = !selectedCategory || selectedCategory === 'Все' || template.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleTemplateClick = (template: Template) => {
    console.log('Template clicked:', template);
    // Переход в чат с предзаполненным запросом
  };

  const handleTemplateToggleFavorite = (templateId: string) => {
    // Переключение избранного для шаблона
    console.log('Toggle favorite:', templateId);
  };

  const handleSwipeLeft = (templateId: string) => {
    // При свайпе влево переключаем избранное
    handleTemplateToggleFavorite(templateId);
  };

  return (
    <div className="templates-screen">
      <header className="templates-screen__header">
        <Typography variant="h3" className="templates-screen__title">
          Шаблоны
        </Typography>
      </header>

      {/* Поиск */}
      <div className="templates-screen__search">
        <input
          type="text"
          className="templates-screen__search-input"
          placeholder="Поиск шаблонов..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <Search size={20} className="templates-screen__search-icon" />
      </div>

      {/* Категории */}
      <div className="templates-screen__categories">
        {categories.map((category) => (
          <Chip
            key={category}
            label={category}
            onClick={() => setSelectedCategory(category === 'Все' ? null : category)}
            variant={selectedCategory === category || (category === 'Все' && !selectedCategory) ? 'filled' : 'default'}
          />
        ))}
      </div>

      {/* Список шаблонов */}
      <div className="templates-screen__list">
        {filteredTemplates.map((template) => {
          const swipeHandlers = useSwipeable({
            onSwipedLeft: () => handleSwipeLeft(template.id),
            trackMouse: true,
          });

          return (
          <div
            key={template.id}
            className="templates-screen__template"
            onClick={() => handleTemplateClick(template)}
            {...swipeHandlers}
          >
            <div className="templates-screen__template-icon">{template.icon}</div>
            <div className="templates-screen__template-content">
              <Typography variant="body" className="templates-screen__template-title" as="div">
                {template.title}
              </Typography>
              <Typography variant="caption" className="templates-screen__template-description" as="div">
                {template.description}
              </Typography>
              <Typography variant="caption" className="templates-screen__template-category" as="div">
                {template.category}
              </Typography>
            </div>
            {template.isFavorite && (
              <Star size={20} className="templates-screen__template-favorite" fill="currentColor" />
            )}
          </div>
          );
        })}
      </div>

      {filteredTemplates.length === 0 && (
        <div className="templates-screen__empty">
          <Typography variant="body" className="templates-screen__empty-text">
            Шаблоны не найдены
          </Typography>
        </div>
      )}
    </div>
  );
};

