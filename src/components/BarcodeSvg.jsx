import React, { useEffect, useRef } from 'react';
import { renderBarcodeToSvg } from '../utils/barcode.js';

export default function BarcodeSvg({
  value,
  height = 56,
  width = 1.75,
  className = '',
  ariaLabel,
}) {
  const svgRef = useRef(null);

  useEffect(() => {
    renderBarcodeToSvg(svgRef.current, value, { height, width });
  }, [value, height, width]);

  return (
    <svg
      ref={svgRef}
      className={className}
      role="img"
      aria-label={ariaLabel || `Code 128 barcode for ${value || 'item'}`}
    />
  );
}
