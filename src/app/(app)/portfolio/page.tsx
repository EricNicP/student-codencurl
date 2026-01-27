"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/hooks/use-toast"
import { db } from "@/lib/firebase"
import { UserProfile, ActivityEvent, Gpa, GeneratedPortfolio } from "@/lib/types"
import { onValue, ref, set, query, orderByChild, equalTo } from "firebase/database"
import { Loader2, Download, FileText } from "lucide-react"
import { useLanguage } from "@/contexts/LanguageContext"
import { Skeleton } from "@/components/ui/skeleton"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { FormDescription } from "@/components/ui/form"

const formSchema = z.object({
  skills: z.string().min(5, { message: "Please list at least one skill." }),
  competitions: z.string().min(10, { message: "Please describe your competition participation." }),
  internships: z.string().min(10, { message: "Please describe your internship experience." }),
})

const generateSimplePortfolioHtml = (data: {
  profile: UserProfile;
  activities: ActivityEvent[];
  gpaRecords: Gpa[];
  skills: string;
  competitions: string;
  internships: string;
}) => {
  const { profile, activities, gpaRecords, skills, competitions, internships } = data;

  const skillsList = skills.split(',').map(s => s.trim()).filter(Boolean);
  const overallGpa = gpaRecords.length > 0
    ? (gpaRecords.reduce((acc, r) => acc + r.gpa, 0) / gpaRecords.length).toFixed(2)
    : 'N/A';

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Portfolio - ${profile.fullName}</title>
      <script src="https://cdn.tailwindcss.com"></script>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&display=swap');
        body { font-family: 'Inter', sans-serif; }
      </style>
    </head>
    <body class="bg-gray-100 text-gray-800">
      <div class="container mx-auto p-8 max-w-4xl bg-white rounded-lg shadow-lg my-8">
        
        <header class="text-center border-b pb-6 mb-8">
          <h1 class="text-5xl font-bold text-gray-900">${profile.fullName}</h1>
          <p class="text-lg text-gray-600 mt-2">${profile.email} | ${profile.phone}</p>
        </header>

        <section class="mb-8">
          <h2 class="text-3xl font-bold border-b-2 border-blue-500 pb-2 mb-4 text-blue-700">About Me</h2>
          <p class="text-gray-700 leading-relaxed">
            I am a passionate and dedicated student with interests in ${profile.interests.join(', ')}. I am always looking for new challenges and opportunities to grow my skills and knowledge.
          </p>
        </section>

        <section class="mb-8">
          <h2 class="text-3xl font-bold border-b-2 border-blue-500 pb-2 mb-4 text-blue-700">Skills</h2>
          <div class="flex flex-wrap gap-2">
            ${skillsList.map(skill => `<span class="bg-blue-100 text-blue-800 text-sm font-medium px-3 py-1 rounded-full">${skill}</span>`).join('')}
          </div>
        </section>

        <section class="mb-8">
          <h2 class="text-3xl font-bold border-b-2 border-blue-500 pb-2 mb-4 text-blue-700">Academic Achievements</h2>
          <p class="text-lg mb-4"><strong>Overall GPA:</strong> ${overallGpa}</p>
          <h3 class="text-xl font-semibold mb-2">Key Activities & Projects</h3>
          <div class="space-y-4">
            ${activities.filter(a => a.status === 'Verified').slice(0, 3).map(activity => `
              <div class="p-4 border rounded-md bg-gray-50">
                <h4 class="font-bold">${activity.title} <span class="text-sm font-normal text-gray-500">- ${activity.type}</span></h4>
                <p class="text-sm text-gray-600">${activity.description}</p>
              </div>
            `).join('') || '<p class="text-gray-600">No verified activities to display.</p>'}
          </div>
        </section>

        <section class="mb-8">
          <h2 class="text-3xl font-bold border-b-2 border-blue-500 pb-2 mb-4 text-blue-700">Competitions</h2>
          <p class="text-gray-700 whitespace-pre-wrap">${competitions}</p>
        </section>

        <section>
          <h2 class="text-3xl font-bold border-b-2 border-blue-500 pb-2 mb-4 text-blue-700">Internships</h2>
          <p class="text-gray-700 whitespace-pre-wrap">${internships}</p>
        </section>

        <footer class="text-center text-sm text-gray-500 pt-8 mt-8 border-t">
          <p>Portfolio generated on ${new Date().toLocaleDateString()} | © ${new Date().getFullYear()} ${profile.fullName}</p>
        </footer>

      </div>
    </body>
    </html>
  `;
};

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
    const [savedPortfolio, setSavedPortfolio] = useState<GeneratedPortfolio | null>(null);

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
            activities: query(ref(db, 'participated_events'), orderByChild('uid'), equalTo(user.uid)),
            gpa: ref(db, `users/${user.uid}/gpa`),
            portfolio: ref(db, `portfolios/${user.uid}`),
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
            onValue(refs.portfolio, (snapshot) => { 
                const portfolioData = snapshot.val();
                if (portfolioData) {
                    setSavedPortfolio(portfolioData);
                    setPortfolioHtml(portfolioData.portfolioHtml);
                }
                checkAllLoaded();
            }, checkAllLoaded),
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
            const htmlContent = generateSimplePortfolioHtml({
                profile,
                activities,
                gpaRecords,
                skills: values.skills,
                competitions: values.competitions,
                internships: values.internships,
            });

            const newPortfolio: GeneratedPortfolio = {
                uid: user.uid,
                studentName: profile.fullName,
                portfolioHtml: htmlContent,
                createdAt: new Date().toISOString(),
            };
            
            setPortfolioHtml(htmlContent);
            setSavedPortfolio(newPortfolio);
            
            // Save to Realtime Database
            const portfolioRef = ref(db, `portfolios/${user.uid}`);
            await set(portfolioRef, newPortfolio);

            toast({
                title: t('toast_portfolio_gen_success_title'),
                description: t('toast_portfolio_gen_success_desc'),
            })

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
            {!savedPortfolio && (
                <Card className="border-2 border-blue-500 bg-blue-100 dark:bg-blue-900/50">
                    <CardHeader>
                        <CardTitle className="text-2xl font-headline flex items-center gap-3">
                            <FileText className="w-8 h-8 text-primary" />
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
                                            <FileText className="mr-2 h-5 w-5" />
                                            {t('generate_portfolio')}
                                        </>
                                    )}
                                </Button>
                            </form>
                        </Form>
                        )}
                    </CardContent>
                </Card>
            )}

            {isGenerating && !savedPortfolio && (
                 <Card className="border-2 border-blue-500 bg-blue-100 dark:bg-blue-900/50">
                    <CardHeader>
                        <Skeleton className="h-8 w-1/3" />
                    </CardHeader>
                    <CardContent>
                        <Skeleton className="h-64 w-full" />
                    </CardContent>
                 </Card>
            )}

            {portfolioHtml && (
                <Card className="border-2 border-blue-500 bg-blue-100 dark:bg-blue-900/50">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>{savedPortfolio ? t('your_portfolio') : t('your_generated_portfolio')}</CardTitle>
                            <CardDescription>{savedPortfolio ? t('your_portfolio_desc') : t('your_generated_portfolio_desc')}</CardDescription>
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
