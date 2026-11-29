import Resource from '../../resource';
import Configuration, { IResponse } from '../../configuration';

export const FileTypes = {
  raw_credit_report: 'raw_credit_report',
  credit_report_pdf: 'credit_report_pdf',
} as const;

export type TFileTypes = keyof typeof FileTypes;

export interface IFile {
  id: string;
  type: TFileTypes;
  mime_type: string;
  download_url: string;
  download_expires_at: string;
  created_at: string;
  updated_at: string;
};

export default class File extends Resource {
  constructor(config: Configuration) {
    super(config.addPath('files'));
  }

  /**
   * Retrieves a File and its metadata, including a temporary download URL.
   * https://docs.methodfi.com/reference/files/retrieve
   *
   * @param file_id ID of the File (`file_...`)
   * @returns Returns the File object.
   */

  async retrieve(file_id: string) {
    return super._getWithId<IResponse<IFile>>(file_id);
  }

  /**
   * Streams the File's raw contents directly as a Buffer.
   * Decode with `.toString('utf8')` for JSON or XML files.
   * https://docs.methodfi.com/reference/files/download
   *
   * @param file_id ID of the File (`file_...`)
   * @returns Returns the File's raw bytes as a Buffer.
   */

  async download(file_id: string): Promise<Buffer> {
    const data = await super._download<ArrayBuffer | Buffer>(file_id, {
      responseType: 'arraybuffer',
    });
    return Buffer.isBuffer(data) ? data : Buffer.from(data);
  }
};
