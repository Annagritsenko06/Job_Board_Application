export interface CompanyDescriptionInput {
  name: string;
  existingDescription?: string;
  activity?: string;
}

export interface JobContentInput {
  title: string;
  location?: string;
  employment_type?: string;
  qualification?: string;
  experience_years_min?: number | null;
  experience_years_max?: number | null;
  is_remote?: boolean;
  salary_min?: number | null;
  salary_max?: number | null;
  benefits?: string;
}

export interface GeneratedJobContent {
  description: string;
  requirements: string;
  responsibilities: string;
  benefits: string;
  skills: string[];
}

export class AIContentError extends Error {
  constructor(message: string, public readonly statusCode: number) {
    super(message);
    this.name = 'AIContentError';
  }
}

const CLOUDFLARE_BASE_URL = 'https://api.cloudflare.com/client/v4/accounts';
const DEFAULT_MODEL = '@cf/zai-org/glm-4.7-flash';
const DEFAULT_FALLBACK_MODELS = [
  '@cf/qwen/qwen3.8-27b',
  '@cf/openai/gpt-oss-20b'
];

class AIContentService {
  async generateCompanyDescription(input: CompanyDescriptionInput): Promise<string> {
    const result = await this.requestJson<{ description?: unknown }>(
      'Ты редактор деловых текстов. Подготовь на русском языке полноценный черновик описания компании для страницы работодателя: 3–5 связных предложений, примерно 50–80 слов. Не ограничивайся повторением названия или одной общей фразой. Используй название компании, указанный вид деятельности и существующее описание, если они переданы. Если известен вид деятельности, понятно и конкретно опиши сферу работы компании; существующее описание можно улучшить и структурировать, сохранив его смысл. Если сведений мало, напиши содержательный нейтральный текст о компании как работодателе и её профессиональном подходе, не приписывая ей конкретные товары, услуги или достижения. Не выдумывай историю, клиентов, географию работы, размер команды, цифры, награды, лицензии и другие проверяемые факты. Не выдавай предположения за факты. Верни JSON с одним строковым полем description.',
      {
        company_name: input.name,
        company_activity: input.activity || '',
        existing_description: input.existingDescription || ''
      }
    );

    if (typeof result.description !== 'string' || !result.description.trim()) {
      throw new AIContentError('ИИ вернул пустое описание компании.', 502);
    }

    return result.description.trim();
  }

  async generateJobContent(input: JobContentInput): Promise<GeneratedJobContent> {
    const result = await this.requestJson<Record<string, unknown>>(
      'Подготовь на русском языке полезный, непустой черновик вакансии для редакции рекрутером. На основе названия должности и заполненных сведений предложи типичные обязанности, базовые требования и релевантные навыки. Это рекомендации, а не утверждения о конкретной компании: пиши обобщённо и не добавляй неподтверждённые технологии, зарплату, график, льготы или условия. Если во входных данных указан диапазон experience_years_min и experience_years_max, точно отрази его в требованиях; если оба значения равны 0, укажи, что подходит кандидат без опыта. Если задана только одна граница, отрази именно её. Если стаж не указан, не выдумывай его. В description дай краткое привлекательное описание роли. В requirements и responsibilities дай конкретные, реалистичные пункты, подходящие должности; не оставляй эти поля пустыми, если указано название. В skills предложи несколько релевантных навыков, но не выдумывай узкоспециализированные инструменты. В benefits верни только явно переданные работодателем условия; если их нет, верни пустую строку. Верни JSON с полями description, requirements, responsibilities, benefits (строки) и skills (массив строк).',
      input
    );

    const description = this.readGeneratedText(result.description);
    const requirements = this.readGeneratedText(result.requirements);
    const responsibilities = this.readGeneratedText(result.responsibilities);
    if (description === undefined || requirements === undefined || responsibilities === undefined) {
      throw new AIContentError('ИИ вернул некорректный черновик вакансии.', 502);
    }
    if (!description || !requirements || !responsibilities) {
      throw new AIContentError('ИИ вернул пустой черновик. Уточните название вакансии и попробуйте ещё раз.', 502);
    }
    if (!Array.isArray(result.skills) || !result.skills.every((skill) => typeof skill === 'string')) {
      throw new AIContentError('ИИ вернул некорректный список навыков.', 502);
    }

    return {
      description,
      requirements,
      responsibilities,
      benefits: input.benefits?.trim() || '',
      skills: result.skills.map((skill) => skill.trim()).filter(Boolean).slice(0, 20)
    };
  }

