"use client"

import { useAuth } from "@/contexts/AuthContext"
import { db } from "@/lib/firebase"
import { Attendance } from "@/lib/types"
import { onValue, ref } from "firebase/database"
import React, { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ClipboardCheck, Loader2, Sparkles } from "lucide-react"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { useToast } from "@/hooks/use-toast"
import { predictAttendance, AttendancePredictorOutput } from "@/ai/flows/attendance-predictor-flow"

const monthOrder = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

type GroupedAttendance = {
  [year: number]: {
    [month: string]: Attendance[]
  }
}

export default function AttendancePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [rawRecords, setRawRecords] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);

  const [prediction, setPrediction] = useState<AttendancePredictorOutput | null>(null);
  const [isPredicting, setIsPredicting] = useState(false);
  const [isPredictionDialogOpen, setIsPredictionDialogOpen] = useState(false);
  const [selectedCourseForPrediction, setSelectedCourseForPrediction] = useState<string | null>(null);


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
        }));
        setRawRecords(attendanceList)
      } else {
        setRawRecords([])
      }
      setLoading(false)
    }, () => setLoading(false))

    return () => unsubscribe()
  }, [user])

  async function handleGetPrediction(record: Attendance) {
    if (!record) return;

    setIsPredicting(true);
    setSelectedCourseForPrediction(record.course);
    try {
        const result = await predictAttendance({
            course: record.course,
            present: record.present,
            total: record.total,
        });
        setPrediction(result);
        setIsPredictionDialogOpen(true);
    } catch (error) {
        console.error("Prediction failed:", error);
        toast({
            variant: "destructive",
            title: "AI Prediction Failed",
            description: "Could not get an attendance prediction at this time.",
        });
    } finally {
        setIsPredicting(false);
    }
}


  const overallAttendance = rawRecords.length > 0
    ? Math.round(rawRecords.reduce((acc, r) => acc + r.percentage, 0) / rawRecords.length)
    : 0;

  const groupedData: GroupedAttendance = rawRecords.reduce((acc, record) => {
    const { year, month } = record;
    if (!acc[year]) {
      acc[year] = {};
    }
    if (!acc[year][month]) {
      acc[year][month] = [];
    }
    acc[year][month].push(record);
    return acc;
  }, {} as GroupedAttendance);

  const years = Object.keys(groupedData).sort((a,b) => Number(b) - Number(a));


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
             <div className="border-b">
                <Skeleton className="w-48 h-10" />
             </div>
             <Skeleton className="w-full h-12 mt-6" />
             <Skeleton className="w-full h-12" />
             <Skeleton className="w-full h-12" />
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
          <CardDescription>Your overall attendance and a course-wise monthly breakdown.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {rawRecords.length > 0 ? (
            <>
              <Card className="bg-primary/10">
                <CardHeader>
                  <CardTitle className="text-lg text-primary">Overall Attendance</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center gap-4">
                        <p className="text-4xl font-bold text-primary">{overallAttendance}%</p>
                        <Progress value={overallAttendance} className="w-full" />
                    </div>
                     <p className="text-xs text-muted-foreground mt-2">This is the average attendance across all your courses and months.</p>
                </CardContent>
              </Card>
              
              <Tabs defaultValue={years[0]} className="w-full">
                <TabsList>
                    {years.map(year => (
                        <TabsTrigger key={year} value={year}>{year}</TabsTrigger>
                    ))}
                </TabsList>

                {years.map(year => (
                    <TabsContent key={year} value={year}>
                        <Accordion type="single" collapsible className="w-full">
                           {Object.keys(groupedData[Number(year)]).sort((a,b) => monthOrder.indexOf(b) - monthOrder.indexOf(a)).map(month => {
                                const monthRecords = groupedData[Number(year)][month];
                                const monthAverage = Math.round(monthRecords.reduce((acc, r) => acc + r.percentage, 0) / monthRecords.length);
                                return (
                                <AccordionItem key={month} value={month}>
                                    <AccordionTrigger>
                                        <div className="flex justify-between w-full pr-4">
                                            <span>{month}</span>
                                            <span className="text-muted-foreground">{monthAverage}% Avg</span>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent>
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
                                                {monthRecords.map(record => (
                                                <TableRow key={record.id}>
                                                    <TableCell className="font-medium">{record.course}</TableCell>
                                                    <TableCell>{record.present}</TableCell>
                                                    <TableCell>{record.total}</TableCell>
                                                    <TableCell className="text-right">
                                                        <div className="flex items-center justify-end gap-2">
                                                            <span className="font-semibold">{record.percentage}%</span>
                                                            <Progress value={record.percentage} className="h-2 w-20" />
                                                             {record.percentage < 75 && (
                                                                <TooltipProvider>
                                                                    <Tooltip>
                                                                        <TooltipTrigger asChild>
                                                                            <Button
                                                                                variant="ghost"
                                                                                size="icon"
                                                                                onClick={() => handleGetPrediction(record)}
                                                                                disabled={isPredicting && selectedCourseForPrediction === record.course}
                                                                            >
                                                                                {isPredicting && selectedCourseForPrediction === record.course ? (
                                                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                                                ) : (
                                                                                    <Sparkles className="w-4 h-4 text-primary" />
                                                                                )}
                                                                            </Button>
                                                                        </TooltipTrigger>
                                                                        <TooltipContent>
                                                                            <p>Get AI Attendance Advice</p>
                                                                        </TooltipContent>
                                                                    </Tooltip>
                                                                </TooltipProvider>
                                                            )}
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </AccordionContent>
                                </AccordionItem>
                                )
                           })}
                        </Accordion>
                    </TabsContent>
                ))}
              </Tabs>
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
      <Dialog open={isPredictionDialogOpen} onOpenChange={setIsPredictionDialogOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Sparkles className="text-primary" />
                        AI Attendance Advisor
                    </DialogTitle>
                    <DialogDescription>
                        Here's a personalized plan to help you get your attendance for <span className="font-bold">{selectedCourseForPrediction}</span> back on track.
                    </DialogDescription>
                </DialogHeader>
                {prediction && (
                    <div className="py-4 space-y-4">
                        <p className="text-muted-foreground">{prediction.explanation}</p>
                        <div className="p-4 rounded-lg bg-secondary flex items-center justify-center text-center">
                            <div>
                                <p className="text-sm text-muted-foreground">This will bring your attendance to</p>
                                <p className="text-4xl font-bold text-primary">{prediction.newPercentage}%</p>
                            </div>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    </div>
  )
}
