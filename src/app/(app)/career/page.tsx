
"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/hooks/use-toast"
import { db } from "@/lib/firebase"
import { UserProfile, ActivityEvent, Gpa, CareerSuggestion } from "@/lib/types"
import { onValue, ref, query, orderByChild, equalTo } from "firebase/database"
import { Loader2, Sparkles, Compass, Lightbulb, CheckCircle } from "lucide-react"
import { useLanguage } from "@/contexts/LanguageContext"
import { careerRecommender } from "@/ai/flows/career-recommender-flow"
import { Skeleton } from "@/components/ui/skeleton"

function SuggestionSkeleton() {
    return (
        <Card>
            <CardHeader>
                <Skeleton className="h-7 w-1/2" />
                <Skeleton className="h-4 w-full mt-2" />
                <Skeleton className="h-4 w-3/4 mt-1" />
            </CardHeader>
            <CardContent className="space-y-4">
                 <div>
                    <Skeleton className="h-5 w-1/4 mb-2" />
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-5/6" />
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}

export default function CareerPage() {
    const { user } = useAuth()
    const { t } = useLanguage()
    const { toast } = useToast()

    const [profile, setProfile] = useState<UserProfile | null>(null)
    const [activities, setActivities] = useState<ActivityEvent[]>([])
    const [gpaRecords, setGpaRecords] = useState<Gpa[]>([])
    const [dataLoading, setDataLoading] = useState(true)
    
    const [suggestions, setSuggestions] = useState<CareerSuggestion[]>([])
    const [isGenerating, setIsGenerating] = useState(false)

    useEffect(() => {
        if (!user) {
            setDataLoading(false);
            return;
        }

        const refs = {
            profile: ref(db, `users/${user.uid}`),
            activities: ref(db, 'participated_events'),
            gpa: ref(db, `users/${user.uid}/gpa`),
        };
        const userActivitiesQuery = query(refs.activities, orderByChild('uid'), equalTo(user.uid));

        let loadedCount = 0;
        const totalToLoad = 3;
        const checkAllLoaded = () => {
            loadedCount++;
            if (loadedCount === totalToLoad) {
                setDataLoading(false);
            }
        }

        const unsubProfile = onValue(refs.profile, (snapshot) => {
            setProfile(snapshot.val());
            checkAllLoaded();
        }, () => checkAllLoaded());
        
        const unsubActivities = onValue(userActivitiesQuery, (snapshot) => {
            setActivities(snapshot.val() ? Object.values(snapshot.val()) : []);
            checkAllLoaded();
        }, () => checkAllLoaded());

        const unsubGpa = onValue(refs.gpa, (snapshot) => {
            setGpaRecords(snapshot.val() ? Object.values(snapshot.val()) : []);
            checkAllLoaded();
        }, () => checkAllLoaded());

        return () => {
            unsubProfile();
            unsubActivities();
            unsubGpa();
        }
    }, [user])

    const handleGetSuggestions = async () => {
        if (!profile || dataLoading) {
            toast({
                variant: "destructive",
                title: t('toast_error_title'),
                description: t('toast_career_data_error_desc'),
            });
            return;
        }

        setIsGenerating(true);
        setSuggestions([]);
        try {
            const result = await careerRecommender({
                profile,
                activities,
                gpaRecords
            });
            setSuggestions(result.suggestions);
        } catch (error) {
            console.error("Career recommendation failed:", error);
            toast({
                variant: "destructive",
                title: t('toast_career_gen_failed_title'),
                description: t('toast_career_gen_failed_desc'),
            });
        } finally {
            setIsGenerating(false);
        }
    }

    return (
        <div className="container mx-auto space-y-6">
            <Card className="border-2 border-blue-500 bg-blue-100 dark:bg-blue-900/50">
                <CardHeader>
                    <CardTitle className="text-2xl font-headline flex items-center gap-3">
                        <Compass className="w-8 h-8 text-primary" />
                        {t('career_advisor')}
                    </CardTitle>
                    <CardDescription>{t('career_advisor_desc')}</CardDescription>
                </CardHeader>
                <CardContent>
                    <Button onClick={handleGetSuggestions} disabled={isGenerating || dataLoading} size="lg">
                        {isGenerating ? (
                            <>
                                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                {t('generating_suggestions')}
                            </>
                        ) : (
                            <>
                                <Sparkles className="mr-2 h-5 w-5" />
                                {t('get_career_suggestions')}
                            </>
                        )}
                    </Button>
                </CardContent>
            </Card>

            {isGenerating && (
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <SuggestionSkeleton />
                    <SuggestionSkeleton />
                    <SuggestionSkeleton />
                 </div>
            )}

            {suggestions.length > 0 && (
                <div className="space-y-8">
                    <h2 className="text-xl font-bold font-headline">{t('here_are_your_suggestions')}</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {suggestions.map((suggestion, index) => (
                            <Card key={index} className="flex flex-col border-2 border-primary bg-card hover:shadow-lg hover:-translate-y-1 transition-transform duration-300">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Lightbulb className="w-5 h-5 text-primary" />
                                        {suggestion.title}
                                    </CardTitle>
                                    <CardDescription>{suggestion.description}</CardDescription>
                                </CardHeader>
                                <CardContent className="flex-grow flex flex-col justify-end">
                                    <div>
                                        <h4 className="font-semibold mb-2">{t('suggested_next_steps')}</h4>
                                        <ul className="space-y-2 text-sm text-muted-foreground">
                                            {suggestion.nextSteps.map((step, i) => (
                                                <li key={i} className="flex items-start gap-2">
                                                    <CheckCircle className="w-4 h-4 mt-0.5 text-green-500 flex-shrink-0" />
                                                    <span>{step}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
