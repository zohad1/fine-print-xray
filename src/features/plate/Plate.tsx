import { useEffect, useRef } from 'react';
import type { Reading } from '../../engine/detect.ts';
import type { Group } from '../../engine/kinds.ts';
import { drawPlate } from './draw.ts';

const NONE: ReadonlySet<Group> = new Set();

/** The whole contract in one small picture. */
export default function Plate({
  reading,
  hidden = NONE,
  className,
}: {
  reading: Reading;
  hidden?: ReadonlySet<Group>;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const paint = () => {
      const { clientWidth: width, clientHeight: height } = element;
      const context = element.getContext('2d');
      if (!context || width === 0) return;
      const density = window.devicePixelRatio || 1;
      element.width = Math.round(width * density);
      element.height = Math.round(height * density);
      context.setTransform(density, 0, 0, density, 0, 0);
      drawPlate(context, width, height, reading, hidden);
    };
    const observer = new ResizeObserver(paint);
    observer.observe(element);
    return () => observer.disconnect();
  }, [reading, hidden]);
  // biome-ignore lint/a11y/noAriaHiddenOnFocusable: a plain canvas cannot be focused
  return <canvas ref={canvas} className={className} aria-hidden="true" />;
}
