import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Keyboard, Platform, StyleSheet, View, type KeyboardEvent, type StyleProp, type ViewStyle } from 'react-native';

interface KeyboardInsetViewProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

// iOS announces the keyboard before it moves (smoother); Android only after.
const SHOW_EVENT = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
const HIDE_EVENT = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

/**
 * Keeps its bottom content (e.g. a message composer) above the on-screen keyboard.
 *
 * Measures where the view really ends on screen and pads it by the part the keyboard covers.
 * Unlike React Native's `KeyboardAvoidingView` it works on Android with edge-to-edge (the window
 * is not resized) and when the view is nested below other content (it measures in the window,
 * not relative to its parent).
 */
export function KeyboardInsetView({ children, style }: KeyboardInsetViewProps) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [inset, setInset] = useState(0);

  useEffect(() => {
    const onShow = (event: KeyboardEvent) => {
      const keyboardTop = event.endCoordinates.screenY;
      ref.current?.measureInWindow((_x, y, _width, height) => {
        setInset(Math.max(0, y + height - keyboardTop));
      });
    };
    const show = Keyboard.addListener(SHOW_EVENT, onShow);
    const hide = Keyboard.addListener(HIDE_EVENT, () => setInset(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return (
    <View ref={ref} style={[styles.container, style, { paddingBottom: inset }]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
