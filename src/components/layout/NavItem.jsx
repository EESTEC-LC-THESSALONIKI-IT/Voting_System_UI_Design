import Icon from '../ui/Icon'
import styles from './NavItem.module.css'

const iconMap = {
    'grid': 'grid',
    'calendar': 'calendar',
    'check': 'check',
    'users': 'users',
    'message': 'message',
    'bar-chart': 'barChart',
    'settings': 'settings',
    'user-check': 'userCheck',
    'user': 'user',
}

export default function NavItem({ item, active, onSelect, hasNew = false }) {
    const isActive = active === item.id

    return (
        <button
            type="button"
            onClick={() => onSelect(item.id)}
            className={`${styles.item} ${isActive ? styles.active : ''}`}
        >
            {isActive && <span className={styles.activeBg} />}
            {isActive && <span className={styles.indicator} />}
            <Icon name={iconMap[item.icon]} className={styles.icon} />
            <span className={styles.label}>{item.label}</span>
            {item.chip && <span className={styles.chip}>{item.chip}</span>}
            {hasNew && <span className={styles.dot} title="New since your last visit" aria-label="new" />}
        </button>
    )
}