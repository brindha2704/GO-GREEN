import { useEffect } from 'react';

/**
 * Custom hook to trigger scroll-based entrance animations using the native IntersectionObserver API.
 * Observes elements with the class `.reveal-on-scroll` and adds `.is-revealed`.
 * Automatically listens for DOM updates (e.g. async product loading) via MutationObserver.
 * Automatically respects `prefers-reduced-motion`.
 */
export function useScrollReveal() {
  useEffect(() => {
    // Respect user's motion preferences
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const activeObservers = new Set();

    const observeElements = () => {
      const elements = document.querySelectorAll('.reveal-on-scroll:not(.is-revealed)');
      if (elements.length === 0) return;

      if (prefersReducedMotion || !('IntersectionObserver' in window)) {
        elements.forEach((el) => el.classList.add('is-revealed'));
        return;
      }

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-revealed');
              observer.unobserve(entry.target);
            }
          });
        },
        {
          rootMargin: '0px 0px -40px 0px',
          threshold: 0.12,
        }
      );

      activeObservers.add(observer);
      elements.forEach((el) => observer.observe(el));
    };

    // Initial check
    observeElements();

    // Catch asynchronously rendered elements (e.g., product lists after API resolves)
    const mutationObserver = new MutationObserver(() => {
      observeElements();
    });

    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      mutationObserver.disconnect();
      activeObservers.forEach((obs) => obs.disconnect());
      activeObservers.clear();
    };
  }, []);
}

export default useScrollReveal;