  private readGeneratedText(value: unknown): string | undefined {
    if (typeof value === 'string') return value.trim();
    if (Array.isArray(value) && value.every((item) => typeof item === 'string')) {
      return value.map((item: string) => item.trim()).filter(Boolean).join('\n');
    }
    return undefined;
  }

  private async requestJson<T>(instruction: string, input: object): Promise<T> {
    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
    const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();
    if (!accountId || !apiToken) {
      throw new AIContentError(
        'Cloudflare Workers AI не настроен: задайте CLOUDFLARE_ACCOUNT_ID и CLOUDFLARE_API_TOKEN в backend/.env.',
        503
      );
    }
    if (!/^[a-f0-9]{32}$/i.test(accountId)) {
      throw new AIContentError('CLOUDFLARE_ACCOUNT_ID должен содержать 32 шестнадцатеричных символа.', 503);
    }

    const endpoint = `${CLOUDFLARE_BASE_URL}/${accountId}/ai/v1/chat/completions`;
    const primaryModel = process.env.CLOUDFLARE_AI_MODEL?.trim() || DEFAULT_MODEL;
    const configuredFallbacks = process.env.CLOUDFLARE_AI_FALLBACK_MODELS;
    const fallbackModels = configuredFallbacks === undefined
      ? DEFAULT_FALLBACK_MODELS
      : configuredFallbacks.split(',').map((model) => model.trim()).filter(Boolean);
    const models = [...new Set([primaryModel, ...fallbackModels])];
    let lastError = new AIContentError('Облачные модели ИИ временно недоступны.', 503);

    for (const model of models) {
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiToken}`
          },
          body: JSON.stringify({
            model,
            temperature: 0.4,
            max_tokens: 1200,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: instruction },
              { role: 'user', content: JSON.stringify(input) }
            ]
          }),
          signal: AbortSignal.timeout(60000)
        });

        if (!response.ok) {
          if (response.status === 401) {
            throw new AIContentError(
              'Cloudflare отклонил API-токен. Создайте Workers AI API Token с разрешениями Workers AI Read и Edit.',
              503
            );
          }
          lastError = new AIContentError(
            `Workers AI: модель ${model} вернула ошибку (${response.status}).`,
            response.status === 403 || response.status === 429 ? 503 : 502
          );
          continue;
        }

        let payload: {
          choices?: Array<{ message?: { content?: string | null } }>;
        };
        try {
          payload = await response.json() as typeof payload;
        } catch {
          lastError = new AIContentError(`Модель ${model} вернула ответ в неподдерживаемом формате.`, 502);
          continue;
        }

        const content = payload.choices?.[0]?.message?.content;
        if (!content) {
          lastError = new AIContentError(`Модель ${model} не вернула текстовый результат.`, 502);
          continue;
        }

        try {
          const jsonContent = content.trim()
            .replace(/^```(?:json)?\s*/i, '')
            .replace(/\s*```$/, '');
          return JSON.parse(jsonContent) as T;
        } catch {
          lastError = new AIContentError(`Модель ${model} вернула некорректный JSON.`, 502);
        }
      } catch (error) {
        if (error instanceof AIContentError) throw error;

        const isTimeout =
          typeof error === 'object' &&
          error !== null &&
          'name' in error &&
          error.name === 'TimeoutError';
        lastError = new AIContentError(
          isTimeout
            ? `Облачная модель ${model} не ответила за отведённое время.`
            : `Не удалось связаться с облачной моделью ${model}.`,
          isTimeout ? 504 : 503
        );
      }
    }

    throw lastError;
  }
}

export default new AIContentService();
