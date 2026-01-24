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

const sampleAttendanceData = {
    'att-1': { course: 'Advanced Web Topics', percentage: 95, present: 38, total: 40 },
    'att-2': { course: 'Data Structures & Algorithms', percentage: 90, present: 36, total: 40 },
    'att-3': { course: 'Cloud Computing', percentage: 100, present: 15, total: 15 },
    'att-4': { course: 'Mobile Development', percentage: 88, present: 22, total: 25 },
};

export async function seedDatabase(uid: string) {
    try {
        // Global data that all users can see
        await set(ref(db, 'events'), sampleEvents);

        // User-specific data
        await set(ref(db, `users/${uid}/gpa`), sampleGpaData);
        await set(ref(db, `users/${uid}/attendance`), sampleAttendanceData);
        
        console.log(`Database seeded successfully for user ${uid}!`);
    } catch (error) {
        console.error('Error seeding database:', error);
        throw error;
    }
}
