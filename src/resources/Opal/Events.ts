import Resource from '../../resource';
import Configuration, { IResponse } from '../../configuration';
import type { IOpalEvent } from './types';

export default class OpalEvents extends Resource {
  constructor(config: Configuration) {
    super(config.addPath('events'));
  }

  /**
   * Lists the events recorded during the Opal session associated with an Opal token.
   * https://docs.methodfi.com/reference/opal/list_events
   *
   * @param opal_token The Opal bearer token (`otkn_...`)
   * @returns Returns a list of Opal event objects.
   */

  async list(opal_token: string) {
    return super._getWithHeaders<IResponse<IOpalEvent>[]>({
      Authorization: `Bearer ${opal_token}`,
    });
  }
};
