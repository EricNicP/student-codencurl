"use client"

import { useAuth } from "@/contexts/AuthContext"
import { db } from "@/lib/firebase"
import { Attendance } from "@/lib/types"
import { onValue, ref } from "firebase/database"
import React, { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ClipboardCheck } from "lucide-react"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export default function AttendancePage() {
  const { user } = useAuth()
  const [attendanceRecords, setAttendanceRecords] = useState<Attendance[]>([])
  const [loading, setLoading] = useState(true)
  const [overallAttendance, setOverallAttendance] = useState<number | null>(null)

  useEffect(() => {
    if (!user?.uid) {
        setLoading(false);
        return;
    }

    const attendanceRef = ref(db, `users/${user.uid}/attendance`);

    const unsubscribe = onValue(attendanceRef, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        const attendanceList: Attendance[] = Object.entries(data).map(([id, value]) => ({
          id,
          ...(value as Omit<Attendance, 'id'>),
        })).sort((a, b) => a.course.localeCompare(b.course));
        setAttendanceRecords(attendanceList)

        if (attendanceList.length > 0) {
            const totalPercentage = attendanceList.reduce((acc, record) => acc + record.percentage, 0);
            const averagePercentage = totalPercentage / attendanceList.length;
            setOverallAttendance(Math.round(averagePercentage));
        } else {
            setOverallAttendance(0);
        }
      } else {
        setAttendanceRecords([])
        setOverallAttendance(0)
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
             <Skeleton className="w-full h-12 mt-6" />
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
            <ClipboardCheck className="w-6 h-6" />
            Attendance Records
          </CardTitle>
          <CardDescription>Your overall attendance and a course-wise breakdown.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {attendanceRecords.length > 0 ? (
            <>
              <Card className="bg-primary/10">
                <CardHeader>
                  <CardTitle className="text-lg text-primary">Overall Attendance</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center gap-4">
                        <p className="text-4xl font-bold text-primary">{overallAttendance !== null ? `${overallAttendance}%` : 'N/A'}</p>
                        <Progress value={overallAttendance ?? 0} className="w-full" />
                    </div>
                     <p className="text-xs text-muted-foreground mt-2">This is the average attendance across all your courses.</p>
                </CardContent>
              </Card>
              
              <div>
                <h3 className="text-lg font-semibold mb-4">Course Breakdown</h3>
                <div className="border rounded-md">
                    <Table>
                        <TableHeader>
                        <TableRow>
                            <TableHead className="w-[40%]">Course</TableHead>
                            <TableHead>Attended</TableHead>
                            <TableHead>Total</TableHead>
                            <TableHead className="w-[30%] text-right">Attendance</TableHead>
                        </TableRow>
                        </TableHeader>
                        <TableBody>
                        {attendanceRecords.map(record => (
                            <TableRow key={record.id}>
                            <TableCell className="font-medium">{record.course}</TableCell>
                            <TableCell>{record.present}</TableCell>
                            <TableCell>{record.total}</TableCell>
                            <TableCell className="text-right">
                                <div className="flex items-center justify-end gap-3">
                                    <span className="font-semibold">{record.percentage}%</span>
                                    <Progress value={record.percentage} className="h-2 w-20" />
                                </div>
                            </TableCell>
                            </TableRow>
                        ))}
                        </TableBody>
                    </Table>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center p-12 text-center border-2 border-dashed rounded-lg">
                <ClipboardCheck className="w-16 h-16 text-muted-foreground" />
                <h3 className="mt-4 text-lg font-semibold">No Attendance Records Found</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                    Your attendance data will appear here once it's available. Try seeding the database!
                </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
