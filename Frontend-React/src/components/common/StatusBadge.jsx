import Badge from './Badge';

const defaultMapping = {
  pending: 'warning',
  confirmed: 'success',
  rejected: 'danger',
  cancelled: 'default',
  completed: 'info',
};

export default function StatusBadge({ status, mapping }) {
  const colorMap = mapping || defaultMapping;
  const variant = colorMap[status?.toLowerCase()] || 'default';

  return <Badge variant={variant}>{status}</Badge>;
}
