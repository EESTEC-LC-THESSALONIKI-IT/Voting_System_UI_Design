import styles from './IconButton.module.css'

export default function IconButton({ children, hasNotification = false, onClick, title }) {
    return (
        <button type="button" className={styles.btn} onClick={onClick} title={title} aria-label={title}>
            {children}
            {hasNotification && <span className={styles.dot} />}
        </button>
    )
}
