import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "StealthBridge proof page";
export const size = OG_SIZE;
export const contentType = "image/png";
export default function Image() {
  return ogCard("Proof", ["Check it yourself.", "Public facts, with sources."]);
}
