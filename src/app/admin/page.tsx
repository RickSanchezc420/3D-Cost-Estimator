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
import { ArrowUpDown } from "lucide-react";
import { Logo } from "@/components/icons";

type User = {
  id: string;
  fullName: string;
  email: string;
  role: "crew";
  subscriptionTier: "free" | "basic" | "enterprise";
  subscriptionStatus: "active" | "inactive";
  createdAt: string;
};

// Mock data - replace with actual data from Firestore
const mockUsers: User[] = [
  {
    id: "user1",
    fullName: "John Doe",
    email: "john.doe@example.com",
    role: "crew",
    subscriptionTier: "free",
    subscriptionStatus: "inactive",
    createdAt: new Date("2023-10-01").toLocaleDateString(),
  },
  {
    id: "user2",
    fullName: "Jane Smith",
    email: "jane.smith@example.com",
    role: "crew",
    subscriptionTier: "basic",
    subscriptionStatus: "active",
    createdAt: new Date("2023-11-15").toLocaleDateString(),
  },
  {
    id: "user3",
    fullName: "Peter Jones",
    email: "peter.jones@example.com",
    role: "crew",
    subscriptionTier: "enterprise",
    subscriptionStatus: "active",
    createdAt: new Date("2023-09-20").toLocaleDateString(),
  },
   {
    id: "user4",
    fullName: "Simon Huss",
    email: "simon@cheops.lu",
    role: "crew",
    subscriptionTier: "enterprise",
    subscriptionStatus: "active",
    createdAt: new Date("2023-01-01").toLocaleDateString(),
  },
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
            <h1 className="text-3xl font-headline font-bold text-primary-foreground/90">
                Admin Dashboard
            </h1>
            <p className="text-muted-foreground">User Management</p>
            </div>
        </div>
      </header>

      <main>
        <Card>
            <CardHeader>
                <CardTitle>User Control Panel</CardTitle>
                <CardDescription>Activate subscriptions and manage user tiers.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                <TableHeader>
                    <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>
                        <div className="flex items-center">
                        Subscription Tier
                        <Button variant="ghost" size="sm">
                            <ArrowUpDown className="h-4 w-4" />
                        </Button>
                        </div>
                    </TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Registration Date</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {users.map((user) => (
                    <TableRow key={user.id}>
                        <TableCell>
                        <div className="font-medium">{user.fullName}</div>
                        <div className="text-sm text-muted-foreground">
                            {user.email}
                        </div>
                        </TableCell>
                        <TableCell>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                            <Button variant="outline" className="w-32 justify-start">
                                <Badge variant={getTierVariant(user.subscriptionTier)} className="capitalize">
                                    {user.subscriptionTier}
                                </Badge>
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
                        <TableCell>
                        <div className="flex items-center gap-2">
                            <Switch
                            checked={user.subscriptionStatus === "active"}
                            onCheckedChange={(checked) => handleStatusChange(user.id, checked)}
                            aria-label="Subscription Status"
                            />
                            <span
                            className={
                                user.subscriptionStatus === "active"
                                ? "text-green-500"
                                : "text-red-500"
                            }
                            >
                            {user.subscriptionStatus === "active" ? "Active" : "Inactive"}
                            </span>
                        </div>
                        </TableCell>
                        <TableCell>{user.createdAt}</TableCell>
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
