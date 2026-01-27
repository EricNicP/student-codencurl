
"use client"

import { useAuth } from "@/contexts/AuthContext"
import { db } from "@/lib/firebase"
import { Attendance, UserProfile } from "@/lib/types"
import { onValue, ref } from "firebase/database"
import React, { useEffect, useState, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ClipboardCheck, Loader2, Sparkles, BookOpen } from "lucide-react"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { useToast } from "@/hooks/use-toast"
import { predictAttendance, AttendancePredictorOutput } from "@/ai/flows/attendance-predictor-flow"
import { useLanguage } from "@/contexts/LanguageContext"
import { Badge } from "@/components/ui/badge"

const allSubjectsAndTopicsByBranch: Record<string, Record<string, Record<string, { name: string; status: 'Completed' | 'In Progress' | 'Not Started' }[]>>> = {
    Computer: {
      '1': {
        'Engineering Mathematics - I': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }, { name: 'Topic 3', status: 'Not Started' }],
        'Engineering Physics': [{ name: 'Topic A', status: 'Completed' }, { name: 'Topic B', status: 'Completed' }, { name: 'Topic C', status: 'In Progress' }],
        'Basic Electrical Engineering': [{ name: 'Topic X', status: 'Completed' }, { name: 'Topic Y', status: 'Not Started' }, { name: 'Topic Z', status: 'Not Started' }],
        'Programming for Problem Solving': [{ name: 'Topic P', status: 'Completed' }, { name: 'Topic Q', status: 'In Progress' }, { name: 'Topic R', status: 'In Progress' }],
      },
      '2': {
        'Engineering Mathematics - II': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }, { name: 'Topic 3', status: 'Not Started' }],
        'Engineering Chemistry': [{ name: 'Topic A', status: 'Completed' }, { name: 'Topic B', status: 'Completed' }, { name: 'Topic C', status: 'In Progress' }],
        'Engineering Mechanics': [{ name: 'Topic X', status: 'Completed' }, { name: 'Topic Y', status: 'Not Started' }, { name: 'Topic Z', status: 'Not Started' }],
        'Python Programming': [{ name: 'Topic P', status: 'Completed' }, { name: 'Topic Q', status: 'In Progress' }, { name: 'Topic R', status: 'In Progress' }],
      },
      '3': {
        'Data Structures': [{ name: 'Arrays', status: 'Completed' }, { name: 'Linked Lists', status: 'In Progress' }, { name: 'Stacks', status: 'Not Started' }],
        'Algorithms': [{ name: 'Sorting', status: 'Completed' }, { name: 'Searching', status: 'Completed' }, { name: 'Graph Traversal', status: 'In Progress' }],
        'Digital Logic Design': [{ name: 'Boolean Algebra', status: 'Completed' }, { name: 'Combinational Circuits', status: 'Not Started' }, { name: 'Sequential Circuits', status: 'Not Started' }],
        'Object Oriented Programming': [{ name: 'Classes & Objects', status: 'Completed' }, { name: 'Inheritance', status: 'In Progress' }, { name: 'Polymorphism', status: 'In Progress' }],
      },
      '4': {
          'Operating Systems': [{ name: 'Processes & Threads', status: 'Completed' }, { name: 'Memory Management', status: 'In Progress' }, { name: 'File Systems', status: 'Not Started' }],
          'Database Management Systems': [{ name: 'SQL', status: 'Completed' }, { name: 'Normalization', status: 'Completed' }, { name: 'Transactions', status: 'In Progress' }],
          'Computer Networks': [{ name: 'OSI Model', status: 'Completed' }, { name: 'TCP/IP', status: 'Not Started' }, { name: 'Routing', status: 'Not Started' }],
          'Software Engineering': [{ name: 'SDLC', status: 'Completed' }, { name: 'Agile Methods', status: 'In Progress' }, { name: 'UML', status: 'In Progress' }],
      },
      '5': {
          'Theory of Computation': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }, { name: 'Topic 3', status: 'Not Started' }],
          'Compiler Design': [{ name: 'Topic A', status: 'Completed' }, { name: 'Topic B', status: 'Completed' }, { name: 'Topic C', status: 'In Progress' }],
          'Web Development': [{ name: 'HTML & CSS', status: 'Completed' }, { name: 'JavaScript', status: 'Completed' }, { name: 'React', status: 'In Progress' }],
          'Artificial Intelligence': [{ name: 'Search Algorithms', status: 'Completed' }, { name: 'Logic', status: 'In Progress' }, { name: 'Planning', status: 'In Progress' }],
      },
      '6': {
          'Machine Learning': [{ name: 'Supervised Learning', status: 'Completed' }, { name: 'Unsupervised Learning', status: 'In Progress' }, { name: 'Reinforcement Learning', status: 'Not Started' }],
          'Cloud Computing': [{ name: 'IaaS, PaaS, SaaS', status: 'Completed' }, { name: 'Virtualization', status: 'Completed' }, { name: 'Containers', status: 'In Progress' }],
          'Cryptography and Network Security': [{ name: 'Symmetric Ciphers', status: 'Completed' }, { name: 'Asymmetric Ciphers', status: 'Not Started' }, { name: 'Digital Signatures', status: 'Not Started' }],
          'Data Science': [{ name: 'Data Wrangling', status: 'Completed' }, { name: 'EDA', status: 'In Progress' }, { name: 'Modeling', status: 'In Progress' }],
      },
      '7': {
          'Big Data Analytics': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }, { name: 'Topic 3', status: 'Not Started' }],
          'Internet of Things': [{ name: 'Topic A', status: 'Completed' }, { name: 'Topic B', status: 'Completed' }, { name: 'Topic C', status: 'In Progress' }],
          'Mobile Application Development': [{ name: 'Topic X', status: 'Completed' }, { name: 'Topic Y', status: 'Not Started' }, { name: 'Topic Z', status: 'Not Started' }],
          'Project Management': [{ name: 'Topic P', status: 'Completed' }, { name: 'Topic Q', status: 'In Progress' }, { name: 'Topic R', status: 'In Progress' }],
      },
      '8': {
          'Cyber Security': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }, { name: 'Topic 3', status: 'Not Started' }],
          'Blockchain Technology': [{ name: 'Topic A', status: 'Completed' }, { name: 'Topic B', status: 'Completed' }, { name: 'Topic C', status: 'In Progress' }],
          'Quantum Computing': [{ name: 'Topic X', status: 'Completed' }, { name: 'Topic Y', status: 'Not Started' }, { name: 'Topic Z', status: 'Not Started' }],
          'Final Year Project': [{ name: 'Topic P', status: 'Completed' }, { name: 'Topic Q', status: 'In Progress' }, { name: 'Topic R', status: 'In Progress' }],
      }
    },
    Mechanical: {
        '1': {
            'Engineering Mathematics - I': [{ name: 'Calculus', status: 'Completed' }, { name: 'Linear Algebra', status: 'In Progress' }],
            'Engineering Physics': [{ name: 'Mechanics', status: 'Completed' }, { name: 'Optics', status: 'In Progress' }],
            'Engineering Mechanics': [{ name: 'Statics', status: 'Completed' }, { name: 'Dynamics', status: 'Not Started' }],
            'Workshop Practice': [{ name: 'Fitting', status: 'Completed' }, { name: 'Welding', status: 'In Progress' }],
        },
        '2': {
            'Engineering Mathematics - II': [{ name: 'Differential Equations', status: 'Completed' }, { name: 'Vector Calculus', status: 'In Progress' }],
            'Engineering Chemistry': [{ name: 'Polymers', status: 'Completed' }, { name: 'Corrosion', status: 'In Progress' }],
            'Thermodynamics': [{ name: 'First Law', status: 'Completed' }, { name: 'Second Law', status: 'Not Started' }],
            'Material Science': [{ name: 'Crystalline Structures', status: 'Completed' }, { name: 'Phase Diagrams', status: 'In Progress' }],
        },
        '3': {
            'Fluid Mechanics': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Theory of Machines': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Manufacturing Processes': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Machine Drawing': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
        },
        '4': {
            'Heat Transfer': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Mechanical Vibrations': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Design of Machine Elements': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Automobile Engineering': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
        },
        '5': {
            'IC Engines': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Operations Research': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Mechatronics': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Finite Element Analysis': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
        },
        '6': {
            'Refrigeration and Air Conditioning': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'CAD/CAM': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Control Engineering': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Power Plant Engineering': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
        },
        '7': {
            'Computational Fluid Dynamics': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Robotics': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Advanced Manufacturing': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Industrial Engineering': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
        },
        '8': {
            'Automotive Design': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Renewable Energy Systems': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Fracture Mechanics': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Final Year Project': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
        }
    },
    ECE: {
        '1': {
            'Engineering Mathematics - I': [{ name: 'Calculus', status: 'Completed' }, { name: 'Linear Algebra', status: 'In Progress' }],
            'Engineering Physics': [{ name: 'Electromagnetism', status: 'Completed' }, { name: 'Quantum Mechanics', status: 'In Progress' }],
            'Basic Electrical Engineering': [{ name: 'DC Circuits', status: 'Completed' }, { name: 'AC Circuits', status: 'Not Started' }],
            'Electronic Devices': [{ name: 'Diodes', status: 'Completed' }, { name: 'Transistors', status: 'In Progress' }],
        },
        '2': {
            'Engineering Mathematics - II': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Engineering Chemistry': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Network Theory': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Digital Circuits': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
        },
        '3': {
            'Analog Circuits': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Signals and Systems': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Electromagnetic Theory': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Data Structures': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
        },
        '4': {
            'Microprocessors and Microcontrollers': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Linear Integrated Circuits': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Control Systems': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Communication Theory': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
        },
        '5': {
            'Digital Signal Processing': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'VLSI Design': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Computer Architecture': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Information Theory and Coding': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
        },
        '6': {
            'Microwave Engineering': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Digital Communication': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Embedded Systems': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Antenna and Wave Propagation': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
        },
        '7': {
            'Wireless Communication': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Optical Communication': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Satellite Communication': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Image Processing': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
        },
        '8': {
            'Radar and Navigation Aids': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Biomedical Instrumentation': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Advanced Communication Systems': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
            'Final Year Project': [{ name: 'Topic 1', status: 'Completed' }, { name: 'Topic 2', status: 'In Progress' }],
        }
    }
};

