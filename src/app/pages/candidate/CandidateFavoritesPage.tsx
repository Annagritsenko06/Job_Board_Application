import { Heart } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { api } from '../../lib/api';
import { JobCard, ApiJob } from '../../components/JobCard';
import Pagination from '../../components/Pagination';

const PAGE_SIZE = 5;

interface FavoriteItem {
  id: string;
  job_id: string;
  job: ApiJob;
}

export function CandidateFavoritesPage() {
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    api.get<FavoriteItem[]>('/favorites/jobs')
      .then(setFavorites)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const handleRemove = async (jobId: string) => {
    try {
      await api.delete(`/favorites/jobs/${jobId}`);
      setFavorites(favorites.filter((f) => f.job_id !== jobId));
    } catch (e: any) {
      setError(e.message);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Избранные вакансии</h1>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : favorites.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
            <div className="w-24 h-24 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
              <Heart className="w-12 h-12 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              У вас пока нет избранных вакансий
            </h3>
            <p className="text-gray-600 mb-6">
              Добавляйте интересные вакансии в избранное, чтобы не потерять их
            </p>
            <Link
              to="/jobs"
              className="inline-flex px-6 py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg hover:from-red-600 hover:to-orange-600 transition-all"
            >
              Найти вакансии
            </Link>
          </div>
        ) : (
          <>
            <p className="text-gray-600 mb-6">
              Всего избранных: <span className="font-semibold text-gray-900">{favorites.length}</span>
            </p>
            <div className="space-y-4">
              {favorites.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).map((fav) => (
                <div key={fav.id} className="flex items-stretch gap-2">
                  <div className="flex-1 min-w-0">
                    {fav.job ? (
                      <JobCard  job={fav.job} showActions={false} />
                    ) : (
                      <div className="bg-white rounded-lg border border-gray-200 p-4 text-gray-500 text-sm">
                        Вакансия недоступна
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => handleRemove(fav.job_id)}
                    className="flex-shrink-0 self-center p-3 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Удалить из избранного"
                  >
                    <Heart className="w-5 h-5" fill="currentColor" />
                  </button>
                </div>
              ))}
            </div>
            <Pagination
              currentPage={currentPage}
              totalPages={Math.ceil(favorites.length / PAGE_SIZE)}
              onPageChange={setCurrentPage}
            />
          </>
        )}
      </div>
    </div>
  );
}
