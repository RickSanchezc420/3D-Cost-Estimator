
"use client";

import * as React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Logo } from "@/components/icons";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useRouter } from "next/navigation";
import { useCollection } from "@/firebase/use-collection";
import { collection, doc, updateDoc, setDoc } from "firebase/firestore";
import { useFirestore } from "@/firebase";

type User = {
  id: string;
  fullName: string;
  email: string;
  role: "crew" | "admin";
  subscriptionTier: "free" | "basic" | "enterprise";
  subscriptionStatus: "active" | "inactive";
  scans: number;
};

export default function AdminDashboard() {
  const { user, isAdmin, loading } = useAuth();
  const router = useRouter();
  const firestore = useFirestore();

  const usersQuery = React.useMemo(() => {
    if (!firestore) return null;
    return collection(firestore, "users");
  }, [firestore]);

  const { data: users, loading: loadingUsers, error } = useCollection<User>(usersQuery);

  React.useEffect(() => {
    if (!loading && !isAdmin) {
      router.push('/');
    }
  }, [user, isAdmin, loading, router]);


  const handleStatusChange = async (userId: string, newStatus: boolean) => {
    if (!firestore) return;
    const userDocRef = doc(firestore, "users", userId);
    try {
      await updateDoc(userDocRef, {
        subscriptionStatus: newStatus ? "active" : "inactive",
      });
    } catch (e) {
      console.error("Error updating user status:", e);
    }
  };

  const handleTierChange = async (
    userId: string,
    newTier: "free" | "basic" | "enterprise"
  ) => {
    if (!firestore) return;
    const userDocRef = doc(firestore, "users", userId);
    try {
      await updateDoc(userDocRef, {
        subscriptionTier: newTier,
      });
    } catch (e) {
      console.error("Error updating user tier:", e);
    }
  };

  const handleAdminChange = async (userId: string, makeAdmin: boolean) => {
    if (!firestore) return;
    const userDocRef = doc(firestore, 'users', userId);
    const roleDocRef = doc(firestore, 'roles_admin', userId);
    try {
        if (makeAdmin) {
            await updateDoc(userDocRef, { role: 'admin' });
            await setDoc(roleDocRef, {});
        } else {
            await updateDoc(userDocRef, { role: 'crew' });
            // You might want to delete the role doc here.
            // await deleteDoc(roleDocRef);
        }
    } catch (e) {
        console.error("Error changing admin status", e);
    }
  };

  if (loading || loadingUsers) {
    return <div className="flex h-screen items-center justify-center">Loading...</div>;
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-4 sm:p-8">
       <header className="flex items-center justify-between gap-4 p-4 border-b mb-8">
        <div className="flex items-center gap-4">
            <Logo className="h-12 w-12 text-primary" />
            <div>
            <h1 className="text-3xl font-headline font-bold">
                Admin Dashboard
            </h1>
            <p className="text-muted-foreground">User Management</p>
            </div>
        </div>
         <Link href="/" passHref>
          <Button variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to App
          </Button>
        </Link>
      </header>

      <main>
        <Card>
            <CardHeader>
                <CardTitle>User Management</CardTitle>
            </CardHeader>
            <CardContent>
                <Table>
                <TableHeader>
                    <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Tier</TableHead>
                    <TableHead>Scans</TableHead>
                    <TableHead>Subscription</TableHead>
                    <TableHead>Admin</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {(users && users.length > 0) ? users.map((user) => (
                    <TableRow key={user.id}>
                        <TableCell>
                            {user.email}
                        </TableCell>
                         <TableCell>
                            <Badge variant={user.role === 'admin' ? 'default' : 'secondary'} className="capitalize">
                                {user.role}
                            </Badge>
                        </TableCell>
                        <TableCell>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="sm" className="w-32 justify-start capitalize">
                                {user.subscriptionTier}
                            </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start">
                            <DropdownMenuItem
                                onSelect={() => handleTierChange(user.id, "free")}
                            >
                                Free
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                onSelect={() => handleTierChange(user.id, "basic")}
                            >
                                Basic
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                onSelect={() => handleTierChange(user.id, "enterprise")}
                            >
                                Enterprise
                            </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                        </TableCell>
                        <TableCell>{user.scans || 0}</TableCell>
                        <TableCell>
                            <Badge variant={user.subscriptionStatus === 'active' ? 'secondary' : 'destructive'} className={cn("capitalize", user.subscriptionStatus === 'active' && 'bg-green-700 text-green-100')}>
                                {user.subscriptionStatus}
                            </Badge>
                        </TableCell>
                        <TableCell>
                           <Switch
                            checked={user.role === "admin"}
                            onCheckedChange={(checked) => handleAdminChange(user.id, checked)}
                            aria-label="Admin Status"
                            />
                        </TableCell>
                    </TableRow>
                    )) : (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                          No users found.
                        </TableCell>
                      </TableRow>
                    )}
                </TableBody>
                </Table>
            </CardContent>
        </Card>
      </main>
    </div>
  );
}

    