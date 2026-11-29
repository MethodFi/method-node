export const ReportScheduleStatuses = {
  active: 'active',
  inactive: 'inactive',
} as const;

export type TReportScheduleStatuses = keyof typeof ReportScheduleStatuses;

export const ReportScheduleTypes = {
  ach_pull_nightly: 'ach.pull.nightly',
  ach_reversals_nightly: 'ach.reversals.nightly',
  entities_created_previous_day: 'entities.created.previous_day',
  payments_created_previous_day: 'payments.created.previous_day',
  payments_failed_previous_day: 'payments.failed.previous_day',
  reversals_pull_funded_previous_day: 'reversals.pull_funded.previous_day',
  reversals_push_funded_previous_day: 'reversals.push_funded.previous_day',
  team_fbo_balance_created_previous_day: 'team_fbo_balance.created.previous_day',
  payments_outstanding_summary_pull_daily: 'payments.outstanding_summary.pull_daily',
  payments_outstanding_itemized_pull_daily: 'payments.outstanding_itemized.pull_daily',
  payments_outstanding_summary_push_daily: 'payments.outstanding_summary.push_daily',
  payments_outstanding_itemized_push_daily: 'payments.outstanding_itemized.push_daily',
} as const;

export type TReportScheduleTypes = typeof ReportScheduleTypes[keyof typeof ReportScheduleTypes];

export interface IReportSchedule {
  id: string;
  type: TReportScheduleTypes;
  email_recipients: string[] | null;
  status: TReportScheduleStatuses;
  created_at: string;
  updated_at: string;
};

export interface IReportScheduleCreateOpts {
  type: TReportScheduleTypes;
  email_recipients?: string[] | null;
};

export interface IReportScheduleUpdateOpts {
  email_recipients: string[] | null;
};
