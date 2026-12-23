import { View } from "react-native";
import Svg, { Circle, Polyline } from "react-native-svg";
import { C } from "../theme";

interface Props {
  data: number[];
  width?: number;
  height?: number;
  color?: string;
}

/** 轻量趋势线（原生 SVG 折线） */
export default function Sparkline({
  data,
  width = 90,
  height = 28,
  color = C.cyan,
}: Props) {
  if (!data || data.length < 2) {
    return <View style={{ width, height }} />;
  }
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const step = width / (data.length - 1);
  const pts = data.map((v, i) => {
    const x = i * step;
    const y = height - 2 - ((v - min) / range) * (height - 4);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const last = pts[pts.length - 1].split(",");

  return (
    <Svg width={width} height={height}>
      <Polyline
        points={pts.join(" ")}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        opacity={0.9}
      />
      <Circle cx={Number(last[0])} cy={Number(last[1])} r={2} fill={color} />
    </Svg>
  );
}
