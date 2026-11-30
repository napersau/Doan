import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { AREA_BY_ROLE, STAFF_AREAS } from '../../constants/navigation';
import Brand from '../common/Brand';
import AccountMenu from './AccountMenu';
import NotificationBell from './NotificationBell';

/** Các mục của trang chủ. Khi đã đăng nhập (có thêm lối tắt tài khoản) chỉ giữ các mục chính để thanh điều hướng không tràn. */
const SECTIONS = [
  { href: '/#about', label: 'Giới thiệu' },
  { href: '/#services', label: 'Dịch vụ' },
  { href: '/#process', label: 'Quy trình khám' },
  { href: '/#availability', label: 'Lịch trống', guestOnly: true },
  { href: '/#faq', label: 'Hỏi đáp', guestOnly: true },
];

/** Lối tắt của chủ nuôi (các trang chính trong cổng khách hàng). */
const OWNER_SHORTCUTS = [
  { to: '/portal/pets', label: 'Thú cưng của tôi', icon: '🐾' },
  { to: '/portal/appointments', label: 'Lịch hẹn của tôi', icon: '🗓️' },
];

export default function Header() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const menuButton = useRef(null); const header = useRef(null);
  const location = useLocation();
  const closeMenu = () => { setMenuOpen(false); setAccountOpen(false); };
  const changeAccount = useCallback((open) => { setAccountOpen(open); if (open) setMenuOpen(false); }, []);
  useEffect(() => { setMenuOpen(false); setAccountOpen(false); }, [location.pathname, location.search, location.hash, user?.id]);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const outside = (event) => { if (!header.current?.contains(event.target)) setMenuOpen(false); };
    const escape = (event) => { if (event.key === 'Escape') { setMenuOpen(false); menuButton.current?.focus(); } };
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [menuOpen]);

  const isOwner = user?.role === 'PET_OWNER';
  const staffArea = user && !isOwner ? STAFF_AREAS[AREA_BY_ROLE[user.role]] : null;
  const sections = SECTIONS.filter((item) => !user || !item.guestOnly);

  return (
    <header className="site-header" ref={header}>
      <div className="container nav-wrap">
        <Brand href="/" onClick={closeMenu} />
        <nav id="site-navigation" className={`main-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Điều hướng chính">
          {sections.map((item) => <a href={item.href} onClick={closeMenu} key={item.href}>{item.label}</a>)}
          {isOwner && OWNER_SHORTCUTS.map((item) => (
            <NavLink className="nav-shortcut" to={item.to} onClick={closeMenu} key={item.to}><span aria-hidden="true">{item.icon}</span>{item.label}</NavLink>
          ))}
          {isOwner && <NavLink className="nav-shortcut mobile-only" to="/portal/notifications" onClick={closeMenu}><span aria-hidden="true">🔔</span>Thông báo</NavLink>}
          {!staffArea && <Link className="nav-shortcut mobile-only nav-primary" to="/portal/booking" onClick={closeMenu}><span aria-hidden="true">📅</span>Đặt lịch khám</Link>}
          {staffArea && <Link className="nav-shortcut mobile-only nav-primary" to={staffArea.home} onClick={closeMenu}>Vào {staffArea.title.toLowerCase()}</Link>}
          {!user && <Link className="mobile-auth-link" to="/auth/login" onClick={closeMenu}>Đăng nhập</Link>}
          {!user && <Link className="mobile-auth-link" to="/auth/register" onClick={closeMenu}>Đăng ký tài khoản</Link>}
        </nav>
        <div className="nav-actions">
          {!user && <Link className="sign-in" to="/auth/login">Đăng nhập</Link>}
          {isOwner && <NotificationBell allPath="/portal/notifications" />}
          {staffArea
            ? <Link className="button button-primary button-small header-booking" to={staffArea.home} onClick={closeMenu}>Vào khu vực làm việc</Link>
            : <Link className="button button-primary button-small header-booking" to="/portal/booking" onClick={closeMenu}>Đặt lịch khám <span aria-hidden="true">🐾</span></Link>}
          {user && <AccountMenu open={accountOpen} onOpenChange={changeAccount} />}
          <button ref={menuButton} className="menu-toggle" type="button" aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'} aria-expanded={menuOpen} aria-controls="site-navigation" onClick={() => { setMenuOpen((current) => !current); setAccountOpen(false); }}><span /><span /><span /></button>
        </div>
      </div>
    </header>
  );
}
