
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
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";


type User = {
  id: string;
  fullName: string;
  email: string;
  role: "crew" | "admin";
  subscriptionTier: "free" | "basic" | "enterprise";
  subscriptionStatus: "active" | "inactive";
  scans: number;
};

// Mock data has been removed. The component is ready to receive live data.
const initialUsers: User[] = [];

export default function AdminDashboard() {
  const [users, setUsers] = React.useState<User[]>(initialUsers);

  const handleStatusChange = (userId: string, newStatus: boolean) => {
    setUsers((prevUsers) =>
      prevUsers.map((user) =>
        user.id === userId
          ? { ...user, subscriptionStatus: newStatus ? "active" : "inactive" }
          : user
      )
    );
    // Here you would call a server action to update Firestore
    console.log(`User ${userId} status changed to ${newStatus ? "active" : "inactive"}`);
  };

  const handleTierChange = (
    userId: string,
    newTier: "free" | "basic" | "enterprise"
  ) => {
    setUsers((prevUsers) =>
      prevUsers.map((user) =>
        user.id === userId ? { ...user, subscriptionTier: newTier } : user
      )
    );
    // Here you would call a server action to update Firestore
    console.log(`User ${userId} tier changed to ${newTier}`);
  };

  const getTierVariant = (tier: User["subscriptionTier"]) => {
    switch (tier) {
      case "enterprise":
        return "default";
      case "basic":
        return "secondary";
      case "free":
      default:
        return "outline";
    }
  };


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
                    {users.length > 0 ? users.map((user) => (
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
                        <TableCell>{user.scans}</TableCell>
                        <TableCell>
                            <Badge variant={user.subscriptionStatus === 'active' ? 'secondary' : 'destructive'} className={cn("capitalize", user.subscriptionStatus === 'active' && 'bg-green-700 text-green-100')}>
                                {user.subscriptionStatus}
                            </Badge>
                        </TableCell>
                        <TableCell>
                           <Switch
                            checked={user.role === "admin"}
                            // onCheckedChange={(checked) => handleAdminChange(user.id, checked)}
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


    