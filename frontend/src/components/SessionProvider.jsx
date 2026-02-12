'use client';

import { useEffect } from 'react';
import { ensureSession } from '../lib/api';

export default function SessionProvider({ children }) {
  useEffect(() => {
    ensureSession().catch(() => {
      // Session creation failed; will retry on next API call
    });
  }, []);

  return children;
}
