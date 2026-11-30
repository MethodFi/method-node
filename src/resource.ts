import axios, { AxiosInstance, AxiosResponse } from 'axios';
import axios_retry from 'axios-retry';
import Configuration, {
  IResponseEvent,
  TResponseEventIdemStatuses,
} from './configuration';
import { MethodError } from './errors';
import { SDK_VERSION } from './version';
import { AccountSubResources } from './resources/Account';
import { PaymentSubResources } from './resources/Payment';
import { EntitySubResources } from './resources/Entity';
import { SimulateAccountsSubResources } from './resources/Simulate/Accounts';
import { SimulateEntitiesSubResources } from './resources/Simulate/Entities';
import { SimulateCreditScoresInstance } from './resources/Simulate/Entities/CreditScores';
import { SimulateConnectInstance } from './resources/Simulate/Entities/Connect';
import { SimulateAttributesInstance } from './resources/Simulate/Entities/Attributes';
import { SimulateVerificationSessionInstance } from './resources/Simulate/Accounts/VerificationSessions';
import { SimulatePaymentInstrumentInstance } from './resources/Simulate/PaymentInstruments';
import { ManagedAccountSubResources } from './resources/ManagedAccount';

type TSubResources =
  | AccountSubResources
  | PaymentSubResources
  | EntitySubResources
  | SimulateAccountsSubResources
  | SimulateEntitiesSubResources
  | SimulateCreditScoresInstance
  | SimulateConnectInstance
  | SimulateAttributesInstance
  | SimulateVerificationSessionInstance
  | SimulatePaymentInstrumentInstance
  | ManagedAccountSubResources;

export interface IRequestConfig {
  idempotency_key?: string;
  prefer?: string;
}

class ExtensibleFunction extends Function {
  // @ts-ignore
  constructor(f) {
    return Object.setPrototypeOf(f, new.target.prototype);
  }
}

export default class Resource extends ExtensibleFunction {
  private client: AxiosInstance;
  protected config: Configuration;

  constructor(config: Configuration) {
    super((id: string) => this._call(id));
    this.config = config;
    this.client = axios.create({
      baseURL: config.baseURL,
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'User-Agent': this.getDefaultUserAgent(),
        'method-version': config.methodVersion,
      },
      httpsAgent: config.httpsAgent,
    });

    if (config.axiosRetryConfig) {
      const retryFn = typeof axios_retry === 'function' ? axios_retry : (axios_retry as any).default;
      retryFn(this.client, config.axiosRetryConfig);
    }

