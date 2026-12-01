import { useEffect, useRef, useState } from 'react';
import { streamStaffOrderEvents } from '@/api/operations';

export default function useLiveStaffOrders(onOrderChange) {
  const onOrderChangeRef = useRef(onOrderChange);
  const [status, setStatus] = useState('connecting');
  const [error, setError] = useState('');

  useEffect(() => {
    onOrderChangeRef.current = onOrderChange;
  }, [onOrderChange]);

  useEffect(() => {
    const controller = new AbortController();
    let stopped = false;
    let retryTimer;
    let retryDelay = 1000;

    const connect = async () => {
      if (stopped) return;
      setStatus('connecting');
      try {
        await streamStaffOrderEvents({
          signal: controller.signal,
          onReady: () => {
            if (stopped) return;
            retryDelay = 1000;
            setStatus('connected');
            setError('');
            onOrderChangeRef.current(controller.signal);
          },
          onOrderChange: () => onOrderChangeRef.current(controller.signal),
        });
        if (!stopped) throw new Error('The live order connection ended unexpectedly.');
      } catch (connectionError) {
        if (stopped || controller.signal.aborted) return;
        setStatus('reconnecting');
        setError(connectionError instanceof Error
          ? connectionError.message
          : 'Unknown live order connection error.');
        retryTimer = window.setTimeout(connect, retryDelay);
        retryDelay = Math.min(retryDelay * 2, 30000);
      }
    };

    void connect();
    return () => {
      stopped = true;
      controller.abort();
      if (retryTimer) window.clearTimeout(retryTimer);
    };
  }, []);

  return { status, error };
}
