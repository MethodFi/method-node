export const OpalModes = {
  identity_verification: 'identity_verification',
  connect: 'connect',
  card_connect: 'card_connect',
  account_verification: 'account_verification',
  transactions: 'transactions',
  balance_transfer: 'balance_transfer',
  oauth: 'oauth',
} as const;
export type TOpalModes = keyof typeof OpalModes;

export const SkipPII = {
  name: 'name',
  dob: 'dob',
  address: 'address',
  ssn_4: 'ssn_4',
} as const;
export type TSkipPII = keyof typeof SkipPII;

export const AccountFiltersAccountTypes = {
  credit_card: 'credit_card',
  auto_loan: 'auto_loan',
  mortgage: 'mortgage',
  personal_loan: 'personal_loan',
  student_loan: 'student_loan',
  student_loans: 'student_loans',
  unknown: 'unknown',
  bnpl_loan: 'bnpl_loan',
  business_loan: 'business_loan',
  collection: 'collection',
  credit_builder: 'credit_builder',
  insurance: 'insurance',
  loan: 'loan',
  medical: 'medical',
  subscription: 'subscription',
  utility: 'utility',
  bnpl: 'bnpl',
  fintech: 'fintech',
} as const;
export type TAccountFiltersAccountTypes = keyof typeof AccountFiltersAccountTypes;

export type TSelectionType = 'single' | 'multiple' | 'all';
export type TOpalAppearance = 'light' | 'dark' | 'system';

export interface IOpalAccountFiltersInclude {
  account_types?: TAccountFiltersAccountTypes[];
  products?: string[];
}

export interface IOpalAccountFiltersExclude {
  account_types?: TAccountFiltersAccountTypes[];
  mch_ids?: string[];
  unverified_account_numbers?: boolean;
}

export interface IConnectAccountFilters {
  include?: IOpalAccountFiltersInclude;
  exclude?: IOpalAccountFiltersExclude;
}

export interface ICardConnectAccountFilters {
  exclude?: Omit<IOpalAccountFiltersExclude, 'account_types'>;
}

export interface IOpalIdentityVerificationCreateOpts {
  skip_pii?: TSkipPII[];
}

export interface IOpalConnectCreateOpts {
  skip_pii?: TSkipPII[];
  selection_type: TSelectionType;
  account_filters?: IConnectAccountFilters;
}

export interface IOpalCardConnectCreateOpts {
  skip_pii?: TSkipPII[];
  selection_type: TSelectionType;
  account_filters?: ICardConnectAccountFilters;
  enable_reselection?: boolean;
  max_selection_count?: number;
}

export interface IOpalAccountVerificationCreateOpts {
  account_id: string;
}

export interface IOpalTransactionsCreateOpts {
  transactions?: {};
  [key: string]: any;
}

export interface IOpalBalanceTransferCreateOpts {
  loan_amount: number;
  minimum_payment: number;
  maximum_payment: number;
  residual_amount_max?: number;
  selection_type?: TSelectionType;
  account_filters?: IConnectAccountFilters;
  skip_pii?: TSkipPII[];
}

export interface IOpalTokenCreateOpts {
  mode?: TOpalModes;
  entity_id?: string;
  entity?: Record<string, any>;
  session_id?: string;
  appearance?: TOpalAppearance;
  identity_verification?: IOpalIdentityVerificationCreateOpts;
  connect?: IOpalConnectCreateOpts;
  card_connect?: IOpalCardConnectCreateOpts;
  account_verification?: IOpalAccountVerificationCreateOpts;
  transactions?: IOpalTransactionsCreateOpts;
  balance_transfer?: IOpalBalanceTransferCreateOpts;
}

export interface IOpalToken {
  token: string;
  valid_until: string;
  session_id: string;
}

export const OpalBalanceTransferPayoutStatuses = {
  pending_amounts: 'pending_amounts',
  pending_release: 'pending_release',
  released: 'released',
} as const;
export type TOpalBalanceTransferPayoutStatuses = keyof typeof OpalBalanceTransferPayoutStatuses;

export interface IOpalSessionBalanceTransfer {
  loan_amount: number;
  minimum_payment: number;
  maximum_payment: number;
  residual_amount_max: number | null;
  allocations: Record<string, number>;
  payout_status: TOpalBalanceTransferPayoutStatuses;
  payment_ids: Record<string, string | null>;
}

export interface IOpalSession {
  id: string;
  config: Record<string, any>;
  entity: Record<string, any>;
  mode: TOpalModes;
  idv?: Record<string, any> | null;
  cxn?: Record<string, any> | null;
  avf?: Record<string, any> | null;
  txn?: Record<string, any> | null;
  bt?: IOpalSessionBalanceTransfer | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface IOpalSessionReleasePaymentsOpts {
  source?: string;
}

export interface IOpalEvent {
  type: string;
  mode: string;
  object: string;
  action: string;
  timestamp: string;
  data: Record<string, any> | null;
}
