import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { F } from '../theme/fonts';

/**
 * TribeMate mark: three friends — two shoulders in an arc around a centre figure —
 * inside a rounded tile. Original artwork.
 */
export function LogoMark({ size = 40, bg = '#FFFFFF', fg = '#0B8A80', accent = '#FF6B3D' }: { size?: number; bg?: string; fg?: string; accent?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Rect x="0" y="0" width="64" height="64" rx="18" fill={bg} />
      <G>
        <Circle cx="18" cy="25" r="6" fill={fg} opacity={0.55} />
        <Circle cx="46" cy="25" r="6" fill={fg} opacity={0.55} />
        <Path d="M7 47c1.5-7 6.5-11 11-11s8 2.5 10 6" stroke={fg} strokeOpacity={0.55} strokeWidth={5} strokeLinecap="round" fill="none" />
        <Path d="M57 47c-1.5-7-6.5-11-11-11s-8 2.5-10 6" stroke={fg} strokeOpacity={0.55} strokeWidth={5} strokeLinecap="round" fill="none" />
        <Circle cx="32" cy="21" r="8" fill={fg} />
        <Path d="M18 52c2-9 8-14 14-14s12 5 14 14" stroke={fg} strokeWidth={6} strokeLinecap="round" fill="none" />
        <Circle cx="50.5" cy="11.5" r="4.5" fill={accent} />
      </G>
    </Svg>
  );
}

export function Wordmark({ color = '#FFFFFF', accent = '#FF6B3D', size = 22 }: { color?: string; accent?: string; size?: number }) {
  return (
    <Text style={{ fontFamily: F.w800, fontSize: size, color, letterSpacing: -0.5 }}>
      Tribe<Text style={{ color: accent }}>Mate</Text>
    </Text>
  );
}

export function Logo({ onDark = true, size = 34, primary, accent }: { onDark?: boolean; size?: number; primary: string; accent: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <LogoMark size={size} bg={onDark ? '#FFFFFF' : primary} fg={onDark ? primary : '#FFFFFF'} accent={accent} />
      <Wordmark size={size * 0.62} color={onDark ? '#FFFFFF' : primary} accent={accent} />
    </View>
  );
}

/** A generic skyline — towers, a dome, a minaret, palms and a crane — drawn as a soft silhouette. */
export function Skyline({ color = '#FFFFFF', opacity = 0.14, height = 80 }: { color?: string; opacity?: number; height?: number }) {
  // Repeats a fixed-size strip so the drawing keeps its proportions on any screen width.
  return (
    <View style={{ flexDirection: 'row', overflow: 'hidden', height, justifyContent: 'center' }}>
      {[0, 1, 2, 3].map((i) => (
        <SkylineTile key={i} color={color} opacity={opacity} height={height} />
      ))}
    </View>
  );
}

function SkylineTile({ color, opacity, height }: { color: string; opacity: number; height: number }) {
  return (
    <Svg width={height * 5} height={height} viewBox="0 0 400 80">
      <G fill={color} opacity={opacity}>
        {/* left towers */}
        <Rect x="4" y="44" width="18" height="36" rx="2" />
        <Rect x="26" y="30" width="14" height="50" rx="2" />
        <Path d="M44 80V22l8-8 8 8v58z" />
        {/* dome + minaret */}
        <Path d="M70 80V58a18 18 0 0 1 36 0v22z" />
        <Path d="M86 40a2 2 0 0 1 4 0v0z" />
        <Rect x="110" y="26" width="6" height="54" rx="3" />
        <Path d="M113 14l4 10h-8z" />
        {/* palm */}
        <Path d="M132 80c2-12 3-22 3-30" stroke={color} strokeWidth={3} fill="none" />
        <Path d="M135 50c-8-6-16-5-20-1 6-1 13 0 20 3zM135 50c6-8 14-9 19-6-6 0-12 2-19 6zM135 50c-2-8-8-12-13-12 4 3 8 7 13 12z" />
        {/* mid skyline */}
        <Rect x="160" y="36" width="22" height="44" rx="2" />
        <Rect x="186" y="18" width="16" height="62" rx="2" />
        <Rect x="192" y="8" width="4" height="12" />
        <Path d="M206 80V40c6-10 18-10 24 0v40z" />
        <Rect x="234" y="48" width="20" height="32" rx="2" />
        {/* needle tower */}
        <Path d="M266 80l6-50h4l6 50z" />
        <Circle cx="274" cy="34" r="7" />
        <Rect x="273" y="10" width="2" height="18" />
        {/* crane */}
        <Rect x="296" y="30" width="4" height="50" />
        <Rect x="284" y="28" width="44" height="3" />
        <Rect x="324" y="31" width="1.5" height="12" />
        {/* right towers + palm */}
        <Rect x="334" y="40" width="16" height="40" rx="2" />
        <Rect x="354" y="26" width="14" height="54" rx="2" />
        <Path d="M384 80c1-10 2-18 2-24" stroke={color} strokeWidth={3} fill="none" />
        <Path d="M386 56c-7-5-14-4-17-1 5 0 11 1 17 3zM386 56c5-7 12-8 16-5-5 0-10 2-16 5z" />
      </G>
    </Svg>
  );
}
