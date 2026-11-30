import Resource, { IRequestConfig } from '../../resource';
import Configuration, { IResponse } from '../../configuration';
import type {
  IOpalSession,
  IOpalSessionReleasePaymentsOpts,
} from './types';

interface IOpalSessionActionBody {
  action: 'release_payments';
  data?: IOpalSessionReleasePaymentsOpts;
}

export default class OpalSessions extends Resource {
  constructor(config: Configuration) {
    super(config.addPath('sessions'));
  }

  /**
   * Retrieves the current state of an Opal session by ID.
   * https://docs.methodfi.com/reference/opal/retrieve_session
   *
   * @param session_id ID of the Opal session (`osess_...`)
   * @returns Returns the Opal session object.
   */

  async retrieve(session_id: string) {
    return super._getWithId<IResponse<IOpalSession>>(session_id);
  }

  /**
   * Releases payments for a confirmed Balance Transfer Opal session.
   * https://docs.methodfi.com/reference/opal/release_payments
   *
   * @param session_id ID of the Opal session (`osess_...`)
   * @param data Optional release options: { source?: string }
   * @param requestConfig Idempotency key: { idempotency_key: string }
   * @returns Returns the updated Opal session object.
   */

  async releasePayments(
    session_id: string,
    data?: IOpalSessionReleasePaymentsOpts,
    requestConfig?: IRequestConfig,
  ) {
    const body: IOpalSessionActionBody = {
      action: 'release_payments',
      ...(data ? { data } : {}),
    };
    return super._postWithId<IResponse<IOpalSession>, IOpalSessionActionBody>(
      session_id,
      body,
      requestConfig,
    );
  }
};
