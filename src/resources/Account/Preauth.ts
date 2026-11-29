import Resource, { IRequestConfig, IResourceError } from '../../resource';
import Configuration, { IResponse } from '../../configuration';

export const PreauthStatuses = {
  pending: 'pending',
  completed: 'completed',
  failed: 'failed',
} as const;

export type TPreauthStatuses = keyof typeof PreauthStatuses;

export const PreauthVerifiedOwnership = {
  match: 'match',
} as const;

export type TPreauthVerifiedOwnership = keyof typeof PreauthVerifiedOwnership;

export const PreauthCardStandings = {
  active: 'active',
  closed: 'closed',
} as const;

export type TPreauthCardStandings = keyof typeof PreauthCardStandings;

export interface IPreauthPurchase {
  amount: number;
  mcc?: string;
  ip_address?: string;
  txn_time?: string;
};

export interface IPreauthCreateOpts {
  purchase: IPreauthPurchase;
  metadata?: Record<string, any> | null;
};

export interface IAccountPreauth {
  id: string;
  account_id: string;
  status: TPreauthStatuses;
  verified_ownership: TPreauthVerifiedOwnership | null;
  card_standing: TPreauthCardStandings | null;
  success_likelihood: number | null;
  optimal_retry_date: string | null;
  error: IResourceError | null;
  metadata: Record<string, any> | null;
  created_at: string;
  updated_at: string;
};

export default class AccountPreauth extends Resource {
  constructor(config: Configuration) {
    super(config.addPath('preauth'));
  }

  /**
   * Creates a PreauthSignals assessment for the Account.
   *
   * @param opts IPreauthCreateOpts
   * @param requestConfig Idempotency key: { idempotency_key: string }
   * @returns Returns a PreauthSignals assessment object.
   */

  async create(opts: IPreauthCreateOpts, requestConfig?: IRequestConfig) {
    return super._create<IResponse<IAccountPreauth>, IPreauthCreateOpts>(opts, undefined, requestConfig);
  }

  /**
   * Retrieves a PreauthSignals assessment for the Account.
   *
   * @param preauth_id ID of the PreauthSignals assessment (`preauth_...`)
   * @returns Returns the PreauthSignals assessment object.
   */

  async retrieve(preauth_id: string) {
    return super._getWithId<IResponse<IAccountPreauth>>(preauth_id);
  }
};
