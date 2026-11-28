import { logoUrl, type Network } from "@/data/networks";
import { cn } from "@/lib/utils";

/** Small circular brand logo; renders nothing when the network has no logo */
export function BrandBadge({ network, size = 20, className }: { network: Network | null; size?: number; className?: string }) {
  const src = logoUrl(network);
  if (!src) return null;
  return <img src={src} alt="" width={size} height={size} loading="lazy" decoding="async" className={cn("shrink-0 rounded-full bg-white object-cover ring-1 ring-black/10", className)} />;
}
