
"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/hooks/use-toast"
import { db } from "@/lib/firebase"
import { UserProfile, ActivityEvent, Gpa, Attendance, ResumeImpactScore } from "@/lib/types"
import { onValue, ref, query, orderByChild, equalTo } from "firebase/database"
import { Loader2, Sparkles, ShieldCheck, ThumbsUp, AlertTriangle, Lightbulb } from "lucide-react"
import { useLanguage } from "@/contexts/LanguageContext"
import { calculateImpactScore } from "@/ai/flows/resume-impact-score-flow"
import { Skeleton } from "@/components/ui/skeleton"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"

function ResultSkeleton() {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-1">
                <CardHeader className="items-center text-center">
                    <Skeleton className="h-8 w-3/4" />
                    <Skeleton className="h-32 w-32 rounded-full" />
                    <Skeleton className="h-6 w-1/2" />
                </CardHeader>
            </Card>
            <div className="lg:col-span-2 space-y-6">
                <Card>
                    <CardHeader>
                        <Skeleton className="h-7 w-1/3" />
                    </CardHeader>
                    <CardContent className="space-y-2">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-5/6" />
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <Skeleton className="h-7 w-1/2" />
                    </CardHeader>
                    <CardContent className="space-y-2">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-5/6" />
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <Skeleton className="h-7 w-2/5" />
                    </CardHeader>
                    <CardContent className="space-y-2">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-5/6" />
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}

