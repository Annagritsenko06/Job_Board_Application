export interface BelarusCompany {
  name: string;
  shortName?: string;
  unp?: string;
  status?: string;
  registrationDate?: string | number;
  legalAddress?: string;
  oked?: string;
  okedName?: string;
}

interface DadataSuggestion {
  value: string;
  unrestricted_value?: string;
  data: {
    inn?: string;
    name?: {
      full_with_opf?: string;
      short_with_opf?: string;
    };
    state?: {
      status?: string;
      registration_date?: string;
    };
    address?: {
      value?: string;
    };
    okved?: string;
    okved_type?: string;
  };
}

interface DadataResponse {
  suggestions: DadataSuggestion[];
}

export function normalizeCompanyIdentity(name: string, unp?: string): { name: string; unp?: string } {
  const identifier = unp?.trim();
  const escapedIdentifier = identifier?.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const suffix = escapedIdentifier
    ? new RegExp(`(?:(?:УНП|ИНН)\\s*[:№]?\\s*|[\\s(,:;№-])${escapedIdentifier}\\s*\\)?\\s*$`, 'iu')
    : /(?:(?:УНП|ИНН)\s*[:№]?\s*|[\s(,:;№-])(?<!\d)(\d{9})\s*\)?\s*$/iu;
  const match = name.match(suffix);
  const resolvedUnp = identifier || match?.[1];

  return {
    name: name.replace(suffix, '').replace(/[,;:\s(]+$/, '').trim(),
    unp: resolvedUnp
  };
}

export class BelarusCompanyService {
  private readonly apiUrl =
    'https://suggestions.dadata.ru/suggestions/api/4_1/rs/suggest/party_by';

  private readonly apiKey: string;

  constructor() {
    const apiKey = process.env.DADATA_API_KEY;

    if (!apiKey) {
      throw new Error('DADATA_API_KEY is not configured');
    }

    this.apiKey = apiKey;
  }

  async searchCompany(query: string): Promise<BelarusCompany[]> {
    if (!query || query.trim().length < 2) {
      return [];
    }

    const response = await fetch(this.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Token ${this.apiKey}`
      },
      body: JSON.stringify({
        query: query.trim(),
        count: 10
      })
    });

    if (!response.ok) {
      const errorText = await response.text();

      throw new Error(
        `DaData API error: ${response.status} ${errorText}`
      );
    }

    const data = await response.json() as DadataResponse;

    return data.suggestions.map((item) => {
      const identity = normalizeCompanyIdentity(
        item.data.name?.full_with_opf || item.value,
        item.data.inn?.trim()
      );

      return {
        ...identity,
        shortName: item.data.name?.short_with_opf,
        status: item.data.state?.status,
        registrationDate: item.data.state?.registration_date,
        legalAddress: item.data.address?.value,
        oked: item.data.okved,
        okedName: undefined
      };
    });
  }
}

export default new BelarusCompanyService();