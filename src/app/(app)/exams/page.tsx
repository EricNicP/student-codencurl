"use client"

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/lib/firebase';
import { Exam, StudyPlan, SyllabusTopic, UserProfile } from '@/lib/types';
import { onValue, ref } from 'firebase/database';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/hooks/use-toast';
import { generateStudyPlan } from '@/ai/flows/exam-study-plan-flow';
import { differenceInDays, differenceInHours, differenceInMinutes, differenceInSeconds } from 'date-fns';
import { Timer, Siren, Sparkles, Loader2, BookOpen, CheckCircle } from 'lucide-react';

function Countdown({ targetDate }: { targetDate: string }) {
    const calculateTimeLeft = () => {
        const difference = +new Date(targetDate) - +new Date();
        let timeLeft: { [key: string]: number } = {};

        if (difference > 0) {
            timeLeft = {
                days: Math.floor(difference / (1000 * 60 * 60 * 24)),
                hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
                minutes: Math.floor((difference / 1000 / 60) % 60),
                seconds: Math.floor((difference / 1000) % 60),
            };
        }
        return timeLeft;
    };

    const [timeLeft, setTimeLeft] = useState(calculateTimeLeft);
    const { t } = useLanguage();

    useEffect(() => {
        const timer = setTimeout(() => {
            setTimeLeft(calculateTimeLeft());
        }, 1000);

        return () => clearTimeout(timer);
    });

    const timerComponents = [
        { label: t('days'), value: timeLeft.days },
        { label: t('hours'), value: timeLeft.hours },
        { label: t('minutes'), value: timeLeft.minutes },
        { label: t('seconds'), value: timeLeft.seconds },
    ];

    return (
        <div className="flex justify-center gap-4 text-center">
            {timerComponents.map(({ label, value }) => (
                value !== undefined && (
                    <div key={label} className="p-2 rounded-md bg-secondary/50 w-20">
                        <div className="text-2xl font-bold text-primary">{String(value).padStart(2, '0')}</div>
                        <div className="text-xs text-muted-foreground">{label}</div>
                    </div>
                )
            ))}
        </div>
    );
}

function ExamCardSkeleton() {
    return (
        <Card>
            <CardHeader>
                <Skeleton className="h-7 w-3/4" />
                <Skeleton className="h-5 w-1/2 mt-2" />
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex justify-center gap-4">
                    <Skeleton className="h-20 w-20" />
                    <Skeleton className="h-20 w-20" />
                    <Skeleton className="h-20 w-20" />
                    <Skeleton className="h-20 w-20" />
                </div>
                <Skeleton className="h-4 w-1/4" />
                <Skeleton className="h-4 w-full" />
            </CardContent>
            <CardFooter>
                 <Skeleton className="h-10 w-44 ml-auto" />
            </CardFooter>
        </Card>
    )
}

