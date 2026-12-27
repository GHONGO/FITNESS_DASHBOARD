'use client';

import { createElement, useEffect, useRef } from 'react';

export default function ScrollReveal({
  children,
  as = 'div',
  className = '',
  threshold = 0.08,
  ...props
}) {
  const elementRef = useRef(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return undefined;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      element.classList.add('is-visible');
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          element.classList.add('is-visible');
          observer.unobserve(element);
        });
      },
      {
        threshold,
        rootMargin: '0px 0px -10% 0px',
      }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [threshold]);

  return createElement(
    as,
    {
      ref: elementRef,
      className: `scroll-reveal ${className}`.trim(),
      ...props,
    },
    children
  );
}
