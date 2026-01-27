
import { ref, set, get } from "firebase/database";
import { db } from "./firebase";
import { UserProfile } from "./types";

const allSubjects: { [key: string]: { [key: number]: string[] } } = {
  Computer: {
    1: ['Engineering Mathematics - I', 'Engineering Physics', 'Basic Electrical Engineering', 'Programming for Problem Solving'],
    2: ['Engineering Mathematics - II', 'Engineering Chemistry', 'Engineering Mechanics', 'Python Programming'],
    3: ['Data Structures', 'Algorithms', 'Digital Logic Design', 'Object Oriented Programming'],
    4: ['Operating Systems', 'Database Management Systems', 'Computer Networks', 'Software Engineering'],
    5: ['Theory of Computation', 'Compiler Design', 'Web Development', 'Artificial Intelligence'],
    6: ['Machine Learning', 'Cloud Computing', 'Cryptography and Network Security', 'Data Science'],
    7: ['Big Data Analytics', 'Internet of Things', 'Mobile Application Development', 'Project Management'],
    8: ['Cyber Security', 'Blockchain Technology', 'Quantum Computing', 'Final Year Project'],
  },
  Mechanical: {
    1: ['Engineering Mathematics - I', 'Engineering Physics', 'Engineering Mechanics', 'Workshop Practice'],
    2: ['Engineering Mathematics - II', 'Engineering Chemistry', 'Thermodynamics', 'Material Science'],
    3: ['Fluid Mechanics', 'Theory of Machines', 'Manufacturing Processes', 'Machine Drawing'],
    4: ['Heat Transfer', 'Mechanical Vibrations', 'Design of Machine Elements', 'Automobile Engineering'],
    5: ['IC Engines', 'Operations Research', 'Mechatronics', 'Finite Element Analysis'],
    6: ['Refrigeration and Air Conditioning', 'CAD/CAM', 'Control Engineering', 'Power Plant Engineering'],
    7: ['Computational Fluid Dynamics', 'Robotics', 'Advanced Manufacturing', 'Industrial Engineering'],
    8: ['Automotive Design', 'Renewable Energy Systems', 'Fracture Mechanics', 'Final Year Project'],
  },
  ECE: {
    1: ['Engineering Mathematics - I', 'Engineering Physics', 'Basic Electrical Engineering', 'Electronic Devices'],
    2: ['Engineering Mathematics - II', 'Engineering Chemistry', 'Network Theory', 'Digital Circuits'],
    3: ['Analog Circuits', 'Signals and Systems', 'Electromagnetic Theory', 'Data Structures'],
    4: ['Microprocessors and Microcontrollers', 'Linear Integrated Circuits', 'Control Systems', 'Communication Theory'],
    5: ['Digital Signal Processing', 'VLSI Design', 'Computer Architecture', 'Information Theory and Coding'],
    6: ['Microwave Engineering', 'Digital Communication', 'Embedded Systems', 'Antenna and Wave Propagation'],
    7: ['Wireless Communication', 'Optical Communication', 'Satellite Communication', 'Image Processing'],
    8: ['Radar and Navigation Aids', 'Biomedical Instrumentation', 'Advanced Communication Systems', 'Final Year Project'],
  }
};


const sampleEvents = {
    'event-1': {
        title: 'Web Development Bootcamp',
        description: 'An intensive 5-day bootcamp covering modern web development technologies including React, Next.js, and Firebase.',
        date: '2024-09-15',
        type: 'Conferences and workshops',
        keywords: ['Web Dev', 'React', 'Next.js'],
        image: 'https://picsum.photos/seed/webdev/600/400',
        imageHint: 'web development',
    },
    'event-2': {
        title: 'Google Cloud Certification Sprint',
        description: 'A weekend-long sprint to prepare for the Associate Cloud Engineer certification.',
        date: '2024-10-05',
        type: 'Certifications',
        keywords: ['GCP', 'Cloud', 'Certification'],
        image: 'https://picsum.photos/seed/cloud/600/400',
        imageHint: 'cloud certification',
    },
    'event-3': {
        title: 'AI Hackathon 2024',
        description: 'Compete to build the most innovative AI application using Google Gemini. Prizes for the top 3 teams.',
        date: '2024-10-19',
        type: 'Competitions',
        keywords: ['AI', 'Hackathon', 'Gemini'],
        image: 'https://picsum.photos/seed/aihack/600/400',
        imageHint: 'AI hackathon',
    },
     'event-4': {
        title: 'Tech Club: Intro to UI/UX',
        description: 'Our weekly tech club meeting, this week focusing on the fundamentals of UI/UX design with Figma.',
        date: '2024-09-22',
        type: 'Club Activities',
        keywords: ['UI/UX', 'Figma', 'Design'],
        image: 'https://picsum.photos/seed/uiux/600/400',
        imageHint: 'UI UX',
    },
     'event-5': {
        title: 'Community Code Camp',
        description: 'Volunteer to teach local high school students the basics of programming with Python.',
        date: '2024-11-02',
        type: 'Community Service',
        keywords: ['Volunteer', 'Teaching', 'Python'],
        image: 'https://picsum.photos/seed/codecamp/600/400',
        imageHint: 'coding community',
    },
     'event-6': {
        title: 'Student Leadership Summit',
        description: 'A summit for student leaders to network and develop leadership skills. Keynote by industry leaders.',
        date: '2024-11-09',
        type: 'Leadership Roles',
        keywords: ['Leadership', 'Networking'],
        image: 'https://picsum.photos/seed/leader/600/400',
        imageHint: 'leadership summit',
    },
};

