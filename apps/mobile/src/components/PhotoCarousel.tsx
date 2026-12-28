import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import {
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { colors, radius, sizes, spacing } from '@/theme';
import { Icon } from './Icon';

type PhotoCarouselProps = {
  photoUrls: string[];
};

export function PhotoCarousel({
  photoUrls,
}: PhotoCarouselProps) {
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const [selected, select] = useState<string>();

  const onLayout = (e: LayoutChangeEvent) => {
    setWidth(e.nativeEvent.layout.width);
  };

  const onScroll = (
    e: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    if (width > 0) {
      setPage(
        Math.round(
          e.nativeEvent.contentOffset.x / width,
        ),
      );
    }
  };

  if (photoUrls.length === 0) {
    return (
      <View
        style={[styles.frame, styles.placeholder]}
        accessibilityLabel="No photo"
      >
        <Icon
          name="image"
          size="default"
          color="muted"
        />
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.frame} onLayout={onLayout}>
        {width > 0 && (
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={onScroll}
          >
            {photoUrls.map((url, i) => (
              <Pressable
                key={`${url}-${i}`}
                accessibilityRole="button"
                accessibilityLabel="Zoom photo"
                onPress={() => select(url)}
              >
                <Image
                  source={{ uri: url }}
                  style={{
                    width,
                    height: sizes.detailPhoto,
                  }}
                  contentFit="cover"
                  accessibilityLabel={
                    `Photo ${i + 1} of ${photoUrls.length}`
                  }
                />

                <View style={styles.zoomBadge}>
                  <Text style={styles.zoomBadgeText}>
                    ＋ Zoom
                  </Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        )}
      </View>

      {/* Full-screen image */}
      {selected && (
        <ZoomViewer
          uri={selected}
          close={() => select(undefined)}
        />
      )}

      {/* Multiple photo indicators */}
      {photoUrls.length > 1 && (
        <View style={styles.dots}>
          {photoUrls.map((url, i) => (
            <View
              key={`${url}-${i}`}
              style={[
                styles.dot,
                i === page && styles.dotActive,
              ]}
            />
          ))}
        </View>
      )}
    </View>
  );
}

// Full-screen zoom viewer

type ZoomViewerProps = {
  uri: string;
  close: () => void;
};

function ZoomViewer({
  uri,
  close,
}: ZoomViewerProps) {
  const [scale, setScale] = useState(1);

  const [size, setSize] = useState({
    w: 0,
    h: 0,
  });

  const [offset, move] = useState({
    x: 0,
    y: 0,
  });

  const pan = useMemo(
    () => createPan(scale, size, move),
    [scale, size],
  );

  return (
    <Modal
      visible
      animationType="fade"
      onRequestClose={close}
    >
      <View style={styles.modalContainer}>
        {/* Top bar */}

        <View style={styles.topBar}>
          <Text style={styles.viewerTitle}>
            Photo Viewer
          </Text>

          <Pressable
            onPress={close}
            accessibilityRole="button"
            accessibilityLabel="Close photo"
            style={styles.closeButton}
          >
            <Text style={styles.closeText}>
              ✕
            </Text>
          </Pressable>
        </View>

        {/* Zoomable image */}

        <View
          style={styles.imageContainer}
          onLayout={({ nativeEvent: { layout } }) =>
            setSize({
              w: layout.width,
              h: layout.height,
            })
          }
          {...pan.panHandlers}
        >
          <Image
            source={{ uri }}
            contentFit="contain"
            style={{
              flex: 1,
              transform: [
                { translateX: offset.x },
                { translateY: offset.y },
                { scale },
              ],
            }}
          />
        </View>

        {/* Instructions */}

        <Text style={styles.hint}>
          {scale > 1
            ? 'Drag to move the image'
            : 'Select a zoom level'}
        </Text>

        {/* Zoom controls */}

        <View style={styles.controls}>
          {[1, 2, 3, 4].map((n) => (
            <Pressable
              key={n}
              accessibilityRole="button"
              accessibilityState={{
                selected: n === scale,
              }}
              style={[
                styles.zoomButton,
                scale === n &&
                  styles.activeZoomButton,
              ]}
              onPress={() => {
                setScale(n);
                pan.reset();
              }}
            >
              <Text
                style={[
                  styles.zoomText,
                  scale === n &&
                    styles.activeZoomText,
                ]}
              >
                {n}×
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </Modal>
  );
}

// Image dragging functionality

function createPan(
  scale: number,
  size: { w: number; h: number },
  move: (offset: {
    x: number;
    y: number;
  }) => void,
) {
  let start = { x: 0, y: 0 };
  let position = start;

  const reset = () => {
    position = { x: 0, y: 0 };
    move(position);
  };

  const responder = PanResponder.create({
    onStartShouldSetPanResponder: () => scale > 1,

    onPanResponderGrant: () => {
      start = position;
    },

    onPanResponderMove: (_, gesture) => {
      const clamp = (
        value: number,
        limit: number,
      ) =>
        Math.min(
          limit,
          Math.max(-limit, value),
        );

      position = {
        x: clamp(
          start.x + gesture.dx,
          (size.w * (scale - 1)) / 2,
        ),

        y: clamp(
          start.y + gesture.dy,
          (size.h * (scale - 1)) / 2,
        ),
      };

      move(position);
    },
  });

  return {
    reset,
    panHandlers: responder.panHandlers,
  };
}

// Styles

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.xs,
  },

  frame: {
    height: sizes.detailPhoto,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.bg.muted,
  },

  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xs,
  },

  dot: {
    width: sizes.carouselDot,
    height: sizes.carouselDot,
    borderRadius: radius.full,
    backgroundColor: colors.border.default,
  },

  dotActive: {
    backgroundColor: colors.brand.primary,
  },

  zoomBadge: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },

  zoomBadgeText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },

  modalContainer: {
    flex: 1,
    backgroundColor: '#081020',
    paddingTop: 45,
    paddingBottom: 40,
  },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 12,
  },

  viewerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },

  closeButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#263348',
    justifyContent: 'center',
    alignItems: 'center',
  },

  closeText: {
    color: '#FFFFFF',
    fontSize: 22,
  },

  imageContainer: {
    flex: 1,
    overflow: 'hidden',
  },

  hint: {
    color: '#AAB6CC',
    textAlign: 'center',
    fontSize: 13,
    marginVertical: 16,
  },

  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
  },

  zoomButton: {
    width: 54,
    height: 48,
    backgroundColor: '#263348',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },

  activeZoomButton: {
    backgroundColor: '#FDB022',
  },

  zoomText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },

  activeZoomText: {
    color: '#0A1A4F',
  },
});