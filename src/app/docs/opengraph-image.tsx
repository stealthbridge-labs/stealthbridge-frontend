import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "StealthBridge docs";
export const size = OG_SIZE;
export const contentType = "image/png";
export default function Image() {
  return ogCard("Docs", ["How to use", "StealthBridge."]);
}
