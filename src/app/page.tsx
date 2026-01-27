"use client"

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { BookUser, ArrowRight } from 'lucide-react';
import React from 'react';

export default function Home() {
  const [year, setYear] = React.useState(new Date().getFullYear());

  React.useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);
  
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <header className="px-4 lg:px-6 h-16 flex items-center container mx-auto">
        <Link href="/" className="flex items-center justify-center bg-yellow-300 border-2 border-black rounded-md px-3 py-1">
          <BookUser className="h-6 w-6 text-black" />
          <span className="ml-2 text-xl font-bold font-headline text-black">Achievo</span>
        </Link>
        <nav className="ml-auto flex gap-2 sm:gap-4">
          <Button variant="ghost" asChild>
            <Link href="/login">Log In</Link>
          </Button>
          <Button asChild variant="sky">
            <Link href="/signup">Sign Up</Link>
          </Button>
        </nav>
      </header>
      <main className="flex-1">
        <section className="w-full py-12 md:py-24 lg:py-32 xl:py-48">
          <div className="container px-4 md:px-6">
            <div className="grid gap-6 lg:grid-cols-[1fr_400px] lg:gap-12 xl:grid-cols-[1fr_600px]">
              <div className="flex flex-col justify-center space-y-4">
                <div className="space-y-4">
                  <h1 className="text-4xl font-bold font-headline tracking-tighter sm:text-5xl xl:text-6xl/none">
                    Track Your Journey to Success
                  </h1>
                  <p className="max-w-[600px] text-muted-foreground md:text-xl">
                    Achievo is the ultimate platform for students to document activities, monitor academic progress, and build a professional portfolio.
                  </p>
                </div>
                <div className="flex flex-col gap-2 min-[400px]:flex-row">
                  <Button asChild size="lg" variant="sky">
                    <Link href="/signup">
                      Get Started
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>
              <div className="hidden lg:flex items-center justify-center relative">
                 <div className="absolute inset-0 bg-primary/10 rounded-full blur-3xl"></div>
                 <BookUser className="h-64 w-64 text-primary/80 z-10" />
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="flex items-center justify-center p-6 text-xs text-muted-foreground">
        <p>© {year} Student Activity Tracker</p>
      </footer>
    </div>
  );
}
