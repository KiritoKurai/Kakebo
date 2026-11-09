// Variants d'icones de navegació per a la barra A (Gerard: "millora els icones").
// Tres estils sobre les mateixes 4 destinacions: home, list, chart, dots.

import React from 'react';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export type NavIconStyle = 'duo' | 'grad' | 'mix';

interface Props {
  name: 'home' | 'list' | 'chart' | 'dots';
  style: NavIconStyle;
  size?: number;
  color: string;          // color principal (accent si activa, gris si no)
  active: boolean;
  gradient: readonly string[];
  bg: string;             // color de fons de la barra (per forats/cutouts)
}

let gid = 0;

export function NavIcon({ name, style, size = 22, color, active, gradient, bg }: Props) {
  const id = `navg-${name}-${style}-${(gid++) % 997}`;
  const g0 = gradient[0] || color;
  const g1 = gradient[1] || color;
  const g2 = gradient[2] || g1;
  const grad = (
    <Defs>
      <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor={g0} />
        <Stop offset="0.55" stopColor={g1} />
        <Stop offset="1" stopColor={g2} />
      </LinearGradient>
    </Defs>
  );
  const sw = active ? 2.3 : 1.9;
  const stroke = { strokeWidth: sw, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };

  let body: React.ReactNode = null;

  if (style === 'duo') {
    const soft = color + '2E';
    switch (name) {
      case 'home':
        body = (<>
          <Path d="M4 10.5 L12 3.5 L20 10.5 V20 Q20 21 19 21 H5 Q4 21 4 20 Z" fill={soft} stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
          <Rect x={10} y={14.5} width={4} height={6.5} rx={1.2} fill={color} />
        </>);
        break;
      case 'list':
        body = (<>
          <Rect x={4.5} y={3} width={15} height={18} rx={2.5} fill={soft} stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
          <Line x1={8.5} y1={9} x2={15.5} y2={9} stroke={color} {...stroke} />
          <Line x1={8.5} y1={13} x2={15.5} y2={13} stroke={color} {...stroke} />
          <Line x1={8.5} y1={17} x2={12.5} y2={17} stroke={color} {...stroke} />
        </>);
        break;
      case 'chart':
        body = (<>
          <Rect x={4} y={12} width={4.4} height={8} rx={1.6} fill={color} opacity={0.35} />
          <Rect x={10} y={8} width={4.4} height={12} rx={1.6} fill={color} opacity={0.6} />
          <Rect x={16} y={4} width={4.4} height={16} rx={1.6} fill={color} />
        </>);
        break;
      case 'dots':
        body = (<>
          <Rect x={4} y={4} width={7} height={7} rx={2.2} fill={color} />
          <Rect x={13} y={4} width={7} height={7} rx={2.2} fill={color} opacity={0.4} />
          <Rect x={4} y={13} width={7} height={7} rx={2.2} fill={color} opacity={0.4} />
          <Rect x={13} y={13} width={7} height={7} rx={2.2} fill={color} opacity={0.7} />
        </>);
        break;
    }
  } else if (style === 'grad') {
    const gs = { ...stroke, stroke: `url(#${id})` };
    switch (name) {
      case 'home':
        body = (<>{grad}
          <Path d="M3.5 11 L12 3.5 L20.5 11" {...gs} />
          <Path d="M5.8 9.6 V20.5 H18.2 V9.6" {...gs} />
          <Path d="M10 20.5 V15 H14 V20.5" {...gs} />
        </>);
        break;
      case 'list':
        body = (<>{grad}
          <Line x1={8.5} y1={6.5} x2={20} y2={6.5} {...gs} />
          <Line x1={8.5} y1={12} x2={20} y2={12} {...gs} />
          <Line x1={8.5} y1={17.5} x2={20} y2={17.5} {...gs} />
          <Circle cx={4.5} cy={6.5} r={1.5} fill={`url(#${id})`} />
          <Circle cx={4.5} cy={12} r={1.5} fill={`url(#${id})`} />
          <Circle cx={4.5} cy={17.5} r={1.5} fill={`url(#${id})`} />
        </>);
        break;
      case 'chart':
        body = (<>{grad}
          <Path d="M4 4 V19 Q4 20 5 20 H20" {...gs} />
          <Path d="M8 15.5 L12 11 L14.5 13.5 L19 8" {...gs} />
          <Circle cx={19} cy={8} r={1.7} fill={`url(#${id})`} />
        </>);
        break;
      case 'dots':
        body = (<>{grad}
          <Circle cx={5.5} cy={12} r={2.3} fill={`url(#${id})`} />
          <Circle cx={12} cy={12} r={2.3} fill={`url(#${id})`} />
          <Circle cx={18.5} cy={12} r={2.3} fill={`url(#${id})`} />
        </>);
        break;
    }
  } else {
    // mix: formes plenes noves
    switch (name) {
      case 'home':
        body = (<>
          <Path d="M12 3.2 L20.5 10.3 Q21.2 10.9 20.5 10.9 H19 V19.5 Q19 20.7 17.9 20.7 H6.1 Q5 20.7 5 19.5 V10.9 H3.5 Q2.8 10.9 3.5 10.3 Z" fill={color} />
          <Rect x={10.1} y={14.2} width={3.8} height={6.5} rx={1.3} fill={bg} />
        </>);
        break;
      case 'list':
        body = (<>
          <Path d="M15.5 3.5 L20 8.5 H17 V14.5 H14 V8.5 H11 Z" fill={color} />
          <Path d="M8.5 20.5 L4 15.5 H7 V9.5 H10 V15.5 H13 Z" fill={color} opacity={0.45} />
        </>);
        break;
      case 'chart':
        body = (<>
          <Rect x={3.5} y={13} width={4.6} height={7.5} rx={1.7} fill={color} opacity={0.4} />
          <Rect x={9.7} y={9} width={4.6} height={11.5} rx={1.7} fill={color} opacity={0.65} />
          <Rect x={15.9} y={6} width={4.6} height={14.5} rx={1.7} fill={color} />
          <Circle cx={18.2} cy={3.2} r={1.8} fill={color} />
        </>);
        break;
      case 'dots':
        body = (<>
          <Circle cx={5} cy={12} r={2.9} fill={color} opacity={0.45} />
          <Circle cx={12} cy={12} r={2.9} fill={color} opacity={0.7} />
          <Circle cx={19} cy={12} r={2.9} fill={color} />
        </>);
        break;
    }
  }

  return <Svg width={size} height={size} viewBox="0 0 24 24">{body}</Svg>;
}
