import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";

export function SuspendedNotice() {
  return (
    <div className="min-h-screen px-4 py-12">
      <Card className="mx-auto max-w-xl border-amber-200 bg-surface">
        <CardHeader>
          <CardTitle>Membership Temporarily Paused</CardTitle>
          <CardDescription>
            Your access to this restaurant dashboard is currently paused.
            Contact the restaurant owner or Motive Media support to reactivate
            your account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action="/auth/signout" method="post">
            <Button type="submit" variant="outline" size="md">
              Sign Out
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
