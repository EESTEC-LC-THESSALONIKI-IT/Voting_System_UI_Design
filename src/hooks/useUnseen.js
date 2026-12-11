import { useEffect, useMemo, useState } from 'react'
import { useEvents } from './useEvents'
import { useAnnouncements } from './useAnnouncements'
import { usePolls } from './usePolls'
import { useInbox } from './useReports'

/*
 * "Unseen" dots for the sidebar.
 *
 * For each section we keep, per user and in this browser (localStorage), the keys
 * of the items the user has already seen. Opening a section's page marks
 * everything currently in it as seen. A section gets a dot while it contains at
 * least one key that isn't in that set.
 *
 * Polls: a poll whose voting is open gets its own key per round
 * (`12:open:SECOND_ROUND`), so the dot comes back when voting (re)opens, which
 * is when members need to act.
 */

const storageKey = (userId) => `vms_seen_v1_${userId}`

function load(userId) {
    try {
        return JSON.parse(localStorage.getItem(storageKey(userId))) ?? {}
    } catch {
        return {}
    }
}

const idOf = (item) => String(item?.id ?? item?.Id)

const pollKey = (p) =>
    p.status === 'VOTING_OPEN' ? `${idOf(p)}:open:${p.currentRound}` : idOf(p)

// A closed/pending poll counts as seen if the user saw it in any state.
const pollSeen = (key, seen) =>
    seen.has(key) || (!key.includes(':') && [...seen].some(k => k.startsWith(`${key}:`)))

/**
 * @param userId       logged-in user id (dots are per user)
 * @param activeId     sidebar id of the page currently open ('events', ...)
 * @param withReports  only moderators/admins have the Reports page
 * @returns {{ events: boolean, announcements: boolean, polls: boolean, reports: boolean }}
 */
export function useUnseen(userId, activeId, withReports) {
    const { data: events } = useEvents()
    const { data: announcements } = useAnnouncements()
    const { data: polls } = usePolls()
    const { data: inbox } = useInbox(withReports ? userId : undefined)

    const [seen, setSeen] = useState(() => load(userId))
    useEffect(() => { setSeen(load(userId)) }, [userId])

    // Current keys per section
    const current = useMemo(() => ({
        events: (Array.isArray(events) ? events : []).map(idOf),
        announcements: (Array.isArray(announcements) ? announcements : []).map(idOf),
        polls: (Array.isArray(polls) ? polls : []).map(pollKey),
        reports: withReports && Array.isArray(inbox) ? inbox.map(idOf) : [],
    }), [events, announcements, polls, inbox, withReports])

    // Being on a section's page marks everything in it as seen (also items that
    // arrive while the page is open).
    useEffect(() => {
        if (!userId || !(activeId in current)) return
        const keys = current[activeId]
        const before = new Set(seen[activeId] ?? [])
        if (keys.every(k => before.has(k))) return
        const next = { ...seen, [activeId]: [...new Set([...before, ...keys])] }
        localStorage.setItem(storageKey(userId), JSON.stringify(next))
        setSeen(next)
    }, [userId, activeId, current, seen])

    return useMemo(() => {
        const result = {}
        for (const [section, keys] of Object.entries(current)) {
            if (section === activeId) { result[section] = false; continue }
            const set = new Set(seen[section] ?? [])
            result[section] = keys.some(k =>
                section === 'polls' ? !pollSeen(k, set) : !set.has(k))
        }
        return result
    }, [current, seen, activeId])
}
