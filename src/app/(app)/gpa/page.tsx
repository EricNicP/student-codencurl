"use client"

import { useAuth } from "@/contexts/AuthContext"
import { db } from "@/lib/firebase"
import { Gpa } from "@/lib/types"
import { onValue, ref, query, orderByChild, equalTo } from "firebase/database"
import React, { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { GraduationCap } from "lucide-react"

export default function GpaPage() {
  const { user } = useAuth()
  const [gpaRecords, setGpaRecords] = useState<Gpa[]>([])
  const [loading, setLoading] = useState(true)
  const [overallGpa, setOverallGpa] = useState<number | null>(null)

  useEffect(() => {
    if (!user?.email) {
        setLoading(false);
        return;
    }

    const gpaRef = ref(db, 'gpa')
    const userGpaQuery = query(gpaRef, orderByChild('email'), equalTo(user.email))

    const unsubscribe = onValue(userGpaQuery, (snapshot) => {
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
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-headline flex items-center gap-2">
            <GraduationCap className="w-6 h-6" />
            GPA Records
          </CardTitle>
          <CardDescription>Your overall and semester-wise GPA.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <Card className="bg-primary/10">
            <CardHeader>
              <CardTitle className="text-lg text-primary">Overall GPA</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold text-primary">{overallGpa !== null ? overallGpa.toFixed(2) : 'N/A'}</p>
            </CardContent>
          </Card>
          
          <div>
            <h3 className="text-lg font-semibold mb-4">Semester Breakdown</h3>
            {gpaRecords.length > 0 ? (
                <div className="space-y-4">
                {gpaRecords.map(record => (
                    <Card key={record.id}>
                    <CardContent className="p-4 flex justify-between items-center">
                        <p className="font-medium">{record.semester}</p>
                        <p className="text-xl font-bold">{record.gpa.toFixed(2)}</p>
                    </CardContent>
                    </Card>
                ))}
                </div>
            ) : (
                <p className="text-muted-foreground">No GPA records found.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
