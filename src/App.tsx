import React from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { useSwipeable } from 'react-swipeable';
import { MessageCircle, Calendar, Star, User } from 'lucide-react';
import { BottomNavigation, ProtectedRoute } from './components';
import type { NavigationItem } from './components/BottomNavigation';
import {
  ChatScreen,
  CalendarScreen,
  TemplatesScreen,
  ProfileScreen,
  BirthTimeRectificationScreen,
} from './screens';
import './App.css';

const AppContent: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const navigationItems: NavigationItem[] = [
    { id: 'chat', label: 'Чат', icon: <MessageCircle size={24} />, path: '/' },
    { id: 'calendar', label: 'Календарь', icon: <Calendar size={24} />, path: '/calendar' },
    { id: 'templates', label: 'Шаблоны', icon: <Star size={24} />, path: '/templates' },
    { id: 'profile', label: 'Профиль', icon: <User size={24} />, path: '/profile' },
  ];

  const getActiveItemId = (): string => {
    const path = location.pathname;
    if (path === '/') return 'chat';
    if (path === '/calendar') return 'calendar';
    if (path === '/templates') return 'templates';
    if (path === '/profile') return 'profile';
    return 'chat';
  };

  const handleNavigationClick = (_itemId: string, path: string) => {
    navigate(path);
  };

  const handleSwipeLeft = () => {
    const currentIndex = navigationItems.findIndex(item => item.id === getActiveItemId());
    if (currentIndex < navigationItems.length - 1) {
      navigate(navigationItems[currentIndex + 1].path);
    }
  };

  const handleSwipeRight = () => {
    const currentIndex = navigationItems.findIndex(item => item.id === getActiveItemId());
    if (currentIndex > 0) {
      navigate(navigationItems[currentIndex - 1].path);
    }
  };

  const swipeHandlers = useSwipeable({
    onSwipedLeft: handleSwipeLeft,
    onSwipedRight: handleSwipeRight,
    trackMouse: true,
  });

  const hideBottomNav = location.pathname === '/rectification';

  return (
    <div
      className={`app${location.pathname.startsWith('/rectification') ? ' app--page-scroll' : ''}`}
      {...swipeHandlers}
    >
      <Routes>
        <Route path="/" element={<ChatScreen />} />
        <Route path="/calendar" element={<CalendarScreen />} />
        <Route path="/templates" element={<TemplatesScreen />} />
        <Route path="/profile" element={<ProfileScreen />} />
        <Route
          path="/rectification"
          element={
            <ProtectedRoute>
              <BirthTimeRectificationScreen />
            </ProtectedRoute>
          }
        />
      </Routes>

      {!hideBottomNav && (
        <BottomNavigation
          items={navigationItems}
          activeItemId={getActiveItemId()}
          onItemClick={handleNavigationClick}
        />
      )}
    </div>
  );
};

const App: React.FC = () => {
  return (
    <Router>
      <AppContent />
    </Router>
  );
};

export default App;

