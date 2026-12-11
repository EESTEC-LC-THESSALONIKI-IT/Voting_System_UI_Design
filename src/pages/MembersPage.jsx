import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useMemberships, useCommittees } from '../hooks/useMembers'
import { useUsers } from '../hooks/useUsers'
import { isHiddenUser } from '../config/hiddenUsers'
import { fullName, userMatches } from '../utils/search'
import useAuthStore from '../services/authStore'
import styles from './MembersPage.module.css'

const formatDate = (d) => (d ? new Date(d).toLocaleDateString() : null)

// One card per user. `membership` is the committee membership to show
// (the selected committee's, or the user's first one under "All").
function MemberCard({ u, committeesOfUser, membership, isPrivileged }) {
    const [expanded, setExpanded] = useState(false)
    const name = fullName(u)

    return (
        <div className={`${styles.card} cornerMarks`}>
            <div className={styles.cardHeader}>
                <div className={styles.avatar}>
                    {name.charAt(0).toUpperCase()}
                </div>
                <div className={styles.info}>
                    <h3 className={styles.name}>{name}</h3>
                    <p className={styles.username}>@{u.username}</p>
                </div>
                <div className={styles.badges}>
                    {committeesOfUser.map(c => (
                        <span key={c} className={styles.badge}>{c}</span>
                    ))}
                    {isPrivileged && u.member_status && (
                        <span className={`${styles.badge} ${styles.badgeMuted}`}>
                            {u.member_status}
                        </span>
                    )}
                </div>
            </div>

            <div className={styles.divider} />

            <div className={styles.cardFooter}>
                <div className={styles.footerItem}>
                    <span className={styles.footerLabel}>Role</span>
                    <span className={styles.footerValue}>
                        {membership?.roleTitle ?? 'No committee'}
                    </span>
                </div>
                {u.discordTag && (
                    <div className={styles.footerItem}>
                        <span className={styles.footerLabel}>Discord</span>
                        <span className={styles.footerValue}>{u.discordTag}</span>
                    </div>
                )}
                {membership?.startDate && (
                    <div className={styles.footerItem}>
                        <span className={styles.footerLabel}>Since</span>
                        <span className={styles.footerValue}>{formatDate(membership.startDate)}</span>
                    </div>
                )}
                {membership?.endDate && (
                    <div className={styles.footerItem}>
                        <span className={styles.footerLabel}>Until</span>
                        <span className={styles.footerValue}>{formatDate(membership.endDate)}</span>
                    </div>
                )}
            </div>

            {/* Moderator/Admin only — expanded detail panel */}
            {isPrivileged && (
                <button
                    className={styles.expandBtn}
                    onClick={() => setExpanded(v => !v)}
                >
                    {expanded ? 'Hide Details ▲' : 'Show Details ▼'}
                </button>
            )}

            {expanded && isPrivileged && (
                <div className={styles.detailPanel}>
                    <div className={styles.detailGrid}>
                        {[
                            ['Email', u.email],
                            ['Phone', u.user_phone_num],
                            ['University', u.university],
                            ['Date of Birth', formatDate(u.dateOfBirth)],
                            ['System Role', u.loginProperty],
                            ['Member Status', u.member_status],
                        ].filter(([, v]) => v).map(([label, value]) => (
                            <div key={label} className={styles.detailItem}>
                                <span className={styles.footerLabel}>{label}</span>
                                <span className={`${styles.footerValue} ${label === 'System Role' ? styles.roleTag : ''}`}>
                                    {value}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}

export default function MembersPage() {
    const { user } = useAuthStore()
    const [searchParams, setSearchParams] = useSearchParams()
    const search = searchParams.get('search') ?? ''

    // Users are the source of the list: memberships only cover users who were
    // assigned to a committee, so "All" used to be empty when there were none.
    const { data: users, isLoading, isError } = useUsers()
    const { data: memberships } = useMemberships()
    const { data: committees } = useCommittees()
    const [activeCommittee, setActiveCommittee] = useState('All')

    // A new top-bar search looks across everyone, not just the selected committee.
    const [prevSearch, setPrevSearch] = useState(search)
    if (search !== prevSearch) {
        setPrevSearch(search)
        setActiveCommittee('All')
    }

    const isPrivileged = ['MODERATOR', 'ADMIN'].includes(user?.loginProperty)

    // Membership summaries carry no userId, only the username.
    const membershipsByUser = useMemo(() => {
        const map = {}
        for (const m of memberships ?? []) {
            (map[m.username] ??= []).push(m)
        }
        return map
    }, [memberships])

    const visible = (users ?? [])
        .filter(u => !isHiddenUser(u))
        .filter(u => activeCommittee === 'All'
            || (membershipsByUser[u.username] ?? []).some(m => m.committeeName === activeCommittee))
        .filter(u => userMatches(u, search))
        .sort((a, b) => fullName(a).localeCompare(fullName(b)))

    const clearSearch = () => setSearchParams({})

    return (
        <main className={styles.page}>
            <div className={styles.header}>
                <div>
                    <h1 className={styles.title}>Members</h1>
                    <p className={styles.subtitle}>Browse members by committee</p>
                </div>
                {isPrivileged && (
                    <span className={styles.adminBadge}>
                        {user?.loginProperty} VIEW
                    </span>
                )}
            </div>

            <div className={styles.filters}>
                <button
                    className={`${styles.filterBtn} ${activeCommittee === 'All' ? styles.filterActive : ''}`}
                    onClick={() => setActiveCommittee('All')}
                >
                    All
                </button>
                {committees?.map(c => (
                    <button
                        key={c.committeeName}
                        className={`${styles.filterBtn} ${activeCommittee === c.committeeName ? styles.filterActive : ''}`}
                        onClick={() => setActiveCommittee(c.committeeName)}
                    >
                        {c.committeeName}
                    </button>
                ))}
            </div>

            {search && (
                <div className={styles.searchNotice}>
                    Results for “{search}”
                    <button className={styles.clearBtn} onClick={clearSearch}>Clear ✕</button>
                </div>
            )}

            {activeCommittee !== 'All' && (
                <div className={`${styles.mandateCard} cornerMarks`}>
                    <span className={styles.mandateLabel}>Mandate</span>
                    <p className={styles.mandateText}>
                        {committees?.find(c => c.committeeName === activeCommittee)?.mandate}
                    </p>
                </div>
            )}

            <div className={styles.grid}>
                {isLoading && <p className={styles.state}>Loading members...</p>}
                {isError && <p className={styles.state}>Failed to load members.</p>}
                {!isLoading && !isError && visible.length === 0 && (
                    <p className={styles.state}>
                        {search ? 'No members match your search.' : 'No members in this committee.'}
                    </p>
                )}
                {visible.map(u => {
                    const own = membershipsByUser[u.username] ?? []
                    const membership = activeCommittee === 'All'
                        ? own[0]
                        : own.find(m => m.committeeName === activeCommittee)
                    const committeesOfUser = activeCommittee === 'All'
                        ? [...new Set(own.map(m => m.committeeName))]
                        : [activeCommittee]
                    return (
                        <MemberCard
                            key={u.id}
                            u={u}
                            committeesOfUser={committeesOfUser}
                            membership={membership}
                            isPrivileged={isPrivileged}
                        />
                    )
                })}
            </div>
        </main>
    )
}
