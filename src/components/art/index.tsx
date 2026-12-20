import { SpiderMaskArt, type SpiderView } from "./SpiderMaskArt";
import { DoomMaskArt, type DoomView } from "./DoomMaskArt";
import type { ProductId } from "@/config/store";

export type MaskArtView = SpiderView | DoomView;

/** Maps a product id to the matching illustration component and its four views. */
export function MaskArt({ product, view, className }: { product: ProductId; view: MaskArtView; className?: string }) {
  if (product === "spider-man-mask") return <SpiderMaskArt view={view as SpiderView} className={className} />;
  return <DoomMaskArt view={view as DoomView} className={className} />;
}

export const MASK_VIEWS: readonly MaskArtView[] = ["front", "three-quarter", "side", "detail"] as const;