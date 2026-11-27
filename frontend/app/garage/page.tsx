'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { DEFAULT_GARAGE_SITE, sitePath } from '@/src/lib/sites';

export default function GarageIndexPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace(sitePath(DEFAULT_GARAGE_SITE));
  }, [router]);

  return null;
}
