'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

// Runs a server action, keeps its message and reloads the page data.
export function useAction() {
  const router = useRouter();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function act(request, success = '') {
    setMessage('');
    setBusy(true);
    try {
      const result = await request();
      if (result.error) {
        setMessage(result.error);
        return false;
      }
      setMessage(success);
      router.refresh();
      return true;
    } catch {
      setMessage('Something went wrong. Please try again.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { act, busy, message };
}
