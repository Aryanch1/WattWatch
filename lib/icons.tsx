import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { palette } from './theme';
/**
 * WattWatch mark: a charcoal tile with a sunflower amber sun rising
 * over a horizon line, rays charging outward. The sun doubles as the
 * pull to refresh motif (it rises and its rays fill as you pull).
 */
export function SunMark({ size = 56, fill = 0.6 }: { size?: number; fill?: number }) {
  const clamped = Math.max(0, Math.min(1, fill));
  const rays = [0, 30, 60, 90, 120, 150, 180];
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Rect x={2} y={2} width={60} height={60} rx={16} fill={palette.ink} />
      {rays.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const x1 = 32 + Math.cos(rad) * 15;
        const y1 = 42 - Math.sin(rad) * 15;
        const x2 = 32 + Math.cos(rad) * (19 + clamped * 4);
        const y2 = 42 - Math.sin(rad) * (19 + clamped * 4);
        return (
          <Path key={deg} d={'M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' L' + x2.toFixed(1) + ' ' + y2.toFixed(1)}
            stroke={palette.amber} strokeWidth={3} strokeLinecap="round" opacity={0.35 + clamped * 0.65} />
        );
      })}
      <Path d="M20 42 a12 12 0 0 1 24 0 Z" fill={palette.amber} />
      <Circle cx={32} cy={42} r={3.4} fill={palette.ivory} />
      <Path d="M12 48h40M18 54h28" stroke={palette.sky} strokeWidth={3} strokeLinecap="round" opacity={0.9} />
    </Svg>
  );
}
