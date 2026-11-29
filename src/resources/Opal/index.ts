import Resource from '../../resource';
import Configuration from '../../configuration';
import Token from './Token';
import Sessions from './Sessions';
import Events from './Events';

export default class Opal extends Resource {
  token: Token;
  sessions: Sessions;
  events: Events;

  constructor(config: Configuration) {
    const _config = config.addPath('opal');
    super(_config);
    this.token = new Token(_config);
    this.sessions = new Sessions(_config);
    this.events = new Events(_config);
  }
};

export * from './types';
