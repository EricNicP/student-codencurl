"use client";

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { auth, db } from '@/lib/firebase';
import { zodResolver } from '@hookform/resolvers/zod';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { ref, set } from 'firebase/database';
import { BookUser, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { useLanguage } from '@/contexts/LanguageContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const formSchema = z.object({
  fullName: z.string().min(2, { message: 'Full name must be at least 2 characters.' }),
  email: z.string().email({ message: 'Please enter a valid email.' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
  phone: z.string().min(10, { message: 'Please enter a valid phone number.' }),
  interests: z.string().min(1, { message: 'Please list at least one interest.' }),
  branch: z.string({ required_error: 'Please select your branch.' }),
  semester: z.string({ required_error: 'Please select your semester.' }),
});

export default function SignUpPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { t } = useLanguage();
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      phone: '',
      interests: '',
      branch: undefined,
      semester: undefined,
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
      const user = userCredential.user;

      const interestsArray = values.interests.split(',').map(interest => interest.trim()).filter(Boolean);

      await set(ref(db, `users/${user.uid}`), {
        fullName: values.fullName,
        email: values.email,
        phone: values.phone,
        interests: interestsArray,
        branch: values.branch,
        semester: Number(values.semester),
      });

      toast({
        title: t('toast_signup_success_title'),
        description: t('toast_signup_success_desc'),
      });
      router.push('/dashboard');
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: t('toast_signup_failed_title'),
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
            <Link href="/login">
              {t('login')}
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
                    <UserPlus className="mx-auto h-12 w-12 text-primary" />
                    <CardTitle className="text-3xl font-bold font-headline">{t('create_account')}</CardTitle>
                    <CardDescription>{t('signup_description')}</CardDescription>
                </CardHeader>
                <CardContent className="max-h-[60vh] overflow-y-auto p-6">
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                          <FormField
                            control={form.control}
                            name="fullName"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>{t('full_name')}</FormLabel>
                                <FormControl>
                                  <Input type="text" placeholder="Jane Doe" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="email"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>{t('email')}</FormLabel>
                                <FormControl>
                                  <Input type="email" placeholder="jane.doe@example.com" {...field} />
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
                          <FormField
                            control={form.control}
                            name="branch"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>{t('branch')}</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value} suppressHydrationWarning>
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue placeholder={t('select_branch_placeholder')} />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                      <SelectItem value="Computer">Computer</SelectItem>
                                      <SelectItem value="Mechanical">Mechanical</SelectItem>
                                      <SelectItem value="ECE">ECE</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="semester"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>{t('semester')}</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value} suppressHydrationWarning>
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue placeholder={t('select_semester_placeholder')} />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {Array.from({ length: 8 }, (_, i) => i + 1).map((sem) => (
                                        <SelectItem key={sem} value={String(sem)}>{sem}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="phone"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>{t('phone_number')}</FormLabel>
                                <FormControl>
                                  <Input type="tel" placeholder="555-123-4567" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="interests"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>{t('interests')}</FormLabel>
                                <FormControl>
                                  <Input type="text" placeholder="Data Science, Photography" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <Button type="submit" className="w-full" variant="sky" disabled={form.formState.isSubmitting}>
                            {form.formState.isSubmitting ? t('creating_account_progress') : t('signup')}
                          </Button>
                        </form>
                    </Form>
                </CardContent>
                <CardFooter>
                    <div className="text-center text-sm w-full">
                        {t('already_have_account')}{' '}
                        <Link href="/login" className="underline font-medium">
                          {t('login')}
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
