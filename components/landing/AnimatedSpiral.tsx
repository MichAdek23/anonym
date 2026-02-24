import { View, StyleSheet, Platform } from 'react-native';
import { useEffect, useRef, useMemo } from 'react';

interface AnimatedSpiralProps {
  size?: number;
  color?: string;
  opacity?: number;
  strokeWidth?: number;
  top?: number | string;
  left?: number | string;
  right?: number | string;
  bottom?: number | string;
  duration?: number;
  direction?: 'clockwise' | 'counterclockwise';
  turns?: number;
}

function generateSpiralPath(size: number, turns: number): string {
  const cx = size / 2;
  const cy = size / 2;
  const maxRadius = size * 0.45;
  const steps = turns * 120;
  const points: string[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * turns * 2 * Math.PI;
    const r = t * maxRadius;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    points.push(i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`);
  }

  return points.join(' ');
}

export function AnimatedSpiral({
  size = 600,
  color = '#4CAF50',
  opacity = 0.1,
  strokeWidth = 1.5,
  top,
  left,
  right,
  bottom,
  duration = 30,
  direction = 'clockwise',
  turns = 6,
}: AnimatedSpiralProps) {
  const containerRef = useRef<View>(null);
  const spiralPath = useMemo(() => generateSpiralPath(size, turns), [size, turns]);

  useEffect(() => {
    if (Platform.OS !== 'web') return;

    const attachSpiral = () => {
      const el = containerRef.current as unknown as HTMLElement;
      if (!el) return false;

      const keyframeName = `spiral-rotate-${direction}-${duration}`;
      const endDeg = direction === 'clockwise' ? '360deg' : '-360deg';

      if (!document.querySelector(`style[data-spiral="${keyframeName}"]`)) {
        const styleEl = document.createElement('style');
        styleEl.setAttribute('data-spiral', keyframeName);
        styleEl.textContent = `
          @keyframes ${keyframeName} {
            from { transform: rotate(0deg); }
            to { transform: rotate(${endDeg}); }
          }
        `;
        document.head.appendChild(styleEl);
      }

      el.style.animation = `${keyframeName} ${duration}s linear infinite`;

      if (el.querySelector('svg')) return true;

      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('width', String(size));
      svg.setAttribute('height', String(size));
      svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
      svg.style.display = 'block';

      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', spiralPath);
      path.setAttribute('stroke', color);
      path.setAttribute('stroke-width', String(strokeWidth));
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke-linecap', 'round');

      svg.appendChild(path);
      el.appendChild(svg);
      return true;
    };

    if (!attachSpiral()) {
      const t1 = setTimeout(attachSpiral, 50);
      const t2 = setTimeout(attachSpiral, 200);
      return () => { clearTimeout(t1); clearTimeout(t2); };
    }
  }, [size, spiralPath, color, strokeWidth, duration, direction]);

  const positionStyle: any = {
    width: size,
    height: size,
    opacity,
    position: 'absolute' as const,
    zIndex: 0,
    pointerEvents: 'none' as const,
  };
  if (top !== undefined) positionStyle.top = top;
  if (left !== undefined) positionStyle.left = left;
  if (right !== undefined) positionStyle.right = right;
  if (bottom !== undefined) positionStyle.bottom = bottom;

  if (Platform.OS === 'web') {
    return (
      <View
        ref={containerRef}
        style={positionStyle}
        pointerEvents="none"
      />
    );
  }

  const Svg = require('react-native-svg').default;
  const Path = require('react-native-svg').Path;

  return (
    <View
      ref={containerRef}
      style={positionStyle}
      pointerEvents="none"
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Path
          d={spiralPath}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}
