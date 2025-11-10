import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useSwipeable } from 'react-swipeable';
import { ChevronDown } from 'lucide-react';
import { Typography } from '../../design-system/components';
import './CalendarScreen.css';

export type EventColor = 'pink' | 'yellow' | 'blue' | 'orange';

export interface CalendarEvent {
  id: string;
  date: number;
  title: string;
  time: string; // Время начала в формате "HH:mm"
  endTime?: string; // Время окончания в формате "HH:mm" (опционально)
  color: EventColor;
  hasNotification?: boolean;
}

interface Day {
  date: number;
  eventColor: EventColor | null;
  isToday: boolean;
}

const MONTHS = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
];

export const CalendarScreen: React.FC = () => {
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth());
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false);
  const monthScrollRef = useRef<HTMLDivElement>(null);
  const yearDropdownRef = useRef<HTMLDivElement>(null);
  
  const currentMonth = selectedMonth;
  const currentYear = selectedYear;
  
  // Генерируем список лет (от текущего - 10 до текущего + 10)
  const availableYears = useMemo(() => {
    const years: number[] = [];
    const currentYearValue = currentDate.getFullYear();
    for (let i = currentYearValue - 10; i <= currentYearValue + 10; i++) {
      years.push(i);
    }
    return years;
  }, [currentDate]);

  // Пример событий - в реальном приложении это будет приходить из API или состояния
  const [events] = useState<CalendarEvent[]>([
    { id: '1', date: 4, title: 'Spirited Sermons Cocktail', time: '23:50', endTime: '01:30', color: 'pink', hasNotification: true },
    { id: '2', date: 6, title: 'Tortilla and Salsa Party', time: '19:45', endTime: '22:00', color: 'yellow', hasNotification: true },
    { id: '3', date: 9, title: 'Carousel London Presents', time: '10:00', endTime: '12:00', color: 'blue', hasNotification: true },
    { id: '6', date: 10, title: 'Вечерний концерт', time: '20:00', endTime: '23:00', color: 'blue', hasNotification: true },
    { id: '4', date: 24, title: 'Camden Beach Party 2015', time: '18:00', endTime: '23:00', color: 'orange', hasNotification: true },
    { id: '7', date: 25, title: 'После вечеринки', time: '22:00', endTime: '02:00', color: 'orange', hasNotification: true },
    { id: '5', date: 26, title: 'Summer Music Festival', time: '14:30', endTime: '18:00', color: 'blue', hasNotification: true },
  ]);

  // Генерация календаря
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  // getDay() возвращает 0 для воскресенья, 1 для понедельника и т.д.
  // Преобразуем: понедельник = 0, вторник = 1, ..., воскресенье = 6
  const firstDayOfMonthRaw = new Date(currentYear, currentMonth, 1).getDay();
  const firstDayOfMonth = firstDayOfMonthRaw === 0 ? 6 : firstDayOfMonthRaw - 1;
  
  const days: Day[] = useMemo(() => {
    const daysArray: Day[] = [];
    
    // Заполняем пустые дни в начале месяца (календарь начинается с понедельника)
    for (let i = 0; i < firstDayOfMonth; i++) {
      daysArray.push({ date: 0, eventColor: null, isToday: false });
    }
    
    // Заполняем дни месяца
    for (let i = 1; i <= daysInMonth; i++) {
      const isToday = i === currentDate.getDate() && currentMonth === currentDate.getMonth() && currentYear === currentDate.getFullYear();
      // Находим все события для этого дня
      const dayEvents = events.filter(e => e.date === i);
      // Определяем цвет дня: если несколько событий, берем первое (можно изменить логику)
      // Цвет определяется общей концепцией календаря - каждый тип события имеет свой цвет
      const eventColor = dayEvents.length > 0 ? dayEvents[0].color : null;
      daysArray.push({
        date: i,
        eventColor,
        isToday,
      });
    }
    
    return daysArray;
  }, [currentYear, currentMonth, daysInMonth, firstDayOfMonth, events, currentDate]);

  // Прокрутка к выбранному месяцу
  useEffect(() => {
    if (monthScrollRef.current) {
      const scrollContainer = monthScrollRef.current;
      const selectedMonthElement = scrollContainer.querySelector(`[data-month="${selectedMonth}"][data-year="${selectedYear}"]`) as HTMLElement;
      if (selectedMonthElement) {
        const containerWidth = scrollContainer.offsetWidth;
        const elementLeft = selectedMonthElement.offsetLeft;
        const elementWidth = selectedMonthElement.offsetWidth;
        scrollContainer.scrollLeft = elementLeft - (containerWidth / 2) + (elementWidth / 2);
      }
    }
  }, [selectedMonth, selectedYear]);

  // Определяем моновыделения для соседних ячеек одного цвета
  const isMerged = (index: number, color: EventColor | null): boolean => {
    if (!color || days[index].date === 0) return false;
    
    const col = index % 7;
    
    // Проверяем левую ячейку
    if (col > 0) {
      const leftIndex = index - 1;
      if (days[leftIndex].eventColor === color && days[leftIndex].date !== 0) {
        return true;
      }
    }
    
    // Проверяем правую ячейку
    if (col < 6) {
      const rightIndex = index + 1;
      if (days[rightIndex] && days[rightIndex].eventColor === color && days[rightIndex].date !== 0) {
        return true;
      }
    }
    
    return false;
  };

  const getMergedClassName = (index: number, color: EventColor | null): string => {
    if (!color || days[index].date === 0) return '';
    
    const col = index % 7;
    const classes: string[] = [];
    
    // Проверяем левую ячейку
    if (col > 0) {
      const leftIndex = index - 1;
      if (days[leftIndex].eventColor === color && days[leftIndex].date !== 0) {
        classes.push('calendar-screen__day--merged-left');
      }
    }
    
    // Проверяем правую ячейку
    if (col < 6) {
      const rightIndex = index + 1;
      if (days[rightIndex] && days[rightIndex].eventColor === color && days[rightIndex].date !== 0) {
        classes.push('calendar-screen__day--merged-right');
      }
    }
    
    return classes.join(' ');
  };

  const getDayClassName = (day: Day, index: number) => {
    const classes = ['calendar-screen__day'];
    if (day.date === 0) classes.push('calendar-screen__day--empty');
    if (day.eventColor) {
      classes.push(`calendar-screen__day--${day.eventColor}`);
      classes.push(getMergedClassName(index, day.eventColor));
    }
    if (day.isToday) classes.push('calendar-screen__day--today');
    return classes.join(' ');
  };

  const weekDays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

  // Фильтруем и сортируем события: если выбран день - показываем события этого дня, иначе все события текущего месяца
  const displayedEvents = useMemo(() => {
    let filteredEvents = events;
    
    // Если выбран день, показываем только события этого дня
    if (selectedDay !== null) {
      filteredEvents = events.filter(e => 
        e.date === selectedDay && 
        // Также проверяем, что событие относится к текущему месяцу и году
        // (в реальном приложении события должны иметь месяц и год)
        true
      );
    } else {
      // Если день не выбран, показываем все события текущего месяца
      // В текущей реализации события имеют только date (число дня), поэтому показываем все
      filteredEvents = events;
    }
    
    // Сортируем по времени события
    return [...filteredEvents].sort((a, b) => {
      // Сначала по дате
      if (a.date !== b.date) {
        return a.date - b.date;
      }
      // Затем по времени (если события в один день)
      const timeA = a.time.split(':').map(Number);
      const timeB = b.time.split(':').map(Number);
      if (timeA[0] !== timeB[0]) {
        return timeA[0] - timeB[0];
      }
      return timeA[1] - timeB[1];
    });
  }, [events, selectedDay]);

  // Генерируем список месяцев для прокрутки (выбранный год + предыдущий и следующий)
  const monthsList = useMemo(() => {
    const months: Array<{ month: number; year: number; label: string }> = [];
    const startYear = selectedYear - 1;
    const endYear = selectedYear + 1;
    
    for (let year = startYear; year <= endYear; year++) {
      for (let month = 0; month < 12; month++) {
        months.push({
          month,
          year,
          label: MONTHS[month],
        });
      }
    }
    
    return months;
  }, [selectedYear]);


  const handleMonthClick = (month: number, year: number) => {
    setSelectedMonth(month);
    setSelectedYear(year);
    setSelectedDay(null); // Сбрасываем выбранный день при смене месяца
  };

  const handleYearSelect = (year: number) => {
    setSelectedYear(year);
    setIsYearDropdownOpen(false);
    setSelectedDay(null); // Сбрасываем выбранный день при смене года
  };

  const handleDayClick = (day: number) => {
    // Если кликнули на уже выбранный день - снимаем выбор
    if (selectedDay === day) {
      setSelectedDay(null);
    } else {
      setSelectedDay(day);
    }
  };

  const handleSwipeLeft = () => {
    // Переход к следующему месяцу
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear(selectedYear + 1);
    } else {
      setSelectedMonth(selectedMonth + 1);
    }
    setSelectedDay(null);
  };

  const handleSwipeRight = () => {
    // Переход к предыдущему месяцу
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear(selectedYear - 1);
    } else {
      setSelectedMonth(selectedMonth - 1);
    }
    setSelectedDay(null);
  };

  const swipeHandlers = useSwipeable({
    onSwipedLeft: handleSwipeLeft,
    onSwipedRight: handleSwipeRight,
    trackMouse: true,
  });

  // Закрываем выпадающий список при клике вне его
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (
        yearDropdownRef.current &&
        !yearDropdownRef.current.contains(target) &&
        !target.closest('.calendar-screen__year-selector')
      ) {
        setIsYearDropdownOpen(false);
      }
    };

    if (isYearDropdownOpen) {
      // Используем небольшую задержку, чтобы не закрывать сразу при открытии
      setTimeout(() => {
        document.addEventListener('mousedown', handleClickOutside);
      }, 0);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isYearDropdownOpen]);

  return (
    <div className="calendar-screen" {...swipeHandlers}>
      {/* Панель выбора года */}
      <div className="calendar-screen__year-selector">
        <button
          className="calendar-screen__year-button"
          onClick={() => setIsYearDropdownOpen(!isYearDropdownOpen)}
          aria-label="Выбрать год"
        >
          <svg 
            className="calendar-screen__year-icon-left"
            width="16" 
            height="12" 
            viewBox="0 0 16 12" 
            fill="none" 
            xmlns="http://www.w3.org/2000/svg"
          >
            <line x1="2" y1="3" x2="14" y2="3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            <line x1="2" y1="9" x2="14" y2="9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          <Typography variant="body" className="calendar-screen__year-text">
            {selectedYear}
          </Typography>
          <ChevronDown 
            size={20} 
            className={`calendar-screen__year-icon ${isYearDropdownOpen ? 'calendar-screen__year-icon--open' : ''}`}
          />
        </button>
        
        {isYearDropdownOpen && (
          <div className="calendar-screen__year-dropdown" ref={yearDropdownRef}>
            <div className="calendar-screen__year-dropdown-content">
              {availableYears.map((year) => (
                <button
                  key={year}
                  className={`calendar-screen__year-option ${
                    year === selectedYear ? 'calendar-screen__year-option--active' : ''
                  }`}
                  onClick={() => handleYearSelect(year)}
                >
                  <Typography variant="body" className="calendar-screen__year-option-text" as="div">
                    {year}
                  </Typography>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Прокрутка месяцев */}
      <div className="calendar-screen__months-scroll" ref={monthScrollRef}>
        <div className="calendar-screen__months-container">
          {monthsList.map(({ month, year, label }) => {
            const isCurrent = month === currentMonth && year === currentYear;
            const isTodayMonth = month === currentDate.getMonth() && year === currentDate.getFullYear();
            
            return (
              <button
                key={`${year}-${month}`}
                data-month={month}
                data-year={year}
                className={`calendar-screen__month-item ${isCurrent ? 'calendar-screen__month-item--current' : ''} ${isTodayMonth ? 'calendar-screen__month-item--today' : ''}`}
                onClick={() => handleMonthClick(month, year)}
              >
                <Typography variant="body" className="calendar-screen__month-text">
                  {label}
                </Typography>
              </button>
            );
          })}
        </div>
      </div>

      <div className="calendar-screen__grid">
        {weekDays.map((day) => (
          <div key={day} className="calendar-screen__weekday">
            <Typography variant="caption" className="calendar-screen__weekday-text">
              {day}
            </Typography>
          </div>
        ))}
        {days.map((day, index) => {
          const merged = isMerged(index, day.eventColor);
          const isSelected = selectedDay === day.date;
          return (
            <button
              key={index}
              className={`${getDayClassName(day, index)} ${isSelected ? 'calendar-screen__day--selected' : ''}`}
              disabled={day.date === 0}
              onClick={() => day.date !== 0 && handleDayClick(day.date)}
            >
              {day.date !== 0 && day.eventColor && !merged && (
                <span className="calendar-screen__day-circle">
                  <Typography variant="bodySmall" className="calendar-screen__day-number">
                    {day.date}
                  </Typography>
                </span>
              )}
              {day.date !== 0 && day.eventColor && merged && (
                <>
                  <span className="calendar-screen__day-merged-highlight"></span>
                  <Typography variant="bodySmall" className="calendar-screen__day-number">
                    {day.date}
                  </Typography>
                </>
              )}
              {day.date !== 0 && !day.eventColor && (
                <Typography variant="bodySmall" className="calendar-screen__day-number">
                  {day.date}
                </Typography>
              )}
            </button>
          );
        })}
      </div>

      <div className="calendar-screen__events">
        {displayedEvents.length === 0 ? (
          <div className="calendar-screen__events-empty">
            <Typography variant="body" className="calendar-screen__events-empty-text">
              {selectedDay 
                ? `На ${selectedDay} число нет событий` 
                : 'Выберите день, чтобы увидеть события'}
            </Typography>
          </div>
        ) : (
          displayedEvents.map((event) => (
          <div key={event.id} className={`calendar-screen__event calendar-screen__event--${event.color}`}>
            <div className={`calendar-screen__event-date calendar-screen__event-date--${event.color}`}>
              <Typography variant="bodySmall" className="calendar-screen__event-date-text">
                {event.date}
              </Typography>
            </div>
            <div className="calendar-screen__event-content">
              <div className="calendar-screen__event-header">
                <Typography variant="body" className="calendar-screen__event-title">
                  {event.title}
                </Typography>
                <Typography variant="caption" className="calendar-screen__event-time">
                  {event.time}{event.endTime ? ` - ${event.endTime}` : ''}
                </Typography>
              </div>
            </div>
            {event.hasNotification && (
              <div className="calendar-screen__event-notification">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M8 1.33333C5.78933 1.33333 4 3.12267 4 5.33333V8.66667L2.66667 10V11.3333H13.3333V10L12 8.66667V5.33333C12 3.12267 10.2107 1.33333 8 1.33333ZM8 14.6667C8.73638 14.6667 9.33333 14.0697 9.33333 13.3333H6.66667C6.66667 14.0697 7.26362 14.6667 8 14.6667Z" fill="currentColor"/>
                </svg>
              </div>
            )}
          </div>
        ))
        )}
      </div>
    </div>
  );
};

