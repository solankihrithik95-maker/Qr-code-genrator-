import Link from "next/link";
import { QrCode } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { buttonClasses } from "@/components/ui/button";

export default function RestaurantNotFound() {
  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-muted text-ink-muted">
            <QrCode className="h-6 w-6" />
          </div>
          <CardTitle>Restaurant QR Not Found</CardTitle>
          <CardDescription>
            This restaurant link is unavailable or the QR slug may have been
            updated. Please scan the latest QR code at the table.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            href="/"
            className={buttonClasses({ variant: "outline", size: "md" })}
          >
            Back to Home
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
