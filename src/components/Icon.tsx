// Icones SVG dibuixades a mà (estil traç, càlid). Res d'emojis.

import React from 'react';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';

export type IconName =
  | 'cart' | 'cutlery' | 'car' | 'home' | 'repeat' | 'gamepad' | 'heart'
  | 'shirt' | 'paw' | 'plane' | 'book' | 'dots' | 'wallet' | 'star' | 'undo'
  | 'bank' | 'cash' | 'plus' | 'pencil' | 'trash' | 'chevron-left' | 'chevron-right'
  | 'calendar' | 'chart' | 'settings' | 'target' | 'download' | 'upload'
  | 'close' | 'check' | 'moon' | 'sun' | 'info' | 'sparkle' | 'trend-up'
  | 'trend-down' | 'gift' | 'euro' | 'percent' | 'filter' | 'list'
  | 'basket' | 'coffee' | 'beer' | 'apple' | 'fuel' | 'bus' | 'bike'
  | 'music' | 'film' | 'phone' | 'wifi' | 'tv' | 'gym' | 'health'
  | 'pill' | 'baby' | 'scissors' | 'piggy' | 'card' | 'laptop'
  | 'tools' | 'key' | 'ticket' | 'flower' | 'grad' | 'briefcase';

export const ICON_GROUPS: Array<{ label: string; icons: IconName[] }> = [
  { label: 'Casa i compres', icons: ['home', 'cart', 'basket', 'shirt', 'tools', 'key'] },
  { label: 'Menjar i beguda', icons: ['cutlery', 'coffee', 'beer', 'apple', 'gift'] },
  { label: 'Transport i viatges', icons: ['car', 'fuel', 'bus', 'bike', 'plane', 'ticket'] },
  { label: 'Oci i tecnologia', icons: ['gamepad', 'music', 'film', 'tv', 'phone', 'wifi', 'laptop'] },
  { label: 'Salut i vida', icons: ['heart', 'health', 'pill', 'gym', 'baby', 'scissors', 'paw', 'flower'] },
  { label: 'Estudis i feina', icons: ['book', 'grad', 'briefcase'] },
  { label: 'Diners', icons: ['wallet', 'bank', 'cash', 'card', 'piggy', 'euro', 'percent', 'target', 'trend-up'] },
  { label: 'Altres', icons: ['star', 'sparkle', 'repeat', 'sun', 'moon', 'dots'] },
];

