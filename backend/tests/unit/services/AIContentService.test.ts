import aiContentService from '../../../services/AIContentService';

describe('AIContentService', () => {
  const originalEnvironment = {
    apiToken: process.env.CLOUDFLARE_API_TOKEN,
    accountId: process.env.CLOUDFLARE_ACCOUNT_ID,
    model: process.env.CLOUDFLARE_AI_MODEL,
    fallbackModels: process.env.CLOUDFLARE_AI_FALLBACK_MODELS
  };
  const fetchMock = jest.spyOn(global, 'fetch');

  afterEach(() => {
    fetchMock.mockReset();
    if (originalEnvironment.apiToken === undefined) delete process.env.CLOUDFLARE_API_TOKEN;
    else process.env.CLOUDFLARE_API_TOKEN = originalEnvironment.apiToken;
    if (originalEnvironment.accountId === undefined) delete process.env.CLOUDFLARE_ACCOUNT_ID;
    else process.env.CLOUDFLARE_ACCOUNT_ID = originalEnvironment.accountId;
    if (originalEnvironment.model === undefined) delete process.env.CLOUDFLARE_AI_MODEL;
    else process.env.CLOUDFLARE_AI_MODEL = originalEnvironment.model;
    if (originalEnvironment.fallbackModels === undefined) delete process.env.CLOUDFLARE_AI_FALLBACK_MODELS;
    else process.env.CLOUDFLARE_AI_FALLBACK_MODELS = originalEnvironment.fallbackModels;
  });

  afterAll(() => fetchMock.mockRestore());

  it('uses Cloudflare Workers AI chat completions and returns a generated company description', async () => {
    process.env.CLOUDFLARE_API_TOKEN = 'test-token';
    process.env.CLOUDFLARE_ACCOUNT_ID = '0123456789abcdef0123456789abcdef';
    process.env.CLOUDFLARE_AI_MODEL = '@cf/test/model';
    process.env.CLOUDFLARE_AI_FALLBACK_MODELS = '';
    fetchMock.mockResolvedValue(new Response(JSON.stringify({
      choices: [{ message: { content: JSON.stringify({ description: 'Черновик описания.' }) } }]
    }), { status: 200 }));

    await expect(aiContentService.generateCompanyDescription({
      name: 'Тестовая компания',
      activity: 'Разработка программного обеспечения'
    })).resolves.toBe('Черновик описания.');

    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(
      'https://api.cloudflare.com/client/v4/accounts/0123456789abcdef0123456789abcdef/ai/v1/chat/completions'
    );
    expect(new Headers(options.headers).get('Authorization')).toBe('Bearer test-token');
    const request = JSON.parse(String(options?.body));
    expect(request.model).toBe('@cf/test/model');
    expect(request.response_format).toEqual({ type: 'json_object' });
    expect(request.messages[0].content).toContain('3–5 связных предложений');
    expect(request.messages[1].content).toContain('"company_activity":"Разработка программного обеспечения"');
  });

  it('tries configured fallback models when the primary cloud model is unavailable', async () => {
    process.env.CLOUDFLARE_API_TOKEN = 'test-token';
    process.env.CLOUDFLARE_ACCOUNT_ID = '0123456789abcdef0123456789abcdef';
    process.env.CLOUDFLARE_AI_MODEL = 'primary-model';
    process.env.CLOUDFLARE_AI_FALLBACK_MODELS = 'backup-model,other-backup';
    fetchMock
      .mockResolvedValueOnce(new Response('{}', { status: 503 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        choices: [{ message: { content: JSON.stringify({ description: 'Черновик.' }) } }]
      }), { status: 200 }));

    await expect(aiContentService.generateCompanyDescription({
      name: 'Тестовая компания'
    })).resolves.toBe('Черновик.');

    expect(fetchMock.mock.calls.map(([, options]) => JSON.parse(String(options?.body)).model))
      .toEqual(['primary-model', 'backup-model']);
  });

  it('fails clearly when Cloudflare credentials are missing', async () => {
    delete process.env.CLOUDFLARE_API_TOKEN;
    delete process.env.CLOUDFLARE_ACCOUNT_ID;
    await expect(aiContentService.generateCompanyDescription({ name: 'Тестовая компания' }))
      .rejects.toThrow('CLOUDFLARE_ACCOUNT_ID и CLOUDFLARE_API_TOKEN');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects a malformed Cloudflare account ID before sending a request', async () => {
    process.env.CLOUDFLARE_API_TOKEN = 'test-token';
    process.env.CLOUDFLARE_ACCOUNT_ID = 'not-an-account-id';
    await expect(aiContentService.generateCompanyDescription({ name: 'Тестовая компания' }))
      .rejects.toThrow('32 шестнадцатеричных символа');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('does not retry model fallbacks when Cloudflare rejects the API token', async () => {
    process.env.CLOUDFLARE_API_TOKEN = 'invalid-token';
    process.env.CLOUDFLARE_ACCOUNT_ID = '0123456789abcdef0123456789abcdef';
    process.env.CLOUDFLARE_AI_MODEL = 'primary-model';
    process.env.CLOUDFLARE_AI_FALLBACK_MODELS = 'backup-model';
    fetchMock.mockResolvedValue(new Response('{}', { status: 401 }));

    await expect(aiContentService.generateCompanyDescription({ name: 'Тестовая компания' }))
      .rejects.toThrow('Cloudflare отклонил API-токен');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns structured draft fields for a job description', async () => {
    process.env.CLOUDFLARE_API_TOKEN = 'test-token';
    process.env.CLOUDFLARE_ACCOUNT_ID = '0123456789abcdef0123456789abcdef';
    process.env.CLOUDFLARE_AI_MODEL = 'test-model';
    process.env.CLOUDFLARE_AI_FALLBACK_MODELS = '';
    fetchMock.mockResolvedValue(new Response(JSON.stringify({
      choices: [{
        message: { content: JSON.stringify({
          description: 'Описание',
          requirements: ['Требование 1', 'Требование 2'],
          responsibilities: ['Обязанность 1', 'Обязанность 2'],
          benefits: 'Неподтверждённая льгота',
          skills: ['TypeScript', ' React ']
        }) }
      }]
    }), { status: 200 }));

    await expect(aiContentService.generateJobContent({
      title: 'Разработчик',
      experience_years_min: 1,
      experience_years_max: 3
    })).resolves.toEqual({
      description: 'Описание',
      requirements: 'Требование 1\nТребование 2',
      responsibilities: 'Обязанность 1\nОбязанность 2',
      benefits: '',
      skills: ['TypeScript', 'React']
    });

    const [, options] = fetchMock.mock.calls[0];
    expect(JSON.parse(String(options?.body)).messages[1].content)
      .toContain('"experience_years_min":1,"experience_years_max":3');
  });

  it('parses JSON returned inside a markdown code fence', async () => {
    process.env.CLOUDFLARE_API_TOKEN = 'test-token';
    process.env.CLOUDFLARE_ACCOUNT_ID = '0123456789abcdef0123456789abcdef';
    process.env.CLOUDFLARE_AI_MODEL = 'test-model';
    process.env.CLOUDFLARE_AI_FALLBACK_MODELS = '';
    fetchMock.mockResolvedValue(new Response(JSON.stringify({
      choices: [{
        message: { content: `\`\`\`json\n${JSON.stringify({
          description: 'Описание',
          requirements: 'Требования',
          responsibilities: 'Обязанности',
          benefits: '',
          skills: ['TypeScript']
        })}\n\`\`\`` }
      }]
    }), { status: 200 }));

    await expect(aiContentService.generateJobContent({ title: 'Разработчик' }))
      .resolves.toMatchObject({
        description: 'Описание',
        requirements: 'Требования',
        responsibilities: 'Обязанности',
        skills: ['TypeScript']
      });
  });

  it('rejects a job draft with empty required text instead of reporting success', async () => {
    process.env.CLOUDFLARE_API_TOKEN = 'test-token';
    process.env.CLOUDFLARE_ACCOUNT_ID = '0123456789abcdef0123456789abcdef';
    process.env.CLOUDFLARE_AI_MODEL = 'test-model';
    process.env.CLOUDFLARE_AI_FALLBACK_MODELS = '';
    fetchMock.mockResolvedValue(new Response(JSON.stringify({
      choices: [{
        message: { content: JSON.stringify({
          description: '',
          requirements: '',
          responsibilities: '',
          benefits: '',
          skills: []
        }) }
      }]
    }), { status: 200 }));

    await expect(aiContentService.generateJobContent({ title: 'Разработчик' }))
      .rejects.toThrow('ИИ вернул пустой черновик');
  });
});
