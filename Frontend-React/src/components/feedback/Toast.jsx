import toast from 'react-hot-toast';

export { toast };

export function showSuccess(msg) {
  toast.success(msg, {
    style: { background: '#16a34a', color: '#fff' },
  });
}

export function showError(msg) {
  toast.error(msg, {
    style: { background: '#dc2626', color: '#fff' },
  });
}

export function showWarning(msg) {
  toast(msg, {
    icon: '⚠️',
    style: { background: '#ca8a04', color: '#fff' },
  });
}

export function showLoading(msg) {
  return toast.loading(msg);
}

export function dismissToast(id) {
  toast.dismiss(id);
}
