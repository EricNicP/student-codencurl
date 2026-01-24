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
import { push, ref as databaseRef } from "firebase/database"
import { ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import * as z from "zod"

const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15MB
const ACCEPTED_FILE_TYPES = ["image/jpeg", "image/png", "application/pdf"];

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
  certificate: z.any()
    .refine((files) => files?.length === 1, "Certificate proof is required.")
    .refine((files) => files?.[0]?.size <= MAX_FILE_SIZE, `Max file size is 15MB.`)
    .refine(
      (files) => ACCEPTED_FILE_TYPES.includes(files?.[0]?.type),
      "Only .jpg, .png, and .pdf files are accepted."
    ),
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

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!user) {
      toast({
        variant: "destructive",
        title: "Not Authenticated",
        description: "You must be logged in to submit an activity.",
      })
      return
    }

    try {
      let certificateUrl: string | undefined = undefined;
      const certificateFile = values.certificate?.[0];

      if (certificateFile) {
        const filePath = `certificates/${user.uid}/${Date.now()}-${certificateFile.name}`;
        const fileRef = storageRef(storage, filePath);
        const uploadResult = await uploadBytes(fileRef, certificateFile);
        certificateUrl = await getDownloadURL(uploadResult.ref);
      }

      const activitiesRef = databaseRef(db, "participated_events");
      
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

      await push(activitiesRef, dataToPush);

      toast({
        title: "Activity Submitted",
        description: "Your activity has been submitted for verification.",
      })
      router.push("/dashboard")
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Submission Failed",
        description: error.message || "An unexpected error occurred.",
      })
    }
  }

  return (
    <div className="container mx-auto">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-headline">Submit a New Activity</CardTitle>
          <CardDescription>Fill out the form below to add a new activity for verification.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Activity Title</FormLabel>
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
                      <FormLabel>Activity Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {activityTypes.map((type) => (
                            <SelectItem key={type} value={type}>{type}</SelectItem>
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
                      <FormLabel className="mb-1.5">Date of Activity</FormLabel>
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
                    <FormLabel>Description</FormLabel>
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
                    <FormLabel>Event Location</FormLabel>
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
                            Organized by College
                          </FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-3 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="outside" />
                          </FormControl>
                          <FormLabel className="font-normal">
                            Outside Event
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
                        <FormLabel>Institution Name</FormLabel>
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
                        <FormLabel>Place / Address</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., 123 Main St, Anytown, USA" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}

              <FormField
                control={form.control}
                name="certificate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Certificate Proof</FormLabel>
                    <FormControl>
                      <Input
                        type="file"
                        accept=".pdf, image/png, image/jpeg"
                        onChange={(e) => field.onChange(e.target.files)}
                      />
                    </FormControl>
                    <FormDescription>
                      Upload a PDF, PNG, or JPG file. Max size: 15MB.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end">
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? "Submitting..." : "Submit for Verification"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  )
}
