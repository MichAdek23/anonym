import { View, StyleSheet, Platform } from 'react-native';
import { useEffect, useRef, useMemo } from 'react';
import Svg, { Path } from 'react-native-svg';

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

    const tryAttachAnimation = () => {
      if (!containerRef.current) return false;

      let el: HTMLElement | null = null;
      if (containerRef.current instanceof HTMLElement) {
        el = containerRef.current;
      } else {
        const ref = containerRef.current as any;
        if (ref && typeof ref === 'object') {
          el = (ref as any)._nativeTag || (ref as any).getNode?.() || null;
        }
      }

      if (!el || !(el instanceof HTMLElement)) return false;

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
      return true;
    };

    if (!tryAttachAnimation()) {
      const timer = setTimeout(tryAttachAnimation, 100);
      return () => clearTimeout(timer);
    }
  }, [duration, direction]);

  const positionStyle: any = { width: size, height: size, opacity };
  if (top !== undefined) positionStyle.top = top;
  if (left !== undefined) positionStyle.left = left;
  if (right !== undefined) positionStyle.right = right;
  if (bottom !== undefined) positionStyle.bottom = bottom;

  return (
    <View
      ref={containerRef}
      style={[styles.container, positionStyle]}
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

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    zIndex: 0,
  },
});
