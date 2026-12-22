import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect, Text } from 'react-native-svg';
import type { HutongSpot } from '../../types/models';
import { COLORS } from '../../theme/tokens';

const ink = '#47392E';
const jade = '#517873';
const gold = '#F1B955';
const red = '#C9553C';
const paper = '#FFF8E5';

// Pictograms identify places, not the floor plan or present condition of a building.
function Emblem({ motif }: { motif: HutongSpot['motif'] }) {
  switch (motif) {
    case 'school':
      return (
        <>
          <Path d="M-19 14V-7H19V14Z" fill={paper} />
          <Path d="M-21 -8H21V-1H-21ZM-6 14V4H6V14" fill={gold} />
          <Path
            d="M-14 -5H14M-13 5V9M13 5V9M0 -9V-19L11 -16L0 -13"
            fill={red}
          />
        </>
      );
    case 'theater':
      return (
        <>
          <Path
            d="M-18 -13Q0 -6 18 -13L15 4Q12 15 0 19Q-12 15 -15 4Z"
            fill={paper}
          />
          <Path
            d="M-17 -12Q-9 -10 0 -10V17Q-14 12 -15 2Z"
            fill={red}
            stroke="none"
          />
          <Path
            d="M-11 -3L-4 0Q-9 4 -11 -3M11 -3L4 0Q9 4 11 -3M-5 7Q0 12 5 7"
            fill={ink}
          />
        </>
      );
    case 'craft':
      return (
        <>
          <Path d="M-17 14L-12 2L9 -18L18 -9L-3 11Z" fill={gold} />
          <Path d="M-12 2L-3 11L-17 14Z" fill={paper} />
          <Path d="M4 -13L13 -4L18 -9L9 -18Z" fill={red} />
          <Path d="M4 14H16" stroke={jade} />
        </>
      );
    case 'church':
      return (
        <>
          <Path d="M-17 15V-4L0 -17L17 -4V15Z" fill="#CE8661" />
          <Path d="M-5 15V6A5 5 0 0 1 5 6V15M-12 3V8M12 3V8" fill={paper} />
          <Circle cy={-6} r={4} fill={paper} />
        </>
      );
    case 'wall':
      return (
        <>
          <Path d="M-19 -7H19V12H-19Z" fill={red} />
          <Path d="M-21 -7H21M-18 -11H18" />
          <Path d="M-6 12V2A6 6 0 0 1 6 2V12Z" fill={paper} />
        </>
      );
    case 'arch':
      return (
        <>
          <Path d="M-14 15V-8H14V15H8V-2H-8V15Z" fill={red} />
          <Path d="M-20 -7L-12 -15H12L20 -7Z" fill={jade} />
          <Path d="M-18 -7V1M18 -7V1" />
          <Circle cx={-18} cy={2} r={3} fill={gold} />
          <Circle cx={18} cy={2} r={3} fill={gold} />
        </>
      );
    case 'mansion':
      return (
        <>
          <Rect x={-17} y={-15} width={34} height={30} rx={2} fill={jade} />
          <Rect x={-9} y={-7} width={18} height={14} fill={paper} />
          <Path d="M-5 15V8H5V15" fill={gold} />
        </>
      );
    default:
      return (
        <>
          <Path d="M-16 -4V14H16V-4" fill={motif === 'garden' ? red : paper} />
          <Path
            d="M-19 -5L-12 -15H12L19 -5L22 -7L19 -2H-19L-22 -7Z"
            fill={jade}
          />
          <Path d="M-8 14V1H8V14M0 1V14" fill={red} />
          <Path d="M-20 15H20" />
          {motif === 'museum' && (
            <Rect x={-9} y={-10} width={18} height={7} rx={1} fill={gold} />
          )}
          {motif === 'garden' && (
            <G fill={paper}>
              <Circle cx={-18} cy={10} r={4} />
              <Circle cx={18} cy={10} r={4} />
            </G>
          )}
        </>
      );
  }
}

const fills: Partial<Record<HutongSpot['motif'], string>> = {
  residence: '#EFE5D0',
  arch: '#F5E6BF',
  wall: '#F6DFD2',
  school: '#F6E5BC',
  mansion: '#E2E8DA',
  garden: '#F8DFCA',
  redgate: '#EFE5D0',
  church: '#F3E5D0',
  theater: '#DFE9DB',
  craft: '#F6DFD2',
  museum: '#F5E6BF',
};

