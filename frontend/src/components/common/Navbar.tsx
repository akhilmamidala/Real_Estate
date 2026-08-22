import React, { useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import ThemeToggle from './ThemeToggle';

const navLinks = [
  { path: '/', label: 'Home' },
  { path: '/properties', label: 'Properties' },
  { path: '/ai-hub', label: 'AI Hub' },
  { path: '/about', label: 'About' },
  { path: '/contact', label: 'Contact' },
];

const Navbar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = React.useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const isActive = (path: string) => {
    if (path === '/' && location.pathname === '/') return true;
    if (path !== '/' && location.pathname.startsWith(path)) return true;
    return false;
  };

  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  const handleLogout = () => {
    logout();
    closeMobileMenu();
    setIsUserMenuOpen(false);
    navigate('/');
  };

  // Close user menu when clicking outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Initials avatar
  const initials = user?.name
    ? user.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()
    : '?';

  return (
    <>
    {/* Skip-to-main-content — keyboard accessibility */}
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[9999] focus:bg-accent focus:text-accent-foreground focus:font-manrope focus:font-bold focus:px-4 focus:py-2 focus:rounded-lg focus:shadow-lg"
    >
      Skip to main content
    </a>
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur-md"
    >
      <div className="max-w-[1280px] mx-auto px-8 flex items-center justify-between h-20">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-3 shrink-0" onClick={closeMobileMenu}>
          <img src="/logo.png" alt="BuildEstate" width="36" height="36" className="h-9 w-auto" />
          <span className="font-fraunces text-2xl font-bold text-foreground">BuildEstate</span>
        </Link>

        {/* Desktop nav links */}
        <div className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`font-manrope transition-[color] ${
                isActive(link.path)
                  ? 'text-accent font-semibold'
                  : 'text-muted-foreground hover:text-accent'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Desktop right side */}
        <div className="hidden md:flex items-center gap-3">
          <ThemeToggle />

          {isAuthenticated && user ? (
            <>
              <Link
                to="/add-property"
                className="bg-accent text-accent-foreground font-manrope font-bold px-5 py-2 rounded-xl hover:brightness-90 transition-[filter,box-shadow,transform] hover:shadow-md active:scale-[0.96]"
              >
                + List Property
              </Link>

              {/* User avatar dropdown */}
              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => setIsUserMenuOpen((v) => !v)}
                  aria-expanded={isUserMenuOpen}
                  aria-label="User menu"
                  className="flex items-center gap-2 pl-1 pr-3 py-1 rounded-xl hover:bg-muted transition-[background-color,border-color] border border-transparent hover:border-border active:scale-[0.96]"
                >
                  <div className="w-8 h-8 rounded-lg bg-accent text-accent-foreground font-manrope font-bold text-xs flex items-center justify-center shrink-0">
                    {initials}
                  </div>
                  <span className="font-manrope font-semibold text-foreground max-w-[100px] truncate">
                    {user.name.split(' ')[0]}
                  </span>
                  <span className="font-material-icons text-muted-foreground text-lg" aria-hidden="true">
                    {isUserMenuOpen ? 'expand_less' : 'expand_more'}
                  </span>
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-52 bg-card border border-border rounded-2xl shadow-xl py-2 z-50">
                    <div className="px-4 py-2.5 border-b border-border mb-1">
                      <p className="font-manrope text-xs text-muted-foreground">Signed in as</p>
                      <p className="font-manrope text-sm font-semibold text-foreground truncate">{user.email}</p>
                    </div>
                    {[
                      { to: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
                      { to: '/my-listings', icon: 'home_work', label: 'My Listings' },
                    ].map(({ to, icon, label }) => (
                      <Link
                        key={to}
                        to={to}
                        onClick={() => setIsUserMenuOpen(false)}
                        className={`flex items-center gap-2.5 px-4 py-2.5 font-manrope text-sm transition-[background-color,color] mx-1 rounded-xl ${
                          isActive(to) ? 'text-accent font-semibold bg-muted' : 'text-muted-foreground hover:bg-muted hover:text-accent'
                        }`}
                      >
                        <span className="font-material-icons text-base" aria-hidden="true">{icon}</span>
                        {label}
                      </Link>
                    ))}
                    <div className="border-t border-border mt-1 pt-1">
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 font-manrope text-sm text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-[background-color,color] mx-1 rounded-xl"
                        style={{ width: 'calc(100% - 8px)' }}
                      >
                        <span className="font-material-icons text-base" aria-hidden="true">logout</span>
                        Logout
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link
                to="/signin"
                className="font-manrope font-semibold text-muted-foreground hover:text-accent transition-[color] px-4 py-2"
              >
                Sign In
              </Link>
              <Link
                to="/signup"
                className="bg-accent text-accent-foreground font-manrope font-bold px-6 py-2 rounded-xl hover:brightness-90 transition-[filter,box-shadow] hover:shadow-md active:scale-[0.96]"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="md:hidden flex items-center gap-2">
          <ThemeToggle />
          <button
            className="p-2 text-muted-foreground hover:text-accent transition-[color]"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={isMobileMenuOpen}
          >
            <span className="font-material-icons text-2xl" aria-hidden="true">
              {isMobileMenuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden absolute top-20 left-0 w-full bg-card border-b border-border shadow-lg py-4 px-8 flex flex-col gap-1">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`font-manrope text-base py-2.5 transition-[color] ${
                isActive(link.path) ? 'text-accent font-semibold' : 'text-muted-foreground'
              }`}
              onClick={closeMobileMenu}
            >
              {link.label}
            </Link>
          ))}

          <div className="border-t border-border mt-2 pt-3 flex flex-col gap-1">
            {isAuthenticated && user ? (
              <>
                <p className="font-manrope text-xs text-muted-foreground mb-1">
                  Signed in as <span className="font-semibold text-foreground">{user.name}</span>
                </p>
                <Link to="/dashboard" className="font-manrope text-base py-2.5 text-muted-foreground hover:text-accent transition-[color]" onClick={closeMobileMenu}>Dashboard</Link>
                <Link to="/my-listings" className="font-manrope text-base py-2.5 text-muted-foreground hover:text-accent transition-[color]" onClick={closeMobileMenu}>My Listings</Link>
                <Link
                  to="/add-property"
                  className="mt-2 bg-accent text-accent-foreground font-manrope font-bold text-sm px-6 py-3 rounded-lg hover:brightness-90 transition-all text-center"
                  onClick={closeMobileMenu}
                >
                  + List Property
                </Link>
                <button onClick={handleLogout} className="font-manrope text-base py-2.5 text-left text-muted-foreground hover:text-destructive transition-[color]">
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/signin" className="font-manrope font-semibold text-base py-2.5 text-muted-foreground" onClick={closeMobileMenu}>Sign In</Link>
                <Link
                  to="/signup"
                  className="mt-2 bg-accent text-accent-foreground font-manrope font-bold text-sm px-6 py-3 rounded-lg hover:brightness-90 transition-all text-center"
                  onClick={closeMobileMenu}
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </motion.nav>
    </>
  );
};

export default Navbar;
