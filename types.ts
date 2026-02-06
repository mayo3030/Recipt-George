
export interface Session {
  date: string;
  description: string;
  unitPrice: number;
  quantity: string; // e.g., "1 hr", "30 mins", "45 mins"
  total: number;
}

export type DispatchStatus = 'pending' | 'sent' | 'failed';

export interface Invoice {
  id: string;
  invoiceNumber: string;
  date: string; // Invoice issue date
  clientName: string;
  recipientEmail: string;
  ccEmail?: string;
  billTo?: string;
  sessions: Session[];
  totalAmount: number;
  isReceipt: boolean;
  notes?: string;
  dispatchStatus?: DispatchStatus;
  sentAt?: string;
}

export interface BusinessProfile {
  name: string;
  address: string;
  phone: string;
  abn: string;
  email: string;
  bankDetails: {
    accountName: string;
    bsb: string;
    accountNumber: string;
    terms: string;
  };
}
