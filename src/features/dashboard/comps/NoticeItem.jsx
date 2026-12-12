import styles from './NoticeIten.module.css'

export default function NoticeItem({ notice }) {
    return (
        <div className={styles.item}>
            <div className={styles.dot} style={{ background: notice.color }} />
            <div>
                <div className={styles.text}>
                    <strong>{notice.bold}</strong>
                    {notice.text && <><br />{notice.text}</>}
                </div>
                <div className={styles.time}>
                    {notice.time} · {notice.author}
                </div>
            </div>
        </div>
    )
}