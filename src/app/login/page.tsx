"use client";

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { auth, db } from '@/lib/firebase';
import { zodResolver } from '@hookform/resolvers/zod';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { BookUser, GraduationCap } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { useLanguage } from '@/contexts/LanguageContext';
import { ref, get } from 'firebase/database';

const formSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email.' }),
  password: z.string().min(1, { message: 'Password is required.' }),
});

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { t } = useLanguage();
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, values.email, values.password);
      const user = userCredential.user;

      const userProfileRef = ref(db, `users/${user.uid}`);
      const snapshot = await get(userProfileRef);

      if (!snapshot.exists()) {
        await signOut(auth);
        toast({
            variant: "destructive",
            title: t('profile_not_found'),
            description: t('profile_not_found_desc'),
        });
        return;
      }
      
      toast({
        title: t('toast_success_title'),
        description: t('toast_login_success_desc'),
      });
      router.push('/dashboard');
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: t('toast_login_failed_title'),
        description: error.message || t('toast_error_desc'),
      });
    }
  }

  return (
    <div className="flex flex-col min-h-screen">
      <header className="px-4 lg:px-6 h-16 flex items-center border-b bg-background z-10 sticky top-0">
        <Link href="/" className="flex items-center justify-center bg-yellow-300 border-2 border-black rounded-md px-3 py-1">
          <BookUser className="h-6 w-6 text-black" />
          <span className="ml-2 text-xl font-bold font-headline text-black">Achievo</span>
        </Link>
        <nav className="ml-auto flex gap-2 sm:gap-4">
          <Button variant="outline" asChild>
            <Link href="/signup">
              {t('signup')}
            </Link>
          </Button>
        </nav>
      </header>
      <main className="flex-1">
        <div className="w-full lg:grid lg:grid-cols-2 bg-blue-950 h-full">
          <div className="flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
            <div className="mx-auto w-full max-w-md">
              <Card className="border-2 border-black ring-2 ring-offset-4 ring-primary/60 ring-offset-blue-950">
                <CardHeader className="text-center space-y-2">
                  <GraduationCap className="mx-auto h-12 w-12 text-primary" />
                  <CardTitle className="text-3xl font-bold font-headline">{t('welcome_back')}</CardTitle>
                  <CardDescription>{t('login_description')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                      <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>{t('email')}</FormLabel>
                            <FormControl>
                              <Input type="email" placeholder="student@example.com" {...field} />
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
                            <FormLabel>{t('password')}</FormLabel>
                            <FormControl>
                              <Input type="password" placeholder="••••••••" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting ? t('logging_in') : t('login')}
                      </Button>
                    </form>
                  </Form>
                </CardContent>
                <CardFooter>
                  <div className="text-center text-sm w-full">
                    {t('dont_have_account')}{' '}
                    <Link href="/signup" className="underline font-medium">
                      {t('signup')}
                    </Link>
                  </div>
                </CardFooter>
              </Card>
            </div>
          </div>
          <div className="hidden lg:flex items-center justify-center flex-col text-center p-12">
            <div className="p-4 border-4 border-primary/20 rounded-full bg-primary/10 text-primary mb-6">
                <BookUser className="w-12 h-12" />
            </div>
            <h2 className="text-4xl font-bold font-headline text-primary">Achievo</h2>
            <p className="mt-4 text-lg max-w-md text-blue-200">
              Your central hub to manage and showcase your academic and professional achievements.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