// Extracted ExamCard component to fix hooks order issue
function ExamCard({ 
    exam, 
    onGeneratePlan,
    isGenerating
}: { 
    exam: Exam, 
    onGeneratePlan: (exam: Exam) => void,
    isGenerating: boolean 
}) {
    const { t } = useLanguage();
    const daysLeft = differenceInDays(new Date(exam.date), new Date());
    const isPanicMode = daysLeft <= 14;

    const progress = useMemo(() => {
        if (!exam.syllabus || exam.syllabus.length === 0) return 0;
        const completed = exam.syllabus.filter(t => t.status === 'Completed').length;
        return Math.round((completed / exam.syllabus.length) * 100);
    }, [exam.syllabus]);

    return (
        <Card className={`border-2 bg-blue-100 dark:bg-blue-900/50 ${isPanicMode ? 'border-destructive' : 'border-blue-500'}`}>
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="font-headline">{exam.course}</CardTitle>
                        <CardDescription>{new Date(exam.date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</CardDescription>
                    </div>
                    {isPanicMode && (
                        <Badge variant="destructive" className="flex items-center gap-1.5">
                            <Siren className="w-3.5 h-3.5" />
                            {t('survival_mode_active')}
                        </Badge>
                    )}
                </div>
            </CardHeader>
            <CardContent className="space-y-6">
                <Countdown targetDate={exam.date} />
                <div>
                    <div className="flex justify-between mb-1 text-sm">
                        <span className="font-medium text-muted-foreground">{t('syllabus_completion')}</span>
                        <span className="font-semibold">{progress}%</span>
                    </div>
                    <Progress value={progress} />
                </div>
            </CardContent>
            <CardFooter>
                <Button className="ml-auto" onClick={() => onGeneratePlan(exam)} disabled={isGenerating}>
                    {isGenerating ? (
                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> {t('generating_plan')}</>
                    ) : (
                        <><Sparkles className="mr-2 h-4 w-4" /> {t('generate_study_plan')}</>
                    )}
                </Button>
            </CardFooter>
        </Card>
    );
}

export default function ExamsPage() {
    const { user } = useAuth();
    const { t } = useLanguage();
    const { toast } = useToast();
    const [exams, setExams] = useState<Exam[]>([]);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    
    const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
    const [studyPlan, setStudyPlan] = useState<StudyPlan | null>(null);
    const [isGenerating, setIsGenerating] = useState<string | null>(null); // Store exam ID
    const [isPlanOpen, setIsPlanOpen] = useState(false);

    useEffect(() => {
        if (!user) {
            setLoading(false);
            return;
        }

        let profileLoaded = false;
        let examsLoaded = false;
        const checkAllLoaded = () => {
            if (profileLoaded && examsLoaded) {
                setLoading(false);
            }
        };

        const profileRef = ref(db, `users/${user.uid}`);
        const unsubProfile = onValue(profileRef, (snapshot) => {
            setProfile(snapshot.val());
            profileLoaded = true;
            checkAllLoaded();
        }, () => {
            profileLoaded = true;
            checkAllLoaded();
        });

        const examsRef = ref(db, `users/${user.uid}/exams`);
        const unsubscribe = onValue(examsRef, (snapshot) => {
            const data = snapshot.val();
            const examList: Exam[] = data ? Object.entries(data).map(([id, value]) => ({
                id,
                ...value as Omit<Exam, 'id'>,
            })).sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime()) : [];
            setExams(examList);
            examsLoaded = true;
            checkAllLoaded();
        }, () => {
            examsLoaded = true;
            checkAllLoaded();
        });

        return () => {
            unsubProfile();
            unsubscribe();
        };
    }, [user]);

    const handleGeneratePlan = async (exam: Exam) => {
        setSelectedExam(exam);
        setIsGenerating(exam.id);
        setStudyPlan(null);
        try {
            const daysRemaining = differenceInDays(new Date(exam.date), new Date());
            const result = await generateStudyPlan({ exam, daysRemaining: daysRemaining > 0 ? daysRemaining : 0 });
            setStudyPlan(result);
            setIsPlanOpen(true);
        } catch (error) {
            console.error("Plan generation failed:", error);
            toast({
                variant: "destructive",
                title: t('toast_plan_gen_failed_title'),
                description: t('toast_plan_gen_failed_desc'),
            });
        } finally {
            setIsGenerating(null);
        }
    };

    const filteredExams = useMemo(() => {
        if (!profile) return [];
        return exams.filter(exam => exam.semester === profile.semester);
    }, [exams, profile]);

    return (
        <div className="container mx-auto space-y-6">
            <Card className="border-2 border-blue-500 bg-blue-100 dark:bg-blue-900/50">
                <CardHeader>
                    <CardTitle className="text-2xl font-headline flex items-center gap-3">
                        <Timer className="w-8 h-8 text-primary" />
                        {t('exam_countdown')}
                    </CardTitle>
                    <CardDescription>{t('exam_countdown_desc')}</CardDescription>
                </CardHeader>
            </Card>

            {loading ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <ExamCardSkeleton />
                    <ExamCardSkeleton />
                </div>
            ) : filteredExams.length > 0 ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {filteredExams.map(exam => (
                       <ExamCard 
                            key={exam.id}
                            exam={exam}
                            onGeneratePlan={handleGeneratePlan}
                            isGenerating={isGenerating === exam.id}
                       />
                    ))}
                </div>
            ) : (
                 <Card className="border-2 border-blue-500 bg-blue-100 dark:bg-blue-900/50">
                    <CardContent className="p-12">
                        <div className="flex flex-col items-center justify-center text-center">
                            <Timer className="w-16 h-16 text-muted-foreground" />
                            <h3 className="mt-4 text-lg font-semibold">{t('no_exams_found')}</h3>
                            <p className="mt-2 text-sm text-muted-foreground">
                                {t('no_exams_found_desc')}
                            </p>
                        </div>
                    </CardContent>
                </Card>
            )}

            <Dialog open={isPlanOpen} onOpenChange={setIsPlanOpen}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-xl">
                             <Sparkles className="w-5 h-5 text-primary" />
                             {t(studyPlan?.mode === 'Panic' ? 'panic_mode_title' : 'normal_mode_title', { course: selectedExam?.course || '' })}
                        </DialogTitle>
                        <DialogDescription>{t('your_custom_plan_desc')}</DialogDescription>
                    </DialogHeader>
                    {studyPlan && (
                        <div className="max-h-[70vh] overflow-y-auto pr-4 space-y-4">
                            <Card className="bg-secondary/50">
                                <CardHeader>
                                    <CardTitle className="text-lg">{t('study_strategy')}</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-sm text-muted-foreground">{studyPlan.summary}</p>
                                </CardContent>
                            </Card>
                            
                            <div>
                                <h3 className="text-lg font-semibold mb-2">{t('plan_details')}</h3>
                                <Accordion type="single" collapsible defaultValue="day-0">
                                    {studyPlan.studyPlan.map((session, index) => (
                                        <AccordionItem key={index} value={`day-${index}`}>
                                            <AccordionTrigger className="font-semibold">
                                                {session.day} - <span className="ml-2 text-muted-foreground font-normal">{session.duration}</span>
                                            </AccordionTrigger>
                                            <AccordionContent>
                                                <ul className="space-y-2">
                                                    {session.topics.map((topic, i) => (
                                                         <li key={i} className="flex items-start gap-3">
                                                            <BookOpen className="w-4 h-4 mt-1 text-primary flex-shrink-0" />
                                                            <span className="text-muted-foreground">{topic}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </AccordionContent>
                                        </AccordionItem>
                                    ))}
                                </Accordion>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    )
}
