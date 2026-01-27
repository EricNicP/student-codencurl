
"use client"

import { useAuth } from "@/contexts/AuthContext"
import { db } from "@/lib/firebase"
import { Gpa } from "@/lib/types"
import { onValue, ref, push, remove } from "firebase/database"
import React, { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { GraduationCap, PlusCircle, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { useToast } from "@/hooks/use-toast"
import { useLanguage } from "@/contexts/LanguageContext"

const gpaFormSchema = z.object({
  semester: z.string().min(3, { message: "Semester name must be at least 3 characters." }),
  gpa: z.coerce
    .number({ invalid_type_error: "GPA must be a number." })
    .min(0, { message: "GPA must be at least 0." })
    .max(10, { message: "GPA cannot be greater than 10." }),
})

export default function GpaPage() {
  const { user } = useAuth()
  const { toast } = useToast();
  const { t } = useLanguage();
  const [gpaRecords, setGpaRecords] = useState<Gpa[]>([])
  const [loading, setLoading] = useState(true)
  const [overallGpa, setOverallGpa] = useState<number | null>(null)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);

  const form = useForm<z.infer<typeof gpaFormSchema>>({
    resolver: zodResolver(gpaFormSchema),
    defaultValues: {
      semester: "",
      gpa: undefined,
    },
  });

  useEffect(() => {
    if (!user?.uid) {
        setLoading(false);
        return;
    }

    const gpaRef = ref(db, `users/${user.uid}/gpa`);

    const unsubscribe = onValue(gpaRef, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        const gpaList: Gpa[] = Object.entries(data).map(([id, value]) => ({
          id,
          ...(value as Omit<Gpa, 'id'>),
        }))
        setGpaRecords(gpaList)

        if (gpaList.length > 0) {
          const totalGpa = gpaList.reduce((acc, record) => acc + record.gpa, 0)
          setOverallGpa(parseFloat((totalGpa / gpaList.length).toFixed(2)))
        } else {
          setOverallGpa(0)
        }
      } else {
        setGpaRecords([])
        setOverallGpa(0)
      }
      setLoading(false)
    }, () => setLoading(false))

    return () => unsubscribe()
  }, [user])

  async function onSubmit(values: z.infer<typeof gpaFormSchema>) {
    if (!user) {
        toast({
            variant: "destructive",
            title: t('toast_not_authenticated_title'),
            description: t('toast_gpa_add_auth_error'),
        });
        return;
    }

    try {
        const gpaRef = ref(db, `users/${user.uid}/gpa`);
        await push(gpaRef, {
            semester: values.semester,
            gpa: values.gpa,
        });

        toast({
            title: t('toast_success_title'),
            description: t('toast_gpa_add_success_desc'),
        });

        form.reset({ semester: "", gpa: undefined });
        setIsAddDialogOpen(false); // Close dialog on success
    } catch (error: any) {
        toast({
            variant: "destructive",
            title: t('toast_submission_failed_title'),
            description: error.message || t('toast_error_desc'),
        });
    }
  }

  async function handleDeleteRecord() {
    if (!user || !selectedRecordId) {
      toast({
        variant: "destructive",
        title: t('toast_error_title'),
        description: t('toast_gpa_delete_error_desc'),
      });
      return;
    }

    try {
      const recordRef = ref(db, `users/${user.uid}/gpa/${selectedRecordId}`);
      await remove(recordRef);
      toast({
        title: t('toast_gpa_delete_success_title'),
        description: t('toast_gpa_delete_success_desc'),
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: t('toast_deletion_failed_title'),
        description: error.message || t('toast_error_desc'),
      });
    } finally {
      setIsDeleteDialogOpen(false);
      setSelectedRecordId(null);
    }
  }

  const openDeleteDialog = (id: string) => {
    setSelectedRecordId(id);
    setIsDeleteDialogOpen(true);
  };


  if (loading) {
    return (
      <div className="container mx-auto">
        <Card>
          <CardHeader>
            <Skeleton className="w-1/2 h-8" />
            <Skeleton className="w-1/3 h-5 mt-2" />
          </CardHeader>
          <CardContent className="space-y-4">
             <Skeleton className="w-full h-24" />
             <Skeleton className="w-full h-16" />
             <Skeleton className="w-full h-16" />
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto">
      <Card className="border-4 border-black">
        <CardHeader className="flex flex-row items-start justify-between">
          <div>
            <CardTitle className="text-2xl font-headline flex items-center gap-2">
              <GraduationCap className="w-6 h-6" />
              {t('gpa_records')}
            </CardTitle>
            <CardDescription>{t('gpa_records_desc')}</CardDescription>
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <PlusCircle className="w-4 h-4 mr-2" />
                {t('add_new_record')}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>{t('add_new_gpa_record')}</DialogTitle>
                <DialogDescription>
                  {t('add_new_gpa_record_desc')}
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                  <FormField
                    control={form.control}
                    name="semester"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('semester')}</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Spring 2024" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="gpa"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('gpa')}</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" placeholder="e.g., 8.5" {...field} value={field.value ?? ''} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                   <DialogFooter>
                    <Button type="submit" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting ? t('saving') : t('save_record')}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent className="space-y-6">
          <Card className="bg-primary/10 border-4 border-primary">
            <CardHeader>
              <CardTitle className="text-lg text-primary">{t('overall_gpa_card_title')}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold text-primary">{overallGpa !== null ? overallGpa.toFixed(2) : 'N/A'}</p>
            </CardContent>
          </Card>
          
          <div className="border-4 border-black rounded-lg p-4">
            <h3 className="text-lg font-semibold mb-4">{t('semester_breakdown')}</h3>
            {gpaRecords.length > 0 ? (
                <div className="space-y-4">
                {gpaRecords.sort((a,b) => b.semester.localeCompare(a.semester)).map(record => (
                    <Card key={record.id} className="bg-green-100 dark:bg-green-900/50 border border-black">
                    <CardContent className="p-4 flex justify-between items-center">
                        <div>
                          <p className="font-medium">{record.semester}</p>
                          <p className="font-bold text-lg">{record.gpa.toFixed(2)}</p>
                        </div>
                        <Button variant="ghost" size="icon" onClick={() => openDeleteDialog(record.id)}>
                            <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                    </CardContent>
                    </Card>
                ))}
                </div>
            ) : (
                <p className="text-muted-foreground">{t('no_gpa_records')}</p>
            )}
          </div>
        </CardContent>
      </Card>

       <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
            <AlertDialogHeader>
            <AlertDialogTitle>{t('delete_record_confirm_title')}</AlertDialogTitle>
            <AlertDialogDescription>
                {t('delete_record_confirm_desc')}
            </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
            <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteRecord} className="bg-destructive hover:bg-destructive/90">
                {t('delete')}
            </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

    