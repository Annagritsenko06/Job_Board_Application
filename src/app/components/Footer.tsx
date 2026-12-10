import { Link } from 'react-router';
import { Mail, Phone, MapPin } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
         
          <div>
            <div className="flex items-center -my-12 -ml-4">  
            <Link to="/" className="flex items-center shrink-0">
              <img 
                src="/logo_white.png"  
                alt="Logo"
                className="w-44 h-44 object-contain"
              />
            </Link>
          </div>
            <p className="text-sm text-gray-400 mb-4">
              Современная платформа для поиска работы и найма персонала.
              Находите лучших специалистов и интересные вакансии.
            </p>
            <div className="space-y-2 text-sm">
              <a href="#about" className="block text-gray-400 hover:text-orange-500 transition-colors">
                О компании
              </a>
              <a href="#how-it-works" className="block text-gray-400 hover:text-orange-500 transition-colors">
                Как это работает
              </a>
              <a href="#faq" className="block text-gray-400 hover:text-orange-500 transition-colors">
                Часто задаваемые вопросы
              </a>
            </div>
          </div>
          
          <div>
            <h3 className="font-semibold text-white mb-4">Контакты</h3>
            <ul className="space-y-2 text-sm">
              <li className="flex items-start space-x-2">
                <Mail className="w-5 h-5 text-orange-500 flex-shrink-0 mt-0.5" />
                <a  className="hover:text-orange-500 transition-colors">
                  info@jobboard.ru
                </a>
              </li>
              <li className="flex items-start space-x-2">
                <Phone className="w-5 h-5 text-orange-500 flex-shrink-0 mt-0.5" />
                <a  className="hover:text-orange-500 transition-colors">
                  +375 (44) 123-45-67
                </a>
              </li>
              <li className="flex items-start space-x-2">
                <MapPin className="w-5 h-5 text-orange-500 flex-shrink-0 mt-0.5" />
                <span>г. Минск, ул. Шугаева, д. 1</span>
              </li>
            </ul>
          </div>

           

        </div>

        <div className="mt-8 pt-8 border-t border-gray-800 text-center text-sm text-gray-400">
          <p>&copy; {new Date().getFullYear()} JobBoard. Все права защищены.</p>
        </div>
      </div>
    </footer>
  );
}
