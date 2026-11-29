import Resource, { IRequestConfig } from '../../resource';
import Configuration, { IResponse } from '../../configuration';
import type {
  IOpalSession,
  IOpalToken,
  IOpalTokenCreateOpts,
} from './types';

export default class OpalToken extends Resource {
  constructor(config: Configuration) {
    super(config.addPath('token'));
  }

  /**
   * Creates token to be used with Opal.
   * https://docs.methodfi.com/reference/opal/create_token
   *
   * @param opts IOpalTokenCreateOpts
   * @param requestConfig Idempotency key: { idempotency_key: string }
   * @returns IOpalToken { token: string, valid_until: string, session_id: string };
   */

  async create(opts: IOpalTokenCreateOpts, requestConfig?: IRequestConfig) {
    return super._create<IResponse<IOpalToken>, IOpalTokenCreateOpts>(opts, undefined, requestConfig);
  }

  /**
   * Retrieves the current state of the Opal session associated with an Opal token.
   * Sends GET /opal/token authenticated with the provided Opal token.
   *
   * @param opal_token The Opal bearer token (`otkn_...`)
   * @returns Returns the current Opal session object.
   */

  async retrieve(opal_token: string) {
    return super._getWithHeaders<IResponse<IOpalSession>>({
      Authorization: `Bearer ${opal_token}`,
    });
  }

  /**
   * Deactivates an Opal token, preventing further use.
   * Sends DELETE /opal/token authenticated with the provided Opal token.
   *
   * @param opal_token The Opal bearer token (`otkn_...`)
   * @returns Returns null on success.
   */

  async deactivate(opal_token: string) {
    return super._deleteWithHeaders<IResponse<null>>({
      Authorization: `Bearer ${opal_token}`,
    });
  }
};
