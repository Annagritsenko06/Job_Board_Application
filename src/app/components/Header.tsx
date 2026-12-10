import { Link, useNavigate, useLocation } from 'react-router';
import { LogOut, Menu, X, User, FileText, ChevronDown, Building, Heart, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useUnread } from '../context/UnreadContext';
import { useCompany } from '../context/CompanyContext';
import { useState, useRef, useEffect } from 'react';
import { api } from '../lib/api';

export function Header() {
  const { user, logout, isAuthenticated } = useAuth();
  const { unreadCount, refreshUnreadCount } = useUnread();
  const { selectedCompanyId, setSelectedCompanyId, refreshKey } = useCompany(); 
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [companies, setCompanies] = useState<Array<{id: string, name: string, is_primary: boolean}>>([]);
  const [companyDropdownOpen, setCompanyDropdownOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const companyRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isAuthenticated) { return; }
    refreshUnreadCount();
 
    const interval = setInterval(refreshUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [isAuthenticated, refreshUnreadCount]);

 
  useEffect(() => {
    if (isAuthenticated && user?.role === 'recruiter') {
      api.get<Array<{id: string, name: string, is_primary: boolean}>>('/user/companies')
        .then((data) => {
          setCompanies(data);
          if (data.length > 0) {
            let companyToSelect = selectedCompanyId;
            
            if (!companyToSelect || !data.some(c => c.id === companyToSelect)) {
              const primaryCompany = data.find(c => c.is_primary) || data[0];
              companyToSelect = primaryCompany.id;
              setSelectedCompanyId(companyToSelect);
            }
          }
        })
        .catch(() => {});
    }
  }, [isAuthenticated, user?.role, selectedCompanyId, setSelectedCompanyId]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
      if (companyRef.current && !companyRef.current.contains(e.target as Node)) {
        setCompanyDropdownOpen(false);
      }
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSwitchCompany = async (companyId: string) => {
    try {
      console.log('Switching to company:', companyId);
      const response = await api.post('/user/switch-company', { company_id: companyId });
      console.log('Company switched successfully:', response);
      
      setSelectedCompanyId(companyId);
      
      setCompanyDropdownOpen(false);
      
      refreshUnreadCount();
      
    } catch (error) {
      console.error(' Failed to switch company:', error);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
    setProfileOpen(false);
  };

  const getMenuItems = () => {
    if (!isAuthenticated) return [];
    switch (user?.role) {
      case 'recruiter':
        return [
          { label: 'Вакансии', path: '/recruiter/jobs' },
          { label: 'Отклики', path: '/recruiter/applications' },
          { label: 'Собеседования', path: '/recruiter/interviews' },
          { label: 'Сообщения', path: '/recruiter/messages', unread: unreadCount },
          { label: 'На пересмотре', path: '/recruiter/review-jobs' },
          { label: 'Мои компании', path: '/recruiter/companies' },
          { label: 'Избранные', path: '/recruiter/favorites' },
          { label: 'Каталог', path: '/recruiter/directory' },
        ];
      case 'employer':
        return [
          { label: 'Обзор найма', path: '/employer/dashboard' },
          { label: 'Кандидаты', path: '/employer/candidates' },
          { label: 'Сообщения', path: '/employer/messages', unread: unreadCount },
          { label: 'Статистика', path: '/employer/stats' },
        ];
      case 'candidate':
        return [
          { label: 'Вакансии', path: '/jobs' },
          { label: 'Отклики', path: '/candidate/applications' },
          { label: 'Собеседования', path: '/candidate/interviews' },
          { label: 'Сообщения', path: '/candidate/messages', unread: unreadCount },
          { label: 'Избранное', path: '/candidate/favorites' },
        ];
      case 'admin':
        return [
          { label: 'Пользователи', path: '/admin/users' },
          { label: 'Компании', path: '/admin/companies' },
          { label: 'Регистрация', path: '/admin/register-user' },
          { label: 'Статистика', path: '/admin/stats' },
          { label: 'Аналитика', path: '/admin/analytics' },
        ];
      default:
        return [];
    }
  };

  const menuItems = getMenuItems();
  const isActive = (path: string) => location.pathname === path;

  const selectedCompanyName = companies.find(c => c.id === selectedCompanyId)?.name || 'Компания';

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center h-14 gap-3">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 shrink-0">
  <img 
    src="/logotip.png"  
    alt="Logo"
    className="w-44 h-44 object-contain"
  />
</Link>

          <nav className="hidden md:flex items-center gap-0.5 flex-1 flex-wrap">
            {menuItems.slice(0, 6).map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`relative px-2.5 py-1 rounded-md text-xs whitespace-nowrap transition-colors ${
                  isActive(item.path)
                    ? 'bg-orange-50 text-orange-600 font-medium'
                    : 'text-gray-600 hover:text-orange-600 hover:bg-gray-50'
                }`}
              >
                {item.label}
              </Link>
            ))}
            {menuItems.length > 6 && (
              <div className="relative" ref={moreRef}>
                <button
                  onClick={() => setMoreMenuOpen(!moreMenuOpen)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-md text-xs text-gray-600 hover:text-orange-600 hover:bg-gray-50 transition-colors"
                >
                  Еще
                  <ChevronDown className={`w-3 h-3 transition-transform ${moreMenuOpen ? 'rotate-180' : ''}`} />
                </button>
                {moreMenuOpen && (
                  <div className="absolute top-full left-0 mt-1 w-40 bg-white border border-gray-200 rounded-lg shadow-lg z-50 py-1">
                    {menuItems.slice(6).map((item) => (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={() => setMoreMenuOpen(false)}
                        className={`block px-3 py-2 text-xs hover:bg-gray-50 transition-colors ${
                          isActive(item.path)
                            ? 'bg-orange-50 text-orange-600 font-medium'
                            : 'text-gray-700'
                        }`}
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </nav>

          <div className="flex items-center gap-2 shrink-0 ml-auto">
            {isAuthenticated && user?.role === 'recruiter' && companies.length > 1 && (
              <div className="relative hidden md:block" ref={companyRef}>
                <button
                  onClick={() => setCompanyDropdownOpen(!companyDropdownOpen)}
                  className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100 rounded-md transition-colors border border-gray-200"
                >
                  <Building className="w-3.5 h-3.5" />
                  <span className="max-w-[100px] truncate">
                    {selectedCompanyName}
                  </span>
                  <ChevronDown className={`w-2.5 h-2.5 transition-transform ${companyDropdownOpen ? 'rotate-180' : ''}`} />
                </button>
                
                {companyDropdownOpen && (
                  <div className="absolute top-full right-0 mt-1 w-56 bg-white border border-gray-200 rounded-lg shadow-lg z-50 py-1">
                    <div className="px-3 py-1.5 text-xs text-gray-500 border-b border-gray-100">
                      Выберите компанию:
                    </div>
                    {companies.map((company) => (
                      <button
                        key={company.id}
                        onClick={() => handleSwitchCompany(company.id)}
                        className={`w-full text-left px-3 py-1.5 text-xs hover:bg-gray-50 transition-colors flex items-center justify-between ${
                          selectedCompanyId === company.id ? 'bg-orange-50 text-orange-700' : 'text-gray-700'
                        }`}
                      >
                        <span className="truncate">{company.name}</span>
                        {company.is_primary && (
                          <span className="text-[10px] bg-orange-100 text-orange-800 px-1.5 py-0.5 rounded">Основная</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            
            {isAuthenticated ? (
              <div className="hidden md:flex items-center gap-2">
               
                <div className="relative" ref={profileRef}>
                  <button
                    onClick={() => setProfileOpen(!profileOpen)}
                    className="flex items-center gap-1.5 px-1.5 py-0.5 rounded-md hover:bg-gray-100 transition-colors"
                  >
                    <img
                      src={user?.avatar || `https://ui-avatars.com/api/?name=${user?.name}&background=FF6B35&color=fff`}
                      alt={user?.name}
                      className="w-7 h-7 rounded-full"
                    />
                    <span className="text-xs font-medium text-gray-700 max-w-[80px] truncate">
                      {user?.name}
                    </span>
                    <ChevronDown className={`w-2.5 h-2.5 text-gray-500 transition-transform ${profileOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {profileOpen && (
                    <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                      {user?.role === 'candidate' && (
                        <>
                          <Link
                            to="/candidate/profile"
                            onClick={() => setProfileOpen(false)}
                            className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                          >
                            <User className="w-4 h-4" />
                            Мой профиль
                          </Link>
                          <Link
                            to="/candidate/resumes"
                            onClick={() => setProfileOpen(false)}
                            className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                          >
                            <FileText className="w-4 h-4" />
                            Мои резюме
                          </Link>
                          <div className="border-t border-gray-100 my-1" />
                        </>
                      )}
                      {user?.role === 'recruiter' && (
                        <>
                          <Link
                            to="/recruiter/profile"
                            onClick={() => setProfileOpen(false)}
                            className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                          >
                            <User className="w-4 h-4" />
                            Мой профиль
                          </Link>
                          <div className="border-t border-gray-100 my-1" />
                        </>
                      )}
                      {user?.role === 'employer' && (
                        <>
                          <Link
                            to="/employer/profile"
                            onClick={() => setProfileOpen(false)}
                            className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                          >
                            <User className="w-4 h-4" />
                            Мой профиль
                          </Link>
                          <div className="border-t border-gray-100 my-1" />
                        </>
                      )}
                      {user?.role === 'admin' && (
                        <>
                          <Link
                            to="/admin/profile"
                            onClick={() => setProfileOpen(false)}
                            className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                          >
                            <User className="w-4 h-4" />
                            Мой профиль
                          </Link>
                          <div className="border-t border-gray-100 my-1" />
                        </>
                      )}
                      <button
                        onClick={handleLogout}
                        className="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        Выйти
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Link to="/login" className="text-sm text-gray-700 hover:text-orange-600 transition-colors">
                  Войти
                </Link>
                <Link
                  to="/register"
                  className="px-3 py-1.5 text-sm bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg hover:from-red-600 hover:to-orange-600 transition-all"
                >
                  Регистрация
                </Link>
              </div>
            )}

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-gray-600"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-gray-200 bg-white px-4 py-4 space-y-2">
          {menuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center justify-between px-3 py-2 rounded-md text-sm ${
                isActive(item.path)
                  ? 'bg-orange-50 text-orange-600 font-medium'
                  : 'text-gray-700 hover:text-orange-600'
              }`}
            >
              <span>{item.label}</span>
            </Link>
          ))}

          {user?.role === 'candidate' && (
            <>
              <Link to="/candidate/resumes" onClick={() => setMobileMenuOpen(false)}
                className={`block px-3 py-2 rounded-md text-sm ${isActive('/candidate/resumes') ? 'bg-orange-50 text-orange-600 font-medium' : 'text-gray-700 hover:text-orange-600'}`}>
                Резюме
              </Link>
              <Link to="/candidate/profile" onClick={() => setMobileMenuOpen(false)}
                className={`block px-3 py-2 rounded-md text-sm ${isActive('/candidate/profile') ? 'bg-orange-50 text-orange-600 font-medium' : 'text-gray-700 hover:text-orange-600'}`}>
                Профиль
              </Link>
            </>
          )}

          {user?.role === 'recruiter' && (
            <Link to="/recruiter/profile" onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2 rounded-md text-sm ${isActive('/recruiter/profile') ? 'bg-orange-50 text-orange-600 font-medium' : 'text-gray-700 hover:text-orange-600'}`}>
              Мой профиль
            </Link>
          )}

          {user?.role === 'employer' && (
            <Link to="/employer/profile" onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2 rounded-md text-sm ${isActive('/employer/profile') ? 'bg-orange-50 text-orange-600 font-medium' : 'text-gray-700 hover:text-orange-600'}`}>
              Мой профиль
            </Link>
          )}

          {user?.role === 'admin' && (
            <Link to="/admin/profile" onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2 rounded-md text-sm ${isActive('/admin/profile') ? 'bg-orange-50 text-orange-600 font-medium' : 'text-gray-700 hover:text-orange-600'}`}>
              Мой профиль
            </Link>
          )}

          {isAuthenticated ? (
            <div className="pt-3 border-t border-gray-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <img src={user?.avatar} alt={user?.name} className="w-7 h-7 rounded-full" />
                <span className="text-sm text-gray-700">{user?.name}</span>
              </div>
              <button onClick={handleLogout} className="flex items-center gap-1 text-sm text-red-600">
                <LogOut className="w-4 h-4" />
                Выйти
              </button>
            </div>
          ) : (
            <div className="pt-3 border-t border-gray-200 flex gap-2">
              <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="flex-1 py-2 text-center text-sm border border-gray-300 rounded-lg">
                Войти
              </Link>
              <Link to="/register" onClick={() => setMobileMenuOpen(false)} className="flex-1 py-2 text-center text-sm bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg">
                Регистрация
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}