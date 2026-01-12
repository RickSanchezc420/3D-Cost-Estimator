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


type User = {
  id: string;
  fullName: string;
  email: string;
  role: "crew" | "admin";
  subscriptionTier: "free" | "basic" | "enterprise";
  subscriptionStatus: "active" | "inactive";
  scans: number;
};

// Mock data - replace with actual data from Firestore
const mockUsers: User[] = [
    { id: "user0", fullName: "Dev Flyby", email: "dev@flyby.dev", role: "admin", subscriptionTier: "enterprise", subscriptionStatus: "active", scans: 0 },
    { id: "user1", fullName: "G Bodson", email: "bodson.g@outlook.de", role: "crew", subscriptionTier: "enterprise", subscriptionStatus: "active", scans: 0 },
    { id: "user2", fullName: "Rick Sanchez", email: "rick@sanchez.lu", role: "crew", subscriptionTier: "free", subscriptionStatus: "inactive", scans: 0 },
    { id: "user3", fullName: "Klibber Mech", email: "klibber@mech.mol", role: "crew", subscriptionTier: "enterprise", subscriptionStatus: "active", scans: 0 },
    { id: "user4", fullName: "Pol Lauter", email: "pol@lauter-unfug.com", role: "crew", subscriptionTier: "enterprise", subscriptionStatus: "active", scans: 0 },
    { id: "user5", fullName: "Pena Jacky", email: "penajacky@yahoo.fr", role: "crew", subscriptionTier: "enterprise", subscriptionStatus: "active", scans: 0 },
    { id: "user6", fullName: "C Coudouent", email: "ccoudouent@gmail.com", role: "crew", subscriptionTier: "enterprise", subscriptionStatus: "active", scans: 0 },
];

export default function AdminDashboard() {
  const [users, setUsers] = React.useState<User[]>(mockUsers);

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
                    {users.map((user) => (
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
                    ))}
                </TableBody>
                </Table>
            </CardContent>
        </Card>
      </main>
    </div>
  );
}
