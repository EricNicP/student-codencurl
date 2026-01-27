
export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  interests: string[];
  phone: string;
  branch: 'Computer' | 'Mechanical' | 'ECE';
  semester: number;
}

export interface ActivityEvent {
  id: string;
  uid: string;
  title: string;
  type: string;
  date: string;
  description: string;
  status: 'Verified' | 'Not-Verified';
  image?: string;
  imageHint?: string;
  keywords?: string[];
  locationType?: 'college' | 'outside';
  institutionName?: string;
  place?: string;
  certificateDataUrl?: string;
}

export interface Gpa {
  id:string;
  gpa: number;
  semester: string;
}

export interface Attendance {
  id: string;
  course: string;
  percentage: number;
  present: number;
  total: number;
  year: number;
  month: string;
  semester: number;
}

export interface UpcomingEvent {
  id: string;
  title: string;
  description: string;
  date: string;
  type: string;
  keywords: string[];
  image: string;
  imageHint?: string;
}

export interface CareerSuggestion {
  title: string;
  description: string;
  nextSteps: string[];
}

export interface SyllabusTopic {
  id: string;
  name: string;
  weightage: number;
  priority: 'High' | 'Medium' | 'Low';
  status: 'Not Started' | 'In Progress' | 'Completed';
}

export interface Exam {
  id: string;
  course: string;
  date: string;
  syllabus: SyllabusTopic[];
  semester: number;
}

export interface StudySession {
  day: string;
  topics: string[];
  duration: string;
}

export interface StudyPlan {
  mode: 'Normal' | 'Panic';
  title: string;
  summary: string;
  studyPlan: StudySession[];
}

export interface ResumeImpactScore {
  score: number;
  level: 'Emerging' | 'Competitive' | 'Job-Ready';
  strengths: string[];
  gaps: string[];
  recommendations: string[];
}

export interface ChatMessage {
    role: 'user' | 'model';
    content: string;
    videoSuggestions?: string[];
    audio?: string;
}

export interface GeneratedPortfolio {
  uid: string;
  studentName: string;
  portfolioHtml: string;
  createdAt: string;
}
