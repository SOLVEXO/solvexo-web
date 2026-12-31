import type { KybBusinessType, KybDocumentType, KybStatus } from '@/api/services/kyb';

export const KYB_STATUS: Record<KybStatus, { label: string; color: 'gray' | 'yellow' | 'green' | 'red' }> = {
  draft: { label: 'Not sent yet', color: 'gray' },
  submitted: { label: 'Waiting for review', color: 'yellow' },
  verified: { label: 'Verified', color: 'green' },
  rejected: { label: 'Rejected', color: 'red' },
};
export const KYB_BUSINESS: Record<KybBusinessType, string> = { sole_proprietor: 'Sole proprietor', partnership: 'Partnership', company: 'Company' };
export const KYB_DOCUMENT: Record<KybDocumentType, string> = {
  owner_cnic: "Owner's CNIC", business_registration: 'Business registration', tax_registration: 'Tax registration (NTN)', bank_proof: 'Bank proof', address_proof: 'Address proof',
};
