// Icones SVG dibuixades a mà (estil traç, càlid). Res d'emojis.

import React from 'react';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';

export type IconName =
  | 'cart' | 'cutlery' | 'car' | 'home' | 'repeat' | 'gamepad' | 'heart'
  | 'shirt' | 'paw' | 'plane' | 'book' | 'dots' | 'wallet' | 'star' | 'undo'
  | 'bank' | 'cash' | 'plus' | 'pencil' | 'trash' | 'chevron-left' | 'chevron-right'
  | 'calendar' | 'chart' | 'settings' | 'target' | 'download' | 'upload'
  | 'close' | 'check' | 'moon' | 'sun' | 'info' | 'sparkle' | 'trend-up'
  | 'trend-down' | 'gift' | 'euro' | 'percent' | 'filter' | 'list';

export const ALL_ICONS: IconName[] = [
  'cart', 'cutlery', 'car', 'home', 'repeat', 'gamepad', 'heart', 'shirt', 'paw',
  'plane', 'book', 'dots', 'wallet', 'star', 'undo', 'bank', 'cash', 'gift',
  'euro', 'target', 'sparkle', 'trend-up', 'chart', 'list',
];

interface Props {
  name: string;
  size?: number;
  color: string;
  strokeWidth?: number;
}

export function Icon({ name, size = 24, color, strokeWidth = 1.9 }: Props) {
  const common = { stroke: color, strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  let body: React.ReactNode = null;
  switch (name) {
    case 'home':
      body = (<><Path d="M3 11 L12 3 L21 11" {...common} /><Path d="M5.5 9.5 V21 H18.5 V9.5" {...common} /></>);
      break;
    case 'cart':
      body = (<><Path d="M2.5 3.5 H5 L7.3 15.5 H19 L21 7 H6" {...common} /><Circle cx={8} cy={20} r={1.4} fill={color} /><Circle cx={17.5} cy={20} r={1.4} fill={color} /></>);
      break;
    case 'cutlery':
      body = (<><Path d="M6 3 V8.5 Q6 10.5 8 10.5 V21" {...common} /><Path d="M6 3 V8.5 M9.5 3 V8.5 Q9.5 10.5 7.8 10.5" {...common} /><Path d="M17 3 Q19.5 6.5 17 12 V21" {...common} /></>);
      break;
    case 'car':
      body = (<><Path d="M4 13 L6.2 6.5 H17.8 L20 13 V18.5 H4 Z" {...common} /><Path d="M8.5 9.5 H15.5" {...common} /><Circle cx={7.8} cy={18.5} r={1.7} fill={color} /><Circle cx={16.2} cy={18.5} r={1.7} fill={color} /></>);
      break;
    case 'repeat':
      body = (<><Polyline points="17 2 21 6 17 10" {...common} /><Path d="M21 6 H8 Q4 6 4 10 V12" {...common} /><Polyline points="7 22 3 18 7 14" {...common} /><Path d="M3 18 H16 Q20 18 20 14 V12" {...common} /></>);
      break;
    case 'gamepad':
      body = (<><Rect x={2} y={7} width={20} height={11} rx={5.5} {...common} /><Line x1={7} y1={11} x2={10.4} y2={11} {...common} /><Line x1={8.7} y1={9.3} x2={8.7} y2={12.7} {...common} /><Circle cx={15.6} cy={10.2} r={1} fill={color} /><Circle cx={17.8} cy={12.4} r={1} fill={color} /></>);
      break;
    case 'heart':
      body = (<Path d="M12 20.5 C5 15 3.5 11 3.5 8.2 C3.5 5.5 5.6 3.8 7.7 3.8 C9.6 3.8 11.2 5.1 12 6.6 C12.8 5.1 14.4 3.8 16.3 3.8 C18.4 3.8 20.5 5.5 20.5 8.2 C20.5 11 19 15 12 20.5 Z" {...common} />);
      break;
    case 'shirt':
      body = (<Path d="M6 4 L10 3 Q12 5.2 14 3 L18 4 L21 8 L17 10 V21 H7 V10 L3 8 Z" {...common} />);
      break;
    case 'paw':
      body = (<><Circle cx={12} cy={15.5} r={4.2} {...common} /><Circle cx={6.3} cy={9.5} r={1.9} fill={color} /><Circle cx={10} cy={6.8} r={1.9} fill={color} /><Circle cx={14} cy={6.8} r={1.9} fill={color} /><Circle cx={17.7} cy={9.5} r={1.9} fill={color} /></>);
      break;
    case 'plane':
      body = (<><Path d="M22 2 L11 13" {...common} /><Path d="M22 2 L15 22 L11 13 L2 9 Z" {...common} /></>);
      break;
    case 'book':
      body = (<><Path d="M4 4.5 Q8.5 2.5 12 5.2 Q15.5 2.5 20 4.5 V19 Q15.5 17 12 19.8 Q8.5 17 4 19 Z" {...common} /><Line x1={12} y1={5.2} x2={12} y2={19.8} {...common} /></>);
      break;
    case 'dots':
      body = (<><Circle cx={5} cy={12} r={1.7} fill={color} /><Circle cx={12} cy={12} r={1.7} fill={color} /><Circle cx={19} cy={12} r={1.7} fill={color} /></>);
      break;
    case 'wallet':
      body = (<><Path d="M3 8 Q3 6 5 6 H19 Q21 6 21 8 V17 Q21 19 19 19 H5 Q3 19 3 17 Z" {...common} /><Path d="M21 10 H16.5 Q14.5 10 14.5 12.5 Q14.5 15 16.5 15 H21" {...common} /></>);
      break;
    case 'star':
      body = (<Path d="M12 2.5 L14.9 8.8 L21.5 9.4 L16.5 13.9 L17.9 20.5 L12 17.2 L6.1 20.5 L7.5 13.9 L2.5 9.4 L9.1 8.8 Z" {...common} />);
      break;
    case 'undo':
      body = (<><Polyline points="9 14 4 9 9 4" {...common} /><Path d="M4 9 H15 Q20 9 20 14 Q20 19 15 19 H10" {...common} /></>);
      break;
    case 'bank':
      body = (<><Path d="M2.5 9 L12 3 L21.5 9 Z" {...common} /><Line x1={5.5} y1={11} x2={5.5} y2={17.5} {...common} /><Line x1={10} y1={11} x2={10} y2={17.5} {...common} /><Line x1={14.5} y1={11} x2={14.5} y2={17.5} {...common} /><Line x1={19} y1={11} x2={19} y2={17.5} {...common} /><Line x1={3.5} y1={20} x2={20.5} y2={20} {...common} /></>);
      break;
    case 'cash':
      body = (<><Rect x={2} y={7} width={20} height={11} rx={2.5} {...common} /><Circle cx={12} cy={12.5} r={2.6} {...common} /><Line x1={5.6} y1={12.5} x2={5.7} y2={12.5} {...common} /><Line x1={18.3} y1={12.5} x2={18.4} y2={12.5} {...common} /></>);
      break;
    case 'plus':
      body = (<><Line x1={12} y1={5} x2={12} y2={19} {...common} /><Line x1={5} y1={12} x2={19} y2={12} {...common} /></>);
      break;
    case 'pencil':
      body = (<><Path d="M16.5 3.5 L20.5 7.5 L8.5 19.5 L3 21 L4.5 15.5 Z" {...common} /><Line x1={14.5} y1={5.5} x2={18.5} y2={9.5} {...common} /></>);
      break;
    case 'trash':
      body = (<><Line x1={3.5} y1={6} x2={20.5} y2={6} {...common} /><Path d="M8.5 6 V4 H15.5 V6" {...common} /><Path d="M6 6 L7 21 H17 L18 6" {...common} /><Line x1={10} y1={10.5} x2={10} y2={17} {...common} /><Line x1={14} y1={10.5} x2={14} y2={17} {...common} /></>);
      break;
    case 'chevron-left':
      body = (<Polyline points="14.5 5 7.5 12 14.5 19" {...common} />);
      break;
    case 'chevron-right':
      body = (<Polyline points="9.5 5 16.5 12 9.5 19" {...common} />);
      break;
    case 'calendar':
      body = (<><Rect x={3} y={5} width={18} height={16.5} rx={2.5} {...common} /><Line x1={3} y1={10} x2={21} y2={10} {...common} /><Line x1={8} y1={3} x2={8} y2={7} {...common} /><Line x1={16} y1={3} x2={16} y2={7} {...common} /></>);
      break;
    case 'chart':
      body = (<><Line x1={5} y1={20} x2={5} y2={12} {...common} /><Line x1={10.5} y1={20} x2={10.5} y2={5} {...common} /><Line x1={16} y1={20} x2={16} y2={9} {...common} /><Line x1={2.5} y1={20.5} x2={21.5} y2={20.5} {...common} /></>);
      break;
    case 'settings':
      body = (<><Circle cx={12} cy={12} r={3.2} {...common} /><Line x1={12} y1={2.5} x2={12} y2={5} {...common} /><Line x1={12} y1={19} x2={12} y2={21.5} {...common} /><Line x1={2.5} y1={12} x2={5} y2={12} {...common} /><Line x1={19} y1={12} x2={21.5} y2={12} {...common} /><Line x1={5.2} y1={5.2} x2={7} y2={7} {...common} /><Line x1={17} y1={17} x2={18.8} y2={18.8} {...common} /><Line x1={5.2} y1={18.8} x2={7} y2={17} {...common} /><Line x1={17} y1={7} x2={18.8} y2={5.2} {...common} /></>);
      break;
    case 'target':
      body = (<><Circle cx={12} cy={12} r={8.5} {...common} /><Circle cx={12} cy={12} r={5} {...common} /><Circle cx={12} cy={12} r={1.5} fill={color} /></>);
      break;
    case 'download':
      body = (<><Line x1={12} y1={3} x2={12} y2={15} {...common} /><Polyline points="6.5 10.5 12 16 17.5 10.5" {...common} /><Line x1={4} y1={20.5} x2={20} y2={20.5} {...common} /></>);
      break;
    case 'upload':
      body = (<><Line x1={12} y1={21} x2={12} y2={9} {...common} /><Polyline points="6.5 13.5 12 8 17.5 13.5" {...common} /><Line x1={4} y1={3.5} x2={20} y2={3.5} {...common} /></>);
      break;
    case 'close':
      body = (<><Line x1={6} y1={6} x2={18} y2={18} {...common} /><Line x1={18} y1={6} x2={6} y2={18} {...common} /></>);
      break;
    case 'check':
      body = (<Polyline points="4.5 12.5 9.8 17.8 19.5 6.5" {...common} />);
      break;
    case 'moon':
      body = (<Path d="M20 14.5 A8.5 8.5 0 1 1 9.5 4 A7 7 0 0 0 20 14.5 Z" {...common} />);
      break;
    case 'sun':
      body = (<><Circle cx={12} cy={12} r={4.3} {...common} /><Line x1={12} y1={2.5} x2={12} y2={4.8} {...common} /><Line x1={12} y1={19.2} x2={12} y2={21.5} {...common} /><Line x1={2.5} y1={12} x2={4.8} y2={12} {...common} /><Line x1={19.2} y1={12} x2={21.5} y2={12} {...common} /><Line x1={5} y1={5} x2={6.6} y2={6.6} {...common} /><Line x1={17.4} y1={17.4} x2={19} y2={19} {...common} /><Line x1={5} y1={19} x2={6.6} y2={17.4} {...common} /><Line x1={17.4} y1={6.6} x2={19} y2={5} {...common} /></>);
      break;
    case 'info':
      body = (<><Circle cx={12} cy={12} r={8.8} {...common} /><Line x1={12} y1={11} x2={12} y2={16.2} {...common} /><Circle cx={12} cy={7.8} r={1.1} fill={color} /></>);
      break;
    case 'sparkle':
      body = (<Path d="M12 3 L13.9 9.2 L20 11 L13.9 12.8 L12 19 L10.1 12.8 L4 11 L10.1 9.2 Z" {...common} />);
      break;
    case 'trend-up':
      body = (<><Polyline points="3 17 9 11 13 15 21 7" {...common} /><Polyline points="15 7 21 7 21 13" {...common} /></>);
      break;
    case 'trend-down':
      body = (<><Polyline points="3 7 9 13 13 9 21 17" {...common} /><Polyline points="15 17 21 17 21 11" {...common} /></>);
      break;
    case 'gift':
      body = (<><Rect x={4} y={11} width={16} height={9.5} rx={1.5} {...common} /><Line x1={12} y1={11} x2={12} y2={20.5} {...common} /><Path d="M12 11 C10 11 7 10.6 7 8.2 C7 6.2 9 5.7 10.2 6.7 C11.3 7.6 12 11 12 11" {...common} /><Path d="M12 11 C14 11 17 10.6 17 8.2 C17 6.2 15 5.7 13.8 6.7 C12.7 7.6 12 11 12 11" {...common} /><Line x1={4} y1={7.5} x2={20} y2={7.5} {...common} /></>);
      break;
    case 'euro':
      body = (<><Path d="M15.8 7.5 A6 6 0 1 0 15.8 16.5" {...common} /><Line x1={6.5} y1={10.5} x2={13.5} y2={10.5} {...common} /><Line x1={6.5} y1={13.5} x2={13.5} y2={13.5} {...common} /></>);
      break;
    case 'percent':
      body = (<><Line x1={5.5} y1={18.5} x2={18.5} y2={5.5} {...common} /><Circle cx={7.5} cy={7.5} r={2.2} {...common} /><Circle cx={16.5} cy={16.5} r={2.2} {...common} /></>);
      break;
    case 'filter':
      body = (<Path d="M4 5 H20 L14 13 V19 L10 17 V13 Z" {...common} />);
      break;
    case 'list':
      body = (<><Line x1={9} y1={6} x2={20} y2={6} {...common} /><Line x1={9} y1={12} x2={20} y2={12} {...common} /><Line x1={9} y1={18} x2={20} y2={18} {...common} /><Circle cx={5} cy={6} r={1.2} fill={color} /><Circle cx={5} cy={12} r={1.2} fill={color} /><Circle cx={5} cy={18} r={1.2} fill={color} /></>);
      break;
    default:
      body = (<Circle cx={12} cy={12} r={8.5} {...common} />);
  }
  return <Svg width={size} height={size} viewBox="0 0 24 24">{body}</Svg>;
}
