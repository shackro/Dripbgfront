import { useCallback, useEffect, useState } from 'react';
import { fetchPromotions } from '@/api/cms';

export default function usePromotions() {
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    fetchPromotions({ signal: controller.signal })
      .then(setPromotions)
      .catch((fetchError) => {
        if (fetchError.name !== 'AbortError') {
          setPromotions([]);
          setError(fetchError.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [reloadKey]);

  const retry = useCallback(() => setReloadKey((key) => key + 1), []);

  return { promotions, loading, error, retry };
}
