import styles from './Layout.module.css'

export default function Layout({ children }) {
    return (
        <div className={styles.shell}>
            <div className="bpGlow" />
            <div className="bpGrid" />
            {children}
        </div>
    )
}