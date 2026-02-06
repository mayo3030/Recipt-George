
import React from 'react';
import { Invoice, BusinessProfile } from '../types';
import { SomaLogo } from '../constants';

interface InvoiceDocumentProps {
  invoice: Invoice;
  profile: BusinessProfile;
}

const InvoiceDocument: React.FC<InvoiceDocumentProps> = ({ invoice, profile }) => {
  return (
    <div 
      id={`invoice-${invoice.id}`} 
      className="bg-white p-[60px] w-full max-w-[850px] mx-auto shadow-2xl print:shadow-none min-h-[11in] flex flex-col text-[#1E293B] border-[1px] border-slate-100 print:border-none relative overflow-hidden font-sans"
    >
      {/* Official Watermark Background */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none flex items-center justify-center select-none rotate-[-30deg]">
        <h1 className="text-[120px] font-black uppercase tracking-[0.5em] text-[#3D85C6]">SOMA</h1>
      </div>

      {/* PAID STAMP for Receipts */}
      {invoice.isReceipt && (
        <div className="absolute top-[20%] right-[10%] opacity-20 rotate-[-15deg] pointer-events-none z-0">
          <div className="border-[8px] border-emerald-500 rounded-3xl px-12 py-4">
            <h2 className="text-7xl font-black text-emerald-600 uppercase tracking-tighter">PAID</h2>
            <p className="text-emerald-500 text-center font-black text-xs uppercase tracking-[0.2em] mt-2">Soma Healthcare Reconciled</p>
          </div>
        </div>
      )}

      {/* Header Section */}
      <div className="flex justify-between items-start mb-20 border-b-[6px] border-[#3D85C6] pb-12 relative z-10">
        <div className="flex items-center gap-8">
          <div className="bg-[#8ccfff] p-5 rounded-[2rem] shadow-sm">
             <svg viewBox="0 0 100 100" className="w-20 h-20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M50 42 C50 36, 43 31, 37 36 C31 41, 50 56, 50 56 C50 56, 69 41, 63 36 C57 31, 50 36, 50 42" stroke="white" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M22 55 C22 55 21 65 35 65 L60 65 C70 65 80 62 82 58 C84 54 78 52 75 55 C72 58 65 60 55 60 C45 60 30 57 22 55" stroke="white" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
             </svg>
          </div>
          <div>
            <h1 className="text-4xl font-[900] text-[#1E3A8A] tracking-tighter uppercase leading-none mb-2">Soma Healthcare</h1>
            <p className="text-[11px] font-black text-[#3D85C6] uppercase tracking-[0.4em]">Advanced Clinical Physiotherapy</p>
          </div>
        </div>
        
        <div className="text-right">
          <h2 className={`text-5xl font-[900] uppercase tracking-tighter ${invoice.isReceipt ? 'text-emerald-600' : 'text-[#3D85C6]'}`}>
            {invoice.isReceipt ? 'Receipt' : 'Tax Invoice'}
          </h2>
          <div className="mt-6 flex flex-col items-end gap-2">
             <div className="bg-slate-50 border border-slate-200 px-6 py-3 rounded-2xl flex items-center gap-6 shadow-sm">
                <div>
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">Reference No.</p>
                  <p className="text-base font-black text-[#1E3A8A] mt-1 italic">INV-{invoice.invoiceNumber}</p>
                </div>
                <div className="h-8 w-px bg-slate-200"></div>
                <div>
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">Date of Issue</p>
                  <p className="text-base font-black text-[#1E3A8A] mt-1">{invoice.date}</p>
                </div>
             </div>
          </div>
        </div>
      </div>

      {/* Patient & Provider Grid */}
      <div className="grid grid-cols-12 gap-10 mb-20 relative z-10">
        <div className="col-span-7">
           <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
              <h4 className="text-[10px] font-black text-[#3D85C6] uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#3D85C6]"></span>
                Billable Patient Information
              </h4>
              <p className="text-3xl font-[900] text-[#1E3A8A] leading-tight mb-3">{invoice.clientName}</p>
              {invoice.billTo && <p className="text-sm font-semibold text-slate-500 leading-relaxed mb-4">{invoice.billTo}</p>}
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-50/50 rounded-xl border border-blue-100/50 text-[10px] font-black text-blue-500">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor"><path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" /><path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" /></svg>
                {invoice.recipientEmail}
              </div>
           </div>
        </div>

        <div className="col-span-5 text-right flex flex-col items-end pt-4">
           <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Registered Provider</h4>
           <div className="space-y-1">
              <p className="text-2xl font-[900] text-[#1E3A8A]">George Salama</p>
              <p className="text-sm font-bold text-[#3D85C6] italic">Principal Physiotherapist</p>
              <div className="mt-6 pt-4 space-y-2">
                 <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">ABN: {profile.abn}</p>
                 <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{profile.address}</p>
                 <div className="mt-4 inline-flex flex-col items-end gap-1">
                    <span className="text-[8px] font-black text-blue-600 bg-blue-50 border border-blue-100 px-4 py-1.5 rounded-full tracking-tighter uppercase shadow-sm">PROVIDER: 5672405L</span>
                    <span className="text-[8px] font-black text-blue-400 bg-slate-50 border border-slate-100 px-4 py-1.5 rounded-full tracking-tighter uppercase">AHPRA: PHY0002096508</span>
                 </div>
              </div>
           </div>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="flex-grow relative z-10">
        <table className="w-full border-separate border-spacing-0">
          <thead>
            <tr className="bg-[#1E3A8A]">
              <th className="py-6 px-8 text-[11px] font-black uppercase text-white tracking-[0.2em] text-left rounded-tl-[2.5rem]">Service Description</th>
              <th className="py-6 px-8 text-[11px] font-black uppercase text-white tracking-[0.2em] text-center">Qty</th>
              <th className="py-6 px-8 text-[11px] font-black uppercase text-white tracking-[0.2em] text-right rounded-tr-[2.5rem]">Amount (AUD)</th>
            </tr>
          </thead>
          <tbody className="bg-white border-x border-slate-100">
            {invoice.sessions.map((session, index) => (
              <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                <td className="py-8 px-8 border-b border-slate-100">
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest italic">{session.date}</span>
                    <p className="font-extrabold text-slate-800 text-base">{session.description}</p>
                    <p className="text-[9px] text-slate-400 font-bold uppercase">Professional Physiotherapy Consultation</p>
                  </div>
                </td>
                <td className="py-8 px-8 border-b border-slate-100 text-center font-bold text-slate-500 text-sm">{session.quantity}</td>
                <td className="py-8 px-8 border-b border-slate-100 text-right font-black text-[#1E3A8A] text-xl">
                  ${session.total.toLocaleString('en-AU', { minimumFractionDigits: 2 })}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
             <tr className="bg-slate-900">
                <td colSpan={2} className="py-12 px-10 text-right rounded-bl-[2.5rem]">
                   <p className="text-[12px] font-black text-slate-400 uppercase tracking-[0.4em]">Total Balance Due</p>
                </td>
                <td className="py-12 px-10 text-right rounded-br-[2.5rem]">
                   <p className="text-6xl font-[900] text-white tracking-tighter leading-none">
                     ${invoice.totalAmount.toLocaleString('en-AU', { minimumFractionDigits: 2 })}
                   </p>
                </td>
             </tr>
          </tfoot>
        </table>
      </div>

      {/* Compliance & Verification Footer */}
      <div className="mt-20 grid grid-cols-12 gap-10 border-t border-slate-100 pt-12 relative z-10">
        <div className="col-span-8">
           <div className="bg-slate-50 p-8 rounded-[2.5rem] border border-slate-100 mb-8 flex justify-between items-center group">
              <div>
                 <h5 className="text-[10px] font-black text-[#1E3A8A] uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                   <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-[#3D85C6]" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" /></svg>
                   Secure Bank Transfer
                 </h5>
                 <div className="grid grid-cols-2 gap-8">
                    <div>
                       <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Account Name</p>
                       <p className="text-sm font-black text-slate-700">{profile.bankDetails.accountName}</p>
                    </div>
                    <div>
                       <p className="text-[8px] font-black text-slate-400 uppercase mb-1">BSB / Account No.</p>
                       <p className="text-sm font-black text-[#3D85C6]">{profile.bankDetails.bsb} / {profile.bankDetails.accountNumber}</p>
                    </div>
                 </div>
              </div>
              <div className="w-20 h-20 bg-white p-2 rounded-2xl border border-slate-100 flex items-center justify-center opacity-40 grayscale group-hover:opacity-100 transition-all cursor-help">
                 <div className="w-full h-full border-2 border-slate-100 rounded-lg flex flex-col items-center justify-center text-[6px] font-black text-slate-300 uppercase text-center leading-none">
                   Scan to<br/>Verify
                   <div className="mt-1 grid grid-cols-4 gap-0.5">
                     {[...Array(16)].map((_, i) => <div key={i} className="w-1 h-1 bg-slate-100"></div>)}
                   </div>
                 </div>
              </div>
           </div>
           <p className="text-[9px] font-bold text-slate-400 italic leading-relaxed px-4">
             Certified Medical Record: All services rendered are GST-Exempt under s 38-7 of the GST Act (Australia). 
             Practitioner George Salama is a registered Physiotherapy provider.
           </p>
        </div>
        
        <div className="col-span-4 text-right flex flex-col justify-end">
           <div className="mb-6">
              <p className="text-[11px] font-black text-emerald-500 uppercase tracking-[0.3em] mb-2 italic">
                 {invoice.isReceipt ? '✓ Verified Payment' : 'Outstanding Payment Due'}
              </p>
              <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                 <div className={`h-full transition-all duration-1000 ${invoice.isReceipt ? 'w-full bg-emerald-500' : 'w-1/3 bg-[#3D85C6]'}`}></div>
              </div>
           </div>
           <div className="opacity-10 grayscale scale-90 origin-right">
              <SomaLogo size="small" />
           </div>
        </div>
      </div>
    </div>
  );
};

export default InvoiceDocument;
