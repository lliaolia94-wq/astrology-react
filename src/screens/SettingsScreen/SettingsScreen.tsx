import React, { useState } from 'react';
import { Bell, BarChart3, Shield, Info, ChevronRight, Download } from 'lucide-react';
import { Typography } from '../../design-system/components';
import { Toggle, Modal, Select } from '../../components';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { AppSettings, ASTROLOGY_SCHOOLS, ASTROLOGY_CATEGORIES } from '../../types';
import './SettingsScreen.css';

const defaultSettings: AppSettings = {
  notifications: {
    complexTransits: true,
    favorableDays: true,
    chatMessages: true,
  },
  analysisPreferences: {
    astrologySchool: {
      family: 'Основная настройка',
      children: 'Основная настройка',
      career: 'Основная настройка',
      health: 'Основная настройка',
    },
    aspectsToShow: 'major',
    accentInResponses: 'psychology',
  },
};

export const SettingsScreen: React.FC = () => {
  const [settings, setSettings] = useLocalStorage<AppSettings>('appSettings', defaultSettings);
  const [isAstrologySchoolModalOpen, setIsAstrologySchoolModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<keyof AppSettings['analysisPreferences']['astrologySchool'] | null>(null);

  const handleNotificationChange = (
    key: keyof AppSettings['notifications'],
    value: boolean
  ) => {
    setSettings(prev => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [key]: value,
      },
    }));
  };

  const handleAspectsChange = (value: 'major' | 'all') => {
    setSettings(prev => ({
      ...prev,
      analysisPreferences: {
        ...prev.analysisPreferences,
        aspectsToShow: value,
      },
    }));
  };

  const handleAccentChange = (value: 'psychology' | 'practical' | 'astrological') => {
    setSettings(prev => ({
      ...prev,
      analysisPreferences: {
        ...prev.analysisPreferences,
        accentInResponses: value,
      },
    }));
  };

  const handleAstrologySchoolClick = (category: keyof AppSettings['analysisPreferences']['astrologySchool']) => {
    setEditingCategory(category);
    setIsAstrologySchoolModalOpen(true);
  };

  const handleAstrologySchoolChange = (category: keyof AppSettings['analysisPreferences']['astrologySchool'], school: string) => {
    setSettings(prev => ({
      ...prev,
      analysisPreferences: {
        ...prev.analysisPreferences,
        astrologySchool: {
          ...prev.analysisPreferences.astrologySchool,
          [category]: school,
        },
      },
    }));
    setIsAstrologySchoolModalOpen(false);
    setEditingCategory(null);
  };

  const handleExportData = () => {
    // Экспорт данных в JSON
    const dataToExport = {
      settings,
      timestamp: new Date().toISOString(),
    };
    const dataStr = JSON.stringify(dataToExport, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `astrology-app-data-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getAccentLabel = (value: string): string => {
    switch (value) {
      case 'psychology':
        return 'Больше психологии';
      case 'practical':
        return 'Больше практических советов';
      case 'astrological':
        return 'Больше астрологических деталей';
      default:
        return value;
    }
  };

  return (
    <div className="settings-screen">
      <header className="settings-screen__header">
        <Typography variant="h3" className="settings-screen__title">
          Настройки
        </Typography>
      </header>

      {/* УВЕДОМЛЕНИЯ */}
      <section className="settings-screen__section">
        <div className="settings-screen__section-header">
          <Bell size={20} className="settings-screen__section-icon" />
          <Typography variant="h4" className="settings-screen__section-title" as="div">
            УВЕДОМЛЕНИЯ
          </Typography>
        </div>
        <div className="settings-screen__section-content">
          <div className="settings-screen__setting-item">
            <Toggle
              checked={settings.notifications.complexTransits}
              onChange={(checked) => handleNotificationChange('complexTransits', checked)}
              label="Уведомления о сложных транзитах"
            />
          </div>
          <div className="settings-screen__setting-item">
            <Toggle
              checked={settings.notifications.favorableDays}
              onChange={(checked) => handleNotificationChange('favorableDays', checked)}
              label="Напоминания о благоприятных днях"
            />
          </div>
          <div className="settings-screen__setting-item">
            <Toggle
              checked={settings.notifications.chatMessages}
              onChange={(checked) => handleNotificationChange('chatMessages', checked)}
              label="Уведомления из чата"
            />
          </div>
        </div>
      </section>

      {/* ПРЕДПОЧТЕНИЯ ПО АНАЛИЗУ */}
      <section className="settings-screen__section">
        <div className="settings-screen__section-header">
          <BarChart3 size={20} className="settings-screen__section-icon" />
          <Typography variant="h4" className="settings-screen__section-title" as="div">
            ПРЕДПОЧТЕНИЯ ПО АНАЛИЗУ
          </Typography>
        </div>
        <div className="settings-screen__section-content">
          {/* Школа астрологии */}
          <div className="settings-screen__setting-item">
            <Typography variant="body" className="settings-screen__setting-label" as="div">
              Школа астрологии
            </Typography>
            <div className="settings-screen__astrology-schools">
              {ASTROLOGY_CATEGORIES.map((category) => (
                <div
                  key={category.id}
                  className="settings-screen__astrology-school-item"
                  onClick={() => handleAstrologySchoolClick(category.id as keyof AppSettings['analysisPreferences']['astrologySchool'])}
                >
                  <div className="settings-screen__astrology-school-info">
                    <Typography variant="body" className="settings-screen__astrology-school-label" as="div">
                      {category.label}
                    </Typography>
                    <Typography variant="bodySmall" className="settings-screen__astrology-school-value" as="div">
                      {settings.analysisPreferences.astrologySchool[category.id as keyof AppSettings['analysisPreferences']['astrologySchool']]}
                    </Typography>
                  </div>
                  <ChevronRight size={20} className="settings-screen__astrology-school-arrow" />
                </div>
              ))}
            </div>
          </div>

          {/* Аспекты для показа */}
          <div className="settings-screen__setting-item">
            <Select
              options={['Только мажорные', 'Все']}
              value={settings.analysisPreferences.aspectsToShow === 'major' ? 'Только мажорные' : 'Все'}
              onChange={(value) => handleAspectsChange(value === 'Только мажорные' ? 'major' : 'all')}
              placeholder="Выберите аспекты..."
              label="Аспекты для показа"
            />
          </div>

          {/* Акцентировать в ответах */}
          <div className="settings-screen__setting-item">
            <Select
              options={['Больше психологии', 'Больше практических советов', 'Больше астрологических деталей']}
              value={getAccentLabel(settings.analysisPreferences.accentInResponses)}
              onChange={(value) => {
                if (value === 'Больше психологии') {
                  handleAccentChange('psychology');
                } else if (value === 'Больше практических советов') {
                  handleAccentChange('practical');
                } else if (value === 'Больше астрологических деталей') {
                  handleAccentChange('astrological');
                }
              }}
              placeholder="Выберите акцент..."
              label="Акцентировать в ответах"
            />
          </div>
        </div>
      </section>

      {/* КОНФИДЕНЦИАЛЬНОСТЬ И БЕЗОПАСНОСТЬ */}
      <section className="settings-screen__section">
        <div className="settings-screen__section-header">
          <Shield size={20} className="settings-screen__section-icon" />
          <Typography variant="h4" className="settings-screen__section-title" as="div">
            КОНФИДЕНЦИАЛЬНОСТЬ И БЕЗОПАСНОСТЬ
          </Typography>
        </div>
        <div className="settings-screen__section-content">
          <div className="settings-screen__setting-item">
            <button
              className="settings-screen__export-button"
              onClick={handleExportData}
            >
              <Download size={20} className="settings-screen__export-icon" />
              <Typography variant="body" className="settings-screen__export-label" as="div">
                Экспорт моих данных
              </Typography>
            </button>
          </div>
        </div>
      </section>

      {/* О ПРИЛОЖЕНИИ */}
      <section className="settings-screen__section">
        <div className="settings-screen__section-header">
          <Info size={20} className="settings-screen__section-icon" />
          <Typography variant="h4" className="settings-screen__section-title" as="div">
            О ПРИЛОЖЕНИИ
          </Typography>
        </div>
        <div className="settings-screen__section-content">
          <div className="settings-screen__info-item">
            <Typography variant="body" className="settings-screen__info-label" as="div">
              Версия
            </Typography>
            <Typography variant="body" className="settings-screen__info-value" as="div">
              1.0.0
            </Typography>
          </div>
          <div className="settings-screen__info-item">
            <Typography variant="body" className="settings-screen__info-label" as="div">
              Лицензия
            </Typography>
            <Typography variant="body" className="settings-screen__info-value" as="div">
              Проприетарная
            </Typography>
          </div>
          <div className="settings-screen__info-item settings-screen__info-item--disclaimer">
            <Typography variant="bodySmall" className="settings-screen__disclaimer" as="div">
              Данное приложение предоставляет информацию в ознакомительных целях. 
              Результаты астрологического анализа не являются медицинскими, финансовыми 
              или юридическими рекомендациями. Используйте информацию на свой страх и риск.
            </Typography>
          </div>
        </div>
      </section>

      {/* Модальное окно выбора школы астрологии */}
      <Modal
        isOpen={isAstrologySchoolModalOpen}
        onClose={() => {
          setIsAstrologySchoolModalOpen(false);
          setEditingCategory(null);
        }}
        title={editingCategory ? `Школа астрологии: ${ASTROLOGY_CATEGORIES.find(c => c.id === editingCategory)?.label}` : 'Школа астрологии'}
        fullScreen
      >
        <div className="settings-screen__astrology-school-modal">
          {ASTROLOGY_SCHOOLS.map((school) => (
            <button
              key={school}
              className={`settings-screen__astrology-school-option ${
                editingCategory && settings.analysisPreferences.astrologySchool[editingCategory] === school
                  ? 'settings-screen__astrology-school-option--selected'
                  : ''
              }`}
              onClick={() => {
                if (editingCategory) {
                  handleAstrologySchoolChange(editingCategory, school);
                }
              }}
            >
              <Typography variant="body" as="div">
                {school}
              </Typography>
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
};

