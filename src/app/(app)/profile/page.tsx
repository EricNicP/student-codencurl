
"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/hooks/use-toast"
import { db } from "@/lib/firebase"
import { UserProfile, ActivityEvent, Gpa, Attendance } from "@/lib/types"
import { zodResolver } from "@hookform/resolvers/zod"
import { onValue, ref, update, query, orderByChild, equalTo } from "firebase/database"
import { AtSign, Edit, Phone, Sparkles, Copy, Loader2, GraduationCap, GitBranch } from "lucide-react"
import React, { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import * as z from "zod"
import { useLanguage } from "@/contexts/LanguageContext"
import { summarizeAchievements, AchievementSummarizerOutput } from "@/ai/flows/achievement-summarizer-flow"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

const profileFormSchema = z.object({
  fullName: z
    .string()
    .min(2, { message: "Full name must be at least 2 characters." }),
  phone: z
    .string()
    .min(10, { message: "Please enter a valid phone number." }),
  interests: z
    .string()
    .min(1, { message: "Please list at least one interest." }),
  branch: z.string({ required_error: 'Please select your branch.' }),
  semester: z.string({ required_error: 'Please select your semester.' }),
})

export default function ProfilePage() {
  const { user } = useAuth()
  const { t } = useLanguage()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [activities, setActivities] = useState<ActivityEvent[]>([])
  const [gpaRecords, setGpaRecords] = useState<Gpa[]>([])
  const [attendance, setAttendance] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const { toast } = useToast()

  const [summary, setSummary] = useState<string>("")
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSummaryDialogOpen, setIsSummaryDialogOpen] = useState(false)

  const form = useForm<z.infer<typeof profileFormSchema>>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      fullName: "",
      phone: "",
      interests: "",
      branch: "Computer",
      semester: "1",
    },
  })

  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }

    const refs = {
      profile: ref(db, `users/${user.uid}`),
      activities: ref(db, 'participated_events'),
      gpa: ref(db, `users/${user.uid}/gpa`),
      attendance: ref(db, `users/${user.uid}/attendance`),
    };

    const userActivitiesQuery = query(refs.activities, orderByChild('uid'), equalTo(user.uid));

    let loadedCount = 0;
    const totalToLoad = 4;
    const checkAllLoaded = () => {
        loadedCount++;
        if(loadedCount === totalToLoad) {
            setLoading(false);
        }
    }

    const unsubProfile = onValue(refs.profile, (snapshot) => {
      if (snapshot.exists()) {
        const profileData = snapshot.val() as UserProfile
        setProfile(profileData)
        form.reset({
          fullName: profileData.fullName || "",
          phone: profileData.phone || "",
          interests: profileData.interests?.join(", ") || "",
          branch: profileData.branch || "Computer",
          semester: String(profileData.semester) || "1",
        })
      }
      checkAllLoaded();
    }, () => checkAllLoaded());
    
    const unsubActivities = onValue(userActivitiesQuery, (snapshot) => {
      const data = snapshot.val();
      const activityList: ActivityEvent[] = data ? Object.values(data) : [];
      setActivities(activityList);
      checkAllLoaded();
    }, () => checkAllLoaded());

    const unsubGpa = onValue(refs.gpa, (snapshot) => {
      const gpaList: Gpa[] = snapshot.val() ? Object.values(snapshot.val()) : [];
      setGpaRecords(gpaList);
      checkAllLoaded();
    }, () => checkAllLoaded());

    const unsubAttendance = onValue(refs.attendance, (snapshot) => {
        const data = snapshot.val();
        if(data) {
            const attendanceList: Attendance[] = Object.values(data);
            if(attendanceList.length > 0) {
                const totalPercentage = attendanceList.reduce((acc, record) => acc + record.percentage, 0);
                const averageAttendance = Math.round(totalPercentage / attendanceList.length);
                setAttendance(averageAttendance);
            } else {
                setAttendance(0);
            }
        } else {
            setAttendance(0);
        }
        checkAllLoaded();
    }, () => checkAllLoaded());


    return () => {
      unsubProfile();
      unsubActivities();
      unsubGpa();
      unsubAttendance();
    }
  }, [user, form])

  async function onSubmit(values: z.infer<typeof profileFormSchema>) {
    if (!user) {
      toast({
        variant: "destructive",
        title: t('toast_not_authenticated_title'),
        description: t('toast_profile_update_auth_error'),
      })
      return
    }

    try {
      const interestsArray = values.interests
        .split(",")
        .map((interest) => interest.trim())
        .filter(Boolean)
      const userProfileRef = ref(db, `users/${user.uid}`)

      await update(userProfileRef, {
        fullName: values.fullName,
        phone: values.phone,
        interests: interestsArray,
        branch: values.branch,
        semester: Number(values.semester),
      })

      toast({
        title: t('toast_success_title'),
        description: t('toast_profile_update_success'),
      })
      setIsEditDialogOpen(false)
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: t('toast_update_failed_title'),
        description: error.message || t('toast_error_desc'),
      })
    }
  }

  async function handleGenerateSummary() {
    if (!profile || !user) return;
    
    setIsGenerating(true);
    try {
        const result = await summarizeAchievements({
            profile: profile,
            activities: activities,
            gpaRecords: gpaRecords,
            overallAttendance: attendance ?? 0
        });
        setSummary(result.summary);
        setIsSummaryDialogOpen(true);
    } catch (error) {
        console.error("Summary generation failed:", error);
        toast({
            variant: "destructive",
            title: t('toast_summary_gen_failed_title'),
            description: t('toast_summary_gen_failed_desc'),
        });
    } finally {
        setIsGenerating(false);
    }
  }

  const handleCopySummary = () => {
    navigator.clipboard.writeText(summary);
    toast({
        title: t('toast_summary_copied_title'),
    });
  }

  const getInitials = (name?: string | null) => {
    if (!name) return "U"
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .substring(0, 2)
      .toUpperCase()
  }

  if (loading) {
    return (
      <div className="container mx-auto">
        <Card>
          <CardHeader className="items-center">
            <Skeleton className="h-24 w-24 rounded-full" />
            <Skeleton className="mt-4 h-8 w-1/3" />
          </CardHeader>
          <CardContent className="mt-4 space-y-6">
            <div className="space-y-2">
              <Skeleton className="h-5 w-1/4" />
              <Skeleton className="h-6 w-1/2" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-5 w-1/4" />
              <Skeleton className="h-6 w-1/2" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-5 w-1/4" />
              <div className="flex flex-wrap gap-2">
                <Skeleton className="h-7 w-20 rounded-full" />
                <Skeleton className="h-7 w-24 rounded-full" />
                <Skeleton className="h-7 w-16 rounded-full" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="container mx-auto">
        <Card className="p-8 text-center">
          <CardTitle>{t('profile_not_found')}</CardTitle>
          <p className="mt-2 text-muted-foreground">
            {t('profile_not_found_desc')}
          </p>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto">
      <Card>
        <CardHeader className="relative items-center space-y-4 text-center">
          <div className="absolute top-4 right-4 flex gap-2">
            <Button
                variant="outline"
                onClick={handleGenerateSummary}
                disabled={isGenerating}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t('generating')}
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    {t('generate_ai_summary')}
                  </>
                )}
              </Button>
            <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                >
                  <Edit className="h-4 w-4" />
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>{t('edit_profile')}</DialogTitle>
                  <DialogDescription>
                    {t('edit_profile_desc')}
                  </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                  <form
                    onSubmit={form.handleSubmit(onSubmit)}
                    className="space-y-4 py-4"
                  >
                    <FormField
                      control={form.control}
                      name="fullName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('full_name')}</FormLabel>
                          <FormControl>
                            <Input placeholder="Jane Doe" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('phone_number')}</FormLabel>
                          <FormControl>
                            <Input
                              type="tel"
                              placeholder="555-123-4567"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="branch"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('branch')}</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value} suppressHydrationWarning>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder={t('select_branch_placeholder')} />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                                <SelectItem value="Computer">Computer</SelectItem>
                                <SelectItem value="Mechanical">Mechanical</SelectItem>
                                <SelectItem value="ECE">ECE</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                     <FormField
                      control={form.control}
                      name="semester"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('semester')}</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value} suppressHydrationWarning>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder={t('select_semester_placeholder')} />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {Array.from({ length: 8 }, (_, i) => i + 1).map((sem) => (
                                  <SelectItem key={sem} value={String(sem)}>{sem}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="interests"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('interests')}</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Data Science, Photography"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <DialogFooter>
                      <Button
                        type="submit"
                        disabled={form.formState.isSubmitting}
                      >
                        {form.formState.isSubmitting
                          ? t('saving')
                          : t('save_changes')}
                      </Button>
                    </DialogFooter>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>

          <Avatar className="h-24 w-24 border-2 text-3xl">
            <AvatarImage src={user?.photoURL ?? undefined} />
            <AvatarFallback>{getInitials(profile.fullName)}</AvatarFallback>
          </Avatar>
          <CardTitle className="text-2xl font-headline">
            {profile.fullName}
          </CardTitle>
          <CardDescription>{profile.email}</CardDescription>
        </CardHeader>
        <CardContent className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          
          <div>
            <h3 className="flex items-center text-sm font-semibold text-muted-foreground">
              <Phone className="mr-2 h-4 w-4" /> {t('phone_number')}
            </h3>
            <p className="text-lg">{profile.phone}</p>
          </div>
          <div>
            <h3 className="flex items-center text-sm font-semibold text-muted-foreground">
              <GitBranch className="mr-2 h-4 w-4" /> {t('branch')}
            </h3>
            <p className="text-lg">{profile.branch}</p>
          </div>
          <div>
            <h3 className="flex items-center text-sm font-semibold text-muted-foreground">
              <GraduationCap className="mr-2 h-4 w-4" /> {t('current_semester')}
            </h3>
            <p className="text-lg">{profile.semester}</p>
          </div>
          <div className="lg:col-span-3">
            <h3 className="flex items-center text-sm font-semibold text-muted-foreground">
              <Sparkles className="mr-2 h-4 w-4" /> {t('interests')}
            </h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {profile.interests.map((interest, index) => (
                <Badge key={index} variant="secondary" className="text-sm">
                  {interest}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={isSummaryDialogOpen} onOpenChange={setIsSummaryDialogOpen}>
          <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                      <Sparkles className="text-primary" />
                      {t('ai_generated_summary')}
                  </DialogTitle>
                  <DialogDescription>
                     {t('ai_generated_summary_desc')}
                  </DialogDescription>
              </DialogHeader>
              <div className="py-4 space-y-4">
                  <Textarea
                      readOnly
                      value={summary}
                      className="w-full h-48 resize-none bg-secondary/50"
                  />
              </div>
              <DialogFooter>
                  <Button onClick={handleCopySummary}>
                      <Copy className="mr-2 h-4 w-4" />
                      {t('copy_summary')}
                  </Button>
              </DialogFooter>
          </DialogContent>
      </Dialog>
    </div>
  )
}
