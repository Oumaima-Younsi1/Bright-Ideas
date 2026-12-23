import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import logo from '../../assets/logo.png';
import styles from './Header.module.css';
import { logout, isLoggedIn } from '../../services/authService';

// Pages où le bouton ne doit pas apparaître
const AUTH_PAGES = ['/login', '/register', '/forgot-password'];

function Header() {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const showButton = !AUTH_PAGES.includes(location.pathname);

  return (
    <div className={styles.brandHeader}>
      <img src={logo} alt="Bright Ideas Logo" />

      {showButton &&
        (isLoggedIn() ? (
          <button className={styles.authButton} onClick={handleLogout}>
            Se déconnecter
          </button>
        ) : (
          <Link to="/login" className={styles.authButton}>
            Se connecter
          </Link>
        ))}
    </div>
  );
}

export default Header;