'use client';

import { useEffect, useState } from 'react';

export function useIntersectionObserver(rootMargin = '300px') {
  const [target, setTarget] = useState<Element | null>(null);
  const [isIntersecting, setIsIntersecting] = useState(false);

  useEffect(() => {
    if (!target || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setIsIntersecting(entry.isIntersecting), { rootMargin });
    observer.observe(target);
    return () => observer.disconnect();
  }, [rootMargin, target]);

  return { setTarget, isIntersecting };
}