const sampleGpaData = {
    'gpa-1': { gpa: 8.5, semester: 'Fall 2023' },
    'gpa-2': { gpa: 9.2, semester: 'Spring 2024' },
};

export async function seedDatabase(uid: string) {
    const userProfileRef = ref(db, `users/${uid}`);
    const snapshot = await get(userProfileRef);
    if (!snapshot.exists()) {
        throw new Error("Cannot seed database before profile is created.");
    }
    const userProfile = snapshot.val() as UserProfile;
    const userBranch = userProfile.branch || 'Computer';

    const subjectsForBranch = allSubjects[userBranch];
    if (!subjectsForBranch) {
        throw new Error(`Invalid branch found in user profile: ${userBranch}`);
    }

    const sampleAttendanceData: { [key: string]: any } = {};
    const currentYear = new Date().getFullYear();
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    let recordId = 1;
    for (const sem in subjectsForBranch) {
        if (Object.prototype.hasOwnProperty.call(subjectsForBranch, sem)) {
            const semester = Number(sem);
            const subjects = subjectsForBranch[semester];

            subjects.forEach(subject => {
                const total = 20;
                const present = Math.floor(Math.random() * 8) + 13; // Between 13 and 20
                const percentage = Math.round((present / total) * 100);
                
                sampleAttendanceData[`att-${recordId++}`] = {
                    course: subject,
                    year: currentYear - Math.floor((8 - semester) / 2),
                    month: months[Math.floor(Math.random() * months.length)],
                    present: present,
                    total: total,
                    percentage: percentage,
                    semester: semester,
                };
            });
        }
    }

    const today = new Date();
    
    // Pick two subjects from the user's current semester to create exams for.
    const currentSemesterSubjects = subjectsForBranch[userProfile.semester] || subjectsForBranch[1];
    const examSubject1 = currentSemesterSubjects[0];
    const examSubject2 = currentSemesterSubjects[1];

    const examDatePanic = new Date(today);
    examDatePanic.setDate(today.getDate() + 10);

    const examDateNormal = new Date(today);
    examDateNormal.setDate(today.getDate() + 25);

    const sampleExams = {
        'exam-1': {
            course: examSubject1,
            date: examDatePanic.toISOString().split('T')[0],
            semester: userProfile.semester,
            syllabus: [
                { id: 'sub1-1', name: 'Topic 1: Introduction', weightage: 15, priority: 'High', status: 'Completed' },
                { id: 'sub1-2', name: 'Topic 2: Core Concepts', weightage: 20, priority: 'High', status: 'In Progress' },
                { id: 'sub1-3', name: 'Topic 3: Advanced Methods', weightage: 30, priority: 'High', status: 'Not Started' },
                { id: 'sub1-4', name: 'Topic 4: Applications', weightage: 25, priority: 'Medium', status: 'Not Started' },
                { id: 'sub1-5', name: 'Topic 5: Case Studies', weightage: 10, priority: 'Low', status: 'Not Started' },
            ]
        },
        'exam-2': {
            course: examSubject2,
            date: examDateNormal.toISOString().split('T')[0],
            semester: userProfile.semester,
            syllabus: [
                { id: 'sub2-1', name: 'Module A: Basics', weightage: 10, priority: 'High', status: 'Completed' },
                { id: 'sub2-2', name: 'Module B: Intermediate', weightage: 20, priority: 'High', status: 'Completed' },
                { id: 'sub2-3', name: 'Module C: Expert Level', weightage: 40, priority: 'High', status: 'In Progress' },
                { id: 'sub2-4', name: 'Module D: Practical Use', weightage: 20, priority: 'Medium', status: 'Not Started' },
                { id: 'sub2-5', name: 'Module E: Future Trends', weightage: 10, priority: 'Low', status: 'Not Started' },
            ]
        }
    };

    try {
        // Global data that all users can see
        await set(ref(db, 'events'), sampleEvents);

        // User-specific data
        await set(ref(db, `users/${uid}/gpa`), sampleGpaData);
        await set(ref(db, `users/${uid}/attendance`), sampleAttendanceData);
        await set(ref(db, `users/${uid}/exams`), sampleExams);
        
        console.log(`Database seeded successfully for user ${uid} in branch ${userBranch}!`);
    } catch (error) {
        console.error('Error seeding database:', error);
        throw error;
    }
}
