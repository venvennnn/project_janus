'use client';

import { useEffect, type ReactNode } from 'react';
import { startSiteMotion } from './motion';

export function MotionRoot({ children }: { children: ReactNode }) {
  useEffect(() => startSiteMotion(), []);
  return children;
}
