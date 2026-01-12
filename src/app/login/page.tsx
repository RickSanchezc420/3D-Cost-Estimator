
"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { getFirestore, doc, setDoc, serverTimestamp } from "firebase/firestore";
import { getApps, initializeApp } from "firebase/app";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Logo } from "@/components/icons";
import { UserProfile } from "@/lib/types";
import { cn } from "@/lib/utils";

// This should ideally be in a separate config file, but placing it here for simplicity
// to ensure it's available on the client.
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Initialize Firebase
if (getApps().length === 0) {
  initializeApp(firebaseConfig);
}

const auth = getAuth();
const firestore = getFirestore();

const loginSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email address." }),
  password: z.string().min(6, { message: "Password must be at least 6 characters long." }),
});

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [formType, setFormType] = React.useState<"login" | "register">("login");

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const handleAuthSuccess = async (userCredential: any) => {
    const user = userCredential.user;
    if (!user) return;

    // Special handling for your admin account
    if (form.getValues("email") === 'dev@hof.lu') {
        const userRef = doc(firestore, "users", user.uid);
        const newUserProfile: Omit<UserProfile, 'id'> = {
            fullName: 'Admin User',
            email: user.email!,
            role: 'admin',
            subscriptionTier: 'enterprise',
            subscriptionStatus: 'active',
            createdAt: serverTimestamp(),
        };
        await setDoc(userRef, newUserProfile);
    }

    toast({
      title: formType === "login" ? "Login Successful" : "Registration Successful",
      description: "You will be redirected shortly.",
    });
    router.push("/");
  };

  const onSubmit = async (values: z.infer<typeof loginSchema>) => {
    setIsSubmitting(true);
    try {
      if (formType === "login") {
        const userCredential = await signInWithEmailAndPassword(auth, values.email, values.password);
        await handleAuthSuccess(userCredential);
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
        // Default profile for new users
        const userRef = doc(firestore, "users", userCredential.user.uid);
        const newUserProfile: Omit<UserProfile, 'id'> = {
          fullName: values.email.split('@')[0],
          email: values.email,
          role: 'crew',
          subscriptionTier: 'free',
          subscriptionStatus: 'inactive',
          createdAt: serverTimestamp(),
        };
        await setDoc(userRef, newUserProfile);
        await handleAuthSuccess(userCredential);
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Authentication Failed",
        description: error.message || "An unexpected error occurred.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <Logo className="mx-auto h-12 w-12 text-primary" />
          <CardTitle className="mt-4 text-2xl font-bold">Welcome to CheopsPrintCost</CardTitle>
          <CardDescription>{formType === 'login' ? 'Sign in to your account to continue' : 'Create an account to get started'}</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input placeholder="name@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? "Processing..." : (formType === 'login' ? "Sign In" : "Create Account")}
              </Button>
            </form>
          </Form>
          <div className="mt-4 text-center text-sm">
            {formType === 'login' ? "Don't have an account? " : "Already have an account? "}
            <button
              onClick={() => setFormType(formType === 'login' ? 'register' : 'login')}
              className="font-medium text-primary underline-offset-4 hover:underline"
              disabled={isSubmitting}
            >
              {formType === 'login' ? "Sign up" : "Sign in"}
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
