import type { CSSProperties } from "react";
import type { SiteContent } from "@/lib/types";

export function profileFrameStyle(
  content: Pick<
    SiteContent,
    | "profileFramePreset"
    | "profileFrameColorMode"
    | "profileFrameColor"
    | "profileFrameBorderWidth"
    | "profileFrameRotation"
    | "profileFrameShadow"
    | "profileFrameRadii"
  >,
  themeAccent: string,
) {
  const preset = content.profileFramePreset;
  const radii = content.profileFrameRadii;
  let borderRadius = `${radii[0]}% ${radii[1]}% ${radii[2]}% ${radii[3]}%`;
  let clipPath = "none";

  if (preset === "arch") borderRadius = "50% 50% 8% 8%";
  if (preset === "circle") borderRadius = "50%";
  if (preset === "rounded") borderRadius = "22%";
  if (preset === "organic") {
    borderRadius = "48% 52% 35% 65% / 58% 38% 62% 42%";
  }
  if (preset === "squircle") borderRadius = "32% 14% 32% 14%";
  if (preset === "diamond") {
    borderRadius = "0";
    clipPath = "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)";
  }

  const borderColor =
    content.profileFrameColorMode === "custom"
      ? content.profileFrameColor
      : themeAccent;

  return {
    borderRadius,
    clipPath,
    padding: `${content.profileFrameBorderWidth}px`,
    background: borderColor,
    transform: `rotate(${content.profileFrameRotation}deg)`,
    boxShadow:
      content.profileFrameShadow > 0
        ? `0 ${Math.round(content.profileFrameShadow / 2)}px ${content.profileFrameShadow}px color-mix(in srgb, ${borderColor} 38%, transparent)`
        : "none",
    "--frame-radius": borderRadius,
    "--frame-clip": clipPath,
    "--frame-inset": `${content.profileFrameBorderWidth}px`,
  } as CSSProperties;
}
