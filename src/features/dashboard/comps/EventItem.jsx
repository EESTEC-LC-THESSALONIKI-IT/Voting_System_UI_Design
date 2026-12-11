import Icon from '../../../components/ui/Icon'
import styles from './EventItem.module.css'
import { eventTypeLabel } from '../../../config/eventTypes'

export default function EventItem({ event }) {
    // Extract date components from startTime
    const startDate = new Date(event.startTime)
    const month = startDate.toLocaleString('en-US', { month: 'short' }).toUpperCase()
    const day = startDate.getDate()
    const time = startDate.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    })

    return (
        <div className={styles.item}>
            <div className={styles.dateBlock}>
                <p className={styles.month}>{month}</p>
                <p className={styles.day}>{day}</p>
            </div>
            <div className={styles.body}>
                <p className={styles.title}>{event.title}</p>
                <div className={styles.meta}>
                    <span className={styles.metaItem}>
                        <Icon name="clock" size={10} /> {time}
                    </span>
                    <span className={styles.metaItem}>
                        <Icon name="mapPin" size={10} /> {event.hostingLC}
                    </span>
                </div>
            </div>
            <span className={styles.tag}>
                {eventTypeLabel(event.type)}
            </span>
        </div>
    )
}