import { forwardRef } from 'react';
import { Check } from 'lucide-react';

const Checkbox = forwardRef(({ label, error, className = '', ...rest }, ref) => {
  return (
    <div className="w-full">
      <label
        className={`inline-flex items-start gap-2 cursor-pointer ${className}`}
      >
        <div className="relative mt-0.5 shrink-0">
          <input
            ref={ref}
            type="checkbox"
            className="peer sr-only"
            {...rest}
          />
          <div
            className="
              w-4 h-4 rounded border border-gray-300 bg-white
              transition-colors duration-200
              peer-checked:bg-blue-600 peer-checked:border-blue-600
              peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 peer-focus-visible:ring-offset-1
              dark:border-gray-600 dark:bg-gray-800
              dark:peer-checked:bg-blue-500 dark:peer-checked:border-blue-500
              dark:peer-focus-visible:ring-blue-400 dark:peer-focus-visible:ring-offset-gray-900
            "
          >
            <Check className="w-4 h-4 text-white opacity-0 peer-checked:opacity-100 transition-opacity" />
          </div>
        </div>
        {label && (
          <span className="text-sm text-gray-700 dark:text-gray-300 select-none">
            {label}
          </span>
        )}
      </label>
      {error && <p className="mt-1 text-sm text-red-500 dark:text-red-400">{error}</p>}
    </div>
  );
});

Checkbox.displayName = 'Checkbox';
export default Checkbox;
