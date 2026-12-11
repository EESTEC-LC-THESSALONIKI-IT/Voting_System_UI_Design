import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import Icon from './Icon'
import { getAll as getAllUsers } from '../../services/UsersApi'
import { getAllEvents } from '../../services/eventsApi'
import { isHiddenUser } from '../../config/hiddenUsers'
import { fullName, userMatches, eventMatches } from '../../utils/search'
import styles from './SearchBar.module.css'
import { eventTypeLabel } from '../../config/eventTypes'

const MAX_PER_GROUP = 5

// Top-bar search over members and events. Picking a result opens the
// Members/Events page filtered to it (?search=…).
export default function SearchBar({ placeholder = 'Search…' }) {
    const navigate = useNavigate()
    const [query, setQuery] = useState('')
    const [open, setOpen] = useState(false)
    const [highlight, setHighlight] = useState(0)

    const q = query.trim()
    // Same query keys as useUsers/useEvents, so the pages share this cache.
    // Only fetched once the user starts typing.
    const { data: users = [] } = useQuery({
        queryKey: ['users'], queryFn: getAllUsers, enabled: q.length > 0, staleTime: 5 * 60 * 1000,
    })
    const { data: events = [] } = useQuery({
        queryKey: ['events'], queryFn: getAllEvents, enabled: q.length > 0,
    })

    const results = q ? [
        ...users
            .filter(u => !isHiddenUser(u) && userMatches(u, q))
            .slice(0, MAX_PER_GROUP)
            .map(u => ({
                key: `u${u.id}`, group: 'Members', label: fullName(u), sub: `@${u.username}`,
                to: `/members?search=${encodeURIComponent(u.username)}`,
            })),
        ...events
            .filter(e => eventMatches(e, q))
            .slice(0, MAX_PER_GROUP)
            .map(e => ({
                key: `e${e.id}`, group: 'Events', label: e.title, sub: eventTypeLabel(e.type),
                to: `/events?search=${encodeURIComponent(e.title ?? '')}`,
            })),
    ] : []

    const go = (result) => {
        navigate(result.to)
        setQuery('')
        setOpen(false)
    }

    const onKeyDown = (e) => {
        if (e.key === 'Escape') {
            setOpen(false)
        } else if (e.key === 'ArrowDown' && results.length) {
            e.preventDefault()
            setHighlight(h => (h + 1) % results.length)
        } else if (e.key === 'ArrowUp' && results.length) {
            e.preventDefault()
            setHighlight(h => (h - 1 + results.length) % results.length)
        } else if (e.key === 'Enter' && results[highlight]) {
            go(results[highlight])
        }
    }

    return (
        <div className={styles.search}>
            <Icon name="search" size={13} className={styles.icon} />
            <input
                type="text"
                placeholder={placeholder}
                className={styles.input}
                value={query}
                onChange={e => { setQuery(e.target.value); setOpen(true); setHighlight(0) }}
                onFocus={() => setOpen(true)}
                onBlur={() => setOpen(false)}
                onKeyDown={onKeyDown}
                aria-label="Search members and events"
            />

            {open && q && (
                <div className={styles.dropdown}>
                    {results.length === 0 && <div className={styles.empty}>No results</div>}
                    {results.map((r, i) => (
                        <div key={r.key}>
                            {(i === 0 || results[i - 1].group !== r.group) && (
                                <div className={styles.groupLabel}>{r.group}</div>
                            )}
                            <button
                                type="button"
                                className={`${styles.result} ${i === highlight ? styles.active : ''}`}
                                // mousedown fires before the input's blur closes the list
                                onMouseDown={e => { e.preventDefault(); go(r) }}
                                onMouseEnter={() => setHighlight(i)}
                            >
                                <span className={styles.resultLabel}>{r.label}</span>
                                {r.sub && <span className={styles.resultSub}>{r.sub}</span>}
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
