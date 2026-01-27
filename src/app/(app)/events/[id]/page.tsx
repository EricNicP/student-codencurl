
"use client"

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { db } from "@/lib/firebase";
import { UpcomingEvent } from "@/lib/types";
import { onValue, ref, push } from "firebase/database";
import { format } from "date-fns";
import { CalendarDays, Tag } from "lucide-react";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import Link from "next/link";

export default function EventDetailPage() {
    const { id } = useParams();
    const { user } = useAuth();
    const router = useRouter();
    const { toast } = useToast();
    const { t } = useLanguage();

    const [event, setEvent] = useState<UpcomingEvent | null>(null);
    const [loading, setLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (!id) return;
        const eventRef = ref(db, `events/${id}`);
        const unsubscribe = onValue(eventRef, (snapshot) => {
            if (snapshot.exists()) {
                setEvent({ id: snapshot.key, ...snapshot.val() });
            } else {
                setEvent(null);
            }
            setLoading(false);
        });

        return () => unsubscribe();
    }, [id]);

    const handleJoinEvent = async () => {
        if (!user || !event) return;

        setIsSubmitting(true);
        try {
            const participatedEventsRef = ref(db, 'participated_events');
            await push(participatedEventsRef, {
                uid: user.uid,
                title: event.title,
                type: event.type,
                date: event.date,
                description: event.description,
                status: 'Not-Verified',
                image: event.image || null,
                imageHint: event.imageHint || null,
                keywords: event.keywords || [],
            });

            toast({
                title: t('toast_join_event_success_title'),
                description: t('toast_join_event_success_desc', { title: event.title }),
            });
            router.push('/activities');
        } catch (error: any) {
             toast({
                variant: "destructive",
                title: t('toast_join_failed_title'),
                description: error.message || t('toast_error_desc'),
            });
        } finally {
            setIsSubmitting(false);
        }
    }

    if (loading) {
        return (
            <div className="container mx-auto">
                <Card>
                    <Skeleton className="w-full h-64 rounded-t-lg" />
                    <CardHeader>
                        <Skeleton className="h-8 w-3/4" />
                        <Skeleton className="h-5 w-1/2 mt-2" />
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <Skeleton className="h-20 w-full" />
                        <div className="flex flex-wrap gap-2">
                            <Skeleton className="h-6 w-20 rounded-full" />
                            <Skeleton className="h-6 w-24 rounded-full" />
                            <Skeleton className="h-6 w-16 rounded-full" />
                        </div>
                        <Skeleton className="h-12 w-32 ml-auto" />
                    </CardContent>
                </Card>
            </div>
        )
    }

    if (!event) {
        return (
            <div className="container mx-auto text-center">
                <h1 className="text-2xl font-bold">{t('event_not_found')}</h1>
                <p className="text-muted-foreground">{t('event_not_found_desc')}</p>
                <Button asChild className="mt-4">
                    <Link href="/events">{t('back_to_events')}</Link>
                </Button>
            </div>
        )
    }

    return (
        <div className="container mx-auto">
            <Card className="overflow-hidden">
                <div className="relative w-full h-64 bg-muted">
                    <Image src={event.image || 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='} alt={event.title} layout="fill" objectFit="cover" {...(event.imageHint && { 'data-ai-hint': event.imageHint })} />
                </div>
                <CardHeader>
                    <CardTitle className="text-3xl font-headline">{event.title}</CardTitle>
                    <div className="flex items-center text-muted-foreground pt-2">
                        <CalendarDays className="w-5 h-5 mr-2" />
                        <span className="text-lg">{new Date(event.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                    </div>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div>
                        <h3 className="font-semibold text-lg mb-2">{t('description')}</h3>
                        <p className="text-muted-foreground">{event.description}</p>
                    </div>
                    
                    <div>
                        <h3 className="font-semibold text-lg mb-2 flex items-center">
                            <Tag className="w-4 h-4 mr-2" />
                            {t('keywords')}
                        </h3>
                        <div className="flex flex-wrap gap-2">
                        {event.keywords?.map(keyword => (
                            <Badge key={keyword} variant="secondary" className="text-sm">{keyword}</Badge>
                        ))}
                        </div>
                    </div>
                    
                    <div className="flex justify-end pt-4">
                        <Button size="lg" onClick={handleJoinEvent} disabled={isSubmitting}>
                            {isSubmitting ? t('joining') : t('join_event')}
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
