import {
  Image,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle
} from "react-native";
import { isRemoteAssetUrl, type Book } from "@shortbook/content";

export function BookCover({
  book,
  compact = false,
  style
}: {
  book: Book;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const titleLines = book.title.split(" ").slice(0, compact ? 3 : 4);
  const hasRemoteCover = isRemoteAssetUrl(book.coverImage);

  return (
    <View
      style={[
        styles.cover,
        compact ? styles.compactCover : styles.regularCover,
        { backgroundColor: hasRemoteCover ? "#f7f0da" : book.theme.accent },
        style
      ]}
    >
      {hasRemoteCover ? (
        <Image
          source={{ uri: book.coverImage }}
          style={StyleSheet.absoluteFillObject}
          resizeMode="cover"
        />
      ) : (
        <>
          <View style={[styles.spine, { backgroundColor: "rgba(255,255,255,0.16)" }]} />
          <View style={[styles.glowCircle, { backgroundColor: book.theme.glow }]} />
          <View
            style={[
              styles.cornerArc,
              {
                borderColor: "rgba(255,255,255,0.18)"
              }
            ]}
          />
          <View
            style={[
              styles.cornerArc,
              styles.cornerArcSecondary,
              {
                borderColor: "rgba(255,255,255,0.1)"
              }
            ]}
          />
          <View style={styles.overlay} />
        </>
      )}

      {hasRemoteCover ? <View style={styles.imageShine} /> : null}

      {!hasRemoteCover ? (
        <View style={styles.content}>
          <View>
            <Text style={styles.categoryPill}>{book.category}</Text>
            <View style={styles.titleStack}>
              {titleLines.map((line) => (
                <Text
                  key={`${book.id}-${line}`}
                  style={[
                    styles.title,
                    compact ? styles.compactTitle : styles.regularTitle,
                    { color: book.theme.accentStrong }
                  ]}
                >
                  {line}
                </Text>
              ))}
            </View>
          </View>

          <View style={styles.meta}>
            <Text style={styles.author}>{book.author}</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    overflow: "hidden",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(64, 36, 15, 0.12)",
    shadowColor: "#3e1f08",
    shadowOpacity: 0.18,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 14 },
    elevation: 8,
    alignSelf: "center"
  },
  regularCover: {
    width: 214,
    aspectRatio: 0.68
  },
  compactCover: {
    width: 104,
    aspectRatio: 0.68,
    borderRadius: 20
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255,255,255,0.06)"
  },
  imageShine: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255,255,255,0.02)"
  },
  spine: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 12
  },
  glowCircle: {
    position: "absolute",
    top: 24,
    right: -28,
    width: 126,
    height: 126,
    borderRadius: 999,
    opacity: 0.72
  },
  cornerArc: {
    position: "absolute",
    right: 16,
    bottom: 18,
    width: 124,
    height: 124,
    borderRadius: 999,
    borderWidth: 1
  },
  cornerArcSecondary: {
    width: 96,
    height: 96,
    right: 30,
    bottom: 32
  },
  content: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: 15,
    paddingVertical: 16
  },
  categoryPill: {
    alignSelf: "flex-start",
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.26)",
    overflow: "hidden",
    paddingHorizontal: 10,
    paddingVertical: 5,
    color: "#fff7e9",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
    textTransform: "uppercase"
  },
  titleStack: {
    marginTop: 12,
    gap: 1
  },
  title: {
    letterSpacing: -0.6,
    fontWeight: "700"
  },
  regularTitle: {
    fontSize: 22,
    lineHeight: 26
  },
  compactTitle: {
    fontSize: 13,
    lineHeight: 16
  },
  meta: {
    marginTop: 12,
    gap: 6
  },
  author: {
    color: "#fff8ec",
    fontSize: 12,
    fontWeight: "700"
  }
});
