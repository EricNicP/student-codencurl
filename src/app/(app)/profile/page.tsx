"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
import { UserProfile } from "@/lib/types"
import { zodResolver } from "@hookform/resolvers/zod"
import { onValue, ref, update } from "firebase/database"
import { AtSign, Edit, Phone, Sparkles } from "lucide-react"
import React, { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import * as z from "zod"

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
})

export default function ProfilePage() {
  const { user } = useAuth()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const { toast } = useToast()

  const form = useForm<z.infer<typeof profileFormSchema>>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      fullName: "",
      phone: "",
      interests: "",
    },
  })

  useEffect(() => {
    if (!user) return

    const profileRef = ref(db, `users/${user.uid}`)
    const unsubscribe = onValue(profileRef, (snapshot) => {
      if (snapshot.exists()) {
        const profileData = snapshot.val() as UserProfile
        setProfile(profileData)
        form.reset({
          fullName: profileData.fullName || "",
          phone: profileData.phone || "",
          interests: profileData.interests?.join(", ") || "",
        })
      }
      setLoading(false)
    })

    return () => unsubscribe()
  }, [user, form])

  async function onSubmit(values: z.infer<typeof profileFormSchema>) {
    if (!user) {
      toast({
        variant: "destructive",
        title: "Not Authenticated",
        description: "You must be logged in to update your profile.",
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
      })

      toast({
        title: "Success",
        description: "Your profile has been updated.",
      })
      setIsEditDialogOpen(false)
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Update Failed",
        description: error.message || "An unexpected error occurred.",
      })
    }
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
          <CardTitle>Profile Not Found</CardTitle>
          <p className="mt-2 text-muted-foreground">
            We couldn't find your profile data.
          </p>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto">
      <Card>
        <CardHeader className="relative items-center space-y-4 text-center">
          <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
            <DialogTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="absolute right-4 top-4"
              >
                <Edit className="h-4 w-4" />
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Edit Profile</DialogTitle>
                <DialogDescription>
                  Make changes to your profile here. Click save when you're done.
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
                        <FormLabel>Full Name</FormLabel>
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
                        <FormLabel>Phone Number</FormLabel>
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
                    name="interests"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Interests</FormLabel>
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
                        ? "Saving..."
                        : "Save Changes"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>

          <Avatar className="h-24 w-24 border-2 text-3xl">
            <AvatarImage src={user?.photoURL ?? undefined} />
            <AvatarFallback>{getInitials(profile.fullName)}</AvatarFallback>
          </Avatar>
          <CardTitle className="text-2xl font-headline">
            {profile.fullName}
          </CardTitle>
        </CardHeader>
        <CardContent className="mt-4 space-y-6">
          <div>
            <h3 className="flex items-center text-sm font-semibold text-muted-foreground">
              <AtSign className="mr-2 h-4 w-4" /> Email Address
            </h3>
            <p className="text-lg">{profile.email}</p>
          </div>
          <div>
            <h3 className="flex items-center text-sm font-semibold text-muted-foreground">
              <Phone className="mr-2 h-4 w-4" /> Phone Number
            </h3>
            <p className="text-lg">{profile.phone}</p>
          </div>
          <div>
            <h3 className="flex items-center text-sm font-semibold text-muted-foreground">
              <Sparkles className="mr-2 h-4 w-4" /> Interests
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
    </div>
  )
}
