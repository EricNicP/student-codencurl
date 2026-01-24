# **App Name**: Student Activity Tracker

## Core Features:

- Student Registration: Allows students to register with fullName, email, interests, and phone. Saves data to '/users/{uid}' in Firebase.
- Activity Submission: Form to submit activities with title, type, date, and description. Stores data in '/participated_events' in Firebase with 'Not-Verified' status.
- Dashboard: Displays submitted activities, showing title, date, type, and status (Verified or Not-Verified).
- Firebase Integration: Connects to Firebase using provided configuration. Ensures correct data structures for Faculty Hub.

## Style Guidelines:

- Primary color: A muted blue (#5DADE2) evoking trust and reliability, aligning with the app's function in handling student information.
- Background color: A very light blue (#F0F8FF), almost white, for a clean and calm user experience.
- Accent color: A contrasting orange (#E67E22) used to highlight important actions and notifications, catching user attention.
- Font pairing: 'Inter' (sans-serif) for body text, 'Space Grotesk' (sans-serif) for titles
- Use ShadCN UI components for consistent and modern UI elements (e.g., Cards, Buttons, Inputs).
- Use simple and clear icons from a library like Phosphor Icons to represent activity types and statuses.