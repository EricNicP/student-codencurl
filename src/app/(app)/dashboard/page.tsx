"use client";

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/lib/firebase';
import { ActivityEvent } from '@/lib/types';
import { cn } from '@/lib/utils';
import { onValue, ref, query, orderByChild, equalTo } from 'firebase/database';
import { FileText, Calendar, Tag } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function DashboardPage() {
  const { user } = useAuth();
  const [activities, setActivities] = useState<ActivityEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const activitiesRef = ref(db, 'participated_events');
    const userActivitiesQuery = query(activitiesRef, orderByChild('uid'), equalTo(user.uid));

    const unsubscribe = onValue(userActivitiesQuery, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const activityList: ActivityEvent[] = Object.entries(data).map(([id, value]) => ({
          id,
          ...(value as Omit<ActivityEvent, 'id'>),
        })).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        setActivities(activityList);
      } else {
        setActivities([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  return (
    <div className="container mx-auto">
      <Card>
        <CardHeader>
          <CardTitle className="font-headline text-2xl">My Activities</CardTitle>
          <CardDescription>A list of your submitted activities and their verification status.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
             <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
             </div>
          ) : activities.length > 0 ? (
            <div className="border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Activity</TableHead>
                    <TableHead className="hidden md:table-cell">Date</TableHead>
                    <TableHead className="hidden sm:table-cell">Type</TableHead>
                    <TableHead className="text-right">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activities.map((activity) => (
                    <TableRow key={activity.id}>
                      <TableCell>
                        <div className="font-medium">{activity.title}</div>
                        <div className="text-sm text-muted-foreground line-clamp-2">{activity.description}</div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <div className="flex items-center gap-2">
                           <Calendar className="w-4 h-4 text-muted-foreground" />
                           {activity.date}
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                         <div className="flex items-center gap-2">
                            <Tag className="w-4 h-4 text-muted-foreground" />
                            {activity.type}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge
                          variant={activity.status === 'Verified' ? 'default' : 'secondary'}
                          className={cn(activity.status === 'Verified' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800')}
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
  );
}