export function Landmark({
  spot,
  selected,
  onSelect,
  font,
}: {
  spot: HutongSpot;
  selected: boolean;
  onSelect: (id: string) => void;
  font: string;
}) {
  const { motif, mapNode, shortLabel, houseNumber } = spot;
  if (!mapNode) return null;
  const { width: w, height: h } = mapNode;
  const fill = fills[motif] ?? paper;
  const compact = h < 60;
  const number = houseNumber.replace('号', '');
  const name =
    motif === 'school'
      ? '史家小学'
      : motif === 'theater'
      ? '人艺大院'
      : shortLabel;
  const label =
    motif === 'church'
      ? '42 会堂旧址'
      : name.startsWith(number)
      ? name
      : number + ' ' + name;
  return (
    <G
      transform={`translate(${mapNode.x - w / 2} ${mapNode.y - h / 2})`}
      onPress={() => onSelect(spot.id)}
    >
      <Rect x={2} y={4} width={w} height={h} rx={7} fill="#C8BDA6" />
      <Rect
        width={w}
        height={h}
        rx={7}
        fill={fill}
        stroke={selected ? red : '#A29880'}
        strokeWidth={selected ? 3 : 1.3}
      />
      <G
        transform={`translate(${compact ? 25 : w / 2} ${
          compact ? h / 2 : h / 2 - 12
        }) scale(${compact ? 0.78 : motif === 'school' ? 1.25 : 1})`}
        stroke={ink}
        strokeWidth={2.3}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Emblem motif={motif} />
      </G>
      <Text
        x={compact ? w / 2 + 19 : w / 2}
        y={compact ? h / 2 + 5 : h / 2 + 25}
        fontFamily={font}
        fontWeight="700"
        fontSize={15}
        textAnchor="middle"
        fill={ink}
      >
        {label}
      </Text>
    </G>
  );
}

export function Tree({
  x,
  y,
  size,
  amber,
}: {
  x: number;
  y: number;
  size: number;
  amber: boolean;
}) {
  return (
    <G transform={`translate(${x} ${y}) scale(${size / 16})`}>
      <Circle cx={3} cy={5} r={15} fill="#DED5BF" />
      <Path
        d="M-15 1Q-18 -10 -8 -11Q0 -21 9 -12Q18 -10 15 0Q19 11 7 13Q-2 20 -10 12Q-19 10 -15 1Z"
        fill={amber ? '#EBC16C' : '#9DB798'}
        stroke={amber ? '#CA984B' : '#75917C'}
        strokeWidth={1.5}
      />
      <Path
        d="M-10 -2Q-9 -8 -4 -8M3 7L7 4"
        stroke={amber ? '#FFE8A3' : '#CDDFB1'}
        strokeWidth={3}
        strokeLinecap="round"
      />
    </G>
  );
}

export function Traveler({ step }: { step: number }) {
  return (
    <Svg width={48} height={58} viewBox="0 0 48 58">
      <Ellipse cx={24} cy={51} rx={16} ry={5} fill="#614D35" opacity={0.2} />
      <G stroke={COLORS.walnut} strokeWidth={2} strokeLinejoin="round">
        <Rect x={15} y={41 + step} width={7} height={10} rx={3} fill={ink} />
        <Rect x={26} y={41 - step} width={7} height={10} rx={3} fill={ink} />
        <Rect x={9} y={24} width={30} height={20} rx={9} fill="#43847E" />
        <Rect x={14} y={26} width={20} height={19} rx={5} fill="#C27743" />
        <Rect x={17} y={36} width={14} height={7} rx={2} fill="#F1B860" />
        <Path d="M19 30Q24 26 29 30" fill="none" />
        <Rect x={11} y={13} width={26} height={15} rx={7} fill={ink} />
        <Ellipse cx={24} cy={18} rx={21} ry={8} fill={gold} />
        <Path
          d="M10 16L13 7Q15 3 24 3Q33 3 35 7L38 16Q24 22 10 16Z"
          fill="#FFDA85"
        />
        <Path
          d="M11 12Q24 17 37 12L38 16Q24 22 10 16Z"
          fill={red}
          strokeWidth={1.3}
        />
        <Path
          d="M33 10Q36 2 43 3Q42 10 33 10Z"
          fill="#77A182"
          strokeWidth={1.5}
        />
      </G>
    </Svg>
  );
}
