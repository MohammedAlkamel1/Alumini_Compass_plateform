import { ChevronDown, ChevronUp } from 'lucide-react';

export default function FilterPanel({ children, isOpen, onClose }) {
  return (
    <div className="border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800">
      <button
        onClick={() => onClose?.()}
        className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <span>Filters</span>
        {isOpen ? (
          <ChevronUp className="w-4 h-4 text-gray-400" />
        ) : (
          <ChevronDown className="w-4 h-4 text-gray-400" />
        )}
      </button>
      {isOpen && (
        <div className="px-4 pb-4 border-t border-gray-200 dark:border-gray-700 pt-3">
          <div className="flex flex-wrap gap-3">{children}</div>
        </div>
      )}
    </div>
  );
}
