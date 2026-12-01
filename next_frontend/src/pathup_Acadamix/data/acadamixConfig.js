/**
 * PathUp Acadamix — Institution-facing configuration
 * Branding, nav links, and product module catalog for the institution version.
 */

export const ACADAMIX_BRAND = {
    name: 'PathUp',
    badge: 'Acadamix',
    tagline: 'Campus Management Suite for Indian Institutions',
    description:
        'Attendance tracking, batch management, timetable coordination, and fee workflows — built for Indian colleges, schools, and coaching centers.',
    logo: '/new_logo.png',
    studentSiteUrl: '/',
    demoAnchor: '#request-demo',
};

export const ACADAMIX_NAV_LINKS = [
    { label: 'Overview', href: '/solutions', icon: 'LayoutDashboard' },
    { label: 'Attendance Portal', href: '/campus', icon: 'CheckCircle2' },
    { label: 'Resources', href: '/solutions#request-demo', icon: 'BookOpen' },
];

export const ACADAMIX_FOOTER_PRODUCT_LINKS = [
    { label: 'Attendance System', href: '/campus' },
    { label: 'Batch Management', href: '/solutions#modules' },
    { label: 'Timetables & Exams', href: '/solutions#modules' },
    { label: 'Fee Tracking', href: '/solutions#modules' },
    { label: 'CSV Export & Reports', href: '/campus' },
];

export const ACADAMIX_FOOTER_RESOURCE_LINKS = [
    { label: 'Request Demo', href: '/solutions#request-demo' },
    { label: 'Live Demo Portal', href: '/campus' },
    { label: 'Pricing & Plans', href: '/solutions' },
    { label: 'About PathUp', href: '/about' },
];

export const ACADAMIX_FOOTER_STUDENT_LINKS = [
    { label: 'Student Platform', href: '/' },
    { label: 'College Finder', href: '/colleges' },
    { label: 'Student Tools', href: '/tools' },
    { label: 'Cutoff Predictor', href: '/predictor' },
];

export const ACADAMIX_LOCATIONS = [
    { city: 'Kochi' },
    { city: 'Alappuzha' },
    { city: 'Trivandrum' },
];
