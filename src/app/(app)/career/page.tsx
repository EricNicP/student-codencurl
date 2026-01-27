
"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/hooks/use-toast"
import { db } from "@/lib/firebase"
import { UserProfile, ActivityEvent, Gpa, CareerSuggestion, ChatMessage } from "@/lib/types"
import { onValue, ref, query, orderByChild, equalTo } from "firebase/database"
import { Loader2, Sparkles, Compass, Lightbulb, CheckCircle, Mic, Send, Bot, Volume2 } from "lucide-react"
import { useLanguage } from "@/contexts/LanguageContext"
import { careerRecommender } from "@/ai/flows/career-recommender-flow"
import { careerChatbot } from "@/ai/flows/career-chatbot-flow"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"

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
    
    // Suggestions state
    const [suggestions, setSuggestions] = useState<CareerSuggestion[]>([])
    const [isGeneratingSuggestions, setIsGeneratingSuggestions] = useState(false)

    // Chatbot state
    const [messages, setMessages] = useState<ChatMessage[]>([])
    const [userInput, setUserInput] = useState("")
    const [isBotTyping, setIsBotTyping] = useState(false)
    const [isListening, setIsListening] = useState(false);
    const recognitionRef = useRef<any>(null);
    const scrollAreaRef = useRef<HTMLDivElement>(null);
    const [currentlyPlaying, setCurrentlyPlaying] = useState<string | null>(null);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        setMessages([{ role: 'model', content: "I'm Career Bot! Ask me anything about career paths, skills, or job searching." }])
    }, [])

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (SpeechRecognition) {
                const recognition = new SpeechRecognition();
                recognition.continuous = false;
                recognition.interimResults = false;
                recognition.lang = 'en-US';

                recognition.onstart = () => setIsListening(true);
                recognition.onend = () => setIsListening(false);
                recognition.onerror = (event: any) => {
                    console.error('Speech recognition error:', event.error);
                    toast({ variant: 'destructive', title: 'Voice Error', description: `Speech recognition error: ${event.error}` });
                    setIsListening(false);
                };
                recognition.onresult = (event: any) => {
                    const transcript = event.results[0][0].transcript;
                    setUserInput(transcript);
                };
                recognitionRef.current = recognition;
            } else {
                 toast({ variant: 'destructive', title: 'Not Supported', description: 'Your browser does not support voice recognition.' });
            }
        }
    }, [toast]);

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

        const unsubs = [
            onValue(refs.profile, (snapshot) => { setProfile(snapshot.val()); checkAllLoaded(); }, checkAllLoaded),
            onValue(userActivitiesQuery, (snapshot) => { setActivities(snapshot.val() ? Object.values(snapshot.val()) : []); checkAllLoaded(); }, checkAllLoaded),
            onValue(refs.gpa, (snapshot) => { setGpaRecords(snapshot.val() ? Object.values(snapshot.val()) : []); checkAllLoaded(); }, checkAllLoaded),
        ]
        
        return () => unsubs.forEach(unsub => unsub());
    }, [user])

    useEffect(() => {
        if (scrollAreaRef.current) {
            scrollAreaRef.current.scrollTo({ top: scrollAreaRef.current.scrollHeight, behavior: 'smooth' });
        }
    }, [messages]);

    const handleGetSuggestions = async () => {
        if (!profile || dataLoading) {
            toast({
                variant: "destructive",
                title: t('toast_error_title'),
                description: t('toast_career_data_error_desc'),
            });
            return;
        }

        setIsGeneratingSuggestions(true);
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
            setIsGeneratingSuggestions(false);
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
            const result = await careerChatbot({
                history: newMessages,
                profile,
                activities,
                gpaRecords,
            });
            const botMessage: ChatMessage = { role: 'model', content: result.content, audio: result.audio };
            setMessages(prev => [...prev, botMessage]);

            if (result.audio) {
                setCurrentlyPlaying(result.audio);
            }
        } catch (error) {
            console.error("Chatbot failed:", error);
            setMessages(prev => [...prev, { role: 'model', content: "Sorry, I'm having trouble connecting right now. Please try again later." }]);
        } finally {
            setIsBotTyping(false);
        }
    };

    const handleListen = () => {
        if (isListening) {
            recognitionRef.current?.stop();
        } else {
            recognitionRef.current?.start();
        }
    };


    return (
        <div className="container mx-auto space-y-6">
            <audio ref={audioRef} src={currentlyPlaying ?? undefined} autoPlay onEnded={() => setCurrentlyPlaying(null)} />
            <Card className="border-2 border-blue-500 bg-blue-100 dark:bg-blue-900/50">
                <CardHeader>
                    <CardTitle className="text-2xl font-headline flex items-center gap-3">
                        <Compass className="w-8 h-8 text-primary" />
                        {t('career_advisor')}
                    </CardTitle>
                    <CardDescription>{t('career_advisor_desc')}</CardDescription>
                </CardHeader>
            </Card>

            <Tabs defaultValue="suggestions" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="suggestions">{t('ai_plan')}</TabsTrigger>
                    <TabsTrigger value="chatbot">{t('ai_chatbot')}</TabsTrigger>
                </TabsList>
                <TabsContent value="suggestions" className="mt-6">
                     <Card>
                        <CardHeader>
                            <CardTitle>{t('get_career_suggestions')}</CardTitle>
                            <CardDescription>Generate personalized career paths based on your academic profile and interests.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Button onClick={handleGetSuggestions} disabled={isGeneratingSuggestions || dataLoading} size="lg">
                                {isGeneratingSuggestions ? (
                                    <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> {t('generating_suggestions')}</>
                                ) : (
                                    <><Sparkles className="mr-2 h-5 w-5" /> {t('get_career_suggestions')}</>
                                )}
                            </Button>
                        </CardContent>
                    </Card>

                    {isGeneratingSuggestions && (
                        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <SuggestionSkeleton />
                            <SuggestionSkeleton />
                            <SuggestionSkeleton />
                        </div>
                    )}

                    {suggestions.length > 0 && (
                        <div className="mt-6 space-y-8">
                            <h2 className="text-xl font-bold font-headline">{t('here_are_your_suggestions')}</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {suggestions.map((suggestion, index) => (
                                    <Card key={index} className="flex flex-col border-2 border-primary bg-card hover:shadow-lg hover:-translate-y-1 transition-transform duration-300">
                                        <CardHeader>
                                            <CardTitle className="flex items-center gap-2"><Lightbulb className="w-5 h-5 text-primary" />{suggestion.title}</CardTitle>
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
                </TabsContent>
                <TabsContent value="chatbot" className="mt-6">
                     <Card className="border-2 border-blue-500 bg-blue-100 dark:bg-blue-900/50">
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
                                                </div>
                                                {message.role === 'model' && message.audio && (
                                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setCurrentlyPlaying(message.audio!)} disabled={!!currentlyPlaying}>
                                                        <Volume2 className="w-4 h-4" />
                                                    </Button>
                                                )}
                                            </div>
                                        ))}
                                        {isBotTyping && (
                                            <div className="flex items-end gap-2 justify-start">
                                                <Avatar className="h-8 w-8"><AvatarFallback><Bot className="w-5 h-5" /></AvatarFallback></Avatar>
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
                                    <Button type="button" size="icon" onClick={handleListen} variant={isListening ? "destructive" : "outline"} disabled={isBotTyping || dataLoading}>
                                        <Mic className="w-5 h-5" />
                                    </Button>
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
