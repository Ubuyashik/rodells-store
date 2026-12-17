import { useEffect, useRef } from 'react';

/**
 * Global USB / Bluetooth keyboard-wedge barcode scanner listener.
 * Detects rapid bursts of printable characters (< 70ms between keys) ending in Enter,
 * allowing hardware scanners to work even when the input field is not focused.
 */
export default function useHardwareScanner({
  enabled = true,
  minLength = 4,
  maxIntervalMs = 70,
  onScan,
}) {
  const bufferRef = useRef('');
  const lastKeyTimeRef = useRef(0);
  const onScanRef = useRef(onScan);

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    if (!enabled) return undefined;

    const resetBuffer = () => {
      bufferRef.current = '';
      lastKeyTimeRef.current = 0;
    };

    const handleKeyDown = (event) => {
      // Ignore if the user is actively typing inside a form field
      const tag = event.target?.tagName?.toLowerCase();
      const isEditable =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        event.target?.isContentEditable;

      if (isEditable) {
        resetBuffer();
        return;
      }

      if (event.ctrlKey || event.altKey || event.metaKey) return;

      const now = Date.now();
      const elapsed = now - lastKeyTimeRef.current;

      if (event.key === 'Enter' || event.key === 'Tab') {
        if (bufferRef.current.length >= minLength && elapsed <= maxIntervalMs * 2) {
          event.preventDefault();
          const scanned = bufferRef.current.trim();
          resetBuffer();
          if (scanned && typeof onScanRef.current === 'function') {
            onScanRef.current(scanned);
          }
          return;
        }
        resetBuffer();
        return;
      }

      if (event.key.length === 1) {
        if (lastKeyTimeRef.current && elapsed > maxIntervalMs) {
          bufferRef.current = event.key;
        } else {
          bufferRef.current += event.key;
        }
        lastKeyTimeRef.current = now;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      resetBuffer();
    };
  }, [enabled, minLength, maxIntervalMs]);
}
