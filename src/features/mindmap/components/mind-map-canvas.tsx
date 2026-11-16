import { LocateFixed } from '@/shared/icons';
import { StyleSheet, View } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path, Rect, Text as SvgText, TSpan } from 'react-native-svg';

import { strings } from '@/shared/strings';
import { Spacing, useTheme } from '@/shared/theme';
import { IconButton } from '@/shared/ui';
import type { MindNode } from '@/shared/types/api';

import {
  LABEL_FONT_SIZE,
  LABEL_LINE_HEIGHT,
  MAX_ZOOM,
  MIN_ZOOM,
  NODE_HEIGHT,
  NODE_RADIUS,
  NODE_WIDTH,
} from '../constants';
import { layoutMindMap, linkPath, type LaidOutNode } from '../model/layout';

interface MindMapCanvasProps {
  root: MindNode;
}

const LINK_STROKE_WIDTH = 1.5;
const ROOT_FONT_WEIGHT = '700';
const NODE_FONT_WEIGHT = '500';

interface NodeColors {
  fill: string;
  text: string;
}

function NodeShape({ node, colors }: { node: LaidOutNode; colors: NodeColors }) {
  const centerX = node.x + NODE_WIDTH / 2;
  const textBlockHeight = node.lines.length * LABEL_LINE_HEIGHT;
  const firstBaseline = node.y + (NODE_HEIGHT - textBlockHeight) / 2 + LABEL_FONT_SIZE;
  return (
    <>
      <Rect
        x={node.x}
        y={node.y}
        width={NODE_WIDTH}
        height={NODE_HEIGHT}
        rx={NODE_RADIUS}
        fill={colors.fill}
      />
      <SvgText
        fill={colors.text}
        fontSize={LABEL_FONT_SIZE}
        fontWeight={node.depth === 0 ? ROOT_FONT_WEIGHT : NODE_FONT_WEIGHT}
        textAnchor="middle">
        {node.lines.map((line, index) => (
          <TSpan key={index} x={centerX} y={firstBaseline + index * LABEL_LINE_HEIGHT}>
            {line}
          </TSpan>
        ))}
      </SvgText>
    </>
  );
}

/** Mind map drawn with SVG; drag to pan and pinch to zoom. */
export function MindMapCanvas({ root }: MindMapCanvasProps) {
  const theme = useTheme();
  const layout = layoutMindMap(root);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);

  const pan = usePanGesture({
    onUpdate: (event) => {
      'worklet';
      translateX.set(translateX.get() + event.changeX);
      translateY.set(translateY.get() + event.changeY);
    },
  });
  const pinch = usePinchGesture({
    onUpdate: (event) => {
      'worklet';
      scale.set(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, scale.get() * event.scaleChange)));
    },
  });
  const gesture = useSimultaneousGestures(pan, pinch);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.get() },
      { translateY: translateY.get() },
      { scale: scale.get() },
    ],
  }));

  const resetView = () => {
    translateX.set(withTiming(0));
    translateY.set(withTiming(0));
    scale.set(withTiming(1));
  };

  const colorsFor = (node: LaidOutNode): NodeColors => {
    if (node.depth === 0) return { fill: theme.accent, text: theme.onAccent };
    if (node.depth === 1) return { fill: theme.accentSoft, text: theme.text };
    return { fill: theme.backgroundElement, text: theme.text };
  };

  return (
    <View style={styles.viewport} accessible accessibilityLabel={strings.mindmap.canvasLabel}>
      <GestureDetector gesture={gesture}>
        <View style={styles.gestureArea}>
          <Animated.View style={[{ width: layout.width, height: layout.height }, animatedStyle]}>
            <Svg width={layout.width} height={layout.height}>
              {layout.links.map((link) => (
                <Path
                  key={link.id}
                  d={linkPath(link)}
                  stroke={theme.border}
                  strokeWidth={LINK_STROKE_WIDTH}
                  fill="none"
                />
              ))}
              {layout.nodes.map((node) => (
                <NodeShape key={node.id} node={node} colors={colorsFor(node)} />
              ))}
            </Svg>
          </Animated.View>
        </View>
      </GestureDetector>
      <IconButton
        icon={LocateFixed}
        filled
        accessibilityLabel={strings.mindmap.resetView}
        onPress={resetView}
        style={styles.resetButton}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: { flex: 1, overflow: 'hidden' },
  gestureArea: { flex: 1 },
  resetButton: { position: 'absolute', right: Spacing.three, bottom: Spacing.three },
});
