// Dark studio backdrop shared by the 3D demo and every 2D muscle-map tile:
// a charcoal gradient with a soft blue spotlight behind the figure.
import React from 'react';
import { StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { C } from '@/lib/theme';

export default function TileBg({ id = 'tile' }: { id?: string }) {
  const gid = 'spot' + id.replace(/[^a-zA-Z0-9]/g, '');
  return (
    <>
      <LinearGradient colors={[C.tile1, C.tile2, '#08080a']} locations={[0, 0.65, 1]} style={StyleSheet.absoluteFill} pointerEvents="none" />
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <RadialGradient id={gid} cx="50%" cy="42%" rx="55%" ry="50%">
            <Stop offset="0" stopColor="#8fb0ff" stopOpacity={0.2} />
            <Stop offset="1" stopColor="#8fb0ff" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gid})`} />
      </Svg>
    </>
  );
}
