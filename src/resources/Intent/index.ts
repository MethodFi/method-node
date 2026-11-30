import Resource, { IRequestConfig } from '../../resource';
import Configuration, { IResponse } from '../../configuration';

export const IntentEvents = {
  user_signed_up: 'user.signed_up',
  user_logged_in: 'user.logged_in',
  user_session_started: 'user.session_started',
  user_onboarding_started: 'user.onboarding_started',
  user_onboarding_completed: 'user.onboarding_completed',
  user_profile_updated: 'user.profile_updated',
  pfm_app_opened: 'pfm.app_opened',
  pfm_dashboard_opened: 'pfm.dashboard_opened',
  pfm_payoff_plan_started: 'pfm.payoff_plan_started',
  pfm_payoff_plan_completed: 'pfm.payoff_plan_completed',
  lending_prequalification_started: 'lending.prequalification_started',
  lending_prequalified: 'lending.prequalified',
  lending_eligible_new: 'lending.eligible_new',
  lending_eligible_maintain: 'lending.eligible_maintain',
  lending_application_started: 'lending.application_started',
  lending_application_submitted: 'lending.application_submitted',
  lending_offer_sent: 'lending.offer_sent',
  lending_offer_viewed: 'lending.offer_viewed',
  lending_offer_accepted: 'lending.offer_accepted',
  commerce_item_added_to_cart: 'commerce.item_added_to_cart',
  commerce_checkout_started: 'commerce.checkout_started',
  commerce_payment_step_opened: 'commerce.payment_step_opened',
  commerce_payment_method_selected: 'commerce.payment_method_selected',
} as const;

export type TIntentEvents = typeof IntentEvents[keyof typeof IntentEvents];

export const IntentSources = {
  website: 'website',
  app: 'app',
  email: 'email',
  chat: 'chat',
} as const;

export type TIntentSources = keyof typeof IntentSources;

export interface IIntentAddress {
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  zip: string;
};

export interface IIntentIndividual {
  first_name: string;
  last_name: string;
  phone?: string | null;
  email?: string | null;
  dob?: string | null;
  address?: IIntentAddress | null;
};

export type TIntentIdentity =
  | {
    entity_id: string;
    individual?: never;
  }
  | {
    individual: IIntentIndividual;
    entity_id?: never;
  };

export interface IIntentContext {
  external_user_id: string | null;
  session_id: string | null;
  source: TIntentSources | null;
  client_ip_address: string | null;
  client_user_agent: string | null;
};

export interface IIntentContextOpts {
  external_user_id?: string | null;
  session_id?: string | null;
  source?: TIntentSources | null;
  client_ip_address?: string | null;
  client_user_agent?: string | null;
};

export interface IIntent {
  id: string;
  event: TIntentEvents;
  context: IIntentContext;
  metadata: Record<string, any> | null;
  created_at: string;
  updated_at: string;
};

export interface IIntentCreateOpts {
  event: TIntentEvents;
  identity: TIntentIdentity;
  context?: IIntentContextOpts | null;
  metadata?: Record<string, any> | null;
};

export default class Intent extends Resource {
  constructor(config: Configuration) {
    super(config.addPath('intents'));
  }

  /**
   * Creates a new Intent for a user journey event.
   * https://docs.methodfi.com/reference/intents/create
   *
   * @param opts IIntentCreateOpts
   * @param requestConfig Idempotency key: { idempotency_key: string }
   * @returns Returns the newly created Intent object.
   */

  async create(opts: IIntentCreateOpts, requestConfig?: IRequestConfig) {
    return super._create<IResponse<IIntent>, IIntentCreateOpts>(opts, undefined, requestConfig);
  }
};
