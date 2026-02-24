import { View, StyleSheet, Platform } from 'react-native';
import { useEffect, useRef } from 'react';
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
  opacity = 0.06,
  strokeWidth = 1,
  top,
  left,
  right,
  bottom,
  duration = 30,
  direction = 'clockwise',
  turns = 6,
}: AnimatedSpiralProps) {
  const containerRef = useRef<View>(null);
  const spiralPath = generateSpiralPath(size, turns);

  useEffect(() => {
    if (Platform.OS !== 'web' || !containerRef.current) return;

    const el = containerRef.current as unknown as HTMLElement;
    if (!(el instanceof HTMLElement)) return;

    const keyframeName = `spiral-rotate-${direction}-${duration}`;
    const endDeg = direction === 'clockwise' ? '360deg' : '-360deg';

    if (!document.querySelector(`style[data-spiral="${keyframeName}"]`)) {
      const style = document.createElement('style');
      style.setAttribute('data-spiral', keyframeName);
      style.textContent = `
        @keyframes ${keyframeName} {
          from { transform: rotate(0deg); }
          to { transform: rotate(${endDeg}); }
        }
      `;
      document.head.appendChild(style);
    }

    el.style.animation = `${keyframeName} ${duration}s linear infinite`;
  }, [duration, direction]);

  return (
    <View
      ref={containerRef}
      style={[
        styles.container,
        {
          width: size,
          height: size,
          top: top as any,
          left: left as any,
          right: right as any,
          bottom: bottom as any,
          opacity,
        },
      ]}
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
