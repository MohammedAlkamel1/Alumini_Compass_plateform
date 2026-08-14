export default function Tabs({ tabs = [], activeTab, onChange }) {
  return (
    <div className="border-b border-gray-200 dark:border-gray-700">
      <nav className="flex gap-1 -mb-px" role="tablist">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange?.(tab.id)}
              className={`
                inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium
                border-b-2 transition-colors duration-200
                focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-inset
                ${
                  isActive
                    ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:border-gray-600'
                }
              `.trim()}
            >
              {Icon && <Icon className="w-4 h-4" />}
              {tab.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
