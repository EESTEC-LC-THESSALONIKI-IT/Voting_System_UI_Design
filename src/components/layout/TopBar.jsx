import { useNavigate, useLocation } from 'react-router-dom'
import Icon from '../ui/Icon'
import { useAuth } from '../../hooks/useAuth'
import { navLabelForPath } from '../../config/nav'
import styles from './TopBar.module.css'
import Breadcrumb from '../ui/BreadCrumb'
import RoleTag from '../ui/RoleTag'
import SearchBar from '../ui/SearchBar'
import IconButton from '../ui/IconButton'
import useUiStore from '../../services/uiStore'

export default function Topbar() {
    const navigate = useNavigate()
    const { pathname } = useLocation()
    const { user } = useAuth()
    const section = navLabelForPath(pathname)
    const role = user?.role
    const openNav = useUiStore(s => s.openNav)

    return (
        <header className={styles.topbar}>
            <div className={styles.menuBtn}>
                <IconButton title="Menu" onClick={openNav}>
                    <Icon name="menu" size={16} />
                </IconButton>
            </div>
            <div className={styles.left}>
                <Breadcrumb items={['EESTEC', section]} />
                {role && <RoleTag role={role} />}
            </div>
            <SearchBar placeholder="Search members, events…" />
            <div className={styles.actions}>
                <span className={styles.bell}>
                <IconButton title="Notifications">
                    <Icon name="bell" size={15} />
                </IconButton>
                </span>
                <IconButton title="Account settings" onClick={() => navigate('/settings')}>
                    <Icon name="user" size={15} />
                </IconButton>
            </div>
        </header>
    )
}