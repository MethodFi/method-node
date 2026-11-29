import Resource, { IRequestConfig } from '../../resource';
import Configuration, { IResponse } from '../../configuration';
import type {
  IReportSchedule,
  IReportScheduleCreateOpts,
  IReportScheduleUpdateOpts,
} from './types';

export default class ReportSchedule extends Resource {
  constructor(config: Configuration) {
    super(config.addPath('report_schedules'));
  }

  /**
   * Retrieves the Report Schedule associated with the ID.
   * https://docs.methodfi.com/reference/report-schedules/retrieve
   *
   * @param rpt_sch_id id of the Report Schedule
   * @returns Returns the Report Schedule associated with the ID.
   */

  async retrieve(rpt_sch_id: string) {
    return super._getWithId<IResponse<IReportSchedule>>(rpt_sch_id);
  }

  /**
   * Returns all the active Report Schedules associated with your team, or an empty array if none have been created.
   * https://docs.methodfi.com/reference/report-schedules/list
   *
   * @returns Returns a list of Report Schedule objects.
   */

  async list() {
    return super._list<IResponse<IReportSchedule>>();
  }

  /**
   * Creates a new Report Schedule for a single supported Report type.
   * https://docs.methodfi.com/reference/report-schedules/create
   *
   * @param opts IReportScheduleCreateOpts
   * @param requestConfig Idempotency key: { idempotency_key: string }
   * @returns Returns the newly created Report Schedule object.
   */

  async create(opts: IReportScheduleCreateOpts, requestConfig?: IRequestConfig) {
    return super._create<IResponse<IReportSchedule>, IReportScheduleCreateOpts>(opts, undefined, requestConfig);
  }

  /**
   * Replaces the email_recipients on an existing Report Schedule.
   * https://docs.methodfi.com/reference/report-schedules/update
   *
   * @param rpt_sch_id id of the Report Schedule
   * @param opts IReportScheduleUpdateOpts: { email_recipients: string[] | null }
   * @param requestConfig Idempotency key: { idempotency_key: string }
   * @returns Returns the updated Report Schedule object.
   */

  async update(
    rpt_sch_id: string,
    opts: IReportScheduleUpdateOpts,
    requestConfig?: IRequestConfig,
  ) {
    return super._updateWithId<IResponse<IReportSchedule>, IReportScheduleUpdateOpts>(
      rpt_sch_id,
      opts,
      requestConfig,
    );
  }

  /**
   * Deletes a Report Schedule. The schedule's status is set to inactive and no further reports will be generated.
   * https://docs.methodfi.com/reference/report-schedules/delete
   *
   * @param rpt_sch_id id of the Report Schedule
   * @param requestConfig Idempotency key: { idempotency_key: string }
   * @returns Returns an empty response.
   */

  async delete(rpt_sch_id: string, requestConfig?: IRequestConfig) {
    return super._delete<IResponse<null>>(rpt_sch_id, requestConfig);
  }
};

export * from './types';
