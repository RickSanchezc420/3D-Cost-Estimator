'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Logo } from '@/components/icons';
import { useAuth, useFirestore } from '@/firebase';
import { Loader2 } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = React.useState('dev@hof.lu');
  const [password, setPassword] = React.useState('Founders2026');
  const [authLoading, setAuthLoading] = React.useState(true);
  const [actionLoading, setActionLoading] = React.useState(false);
  const router = useRouter();
  const { toast } = useToast();
  const auth = useAuth();
  const firestore = useFirestore();

  React.useEffect(() => {
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        router.push('/');
      } else {
        setAuthLoading(false);
      }
    });
    return () => unsubscribe();
  }, [auth, router]);

  const handleAuthAction = async (action: 'login' | 'register') => {
    if (!auth || !firestore) {
        toast({
            title: 'Fehler',
            description: 'Firebase ist nicht initialisiert. Bitte versuchen Sie es erneut.',
            variant: 'destructive',
        });
        return;
    }

    if (!email || !password) {
      toast({
        title: 'Fehlende Informationen',
        description: 'Bitte geben Sie E-Mail und Passwort ein.',
        variant: 'destructive',
      });
      return;
    }

    setActionLoading(true);

    try {
      let userCredential;
      if (action === 'login') {
        userCredential = await signInWithEmailAndPassword(auth, email, password);
        toast({
          title: 'Anmeldung erfolgreich',
          description: 'Willkommen zurück!',
        });
      } else {
        userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // Use toLowerCase() for case-insensitive comparison
        if (user.email?.toLowerCase() === 'dev@hof.lu') {
          const userDocRef = doc(firestore, 'users', user.uid);
          await setDoc(userDocRef, {
            email: user.email,
            role: 'admin',
            createdAt: new Date().toISOString(),
            subscriptionStatus: 'active',
            subscriptionTier: 'enterprise',
            fullName: 'Admin User',
          });
           toast({
            title: 'Admin-Registrierung erfolgreich',
            description: 'Ihr Admin-Konto wurde erstellt.',
          });
        } else {
           const userDocRef = doc(firestore, 'users', user.uid);
           await setDoc(userDocRef, {
            email: user.email,
            role: 'crew',
            createdAt: new Date().toISOString(),
            subscriptionStatus: 'active',
            subscriptionTier: 'free',
            fullName: 'New User',
          });
          toast({
            title: 'Registrierung erfolgreich',
            description: 'Ihr Konto wurde erstellt.',
          });
        }
      }
      router.push('/');
    } catch (error: any) {
      console.error(`${action} failed`, error);
      toast({
        title: `${action === 'login' ? 'Anmeldung' : 'Registrierung'} fehlgeschlagen`,
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setActionLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          <Logo className="h-16 w-16 text-primary" />
          <CardTitle className="mt-4">CheopsPrintCost</CardTitle>
          <CardDescription>Bitte melden Sie sich an, um fortzufahren</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">E-Mail</Label>
            <Input
              id="email"
              type="email"
              placeholder="user@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Passwort</Label>
            <Input 
              id="password" 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required 
            />
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
          <Button className="w-full" onClick={() => handleAuthAction('login')} disabled={actionLoading}>
            {actionLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Anmelden
          </Button>
          <Button variant="outline" className="w-full" onClick={() => handleAuthAction('register')} disabled={actionLoading}>
            {actionLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Registrieren
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
