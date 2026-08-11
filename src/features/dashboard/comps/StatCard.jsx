import Icon from '../../../components/ui/Icon'
import styles from './StatCard.module.css'

export default function StatCard({stat, iconName, animDelay = 0}) {
    return (
        <div
            className={`${styles.card} cornerMarks`}
            style={{animationDelay: `${animDelay}ms`}}
        >
            <div className={styles.icon}>
                <Icon name={iconName} size={16}/>
            </div>
            <p className={styles.label}>{stat.label}</p>
            <p className={styles.value}>{stat.value}</p>
            <span className={styles.delta}>{stat.delta}</span>
            <p className={styles.sub}>{stat.sub}</p>
        </div>
    )
}