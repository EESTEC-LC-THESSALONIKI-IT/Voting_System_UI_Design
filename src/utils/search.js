// Shared matching used by the top-bar search and the Members/Events pages.

// /api/users returns the raw entity, so names come as first_name / last_name.
export const fullName = (user) =>
    [user?.first_name, user?.last_name].filter(Boolean).join(' ') || user?.username || ''

const includes = (values, query) => {
    const q = query.trim().toLowerCase()
    if (!q) return true
    return values.some(v => v?.toLowerCase().includes(q))
}

// Username, full name and Discord tag.
export const userMatches = (user, query) =>
    includes([user?.username, fullName(user), user?.discordTag], query)

// Title, hosting LC, type and description.
export const eventMatches = (event, query) =>
    includes([event?.title, event?.hostingLC, event?.type?.replace(/_/g, ' '), event?.description], query)
