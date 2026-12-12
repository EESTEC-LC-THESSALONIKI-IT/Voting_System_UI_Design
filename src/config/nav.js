import { ROUTES } from '../router/routes'

// Sidebar navigation, shared with the top bar breadcrumb.

export const NAV_PUBLIC = [
    {
        group: 'Overview',
        items: [
            { id: 'dashboard', label: 'Dashboard', icon: 'grid' },
            { id: 'events', label: 'Events', icon: 'calendar' },
            { id: 'announcements', label: 'Announcements', icon: 'message' },
        ]
    },
    {
        group: 'Details',
        items: [
            { id: 'polls', label: 'Polls', icon: 'check' },
            { id: 'settings', label: 'Settings', icon: 'settings' },
        ]
    },
]

export const NAV_PRIVILEGED = [
    {
        group: 'Admin',
        items: [
            { id: 'attendance', label: 'Attendance', icon: 'user-check' },
            { id: 'meetings', label: 'Meetings', icon: 'users' },
            { id: 'members', label: 'Members', icon: 'user' },
            { id: 'reports', label: 'Reports', icon: 'bar-chart' },
        ]
    }
]

export const NAV_ROUTE_MAP = {
    dashboard: ROUTES.DASHBOARD,
    events: ROUTES.EVENTS,
    announcements: ROUTES.ANNOUNCEMENTS,
    polls: ROUTES.POLLS,
    settings: ROUTES.SETTINGS,
    attendance: ROUTES.ATTENDANCE,
    meetings: ROUTES.MEETINGS,
    members: ROUTES.MEMBERS,
    reports: ROUTES.REPORTS,
}

// Nav item id for a pathname ('dashboard' when nothing matches).
// Sub-pages count as their section: '/polls/3/live' -> 'polls'.
export function navIdForPath(pathname) {
    return Object.entries(NAV_ROUTE_MAP).find(
        ([, route]) => pathname === route || (route !== '/' && pathname.startsWith(route + '/'))
    )?.[0] ?? 'dashboard'
}

// Nav item label for a pathname, e.g. '/polls' -> 'Polls'.
export function navLabelForPath(pathname) {
    const id = navIdForPath(pathname)
    const item = [...NAV_PUBLIC, ...NAV_PRIVILEGED]
        .flatMap(g => g.items)
        .find(i => i.id === id)
    return item?.label ?? 'Dashboard'
}
