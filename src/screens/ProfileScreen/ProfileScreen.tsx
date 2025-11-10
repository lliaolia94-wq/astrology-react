import React, { useState } from 'react';
import { User, Notebook, Star, Users, Settings, ChevronRight, ChevronDown, Check, MapPin, Clock } from 'lucide-react';
import { Typography, Button } from '../../design-system/components';
import { Modal } from '../../components';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { UserProfile, Location } from '../../types';
import './ProfileScreen.css';

const defaultProfile: UserProfile = {
  username: 'Пользователь',
  placeOfBirth: {
    city: 'Москва',
    country: 'Россия',
    longitude: 37.6173,
    latitude: 55.7558,
  },
  timeOfBirth: '12:00',
  isTimeRectified: false,
  currentLocation: {
    city: 'Москва',
    country: 'Россия',
    longitude: 37.6173,
    latitude: 55.7558,
  },
};

export const ProfileScreen: React.FC = () => {
  const [expandedMenuItem, setExpandedMenuItem] = useState<string | null>(null);
  const [profile, setProfile] = useLocalStorage<UserProfile>('userProfile', defaultProfile);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  const [isMyDataModalOpen, setIsMyDataModalOpen] = useState<boolean>(false);

  const menuItems = [
    { id: 'data', title: 'Мои данные', icon: <User size={22} />, description: 'Редактирование персональной информации' },
    { id: 'context', title: 'Мой контекст', icon: <Notebook size={22} />, description: 'История инсайтов и значимых событий' },
    { id: 'templates', title: 'Мои шаблоны', icon: <Star size={22} />, description: 'Пользовательские шаблоны' },
    { id: 'contacts', title: 'Мои контакты', icon: <Users size={22} />, description: 'Управление контактами для синастрии' },
    { id: 'settings', title: 'Настройки', icon: <Settings size={22} />, description: 'Детальные настройки приложения' },
  ];

  const handleMenuItemClick = (itemId: string) => {
    if (itemId === 'data') {
      // Открываем полноэкранное модальное окно для "Мои данные"
      setIsMyDataModalOpen(true);
    } else {
      // Переключаем раскрытие подменю для остальных пунктов
      setExpandedMenuItem(expandedMenuItem === itemId ? null : itemId);
    }
  };

  const formatLocation = (location: Location): string => {
    return `${location.city}, ${location.country} (${location.longitude.toFixed(4)}, ${location.latitude.toFixed(4)})`;
  };

  const handleFieldClick = (field: string, currentValue: string) => {
    setEditingField(field);
    setEditValue(currentValue);
  };

  const handleSaveField = () => {
    if (!editingField) return;

    const updatedProfile = { ...profile };

    if (editingField === 'username') {
      updatedProfile.username = editValue;
    } else if (editingField === 'timeOfBirth') {
      updatedProfile.timeOfBirth = editValue;
    } else if (editingField === 'placeOfBirth') {
      // Парсим строку формата "Город, Страна (Долгота, Широта)"
      const match = editValue.match(/^(.+?),\s*(.+?)\s*\(([-\d.]+),\s*([-\d.]+)\)$/);
      if (match) {
        updatedProfile.placeOfBirth = {
          city: match[1].trim(),
          country: match[2].trim(),
          longitude: parseFloat(match[3]),
          latitude: parseFloat(match[4]),
        };
      }
    } else if (editingField === 'currentLocation') {
      const match = editValue.match(/^(.+?),\s*(.+?)\s*\(([-\d.]+),\s*([-\d.]+)\)$/);
      if (match) {
        updatedProfile.currentLocation = {
          city: match[1].trim(),
          country: match[2].trim(),
          longitude: parseFloat(match[3]),
          latitude: parseFloat(match[4]),
        };
      }
    }

    setProfile(updatedProfile);
    setEditingField(null);
    setEditValue('');
  };

  const handleCloseModal = () => {
    setEditingField(null);
    setEditValue('');
  };

  const getEditTitle = (field: string): string => {
    const titles: Record<string, string> = {
      username: 'Изменить имя пользователя',
      placeOfBirth: 'Изменить место рождения',
      timeOfBirth: 'Изменить время рождения',
      currentLocation: 'Изменить текущее местоположение',
    };
    return titles[field] || 'Редактировать';
  };

  const getEditPlaceholder = (field: string): string => {
    const placeholders: Record<string, string> = {
      username: 'Введите имя пользователя',
      placeOfBirth: 'Город, Страна (Долгота, Широта)',
      timeOfBirth: 'ЧЧ:ММ',
      currentLocation: 'Город, Страна (Долгота, Широта)',
    };
    return placeholders[field] || '';
  };

  return (
    <div className="profile-screen">
      <header className="profile-screen__header">
        <Typography variant="h3" className="profile-screen__title">
          Профиль
        </Typography>
      </header>

      {/* Информация о пользователе */}
      <div className="profile-screen__user-info">
        <div className="profile-screen__avatar">
          <User size={36} className="profile-screen__avatar-icon" />
        </div>
        <Typography variant="h4" className="profile-screen__user-name" as="div">
          {profile.username}
        </Typography>
        <Typography variant="bodySmall" className="profile-screen__user-email" as="div">
          user@example.com
        </Typography>
      </div>

      {/* Меню */}
      <div className="profile-screen__menu">
        {menuItems.map((item) => (
          <div key={item.id}>
            <div
              className="profile-screen__menu-item"
              onClick={() => handleMenuItemClick(item.id)}
            >
              <div className="profile-screen__menu-icon">{item.icon}</div>
              <Typography variant="body" className="profile-screen__menu-title" as="div">
                {item.title}
              </Typography>
              {expandedMenuItem === item.id ? (
                <ChevronDown size={20} className="profile-screen__menu-arrow" />
              ) : (
                <ChevronRight size={20} className="profile-screen__menu-arrow" />
              )}
            </div>

          </div>
        ))}
      </div>

      {/* Модальное окно "Мои данные" */}
      <Modal
        isOpen={isMyDataModalOpen}
        onClose={() => setIsMyDataModalOpen(false)}
        title="Мои данные"
        fullScreen
      >
        <div className="profile-screen__my-data-modal">
          <div
            className="profile-screen__my-data-item"
            onClick={() => {
              setIsMyDataModalOpen(false);
              handleFieldClick('placeOfBirth', formatLocation(profile.placeOfBirth));
            }}
          >
            <div className="profile-screen__my-data-item-left">
              <MapPin size={18} className="profile-screen__my-data-icon" />
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                Место рождения
              </Typography>
            </div>
            <Typography variant="body" className="profile-screen__my-data-value profile-screen__my-data-value--location" as="div">
              {formatLocation(profile.placeOfBirth)}
            </Typography>
          </div>

          <div 
            className="profile-screen__my-data-item"
            onClick={() => {
              setIsMyDataModalOpen(false);
              handleFieldClick('timeOfBirth', profile.timeOfBirth);
            }}
          >
            <div className="profile-screen__my-data-item-left">
              <Clock size={18} className="profile-screen__my-data-icon" />
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                Время рождения
              </Typography>
            </div>
            <div className="profile-screen__my-data-value-wrapper">
              <Typography variant="body" className="profile-screen__my-data-value" as="div">
                {profile.timeOfBirth}
              </Typography>
              <div 
                className="profile-screen__rectified-tooltip"
                onClick={(e) => e.stopPropagation()}
              >
                <Check 
                  size={16} 
                  className={`profile-screen__rectified-icon ${
                    profile.isTimeRectified ? 'profile-screen__rectified-icon--active' : ''
                  }`} 
                />
                <span className="profile-screen__rectified-text">
                  Время Ректифицированно
                </span>
              </div>
            </div>
          </div>

          <div
            className="profile-screen__my-data-item"
            onClick={() => {
              setIsMyDataModalOpen(false);
              handleFieldClick('currentLocation', formatLocation(profile.currentLocation));
            }}
          >
            <div className="profile-screen__my-data-item-left">
              <MapPin size={18} className="profile-screen__my-data-icon" />
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                Текущее местоположение
              </Typography>
            </div>
            <Typography variant="body" className="profile-screen__my-data-value profile-screen__my-data-value--location" as="div">
              {formatLocation(profile.currentLocation)}
            </Typography>
          </div>
        </div>
      </Modal>

      {/* Модальное окно для редактирования */}
      <Modal
        isOpen={editingField !== null}
        onClose={handleCloseModal}
        title={editingField ? getEditTitle(editingField) : ''}
      >
        <div className="profile-screen__edit-form">
          <input
            type="text"
            className="profile-screen__edit-input"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            placeholder={editingField ? getEditPlaceholder(editingField) : ''}
            autoFocus
          />
          <div className="profile-screen__edit-actions">
            <Button variant="outline" onClick={handleCloseModal}>
              Отмена
            </Button>
            <Button variant="primary" onClick={handleSaveField}>
              Сохранить
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

