/**
 * PathUp Acadamix — Campus ERP Module Catalog
 * All product modules offered to institutions.
 */

import {
    CheckCircle2, Users, Calendar, IndianRupee, Download, Bell,
    BarChart3, Shield, Wifi, GraduationCap
} from 'lucide-react';

export const CAMPUS_MODULES = [
    {
        id: 'attendance',
        icon: CheckCircle2,
        title: 'Period-Wise Attendance & 75% Alerts',
        desc: 'Mark batch or subject attendance in seconds, auto-calculate semester %, and flag students falling below the threshold.',
        category: 'core',
    },
    {
        id: 'batches',
        icon: Users,
        title: 'Batch & Student Rosters',
        desc: 'Organize departments, semesters, roll numbers, and student contacts across colleges, schools, and coaching centers.',
        category: 'core',
    },
    {
        id: 'export',
        icon: Download,
        title: 'One-Click CSV Registers',
        desc: 'Download audit-ready monthly attendance registers and eligibility lists for university submissions.',
        category: 'reporting',
    },
];

/** Upcoming / planned modules for future roadmap display */
export const CAMPUS_MODULES_UPCOMING = [
    {
        id: 'timetable',
        icon: Calendar,
        title: 'Timetables & Exam Rosters',
        desc: 'Coordinate faculty periods, lab batches, and internal exam schedules without spreadsheet conflicts.',
        category: 'core',
        badge: 'Planned',
    },
    {
        id: 'fees',
        icon: IndianRupee,
        title: 'Fee & Receipt Tracking',
        desc: 'Track annual tuition installments, pending balances, and export clean financial summaries.',
        category: 'finance',
        badge: 'Planned',
    },
    {
        id: 'alerts',
        icon: Bell,
        title: 'Automated Shortage Alerts',
        desc: 'Notify students and coordinators automatically before university exam eligibility locks.',
        category: 'core',
        badge: 'Coming Soon',
    },
    {
        id: 'analytics',
        icon: BarChart3,
        title: 'Analytics Dashboard',
        desc: 'Visualize attendance trends, batch comparisons, and department-level insights with exportable charts.',
        category: 'analytics',
        badge: 'Coming Soon',
    },
    {
        id: 'parent-portal',
        icon: Shield,
        title: 'Parent Portal & SMS Alerts',
        desc: 'Give parents real-time visibility into attendance records with configurable SMS/WhatsApp shortage alerts.',
        category: 'communication',
        badge: 'Coming Soon',
    },
    {
        id: 'biometric',
        icon: Wifi,
        title: 'Biometric & RFID Integration',
        desc: 'Connect hardware attendance devices for automated session marking in labs and lecture halls.',
        category: 'hardware',
        badge: 'Coming Soon',
    },
    {
        id: 'placement',
        icon: GraduationCap,
        title: 'Placement Cell Module',
        desc: 'Manage company drives, student registrations, offer letters, and placement statistics from one dashboard.',
        category: 'placements',
        badge: 'Coming Soon',
    },
];

/** Module categories for filter UI */
export const MODULE_CATEGORIES = [
    { id: 'all', label: 'All Modules' },
    { id: 'core', label: 'Core' },
    { id: 'finance', label: 'Finance' },
    { id: 'reporting', label: 'Reporting' },
    { id: 'analytics', label: 'Analytics' },
    { id: 'communication', label: 'Communication' },
];
