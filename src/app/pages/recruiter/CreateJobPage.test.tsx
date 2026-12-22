import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CreateJobPage } from './CreateJobPage';

const mocks = vi.hoisted(() => ({
  apiGet: vi.fn(),
  apiPost: vi.fn(),
  navigate: vi.fn(),
  setSelectedCompanyId: vi.fn()
}));

vi.mock('../../lib/api', () => ({
  api: {
    get: mocks.apiGet,
    post: mocks.apiPost
  }
}));

vi.mock('../../context/CompanyContext', () => ({
  useCompany: () => ({
    selectedCompanyId: 'company-1',
    setSelectedCompanyId: mocks.setSelectedCompanyId
  })
}));

vi.mock('react-router', () => ({
  useNavigate: () => mocks.navigate
}));

describe('CreateJobPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.apiGet.mockResolvedValue([
      { id: 'company-1', name: 'Тестовая компания', is_primary: true }
    ]);
  });

  it('uses the selected company and fills the form with an AI draft', async () => {
    mocks.apiPost.mockResolvedValue({
      description: 'Описание вакансии',
      requirements: 'Требования',
      responsibilities: 'Обязанности',
      benefits: '',
      skills: ['React', 'TypeScript']
    });

    render(<CreateJobPage />);
    await screen.findByDisplayValue('Тестовая компания');
    fireEvent.change(screen.getByPlaceholderText('Senior Frontend Developer'), {
      target: { value: 'Frontend-разработчик' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Помочь с описанием' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Черновик готов');
    expect(mocks.apiPost).toHaveBeenCalledWith('/jobs/ai-draft', expect.objectContaining({
      title: 'Frontend-разработчик',
      experience_years_min: null,
      experience_years_max: null
    }));
    expect(screen.getByPlaceholderText('Опишите вакансию...')).toHaveValue('Описание вакансии');
    expect(screen.getByPlaceholderText('Каждое требование с новой строки...')).toHaveValue('Требования');
    expect(screen.getByPlaceholderText('Каждая обязанность с новой строки...')).toHaveValue('Обязанности');
    expect(screen.getByPlaceholderText('React, TypeScript, Node.js')).toHaveValue('React, TypeScript');
  });

  it('does not request an AI draft when the experience range is inverted', async () => {
    render(<CreateJobPage />);
    await screen.findByDisplayValue('Тестовая компания');
    fireEvent.change(screen.getByPlaceholderText('Senior Frontend Developer'), {
      target: { value: 'Frontend-разработчик' }
    });
    fireEvent.change(screen.getByLabelText('Опыт от (лет)'), { target: { value: '4' } });
    fireEvent.change(screen.getByLabelText('Опыт до (лет)'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Помочь с описанием' }));

    expect(await screen.findByText('Минимальный опыт не может быть больше максимального.')).toBeInTheDocument();
    expect(mocks.apiPost).not.toHaveBeenCalled();
  });

  it('rejects experience above 15 years', async () => {
    render(<CreateJobPage />);
    await screen.findByDisplayValue('Тестовая компания');

    const minInput = screen.getByLabelText('Опыт от (лет)');
    const maxInput = screen.getByLabelText('Опыт до (лет)');
    expect(minInput).toHaveAttribute('max', '15');
    expect(maxInput).toHaveAttribute('max', '15');

    fireEvent.change(screen.getByPlaceholderText('Senior Frontend Developer'), {
      target: { value: 'Frontend-разработчик' }
    });
    fireEvent.change(maxInput, { target: { value: '16' } });
    fireEvent.click(screen.getByRole('button', { name: 'Помочь с описанием' }));

    expect(await screen.findByText('Опыт работы должен быть целым числом от 0 до 15 лет.')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Минск'), { target: { value: 'Минск' } });
    fireEvent.change(screen.getByPlaceholderText('Программист-инженер'), {
      target: { value: 'Разработчик' }
    });
    fireEvent.change(screen.getByPlaceholderText('Опишите вакансию...'), {
      target: { value: 'Описание вакансии' }
    });
    fireEvent.change(screen.getByPlaceholderText('Каждое требование с новой строки...'), {
      target: { value: 'Требование' }
    });
    fireEvent.change(screen.getByPlaceholderText('Каждая обязанность с новой строки...'), {
      target: { value: 'Обязанность' }
    });
    fireEvent.submit(screen.getByRole('button', { name: 'Создать вакансию' }).closest('form')!);

    expect(await screen.findByText('Опыт работы должен быть целым числом от 0 до 15 лет.')).toBeInTheDocument();
    expect(mocks.apiPost).not.toHaveBeenCalled();
  });

  it('submits the experience interval and normalized skills', async () => {
    mocks.apiPost.mockResolvedValue({});

    render(<CreateJobPage />);
    await screen.findByDisplayValue('Тестовая компания');
    fireEvent.change(screen.getByPlaceholderText('Senior Frontend Developer'), {
      target: { value: 'Frontend-разработчик' }
    });
    fireEvent.change(screen.getByPlaceholderText('Минск'), { target: { value: 'Минск' } });
    fireEvent.change(screen.getByPlaceholderText('Программист-инженер'), {
      target: { value: 'Средний уровень' }
    });
    fireEvent.change(screen.getByPlaceholderText('Опишите вакансию...'), {
      target: { value: 'Разработка интерфейса.' }
    });
    fireEvent.change(screen.getByPlaceholderText('Каждое требование с новой строки...'), {
      target: { value: 'Опыт с React.' }
    });
    fireEvent.change(screen.getByPlaceholderText('Каждая обязанность с новой строки...'), {
      target: { value: 'Разрабатывать интерфейс.' }
    });
    fireEvent.change(screen.getByLabelText('Опыт от (лет)'), { target: { value: '4' } });
    fireEvent.change(screen.getByLabelText('Опыт до (лет)'), { target: { value: '6' } });
    fireEvent.change(screen.getByPlaceholderText('React, TypeScript, Node.js'), {
      target: { value: ' React, TypeScript, , Node.js ' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Создать вакансию' }));

    await waitFor(() => {
      expect(mocks.apiPost).toHaveBeenCalledWith('/jobs', expect.objectContaining({
        company_id: 'company-1',
        experience_years_min: 4,
        experience_years_max: 6,
        skills: ['React', 'TypeScript', 'Node.js']
      }));
      expect(mocks.navigate).toHaveBeenCalledWith('/recruiter/jobs');
    });
  });

  it('shows an error and disables submission when no company is assigned', async () => {
    mocks.apiGet.mockResolvedValue([]);

    render(<CreateJobPage />);

    expect(await screen.findByText('К вашему аккаунту не привязана компания.')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Создать вакансию' })).toBeDisabled();
    });
    expect(mocks.apiPost).not.toHaveBeenCalled();
  });
});
