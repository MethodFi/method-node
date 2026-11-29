import { expect } from 'chai';
import {
  after, before, beforeEach, describe, it,
} from 'mocha';
import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';
import type { AddressInfo } from 'net';
import {
  Method,
  Environments,
  DEFAULT_METHOD_VERSION,
  SDK_VERSION,
  MethodInvalidRequestError,
  AccountTypes,
  AccountStatuses,
  AccountConsentStatuses,
  EntityTypes,
  PaymentStatuses,
  PaymentFundStatuses,
  OpalModes,
  AccountFiltersAccountTypes,
  ReportScheduleTypes,
  FileTypes,
  IntentEvents,
} from '../../src';

interface ICapturedRequest {
  method: string;
  url: string;
  headers: http.IncomingHttpHeaders;
  body: string;
}

describe('SDK v3.2.0 - offline unit tests', () => {
  let server: http.Server;
  let baseURL: string;
  let client: Method;
  let requests: ICapturedRequest[] = [];
  let nextResponseBody: string | Buffer | object = { success: true, data: {}, message: null };
  let nextContentType = 'application/json';
  let nextStatusCode = 200;
  let customHandler: ((req: http.IncomingMessage, res: http.ServerResponse, count: number) => boolean) | null = null;

  before((done) => {
    server = http.createServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on('data', (chunk) => chunks.push(chunk));
      req.on('end', () => {
        requests.push({
          method: req.method || '',
          url: req.url || '',
          headers: req.headers,
          body: Buffer.concat(chunks).toString('utf8'),
        });
        if (customHandler && customHandler(req, res, requests.length)) {
          return;
        }
        res.statusCode = nextStatusCode;
        res.setHeader('content-type', nextContentType);
        if (Buffer.isBuffer(nextResponseBody)) {
          res.end(nextResponseBody);
        } else if (typeof nextResponseBody === 'string') {
          res.end(nextResponseBody);
        } else {
          res.end(JSON.stringify(nextResponseBody));
        }
      });
    });

    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as AddressInfo;
      baseURL = `http://127.0.0.1:${port}`;
      client = new Method({
        apiKey: 'sk_test_key',
        env: Environments.dev,
        baseURL,
      });
      done();
    });
  });

  after((done) => {
    server.close(() => done());
  });

  beforeEach(() => {
    requests = [];
    nextResponseBody = { success: true, data: {}, message: null };
    nextContentType = 'application/json';
    nextStatusCode = 200;
    customHandler = null;
  });

  describe('versioning & configuration', () => {
    it('keeps SDK_VERSION in sync with package.json and sets User-Agent header', async () => {
      const pkgPath = path.resolve(__dirname, '../../../package.json');
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      expect(SDK_VERSION).to.equal(pkg.version);

      await client.ping();
      expect(requests).to.have.length(1);
      expect(requests[0].headers['user-agent']).to.equal(`Method-Node/v${pkg.version}`);
      expect(requests[0].headers['method-version']).to.equal(DEFAULT_METHOD_VERSION);
      expect(requests[0].headers['method-version']).to.equal('2026-03-30');
    });

    it('supports overriding methodVersion across resources and subresources', async () => {
      const customClient = new Method({
        apiKey: 'sk_test_key',
        env: Environments.dev,
        baseURL,
        methodVersion: '2025-12-01',
      });

      await customClient.ping();
      await customClient.accounts('acc_123').preauth.retrieve('preauth_456');

      expect(requests).to.have.length(2);
      expect(requests[0].headers['method-version']).to.equal('2025-12-01');
      expect(requests[1].headers['method-version']).to.equal('2025-12-01');
    });

    it('rejects empty methodVersion strings', () => {
      expect(() => new Method({
        apiKey: 'sk_test_key',
        env: Environments.dev,
        methodVersion: '   ',
      })).to.throw('Invalid methodVersion');
    });

    it('retries a 503 -> 200 response cleanly with axiosRetryConfig without last_response crash', async () => {
      customHandler = (_req, res, count) => {
        if (count === 1) {
          res.statusCode = 503;
          res.setHeader('content-type', 'application/json');
          res.end(JSON.stringify({ success: false, data: null, message: 'Service Unavailable' }));
          return true;
        }
        res.statusCode = 200;
        res.setHeader('content-type', 'application/json');
        res.end(JSON.stringify({ success: true, data: { id: 'file_retry_ok' }, message: null }));
        return true;
      };

      const retryClient = new Method({
        apiKey: 'sk_test_key',
        env: Environments.dev,
        baseURL,
        axiosRetryConfig: {
          retries: 1,
          retryCondition: () => true,
          retryDelay: () => 0,
        },
      });

      const res = await retryClient.files.retrieve('file_retry_ok');
      expect(requests).to.have.length(2);
      expect(res.id).to.equal('file_retry_ok');
      expect(res.last_response.status).to.equal(200);
    });
  });

  describe('files resource (/files)', () => {
    it('retrieves file metadata via GET /files/:fileId', async () => {
      nextResponseBody = {
        success: true,
        data: {
          id: 'file_jZWkPMhXPeYAn',
          type: FileTypes.raw_credit_report,
          mime_type: 'application/json',
          download_url: 'https://example.com/signed',
          download_expires_at: '2026-06-01T15:00:00.000Z',
          created_at: '2026-06-01T14:00:00.000Z',
          updated_at: '2026-06-01T14:00:00.000Z',
        },
        message: null,
      };

      const file = await client.files.retrieve('file_jZWkPMhXPeYAn');
      expect(requests[0].method).to.equal('GET');
      expect(requests[0].url).to.equal('/files/file_jZWkPMhXPeYAn');
      expect(file.id).to.equal('file_jZWkPMhXPeYAn');
      expect(file.type).to.equal('raw_credit_report');
    });

    it('downloads binary PDF bytes intact as a Buffer via GET /files/:fileId/download', async () => {
      const pdfBytes = Buffer.from([
        0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a,
        0xff, 0xd8, 0x80, 0x00, 0xfe, 0x7f, 0x81, 0x90,
      ]);
      nextContentType = 'application/pdf';
      nextResponseBody = pdfBytes;

      const downloaded = await client.files.download('file_pdf_123');
      expect(requests[0].method).to.equal('GET');
      expect(requests[0].url).to.equal('/files/file_pdf_123/download');
      expect(Buffer.isBuffer(downloaded)).to.equal(true);
      expect(downloaded.equals(pdfBytes)).to.equal(true);
    });

    it('downloads JSON and XML files as raw Buffer without auto-parsing', async () => {
      nextContentType = 'application/json';
      nextResponseBody = '{"credit_report":true}';

      const downloaded = await client.files.download('file_json_123');
      expect(Buffer.isBuffer(downloaded)).to.equal(true);
      expect(downloaded.toString('utf8')).to.equal('{"credit_report":true}');
    });

    it('decodes binary error responses into typed MethodError on files.download()', async () => {
      nextStatusCode = 404;
      nextContentType = 'application/json';
      nextResponseBody = {
        success: false,
        data: {
          error: {
            type: 'INVALID_REQUEST',
            code: 404,
            sub_type: 'RESOURCE_NOT_FOUND',
            message: 'File not found.',
          },
        },
        message: 'File not found.',
      };

      let caught: unknown;
      try {
        await client.files.download('file_missing');
      } catch (err) {
        caught = err;
      }

      expect(caught).to.be.instanceOf(MethodInvalidRequestError);
      expect((caught as MethodInvalidRequestError).sub_type).to.equal('RESOURCE_NOT_FOUND');
      expect((caught as MethodInvalidRequestError).message).to.equal('File not found.');
    });
  });

  describe('intents resource (/intents)', () => {
    it('creates an intent via POST /intents', async () => {
      nextResponseBody = {
        success: true,
        data: {
          id: 'int_evt_PmK4qT7xVbN9c',
          event: IntentEvents.lending_application_started,
          context: {
            external_user_id: 'usr_8842',
            session_id: 'sess_51c0',
            source: 'app',
            client_ip_address: null,
            client_user_agent: null,
          },
          metadata: null,
          created_at: '2026-11-16T15:00:00.000Z',
          updated_at: '2026-11-16T15:00:00.000Z',
        },
        message: null,
      };

      const intent = await client.intents.create({
        event: IntentEvents.lending_application_started,
        identity: { entity_id: 'ent_au22b1fbFJbp8' },
        context: { external_user_id: 'usr_8842', session_id: 'sess_51c0', source: 'app' },
      });

      expect(requests[0].method).to.equal('POST');
      expect(requests[0].url).to.equal('/intents');
      expect(JSON.parse(requests[0].body)).to.deep.equal({
        event: 'lending.application_started',
        identity: { entity_id: 'ent_au22b1fbFJbp8' },
        context: { external_user_id: 'usr_8842', session_id: 'sess_51c0', source: 'app' },
      });
      expect(intent.id).to.equal('int_evt_PmK4qT7xVbN9c');
    });
  });

  describe('accounts preauth & paymentInstruments.update', () => {
    it('creates and retrieves PreauthSignals assessments under /accounts/:accountId/preauth', async () => {
      await client.accounts('acc_4m9amk4KFiaQX').preauth.create({
        purchase: { amount: 9999, mcc: '4511' },
      });
      await client.accounts('acc_4m9amk4KFiaQX').preauth.retrieve('preauth_qV7kRaFm4JNxw');

      expect(requests[0].method).to.equal('POST');
      expect(requests[0].url).to.equal('/accounts/acc_4m9amk4KFiaQX/preauth');
      expect(JSON.parse(requests[0].body)).to.deep.equal({
        purchase: { amount: 9999, mcc: '4511' },
      });
      expect(requests[1].method).to.equal('GET');
      expect(requests[1].url).to.equal('/accounts/acc_4m9amk4KFiaQX/preauth/preauth_qV7kRaFm4JNxw');
    });

    it('updates a payment instrument via PUT /accounts/:accountId/payment_instruments/:pmtInsId', async () => {
      await client.accounts('acc_GAzrD99cUqGEN').paymentInstruments.update(
        'pmt_inst_cLbaArHhfDBDf',
        { inbound_achwire_payment: { reversal_account: 'acc_BcRdHNjb9TYKY' } },
        { idempotency_key: 'pi-upd-1' },
      );

      expect(requests[0].method).to.equal('PUT');
      expect(requests[0].url).to.equal('/accounts/acc_GAzrD99cUqGEN/payment_instruments/pmt_inst_cLbaArHhfDBDf');
      expect(requests[0].headers['idempotency-key']).to.equal('pi-upd-1');
      expect(JSON.parse(requests[0].body)).to.deep.equal({
        inbound_achwire_payment: { reversal_account: 'acc_BcRdHNjb9TYKY' },
      });
    });
  });

  describe('reports.list & reportSchedules', () => {
    it('lists reports via GET /reports with query params', async () => {
      nextResponseBody = { success: true, data: [], message: null };

      const reports = await client.reports.list({
        from_date: '2026-03-01',
        to_date: '2026-03-31',
      });

      expect(reports).to.deep.equal([]);
      expect(requests[0].method).to.equal('GET');
      expect(requests[0].url).to.equal('/reports?from_date=2026-03-01&to_date=2026-03-31');
    });

    it('supports full reportSchedules CRUD matching 2026-03-30 API', async () => {
      await client.reportSchedules.create({
        type: ReportScheduleTypes.payments_created_previous_day,
        email_recipients: ['reports@example.com'],
      });
      nextResponseBody = { success: true, data: [], message: null };
      await client.reportSchedules.list();
      nextResponseBody = { success: true, data: { id: 'rpt_sch_1' }, message: null };
      await client.reportSchedules.retrieve('rpt_sch_1');
      await client.reportSchedules.update(
        'rpt_sch_1',
        { email_recipients: ['ops@example.com'] },
        { idempotency_key: 'rs-upd-1' },
      );
      nextResponseBody = { success: true, data: null, message: null };
      const deleted: null = await client.reportSchedules.delete('rpt_sch_1', { idempotency_key: 'rs-del-1' });

      expect(requests[0].method).to.equal('POST');
      expect(requests[0].url).to.equal('/report_schedules');
      expect(JSON.parse(requests[0].body)).to.deep.equal({
        type: 'payments.created.previous_day',
        email_recipients: ['reports@example.com'],
      });

      expect(requests[1].method).to.equal('GET');
      expect(requests[1].url).to.equal('/report_schedules');

      expect(requests[2].method).to.equal('GET');
      expect(requests[2].url).to.equal('/report_schedules/rpt_sch_1');

      expect(requests[3].method).to.equal('PUT');
      expect(requests[3].url).to.equal('/report_schedules/rpt_sch_1');
      expect(requests[3].headers['idempotency-key']).to.equal('rs-upd-1');
      expect(JSON.parse(requests[3].body)).to.deep.equal({ email_recipients: ['ops@example.com'] });

      expect(requests[4].method).to.equal('DELETE');
      expect(requests[4].url).to.equal('/report_schedules/rpt_sch_1');
      expect(requests[4].headers['idempotency-key']).to.equal('rs-del-1');
      expect(deleted).to.equal(null);
    });
  });

  describe('opal token, sessions, events & balance_transfer', () => {
    it('supports balance_transfer mode, student_loans filter, and optional exclude', async () => {
      await client.opal.token.create({
        entity_id: 'ent_123',
        mode: OpalModes.balance_transfer,
        balance_transfer: {
          loan_amount: 500000,
          minimum_payment: 10000,
          maximum_payment: 500000,
          account_filters: {
            include: {
              account_types: [AccountFiltersAccountTypes.credit_card, AccountFiltersAccountTypes.student_loans],
            },
          },
        },
      });

      expect(requests[0].method).to.equal('POST');
      expect(requests[0].url).to.equal('/opal/token');
      expect(requests[0].headers.authorization).to.equal('Bearer sk_test_key');
      const body = JSON.parse(requests[0].body);
      expect(body.mode).to.equal('balance_transfer');
      expect(body.balance_transfer.account_filters.include.account_types).to.deep.equal([
        'credit_card',
        'student_loans',
      ]);
    });

    it('authenticates opal.token.retrieve, opal.token.deactivate, and opal.events.list with the Opal token', async () => {
      const otkn = 'otkn_test_bearer_123';
      await client.opal.token.retrieve(otkn);
      nextResponseBody = { success: true, data: null, message: null };
      const deactivated: null = await client.opal.token.deactivate(otkn);
      expect(deactivated).to.equal(null);
      nextResponseBody = { success: true, data: [], message: null };
      await client.opal.events.list(otkn);

      expect(requests[0].method).to.equal('GET');
      expect(requests[0].url).to.equal('/opal/token');
      expect(requests[0].headers.authorization).to.equal(`Bearer ${otkn}`);

      expect(requests[1].method).to.equal('DELETE');
      expect(requests[1].url).to.equal('/opal/token');
      expect(requests[1].headers.authorization).to.equal(`Bearer ${otkn}`);

      expect(requests[2].method).to.equal('GET');
      expect(requests[2].url).to.equal('/opal/events');
      expect(requests[2].headers.authorization).to.equal(`Bearer ${otkn}`);
    });

    it('retrieves and releases payments for Opal sessions using the secret API key', async () => {
      await client.opal.sessions.retrieve('osess_abc123');
      await client.opal.sessions.releasePayments('osess_abc123', { source: 'acc_src_1' });
      await client.opal.sessions.releasePayments('osess_abc123');

      expect(requests[0].method).to.equal('GET');
      expect(requests[0].url).to.equal('/opal/sessions/osess_abc123');
      expect(requests[0].headers.authorization).to.equal('Bearer sk_test_key');

      expect(requests[1].method).to.equal('POST');
      expect(requests[1].url).to.equal('/opal/sessions/osess_abc123');
      expect(JSON.parse(requests[1].body)).to.deep.equal({
        action: 'release_payments',
        data: { source: 'acc_src_1' },
      });

      expect(requests[2].method).to.equal('POST');
      expect(requests[2].url).to.equal('/opal/sessions/osess_abc123');
      expect(JSON.parse(requests[2].body)).to.deep.equal({
        action: 'release_payments',
      });
    });
  });

  describe('teams.mle.publicKeys alias & updated enums', () => {
    it('routes teams.mle.publicKeys.list() to /teams/mle/public_keys', async () => {
      nextResponseBody = { success: true, data: [], message: null };
      await client.teams.mle.publicKeys.list();

      expect(requests[0].method).to.equal('GET');
      expect(requests[0].url).to.equal('/teams/mle/public_keys');
    });

    it('exposes updated Account, Entity, Payment, and Opal enum values', () => {
      expect(AccountTypes.clearing).to.equal('clearing');
      expect(AccountTypes.debit_card).to.equal('debit_card');
      expect(AccountTypes.wire).to.equal('wire');
      expect(AccountStatuses.processing).to.equal('processing');
      expect(AccountStatuses.pending_exchange).to.equal('pending_exchange');
      expect(AccountConsentStatuses.approved).to.equal('approved');
      expect(EntityTypes.llc).to.equal('llc');
      expect(EntityTypes.c_corporation).to.equal('c_corporation');
      expect(PaymentStatuses.partial_reversal_processing).to.equal('partial_reversal_processing');
      expect(PaymentStatuses.partially_reversed).to.equal('partially_reversed');
      expect(PaymentFundStatuses.pending_consolidation).to.equal('pending_consolidation');
      expect(PaymentFundStatuses.transmitting).to.equal('transmitting');
      expect(PaymentFundStatuses.transmitted).to.equal('transmitted');
      expect(PaymentFundStatuses.pending_clearing).to.equal('pending_clearing');
      expect(PaymentFundStatuses.hold).to.equal('hold');
      expect(OpalModes.balance_transfer).to.equal('balance_transfer');
      expect(AccountFiltersAccountTypes.student_loans).to.equal('student_loans');
    });
  });
});
