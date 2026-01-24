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
}
