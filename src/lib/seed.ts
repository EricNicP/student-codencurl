import { ref, set } from "firebase/database";
import { db } from "./firebase";

// A small, transparent 1x1px png image as a Base64 string
const placeholderImage = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

const sampleEvents = {
    'event-1': {
        title: 'Web Development Bootcamp',
        description: 'An intensive 5-day bootcamp covering modern web development technologies including React, Next.js, and Firebase.',
        date: '2024-09-15',
        type: 'Conferences and workshops',
        keywords: ['Web Dev', 'React', 'Next.js'],
        image: placeholderImage,
    },
    'event-2': {
        title: 'Google Cloud Certification Sprint',
        description: 'A weekend-long sprint to prepare for the Associate Cloud Engineer certification.',
        date: '2024-10-05',
        type: 'Certifications',
        keywords: ['GCP', 'Cloud', 'Certification'],
        image: placeholderImage,
    },
    'event-3': {
        title: 'AI Hackathon 2024',
        description: 'Compete to build the most innovative AI application using Google Gemini. Prizes for the top 3 teams.',
        date: '2024-10-19',
        type: 'Competitions',
        keywords: ['AI', 'Hackathon', 'Gemini'],
        image: placeholderImage,
    },
     'event-4': {
        title: 'Tech Club: Intro to UI/UX',
        description: 'Our weekly tech club meeting, this week focusing on the fundamentals of UI/UX design with Figma.',
        date: '2024-09-22',
        type: 'Club Activities',
        keywords: ['UI/UX', 'Figma', 'Design'],
        image: placeholderImage,
    },
     'event-5': {
        title: 'Community Code Camp',
        description: 'Volunteer to teach local high school students the basics of programming with Python.',
        date: '2024-11-02',
        type: 'Community Service',
        keywords: ['Volunteer', 'Teaching', 'Python'],
        image: placeholderImage,
    },
     'event-6': {
        title: 'Student Leadership Summit',
        description: 'A summit for student leaders to network and develop leadership skills. Keynote by industry leaders.',
        date: '2024-11-09',
        type: 'Leadership Roles',
        keywords: ['Leadership', 'Networking'],
        image: placeholderImage,
    },
};

const sampleGpaData = {
    'gpa-1': { gpa: 8.5, semester: 'Fall 2023' },
    'gpa-2': { gpa: 9.2, semester: 'Spring 2024' },
};

export async function seedDatabase(uid: string) {
    const fixedSubjects = ['Data Structures', 'Algorithms', 'Web Development', 'Cloud Computing'];
    const sampleAttendanceData: { [key: string]: any } = {};
    const currentYear = new Date().getFullYear();
    const previousYear = currentYear - 1;
    const years = [previousYear, currentYear];
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    let recordId = 1;
    years.forEach(year => {
        const monthLimit = year === currentYear ? new Date().getMonth() : 11;
        for (let i = 0; i <= monthLimit; i++) {
            const month = months[i];
            fixedSubjects.forEach(subject => {
                const total = 20; // Mock total classes in a month
                const present = Math.floor(Math.random() * 8) + 13; // Randomly present between 13 and 20
                const percentage = Math.round((present / total) * 100);
                sampleAttendanceData[`att-${recordId++}`] = {
                    course: subject,
                    year: year,
                    month: month,
                    present: present,
                    total: total,
                    percentage: percentage,
                };
            });
        }
    });

    const today = new Date();
    const examDatePanic = new Date(today);
    examDatePanic.setDate(today.getDate() + 10);

    const examDateNormal = new Date(today);
    examDateNormal.setDate(today.getDate() + 25);

    const sampleExams = {
        'exam-1': {
            course: 'Data Structures',
            date: examDatePanic.toISOString().split('T')[0],
            syllabus: [
                { id: 'ds-1', name: 'Arrays and Strings', weightage: 15, priority: 'High', status: 'Completed' },
                { id: 'ds-2', name: 'Linked Lists', weightage: 20, priority: 'High', status: 'In Progress' },
                { id: 'ds-3', name: 'Stacks and Queues', weightage: 15, priority: 'Medium', status: 'Not Started' },
                { id: 'ds-4', name: 'Trees and Graphs', weightage: 30, priority: 'High', status: 'Not Started' },
                { id: 'ds-5', name: 'Hash Tables', weightage: 10, priority: 'Medium', status: 'Completed' },
                { id: 'ds-6', name: 'Heaps', weightage: 10, priority: 'Low', status: 'Not Started' },
            ]
        },
        'exam-2': {
            course: 'Web Development',
            date: examDateNormal.toISOString().split('T')[0],
            syllabus: [
                { id: 'wd-1', name: 'HTML & CSS', weightage: 10, priority: 'High', status: 'Completed' },
                { id: 'wd-2', name: 'JavaScript Fundamentals', weightage: 20, priority: 'High', status: 'Completed' },
                { id: 'wd-3', name: 'React Basics', weightage: 25, priority: 'High', status: 'In Progress' },
                { id: 'wd-4', name: 'State Management', weightage: 20, priority: 'Medium', status: 'Not Started' },
                { id: 'wd-5', name: 'Next.js Routing', weightage: 15, priority: 'High', status: 'Not Started' },
                { id: 'wd-6', name: 'Firebase Integration', weightage: 10, priority: 'Low', status: 'Not Started' },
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
        
        console.log(`Database seeded successfully for user ${uid}!`);
    } catch (error) {
        console.error('Error seeding database:', error);
        throw error;
    }
}
