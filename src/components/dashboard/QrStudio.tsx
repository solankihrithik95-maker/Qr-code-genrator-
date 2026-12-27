"use client";

import { useEffect, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Printer,
  QrCode,
} from "lucide-react";
import { AGENCY_NAME } from "@/lib/brand";
import { buildRestaurantQrUrl, generateQrDataUrl } from "@/lib/qr/generate-qr";
import { copyTextToClipboard } from "@/lib/utils/clipboard";
import { cn } from "@/lib/utils/cn";
import type { QrPlacementSource, Restaurant } from "@/types/domain";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  StatusBanner,
} from "@/components/ui";

type PlacementChoice = "legacy" | Exclude<QrPlacementSource, "unknown">;

const PLACEMENT_OPTIONS: Array<{
  id: PlacementChoice;
  label: string;
  hint: string;
}> = [
  { id: "counter", label: "Counter Standee", hint: "Billing counter (?src=counter)" },
  { id: "table", label: "Table Standee", hint: "Dining tables (?src=table)" },
  { id: "receipt", label: "Bill / Receipt", hint: "Takeaway/bill slip (?src=receipt)" },
  { id: "legacy", label: "Default / Legacy", hint: "Clean path without ?src=" },
];

export function QrStudio({
  restaurant,
  initialBaseUrl,
  initialQrDataUrl,
}: {
  restaurant: Restaurant;
  initialBaseUrl: string;
  initialQrDataUrl: string;
}) {
  const [baseUrl, setBaseUrl] = useState(initialBaseUrl);
  const [placement, setPlacement] = useState<PlacementChoice>("counter");
  const [qrDataUrl, setQrDataUrl] = useState(initialQrDataUrl);
  const [copiedLink, setCopiedLink] = useState(false);
  const [downloadingStandee, setDownloadingStandee] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const targetUrl = buildRestaurantQrUrl(
    baseUrl,
    restaurant.slug,
    placement === "legacy" ? undefined : placement,
  );
  const isLocalhost =
    targetUrl.includes("localhost") || targetUrl.includes("127.0.0.1");

  useEffect(() => {
    let active = true;
    generateQrDataUrl(targetUrl, 1024)
      .then((url) => {
        if (active) {
          setError(null);
          setQrDataUrl(url);
        }
      })
      .catch(() => {
        if (active) {
          setError("Enter a valid URL starting with https:// or http://");
        }
      });

    return () => {
      active = false;
    };
  }, [targetUrl]);

  async function handleCopyUrl() {
    const ok = await copyTextToClipboard(targetUrl);
    if (ok) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 3000);
    }
  }

  function handleDownloadRawPng() {
    const link = document.createElement("a");
    link.href = qrDataUrl;
    const suffix = placement === "legacy" ? "" : `-${placement}`;
    link.download = `${restaurant.slug}${suffix}-qr.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  async function handleDownloadStandeePng() {
    setDownloadingStandee(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 900;
      canvas.height = 1200;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = "#FAF7F2";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#E5DDD0";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(48, 48, 804, 1104, 40);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#C84B1E";
      ctx.beginPath();
      ctx.roundRect(48, 48, 804, 24, [40, 40, 0, 0]);
      ctx.fill();

      ctx.fillStyle = "#C84B1E";
      ctx.font = "600 26px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        placement === "counter"
          ? "BILLING COUNTER QR"
          : placement === "receipt"
            ? "TAKEAWAY & BILL QR"
            : "MENU & REVIEW QR",
        450,
        145,
      );

      const qrImg = new Image();
      qrImg.crossOrigin = "anonymous";
      await new Promise<void>((resolve, reject) => {
        qrImg.onload = () => resolve();
        qrImg.onerror = () => reject(new Error("QR image load failed"));
        qrImg.src = qrDataUrl;
      });

      const qrSize = 560;
      const qrX = (canvas.width - qrSize) / 2;
      const qrY = 200;

      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#EBE3D8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(qrX - 24, qrY - 24, qrSize + 48, qrSize + 48, 28);
      ctx.fill();
      ctx.stroke();

      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

      ctx.fillStyle = "#1F1916";
      ctx.font = "700 48px system-ui, -apple-system, sans-serif";
      ctx.fillText(restaurant.name, 450, 880, 740);

      ctx.fillStyle = "#5C514A";
      ctx.font = "500 30px system-ui, -apple-system, sans-serif";
      ctx.fillText("Scan to view menu or review honestly", 450, 945, 740);

      ctx.fillStyle = "#8C7F75";
      ctx.font = "500 22px monospace";
      ctx.fillText(
        placement === "legacy"
          ? `/r/${restaurant.slug}`
          : `/r/${restaurant.slug}?src=${placement}`,
        450,
        1045,
        740,
      );

      ctx.fillStyle = "#A3968C";
      ctx.font = "500 20px system-ui, -apple-system, sans-serif";
      ctx.fillText(`Powered by ${AGENCY_NAME}`, 450, 1095, 740);

      const standeeDataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = standeeDataUrl;
      const suffix = placement === "legacy" ? "" : `-${placement}`;
      link.download = `${restaurant.slug}${suffix}-standee-qr.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setDownloadingStandee(false);
    }
  }

  const initials = restaurant.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Controls & Download Panel (Hidden in Print) */}
      <div className="space-y-6 lg:col-span-6 no-print">
        {error && <StatusBanner tone="error">{error}</StatusBanner>}

        {isLocalhost && (
          <StatusBanner tone="warning" title="Localhost URL Detected">
            Phones cannot reach <code>localhost</code> over mobile data. Use{" "}
            <code>https://motiveqr.in</code> before printing acrylic standees.
          </StatusBanner>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <QrCode className="h-5 w-5 text-brand" />
              Restaurant QR Destination &amp; Placement
            </CardTitle>
            <CardDescription>
              Generate placement-specific links to compare whether counter,
              table, or receipt QRs perform best. Previously printed{" "}
              <code>/r/{restaurant.slug}</code> QRs always stay working.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                QR Placement Tag
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {PLACEMENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPlacement(opt.id)}
                    className={cn(
                      "rounded-xl border p-2.5 text-left transition-colors cursor-pointer",
                      placement === opt.id
                        ? "border-brand bg-brand-soft text-brand"
                        : "border-border-strong bg-surface text-ink hover:bg-surface-muted",
                    )}
                  >
                    <p className="text-xs font-semibold">{opt.label}</p>
                    <p className="text-[11px] opacity-80">{opt.hint}</p>
                  </button>
                ))}
              </div>
            </div>

            <Input
              label="Base App Domain"
              type="url"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              hint="Uses your configured canonical domain (e.g. https://motiveqr.in)."
            />

            <div className="rounded-xl border border-border-subtle bg-canvas p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Encoded QR Link
                </span>
                <Badge variant="brand">
                  {placement === "legacy"
                    ? `/r/${restaurant.slug}`
                    : `?src=${placement}`}
                </Badge>
              </div>
              <p className="break-all font-mono text-xs text-ink">
                {targetUrl}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline cursor-pointer"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                      Copied URL
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy QR URL
                    </>
                  )}
                </button>
                <a
                  href={
                    placement === "legacy"
                      ? `/r/${restaurant.slug}`
                      : `/r/${restaurant.slug}?src=${placement}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-ink-muted hover:text-ink"
                >
                  Open customer flow
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Download &amp; Print Assets</CardTitle>
            <CardDescription>
              Download a high-resolution QR image, a ready-to-print standee PNG,
              or print directly from your browser.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button
              type="button"
              size="lg"
              fullWidth
              onClick={handleDownloadRawPng}
            >
              <Download className="h-4 w-4" />
              Download QR as PNG (1024×1024)
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="lg"
              fullWidth
              loading={downloadingStandee}
              onClick={handleDownloadStandeePng}
            >
              <Download className="h-4 w-4" />
              Download Printable Standee Card (PNG)
            </Button>

            <Button
              type="button"
              variant="outline"
              size="lg"
              fullWidth
              onClick={() => window.print()}
            >
              <Printer className="h-4 w-4" />
              Print Table Standee
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Print-Friendly Standee Preview */}
      <div className="lg:col-span-6 flex items-start justify-center">
        <div className="w-full max-w-sm overflow-hidden rounded-3xl border border-border-strong bg-surface shadow-sm print:shadow-none print:border-ink/30">
          <div className="h-2.5 bg-brand" />
          <div className="p-7 sm:p-8 flex flex-col items-center text-center">
            {restaurant.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={restaurant.logo_url}
                alt={`${restaurant.name} logo`}
                className="mb-4 h-16 w-16 rounded-2xl object-cover border border-border-subtle bg-canvas"
              />
            ) : (
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand text-base font-bold text-white">
                {initials || "QR"}
              </div>
            )}

            <div className="rounded-2xl border border-border-subtle bg-white p-3.5 shadow-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrDataUrl}
                alt={`QR code for ${restaurant.name}`}
                className="h-56 w-56 sm:h-64 sm:w-64"
              />
            </div>

            <h2 className="mt-6 text-2xl font-bold tracking-tight text-ink">
              {restaurant.name}
            </h2>
            <p className="mt-1.5 text-sm font-medium text-ink-muted">
              Scan to view menu or review honestly
            </p>
            <p className="mt-4 rounded-full bg-canvas px-3 py-1 font-mono text-[11px] text-ink-subtle">
              {placement === "legacy"
                ? `/r/${restaurant.slug}`
                : `/r/${restaurant.slug}?src=${placement}`}
            </p>
            <p className="mt-2 text-[10px] font-medium tracking-wide text-ink-subtle">
              Powered by {AGENCY_NAME}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
