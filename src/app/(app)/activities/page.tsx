"use client"

import { useAuth } from "@/contexts/AuthContext"
import { db } from "@/lib/firebase"
import { ActivityEvent } from "@/lib/types"
import { onValue, ref, query, orderByChild, equalTo } from "firebase/database"
import React, { useEffect, useState, Suspense } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from '@/components/ui/badge';
import { Skeleton } from "@/components/ui/skeleton"
import { FileText, ListFilter, Paperclip } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { useLanguage } from "@/contexts/LanguageContext"

function ActivityCardSkeleton() {
    return (
        <Card className="border-2 border-blue-500 bg-blue-100 dark:bg-blue-900/50">
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <Skeleton className="h-6 w-48 mb-2" />
                        <Skeleton className="h-4 w-32" />
                    </div>
                    <Skeleton className="h-6 w-20 rounded-full" />
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-5/6" />
                </div>
                <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-4 w-1/2" />
                </div>
                <div>
                    <Skeleton className="h-10 w-40" />
                </div>
            </CardContent>
        </Card>
    );
}


function ActivitiesContent() {
  const { user } = useAuth()
  const { t } = useLanguage();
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
    <div className="container mx-auto space-y-6">
        <div className="flex items-start md:items-center gap-4">
            <ListFilter className="w-8 h-8 flex-shrink-0" />
            <div>
                <h1 className="text-2xl font-headline font-bold">
                    {category ? `${category}` : t('all_activities')}
                </h1>
                <p className="text-muted-foreground">
                    {category ? t('activities_in_category_desc', { category }) : t('all_activities_desc')}
                </p>
            </div>
        </div>

        {loading ? (
            <div className="space-y-4">
                <ActivityCardSkeleton />
                <ActivityCardSkeleton />
            </div>
        ) : activities.length > 0 ? (
            <div className="space-y-4">
                {activities.map((activity) => (
                    <Card key={activity.id} className="border-2 border-blue-500 bg-blue-100 dark:bg-blue-900/50">
                        <CardHeader>
                            <div className="flex justify-between items-start gap-4">
                                <div className="space-y-1">
                                    <CardTitle>{activity.title}</CardTitle>
                                    <CardDescription>{activity.type} &middot; {new Date(activity.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</CardDescription>
                                </div>
                                <Badge variant={activity.status === 'Verified' ? 'success' : 'secondary'} className="flex-shrink-0">
                                    {activity.status}
                                </Badge>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <p className="text-sm text-muted-foreground">{activity.description}</p>
                            
                            <div className="text-sm border-t pt-4">
                                <h4 className="font-semibold mb-1">{t('location')}</h4>
                                {activity.locationType === 'outside' ? (
                                    <p className="text-muted-foreground">{activity.institutionName} - {activity.place}</p>
                                ) : (
                                    <p className="text-muted-foreground">{t('organized_by_college')}</p>
                                )}
                            </div>
                            
                            {activity.certificateDataUrl && (
                                <div className="border-t pt-4">
                                    <h4 className="font-semibold mb-2">{t('certificate')}</h4>
                                    <Button asChild variant="outline">
                                        <a href={activity.certificateDataUrl} target="_blank" rel="noopener noreferrer" download={`Certificate-${activity.title.replace(/ /g, '_')}`}>
                                            <Paperclip className="mr-2 h-4 w-4" />
                                            {t('view_certificate')}
                                        </a>
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                ))}
            </div>
        ) : (
            <Card className="border-2 border-blue-500 bg-blue-100 dark:bg-blue-900/50">
                <CardContent className="p-12">
                    <div className="flex flex-col items-center justify-center text-center">
                        <FileText className="w-16 h-16 text-muted-foreground" />
                        <h3 className="mt-4 text-lg font-semibold">{t('no_activities_found')}</h3>
                        <p className="mt-2 text-sm text-muted-foreground">
                            {category ? t('no_activities_in_category_desc', { category }) : t('no_activities_yet_desc')}
                        </p>
                    </div>
                </CardContent>
            </Card>
        )}
    </div>
  )
}

function ActivitiesPageSkeleton() {
    return (
        <div className="container mx-auto space-y-6">
            <div className="flex items-center gap-4">
                <Skeleton className="w-8 h-8" />
                <div>
                    <Skeleton className="h-8 w-48" />
                    <Skeleton className="h-5 w-64 mt-2" />
                </div>
            </div>
             <div className="space-y-4">
                <ActivityCardSkeleton />
                <ActivityCardSkeleton />
            </div>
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
