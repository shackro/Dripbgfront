import { useCallback, useEffect, useState } from 'react';
import { fetchMenuData } from '@/api/cms';

export default function useMenuData() {
  const [menu, setMenu] = useState({ categories: [], items: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    fetchMenuData({ signal: controller.signal })
      .then(setMenu)
      .catch((fetchError) => {
        if (fetchError.name !== 'AbortError') setError(fetchError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [reloadKey]);

  const retry = useCallback(() => setReloadKey((key) => key + 1), []);

  return {
    categories: menu.categories,
    menuItems: menu.items,
    loading,
    error,
    retry,
  };
}
