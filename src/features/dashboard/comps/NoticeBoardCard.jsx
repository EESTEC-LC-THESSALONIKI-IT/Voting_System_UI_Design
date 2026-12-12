import Card from '../../../components/ui/Card'
import NoticeItem from './NoticeItem'
import styles from './NoticedBoardCard.module.css'

// Shows only the newest announcement (the API returns them newest first)
export default function NoticeBoardCard({ notices, loading, error }) {
    if (loading) return <Card title="Notice Board" subtitle="Latest announcements"><p>Loading...</p></Card>
    if (error)   return <Card title="Notice Board" subtitle="Latest announcements"><p>{error}</p></Card>

    return (
        <Card title="Notice Board" subtitle="Latest announcements" action="Post" animDelay={430}>
            <div className={styles.list}>
                {notices.length > 0
                    ? <NoticeItem notice={notices[0]} />
                    : <p>No announcements.</p>}
            </div>
        </Card>
    )
}