export default function ResumeScorePage() {
    const { user } = useAuth()
    const { t } = useLanguage()
    const { toast } = useToast()

    const [profile, setProfile] = useState<UserProfile | null>(null)
    const [activities, setActivities] = useState<ActivityEvent[]>([])
    const [gpaRecords, setGpaRecords] = useState<Gpa[]>([])
    const [attendance, setAttendance] = useState<number | null>(null);
    const [dataLoading, setDataLoading] = useState(true)
    
    const [result, setResult] = useState<ResumeImpactScore | null>(null)
    const [isGenerating, setIsGenerating] = useState(false)

    useEffect(() => {
        if (!user) {
            setDataLoading(false);
            return;
        }

        const refs = {
            profile: ref(db, `users/${user.uid}`),
            activities: query(ref(db, 'participated_events'), orderByChild('uid'), equalTo(user.uid)),
            gpa: ref(db, `users/${user.uid}/gpa`),
            attendance: ref(db, `users/${user.uid}/attendance`),
        };

        let loadedCount = 0;
        const totalToLoad = 4;
        const checkAllLoaded = () => {
            loadedCount++;
            if (loadedCount === totalToLoad) {
                setDataLoading(false);
            }
        }

        const unsubs = [
            onValue(refs.profile, (snapshot) => { setProfile(snapshot.val()); checkAllLoaded(); }, checkAllLoaded),
            onValue(refs.activities, (snapshot) => { setActivities(snapshot.val() ? Object.values(snapshot.val()) : []); checkAllLoaded(); }, checkAllLoaded),
            onValue(refs.gpa, (snapshot) => { setGpaRecords(snapshot.val() ? Object.values(snapshot.val()) : []); checkAllLoaded(); }, checkAllLoaded),
            onValue(refs.attendance, (snapshot) => {
                const data = snapshot.val();
                if(data) {
                    const list: Attendance[] = Object.values(data);
                    const avg = list.length > 0 ? Math.round(list.reduce((acc, r) => acc + r.percentage, 0) / list.length) : 0;
                    setAttendance(avg);
                } else {
                    setAttendance(0);
                }
                checkAllLoaded();
            }, checkAllLoaded)
        ];

        return () => unsubs.forEach(unsub => unsub());
    }, [user])

    const handleGetScore = async () => {
        if (!profile || dataLoading) {
            toast({
                variant: "destructive",
                title: t('toast_error_title'),
                description: t('toast_career_data_error_desc'),
            });
            return;
        }

        setIsGenerating(true);
        setResult(null);
        try {
            const scoreResult = await calculateImpactScore({
                profile,
                activities,
                gpaRecords,
                overallAttendance: attendance ?? 0
            });
            setResult(scoreResult);
        } catch (error) {
            console.error("Score generation failed:", error);
            toast({
                variant: "destructive",
                title: t('toast_score_gen_failed_title'),
                description: t('toast_score_gen_failed_desc'),
            });
        } finally {
            setIsGenerating(false);
        }
    }

    const getLevelBadgeVariant = (level: ResumeImpactScore['level']) => {
        switch (level) {
            case 'Job-Ready': return 'success';
            case 'Competitive': return 'default';
            case 'Emerging': return 'destructive';
            default: return 'secondary';
        }
    }

    return (
        <div className="container mx-auto space-y-6">
            <Card className="border-2 border-blue-500 bg-blue-100 dark:bg-blue-900/50">
                <CardHeader>
                    <CardTitle className="text-2xl font-headline flex items-center gap-3">
                        <ShieldCheck className="w-8 h-8 text-primary" />
                        {t('resume_score_title')}
                    </CardTitle>
                    <CardDescription>{t('resume_score_desc')}</CardDescription>
                </CardHeader>
                <CardContent>
                    <Button onClick={handleGetScore} disabled={isGenerating || dataLoading} size="lg">
                        {isGenerating ? (
                            <>
                                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                {t('calculating_score')}
                            </>
                        ) : (
                            <>
                                <Sparkles className="mr-2 h-5 w-5" />
                                {t('calculate_score')}
                            </>
                        )}
                    </Button>
                </CardContent>
            </Card>

            {isGenerating && <ResultSkeleton />}

            {result && (
                 <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                    <Card className="lg:col-span-1 sticky top-20">
                        <CardHeader className="items-center text-center">
                            <CardTitle className="text-lg text-muted-foreground">{t('your_impact_score')}</CardTitle>
                        </CardHeader>
                        <CardContent className="flex flex-col items-center text-center space-y-4">
                            <div className="relative h-40 w-40">
                                <svg className="absolute inset-0" viewBox="0 0 100 100">
                                    <circle className="stroke-current text-secondary" strokeWidth="10" cx="50" cy="50" r="45" fill="transparent" />
                                    <circle
                                        className="stroke-current text-primary transition-all duration-1000 ease-out"
                                        strokeWidth="10"
                                        strokeDasharray={`${2 * Math.PI * 45 * result.score / 100}, ${2 * Math.PI * 45}`}
                                        strokeLinecap="round"
                                        cx="50"
                                        cy="50"
                                        r="45"
                                        fill="transparent"
                                        transform="rotate(-90 50 50)"
                                    />
                                </svg>
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <span className="text-5xl font-bold">{result.score}</span>
                                </div>
                            </div>
                             <Badge variant={getLevelBadgeVariant(result.level)} className="text-lg">
                                {t(`level_${result.level.toLowerCase()}`)}
                             </Badge>
                        </CardContent>
                    </Card>
                    <div className="lg:col-span-2 space-y-6">
                        <Card className="bg-green-100/50 dark:bg-green-900/20 border-green-500 border-2">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <ThumbsUp className="w-5 h-5 text-success" />
                                    {t('your_strengths')}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <ul className="space-y-2 text-sm text-muted-foreground list-disc pl-5">
                                    {result.strengths.map((item, index) => <li key={index}>{item}</li>)}
                                </ul>
                            </CardContent>
                        </Card>
                        <Card className="bg-red-100/50 dark:bg-red-900/20 border-red-500 border-2">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <AlertTriangle className="w-5 h-5 text-destructive" />
                                    {t('areas_for_improvement')}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <ul className="space-y-2 text-sm text-muted-foreground list-disc pl-5">
                                    {result.gaps.map((item, index) => <li key={index}>{item}</li>)}
                                </ul>
                            </CardContent>
                        </Card>
                        <Card className="bg-blue-100/50 dark:bg-blue-900/20 border-blue-500 border-2">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Lightbulb className="w-5 h-5 text-primary" />
                                    {t('actionable_recommendations')}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <ul className="space-y-2 text-sm text-muted-foreground list-disc pl-5">
                                    {result.recommendations.map((item, index) => <li key={index}>{item}</li>)}
                                </ul>
                            </CardContent>
                        </Card>
                    </div>
                 </div>
            )}
        </div>
    )
}
