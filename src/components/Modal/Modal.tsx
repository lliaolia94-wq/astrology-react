import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { Typography } from '../../design-system/components';
import './Modal.css';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  fullScreen?: boolean;
  headerActions?: React.ReactNode;
  higherZIndex?: boolean; // Для модальных окон, которые должны быть поверх других
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, fullScreen = false, headerActions, higherZIndex = false }) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const overlayStyle: React.CSSProperties = higherZIndex ? { zIndex: 2000 } : {};

  return (
    <div 
      className={`modal-overlay ${fullScreen ? 'modal-overlay--fullscreen' : ''}`} 
      onClick={handleOverlayClick}
      style={overlayStyle}
    >
      <div className={`modal-content ${fullScreen ? 'modal-content--fullscreen' : ''}`}>
        <div className="modal-header">
          <Typography variant="h4" className="modal-title">
            {title}
          </Typography>
          <div className="modal-header-actions">
            {headerActions}
            <button className="modal-close" onClick={onClose} aria-label="Закрыть">
              <X size={24} />
            </button>
          </div>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
};

