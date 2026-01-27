
"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { db } from "@/lib/firebase"
import { UpcomingEvent } from "@/lib/types"
import { onValue, ref } from "firebase/database"
import { CalendarDays, Tag } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useEffect, useState } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import { useLanguage } from "@/contexts/LanguageContext"

export default function UpcomingEventsPage() {
    const [events, setEvents] = useState<UpcomingEvent[]>([])
    const [loading, setLoading] = useState(true)
    const { t } = useLanguage();

    useEffect(() => {
        const eventsRef = ref(db, 'events');
        const unsubscribe = onValue(eventsRef, (snapshot) => {
            const data = snapshot.val();
            const eventList: UpcomingEvent[] = data ? Object.entries(data).map(([id, value]) => ({
                id,
                ...(value as Omit<UpcomingEvent, 'id'>),
            })).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()) : [];
            setEvents(eventList);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const groupedEvents = events.reduce((acc, event) => {
        const { type } = event;
        if (!acc[type]) {
            acc[type] = [];
        }
        acc[type].push(event);
        return acc;
    }, {} as Record<string, UpcomingEvent[]>);

    return (
        <div className="container mx-auto">
            <Card className="border-4 border-black bg-blue-100 dark:bg-blue-900/50">
                <CardHeader>
                    <CardTitle className="text-2xl font-headline">{t('upcoming_events')}</CardTitle>
                    <CardDescription>{t('upcoming_events_desc_page')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-8">
                    {loading ? (
                         Object.keys(groupedEvents).length === 0 && (
                            <div className="space-y-8">
                                <div className="space-y-4">
                                    <Skeleton className="h-8 w-1/3" />
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                        <Skeleton className="h-64 w-full" />
                                        <Skeleton className="h-64 w-full" />
                                        <Skeleton className="h-64 w-full" />
                                    </div>
                                </div>
                                <div className="space-y-4">
                                    <Skeleton className="h-8 w-1/4" />
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                        <Skeleton className="h-64 w-full" />
                                    </div>
                                </div>
                            </div>
                         )
                    ) : Object.keys(groupedEvents).length > 0 ? (
                        Object.entries(groupedEvents).map(([type, eventList]) => (
                            <section key={type}>
                                <h2 className="text-xl font-bold font-headline mb-4">{type}</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {eventList.map(event => (
                                        <Link key={event.id} href={`/events/${event.id}`}>
                                            <Card className="h-full group overflow-hidden hover:border-primary transition-colors border-4 border-black bg-muted">
                                                <div className="relative w-full h-40">
                                                    <Image src={event.image || 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='} alt={event.title} layout="fill" objectFit="cover" className="group-hover:scale-105 transition-transform" {...(event.imageHint && { 'data-ai-hint': event.imageHint })}/>
                                                </div>
                                                <CardHeader>
                                                    <CardTitle className="text-lg">{event.title}</CardTitle>
                                                    <div className="flex items-center text-sm text-muted-foreground pt-2">
                                                        <CalendarDays className="w-4 h-4 mr-2" />
                                                        <span>{new Date(event.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                                                    </div>
                                                </CardHeader>
                                                <CardContent>
                                                    <p className="text-sm text-muted-foreground line-clamp-2">{event.description}</p>
                                                     <div className="flex flex-wrap gap-2 mt-4">
                                                        {event.keywords?.map(keyword => (
                                                            <Badge key={keyword} variant="secondary">{keyword}</Badge>
                                                        ))}
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        </Link>
                                    ))}
                                </div>
                            </section>
                        ))
                    ) : (
                        <div className="flex flex-col items-center justify-center p-12 text-center border-2 border-dashed rounded-lg">
                            <CalendarDays className="w-16 h-16 text-muted-foreground" />
                            <h3 className="mt-4 text-lg font-semibold">{t('no_upcoming_events_page')}</h3>
                            <p className="mt-2 text-sm text-muted-foreground">
                                {t('no_upcoming_events_page_desc')}
                            </p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
