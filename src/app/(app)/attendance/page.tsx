"use client"

import { useAuth } from "@/contexts/AuthContext"
import { db } from "@/lib/firebase"
import { Attendance } from "@/lib/types"
import { onValue, ref, query, orderByChild, equalTo } from "firebase/database"
import React, { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ClipboardCheck } from "lucide-react"
import { Progress } from "@/components/ui/progress"

export default function AttendancePage() {
  const { user } = useAuth()
  const [attendanceRecords, setAttendanceRecords] = useState<Attendance[]>([])
  const [loading, setLoading] = useState(true)
  const [overallAttendance, setOverallAttendance] = useState<number | null>(null)

  useEffect(() => {
    if (!user?.email) return

    const attendanceRef = ref(db, 'attendance')
    const userAttendanceQuery = query(attendanceRef, orderByChild('email'), equalTo(user.email))

    const unsubscribe = onValue(userAttendanceQuery, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        const attendanceList: Attendance[] = Object.entries(data).map(([id, value]) => ({
          id,
          ...(value as Omit<Attendance, 'id'>),
        }))
        setAttendanceRecords(attendanceList)

        if (attendanceList.length > 0) {
            // Assuming the DB stores the overall percentage directly for simplicity
            // If not, we would calculate it from 'present' and 'total' across all records
            const overallRecord = attendanceList.find(r => r.percentage); // Find a record that has the percentage
            if(overallRecord) {
              setOverallAttendance(overallRecord.percentage);
            }
        } else {
            setOverallAttendance(0);
        }
      } else {
        setAttendanceRecords([])
        setOverallAttendance(0)
      }
      setLoading(false)
    })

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
            <ClipboardCheck className="w-6 h-6" />
            Attendance Records
          </CardTitle>
          <CardDescription>Your overall and detailed attendance.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <Card className="bg-primary/10">
            <CardHeader>
              <CardTitle className="text-lg text-primary">Overall Attendance</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="flex items-center gap-4">
                    <p className="text-4xl font-bold text-primary">{overallAttendance !== null ? `${overallAttendance}%` : 'N/A'}</p>
                    <Progress value={overallAttendance ?? 0} className="w-full" />
                </div>
            </CardContent>
          </Card>
          
          <div>
            <h3 className="text-lg font-semibold mb-4">Detailed Records</h3>
            {attendanceRecords.length > 0 ? (
                <div className="space-y-4">
                {attendanceRecords.map(record => (
                    <Card key={record.id}>
                    <CardContent className="p-4 grid grid-cols-3 gap-4 items-center text-center">
                        <div>
                            <p className="text-sm text-muted-foreground">Present</p>
                            <p className="text-xl font-bold">{record.present}</p>
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Total</p>
                            <p className="text-xl font-bold">{record.total}</p>
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Percentage</p>
                            <p className="text-xl font-bold">{record.percentage}%</p>
                        </div>
                    </CardContent>
                    </Card>
                ))}
                </div>
            ) : (
                <p className="text-muted-foreground">No attendance records found.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
