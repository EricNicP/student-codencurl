
"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/hooks/use-toast"
import { db } from "@/lib/firebase"
import { Gpa, Attendance } from "@/lib/types"
import { onValue, ref } from "firebase/database"
import { Loader2, Sparkles, BrainCircuit, Lightbulb, CheckCircle, Target } from "lucide-react"
import { useLanguage } from "@/contexts/LanguageContext"
import { academicCoach, AcademicCoachOutput } from "@/ai/flows/academic-coach-flow"
import { Skeleton } from "@/components/ui/skeleton"

function PlanSkeleton() {
    return (
        <Card>
            <CardHeader>
                <Skeleton className="h-7 w-3/4" />
            </CardHeader>
            <CardContent className="space-y-4">
                 <div>
                    <Skeleton className="h-5 w-1/4 mb-2" />
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-5/6" />
                        <Skeleton className="h-4 w-full" />
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}

export default function CoachPage() {
    const { user } = useAuth()
    const { t } = useLanguage()
    const { toast } = useToast()

    const [gpaRecords, setGpaRecords] = useState<Gpa[]>([])
    const [attendanceRecords, setAttendanceRecords] = useState<Attendance[]>([])
    const [dataLoading, setDataLoading] = useState(true)
    
    const [plan, setPlan] = useState<AcademicCoachOutput | null>(null)
    const [isGenerating, setIsGenerating] = useState(false)

    useEffect(() => {
        if (!user) {
            setDataLoading(false);
            return;
        }

        const refs = {
            gpa: ref(db, `users/${user.uid}/gpa`),
            attendance: ref(db, `users/${user.uid}/attendance`),
        };

        let loadedCount = 0;
        const totalToLoad = 2;
        const checkAllLoaded = () => {
            loadedCount++;
            if (loadedCount === totalToLoad) {
                setDataLoading(false);
            }
        }

        const unsubGpa = onValue(refs.gpa, (snapshot) => {
            setGpaRecords(snapshot.val() ? Object.values(snapshot.val()) : []);
            checkAllLoaded();
        }, () => checkAllLoaded());
        
        const unsubAttendance = onValue(refs.attendance, (snapshot) => {
            setAttendanceRecords(snapshot.val() ? Object.values(snapshot.val()) : []);
            checkAllLoaded();
        }, () => checkAllLoaded());

        return () => {
            unsubGpa();
            unsubAttendance();
        }
    }, [user])

    const handleGetPlan = async () => {
        if (gpaRecords.length === 0 && attendanceRecords.length === 0) {
            toast({
                variant: "destructive",
                title: t('toast_coach_no_data_title'),
                description: t('toast_coach_no_data_desc'),
            });
            return;
        }

        setIsGenerating(true);
        setPlan(null);
        try {
            const result = await academicCoach({
                gpaRecords,
                attendanceRecords
            });
            setPlan(result);
        } catch (error) {
            console.error("Academic coaching failed:", error);
            toast({
                variant: "destructive",
                title: t('toast_coach_gen_failed_title'),
                description: t('toast_coach_gen_failed_desc'),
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
                        <BrainCircuit className="w-8 h-8 text-primary" />
                        {t('ai_academic_coach')}
                    </CardTitle>
                    <CardDescription>{t('ai_academic_coach_desc')}</CardDescription>
                </CardHeader>
                <CardContent>
                    <Button onClick={handleGetPlan} disabled={isGenerating || dataLoading} size="lg">
                        {isGenerating ? (
                            <>
                                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                {t('generating_plan')}
                            </>
                        ) : (
                            <>
                                <Sparkles className="mr-2 h-5 w-5" />
                                {t('get_my_plan')}
                            </>
                        )}
                    </Button>
                </CardContent>
            </Card>

            {isGenerating && (
                 <div className="max-w-2xl mx-auto">
                    <PlanSkeleton />
                 </div>
            )}

            {plan && (
                <div className="max-w-2xl mx-auto space-y-8">
                    <h2 className="text-xl font-bold font-headline">{t('here_is_your_plan')}</h2>
                    <Card className="flex flex-col border-2 border-primary bg-card">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Target className="w-5 h-5 text-primary" />
                                {t('identified_area_for_improvement')}
                            </CardTitle>
                            <CardDescription>{plan.identifiedGap}</CardDescription>
                        </CardHeader>
                        <CardContent className="flex-grow flex flex-col justify-end">
                            <div>
                                <h4 className="font-semibold mb-2">{t('your_action_plan')}</h4>
                                <ul className="space-y-2 text-sm text-muted-foreground">
                                    {plan.studyPlan.map((step, i) => (
                                        <li key={i} className="flex items-start gap-2">
                                            <CheckCircle className="w-4 h-4 mt-0.5 text-green-500 flex-shrink-0" />
                                            <span>{step}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
    )
}
