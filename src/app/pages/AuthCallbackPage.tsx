import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router';


export function AuthCallbackPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const error = params.get('error');

    if (error) {
      if (error === 'account_deactivated') {
        navigate('/login?error=account_deactivated');
      } else {
        navigate('/login?error=google_auth_failed');
      }
      return;
    }

    fetch('/api/auth/me', { credentials: 'include' })
      .then(async (response) => {
        if (!response.ok) throw new Error('Google authentication failed');
        return response.json();
      })
      .then(json => {
        const user = json.data;
        if (!user) throw new Error('Authenticated user was not returned');
        localStorage.setItem('user', JSON.stringify(user));
        const userRole = user.role;
        if (userRole === 'recruiter') navigate('/recruiter/jobs');
        else if (userRole === 'admin') navigate('/admin/users');
        else if (userRole === 'employer') navigate('/employer/dashboard');
        else navigate('/jobs');
      })
      .catch(() => navigate('/login?error=google_auth_failed'));
  }, [navigate, params]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-600">Выполняется вход через Google...</p>
      </div>
    </div>
  );
}
