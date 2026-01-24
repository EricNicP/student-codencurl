"use client"

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { BookUser } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

export default function Home() {
  const { t } = useLanguage();
  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-background via-secondary/20 to-background p-4">
      <Card className="w-full max-w-md mx-4 border-primary/20 shadow-lg shadow-primary/10">
        <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
                <div className="p-3 border rounded-full bg-primary/10 text-primary">
                    <BookUser className="w-8 h-8" />
                </div>
            </div>
          <CardTitle className="text-3xl font-headline">
            {t('landing_title')}
          </CardTitle>
          <CardDescription>
            {t('landing_description')}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Button asChild size="lg">
            <Link href="/login">{t('login')}</Link>
          </Button>
          <Button asChild variant="secondary" size="lg">
            <Link href="/signup">{t('signup')}</Link>
          </Button>
        </CardContent>
        <CardFooter className="justify-center text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} {t('landing_title')}</p>
        </CardFooter>
      </Card>
    </div>
  );
}
