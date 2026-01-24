
export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  interests: string[];
  phone: string;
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
  keywords?: string[];
  locationType?: 'college' | 'outside';
  institutionName?: string;
  place?: string;
  certificateUrl?: string;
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
}

export interface UpcomingEvent {
  id: string;
  title: string;
  description: string;
  date: string;
  type: string;
  keywords: string[];
  image: string;
}

export interface CareerSuggestion {
  title: string;
  description: string;
  nextSteps: string[];
}
