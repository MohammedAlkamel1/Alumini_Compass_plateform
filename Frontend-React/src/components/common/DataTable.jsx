import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { TableSkeleton } from '../feedback/LoadingSkeleton';
import EmptyState from '../feedback/EmptyState';
import { Inbox } from 'lucide-react';

function SortIcon({ sortOrder }) {
  if (sortOrder === 'asc') return <ArrowUp className="w-4 h-4" />;
  if (sortOrder === 'desc') return <ArrowDown className="w-4 h-4" />;
  return <ArrowUpDown className="w-4 h-4" />;
}

export default function DataTable({
  columns = [],
  data = [],
  onSort,
  sortBy,
  sortOrder,
  loading = false,
  emptyMessage = 'No data found',
  onRowClick,
}) {
  if (loading) {
    return <TableSkeleton rows={5} cols={columns.length || 4} />;
  }

  if (!data || data.length === 0) {
    return (
      <EmptyState
        icon={Inbox}
        title="Empty"
        description={emptyMessage}
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
      <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
        <thead className="bg-gray-50 dark:bg-gray-800">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className={`
                  px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider
                  text-gray-500 dark:text-gray-400
                  ${col.sortable ? 'cursor-pointer select-none hover:text-gray-700 dark:hover:text-gray-200' : ''}
                `}
                onClick={() => {
                  if (col.sortable && onSort) {
                    onSort(col.key);
                  }
                }}
              >
                <div className="flex items-center gap-1">
                  {col.label}
                  {col.sortable && (
                    <SortIcon
                      sortOrder={sortBy === col.key ? sortOrder : null}
                    />
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
          {data.map((row, rowIdx) => (
            <tr
              key={row.id ?? rowIdx}
              className={`
                transition-colors
                ${onRowClick ? 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800' : ''}
              `}
              onClick={() => onRowClick?.(row)}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap"
                >
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
