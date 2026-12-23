import { getToken } from './api';

const csrf = () => document.cookie.split('; ').find((part) => part.startsWith('risy_csrf='))?.split('=').slice(1).join('=') || '';

export async function downloadFile(path: string, method = 'GET', filename = 'file.pdf') {
  const response = await fetch(`/api/admin${path}`, { method, credentials: 'same-origin', headers: getToken() ? { Authorization: `Bearer ${getToken()}` } : { 'x-csrf-token': csrf() } });
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.error || 'The file could not be created.');
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
