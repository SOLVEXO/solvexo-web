import client from '../client';

interface Wrapped<T> { data: T }
const unwrap = async <T,>(p: Promise<unknown>) => ((await p) as Wrapped<T>).data;

export type KybStatus = 'draft' | 'submitted' | 'verified' | 'rejected';
export type KybBusinessType = 'sole_proprietor' | 'partnership' | 'company';
export type KybDocumentType = 'owner_cnic' | 'business_registration' | 'tax_registration' | 'bank_proof' | 'address_proof';
export interface KybDocument { id: string; type: KybDocumentType; fileName: string; uploadedAt: string }
export interface KybContact { name: string | null; designation: string | null; email: string | null; phone: string | null }

interface KybCommon {
  storeId: string; status: KybStatus; businessType: KybBusinessType | null; legalBusinessName: string | null; businessAddress: string | null;
  contact: KybContact; bankName: string | null; documents: KybDocument[];
  requirements: { requiredDocuments: KybDocumentType[]; optionalDocuments: KybDocumentType[]; missingDocuments: KybDocumentType[] };
  submittedAt: string | null; rejectionReason: string | null; digitalPaymentsEnabled: boolean;
}
/** What the owner gets: the private numbers come back masked. */
export interface OwnKyb extends KybCommon { cnicMasked: string | null; ntnMasked: string | null; ibanMasked: string | null; accountTitleSet: boolean }
export interface KybDraft {
  businessType?: KybBusinessType | null; legalBusinessName?: string; businessAddress?: string; bankName?: string;
  contact?: Partial<KybContact>; cnic?: string; ntn?: string; iban?: string; accountTitle?: string;
}

/** What a reviewer gets: decrypted, and every view is recorded. */
export interface KybDetail extends KybCommon {
  store: { name: string; slug: string } | null;
  cnic: string | null; ntn: string | null; iban: string | null; accountTitle: string | null;
  subMerchant: { ref: string | null; providerKey: string | null };
  history: { action: string; note: string | null; actorRole: string; at: string }[];
}
export interface KybRow {
  storeId: string; storeName: string | null; status: KybStatus; businessType: KybBusinessType | null; legalBusinessName: string | null;
  submittedAt: string | null; documentCount: number; digitalPaymentsEnabled: boolean;
}
export interface KybRetention { afterClosureDays: number | null; purgeEnabled: boolean }
export interface KybPurgeReport { skipped: boolean; reason?: string; dryRun: boolean; eligible: number; purged: number; failed?: number }

const own = (s: string) => `/api/kyb/${s}`;
const admin = '/api/admin/kyb';

export const kybApi = {
  mine: (s: string) => unwrap<OwnKyb>(client.get(own(s))),
  save: (s: string, draft: KybDraft) => unwrap<OwnKyb>(client.put(`${own(s)}/draft`, draft)),
  upload: (s: string, type: KybDocumentType, file: File) => {
    const form = new FormData();
    form.append('type', type);
    form.append('file', file);
    return unwrap<OwnKyb>(client.post(`${own(s)}/documents`, form, { timeout: 120_000 }));
  },
  removeDocument: (s: string, docId: string) => unwrap<OwnKyb>(client.delete(`${own(s)}/documents/${docId}`)),
  submit: (s: string) => unwrap<OwnKyb>(client.post(`${own(s)}/submit`, {})),

  list: (params: { status: string; q?: string; page: number; limit: number }) =>
    unwrap<{ items: KybRow[]; total: number }>(client.get(`${admin}/submissions`, { params })),
  detail: (s: string) => unwrap<KybDetail>(client.get(`${admin}/submissions/${s}`)),
  documentUrl: (s: string, docId: string) => unwrap<{ url: string }>(client.get(`${admin}/submissions/${s}/documents/${docId}/url`)),
  approve: (s: string) => client.post(`${admin}/submissions/${s}/approve`, {}),
  reject: (s: string, reason: string) => client.post(`${admin}/submissions/${s}/reject`, { reason }),
  setSubMerchant: (s: string, providerKey: string, ref: string) => client.put(`${admin}/submissions/${s}/sub-merchant`, { providerKey, ref }),
  retention: () => unwrap<KybRetention>(client.get(`${admin}/retention`)),
  saveRetention: (body: KybRetention) => unwrap<KybRetention>(client.put(`${admin}/retention`, body)),
  runRetention: (dryRun: boolean) => unwrap<KybPurgeReport>(client.post(`${admin}/retention/run`, { dryRun })),
};
