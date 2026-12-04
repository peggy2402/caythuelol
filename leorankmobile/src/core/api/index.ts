import { secureStorage } from '../storage/secure-storage';
import { ApiClient, createDefaultApiClient } from './client';

export const apiClient: ApiClient = createDefaultApiClient(() => secureStorage.getToken());

export { ApiClient, createDefaultApiClient, type ApiClientConfig } from './client';
export {
  asArray,
  asIsoDate,
  asNumber,
  asOptionalString,
  asRecord,
  asString,
  type ApiRequestOptions,
  type HttpMethod,
  type JsonRecord,
} from './types/api.types';