export const ALL_ICONS: IconName[] = ICON_GROUPS.flatMap((g) => g.icons);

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
    case 'basket':
      body = (<><Path d="M4.5 9.5 L7 20 H17 L19.5 9.5" {...common} /><Path d="M2.5 9.5 H21.5" {...common} /><Path d="M9 9.5 L12 3.5 L15 9.5" {...common} /></>);
      break;
    case 'coffee':
      body = (<><Path d="M5 9.5 H17 V15 A5 5 0 0 1 12 20 H10 A5 5 0 0 1 5 15 Z" {...common} /><Path d="M17 10.5 H18.5 A2.5 2.5 0 0 1 18.5 15.5 H17" {...common} /><Path d="M8.5 6.5 V4.5 M11.5 6.5 V3.5 M14.5 6.5 V4.5" {...common} /></>);
      break;
    case 'beer':
      body = (<><Path d="M6 8 H15 V19 A1.5 1.5 0 0 1 13.5 20.5 H7.5 A1.5 1.5 0 0 1 6 19 Z" {...common} /><Path d="M15 10 H17.5 A2.5 2.5 0 0 1 17.5 15 H15" {...common} /><Path d="M8 8 V6.5 A1.5 1.5 0 0 1 9.5 5 H13 A1.5 1.5 0 0 1 14.5 6.5 V8" {...common} /><Line x1="6" y1="12.5" x2="15" y2="12.5" {...common} /></>);
      break;
    case 'apple':
      body = (<><Path d="M12 8.5 C10 6.5 6.5 7 5.5 10 C4.5 13 6.5 18.5 9 20.5 C10 21.3 11 20.8 12 20.8 C13 20.8 14 21.3 15 20.5 C17.5 18.5 19.5 13 18.5 10 C17.5 7 14 6.5 12 8.5 Z" {...common} /><Path d="M12 8.5 C12 6 13.5 4 15.5 3.5" {...common} /></>);
      break;
    case 'fuel':
      body = (<><Rect x={4} y={3.5} width={9.5} height={17} rx={1.5} {...common} /><Line x1="4" y1="8.5" x2="13.5" y2="8.5" {...common} /><Path d="M13.5 12 H15.5 L18.5 14.5 V19 A1.5 1.5 0 0 0 21.5 19 V8.5 L18.5 5.5" {...common} /></>);
      break;
    case 'bus':
      body = (<><Rect x={4} y={3.5} width={16} height={14} rx={2.5} {...common} /><Line x1="4" y1="10.5" x2="20" y2="10.5" {...common} /><Circle cx={8} cy={19.5} r={1.6} fill={color} /><Circle cx={16} cy={19.5} r={1.6} fill={color} /></>);
      break;
    case 'bike':
      body = (<><Circle cx={6} cy={16.5} r={3.5} {...common} /><Circle cx={18} cy={16.5} r={3.5} {...common} /><Path d="M6 16.5 L9.5 9 H15 L18 16.5" {...common} /><Path d="M9.5 9 L8 6 H5.5" {...common} /><Path d="M15 9 L13.5 5.5 H16.5" {...common} /></>);
      break;
    case 'music':
      body = (<><Path d="M9 18.5 V6 L20 4 V16" {...common} /><Circle cx={6.5} cy={18.5} r={2.5} {...common} /><Circle cx={17.5} cy={16} r={2.5} {...common} /></>);
      break;
    case 'film':
      body = (<><Rect x={3} y={5} width={18} height={14} rx={2} {...common} /><Path d="M7.5 5 V19 M16.5 5 V19 M3 9.5 H7.5 M3 14.5 H7.5 M16.5 9.5 H21 M16.5 14.5 H21" {...common} /></>);
      break;
    case 'phone':
      body = (<><Rect x={7} y={2.5} width={10} height={19} rx={2.5} {...common} /><Line x1="10.5" y1="18.5" x2="13.5" y2="18.5" {...common} /></>);
      break;
    case 'wifi':
      body = (<><Path d="M2.5 9.5 A15 15 0 0 1 21.5 9.5" {...common} /><Path d="M6 13.5 A10 10 0 0 1 18 13.5" {...common} /><Path d="M9.5 17 A5 5 0 0 1 14.5 17" {...common} /><Circle cx={12} cy={20} r={1.2} fill={color} /></>);
      break;
    case 'tv':
      body = (<><Rect x={3} y={6} width={18} height={12.5} rx={2} {...common} /><Path d="M8.5 3 L12 6 L15.5 3" {...common} /><Line x1="8" y1="21" x2="16" y2="21" {...common} /></>);
      break;
    case 'gym':
      body = (<><Path d="M7 7.5 V16.5 M17 7.5 V16.5" {...common} /><Path d="M3.5 10 V14 M20.5 10 V14" {...common} /><Line x1="7" y1="12" x2="17" y2="12" {...common} /></>);
      break;
    case 'health':
      body = (<><Circle cx={12} cy={12} r={8.5} {...common} /><Path d="M12 8.5 V15.5 M8.5 12 H15.5" {...common} /></>);
      break;
    case 'pill':
      body = (<><Rect x={4} y={9.5} width={16} height={6.5} rx={3.25} transform="rotate(-40 12 12.75)" {...common} /><Line x1="9.4" y1="10.4" x2="14.6" y2="15.1" {...common} /></>);
      break;
    case 'baby':
      body = (<><Circle cx={12} cy={12} r={8.5} {...common} /><Circle cx={9} cy={10.5} r={0.9} fill={color} /><Circle cx={15} cy={10.5} r={0.9} fill={color} /><Path d="M9 14.5 Q12 17 15 14.5" {...common} /><Path d="M12 3.5 Q14.5 3.5 14 6" {...common} /></>);
      break;
    case 'scissors':
      body = (<><Circle cx={6.5} cy={6.5} r={2.5} {...common} /><Circle cx={6.5} cy={17.5} r={2.5} {...common} /><Path d="M8.8 8.3 L20 17 M8.8 15.7 L20 7" {...common} /></>);
      break;
    case 'piggy':
      body = (<><Path d="M5.5 12 A5.5 4.5 0 0 1 11 7.5 H14 A5.5 4.5 0 0 1 19.5 12 V13.5 A2 2 0 0 1 17.5 15.5 H17 L16.5 19 H14 L13.6 17 H11.4 L11 19 H8.5 L8 15.5 H7 A2.5 2.5 0 0 1 4.5 13 V12 Z" {...common} /><Circle cx={14.5} cy={10.5} r={0.9} fill={color} /><Path d="M10 7.5 Q12.5 5.5 15 7.3" {...common} /></>);
      break;
    case 'card':
      body = (<><Rect x={2.5} y={5.5} width={19} height={13.5} rx={2} {...common} /><Line x1="2.5" y1="9.5" x2="21.5" y2="9.5" {...common} /><Line x1="6" y1="14.5" x2="10.5" y2="14.5" {...common} /></>);
      break;
    case 'laptop':
      body = (<><Rect x={5} y={4.5} width={14} height={10} rx={1.5} {...common} /><Path d="M2.5 18.5 H21.5 L20 14.5 H4 Z" {...common} /></>);
      break;
    case 'tools':
      body = (<><Path d="M14.5 6.5 A4 4 0 0 1 19.8 4.2 L16.8 7.2 L17.8 9.8 L20.4 10.8 A4 4 0 0 1 15 13.5 L7 21 A2.1 2.1 0 0 1 4 18 L11.5 10.5 A4 4 0 0 1 14.5 6.5 Z" {...common} /></>);
      break;
    case 'key':
      body = (<><Circle cx={8} cy={8} r={4.5} {...common} /><Path d="M11.2 11.2 L20 20 M16.5 16.5 L19 14 M13.5 19.5 L16 17" {...common} /></>);
      break;
    case 'ticket':
      body = (<><Path d="M4 8.5 A1.5 1.5 0 0 1 5.5 7 H18.5 A1.5 1.5 0 0 1 20 8.5 V10.5 A2 2 0 0 0 20 14.5 V16.5 A1.5 1.5 0 0 1 18.5 18 H5.5 A1.5 1.5 0 0 1 4 16.5 V14.5 A2 2 0 0 0 4 10.5 Z" {...common} /><Path d="M13.5 7 V9.2 M13.5 11.2 V13.4 M13.5 15.4 V18" {...common} /></>);
      break;
    case 'flower':
      body = (<><Circle cx={12} cy={8} r={2.2} {...common} /><Circle cx={8.5} cy={12.5} r={2.2} {...common} /><Circle cx={15.5} cy={12.5} r={2.2} {...common} /><Circle cx={12} cy={12} r={1.2} fill={color} /><Path d="M12 14.5 V21 M12 18 Q9.5 17 8.5 15.5" {...common} /></>);
      break;
    case 'grad':
      body = (<><Path d="M2.5 9.5 L12 5 L21.5 9.5 L12 14 Z" {...common} /><Path d="M6.5 11.5 V16 Q12 19.5 17.5 16 V11.5" {...common} /><Line x1="21.5" y1="9.5" x2="21.5" y2="15" {...common} /></>);
      break;
    case 'briefcase':
      body = (<><Rect x={3} y={8} width={18} height={12} rx={2} {...common} /><Path d="M9 8 V6 A2 2 0 0 1 11 4 H13 A2 2 0 0 1 15 6 V8" {...common} /><Line x1="3" y1="13" x2="21" y2="13" {...common} /></>);
      break;
    default:
      body = (<Circle cx={12} cy={12} r={8.5} {...common} />);
  }
  return <Svg width={size} height={size} viewBox="0 0 24 24">{body}</Svg>;
}
