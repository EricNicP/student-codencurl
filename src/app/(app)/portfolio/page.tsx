
"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/hooks/use-toast"
import { db } from "@/lib/firebase"
import { UserProfile, ActivityEvent, Gpa } from "@/lib/types"
import { onValue, ref, set } from "firebase/database"
import { Loader2, Sparkles, Download } from "lucide-react"
import { useLanguage } from "@/contexts/LanguageContext"
import { generatePortfolio } from "@/ai/flows/portfolio-generator-flow"
import { Skeleton } from "@/components/ui/skeleton"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"

const formSchema = z.object({
  skills: z.string().min(5, { message: "Please list at least one skill." }),
  competitions: z.string().min(10, { message: "Please describe your competition participation." }),
  internships: z.string().min(10, { message: "Please describe your internship experience." }),
})

export default function PortfolioPage() {
    const { user } = useAuth()
    const { t } = useLanguage()
    const { toast } = useToast()

    const [profile, setProfile] = useState<UserProfile | null>(null)
    const [activities, setActivities] = useState<ActivityEvent[]>([])
    const [gpaRecords, setGpaRecords] = useState<Gpa[]>([])
    const [dataLoading, setDataLoading] = useState(true)
    
    const [portfolioHtml, setPortfolioHtml] = useState<string>("")
    const [isGenerating, setIsGenerating] = useState(false)

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            skills: "",
            competitions: "",
            internships: "",
        },
    });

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
            onValue(refs.activities, (snapshot) => { setActivities(snapshot.val() ? Object.values(snapshot.val()) : []); checkAllLoaded(); }, checkAllLoaded),
            onValue(refs.gpa, (snapshot) => { setGpaRecords(snapshot.val() ? Object.values(snapshot.val()) : []); checkAllLoaded(); }, checkAllLoaded),
        ];

        return () => unsubs.forEach(unsub => unsub());
    }, [user])

    const onSubmit = async (values: z.infer<typeof formSchema>) => {
        if (!profile || !user || dataLoading) {
            toast({
                variant: "destructive",
                title: t('toast_error_title'),
                description: t('toast_portfolio_data_error_desc'),
            });
            return;
        }

        setIsGenerating(true);
        setPortfolioHtml("");
        try {
            const result = await generatePortfolio({
                profile,
                activities,
                gpaRecords,
                skills: values.skills,
                competitions: values.competitions,
                internships: values.internships,
            });
            
            setPortfolioHtml(result.portfolioHtml);
            
            // Save to Realtime Database
            const portfolioRef = ref(db, `portfolios/${user.uid}`);
            await set(portfolioRef, {
                uid: user.uid,
                studentName: profile.fullName,
                portfolioHtml: result.portfolioHtml,
                createdAt: new Date().toISOString(),
            });

            toast({
                title: t('toast_portfolio_gen_success_title'),
                description: t('toast_portfolio_gen_success_desc'),
            })

        } catch (error) {
            console.error("Portfolio generation failed:", error);
            toast({
                variant: "destructive",
                title: t('toast_portfolio_gen_failed_title'),
                description: t('toast_portfolio_gen_failed_desc'),
            });
        } finally {
            setIsGenerating(false);
        }
    }

    const handleDownload = () => {
        if (!portfolioHtml) return;
        const blob = new Blob([portfolioHtml], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Portfolio-${profile?.fullName.replace(' ', '_') || user?.uid}.html`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    return (
        <div className="container mx-auto space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle className="text-2xl font-headline flex items-center gap-3">
                        <Sparkles className="w-8 h-8 text-primary" />
                        {t('portfolio_generator')}
                    </CardTitle>
                    <CardDescription>{t('portfolio_generator_desc')}</CardDescription>
                </CardHeader>
                <CardContent>
                    {dataLoading ? <Skeleton className="h-40 w-full" /> : (
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                            <div className="p-4 border rounded-md bg-muted/50">
                                <FormLabel>{t('full_name')}</FormLabel>
                                <p className="text-lg font-semibold">{profile?.fullName}</p>
                            </div>

                            <FormField
                                control={form.control}
                                name="skills"
                                render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('skills')}</FormLabel>
                                    <FormControl>
                                    <Textarea placeholder={t('skills_placeholder')} {...field} />
                                    </FormControl>
                                    <FormDescription>{t('skills_desc')}</FormDescription>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />

                             <FormField
                                control={form.control}
                                name="competitions"
                                render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('competitions_participated')}</FormLabel>
                                    <FormControl>
                                    <Textarea placeholder={t('competitions_placeholder')} {...field} />
                                    </FormControl>
                                    <FormDescription>{t('competitions_desc')}</FormDescription>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />

                             <FormField
                                control={form.control}
                                name="internships"
                                render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('internships')}</FormLabel>
                                    <FormControl>
                                    <Textarea placeholder={t('internships_placeholder')} {...field} />
                                    </FormControl>
                                     <FormDescription>{t('internships_desc')}</FormDescription>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />
                            
                            <Button type="submit" disabled={isGenerating || dataLoading} size="lg">
                                {isGenerating ? (
                                    <>
                                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                        {t('generating_portfolio')}
                                    </>
                                ) : (
                                    <>
                                        <Sparkles className="mr-2 h-5 w-5" />
                                        {t('generate_portfolio')}
                                    </>
                                )}
                            </Button>
                        </form>
                    </Form>
                    )}
                </CardContent>
            </Card>

            {isGenerating && (
                 <Card>
                    <CardHeader>
                        <Skeleton className="h-8 w-1/3" />
                    </CardHeader>
                    <CardContent>
                        <Skeleton className="h-64 w-full" />
                    </CardContent>
                 </Card>
            )}

            {portfolioHtml && (
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>{t('your_generated_portfolio')}</CardTitle>
                            <CardDescription>{t('your_generated_portfolio_desc')}</CardDescription>
                        </div>
                        <Button onClick={handleDownload} variant="outline">
                            <Download className="mr-2 h-4 w-4" />
                            {t('download_portfolio')}
                        </Button>
                    </CardHeader>
                    <CardContent>
                        <div className="border rounded-md aspect-[8.5/11] w-full">
                           <iframe srcDoc={portfolioHtml} className="w-full h-full" title="Generated Portfolio" />
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    )
}
