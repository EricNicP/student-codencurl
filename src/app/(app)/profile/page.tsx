"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/contexts/AuthContext"
import { db } from "@/lib/firebase"
import { UserProfile } from "@/lib/types"
import { onValue, ref } from "firebase/database"
import { AtSign, Phone, Sparkles } from "lucide-react"
import React, { useEffect, useState } from "react"

export default function ProfilePage() {
  const { user } = useAuth()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return

    const profileRef = ref(db, `users/${user.uid}`)
    const unsubscribe = onValue(profileRef, (snapshot) => {
      if (snapshot.exists()) {
        setProfile(snapshot.val() as UserProfile)
      }
      setLoading(false)
    })

    return () => unsubscribe()
  }, [user])

  const getInitials = (name?: string | null) => {
    if (!name) return 'U';
    return name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase();
  };

  if (loading) {
    return (
      <div className="container mx-auto">
        <Card>
            <CardHeader className="items-center">
                <Skeleton className="w-24 h-24 rounded-full" />
                <Skeleton className="w-1/3 h-8 mt-4" />
            </CardHeader>
            <CardContent className="mt-4 space-y-6">
                <div className="space-y-2">
                    <Skeleton className="w-1/4 h-5" />
                    <Skeleton className="w-1/2 h-6" />
                </div>
                 <div className="space-y-2">
                    <Skeleton className="w-1/4 h-5" />
                    <Skeleton className="w-1/2 h-6" />
                </div>
                 <div className="space-y-2">
                    <Skeleton className="w-1/4 h-5" />
                    <div className="flex flex-wrap gap-2">
                        <Skeleton className="w-20 h-7 rounded-full" />
                        <Skeleton className="w-24 h-7 rounded-full" />
                        <Skeleton className="w-16 h-7 rounded-full" />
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
            <Card className="text-center p-8">
                <CardTitle>Profile Not Found</CardTitle>
                <p className="text-muted-foreground mt-2">We couldn't find your profile data.</p>
            </Card>
        </div>
    )
  }

  return (
    <div className="container mx-auto">
      <Card>
        <CardHeader className="items-center space-y-4 text-center">
          <Avatar className="w-24 h-24 text-3xl border-2">
            <AvatarImage src={user?.photoURL ?? undefined} />
            <AvatarFallback>{getInitials(profile.fullName)}</AvatarFallback>
          </Avatar>
          <CardTitle className="text-2xl font-headline">{profile.fullName}</CardTitle>
        </CardHeader>
        <CardContent className="mt-4 space-y-6">
          <div>
            <h3 className="flex items-center text-sm font-semibold text-muted-foreground">
                <AtSign className="w-4 h-4 mr-2"/> Email Address
            </h3>
            <p className="text-lg">{profile.email}</p>
          </div>
           <div>
            <h3 className="flex items-center text-sm font-semibold text-muted-foreground">
                <Phone className="w-4 h-4 mr-2"/> Phone Number
            </h3>
            <p className="text-lg">{profile.phone}</p>
          </div>
          <div>
            <h3 className="flex items-center text-sm font-semibold text-muted-foreground">
                <Sparkles className="w-4 h-4 mr-2"/> Interests
            </h3>
            <div className="flex flex-wrap gap-2 mt-2">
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
