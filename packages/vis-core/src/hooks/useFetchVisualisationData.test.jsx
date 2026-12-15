import { unwrapApiResponse, getApiResponseMetadata } from './useFetchVisualisationData';

describe('unwrapApiResponse', () => {
  it('passes a plain array through as-is', () => {
    const input = [{ id: 1 }];
    expect(unwrapApiResponse(input)).toEqual([{ id: 1 }]);
  });

  it('unwraps { data, metadata } envelope and returns the data array', () => {
    const input = { data: [{ id: 1 }], metadata: {} };
    expect(unwrapApiResponse(input)).toEqual([{ id: 1 }]);
  });

  it('passes through null as-is', () => {
    expect(unwrapApiResponse(null)).toBeNull();
  });
});

describe('getApiResponseMetadata', () => {
  it('returns the metadata of a { data, metadata } envelope', () => {
    const input = { data: [{ id: 1, value: 3 }], metadata: { minValue: 1, maxValue: 6000 } };
    expect(getApiResponseMetadata(input)).toEqual({ minValue: 1, maxValue: 6000 });
  });

  it('returns null for a plain array, an envelope without metadata, or null', () => {
    expect(getApiResponseMetadata([{ id: 1 }])).toBeNull();
    expect(getApiResponseMetadata({ data: [] })).toBeNull();
    expect(getApiResponseMetadata(null)).toBeNull();
  });
});
