"use client"

import { useAuth } from "@/contexts/AuthContext"
import { db } from "@/lib/firebase"
import { ActivityEvent } from "@/lib/types"
import { onValue, ref, query, orderByChild, equalTo } from "firebase/database"
import React, { useEffect, useState, Suspense } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from "@/components/ui/skeleton"
import { FileText, ListFilter } from "lucide-react"
import { useSearchParams } from "next/navigation"

function ActivitiesContent() {
  const { user } = useAuth()
  const searchParams = useSearchParams()
  const category = searchParams.get('category')

  const [activities, setActivities] = useState<ActivityEvent[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user?.uid) {
        setLoading(false);
        return;
    }

    const activitiesRef = ref(db, 'participated_events');
    const userActivitiesQuery = query(activitiesRef, orderByChild('uid'), equalTo(user.uid));

    const unsubscribe = onValue(userActivitiesQuery, (snapshot) => {
      const data = snapshot.val();
      let activityList: ActivityEvent[] = data ? Object.entries(data).map(([id, value]) => ({
          id,
          ...(value as Omit<ActivityEvent, 'id'>),
        })).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()) : [];

      if (category) {
        activityList = activityList.filter(activity => activity.type === category);
      }
      
      setActivities(activityList);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user, category]);

  return (
    <div className="container mx-auto">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-headline flex items-center gap-2">
            <ListFilter className="w-6 h-6" />
            {category ? `${category}` : 'All Activities'}
          </CardTitle>
          <CardDescription>
            {category ? `A list of your activities under the "${category}" category.` : 'A list of all your submitted activities.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
            </div>
          ) : activities.length > 0 ? (
            <div className="border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Activity</TableHead>
                    <TableHead className="hidden md:table-cell">Type</TableHead>
                    <TableHead className="hidden md:table-cell">Date</TableHead>
                    <TableHead className="text-right">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activities.map((activity) => (
                    <TableRow key={activity.id}>
                      <TableCell>
                          <div className="font-medium">{activity.title}</div>
                          <div className="text-sm text-muted-foreground line-clamp-1">{activity.description}</div>
                      </TableCell>
                       <TableCell className="hidden md:table-cell">
                          {activity.type}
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
              <h3 className="mt-4 text-lg font-semibold">No Activities Found</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {category ? `You haven't submitted any activities in the "${category}" category yet.` : `You haven't submitted any activities yet.`}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function ActivitiesPageSkeleton() {
    return (
        <div className="container mx-auto">
            <Card>
                <CardHeader>
                    <Skeleton className="w-1/2 h-8" />
                    <Skeleton className="w-2/3 h-5 mt-2" />
                </CardHeader>
                <CardContent>
                    <div className="space-y-2">
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-16 w-full" />
                        <Skeleton className="h-16 w-full" />
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}

export default function ActivitiesPage() {
    return (
        <Suspense fallback={<ActivitiesPageSkeleton />}>
            <ActivitiesContent />
        </Suspense>
    )
}
