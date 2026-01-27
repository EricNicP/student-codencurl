
"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/hooks/use-toast"
import { db } from "@/lib/firebase"
import { Gpa, Attendance, AcademicCoachOutput, ChatMessage } from "@/lib/types"
import { onValue, ref } from "firebase/database"
import { Loader2, Sparkles, BrainCircuit, CheckCircle, Target, Bot, Send, Youtube } from "lucide-react"
import { useLanguage } from "@/contexts/LanguageContext"
import { academicCoach } from "@/ai/flows/academic-coach-flow"
import { academicChatbot } from "@/ai/flows/academic-chatbot-flow"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"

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
    const [isGeneratingPlan, setIsGeneratingPlan] = useState(false)

    const [messages, setMessages] = useState<ChatMessage[]>([])
    const [userInput, setUserInput] = useState("")
    const [isBotTyping, setIsBotTyping] = useState(false)
    const scrollAreaRef = useRef<HTMLDivElement>(null);

     useEffect(() => {
        setMessages([{ role: 'model', content: t('chatbot_welcome_desc') }])
    }, [t])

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

    useEffect(() => {
        if (scrollAreaRef.current) {
            scrollAreaRef.current.scrollTo({
                top: scrollAreaRef.current.scrollHeight,
                behavior: 'smooth'
            });
        }
    }, [messages]);

    const handleGetPlan = async () => {
        if (gpaRecords.length === 0 && attendanceRecords.length === 0) {
            toast({
                variant: "destructive",
                title: t('toast_coach_no_data_title'),
                description: t('toast_coach_no_data_desc'),
            });
            return;
        }

        setIsGeneratingPlan(true);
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
            setIsGeneratingPlan(false);
        }
    }

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!userInput.trim() || isBotTyping) return;

        const newMessages: ChatMessage[] = [...messages, { role: 'user', content: userInput }];
        setMessages(newMessages);
        setUserInput("");
        setIsBotTyping(true);

        try {
            const result = await academicChatbot({
                history: newMessages,
                gpaRecords,
                attendanceRecords,
            });
            setMessages(prev => [...prev, { role: 'model', content: result.content, videoSuggestions: result.videoSuggestions }]);
        } catch (error) {
            console.error("Chatbot failed:", error);
            setMessages(prev => [...prev, { role: 'model', content: "Sorry, I'm having trouble connecting right now. Please try again later." }]);
            toast({
                variant: "destructive",
                title: "Chatbot Error",
                description: "Failed to get a response from the AI.",
            });
        } finally {
            setIsBotTyping(false);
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
            </Card>

            <Tabs defaultValue="plan" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="plan">{t('ai_plan')}</TabsTrigger>
                    <TabsTrigger value="chatbot">{t('ai_chatbot')}</TabsTrigger>
                </TabsList>
                <TabsContent value="plan" className="mt-6">
                    <Card>
                        <CardHeader>
                             <CardTitle>{t('get_my_plan')}</CardTitle>
                             <CardDescription>Generate a personalized plan based on your academic data.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Button onClick={handleGetPlan} disabled={isGeneratingPlan || dataLoading} size="lg">
                                {isGeneratingPlan ? (
                                    <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> {t('generating_plan')}</>
                                ) : (
                                    <><Sparkles className="mr-2 h-5 w-5" /> {t('get_my_plan')}</>
                                )}
                            </Button>
                        </CardContent>
                    </Card>

                    {isGeneratingPlan && (
                        <div className="mt-6 max-w-2xl mx-auto">
                            <PlanSkeleton />
                        </div>
                    )}

                    {plan && (
                        <div className="mt-6 max-w-2xl mx-auto space-y-8">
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
                </TabsContent>
                <TabsContent value="chatbot" className="mt-6">
                     <Card>
                        <CardHeader>
                           <CardTitle>{t('chatbot')}</CardTitle>
                           <CardDescription>{t('chatbot_description')}</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="h-[60vh] flex flex-col border rounded-lg">
                                <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
                                    <div className="space-y-4">
                                        {messages.map((message, index) => (
                                            <div key={index} className={cn("flex items-end gap-2", message.role === 'user' ? 'justify-end' : 'justify-start')}>
                                                {message.role === 'model' && (
                                                    <Avatar className="h-8 w-8 flex-shrink-0 self-start">
                                                        <AvatarFallback><Bot className="w-5 h-5" /></AvatarFallback>
                                                    </Avatar>
                                                )}
                                                <div className={cn("max-w-[75%] rounded-lg px-4 py-2", message.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted')}>
                                                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                                                    {message.videoSuggestions && message.videoSuggestions.length > 0 && (
                                                        <div className="mt-4">
                                                            <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                                                                <Youtube className="w-5 h-5 text-red-500" />
                                                                {t('video_suggestions')}
                                                            </h4>
                                                            <ul className="space-y-1 list-disc list-inside text-sm text-muted-foreground">
                                                                {message.videoSuggestions.map((suggestion, i) => (
                                                                    <li key={i}>{suggestion}</li>
                                                                ))}
                                                            </ul>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                        {isBotTyping && (
                                            <div className="flex items-end gap-2 justify-start">
                                                <Avatar className="h-8 w-8">
                                                    <AvatarFallback><Bot className="w-5 h-5" /></AvatarFallback>
                                                </Avatar>
                                                <div className="max-w-md rounded-lg px-4 py-2 bg-muted flex items-center justify-center">
                                                     <div className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]"></div>
                                                     <div className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:-0.15s] mx-1"></div>
                                                     <div className="w-2 h-2 rounded-full bg-primary animate-bounce"></div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </ScrollArea>
                                <form onSubmit={handleSendMessage} className="p-4 border-t flex items-center gap-2">
                                    <Textarea
                                        value={userInput}
                                        onChange={(e) => setUserInput(e.target.value)}
                                        placeholder={t('chatbot_placeholder')}
                                        className="flex-1 resize-none"
                                        rows={1}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && !e.shiftKey) {
                                                e.preventDefault();
                                                handleSendMessage(e as any);
                                            }
                                        }}
                                        disabled={isBotTyping || dataLoading}
                                    />
                                    <Button type="submit" size="icon" disabled={isBotTyping || dataLoading || !userInput.trim()}>
                                        <Send className="w-5 h-5" />
                                    </Button>
                                </form>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    )
}
