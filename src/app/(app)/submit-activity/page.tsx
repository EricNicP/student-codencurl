"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { DatePicker } from "@/components/ui/date-picker"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/hooks/use-toast"
import { db, storage } from "@/lib/firebase"
import { zodResolver } from "@hookform/resolvers/zod"
import { format } from "date-fns"
import { push, ref as databaseRef, set } from "firebase/database"
import { getDownloadURL, ref as storageRef, uploadBytesResumable } from "firebase/storage"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import * as z from "zod"
import { useLanguage } from "@/contexts/LanguageContext"
import { useState } from "react"
import { Progress } from "@/components/ui/progress"

const formSchema = z.object({
  title: z.string().min(3, { message: "Title must be at least 3 characters." }),
  type: z.string({ required_error: "Please select an activity type." }),
  date: z.date({ required_error: "A date for the activity is required." }),
  description: z.string().min(10, { message: "Description must be at least 10 characters." }),
  locationType: z.enum(["college", "outside"], {
    required_error: "You need to select a location type.",
  }),
  institutionName: z.string().optional(),
  place: z.string().optional(),
}).superRefine((data, ctx) => {
    if (data.locationType === "outside") {
      if (!data.institutionName || data.institutionName.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Institution name is required for an outside event.",
          path: ["institutionName"],
        });
      }
      if (!data.place || data.place.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Place/Address is required for an outside event.",
          path: ["place"],
        });
      }
    }
  }
);


const activityTypes = [
    "Conferences and workshops",
    "Certifications",
    "Club Activities",
    "Competitions",
    "Leadership Roles",
    "Community Service",
];

export default function SubmitActivityPage() {
  const { user } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const { t } = useLanguage();

  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      institutionName: "",
      place: "",
    },
  })

  const locationType = form.watch("locationType");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (selectedFile.size > 15 * 1024 * 1024) { // 15MB limit
        toast({
          variant: "destructive",
          title: "File too large",
          description: "Please upload a file smaller than 15MB.",
        });
        e.target.value = ''; // Reset file input
        return;
      }
      setFile(selectedFile);
    }
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!user) {
      toast({
        variant: "destructive",
        title: t('toast_not_authenticated_title'),
        description: t('toast_submit_activity_auth_error'),
      })
      return
    }

    try {
      const newActivityKey = push(databaseRef(db, "participated_events")).key;
      if (!newActivityKey) {
        throw new Error("Failed to generate a new key for the activity.");
      }

      let certificateUrl = "";
      
      if (file) {
        setIsUploading(true);
        setUploadProgress(0);
        
        const filePath = `certificates/${user.uid}/${newActivityKey}/${file.name}`;
        const fileStorageRef = storageRef(storage, filePath);
        const uploadTask = uploadBytesResumable(fileStorageRef, file);

        certificateUrl = await new Promise<string>((resolve, reject) => {
          uploadTask.on(
            "state_changed",
            (snapshot) => {
              const progress = snapshot.totalBytes > 0 
                ? (snapshot.bytesTransferred / snapshot.totalBytes) * 100
                : 0;
              setUploadProgress(progress);
            },
            (error) => {
              console.error("Upload failed:", error);
              reject(error);
            },
            async () => {
              try {
                const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                resolve(downloadURL);
              } catch (error) {
                reject(error);
              }
            }
          );
        });
      }
      
      const dataToPush: any = {
        uid: user.uid,
        title: values.title,
        type: values.type,
        date: format(values.date, "yyyy-MM-dd"),
        description: values.description,
        status: "Not-Verified",
        locationType: values.locationType,
      };

      if (values.locationType === 'outside') {
        dataToPush.institutionName = values.institutionName;
        dataToPush.place = values.place;
      }

      if (certificateUrl) {
          dataToPush.certificateUrl = certificateUrl;
      }

      await set(databaseRef(db, `participated_events/${newActivityKey}`), dataToPush);

      toast({
        title: t('toast_activity_submitted_title'),
        description: t('toast_activity_submitted_desc'),
      })
      router.push("/activities")
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: t('toast_submission_failed_title'),
        description: error.message || t('toast_error_desc'),
      })
    } finally {
        setIsUploading(false);
    }
  }

  return (
    <div className="container mx-auto">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-headline">{t('submit_new_activity')}</CardTitle>
          <CardDescription>{t('submit_new_activity_desc')}</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('activity_title')}</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Advanced React Workshop" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('activity_type')}</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={t('select_activity_type_placeholder')} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {activityTypes.map((type) => (
                            <SelectItem key={type} value={type}>{t(type.toLowerCase().replace(/ /g, '_'))}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel className="mb-1.5">{t('date_of_activity')}</FormLabel>
                      <FormControl>
                        <DatePicker date={field.value} setDate={field.onChange} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('description')}</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="A brief description of the activity, what you learned, and your role."
                        className="resize-none"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="locationType"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel>{t('event_location')}</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        className="flex flex-col space-y-2"
                      >
                        <FormItem className="flex items-center space-x-3 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="college" />
                          </FormControl>
                          <FormLabel className="font-normal">
                            {t('organized_by_college')}
                          </FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-3 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="outside" />
                          </FormControl>
                          <FormLabel className="font-normal">
                            {t('outside_event')}
                          </FormLabel>
                        </FormItem>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {locationType === "outside" && (
                <div className="space-y-6">
                  <FormField
                    control={form.control}
                    name="institutionName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('institution_name')}</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Google" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="place"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('place_address')}</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., 123 Main St, Anytown, USA" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}

              <FormItem>
                <FormLabel>{t('certificate_proof')}</FormLabel>
                <FormControl>
                    <Input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={handleFileChange} disabled={isUploading || form.formState.isSubmitting} />
                </FormControl>
                <FormDescription>{t('certificate_proof_desc')}</FormDescription>
                {isUploading && (
                    <div className="space-y-1">
                        <p className="text-sm text-muted-foreground">Uploading: {Math.round(uploadProgress)}%</p>
                        <Progress value={uploadProgress} className="w-full" />
                    </div>
                )}
                <FormMessage />
              </FormItem>

              <div className="flex justify-end">
                <Button type="submit" disabled={isUploading || form.formState.isSubmitting}>
                  {isUploading ? "Uploading..." : form.formState.isSubmitting ? t('submitting') : t('submit_for_verification')}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  )
}
