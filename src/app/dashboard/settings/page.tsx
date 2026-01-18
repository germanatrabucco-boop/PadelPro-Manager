import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

export default function SettingsPage() {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between space-y-2">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground">
            Manage your club's settings, courts, and pricing.
          </p>
        </div>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Club Configuration</CardTitle>
          <CardDescription>
            Update your club's details and operational settings.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p>Settings form will be here.</p>
        </CardContent>
      </Card>
    </div>
  );
}
