import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HiMenu, HiX } from 'react-icons/hi';
import { FiSun, FiMoon } from 'react-icons/fi';
import './Navbar.css';

export default function Navbar() {
  const { user, token, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location]);

  // Apply dark mode to <html>
  useEffect(() => {
    if (darkMode) {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }, [darkMode]);

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <nav className={`navbar ${scrolled ? 'scrolled' : ''}`}>
      <div className="navbar-inner">
        <Link to={token ? '/dashboard' : '/'} className="navbar-brand">
          <div className="navbar-logo">FS</div>
          <div className="navbar-title">
            <span>Distributed</span> File Sharding
          </div>
        </Link>

        <div className="navbar-right">
          {/* Dark Mode Toggle */}
          <button
            className="theme-toggle"
            onClick={() => setDarkMode(!darkMode)}
            aria-label="Toggle dark mode"
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            <div className={`theme-toggle-track ${darkMode ? 'dark' : ''}`}>
              <div className="theme-toggle-icons">
                <FiSun className="theme-icon sun" />
                <FiMoon className="theme-icon moon" />
              </div>
              <div className="theme-toggle-thumb" />
            </div>
          </button>

          <button
            className="navbar-mobile-toggle"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <HiX /> : <HiMenu />}
          </button>
        </div>

        <div className={`navbar-links ${menuOpen ? 'open' : ''}`}>
          {token ? (
            <>
              <NavLink to="/dashboard" className={({ isActive }) => `navbar-link ${isActive ? 'active' : ''}`}>
                Dashboard
              </NavLink>
              <NavLink to="/upload" className={({ isActive }) => `navbar-link ${isActive ? 'active' : ''}`}>
                Upload
              </NavLink>
              <NavLink to="/files" className={({ isActive }) => `navbar-link ${isActive ? 'active' : ''}`}>
                My Files
              </NavLink>
              <div className="navbar-user">
                <div className="navbar-avatar">{getInitials(user?.name)}</div>
                <span className="navbar-username">{user?.name}</span>
                <button onClick={logout} className="navbar-logout">
                  Logout
                </button>
              </div>
            </>
          ) : (
            <>
              <NavLink to="/login" className="navbar-btn navbar-btn-outline">
                Log In
              </NavLink>
              <NavLink to="/signup" className="navbar-btn navbar-btn-primary">
                Sign Up
              </NavLink>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
