import {
  Image,
  ImageBackground,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle
} from "react-native";
import { isRemoteAssetUrl } from "@shortbook/content";

const scenePalette: Record<
  string,
  {
    sky: string;
    glow: string;
    hill: string;
    accent: string;
    label: string;
  }
> = {
  "sunrise-archive": {
    sky: "#ffdfab",
    glow: "#ff9f5b",
    hill: "#29435a",
    accent: "#f6f1d6",
    label: "hidden samples"
  },
  "mirror-note": {
    sky: "#f8dfc0",
    glow: "#e77f54",
    hill: "#4a2630",
    accent: "#fff4ea",
    label: "selective proof"
  },
  "anchor-ledger": {
    sky: "#ffe5bb",
    glow: "#f08c36",
    hill: "#2f4858",
    accent: "#fff4df",
    label: "past costs"
  },
  "signal-radar": {
    sky: "#f6f1c2",
    glow: "#ffb347",
    hill: "#224b52",
    accent: "#fef6e5",
    label: "loud memory"
  },
  "halo-stage": {
    sky: "#ffe3cc",
    glow: "#ef9955",
    hill: "#49212d",
    accent: "#fff4ed",
    label: "first impression"
  },
  "tower-voice": {
    sky: "#fce2bf",
    glow: "#d78346",
    hill: "#2b3b52",
    accent: "#fff4e6",
    label: "borrowed certainty"
  },
  "compass-trail": {
    sky: "#ffe8b8",
    glow: "#e39a3c",
    hill: "#27465c",
    accent: "#fff7df",
    label: "process over luck"
  },
  "mountain-lantern": {
    sky: "#fce2b7",
    glow: "#e88a32",
    hill: "#203c4a",
    accent: "#fff6e3",
    label: "early confidence"
  },
  "seed-loop": {
    sky: "#dff4cc",
    glow: "#86c55b",
    hill: "#23522b",
    accent: "#edfbe1",
    label: "identity vote"
  },
  "window-tag": {
    sky: "#e6f8d8",
    glow: "#7ec764",
    hill: "#274c2b",
    accent: "#f4ffea",
    label: "visible cue"
  },
  "river-step": {
    sky: "#e6f7d0",
    glow: "#67c67d",
    hill: "#20513c",
    accent: "#efffea",
    label: "low friction"
  },
  "ledger-check": {
    sky: "#dff2d4",
    glow: "#8cd36d",
    hill: "#2b532f",
    accent: "#effbe5",
    label: "next vote"
  },
  "compass-split": {
    sky: "#dae6ff",
    glow: "#7aa4ff",
    hill: "#1b3558",
    accent: "#eef4ff",
    label: "trade-offs"
  },
  "gate-line": {
    sky: "#dde8ff",
    glow: "#82a8ff",
    hill: "#20395c",
    accent: "#eff4ff",
    label: "boundaries"
  },
  "lantern-map": {
    sky: "#dce8ff",
    glow: "#8bb1ff",
    hill: "#17385f",
    accent: "#eef5ff",
    label: "explore first"
  },
  "focus-arch": {
    sky: "#dfeaff",
    glow: "#79a0ef",
    hill: "#17324a",
    accent: "#edf4ff",
    label: "protect the core"
  }
};

function getPalette(scene: string) {
  return scenePalette[scene.replace(/-(practice|celebrate)$/, "")] ?? {
    sky: "#f2ead6",
    glow: "#d8ad6b",
    hill: "#4b3623",
    accent: "#fff9ef",
    label: "shortbook"
  };
}

export function SceneAvatar({
  scene,
  style
}: {
  scene: string;
  style?: StyleProp<ViewStyle>;
}) {
  const palette = getPalette(scene);
  const isRemoteScene = isRemoteAssetUrl(scene);

  return (
    <View style={[styles.avatar, { backgroundColor: palette.sky }, style]}>
      {isRemoteScene ? (
        <Image source={{ uri: scene }} style={styles.remoteAvatar} resizeMode="cover" />
      ) : (
        <>
          <View style={[styles.avatarGlow, { backgroundColor: palette.glow }]} />
          <View style={[styles.avatarHill, { backgroundColor: palette.hill }]} />
          <View style={[styles.avatarPersonHead, { backgroundColor: palette.accent }]} />
          <View style={[styles.avatarPersonBody, { backgroundColor: palette.accent }]} />
        </>
      )}
    </View>
  );
}

