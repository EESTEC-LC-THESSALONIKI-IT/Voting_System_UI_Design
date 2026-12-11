// How a role is shown in the UI. The backend uses USER / MODERATOR / ADMIN;
// plain users are shown as MEMBER (same as the sidebar user card).
const ROLE_LABELS = {
    ADMIN: 'ADMIN',
    MODERATOR: 'MODERATOR',
    USER: 'MEMBER',
}

export function roleLabel(role) {
    return ROLE_LABELS[role?.toUpperCase()] ?? 'MEMBER'
}
