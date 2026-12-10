describe('BelarusCompanyService', () => {
  const originalApiKey = process.env.DADATA_API_KEY;
  const fetchMock = jest.spyOn(global, 'fetch');

  beforeEach(() => {
    process.env.DADATA_API_KEY = 'test-key';
    jest.resetModules();
    fetchMock.mockReset();
  });

  afterEach(() => {
    if (originalApiKey === undefined) delete process.env.DADATA_API_KEY;
    else process.env.DADATA_API_KEY = originalApiKey;
  });

  afterAll(() => fetchMock.mockRestore());

  it('keeps the UNP in its own field and removes it from the company name', async () => {
    const { default: service } = require('../../../services/BelarusCompanyService');
    fetchMock.mockResolvedValue(new Response(JSON.stringify({
      suggestions: [{
        value: 'ООО «Ромашка» (УНП 123456789)',
        data: {
          inn: '123456789',
          name: { full_with_opf: 'ООО «Ромашка» (УНП 123456789)' }
        }
      }]
    }), { status: 200 }));

    await expect(service.searchCompany('Ромашка')).resolves.toEqual([
      expect.objectContaining({
        name: 'ООО «Ромашка»',
        unp: '123456789'
      })
    ]);
  });

  it('extracts an unlabelled trailing nine-digit UNP from the company name', async () => {
    const { default: service } = require('../../../services/BelarusCompanyService');
    fetchMock.mockResolvedValue(new Response(JSON.stringify({
      suggestions: [{
        value: 'ООО «Ромашка» 123456789',
        data: {
          name: { full_with_opf: 'ООО «Ромашка» 123456789' }
        }
      }]
    }), { status: 200 }));

    await expect(service.searchCompany('Ромашка')).resolves.toEqual([
      expect.objectContaining({
        name: 'ООО «Ромашка»',
        unp: '123456789'
      })
    ]);
  });
});
