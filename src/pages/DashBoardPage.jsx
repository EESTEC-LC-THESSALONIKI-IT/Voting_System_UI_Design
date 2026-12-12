import { useState, useEffect } from 'react'
import styles from './DashBoardPage.module.css'
import HeroWelcome from '../features/dashboard/comps/HeroWelcome'
import StatRow from '../features/dashboard/comps/StatRow'
import PollCard from '../features/dashboard/comps/PollCard'
import EventsCard from '../features/dashboard/comps/EventsCard'
import NoticeBoardCard from '../features/dashboard/comps/NoticeBoardCard'

import { fetchEvents, fetchAnnouncements, fetchStats, fetchPolls } from '../services/dashboardApi'

export default function DashboardPage() {
    const [events, setEvents]         = useState([])
    const [notices, setNotices]       = useState([])
    const [stats, setStats]           = useState([])
    const [polls, setPolls]           = useState([])
    const [loading, setLoading]       = useState(true)
    const [error, setError]           = useState(null)

    useEffect(() => {
        async function loadData() {
            try {
                const [eventsData, announcementsData, statsData, pollsData] = await Promise.all([
                    fetchEvents(),
                    fetchAnnouncements(),
                    fetchStats(),
                    fetchPolls(),
                ])
                setEvents(eventsData)
                setNotices(announcementsData)
                setStats(statsData)
                setPolls(pollsData)
            } catch (err) {
                console.error(err)
                setError('Could not load live data.')
            } finally {
                setLoading(false)
            }
        }
        loadData()
    }, [])

    return (
        <main className={styles.content}>
            <HeroWelcome />
            <StatRow stats={stats} />

            <div className={styles.mainGrid}>
                <PollCard polls={polls} />
                <div className={styles.sideColumn}>
                    <EventsCard events={events} loading={loading} error={error} />
                    <NoticeBoardCard notices={notices} loading={loading} error={error} />
                </div>
            </div>
        </main>
    )
}