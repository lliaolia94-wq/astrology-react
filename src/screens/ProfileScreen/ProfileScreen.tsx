import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Notebook, Star, Users, Settings, ChevronRight, ChevronDown, Check, MapPin, Clock, Plus, Calendar, Bell, BarChart3, Shield, Info, Download } from 'lucide-react';
import { Typography } from '../../design-system/components';
import { Modal, ContextModal, MultiSelect, TagsInput, ContactsModal, Select, Toggle } from '../../components';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { getAstroStatus } from '../../services/astroStatusService';
import { featureFlags } from '../../utils/featureFlags';
import { getRectificationGate } from '../../features/birth-time-rectification/rectificationState';
import { UserProfile, Location, ContextEntry, Contact, AppSettings, ASTROLOGY_SCHOOLS, ASTROLOGY_CATEGORIES } from '../../types';
import './ProfileScreen.css';

const defaultProfile: UserProfile = {
  username: 'Пользователь',
  dateOfBirth: '',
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
  const navigate = useNavigate();
  const [expandedMenuItem, setExpandedMenuItem] = useState<string | null>(null);
  const [rectificationAvailable, setRectificationAvailable] = useState(false);
  const [profile, setProfile] = useLocalStorage<UserProfile>('userProfile', defaultProfile);
  const [contextEntries, setContextEntries] = useLocalStorage<ContextEntry[]>('contextEntries', []);
  const [contacts, setContacts] = useLocalStorage<Contact[]>('contacts', []);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  const [isMyDataModalOpen, setIsMyDataModalOpen] = useState<boolean>(false);
  const [isContextModalOpen, setIsContextModalOpen] = useState<boolean>(false);
  const [isAddContextModalOpen, setIsAddContextModalOpen] = useState<boolean>(false);
  const [isEditContextModalOpen, setIsEditContextModalOpen] = useState<boolean>(false);
  const [editingContextEntry, setEditingContextEntry] = useState<ContextEntry | null>(null);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState<boolean>(false);
  const [isContactsModalOpen, setIsContactsModalOpen] = useState<boolean>(false);
  const [isAddContactModalOpen, setIsAddContactModalOpen] = useState<boolean>(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [isAstrologySchoolModalOpen, setIsAstrologySchoolModalOpen] = useState<boolean>(false);
  const [editingLocationType, setEditingLocationType] = useState<'placeOfBirth' | 'currentLocation' | 'contactPlaceOfBirth' | null>(null);
  const [contactLocationContext, setContactLocationContext] = useState<{ name: string; relationshipType: string } | null>(null);
  const [editingCategory, setEditingCategory] = useState<keyof AppSettings['analysisPreferences']['astrologySchool'] | null>(null);
  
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
  
  const [settings, setSettings] = useLocalStorage<AppSettings>('appSettings', defaultSettings);

  useEffect(() => {
    if (!featureFlags.birthTimeRectification || !localStorage.getItem('auth_token')) {
      setRectificationAvailable(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const status = await getAstroStatus();
        if (cancelled) return;
        const gate = getRectificationGate(featureFlags.birthTimeRectification, {
          profileComplete: status.profile_complete,
          inputsHash: status.inputs_hash,
          rectificationAvailable: !!status.rectification_available,
        });
        setRectificationAvailable(gate.allowed);
        if (status.birth_time_confidence === 'rectified') {
          setProfile((prev) => ({ ...prev, isTimeRectified: true }));
        }
      } catch {
        if (!cancelled) setRectificationAvailable(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [setProfile]);

  const [locationForm, setLocationForm] = useState<Location>({
    city: '',
    country: '',
    longitude: 0,
    latitude: 0,
  });
  // Предопределенные значения для влияния
  const influenceOptions = [
    'Солнце',
    'Луна',
    'Меркурий',
    'Венера',
    'Марс',
    'Юпитер',
    'Сатурн',
    'Уран',
    'Нептун',
    'Плутон',
    'Восходящий узел',
    'Нисходящий узел',
    'Лилит',
    'Селена',
  ];

  // Предопределенные значения для эмоционального фона
  const emotionalBackgroundOptions = [
    'Радость',
    'Спокойствие',
    'Уверенность',
    'Вдохновение',
    'Любовь',
    'Грусть',
    'Тревога',
    'Страх',
    'Гнев',
    'Раздражение',
    'Усталость',
    'Энергичность',
    'Сосредоточенность',
    'Расслабленность',
  ];

  // Типы отношений (отсортированы по релевантности)
  const relationshipTypes = [
    'Мама',
    'Папа',
    'Сын',
    'Дочь',
    'Брат',
    'Сестра',
    'Муж',
    'Жена',
    'Дедушка',
    'Бабушка',
    'Внук',
    'Внучка',
    'Дядя',
    'Тетя',
    'Племянник',
    'Племянница',
    'Двоюродный брат',
    'Двоюродная сестра',
    'Отчим',
    'Мачеха',
    'Пасынок',
    'Падчерица',
    'Сват',
    'Сватья',
    'Тесть',
    'Теща',
    'Свекр',
    'Свекровь',
    'Зять',
    'Невестка',
    'Сноха',
    'Золовка',
    'Деверь',
    'Шурин',
    'Свояк',
    'Свояченица',
    'Коллега',
    'Друг',
    'Подруга',
    'Партнер',
    'Начальник',
    'Подчиненный',
    'Учитель',
    'Ученик',
    'Врач',
    'Пациент',
    'Сосед',
    'Знакомый',
  ];

  // Состояние формы контекстной записи
  const [newContextDate, setNewContextDate] = useState<string>(() => {
    const now = new Date();
    return now.toISOString().split('T')[0]; // YYYY-MM-DD
  });
  const [newContextTime, setNewContextTime] = useState<string>(() => {
    const now = new Date();
    return now.toTimeString().slice(0, 5); // HH:MM
  });
  const [newContextText, setNewContextText] = useState<string>('');
  const [newContextInfluences, setNewContextInfluences] = useState<string[]>([]);
  const [newContextTags, setNewContextTags] = useState<string[]>([]);
  const [newContextEmotionalBackground, setNewContextEmotionalBackground] = useState<string[]>([]);

  // Функция для открытия записи на редактирование
  const handleEditContext = (entry: ContextEntry) => {
    setEditingContextEntry(entry);
    setNewContextDate(entry.date);
    setNewContextTime(entry.time);
    setNewContextText(entry.text);
    setNewContextInfluences(entry.influences);
    setNewContextTags(entry.tags);
    setNewContextEmotionalBackground(entry.emotionalBackground);
    setIsContextModalOpen(false);
    setIsEditContextModalOpen(true);
  };

  // Функция для обновления записи
  const handleUpdateContext = () => {
    if (!editingContextEntry || !newContextText.trim()) {
      return;
    }

    // Создаем ISO строку из даты и времени для сортировки
    const dateTimeString = `${newContextDate}T${newContextTime}:00`;
    const dateObj = new Date(dateTimeString);
    // Проверяем, что дата валидна
    const createdAt = isNaN(dateObj.getTime()) 
      ? editingContextEntry.createdAt
      : dateObj.toISOString();

    const updatedEntry: ContextEntry = {
      ...editingContextEntry,
      date: newContextDate,
      time: newContextTime,
      text: newContextText.trim(),
      influences: newContextInfluences,
      tags: newContextTags,
      emotionalBackground: newContextEmotionalBackground,
      createdAt: createdAt,
    };

    setContextEntries((prev) => 
      prev.map((entry) => entry.id === editingContextEntry.id ? updatedEntry : entry)
    );
    
    // Сбрасываем форму
    const now = new Date();
    setNewContextDate(now.toISOString().split('T')[0]);
    setNewContextTime(now.toTimeString().slice(0, 5));
    setNewContextText('');
    setNewContextInfluences([]);
    setNewContextTags([]);
    setNewContextEmotionalBackground([]);
    setEditingContextEntry(null);
    
    setIsEditContextModalOpen(false);
    setIsContextModalOpen(true);
  };

  // Функция для отмены редактирования
  const handleCancelEditContext = () => {
    // Сбрасываем форму
    const now = new Date();
    setNewContextDate(now.toISOString().split('T')[0]);
    setNewContextTime(now.toTimeString().slice(0, 5));
    setNewContextText('');
    setNewContextInfluences([]);
    setNewContextTags([]);
    setNewContextEmotionalBackground([]);
    setEditingContextEntry(null);
    
    setIsEditContextModalOpen(false);
    setIsContextModalOpen(true);
  };

  // Состояние формы добавления контакта
  const [newContactName, setNewContactName] = useState<string>('');
  const [newContactRelationshipType, setNewContactRelationshipType] = useState<string>('');
  const [newContactDateOfBirth, setNewContactDateOfBirth] = useState<string>('');
  const [newContactTimeOfBirth, setNewContactTimeOfBirth] = useState<string>('');
  const [newContactPlaceOfBirth, setNewContactPlaceOfBirth] = useState<Location | undefined>(undefined);

  const menuItems = [
    { id: 'data', title: 'Мои данные', icon: <User size={22} />, description: 'Редактирование персональной информации' },
    { id: 'context', title: 'Мой контекст', icon: <Notebook size={22} />, description: 'История инсайтов и значимых событий' },
    { id: 'templates', title: 'Мои шаблоны', icon: <Star size={22} />, description: 'Пользовательские шаблоны' },
    { id: 'contacts', title: 'Мои контакты', icon: <Users size={22} />, description: 'Управление контактами для синастрии' },
    { id: 'settings', title: 'Настройки', icon: <Settings size={22} />, description: 'Технические и персональные предпочтения' },
  ];

  const handleMenuItemClick = (itemId: string) => {
    if (itemId === 'data') {
      // Открываем полноэкранное модальное окно для "Мои данные"
      setIsMyDataModalOpen(true);
    } else if (itemId === 'context') {
      // Открываем полноэкранное модальное окно для "Мой контекст"
      setIsContextModalOpen(true);
    } else if (itemId === 'contacts') {
      // Открываем полноэкранное модальное окно для "Мои контакты"
      setIsContactsModalOpen(true);
    } else if (itemId === 'settings') {
      // Открываем полноэкранное модальное окно для "Настройки"
      setIsSettingsModalOpen(true);
    } else {
      // Переключаем раскрытие подменю для остальных пунктов
      setExpandedMenuItem(expandedMenuItem === itemId ? null : itemId);
    }
  };

  const formatLocation = (location: Location): string => {
    return `${location.city}, ${location.country} (${location.longitude.toFixed(4)}, ${location.latitude.toFixed(4)})`;
  };

  // Конвертация из YYYY-MM-DD (хранится) в DD-MM-YYYY (отображается)
  const convertDateToDisplay = (value: string): string => {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return '';
    }
    const [year, month, day] = value.split('-');
    return `${day}-${month}-${year}`;
  };

  // Конвертация из DD-MM-YYYY (ввод) в YYYY-MM-DD (хранение)
  const convertDateToStorage = (value: string): string => {
    if (!value || !/^\d{2}-\d{2}-\d{4}$/.test(value)) {
      return '';
    }
    const [day, month, year] = value.split('-');
    return `${year}-${month}-${day}`;
  };

  // Форматирование даты для отображения и ввода (DD-MM-YYYY)
  const formatDateInput = (value: string): string => {
    // Если значение уже в формате DD-MM-YYYY, возвращаем как есть
    if (/^\d{2}-\d{2}-\d{4}$/.test(value)) {
      return value;
    }
    
    // Если значение в формате YYYY-MM-DD (из хранилища), конвертируем в DD-MM-YYYY
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return convertDateToDisplay(value);
    }
    
    // Удаляем все нецифровые символы
    let cleaned = value.replace(/\D/g, '');
    
    // Ограничиваем длину до 8 цифр (DDMMYYYY)
    if (cleaned.length > 8) {
      cleaned = cleaned.slice(0, 8);
    }
    
    // Автоматически добавляем дефисы в нужных местах (DD-MM-YYYY)
    if (cleaned.length <= 2) {
      // Только день (DD)
      return cleaned;
    } else if (cleaned.length <= 4) {
      // День и месяц (DD-MM)
      return `${cleaned.slice(0, 2)}-${cleaned.slice(2)}`;
    } else {
      // День, месяц и год (DD-MM-YYYY)
      return `${cleaned.slice(0, 2)}-${cleaned.slice(2, 4)}-${cleaned.slice(4, 8)}`;
    }
  };

  // Форматирование времени для отображения
  const formatTimeInput = (value: string): string => {
    // Если значение уже в формате HH:MM, возвращаем как есть
    if (/^\d{2}:\d{2}$/.test(value)) {
      return value;
    }
    
    // Удаляем все нецифровые символы кроме двоеточий
    let cleaned = value.replace(/[^\d:]/g, '');
    
    // Если есть двоеточие, пытаемся сохранить структуру
    if (cleaned.includes(':')) {
      const parts = cleaned.split(':').filter(p => p);
      if (parts.length === 2) {
        return `${parts[0].slice(0, 2)}:${parts[1].slice(0, 2)}`;
      }
    }
    
    // Форматируем как HH:MM
    if (cleaned.length > 2 && !cleaned.includes(':')) {
      cleaned = cleaned.slice(0, 2) + ':' + cleaned.slice(2, 4);
    }
    
    // Ограничиваем длину до 5 символов (HH:MM)
    if (cleaned.length > 5) {
      cleaned = cleaned.slice(0, 5);
    }
    
    return cleaned;
  };

  const handleDateChange = (value: string, setter: (value: string) => void) => {
    const formatted = formatDateInput(value);
    setter(formatted);
  };

  const handleTimeChange = (value: string, setter: (value: string) => void) => {
    const formatted = formatTimeInput(value);
    setter(formatted);
  };

  const handleFieldClick = (field: string, currentValue: string, e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    
    if (field === 'placeOfBirth' || field === 'currentLocation') {
      // Открываем модальное окно для редактирования местоположения
      setEditingLocationType(field as 'placeOfBirth' | 'currentLocation');
      const location = field === 'placeOfBirth' ? profile.placeOfBirth : profile.currentLocation;
      setLocationForm({
        city: location.city,
        country: location.country,
        longitude: location.longitude,
        latitude: location.latitude,
      });
      setIsLocationModalOpen(true);
    } else {
      setEditingField(field);
      // Для даты рождения конвертируем из формата хранения в формат отображения
      if (field === 'dateOfBirth' && currentValue && /^\d{4}-\d{2}-\d{2}$/.test(currentValue)) {
        setEditValue(convertDateToDisplay(currentValue));
      } else {
        setEditValue(currentValue);
      }
    }
  };

  const handleCancelEdit = () => {
    setEditingField(null);
    setEditValue('');
  };

  const handleSaveField = () => {
    if (!editingField) return;

    const updatedProfile = { ...profile };

    if (editingField === 'username') {
      if (!editValue.trim()) {
        handleCancelEdit();
        return;
      }
      updatedProfile.username = editValue.trim();
    } else if (editingField === 'dateOfBirth') {
      // Конвертируем из DD-MM-YYYY (ввод) в YYYY-MM-DD (хранение)
      const trimmedValue = editValue.trim();
      // Проверяем, что дата в полном формате DD-MM-YYYY
      if (trimmedValue && /^\d{2}-\d{2}-\d{4}$/.test(trimmedValue)) {
        const storageFormat = convertDateToStorage(trimmedValue);
        updatedProfile.dateOfBirth = storageFormat || undefined;
      } else {
        // Если дата неполная или пустая, очищаем поле
        updatedProfile.dateOfBirth = undefined;
      }
    } else if (editingField === 'timeOfBirth') {
      if (!editValue.trim()) {
        handleCancelEdit();
        return;
      }
      updatedProfile.timeOfBirth = editValue.trim();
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
      } else {
        // Если формат неверный, просто отменяем редактирование
        handleCancelEdit();
        return;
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
      } else {
        // Если формат неверный, просто отменяем редактирование
        handleCancelEdit();
        return;
      }
    }

    setProfile(updatedProfile);
    setEditingField(null);
    setEditValue('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSaveField();
    } else if (e.key === 'Escape') {
      handleCancelEdit();
    }
  };

  const getEditPlaceholder = (field: string): string => {
    const placeholders: Record<string, string> = {
      username: 'Введите имя пользователя',
      dateOfBirth: 'День - Месяц - Год',
      placeOfBirth: 'Город, Страна (Долгота, Широта)',
      timeOfBirth: 'HH:MM',
      currentLocation: 'Город, Страна (Долгота, Широта)',
    };
    return placeholders[field] || '';
  };

  const handleLocationFieldChange = (field: keyof Location, value: string | number) => {
    setLocationForm(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSaveLocation = () => {
    if (!editingLocationType) return;

    if (!locationForm.city.trim() || !locationForm.country.trim()) {
      return;
    }

    const location = {
      city: locationForm.city.trim(),
      country: locationForm.country.trim(),
      longitude: locationForm.longitude,
      latitude: locationForm.latitude,
    };

    if (editingLocationType === 'placeOfBirth') {
      const updatedProfile = { ...profile };
      updatedProfile.placeOfBirth = location;
      setProfile(updatedProfile);
    } else if (editingLocationType === 'currentLocation') {
      const updatedProfile = { ...profile };
      updatedProfile.currentLocation = location;
      setProfile(updatedProfile);
    } else if (editingLocationType === 'contactPlaceOfBirth') {
      setNewContactPlaceOfBirth(location);
    }

    setIsLocationModalOpen(false);
    setEditingLocationType(null);
    setContactLocationContext(null);
    setLocationForm({
      city: '',
      country: '',
      longitude: 0,
      latitude: 0,
    });
  };

  const handleCancelLocation = () => {
    setIsLocationModalOpen(false);
    setEditingLocationType(null);
    setContactLocationContext(null);
    setLocationForm({
      city: '',
      country: '',
      longitude: 0,
      latitude: 0,
    });
  };

  const getLocationModalTitle = (): string => {
    if (editingLocationType === 'placeOfBirth') {
      return 'Место рождения';
    } else if (editingLocationType === 'currentLocation') {
      return 'Текущее местоположение';
    } else if (editingLocationType === 'contactPlaceOfBirth') {
      if (contactLocationContext) {
        const name = contactLocationContext.name;
        // Если имя не пустое и не равно 'контакта', используем его
        if (name && name !== 'контакта') {
          return `Место рождения ${name}`;
        }
        // Если есть тип отношений, используем его
        if (contactLocationContext.relationshipType) {
          return `Место рождения ${contactLocationContext.relationshipType.toLowerCase()}`;
        }
      }
      return 'Место рождения контакта';
    }
    return 'Местоположение';
  };

  const handleAddContext = () => {
    setIsContextModalOpen(false);
    setIsAddContextModalOpen(true);
  };

  const handleSaveContext = () => {
    if (!newContextText.trim()) {
      return;
    }

    // Создаем ISO строку из даты и времени для сортировки
    const dateTimeString = `${newContextDate}T${newContextTime}:00`;
    const dateObj = new Date(dateTimeString);
    // Проверяем, что дата валидна
    const createdAt = isNaN(dateObj.getTime()) 
      ? new Date().toISOString() 
      : dateObj.toISOString();

    const newEntry: ContextEntry = {
      id: Date.now().toString(),
      date: newContextDate,
      time: newContextTime,
      text: newContextText.trim(),
      influences: newContextInfluences,
      tags: newContextTags,
      emotionalBackground: newContextEmotionalBackground,
      createdAt: createdAt,
    };

    setContextEntries([...contextEntries, newEntry]);
    
    // Сбрасываем форму
    const now = new Date();
    setNewContextDate(now.toISOString().split('T')[0]);
    setNewContextTime(now.toTimeString().slice(0, 5));
    setNewContextText('');
    setNewContextInfluences([]);
    setNewContextTags([]);
    setNewContextEmotionalBackground([]);
    
    setIsAddContextModalOpen(false);
    setIsContextModalOpen(true);
  };

  const handleCancelAddContext = () => {
    // Сбрасываем форму
    const now = new Date();
    setNewContextDate(now.toISOString().split('T')[0]);
    setNewContextTime(now.toTimeString().slice(0, 5));
    setNewContextText('');
    setNewContextInfluences([]);
    setNewContextTags([]);
    setNewContextEmotionalBackground([]);
    
    setIsAddContextModalOpen(false);
    setIsContextModalOpen(true);
  };

  const handleAddContact = () => {
    setIsContactsModalOpen(false);
    setIsAddContactModalOpen(true);
  };

  const handleSaveContact = () => {
    if (!newContactName.trim() || !newContactRelationshipType.trim()) {
      return;
    }

    const newContact: Contact = {
      id: Date.now().toString(),
      name: newContactName.trim(),
      relationshipType: newContactRelationshipType,
      dateOfBirth: newContactDateOfBirth || undefined,
      timeOfBirth: newContactTimeOfBirth || undefined,
      placeOfBirth: newContactPlaceOfBirth,
    };

    setContacts([...contacts, newContact]);
    
    // Сбрасываем форму
    setNewContactName('');
    setNewContactRelationshipType('');
    setNewContactDateOfBirth('');
    setNewContactTimeOfBirth('');
    setNewContactPlaceOfBirth(undefined);
    
    setIsAddContactModalOpen(false);
    setIsContactsModalOpen(true);
  };

  const handleCancelAddContact = () => {
    // Закрываем модальное окно места рождения, если оно открыто
    if (isLocationModalOpen && editingLocationType === 'contactPlaceOfBirth') {
      setIsLocationModalOpen(false);
      setEditingLocationType(null);
      setContactLocationContext(null);
    }
    
    // Сбрасываем форму
    setNewContactName('');
    setNewContactRelationshipType('');
    setNewContactDateOfBirth('');
    setNewContactTimeOfBirth('');
    setNewContactPlaceOfBirth(undefined);
    
    setIsAddContactModalOpen(false);
    setIsContactsModalOpen(true);
  };

  const handleContactPlaceOfBirthClick = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setEditingLocationType('contactPlaceOfBirth');
    // Формируем контекст для заголовка: если есть имя - используем его, иначе тип отношений
    const contactName = newContactName.trim();
    const contactRelationship = newContactRelationshipType.trim();
    setContactLocationContext({
      name: contactName || contactRelationship || 'контакта',
      relationshipType: contactRelationship,
    });
    const location = newContactPlaceOfBirth || {
      city: '',
      country: '',
      longitude: 0,
      latitude: 0,
    };
    setLocationForm({
      city: location.city,
      country: location.country,
      longitude: location.longitude,
      latitude: location.latitude,
    });
    setIsLocationModalOpen(true);
  };

  // Обработчики настроек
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
              {item.id !== 'data' && item.id !== 'context' && item.id !== 'contacts' && item.id !== 'settings' && (
                expandedMenuItem === item.id ? (
                  <ChevronDown size={20} className="profile-screen__menu-arrow" />
                ) : (
                  <ChevronRight size={20} className="profile-screen__menu-arrow" />
                )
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
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <MapPin size={22} className="profile-screen__my-data-icon" />
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                Место рождения
              </Typography>
            </div>
            <div className="profile-screen__my-data-content">
              <div
                className="profile-screen__my-data-location-wrapper"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleFieldClick('placeOfBirth', formatLocation(profile.placeOfBirth), e);
                }}
                onTouchStart={(e) => {
                  e.stopPropagation();
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleFieldClick('placeOfBirth', formatLocation(profile.placeOfBirth), e as any);
                  }
                }}
                aria-label="Выбрать место рождения"
              >
                <Typography 
                  variant="body" 
                  className="profile-screen__my-data-value profile-screen__my-data-value--location" 
                  as="div"
                >
                  {formatLocation(profile.placeOfBirth)}
                </Typography>
              </div>
            </div>
          </div>

          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <Calendar size={22} className="profile-screen__my-data-icon" />
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                Дата рождения
              </Typography>
            </div>
            <div className="profile-screen__my-data-content">
              {editingField === 'dateOfBirth' ? (
                <input
                  type="text"
                  className="profile-screen__my-data-input date-input"
                  value={editValue}
                  onChange={(e) => {
                    const formatted = formatDateInput(e.target.value);
                    setEditValue(formatted);
                  }}
                  onBlur={handleSaveField}
                  onKeyDown={handleKeyDown}
                  placeholder={getEditPlaceholder('dateOfBirth')}
                  inputMode="numeric"
                  maxLength={10}
                  autoFocus
                />
              ) : (
                <div 
                  className="profile-screen__my-data-value-wrapper"
                  onClick={(e) => handleFieldClick('dateOfBirth', profile.dateOfBirth || '', e)}
                >
                  <Typography 
                    variant="body" 
                    className="profile-screen__my-data-value" 
                    as="div"
                  >
                    {profile.dateOfBirth ? convertDateToDisplay(profile.dateOfBirth) : 'Нажмите для ввода даты'}
                  </Typography>
                </div>
              )}
            </div>
          </div>

          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <Clock size={22} className="profile-screen__my-data-icon" />
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                Время рождения
              </Typography>
            </div>
            <div className="profile-screen__my-data-content">
              {editingField === 'timeOfBirth' ? (
                <input
                  type="text"
                  className="profile-screen__my-data-input time-input"
                  value={editValue}
                  onChange={(e) => {
                    const formatted = formatTimeInput(e.target.value);
                    setEditValue(formatted);
                  }}
                  onBlur={handleSaveField}
                  onKeyDown={handleKeyDown}
                  placeholder={getEditPlaceholder('timeOfBirth')}
                  inputMode="numeric"
                  maxLength={5}
                  autoFocus
                />
              ) : (
                <div 
                  className="profile-screen__my-data-value-wrapper"
                  onClick={(e) => handleFieldClick('timeOfBirth', profile.timeOfBirth, e)}
                >
                  <Typography 
                    variant="body" 
                    className="profile-screen__my-data-value" 
                    as="div"
                  >
                    {profile.timeOfBirth}
                  </Typography>
                  <div className="profile-screen__rectified-tooltip">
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
              )}
              {rectificationAvailable ? (
                <button
                  type="button"
                  className="profile-screen__rectification-cta"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    navigate('/rectification');
                  }}
                >
                  Уточнить время рождения
                </button>
              ) : null}
            </div>
          </div>

          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <MapPin size={22} className="profile-screen__my-data-icon" />
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                Текущее местоположение
              </Typography>
            </div>
            <div className="profile-screen__my-data-content">
              <div
                className="profile-screen__my-data-location-wrapper"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleFieldClick('currentLocation', formatLocation(profile.currentLocation), e);
                }}
                onTouchStart={(e) => {
                  e.stopPropagation();
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleFieldClick('currentLocation', formatLocation(profile.currentLocation), e as any);
                  }
                }}
                aria-label="Выбрать текущее местоположение"
              >
                <Typography 
                  variant="body" 
                  className="profile-screen__my-data-value profile-screen__my-data-value--location" 
                  as="div"
                >
                  {formatLocation(profile.currentLocation)}
                </Typography>
              </div>
            </div>
          </div>
        </div>
      </Modal>

      {/* Модальное окно "Мой контекст" */}
      <Modal
        isOpen={isContextModalOpen}
        onClose={() => setIsContextModalOpen(false)}
        title="Мой контекст"
        fullScreen
        headerActions={
          <button 
            className="modal-header-add" 
            onClick={handleAddContext}
            aria-label="Добавить контекстную запись"
          >
            <Plus size={24} />
          </button>
        }
      >
        <ContextModal 
          contextEntries={contextEntries} 
          onDelete={(id) => {
            setContextEntries((prev) => prev.filter((entry) => entry.id !== id));
          }}
          onEdit={handleEditContext}
        />
      </Modal>

      {/* Модальное окно редактирования контекстной записи */}
      <Modal
        isOpen={isEditContextModalOpen}
        onClose={handleCancelEditContext}
        title="Редактировать контекстную запись"
        fullScreen
      >
        <div className="profile-screen__add-context-modal">
          {/* Дата */}
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <Calendar size={22} className="profile-screen__my-data-icon" />
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                Дата
              </Typography>
            </div>
            <div className="profile-screen__my-data-content">
              <input
                type="text"
                className="profile-screen__my-data-input date-input"
                value={newContextDate}
                onChange={(e) => handleDateChange(e.target.value, setNewContextDate)}
                placeholder="ДД-ММ-ГГГГ"
                inputMode="numeric"
                maxLength={10}
              />
            </div>
          </div>

          {/* Время */}
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <Clock size={22} className="profile-screen__my-data-icon" />
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                Время
              </Typography>
            </div>
            <div className="profile-screen__my-data-content">
              <input
                type="text"
                className="profile-screen__my-data-input time-input"
                value={newContextTime}
                onChange={(e) => handleTimeChange(e.target.value, setNewContextTime)}
                placeholder="HH:MM"
                inputMode="numeric"
                maxLength={5}
              />
            </div>
          </div>

          {/* Текст записи */}
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                Текст записи
              </Typography>
            </div>
            <div className="profile-screen__my-data-content">
              <textarea
                className="profile-screen__my-data-textarea"
                value={newContextText}
                onChange={(e) => setNewContextText(e.target.value)}
                placeholder="Введите текст контекстной записи..."
                rows={6}
              />
            </div>
          </div>

          {/* Влияние */}
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-content">
              <MultiSelect
                options={influenceOptions}
                selectedValues={newContextInfluences}
                onChange={setNewContextInfluences}
                placeholder="Выберите влияния..."
                label="Влияние"
              />
            </div>
          </div>

          {/* Теги */}
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-content">
              <TagsInput
                tags={newContextTags}
                onChange={setNewContextTags}
                placeholder="Введите тег и нажмите Enter..."
                label="Тэги"
              />
            </div>
          </div>

          {/* Эмоциональный фон */}
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-content">
              <MultiSelect
                options={emotionalBackgroundOptions}
                selectedValues={newContextEmotionalBackground}
                onChange={setNewContextEmotionalBackground}
                placeholder="Выберите эмоциональный фон..."
                label="Эмоциональный фон"
              />
            </div>
          </div>

          {/* Кнопки действий */}
          <div className="profile-screen__my-data-item profile-screen__my-data-item--actions">
            <div className="profile-screen__location-actions">
              <button
                className="profile-screen__location-button profile-screen__location-button--cancel"
                onClick={handleCancelEditContext}
              >
                Отмена
              </button>
              <button
                className="profile-screen__location-button profile-screen__location-button--save"
                onClick={handleUpdateContext}
                disabled={!newContextText.trim()}
              >
                Сохранить
              </button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Модальное окно добавления контекстной записи */}
      <Modal
        isOpen={isAddContextModalOpen}
        onClose={handleCancelAddContext}
        title="Новая контекстная запись"
        fullScreen
      >
        <div className="profile-screen__add-context-modal">
          {/* Дата */}
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <Calendar size={22} className="profile-screen__my-data-icon" />
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                Дата
              </Typography>
            </div>
            <div className="profile-screen__my-data-content">
              <input
                type="text"
                className="profile-screen__my-data-input date-input"
                value={newContextDate}
                onChange={(e) => handleDateChange(e.target.value, setNewContextDate)}
                placeholder="ДД-ММ-ГГГГ"
                inputMode="numeric"
                maxLength={10}
              />
            </div>
          </div>

          {/* Время */}
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <Clock size={22} className="profile-screen__my-data-icon" />
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                Время
              </Typography>
            </div>
            <div className="profile-screen__my-data-content">
              <input
                type="text"
                className="profile-screen__my-data-input time-input"
                value={newContextTime}
                onChange={(e) => handleTimeChange(e.target.value, setNewContextTime)}
                placeholder="HH:MM"
                inputMode="numeric"
                maxLength={5}
              />
            </div>
          </div>

          {/* Текст записи */}
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                Текст записи
              </Typography>
            </div>
            <div className="profile-screen__my-data-content">
              <textarea
                className="profile-screen__my-data-textarea"
                value={newContextText}
                onChange={(e) => setNewContextText(e.target.value)}
                placeholder="Введите текст контекстной записи..."
                rows={6}
              />
            </div>
          </div>

          {/* Влияние */}
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-content">
              <MultiSelect
                options={influenceOptions}
                selectedValues={newContextInfluences}
                onChange={setNewContextInfluences}
                placeholder="Выберите влияния..."
                label="Влияние"
              />
            </div>
          </div>

          {/* Теги */}
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-content">
              <TagsInput
                tags={newContextTags}
                onChange={setNewContextTags}
                placeholder="Введите тег и нажмите Enter..."
                label="Тэги"
              />
            </div>
          </div>

          {/* Эмоциональный фон */}
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-content">
              <MultiSelect
                options={emotionalBackgroundOptions}
                selectedValues={newContextEmotionalBackground}
                onChange={setNewContextEmotionalBackground}
                placeholder="Выберите эмоциональный фон..."
                label="Эмоциональный фон"
              />
            </div>
          </div>

          {/* Кнопки действий */}
          <div className="profile-screen__my-data-item profile-screen__my-data-item--actions">
            <div className="profile-screen__location-actions">
              <button
                className="profile-screen__location-button profile-screen__location-button--cancel"
                onClick={handleCancelAddContext}
              >
                Отмена
              </button>
              <button
                className="profile-screen__location-button profile-screen__location-button--save"
                onClick={handleSaveContext}
                disabled={!newContextText.trim()}
              >
                Сохранить
              </button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Модальное окно редактирования местоположения */}
      <Modal
        isOpen={isLocationModalOpen}
        onClose={handleCancelLocation}
        title={getLocationModalTitle()}
        fullScreen
        higherZIndex={editingLocationType === 'contactPlaceOfBirth'}
      >
        <div className="profile-screen__location-modal">
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                Страна
              </Typography>
            </div>
            <div className="profile-screen__my-data-content">
              <input
                type="text"
                className="profile-screen__my-data-input"
                value={locationForm.country}
                onChange={(e) => handleLocationFieldChange('country', e.target.value)}
                placeholder="Введите страну"
                autoFocus
              />
            </div>
          </div>

          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                Город
              </Typography>
            </div>
            <div className="profile-screen__my-data-content">
              <input
                type="text"
                className="profile-screen__my-data-input"
                value={locationForm.city}
                onChange={(e) => handleLocationFieldChange('city', e.target.value)}
                placeholder="Введите город"
              />
            </div>
          </div>

          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                Долгота
              </Typography>
            </div>
            <div className="profile-screen__my-data-content">
              <input
                type="number"
                step="any"
                className="profile-screen__my-data-input"
                value={locationForm.longitude}
                onChange={(e) => handleLocationFieldChange('longitude', parseFloat(e.target.value) || 0)}
                placeholder="Введите долготу"
              />
            </div>
          </div>

          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                Широта
              </Typography>
            </div>
            <div className="profile-screen__my-data-content">
              <input
                type="number"
                step="any"
                className="profile-screen__my-data-input"
                value={locationForm.latitude}
                onChange={(e) => handleLocationFieldChange('latitude', parseFloat(e.target.value) || 0)}
                placeholder="Введите широту"
              />
            </div>
          </div>

          <div className="profile-screen__my-data-item profile-screen__my-data-item--actions">
            <div className="profile-screen__location-actions">
              <button
                className="profile-screen__location-button profile-screen__location-button--cancel"
                onClick={handleCancelLocation}
              >
                Отмена
              </button>
              <button
                className="profile-screen__location-button profile-screen__location-button--save"
                onClick={handleSaveLocation}
              >
                Сохранить
              </button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Модальное окно "Мои контакты" */}
      <Modal
        isOpen={isContactsModalOpen}
        onClose={() => setIsContactsModalOpen(false)}
        title="Мои контакты"
        fullScreen
        headerActions={
          <button 
            className="modal-header-add" 
            onClick={handleAddContact}
            aria-label="Добавить контакт"
          >
            <Plus size={24} />
          </button>
        }
      >
        <ContactsModal 
          contacts={contacts} 
          onDelete={(id) => {
            setContacts((prev) => prev.filter((contact) => contact.id !== id));
          }}
        />
      </Modal>

      {/* Модальное окно добавления контакта */}
      <Modal
        isOpen={isAddContactModalOpen}
        onClose={handleCancelAddContact}
        title="Новый контакт"
        fullScreen
      >
        <div className="profile-screen__add-context-modal">
          {/* Тип отношений */}
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-content">
              <Select
                options={relationshipTypes}
                value={newContactRelationshipType}
                onChange={setNewContactRelationshipType}
                placeholder="Выберите тип отношений..."
                label="Тип отношений"
                searchable
              />
            </div>
          </div>

          {/* Имя */}
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                Имя
              </Typography>
            </div>
            <div className="profile-screen__my-data-content">
              <input
                type="text"
                className="profile-screen__my-data-input"
                value={newContactName}
                onChange={(e) => setNewContactName(e.target.value)}
                placeholder="Введите имя контакта"
                autoFocus
              />
            </div>
          </div>

          {/* Дата рождения */}
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <Calendar size={22} className="profile-screen__my-data-icon" />
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                Дата рождения
              </Typography>
            </div>
            <div className="profile-screen__my-data-content">
              <input
                type="text"
                className="profile-screen__my-data-input date-input"
                value={newContactDateOfBirth}
                onChange={(e) => handleDateChange(e.target.value, setNewContactDateOfBirth)}
                placeholder="ДД-ММ-ГГГГ"
                inputMode="numeric"
                maxLength={10}
              />
            </div>
          </div>

          {/* Время рождения */}
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <Clock size={22} className="profile-screen__my-data-icon" />
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                Время рождения
              </Typography>
            </div>
            <div className="profile-screen__my-data-content">
              <input
                type="text"
                className="profile-screen__my-data-input time-input"
                value={newContactTimeOfBirth}
                onChange={(e) => handleTimeChange(e.target.value, setNewContactTimeOfBirth)}
                placeholder="HH:MM"
                inputMode="numeric"
                maxLength={5}
              />
            </div>
          </div>

          {/* Место рождения */}
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <MapPin size={22} className="profile-screen__my-data-icon" />
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                Место рождения
              </Typography>
            </div>
            <div className="profile-screen__my-data-content">
              <button
                type="button"
                className="profile-screen__my-data-location-wrapper profile-screen__my-data-location-button"
                onClick={handleContactPlaceOfBirthClick}
                aria-label="Выбрать место рождения"
              >
                <Typography 
                  variant="body" 
                  className="profile-screen__my-data-value profile-screen__my-data-value--location" 
                  as="div"
                >
                  {newContactPlaceOfBirth 
                    ? formatLocation(newContactPlaceOfBirth)
                    : 'Нажмите для выбора места рождения'}
                </Typography>
              </button>
            </div>
          </div>

          {/* Кнопки действий */}
          <div className="profile-screen__my-data-item profile-screen__my-data-item--actions">
            <div className="profile-screen__location-actions">
              <button
                className="profile-screen__location-button profile-screen__location-button--cancel"
                onClick={handleCancelAddContact}
              >
                Отмена
              </button>
              <button
                className="profile-screen__location-button profile-screen__location-button--save"
                onClick={handleSaveContact}
                disabled={!newContactName.trim() || !newContactRelationshipType.trim()}
              >
                Сохранить
              </button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Модальное окно "Настройки" */}
      <Modal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        title="Настройки"
        fullScreen
      >
        <div className="profile-screen__my-data-modal">
          {/* УВЕДОМЛЕНИЯ */}
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <Bell size={22} className="profile-screen__my-data-icon" />
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                УВЕДОМЛЕНИЯ
              </Typography>
            </div>
          </div>

          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-content">
              <div className="profile-screen__settings-toggle-wrapper">
                <Typography variant="body" className="profile-screen__settings-toggle-label" as="div">
                  Уведомления о сложных транзитах
                </Typography>
                <Toggle
                  checked={settings.notifications.complexTransits}
                  onChange={(checked) => handleNotificationChange('complexTransits', checked)}
                />
              </div>
            </div>
          </div>

          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-content">
              <div className="profile-screen__settings-toggle-wrapper">
                <Typography variant="body" className="profile-screen__settings-toggle-label" as="div">
                  Напоминания о благоприятных днях
                </Typography>
                <Toggle
                  checked={settings.notifications.favorableDays}
                  onChange={(checked) => handleNotificationChange('favorableDays', checked)}
                />
              </div>
            </div>
          </div>

          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-content">
              <div className="profile-screen__settings-toggle-wrapper">
                <Typography variant="body" className="profile-screen__settings-toggle-label" as="div">
                  Уведомления из чата
                </Typography>
                <Toggle
                  checked={settings.notifications.chatMessages}
                  onChange={(checked) => handleNotificationChange('chatMessages', checked)}
                />
              </div>
            </div>
          </div>

          {/* ПРЕДПОЧТЕНИЯ ПО АНАЛИЗУ */}
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <BarChart3 size={22} className="profile-screen__my-data-icon" />
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                ПРЕДПОЧТЕНИЯ ПО АНАЛИЗУ
              </Typography>
            </div>
          </div>

          {/* Школа астрологии */}
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                Школа астрологии
              </Typography>
            </div>
            <div className="profile-screen__my-data-content">
              {ASTROLOGY_CATEGORIES.map((category) => (
                <div
                  key={category.id}
                  className="profile-screen__my-data-location-wrapper"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleAstrologySchoolClick(category.id as keyof AppSettings['analysisPreferences']['astrologySchool']);
                  }}
                  onTouchStart={(e) => {
                    e.stopPropagation();
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleAstrologySchoolClick(category.id as keyof AppSettings['analysisPreferences']['astrologySchool']);
                    }
                  }}
                  aria-label={`Выбрать школу астрологии для ${category.label}`}
                >
                  <div className="profile-screen__astrology-school-item-content">
                    <div>
                      <Typography variant="body" className="profile-screen__astrology-school-category-label" as="div">
                        {category.label}
                      </Typography>
                      <Typography variant="bodySmall" className="profile-screen__astrology-school-category-value" as="div">
                        {settings.analysisPreferences.astrologySchool[category.id as keyof AppSettings['analysisPreferences']['astrologySchool']]}
                      </Typography>
                    </div>
                    <ChevronRight size={20} className="profile-screen__astrology-school-chevron" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Аспекты для показа */}
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-content">
              <Select
                options={['Только мажорные', 'Все']}
                value={settings.analysisPreferences.aspectsToShow === 'major' ? 'Только мажорные' : 'Все'}
                onChange={(value) => handleAspectsChange(value === 'Только мажорные' ? 'major' : 'all')}
                placeholder="Выберите аспекты..."
                label="Аспекты для показа"
              />
            </div>
          </div>

          {/* Акцентировать в ответах */}
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-content">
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

          {/* КОНФИДЕНЦИАЛЬНОСТЬ И БЕЗОПАСНОСТЬ */}
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <Shield size={22} className="profile-screen__my-data-icon" />
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                КОНФИДЕНЦИАЛЬНОСТЬ И БЕЗОПАСНОСТЬ
              </Typography>
            </div>
          </div>

          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-content">
              <button
                className="profile-screen__my-data-location-wrapper profile-screen__my-data-location-button profile-screen__export-button"
                onClick={handleExportData}
              >
                <Download size={20} className="profile-screen__export-icon" />
                <Typography variant="body" className="profile-screen__export-label" as="div">
                  Экспорт моих данных
                </Typography>
              </button>
            </div>
          </div>

          {/* О ПРИЛОЖЕНИИ */}
          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <Info size={22} className="profile-screen__my-data-icon" />
              <Typography variant="body" className="profile-screen__my-data-label" as="div">
                О ПРИЛОЖЕНИИ
              </Typography>
            </div>
          </div>

          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <Typography variant="body" className="profile-screen__my-data-label profile-screen__my-data-label--normal" as="div">
                Версия
              </Typography>
            </div>
            <div className="profile-screen__my-data-content">
              <Typography variant="body" className="profile-screen__my-data-value" as="div">
                1.0.0
              </Typography>
            </div>
          </div>

          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-header">
              <Typography variant="body" className="profile-screen__my-data-label profile-screen__my-data-label--normal" as="div">
                Лицензия
              </Typography>
            </div>
            <div className="profile-screen__my-data-content">
              <Typography variant="body" className="profile-screen__my-data-value" as="div">
                Проприетарная
              </Typography>
            </div>
          </div>

          <div className="profile-screen__my-data-item">
            <div className="profile-screen__my-data-content">
              <Typography variant="bodySmall" className="profile-screen__disclaimer-text" as="div">
                Данное приложение предоставляет информацию в ознакомительных целях. 
                Результаты астрологического анализа не являются медицинскими, финансовыми 
                или юридическими рекомендациями. Используйте информацию на свой страх и риск.
              </Typography>
            </div>
          </div>
        </div>
      </Modal>

      {/* Модальное окно выбора школы астрологии */}
      <Modal
        isOpen={isAstrologySchoolModalOpen}
        onClose={() => {
          setIsAstrologySchoolModalOpen(false);
          setEditingCategory(null);
        }}
        title={editingCategory ? `Школа астрологии: ${ASTROLOGY_CATEGORIES.find(c => c.id === editingCategory)?.label}` : 'Школа астрологии'}
        fullScreen
        higherZIndex={true}
      >
        <div className="profile-screen__my-data-modal">
          {ASTROLOGY_SCHOOLS.map((school) => (
            <div
              key={school}
              className="profile-screen__my-data-item profile-screen__my-data-item--clickable"
              onClick={() => {
                if (editingCategory) {
                  handleAstrologySchoolChange(editingCategory, school);
                }
              }}
            >
              <div className="profile-screen__my-data-content">
                <div className="profile-screen__astrology-school-option-content">
                  <Typography 
                    variant="body" 
                    className={`profile-screen__astrology-school-option-text ${
                      editingCategory && settings.analysisPreferences.astrologySchool[editingCategory] === school 
                        ? 'profile-screen__astrology-school-option-text--selected' 
                        : ''
                    }`}
                    as="div"
                  >
                    {school}
                  </Typography>
                  {editingCategory && settings.analysisPreferences.astrologySchool[editingCategory] === school && (
                    <Check size={20} className="profile-screen__astrology-school-check" />
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
};

