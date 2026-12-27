import { useSyncExternalStore } from 'react';

/**
 * Custom hook that determines if the current screen width is less than the specified mobile width.
 *
 * It asks the browser through a media query instead of comparing `window.innerWidth` after a `resize` event: the browser
 * evaluates the query once the new size is in place and tells us exactly when the answer flips, so a phone that is rotated
 * (or a window that is resized) switches layout straight away and never keeps a stale answer.
 *
 * @param {number} mobileWidth - The breakpoint width to determine mobile size.
 * @returns {boolean} - Returns true if the current screen width is less than the specified mobile width, otherwise false.
 */

export const useScreenWidth = (mobileWidth: number) => {
  // "Less than mobileWidth" is "at most just under it" (the 0.02 keeps fractional widths from falling in between)
  const query = `(max-width: ${mobileWidth - 0.02}px)`;

  return useSyncExternalStore(
    (onChange) => {
      const mediaQueryList = window.matchMedia(query);
      mediaQueryList.addEventListener('change', onChange);
      return () => mediaQueryList.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
  );
};
