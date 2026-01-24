"use client";

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/lib/firebase';
import { ActivityEvent, Gpa, Attendance } from '@/lib/types';
import { onValue, ref, query, orderByChild, equalTo } from 'firebase/database';
import { FileText, GraduationCap, ClipboardCheck, Users, Award, Coffee, Trophy, UserCheck, Heart } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Progress } from '@/components/ui/progress';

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
  const [activities, setActivities] = useState<ActivityEvent[]>([]);
  const [gpa, setGpa] = useState<number | null>(null);
  const [attendance, setAttendance] = useState<number | null>(null);
  const [activityCounts, setActivityCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.email) {
      setLoading(false);
      return;
    }
    
    const refs = {
        activities: ref(db, 'participated_events'),
        gpa: ref(db, 'gpa'),
        attendance: ref(db, 'attendance')
    };

    const userActivitiesQuery = query(refs.activities, orderByChild('uid'), equalTo(user.uid));
    const userGpaQuery = query(refs.gpa, orderByChild('email'), equalTo(user.email));
    const userAttendanceQuery = query(refs.attendance, orderByChild('email'), equalTo(user.email));
    
    let loadedCount = 0;
    const totalToLoad = 3;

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
        })).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()) : [];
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

    const unsubGpa = onValue(userGpaQuery, (snapshot) => {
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

    const unsubAttendance = onValue(userAttendanceQuery, (snapshot) => {
        const data = snapshot.val();
        if(data) {
            const attendanceList: Attendance[] = Object.values(data);
            if(attendanceList.length > 0 && attendanceList[0].percentage) {
                setAttendance(attendanceList[0].percentage);
            } else {
                setAttendance(0);
            }
        } else {
            setAttendance(0);
        }
        checkAllLoaded();
    }, () => checkAllLoaded());

    return () => {
        unsubActivities();
        unsubGpa();
        unsubAttendance();
    };
  }, [user]);

  return (
    <div className="container mx-auto">
        <div className="space-y-8">
            <section>
                <h2 className="text-2xl font-headline font-bold mb-4">Academics</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {loading ? (
                        <>
                           <Skeleton className="h-40 w-full" />
                           <Skeleton className="h-40 w-full" />
                        </>
                    ) : (
                        <>
                        <Link href="/gpa">
                            <Card className="h-full hover:border-primary transition-colors">
                                <CardHeader className="flex flex-row items-center justify-between pb-2">
                                    <CardTitle className="text-sm font-medium">GPA</CardTitle>
                                    <GraduationCap className="h-4 w-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{gpa !== null ? gpa.toFixed(2) : 'N/A'}</div>
                                    <p className="text-xs text-muted-foreground">Overall Grade Point Average</p>
                                </CardContent>
                            </Card>
                        </Link>
                        <Link href="/attendance">
                            <Card className="h-full hover:border-primary transition-colors">
                                <CardHeader className="flex flex-row items-center justify-between pb-2">
                                    <CardTitle className="text-sm font-medium">Attendance</CardTitle>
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

            <section>
                <h2 className="text-2xl font-headline font-bold mb-4">Activity Categories</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                    {loading ? (
                        Array.from({ length: 6 }).map((_, index) => <Skeleton key={index} className="h-28 w-full" />)
                    ) : (
                        eventCategories.map(category => (
                            <Link key={category.name} href={`/activities?category=${encodeURIComponent(category.name)}`}>
                                <Card className="h-full hover:border-primary transition-colors">
                                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                                        <CardTitle className="text-sm font-medium">{category.name}</CardTitle>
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

            <Card>
                <CardHeader>
                <CardTitle className="font-headline text-2xl">My Submitted Activities</CardTitle>
                <CardDescription>A list of your recently submitted activities and their verification status.</CardDescription>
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
                            <TableHead>Activity</TableHead>
                            <TableHead className="hidden md:table-cell">Date</TableHead>
                            <TableHead className="text-right">Status</TableHead>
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
                        <h3 className="mt-4 text-lg font-semibold">No Activities Submitted Yet</h3>
                        <p className="mt-2 text-sm text-muted-foreground">Get started by submitting your first activity.</p>
                        <Button asChild className="mt-6">
                            <Link href="/submit-activity">Submit Activity</Link>
                        </Button>
                    </div>
                )}
                </CardContent>
            </Card>
        </div>
    </div>
  );
}
