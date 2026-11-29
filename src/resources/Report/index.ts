import Resource, { IRequestConfig, IResourceListOpts } from '../../resource';
import Configuration, { IResponse } from '../../configuration';

export const ReportTypes = {
  payments_created_current: 'payments.created.current',
  payments_created_previous: 'payments.created.previous',
  payments_updated_current: 'payments.updated.current',
  payments_updated_previous: 'payments.updated.previous',
  payments_created_previous_day: 'payments.created.previous_day',
  payments_failed_previous_day: 'payments.failed.previous_day',
  payments_billpay_transmitted_previous_day: 'payments.billpay_transmitted.previous_day',
  payments_outstanding_summary_total: 'payments.outstanding_summary.total',
  payments_outstanding_itemized_total: 'payments.outstanding_itemized.total',
  payments_outstanding_summary_daily: 'payments.outstanding_summary.daily',
  payments_outstanding_itemized_daily: 'payments.outstanding_itemized.daily',
  payments_outstanding_summary_pull_daily: 'payments.outstanding_summary.pull_daily',
  payments_outstanding_itemized_pull_daily: 'payments.outstanding_itemized.pull_daily',
  payments_outstanding_summary_push_daily: 'payments.outstanding_summary.push_daily',
  payments_outstanding_itemized_push_daily: 'payments.outstanding_itemized.push_daily',
  payments_outstanding_summary_pull_total: 'payments.outstanding_summary.pull_total',
  payments_outstanding_itemized_pull_total: 'payments.outstanding_itemized.pull_total',
  payments_outstanding_summary_push_total: 'payments.outstanding_summary.push_total',
  payments_outstanding_itemized_push_total: 'payments.outstanding_itemized.push_total',
  ach_pull_upcoming: 'ach.pull.upcoming',
  ach_pull_previous: 'ach.pull.previous',
  ach_pull_nightly: 'ach.pull.nightly',
  ach_reversals_nightly: 'ach.reversals.nightly',
  reversals_push_funded_previous_day: 'reversals.push_funded.previous_day',
  reversals_pull_funded_previous_day: 'reversals.pull_funded.previous_day',
  entities_created_previous_day: 'entities.created.previous_day',
  reserve_fbo_balance_created_previous_day: 'reserve_fbo_balance.created.previous_day',
  team_fbo_balance_created_previous_day: 'team_fbo_balance.created.previous_day',
  team_fbo_bai2_created_previous_day: 'team_fbo_bai2.created.previous_day',
} as const;

export type TReportTypes = typeof ReportTypes[keyof typeof ReportTypes];

export const ReportRetrieveTypes = {
  ...ReportTypes,
  ach_debit_daily: 'ach.debit.daily',
} as const;

export type TReportRetrieveTypes = typeof ReportRetrieveTypes[keyof typeof ReportRetrieveTypes];

export const ReportStatuses = {
  processing: 'processing',
  completed: 'completed',
} as const;

export type TReportStatuses = keyof typeof ReportStatuses;

export interface IReport {
  id: string;
  type: TReportRetrieveTypes;
  url: string;
  status: TReportStatuses;
  metadata: {} | null;
  created_at: string;
  updated_at: string;
};

export interface IReportCreateOpts {
  type: TReportTypes;
  metadata?: {};
};

export interface IReportListOpts extends IResourceListOpts {};

export default class Report extends Resource {
  constructor(config: Configuration) {
    super(config.addPath('reports'));
  }

  /**
   * Returns a paginated list of Reports associated with your team.
   * https://docs.methodfi.com/reference/reports/list
   *
   * @param opts IReportListOpts
   * @returns Returns a list of Report objects.
   */

  async list(opts?: IReportListOpts) {
    return super._list<IResponse<IReport>, IReportListOpts>(opts);
  }

  /**
   * Retrieves the Report associated with the ID.
   * https://docs.methodfi.com/reference/reports/retrieve
   *
   * @param rpt_id id of the report
   * @returns Returns the Report associated with the ID.
   */

  async retrieve(rpt_id: string) {
    return super._getWithId<IResponse<IReport>>(rpt_id);
  }

  /**
   * Creates a new Report for a specific type. Once created, you can retrieve the Report results from the URL returned.
   * https://docs.methodfi.com/reference/reports/create
   *
   * @param opts IReportCreateOpts
   * @param requestConfig Idempotency key: { idempotency_key: string}
   * @returns Returns a Report object.
   */

  async create(opts: IReportCreateOpts, requestConfig?: IRequestConfig) {
    return super._create<IResponse<IReport>, IReportCreateOpts>(opts, undefined, requestConfig);
  }

  /**
   * Download a report
   * https://docs.methodfi.com/reference/reports/download
   *
   * @param rpt_id id of the report
   * @returns Returns the Report’s results in CSV format.
   */

  async download(rpt_id: string) {
    return super._download<string>(rpt_id);
  }
};
