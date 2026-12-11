import styles from './RoleTag.module.css'
import { roleLabel } from '../../config/roles'

// Shows ADMIN / MODERATOR / MEMBER for the backend role USER / MODERATOR / ADMIN.
export default function RoleTag({ role }) {
    const variant = role?.toLowerCase()
    return (
        <span className={`${styles.tag} ${styles[variant] ?? ''}`}>
      {roleLabel(role)}
    </span>
    )
}