    this.configureRequestInterceptors();
    this.configureResponseInterceptors();
  }

  private getDefaultUserAgent(): string {
    return `Method-Node/v${SDK_VERSION}`;
  }

  private configureRequestInterceptors(): void {
    this.client.interceptors.request.use((request) => {
      if (request.headers) request.headers['request-start-time'] = Date.now();

      if (this.config.onRequest) {
        this.config.onRequest({
          method: request?.method?.toUpperCase() as string,
          idempotency_key:
            (request?.headers?.['Idempotency-Key'] as string) || null,
          path: new URL(`${request.baseURL}${request.url}`).pathname,
          request_start_time: request?.headers?.[
            'request-start-time'
          ] as number,
        });
      }

      return request;
    });
  }

  private configureResponseInterceptors(): void {
    const extractResponseEvent = (response: AxiosResponse) => {
      const payload: IResponseEvent = {
        request_id: response.headers['idem-request-id'] || '',
        idempotency_status:
          (response.headers['idem-status'] as TResponseEventIdemStatuses) || '',
        method: response?.config?.method?.toUpperCase() || '',
        path:
          new URL(`${response.config.baseURL}${response.config.url}`)
            .pathname || '',
        status: response.status || 0,
        request_start_time: response?.config?.headers?.[
          'request-start-time'
        ] as number,
        request_end_time: Date.now(),
        pagination: {
          page: 1,
          page_count: 1,
          page_limit: 1,
          total_count: 1,
          page_cursor_next: '',
          page_cursor_prev: '',
        },
      };

      if (response.headers['pagination-page']) payload.pagination.page = Number(response.headers['pagination-page']);
      if (response.headers['pagination-page-count']) {
        payload.pagination.page_count = Number(
          response.headers['pagination-page-count'],
        );
      }
      if (response.headers['pagination-page-limit']) {
        payload.pagination.page_limit = Number(
          response.headers['pagination-page-limit'],
        );
      }
      if (response.headers['pagination-total-count']) {
        payload.pagination.total_count = Number(
          response.headers['pagination-total-count'],
        );
      }
      if (response.headers['pagination-page-cursor-next']) payload.pagination.page_cursor_next = response.headers['pagination-page-cursor-next'];
      if (response.headers['pagination-page-cursor-prev']) payload.pagination.page_cursor_prev = response.headers['pagination-page-cursor-prev'];

      return payload;
    };

    this.client.interceptors.response.use(
      (response) => {
        const eventResponse = extractResponseEvent(response);
        if (this.config.onResponse) this.config.onResponse(eventResponse, response);

        if (response.data !== null && typeof response.data === 'object') {
          const target = response.data.data != null && typeof response.data.data === 'object'
            ? response.data.data
            : response.data;
          if (!Object.prototype.hasOwnProperty.call(target, 'last_response')) {
            Object.defineProperty(
              target,
              'last_response',
              {
                enumerable: false,
                writable: false,
                value: eventResponse,
              },
            );
          }
        }

        return response;
      },
      (error) => {
        if (this.config.onResponse && error.response) {
          this.config.onResponse(
            extractResponseEvent(error.response),
            error.response,
          );
        }

        let errData = error.response?.data;
        if (errData && (Buffer.isBuffer(errData) || errData instanceof ArrayBuffer || ArrayBuffer.isView(errData))) {
          try {
            const buf = Buffer.isBuffer(errData)
              ? errData
              : ArrayBuffer.isView(errData)
                ? Buffer.from(errData.buffer, errData.byteOffset, errData.byteLength)
                : Buffer.from(errData);
            errData = JSON.parse(buf.toString('utf8'));
          } catch {
            // Non-JSON binary error payload; fall through to rethrow original Axios error.
          }
        }

        if (errData && errData.data && errData.data.error) throw MethodError.generate(errData.data.error);
        throw error;
      },
    );
  }

  protected _call(id: string): TSubResources {
    throw new Error();
  }

  protected async _getRaw<Response>(): Promise<Response> {
    return (await this.client.get('')).data;
  }

  protected async _get<Response>(): Promise<Response> {
    return (await this.client.get('')).data.data;
  }

  protected async _getWithId<Response>(id: string): Promise<Response> {
    return (await this.client.get(`/${id}`)).data.data;
  }

  protected async _getWithSubPath<Response>(path: string): Promise<Response> {
    return (await this.client.get(path)).data.data;
  }

  protected async _getWithParams<Response, Params = {}>(
    params: Params,
  ): Promise<Response> {
    return (await this.client.get('', { params })).data.data;
  }

  protected async _getWithSubPathAndParams<Response, Params = {}>(
    path: string,
    params: Params,
  ): Promise<Response> {
    return (await this.client.get(path, { params })).data.data;
  }

  protected async _list<Response, Params = {}>(
    params?: Params,
  ): Promise<Response[]> {
    return (await this.client.get('', { params })).data.data;
  }

  protected async _create<Response, Data, Params = {}>(
    data: Data,
    params?: Params,
    requestConfig: IRequestConfig = {},
  ): Promise<Response> {
    const _requestConfig = {
      headers: {
        ...(requestConfig.idempotency_key ? { 'Idempotency-Key': requestConfig.idempotency_key } : {}),
        ...(requestConfig.prefer ? { 'Prefer': requestConfig.prefer } : {}),
      },
      params,
    };

    return (await this.client.post('', data, _requestConfig)).data.data;
  }

  protected async _createWithSubPath<Response, Data>(
    path: string,
    data: Data,
    requestConfig: IRequestConfig = {},
  ): Promise<Response> {
    const _requestConfig = { headers: {} };
    if (requestConfig.idempotency_key) {
      _requestConfig.headers = {
        'Idempotency-Key': requestConfig.idempotency_key,
      };
    }
    return (await this.client.post(path, data, _requestConfig)).data.data;
  }

  protected async _updateWithId<Response, Data>(
    id: string,
    data: Data,
    requestConfig: IRequestConfig = {},
  ): Promise<Response> {
    const _requestConfig = { headers: {} };
    if (requestConfig.idempotency_key) {
      _requestConfig.headers = {
        'Idempotency-Key': requestConfig.idempotency_key,
      };
    }
    return (await this.client.put(`/${id}`, data, _requestConfig)).data.data;
  }

  protected async _update<Response, Data>(
    data: Data,
    requestConfig: IRequestConfig = {},
  ): Promise<Response> {
    const _requestConfig = { headers: {} };
    if (requestConfig.idempotency_key) {
      _requestConfig.headers = {
        'Idempotency-Key': requestConfig.idempotency_key,
      };
    }
    return (await this.client.put('', data, _requestConfig)).data.data;
  }

  protected async _getWithHeaders<Response>(
    headers: Record<string, string>,
  ): Promise<Response> {
    return (await this.client.get('', { headers })).data.data;
  }

  protected async _updateWithSubPath<Response, Data>(
    path: string,
    data: Data,
    requestConfig: IRequestConfig = {},
  ): Promise<Response> {
    const _requestConfig = { headers: {} };
    if (requestConfig.idempotency_key) {
      _requestConfig.headers = {
        'Idempotency-Key': requestConfig.idempotency_key,
      };
    }

    return (await this.client.put(path, data, _requestConfig)).data.data;
  }

  protected async _patchWithId<Response, Data>(
    id: string,
    data: Data,
    requestConfig: IRequestConfig = {},
  ): Promise<Response> {
    const _requestConfig = { headers: {} };
    if (requestConfig.idempotency_key) {
      _requestConfig.headers = {
        'Idempotency-Key': requestConfig.idempotency_key,
      };
    }
    return (await this.client.patch(`/${id}`, data, _requestConfig)).data.data;
  }

  protected async _delete<Response>(id: string, requestConfig: IRequestConfig = {}): Promise<Response> {
    const _requestConfig = { headers: {} };
    if (requestConfig.idempotency_key) {
      _requestConfig.headers = {
        'Idempotency-Key': requestConfig.idempotency_key,
      };
    }
    return (await this.client.delete(`/${id}`, _requestConfig)).data.data;
  }

  protected async _deleteWithHeaders<Response>(
    headers: Record<string, string>,
  ): Promise<Response> {
    return (await this.client.delete('', { headers })).data.data;
  }

  protected async _deleteWithSubPath<Response>(
    path: string,
    requestConfig: IRequestConfig = {},
  ): Promise<Response> {
    const _requestConfig = { headers: {} };
    if (requestConfig.idempotency_key) {
      _requestConfig.headers = {
        'Idempotency-Key': requestConfig.idempotency_key,
      };
    }
    return (await this.client.delete(path, _requestConfig)).data.data;
  }

  protected async _download<Response>(
    id: string,
    opts: { responseType?: 'arraybuffer' | 'text' | 'json' } = {},
  ): Promise<Response> {
    return (await this.client.get(`/${id}/download`, { responseType: opts.responseType })).data;
  }

  protected async _postWithId<Response, Data>(
    id: string,
    data: Data,
    requestConfig: IRequestConfig = {},
  ): Promise<Response> {
    const _requestConfig = { headers: {} };
    if (requestConfig.idempotency_key) {
      _requestConfig.headers = {
        'Idempotency-Key': requestConfig.idempotency_key,
      };
    }
    return (await this.client.post(`/${id}`, data, _requestConfig)).data.data;
  }
}

export interface IResourceError {
  type: string;
  code: number;
  sub_type: string;
  message: string;
}

export const ResourceStatus = {
  completed: 'completed',
  in_progress: 'in_progress',
  pending: 'pending',
  failed: 'failed',
} as const;

export type TResourceStatus = keyof typeof ResourceStatus;

export interface IResourceListOpts {
  from_date?: string | null;
  to_date?: string | null;
  page?: number | string | null;
  page_limit?: number | string | null;
  page_cursor?: string | null;
}
