/**
 * Общие типы для приложения
 */

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
}

export interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: string;
}

export interface Template {
  id: string;
  title: string;
  description: string;
  category: string;
  icon: string;
  isFavorite: boolean;
}

export interface Location {
  city: string;
  country: string;
  longitude: number;
  latitude: number;
}

export interface UserProfile {
  username: string;
  dateOfBirth?: string; // Дата рождения в формате YYYY-MM-DD
  placeOfBirth: Location;
  timeOfBirth: string;
  isTimeRectified: boolean;
  currentLocation: Location;
}

export interface ContextEntry {
  id: string;
  date: string; // Дата в формате YYYY-MM-DD
  time: string; // Время в формате HH:MM
  text: string;
  influences: string[]; // Множественный список влияний
  tags: string[]; // Массив тегов (без #, они добавляются при отображении)
  emotionalBackground: string[]; // Множественный список эмоционального фона
  createdAt: string; // ISO date string для сортировки
}

export interface Contact {
  id: string;
  name: string;
  relationshipType: string; // Тип отношений: Отец, сын, мать, дочь и т.д.
  dateOfBirth?: string; // Дата рождения в формате YYYY-MM-DD
  timeOfBirth?: string; // Время рождения в формате HH:MM
  placeOfBirth?: Location; // Место рождения
}

export interface AppSettings {
  notifications: {
    complexTransits: boolean;
    favorableDays: boolean;
    chatMessages: boolean;
  };
  analysisPreferences: {
    astrologySchool: {
      family: string;
      children: string;
      career: string;
      health: string;
    };
    aspectsToShow: 'major' | 'all';
    accentInResponses: 'psychology' | 'practical' | 'astrological';
  };
}

export const ASTROLOGY_SCHOOLS = [
  'Основная настройка',
  'А.Подводный',
  'Арайро',
  'Эзотерическая',
  'Классическая',
] as const;

export const ASTROLOGY_CATEGORIES = [
  { id: 'family', label: 'Семья' },
  { id: 'children', label: 'Дети' },
  { id: 'career', label: 'Карьера' },
  { id: 'health', label: 'Здоровье' },
] as const;

