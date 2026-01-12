
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Users } from 'lucide-react';

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <div className="mb-8">
          <Button asChild variant="outline" size="sm">
            <Link href="/">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to App
            </Link>
          </Button>
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="text-primary" />
              Admin Panel
            </CardTitle>
            <CardDescription>
              User management and application settings will be available here.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center text-muted-foreground p-8 border-2 border-dashed rounded-lg">
              <p>Admin features coming soon.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
