import { useEffect, useState } from 'react';
import { getSessionUser } from './session';

// Missing permissions never grant access. Only an explicit superuser bypasses checks.
export function canAccess(user, code) {
  if (!user) return false;
  if (user.is_superuser === true) return true;
  const permissions = user.permissions ?? user.role?.permissions ?? [];
  return Array.isArray(permissions) && permissions.some(permission =>
    (typeof permission === 'string' ? permission : permission?.code) === code);
}

export function useAccess() {
  const [, refresh] = useState(0);
  useEffect(() => {
    const update = () => refresh(value => value + 1);
    window.addEventListener('agronex:user-updated', update);
    return () => window.removeEventListener('agronex:user-updated', update);
  }, []);
  const user = getSessionUser();
  return code => canAccess(user, code);
}
