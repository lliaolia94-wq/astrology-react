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
  placeOfBirth: Location;
  timeOfBirth: string;
  isTimeRectified: boolean;
  currentLocation: Location;
}

