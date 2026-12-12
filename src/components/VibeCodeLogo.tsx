import { useId } from 'react';
import Svg, { ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

const V_PATH = 'M17.37,13.96 L24.15,26.91 L29.90,17.23 L34.50,19.97 L23.85,37.89 L12.63,16.44 Z';
const SPARK_PATH = 'M35.60,10.05 L38.45,12.90 L35.60,15.75 L32.75,12.90 Z';

export function VibeCodeLogo({ size = 28 }: { size?: number }) {
  const id = useId().replace(/:/g, '');
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessible={false}>
      <Defs>
        <LinearGradient id={`${id}-fill`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#4C6288" />
          <Stop offset="0.42" stopColor="#1B2C4A" />
          <Stop offset="1" stopColor="#0C1524" />
        </LinearGradient>
        <LinearGradient id={`${id}-shine`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.45" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </LinearGradient>
        <ClipPath id={`${id}-clip`}>
          <Rect width={48} height={48} rx={12} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${id}-clip)`}>
        <Rect width={48} height={48} fill={`url(#${id}-fill)`} />
        <Rect width={48} height={20} fill={`url(#${id}-shine)`} />
        <Path d={V_PATH} fill="#F5F8FF" />
        <Path d={SPARK_PATH} fill="#FFFFFF" />
      </G>
      <Rect x={0.5} y={0.5} width={47} height={47} rx={11.6} fill="none" stroke="rgba(255,255,255,0.32)" strokeWidth={1} />
    </Svg>
  );
}
