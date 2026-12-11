// Accounts that stay in the database but are never listed in the UI
// (Members page, top-bar search). Do not delete them: they may be referenced
// by votes / attendance records.
export const HIDDEN_USERNAMES = ['jdoe', 'admin']

export const isHiddenUser = (user) =>
    HIDDEN_USERNAMES.includes(user?.username?.toLowerCase())
