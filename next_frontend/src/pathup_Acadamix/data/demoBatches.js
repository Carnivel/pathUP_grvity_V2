/**
 * PathUp Acadamix — Demo / Sandbox Data
 * Pre-populated batches and student rosters for the interactive campus demo.
 */

export const DEMO_BATCHES = [
    { id: 1, name: 'B.Tech CSE · Semester 3', department: 'Computer Science', academic_year: '2026-27' },
    { id: 2, name: 'B.Tech ECE · Semester 5', department: 'Electronics', academic_year: '2026-27' },
    { id: 3, name: 'BBA · Semester 1', department: 'Management', academic_year: '2026-27' },
];

export const DEMO_ROSTER = {
    1: [
        { id: 1, roll_number: 'CSE2401', full_name: 'Aarav Nair', present: 18, late: 1, absent: 2, total_sessions: 21 },
        { id: 2, roll_number: 'CSE2402', full_name: 'Diya Menon', present: 14, late: 0, absent: 7, total_sessions: 21 },
        { id: 3, roll_number: 'CSE2403', full_name: 'Karthik Verma', present: 19, late: 1, absent: 1, total_sessions: 21 },
        { id: 4, roll_number: 'CSE2404', full_name: 'Sneha Krishnan', present: 13, late: 1, absent: 7, total_sessions: 21 },
        { id: 5, roll_number: 'CSE2405', full_name: 'Rohan Kulkarni', present: 20, late: 0, absent: 1, total_sessions: 21 },
        { id: 6, roll_number: 'CSE2406', full_name: 'Meera Iyer', present: 16, late: 2, absent: 3, total_sessions: 21 },
    ],
    2: [
        { id: 7, roll_number: 'ECE2301', full_name: 'Vikram Sharma', present: 15, late: 0, absent: 3, total_sessions: 18 },
        { id: 8, roll_number: 'ECE2302', full_name: 'Ananya Pillai', present: 11, late: 1, absent: 6, total_sessions: 18 },
        { id: 9, roll_number: 'ECE2303', full_name: 'Siddharth Rao', present: 17, late: 0, absent: 1, total_sessions: 18 },
    ],
    3: [
        { id: 10, roll_number: 'BBA2601', full_name: 'Priya Thomas', present: 10, late: 2, absent: 3, total_sessions: 15 },
        { id: 11, roll_number: 'BBA2602', full_name: 'Arjun Das', present: 8, late: 0, absent: 7, total_sessions: 15 },
        { id: 12, roll_number: 'BBA2603', full_name: 'Kavya Nambiar', present: 14, late: 1, absent: 0, total_sessions: 15 },
        { id: 13, roll_number: 'BBA2604', full_name: 'Rahul Gupta', present: 12, late: 0, absent: 3, total_sessions: 15 },
    ],
};

/** Subjects available in the demo per batch */
export const DEMO_SUBJECTS = {
    1: ['Data Structures & Algorithms', 'Database Management', 'Computer Networks', 'Operating Systems', 'Discrete Mathematics'],
    2: ['Signal Processing', 'VLSI Design', 'Electromagnetic Theory', 'Microprocessors', 'Control Systems'],
    3: ['Principles of Management', 'Business Communication', 'Financial Accounting', 'Microeconomics', 'Business Law'],
};

/** Period/slot labels */
export const PERIOD_LABELS = [
    'Period 1', 'Period 2', 'Period 3', 'Period 4',
    'Period 5', 'Period 6', 'Lab Session',
];

/** Institution types for the demo lead form */
export const INSTITUTION_TYPES = [
    { value: 'College', label: 'College / University' },
    { value: 'School', label: 'School (CBSE / ICSE / State Board)' },
    { value: 'Coaching', label: 'Coaching Institute' },
    { value: 'Polytechnic', label: 'Polytechnic / ITI' },
];

/** Student count ranges for the demo lead form */
export const STUDENT_COUNT_RANGES = [
    { value: 'Under 500', label: 'Under 500 Students' },
    { value: '500-2000', label: '500 – 2,000 Students' },
    { value: '2000-5000', label: '2,000 – 5,000 Students' },
    { value: '5000+', label: '5,000+ Students' },
];

/** Stats shown on the Acadamix landing page hero */
export const ACADAMIX_HERO_STATS = [
    { value: '75%', label: 'Threshold Tracking' },
    { value: 'Multi-Batch', label: 'Department Ready' },
    { value: 'CSV', label: 'Register Exports' },
];

/** FAQ items for the institution landing page */
export const ACADAMIX_FAQS = [
    {
        q: 'Is PathUp Acadamix built specifically for Indian institutions?',
        a: 'Yes. We handle Indian university-mandated 75% attendance rules, semester-based batches (odd/even), CBSE/state board structures, and generate registers formatted for Indian university audit submissions.',
    },
    {
        q: 'How does the 75% shortage alert work?',
        a: "After every attendance session, the system recalculates each student's cumulative percentage. Any student below the configured threshold is immediately flagged with a Shortage indicator, and coordinators can export shortage lists in CSV format (automated SMS/email alerts are on the roadmap).",
    },
    {
        q: 'Can multiple departments use it simultaneously?',
        a: 'Absolutely. Each department gets its own batches, subjects, and faculty assignments. Administrators see a unified dashboard across all departments.',
    },
    {
        q: 'Is there a free tier or trial?',
        a: 'The interactive demo portal is completely free — no sign-up required. For a dedicated institution workspace with real student data, contact us through the demo request form.',
    },
    {
        q: 'What data export formats are supported?',
        a: 'Currently we support CSV exports for attendance registers and eligibility lists. PDF export and direct university portal integration are on our roadmap.',
    },
];
