import { useEffect, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

const sideClasses = {
  left: {
    panel: 'left-0',
    initial: '-translate-x-full',
    final: 'translate-x-0',
  },
  right: {
    panel: 'right-0',
    initial: 'translate-x-full',
    final: 'translate-x-0',
  },
};

export default function Drawer({ isOpen, onClose, title, children, side = 'right' }) {
  const [visible, setVisible] = useState(false);
  const [animating, setAnimating] = useState(false);
  const sideConfig = sideClasses[side] || sideClasses.right;

  useEffect(() => {
    if (isOpen) {
      setVisible(true);
      requestAnimationFrame(() => setAnimating(true));
    } else {
      setAnimating(false);
      const timer = setTimeout(() => setVisible(false), 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const handleClose = useCallback(() => {
    if (onClose) onClose();
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => {
      if (e.key === 'Escape') handleClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isOpen, handleClose]);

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

  if (!visible) return null;

  return createPortal(
    <div className="fixed inset-0 z-50">
      <div
        className={`
          fixed inset-0 bg-black/50 dark:bg-black/60
          transition-opacity duration-300
          ${animating ? 'opacity-100' : 'opacity-0'}
        `}
        onClick={handleClose}
      />
      <div
        className={`
          fixed top-0 bottom-0 w-80 max-w-full
          bg-white dark:bg-gray-800 shadow-xl
          transition-transform duration-300 ease-in-out
          ${sideConfig.panel}
          ${animating ? sideConfig.final : sideConfig.initial}
        `}
      >
        <div className="flex items-center justify-between px-4 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            {title}
          </h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors rounded-lg p-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
            aria-label="Close drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 overflow-y-auto h-[calc(100%-60px)]">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
