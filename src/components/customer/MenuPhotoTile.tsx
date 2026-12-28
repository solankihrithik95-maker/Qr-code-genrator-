"use client";

import { useEffect, useRef, useState } from "react";
import { UtensilsCrossed } from "lucide-react";
import type { ResolvedMenuTheme } from "@/lib/themes/menu-themes";
import { cn } from "@/lib/utils/cn";

export function MenuPhotoTile({
  src,
  alt,
  width,
  height,
  prioritize = false,
  illustrative = false,
  showSampleBadge = false,
  theme,
  className,
  imgClassName,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  prioritize?: boolean;
  illustrative?: boolean;
  showSampleBadge?: boolean;
  theme: ResolvedMenuTheme;
  className?: string;
  imgClassName?: string;
}) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const loaded = loadedSrc === src;
  const errored = failedSrc === src;

  useEffect(() => {
    const img = imgRef.current;
    if (!img || !img.complete || img.naturalWidth === 0) return;
    const frame = requestAnimationFrame(() => setLoadedSrc(src));
    return () => cancelAnimationFrame(frame);
  }, [src]);

  return (
    <div
      style={{
        backgroundColor: theme.cardAltBg,
        borderColor: theme.borderHex,
      }}
      className={cn("relative overflow-hidden border", className)}
    >
      {/* Reserved placeholder immediately visible prior to image paint or on fallback */}
      {(!loaded || errored) && (
        <div
          aria-hidden="true"
          style={{
            backgroundColor: theme.cardAltBg,
            color: theme.mutedHex,
          }}
          className={cn(
            "absolute inset-0 flex items-center justify-center",
            !errored && "animate-pulse",
          )}
        >
          <UtensilsCrossed className="h-4 w-4 opacity-45" />
        </div>
      )}

      {!errored && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          src={src}
          alt={illustrative ? `${alt} (illustrative sample photo)` : alt}
          title={illustrative ? "Illustrative sample photo" : alt}
          width={width}
          height={height}
          loading={prioritize ? "eager" : "lazy"}
          fetchPriority={prioritize ? "high" : "auto"}
          decoding={prioritize ? "sync" : "async"}
          onLoad={() => setLoadedSrc(src)}
          onError={() => {
            setFailedSrc(src);
            setLoadedSrc(src);
          }}
          className={cn(
            "relative z-10 h-full w-full object-cover",
            imgClassName,
          )}
        />
      )}

      {showSampleBadge && illustrative && !errored && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-black/65 py-[1px] text-center text-[8px] font-semibold leading-tight tracking-wide text-white"
        >
          Sample
        </span>
      )}
    </div>
  );
}
