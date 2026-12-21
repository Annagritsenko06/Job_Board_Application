import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CandidateResumePage } from './CandidateResumePage';

const mocks = vi.hoisted(() => ({
  apiGet: vi.fn(),
  apiPost: vi.fn(),
}));

vi.mock('../../lib/api', () => ({
  api: {
    get: mocks.apiGet,
    post: mocks.apiPost,
  },
}));

describe('CandidateResumePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.apiGet.mockResolvedValue([]);
    mocks.apiPost.mockResolvedValue({ id: 'resume-1' });
  });

  it('submits experience, education, and languages when creating a resume', async () => {
    render(<CandidateResumePage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Создать резюме' }));

    fireEvent.change(screen.getByPlaceholderText('Например: Frontend Developer Resume'), {
      target: { value: 'Frontend-разработчик' },
    });

    fireEvent.click(screen.getByRole('button', { name: '+ Добавить место работы' }));
    fireEvent.change(screen.getByLabelText('Компания *'), { target: { value: 'ООО Пример' } });
    fireEvent.change(screen.getByLabelText('Должность *'), { target: { value: 'Разработчик' } });
    fireEvent.change(screen.getByLabelText('Дата начала *'), { target: { value: '2022-01' } });

    fireEvent.click(screen.getByRole('button', { name: '+ Добавить образование' }));
    fireEvent.change(screen.getByLabelText('Учебное заведение *'), { target: { value: 'БГУ' } });
    fireEvent.change(screen.getByLabelText('Степень / квалификация *'), { target: { value: 'Бакалавр' } });
    fireEvent.change(screen.getByLabelText('Специальность *'), { target: { value: 'Информатика' } });
    fireEvent.change(screen.getAllByLabelText('Дата начала *')[1], { target: { value: '2018-09' } });

    fireEvent.click(screen.getByRole('button', { name: '+ Добавить язык' }));
    fireEvent.change(screen.getByLabelText('Язык *'), { target: { value: 'Английский' } });
    fireEvent.change(screen.getByLabelText('Уровень *'), { target: { value: 'B2' } });

    fireEvent.click(screen.getByRole('button', { name: 'Создать', exact: true }));

    await waitFor(() => {
      expect(mocks.apiPost).toHaveBeenCalledWith('/resumes', expect.objectContaining({
        experience: [{
          company: 'ООО Пример',
          position: 'Разработчик',
          start_date: '2022-01',
          end_date: undefined,
          description: '',
        }],
        education: [{
          institution: 'БГУ',
          degree: 'Бакалавр',
          field: 'Информатика',
          start_date: '2018-09',
          end_date: undefined,
        }],
        languages: [{ language: 'Английский', level: 'B2' }],
      }));
    });
  });

  it('rejects end dates earlier than the start date for experience and education', async () => {
    render(<CandidateResumePage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Создать резюме' }));
    fireEvent.change(screen.getByPlaceholderText('Например: Frontend Developer Resume'), {
      target: { value: 'Frontend-разработчик' },
    });

    fireEvent.click(screen.getByRole('button', { name: '+ Добавить место работы' }));
    fireEvent.change(screen.getByLabelText('Компания *'), { target: { value: 'ООО Пример' } });
    fireEvent.change(screen.getByLabelText('Должность *'), { target: { value: 'Разработчик' } });
    fireEvent.change(screen.getAllByLabelText('Дата начала *')[0], { target: { value: '2022-01' } });
    fireEvent.change(screen.getAllByLabelText('Дата окончания')[0], { target: { value: '2021-12' } });

    fireEvent.click(screen.getByRole('button', { name: '+ Добавить образование' }));
    fireEvent.change(screen.getByLabelText('Учебное заведение *'), { target: { value: 'БГУ' } });
    fireEvent.change(screen.getByLabelText('Степень / квалификация *'), { target: { value: 'Бакалавр' } });
    fireEvent.change(screen.getByLabelText('Специальность *'), { target: { value: 'Информатика' } });
    fireEvent.change(screen.getAllByLabelText('Дата начала *')[1], { target: { value: '2018-09' } });
    fireEvent.change(screen.getAllByLabelText('Дата окончания')[1], { target: { value: '2020-06' } });

    fireEvent.click(screen.getByRole('button', { name: 'Создать', exact: true }));
    expect(screen.getAllByText('В опыте работы дата окончания не может быть раньше даты начала.').length).toBeGreaterThan(0);

    fireEvent.change(screen.getAllByLabelText('Дата окончания')[0], { target: { value: '2023-01' } });
    fireEvent.change(screen.getAllByLabelText('Дата окончания')[1], { target: { value: '2018-06' } });
    fireEvent.click(screen.getByRole('button', { name: 'Создать', exact: true }));
    expect(screen.getAllByText('В образовании дата окончания не может быть раньше даты начала.').length).toBeGreaterThan(0);
    expect(mocks.apiPost).not.toHaveBeenCalled();
  });
});
