import React from 'react';
import Svg, {Circle, Polygon, Text as SvgText} from 'react-native-svg';

interface Props {
  numberText: string;
  color: string;
  size?: number;
  variant: 'octagon' | 'circle';
}

export function OctagonMarker({numberText, color, size = 34, variant}: Props) {
  const half = size / 2;
  const r = size * 0.42;

  const squarePoints = (angleOffset: number): string => {
    const pts: string[] = [];
    for (let i = 0; i < 4; i++) {
      const a = angleOffset + (i * Math.PI) / 2;
      const x = half + Math.cos(a) * r;
      const y = half + Math.sin(a) * r;
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {variant === 'octagon' ? (
        <>
          <Polygon points={squarePoints(0)} fill={color} fillOpacity={0.18} stroke={color} strokeWidth={1.6} />
          <Polygon points={squarePoints(Math.PI / 4)} fill={color} fillOpacity={0.18} stroke={color} strokeWidth={1.6} />
        </>
      ) : (
        <Circle cx={half} cy={half} r={r} fill="none" stroke={color} strokeWidth={1.5} />
      )}
      <SvgText
        x={half}
        y={half + size * 0.12}
        fill={color}
        fontSize={size * 0.34}
        fontWeight="bold"
        textAnchor="middle">
        {numberText}
      </SvgText>
    </Svg>
  );
}
