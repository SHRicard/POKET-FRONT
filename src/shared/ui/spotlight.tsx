import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ComponentRef,
  type ReactNode,
} from 'react';
import { ScrollView, View, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native';

export { SpotlightIds, tabSpotlightId } from './spotlight-ids';

/**
 * Spotlight targets: elements a guided walkthrough can point at, by id. A screen marks an
 * element with `SpotlightTarget` (or `useSpotlightTarget`); the guide looks the id up, scrolls
 * it into view when it lives in a `SpotlightScrollView`, and measures it in window coordinates.
 */

export interface SpotlightRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SpotlightTargetHandle {
  measure: () => Promise<SpotlightRect | null>;
  /** Scrolls the element into view (only inside a `SpotlightScrollView`). */
  reveal?: () => Promise<void>;
}

type HostView = ComponentRef<typeof View>;

/** Several mounts of one id (e.g. a screen kept alive by a stack): the newest wins. */
const targets = new Map<string, SpotlightTargetHandle[]>();

function registerSpotlightTarget(id: string, handle: SpotlightTargetHandle): () => void {
  targets.set(id, [...(targets.get(id) ?? []), handle]);
  return () => {
    const remaining = (targets.get(id) ?? []).filter((candidate) => candidate !== handle);
    if (remaining.length > 0) targets.set(id, remaining);
    else targets.delete(id);
  };
}

export function getSpotlightTarget(id: string): SpotlightTargetHandle | undefined {
  return targets.get(id)?.at(-1);
}

function measureView(view: HostView | null): Promise<SpotlightRect | null> {
  return new Promise((resolve) => {
    if (!view) {
      resolve(null);
      return;
    }
    view.measureInWindow((x, y, width, height) =>
      resolve(width > 0 && height > 0 ? { x, y, width, height } : null),
    );
  });
}

interface SpotlightScrollContextValue {
  reveal: (view: HostView | null) => Promise<void>;
}

const SpotlightScrollContext = createContext<SpotlightScrollContextValue | null>(null);

/** Marks the element the returned ref is attached to as the spotlight target `id`. */
export function useSpotlightTarget(id: string | undefined) {
  const ref = useRef<HostView>(null);
  const scroll = useContext(SpotlightScrollContext);

  useEffect(() => {
    if (!id) return undefined;
    return registerSpotlightTarget(id, {
      measure: () => measureView(ref.current),
      reveal: scroll ? () => scroll.reveal(ref.current) : undefined,
    });
  }, [id, scroll]);

  return ref;
}

interface SpotlightTargetProps {
  id: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/** Wraps an element so a guided walkthrough can point at it. */
export function SpotlightTarget({ id, style, children }: SpotlightTargetProps) {
  const ref = useSpotlightTarget(id);
  return (
    <View ref={ref} collapsable={false} style={style}>
      {children}
    </View>
  );
}

/** Space left above a revealed element, so the guide's bubble can sit over it when needed. */
const REVEAL_OFFSET = 120;

/** A ScrollView that can scroll its spotlight targets into view. */
export function SpotlightScrollView({ children, contentContainerStyle, ...props }: ScrollViewProps) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const contentRef = useRef<HostView>(null);

  const value = useMemo<SpotlightScrollContextValue>(
    () => ({
      reveal: (view) =>
        new Promise((resolve) => {
          const content = contentRef.current;
          const scroll = scrollRef.current;
          if (!view || !content || !scroll) {
            resolve();
            return;
          }
          view.measureLayout(
            content,
            (_x, y) => {
              scroll.scrollTo({ y: Math.max(0, y - REVEAL_OFFSET), animated: false });
              resolve();
            },
            () => resolve(),
          );
        }),
    }),
    [],
  );

  return (
    <SpotlightScrollContext value={value}>
      <ScrollView ref={scrollRef} {...props}>
        <View ref={contentRef} collapsable={false} style={contentContainerStyle}>
          {children}
        </View>
      </ScrollView>
    </SpotlightScrollContext>
  );
}