export default function AttendancePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [rawRecords, setRawRecords] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);

  const [prediction, setPrediction] = useState<AttendancePredictorOutput | null>(null);
  const [isPredicting, setIsPredicting] = useState(false);
  const [isPredictionDialogOpen, setIsPredictionDialogOpen] = useState(false);
  const [selectedCourseForPrediction, setSelectedCourseForPrediction] = useState<string | null>(null);

  const [isTopicsDialogOpen, setIsTopicsDialogOpen] = useState(false);
  const [selectedCourseForTopics, setSelectedCourseForTopics] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.uid) {
        setLoading(false);
        return;
    }

    const profileRef = ref(db, `users/${user.uid}`);
    const attendanceRef = ref(db, `users/${user.uid}/attendance`);
    
    let profileLoaded = false;
    let attendanceLoaded = false;

    const checkAllDataLoaded = () => {
        if(profileLoaded && attendanceLoaded) {
            setLoading(false);
        }
    }

    const unsubProfile = onValue(profileRef, (snapshot) => {
        if(snapshot.exists()){
            const profileData = snapshot.val() as UserProfile;
            setProfile(profileData);
        }
        profileLoaded = true;
        checkAllDataLoaded();
    }, () => {
        profileLoaded = true;
        checkAllDataLoaded();
    });

    const unsubAttendance = onValue(attendanceRef, (snapshot) => {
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
      attendanceLoaded = true;
      checkAllDataLoaded();
    }, () => {
        attendanceLoaded = true;
        checkAllDataLoaded();
    });

    return () => {
        unsubProfile();
        unsubAttendance();
    }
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
            title: t('toast_ai_prediction_failed_title'),
            description: t('toast_ai_prediction_failed_desc'),
        });
    } finally {
        setIsPredicting(false);
    }
  }

  const handleCourseClick = (courseName: string) => {
    setSelectedCourseForTopics(courseName);
    setIsTopicsDialogOpen(true);
  }

  const semesterRecords = useMemo(() => {
    if (!profile) return [];
    return rawRecords.filter(r => r.semester === profile.semester);
  }, [rawRecords, profile]);

  const overallAttendance = semesterRecords.length > 0
    ? Math.round(semesterRecords.reduce((acc, r) => acc + r.percentage, 0) / semesterRecords.length)
    : 0;

  if (loading) {
    return (
      <div className="container mx-auto">
        <Card>
          <CardHeader>
            <Skeleton className="w-1/2 h-8" />
            <Skeleton className="w-1/3 h-5 mt-2" />
          </CardHeader>
          <CardContent className="space-y-4">
             <Skeleton className="w-full h-10" />
             <Skeleton className="w-full h-24" />
             <Skeleton className="w-full h-48 mt-6" />
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto space-y-6">
      <Card className="bg-pink-100 dark:bg-pink-900/50">
        <CardHeader>
          <CardTitle className="text-2xl font-headline flex items-center gap-2">
            <ClipboardCheck className="w-6 h-6" />
            {t('attendance_records')}
          </CardTitle>
          <CardDescription>{t('attendance_records_desc')}</CardDescription>
        </CardHeader>
      </Card>
      
      {semesterRecords.length > 0 ? (
        <Card className="border-4 border-gray-400">
            <CardHeader>
                <CardTitle className="text-lg text-primary">{t('overall_attendance')} - {t('semester')} {profile?.semester}</CardTitle>
                <CardContent className="pt-4 px-0">
                    <div className="flex items-center gap-4">
                        <p className="text-4xl font-bold text-primary">{overallAttendance}%</p>
                        <Progress value={overallAttendance} className="w-full" />
                    </div>
                     <p className="text-xs text-muted-foreground mt-2">{t('overall_attendance_desc')}</p>
                </CardContent>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-[40%]">{t('course')}</TableHead>
                            <TableHead>{t('attended')}</TableHead>
                            <TableHead>{t('total')}</TableHead>
                            <TableHead className="w-[30%] text-right">{t('attendance')}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {semesterRecords.map(record => (
                        <TableRow key={record.id}>
                            <TableCell className="font-medium">
                              <Button variant="link" className="p-0 font-medium h-auto" onClick={() => handleCourseClick(record.course)}>
                                {record.course}
                              </Button>
                            </TableCell>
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
                                                    <p>{t('get_ai_advice')}</p>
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
            </CardContent>
        </Card>
      ) : (
        <Card>
            <CardContent className="flex flex-col items-center justify-center p-12 text-center border-2 border-dashed rounded-lg">
                <ClipboardCheck className="w-16 h-16 text-muted-foreground" />
                <h3 className="mt-4 text-lg font-semibold">{t('no_attendance_records')}</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                    {t('no_attendance_for_semester_desc')}
                </p>
            </CardContent>
        </Card>
      )}

      <Dialog open={isPredictionDialogOpen} onOpenChange={setIsPredictionDialogOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Sparkles className="text-primary" />
                        {t('ai_attendance_advisor')}
                    </DialogTitle>
                    <DialogDescription>
                        {t('ai_advice_desc', { course: selectedCourseForPrediction || '' })}
                    </DialogDescription>
                </DialogHeader>
                {prediction && (
                    <div className="py-4 space-y-4">
                        <p className="text-muted-foreground">{prediction.explanation}</p>
                        <div className="p-4 rounded-lg bg-secondary flex items-center justify-center text-center">
                            <div>
                                <p className="text-sm text-muted-foreground">{t('new_attendance_will_be')}</p>
                                <p className="text-4xl font-bold text-primary">{prediction.newPercentage}%</p>
                            </div>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
        <Dialog open={isTopicsDialogOpen} onOpenChange={setIsTopicsDialogOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <BookOpen className="text-primary" />
                        {t('topic_completion_status_for', { course: selectedCourseForTopics || '' })}
                    </DialogTitle>
                    <DialogDescription>
                        {t('topic_completion_status_desc', { course: selectedCourseForTopics || '' })}
                    </DialogDescription>
                </DialogHeader>
                {(() => {
                const topics = selectedCourseForTopics && profile ? (allSubjectsAndTopicsByBranch[profile.branch]?.[String(profile.semester)]?.[selectedCourseForTopics] || []) : [];
                if (topics.length > 0) {
                    return (
                    <div className="py-4 max-h-[60vh] overflow-y-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>{t('topic')}</TableHead>
                                    <TableHead className="text-right">{t('status')}</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {topics.map((topic, index) => (
                                    <TableRow key={index}>
                                        <TableCell>{topic.name}</TableCell>
                                        <TableCell className="text-right">
                                            <Badge variant={
                                                topic.status === 'Completed' ? 'success' :
                                                topic.status === 'In Progress' ? 'default' : 'secondary'
                                            }>
                                                {t(`status_${topic.status.toLowerCase().replace(/ /g, '_')}`)}
                                            </Badge>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                    )
                } else {
                    return <p className="py-4 text-muted-foreground">{t('no_topics_for_course')}</p>
                }
                })()}
            </DialogContent>
        </Dialog>
    </div>
  )
}

    