export function SceneIllustration({
  scene,
  title,
  style
}: {
  scene: string;
  title: string;
  style?: StyleProp<ViewStyle>;
}) {
  const palette = getPalette(scene);
  const isRemoteScene = isRemoteAssetUrl(scene);

  return (
    <View style={[styles.illustration, { backgroundColor: palette.sky }, style]}>
      {isRemoteScene ? (
        <ImageBackground
          source={{ uri: scene }}
          resizeMode="cover"
          style={StyleSheet.absoluteFillObject}
          imageStyle={styles.remoteIllustration}
        >
          <View style={styles.remoteIllustrationOverlay} />
        </ImageBackground>
      ) : (
        <>
          <View style={[styles.sceneGlow, { backgroundColor: palette.glow }]} />
          <View style={[styles.sceneHill, { backgroundColor: palette.hill }]} />
          <View style={[styles.sceneLake, { backgroundColor: palette.accent }]} />
          <View style={[styles.scenePersonHead, { backgroundColor: palette.accent }]} />
          <View style={[styles.scenePersonBody, { backgroundColor: palette.accent }]} />
          <Text style={styles.sceneLabel}>{palette.label}</Text>
        </>
      )}
      <View style={styles.sceneCaption}>
        <Text style={styles.sceneCaptionKicker}>scene</Text>
        <Text style={styles.sceneCaptionTitle}>{title}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    overflow: "hidden",
    borderRadius: 999,
    backgroundColor: "#f2ead6"
  },
  remoteAvatar: {
    width: "100%",
    height: "100%"
  },
  avatarGlow: {
    position: "absolute",
    top: "18%",
    left: "22%",
    width: "56%",
    height: "56%",
    borderRadius: 999
  },
  avatarHill: {
    position: "absolute",
    left: -4,
    right: -4,
    bottom: -4,
    height: "48%",
    borderTopLeftRadius: 999,
    borderTopRightRadius: 999
  },
  avatarPersonHead: {
    position: "absolute",
    top: "35%",
    left: "42%",
    width: "16%",
    height: "16%",
    borderRadius: 999
  },
  avatarPersonBody: {
    position: "absolute",
    top: "48%",
    left: "48%",
    width: "4%",
    height: "22%",
    borderRadius: 999
  },
  illustration: {
    overflow: "hidden",
    borderRadius: 34,
    minHeight: 300,
    padding: 20
  },
  remoteIllustration: {
    borderRadius: 34
  },
  remoteIllustrationOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(32,16,8,0.18)"
  },
  sceneGlow: {
    position: "absolute",
    top: 26,
    left: "50%",
    marginLeft: -54,
    width: 108,
    height: 108,
    borderRadius: 999,
    opacity: 0.85
  },
  sceneHill: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 170,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40
  },
  sceneLake: {
    position: "absolute",
    left: 26,
    right: 26,
    bottom: 52,
    height: 54,
    borderRadius: 999,
    opacity: 0.92
  },
  scenePersonHead: {
    position: "absolute",
    bottom: 142,
    left: "50%",
    marginLeft: -24,
    width: 48,
    height: 48,
    borderRadius: 999
  },
  scenePersonBody: {
    position: "absolute",
    bottom: 78,
    left: "50%",
    marginLeft: -6,
    width: 12,
    height: 76,
    borderRadius: 999
  },
  sceneLabel: {
    alignSelf: "flex-start",
    borderRadius: 999,
    backgroundColor: "rgba(0,0,0,0.12)",
    overflow: "hidden",
    paddingHorizontal: 12,
    paddingVertical: 6,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.4,
    textTransform: "uppercase",
    color: "rgba(0,0,0,0.55)"
  },
  sceneCaption: {
    marginTop: "auto",
    borderRadius: 28,
    backgroundColor: "rgba(255,255,255,0.72)",
    paddingHorizontal: 18,
    paddingVertical: 16
  },
  sceneCaptionKicker: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.4,
    textTransform: "uppercase",
    color: "rgba(0,0,0,0.45)"
  },
  sceneCaptionTitle: {
    marginTop: 8,
    fontSize: 24,
    lineHeight: 29,
    fontWeight: "700",
    letterSpacing: -0.8,
    color: "#241008"
  }
});
