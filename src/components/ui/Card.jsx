import styles from './Card.module.css'

export default function Card({ title, subtitle, action, onActionClick, children, animDelay = 0 }) {
    return (
        <div className={`${styles.card} glassPanel`} style={{ animationDelay: `${animDelay}ms` }}>
            {(title || action) && (
                <div className={styles.header}>
                    <div className={styles.headerText}>
                        {title && <div className={styles.title}>{title}</div>}
                        {subtitle && <div className={styles.subtitle}>{subtitle}</div>}
                    </div>
                    {action && (
                        <button type="button" className={styles.action} onClick={onActionClick}>
                            {action}
                        </button>
                    )}
                </div>
            )}
            {children}
        </div>
    )
}
