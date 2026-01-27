
"use client";

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/lib/firebase';
import { ActivityEvent, Gpa, Attendance, UpcomingEvent } from '@/lib/types';
import { onValue, ref, query, orderByChild, equalTo, limitToFirst } from 'firebase/database';
import { FileText, GraduationCap, ClipboardCheck, Users, Award, Coffee, Trophy, UserCheck, Heart, CalendarDays, ArrowRight } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Progress } from '@/components/ui/progress';
import Image from 'next/image';
import { useLanguage } from '@/contexts/LanguageContext';

const eventCategories = [
    { name: "Conferences and workshops", icon: Users },
    { name: "Certifications", icon: Award },
    { name: "Club Activities", icon: Coffee },
    { name: "Competitions", icon: Trophy },
    { name: "Leadership Roles", icon: UserCheck },
    { name: "Community Service", icon: Heart },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [activities, setActivities] = useState<ActivityEvent[]>([]);
  const [gpa, setGpa] = useState<number | null>(null);
  const [attendance, setAttendance] = useState<number | null>(null);
  const [activityCounts, setActivityCounts] = useState<Record<string, number>>({});
  const [upcomingEvents, setUpcomingEvents] = useState<UpcomingEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }
    
    const refs = {
        activities: ref(db, 'participated_events'),
        gpa: ref(db, `users/${user.uid}/gpa`),
        attendance: ref(db, `users/${user.uid}/attendance`),
        upcomingEvents: ref(db, 'events'),
    };

    const userActivitiesQuery = query(refs.activities, orderByChild('uid'), equalTo(user.uid));
    const upcomingEventsQuery = query(refs.upcomingEvents, limitToFirst(4));
    
    let loadedCount = 0;
    const totalToLoad = 4;

    const checkAllLoaded = () => {
        loadedCount++;
        if(loadedCount === totalToLoad) {
            setLoading(false);
        }
    }

    const unsubActivities = onValue(userActivitiesQuery, (snapshot) => {
      const data = snapshot.val();
      const activityList: ActivityEvent[] = data ? Object.entries(data).map(([id, value]) => ({
          id,
          ...(value as Omit<ActivityEvent, 'id'>),
        })).sort((a,b) => new Date(b.date).getTime() - new Date(b.date).getTime()) : [];
      setActivities(activityList);

      const counts = eventCategories.reduce((acc, category) => {
          acc[category.name] = 0;
          return acc;
      }, {} as Record<string, number>);

      activityList.forEach(activity => {
          if (counts.hasOwnProperty(activity.type)) {
              counts[activity.type]++;
          }
      });
      setActivityCounts(counts);
      checkAllLoaded();
    }, () => checkAllLoaded());

    const unsubGpa = onValue(refs.gpa, (snapshot) => {
        const data = snapshot.val();
        if (data) {
            const gpaList: Gpa[] = Object.values(data);
            if (gpaList.length > 0) {
                const totalGpa = gpaList.reduce((acc, record) => acc + record.gpa, 0);
                setGpa(parseFloat((totalGpa / gpaList.length).toFixed(2)));
            } else {
                setGpa(0);
            }
        } else {
            setGpa(0);
        }
        checkAllLoaded();
    }, () => checkAllLoaded());

    const unsubAttendance = onValue(refs.attendance, (snapshot) => {
        const data = snapshot.val();
        if(data) {
            const attendanceList: Attendance[] = Object.values(data);
            if(attendanceList.length > 0) {
                const totalPercentage = attendanceList.reduce((acc, record) => acc + record.percentage, 0);
                const averageAttendance = Math.round(totalPercentage / attendanceList.length);
                setAttendance(averageAttendance);
            } else {
                setAttendance(0);
            }
        } else {
            setAttendance(0);
        }
        checkAllLoaded();
    }, () => checkAllLoaded());

    const unsubUpcomingEvents = onValue(upcomingEventsQuery, (snapshot) => {
        const data = snapshot.val();
        const eventList: UpcomingEvent[] = data ? Object.entries(data).map(([id, value]) => ({
            id,
            ...(value as Omit<UpcomingEvent, 'id'>),
          })).sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime()) : [];
        setUpcomingEvents(eventList);
        checkAllLoaded();
    }, () => checkAllLoaded());

    return () => {
        unsubActivities();
        unsubGpa();
        unsubAttendance();
        unsubUpcomingEvents();
    };
  }, [user]);

  return (
    <div className="container mx-auto">
        <div className="space-y-8">
            <section>
                <h2 className="text-2xl font-headline font-bold mb-4">{t('academics')}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {loading ? (
                        <>
                           <Skeleton className="h-40 w-full" />
                           <Skeleton className="h-40 w-full" />
                        </>
                    ) : (
                        <>
                        <Link href="/gpa">
                            <Card className="h-full border-2 border-black bg-blue-100 dark:bg-blue-900 hover:border-primary hover:-translate-y-1 transition-all duration-300">
                                <CardHeader className="flex flex-row items-center justify-between pb-2">
                                    <CardTitle className="text-sm font-medium">{t('gpa')}</CardTitle>
                                    <GraduationCap className="h-4 w-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{gpa !== null ? gpa.toFixed(2) : 'N/A'}</div>
                                    <p className="text-xs text-muted-foreground">{t('overall_gpa')}</p>
                                </CardContent>
                            </Card>
                        </Link>
                        <Link href="/attendance">
                            <Card className="h-full border-2 border-black bg-blue-100 dark:bg-blue-900 hover:border-primary hover:-translate-y-1 transition-all duration-300">
                                <CardHeader className="flex flex-row items-center justify-between pb-2">
                                    <CardTitle className="text-sm font-medium">{t('attendance')}</CardTitle>
                                    <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{attendance !== null ? `${attendance}%` : 'N/A'}</div>
                                    <Progress value={attendance ?? 0} className="mt-2 h-2" />
                                </CardContent>
                            </Card>
                        </Link>
                        </>
                    )}
                </div>
            </section>
            
            <Card className="border-4 border-black bg-blue-100 dark:bg-blue-900">
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-2xl font-headline font-bold">{t('upcoming_events')}</CardTitle>
                        <Button variant="link" asChild>
                            <Link href="/events">{t('view_all')} <ArrowRight className="w-4 h-4 ml-2" /></Link>
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {loading ? (
                            Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-48 w-full" />)
                        ) : upcomingEvents.length > 0 ? (
                            upcomingEvents.map(event => (
                                <Link key={event.id} href={`/events/${event.id}`}>
                                    <Card className="overflow-hidden h-full group bg-card hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                                        <div className="relative w-full h-24">
                                            <Image src={event.image || 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='} alt={event.title} layout="fill" objectFit="cover" className="group-hover:scale-105 transition-transform" {...(event.imageHint && { 'data-ai-hint': event.imageHint })} />
                                        </div>
                                        <CardHeader>
                                            <CardTitle className="text-base line-clamp-2">{event.title}</CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <div className="flex items-center text-xs text-muted-foreground">
                                                <CalendarDays className="w-4 h-4 mr-2" />
                                                <span>{new Date(event.date).toLocaleDateString()}</span>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </Link>
                            ))
                        ) : (
                            <Card className="sm:col-span-4 bg-background flex flex-col items-center justify-center p-12 text-center">
                                <CalendarDays className="w-16 h-16 text-muted-foreground" />
                                <h3 className="mt-4 text-lg font-semibold">{t('no_upcoming_events')}</h3>
                                <p className="mt-2 text-sm text-muted-foreground">{t('no_upcoming_events_desc')}</p>
                            </Card>
                        )}
                    </div>
                </CardContent>
            </Card>

            <section>
                <h2 className="text-2xl font-headline font-bold mb-4">{t('activity_categories')}</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                    {loading ? (
                        Array.from({ length: 6 }).map((_, index) => <Skeleton key={index} className="h-28 w-full" />)
                    ) : (
                        eventCategories.map(category => (
                            <Link key={category.name} href={`/activities?category=${encodeURIComponent(category.name)}`}>
                                <Card className="h-full border-2 border-black bg-blue-100 dark:bg-blue-900 hover:border-primary hover:-translate-y-1 transition-all duration-300">
                                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                                        <CardTitle className="text-sm font-medium">{t(category.name.toLowerCase().replace(/ /g, '_'))}</CardTitle>
                                        <category.icon className="h-4 w-4 text-muted-foreground" />
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-2xl font-bold">
                                            +{activityCounts[category.name] || 0}
                                        </div>
                                    </CardContent>
                                </Card>
                            </Link>
                        ))
                    )}
                </div>
            </section>

            <Card className="border-2 border-black bg-blue-100 dark:bg-blue-900">
                <CardHeader>
                <CardTitle className="font-headline text-2xl">{t('my_submitted_activities')}</CardTitle>
                <CardDescription>{t('my_submitted_activities_desc')}</CardDescription>
                </CardHeader>
                <CardContent>
                {loading ? (
                    <div className="space-y-2">
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-16 w-full" />
                    </div>
                ) : activities.length > 0 ? (
                    <div className="border rounded-md">
                    <Table>
                        <TableHeader>
                        <TableRow>
                            <TableHead>{t('activity')}</TableHead>
                            <TableHead className="hidden md:table-cell">{t('date')}</TableHead>
                            <TableHead className="text-right">{t('status')}</TableHead>
                        </TableRow>
                        </TableHeader>
                        <TableBody>
                        {activities.slice(0, 5).map((activity) => (
                            <TableRow key={activity.id}>
                            <TableCell>
                                <div className="font-medium">{activity.title}</div>
                                <div className="text-sm text-muted-foreground line-clamp-1">{activity.description}</div>
                            </TableCell>
                            <TableCell className="hidden md:table-cell">
                                {activity.date}
                            </TableCell>
                            <TableCell className="text-right">
                                <Badge
                                variant={activity.status === 'Verified' ? 'success' : 'secondary'}
                                >
                                {activity.status}
                                </Badge>
                            </TableCell>
                            </TableRow>
                        ))}
                        </TableBody>
                    </Table>
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center p-12 text-center border-2 border-dashed rounded-lg">
                        <FileText className="w-16 h-16 text-muted-foreground" />
                        <h3 className="mt-4 text-lg font-semibold">{t('no_activities_submitted')}</h3>
                        <p className="mt-2 text-sm text-muted-foreground">{t('no_activities_submitted_desc')}</p>
                        <Button asChild className="mt-6">
                            <Link href="/submit-activity">{t('submit_activity')}</Link>
                        </Button>
                    </div>
                )}
                </CardContent>
            </Card>
        </div>
    </div>
  );
}
