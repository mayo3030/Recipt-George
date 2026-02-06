import React, { useState, useMemo, useEffect, useRef } from 'react';
import { parseInvoicesFromText } from './services/geminiService';
import { Invoice, Session, DispatchStatus } from './types';
import { SOMA_PROFILE, SomaLogo } from './constants';
import InvoiceDocument from './components/InvoiceDocument';

const App: React.FC = () => {
  const [inputText, setInputText] = useState('');
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [parsingProgress, setParsingProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isDispatching, setIsDispatching] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending' | 'sent'>('all');
  const [dispatchStage, setDispatchStage] = useState<'idle' | 'generating' | 'sending' | 'sent' | 'failed'>('idle');
  const [pdfSizeKB, setPdfSizeKB] = useState<number | null>(null);
  const [detailedError, setDetailedError] = useState<string | null>(null);
  
  const [showSettings, setShowSettings] = useState(false);
  const [config, setConfig] = useState({
    serviceId: localStorage.getItem('soma_service_id') || '',
    templateId: localStorage.getItem('soma_template_id') || '',
    publicKey: localStorage.getItem('soma_public_key') || ''
  });

  useEffect(() => {
    // @ts-ignore
    if (window.emailjs && config.publicKey) {
      // @ts-ignore
      window.emailjs.init(config.publicKey);
    }
  }, [config.publicKey]);

  const saveConfig = () => {
    localStorage.setItem('soma_service_id', config.serviceId);
    localStorage.setItem('soma_template_id', config.templateId);
    localStorage.setItem('soma_public_key', config.publicKey);
    setShowSettings(false);
    // @ts-ignore
    if (window.emailjs) window.emailjs.init(config.publicKey);
  };

  const batchTotal = useMemo(() => 
    invoices.reduce((sum, inv) => sum + inv.totalAmount, 0), 
  [invoices]);

  const filteredInvoices = useMemo(() => {
    if (filter === 'all') return invoices;
    if (filter === 'pending') return invoices.filter(inv => !inv.dispatchStatus || inv.dispatchStatus === 'pending');
    if (filter === 'sent') return invoices.filter(inv => inv.dispatchStatus === 'sent');
    return invoices;
  }, [invoices, filter]);

  const currentInvoice = invoices.find(inv => inv.id === selectedInvoiceId);

  const toBase64 = (file: File): Promise<string> => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1]);
    };
    reader.onerror = error => reject(error);
  });

  const generatePDF = async (): Promise<File | null> => {
    const element = document.getElementById(`invoice-container-to-print`);
    if (!element || !currentInvoice) return null;

    try {
      // @ts-ignore
      const canvas = await html2canvas(element, {
        scale: 1.0, // Scale 1.0 is essential to stay under the 50KB EmailJS limit
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });
      
      const imgData = canvas.toDataURL('image/jpeg', 0.5); // Extremely high compression (50% quality)
      // @ts-ignore
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      
      pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
      
      const fileName = `${currentInvoice.clientName}_Invoice.pdf`.replace(/\s+/g, '_');
      const blob = pdf.output('blob');
      setPdfSizeKB(Math.round(blob.size / 1024));
      
      return new File([blob], fileName, { type: 'application/pdf' });
    } catch (err) {
      console.error('PDF Generation Error:', err);
      return null;
    }
  };

  const startRapidDispatch = async () => {
    if (!currentInvoice) return;
    
    if (!config.serviceId || !config.templateId || !config.publicKey) {
      setShowSettings(true);
      return;
    }

    setIsDispatching(true);
    setDispatchStage('generating');
    setDetailedError(null);
    setPdfSizeKB(null);
    
    const pdfFile = await generatePDF();
    
    if (pdfFile) {
      setDispatchStage('sending');
      
      try {
        const base64Data = await toBase64(pdfFile);
        const templateParams = {
          to_email: currentInvoice.recipientEmail,
          from_name: 'Soma Healthcare',
          subject: `${currentInvoice.clientName}_Soma Healthcare Records`,
          message: `Hi there,\n\nPlease find the attached invoice.\n\nRegards\nGeorge Salama`,
          content: base64Data, 
          file_name: pdfFile.name
        };

        // @ts-ignore
        const result = await window.emailjs.send(config.serviceId, config.templateId, templateParams);
        
        console.log("EmailJS Success:", result.status, result.text);
        setDispatchStage('sent');
        setInvoices(prev => prev.map(inv => inv.id === currentInvoice.id ? {...inv, dispatchStatus: 'sent'} : inv));
      } catch (err: any) {
        console.error('EmailJS Error Details:', err);
        setDetailedError(err?.text || err?.message || 'Unknown Server Error');
        setDispatchStage('failed');
      }
    } else {
      setDispatchStage('failed');
      setDetailedError('Failed to generate PDF document.');
    }
  };

  const handleParse = async () => {
    if (!inputText.trim()) return;
    setIsParsing(true);
    setError(null);
    try {
      const result = await parseInvoicesFromText(inputText);
      setInvoices(prev => [...prev, ...result.map(inv => ({...inv, id: inv.id || Math.random().toString(36).substr(2, 9), dispatchStatus: 'pending' as DispatchStatus}))]);
      if (result.length > 0) setSelectedInvoiceId(result[0].id);
      setIsParsing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI Sync Error');
      setIsParsing(false);
    }
  };

  const updateInvoice = (updated: Invoice) => {
    const totalAmount = updated.sessions.reduce((sum, s) => sum + (s.total || 0), 0);
    setInvoices(prev => prev.map(inv => inv.id === updated.id ? { ...updated, totalAmount } : inv));
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#F0F7FF]">
      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-[3rem] p-10 shadow-2xl border border-blue-100">
             <h3 className="text-2xl font-[900] text-[#1E3A8A] italic mb-2">Email Configuration</h3>
             <p className="text-[10px] text-slate-400 font-bold mb-6 italic">Must match your EmailJS Dashboard exactly.</p>
             <div className="space-y-4">
                <div className="space-y-1">
                   <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Service ID</label>
                   <input type="text" value={config.serviceId} onChange={e => setConfig({...config, serviceId: e.target.value})} className="w-full p-4 bg-slate-50 rounded-2xl text-sm font-bold outline-none border-2 border-transparent focus:border-blue-400" placeholder="service_xxxx" />
                </div>
                <div className="space-y-1">
                   <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Template ID</label>
                   <input type="text" value={config.templateId} onChange={e => setConfig({...config, templateId: e.target.value})} className="w-full p-4 bg-slate-50 rounded-2xl text-sm font-bold outline-none border-2 border-transparent focus:border-blue-400" placeholder="template_xxxx" />
                </div>
                <div className="space-y-1">
                   <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Public Key</label>
                   <input type="text" value={config.publicKey} onChange={e => setConfig({...config, publicKey: e.target.value})} className="w-full p-4 bg-slate-50 rounded-2xl text-sm font-bold outline-none border-2 border-transparent focus:border-blue-400" placeholder="Public Key" />
                </div>
             </div>
             <div className="mt-8 flex gap-3">
                <button onClick={() => setShowSettings(false)} className="flex-1 py-4 bg-slate-100 text-slate-400 rounded-2xl font-black text-[10px] uppercase tracking-widest">Cancel</button>
                <button onClick={saveConfig} className="flex-2 py-4 bg-[#1E3A8A] text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl px-10">Save Keys</button>
             </div>
          </div>
        </div>
      )}

      {/* Dispatch Assistant Modal with Live Debugger */}
      {isDispatching && currentInvoice && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-[#0F172A]/90 backdrop-blur-lg animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-2xl rounded-[4rem] p-12 shadow-2xl relative border border-blue-100 overflow-hidden">
             <div className="absolute top-0 left-0 w-full h-3 bg-gradient-to-r from-blue-400 via-emerald-400 to-blue-400"></div>
             
             <button onClick={() => { setIsDispatching(false); setDispatchStage('idle'); }} className="absolute top-8 right-8 p-3 bg-slate-50 rounded-full text-slate-300 hover:text-rose-500 transition-all">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
             </button>
             
             <div className="text-center mb-10">
                <h2 className="text-3xl font-[900] text-[#1E3A8A] italic mb-2 tracking-tighter uppercase">Automated Dispatch</h2>
                <div className="flex justify-center items-center gap-3">
                   {pdfSizeKB && (
                     <span className={`text-[10px] font-black px-4 py-1.5 rounded-full border ${pdfSizeKB > 50 ? 'bg-rose-50 text-rose-500 border-rose-100' : 'bg-emerald-50 text-emerald-500 border-emerald-100'}`}>
                        PDF SIZE: {pdfSizeKB} KB {pdfSizeKB > 50 ? '(⚠️ OVER 50KB LIMIT)' : '(✓ OK)'}
                     </span>
                   )}
                </div>
             </div>

             <div className="space-y-6">
                {(dispatchStage === 'generating' || dispatchStage === 'sending') && (
                  <div className="text-center space-y-8 animate-in zoom-in-95">
                     <div className="bg-blue-50 p-10 rounded-[3rem] border-2 border-blue-100">
                        <div className="w-20 h-20 bg-white rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-md">
                           <svg className="animate-spin h-10 w-10 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                        </div>
                        <p className="text-xl font-black text-[#1E3A8A] uppercase tracking-tight mb-2">
                           {dispatchStage === 'generating' ? 'Encoding Clinical PDF' : 'Contacting EmailJS API...'}
                        </p>
                        <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden mt-4">
                           <div className="bg-blue-600 h-full transition-all duration-300 w-3/4"></div>
                        </div>
                     </div>
                  </div>
                )}

                {dispatchStage === 'sent' && (
                  <div className="text-center space-y-6 animate-in slide-in-from-bottom-5">
                     <div className="bg-emerald-50 p-10 rounded-[3rem] border-2 border-emerald-200">
                        <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-6 shadow-md text-emerald-500">
                           <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                        </div>
                        <p className="text-xl font-black text-emerald-700 uppercase tracking-tight mb-2">Dispatched Successfully</p>
                        <p className="text-[11px] text-emerald-600/80 font-bold leading-relaxed px-8">
                           The record has been sent to {currentInvoice.recipientEmail}.
                        </p>
                     </div>
                     <button onClick={() => setIsDispatching(false)} className="w-full p-5 bg-[#1E3A8A] text-white rounded-[2rem] font-black text-[10px] uppercase tracking-widest shadow-xl">Back to List</button>
                  </div>
                )}

                {dispatchStage === 'failed' && (
                  <div className="text-center space-y-6 animate-in shake">
                     <div className="bg-rose-50 p-10 rounded-[3rem] border-2 border-rose-200">
                        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-md text-rose-500">
                           <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
                        </div>
                        <p className="text-lg font-black text-rose-700 uppercase tracking-tight mb-1">API Transmission Error</p>
                        <div className="bg-white/50 p-4 rounded-2xl mb-4 border border-rose-100">
                           <p className="text-[9px] font-black text-rose-400 uppercase tracking-widest mb-1">Server Response</p>
                           <p className="text-xs font-bold text-rose-800 italic break-words">{detailedError}</p>
                        </div>
                        {pdfSizeKB && pdfSizeKB > 50 && (
                          <div className="bg-amber-100 p-4 rounded-2xl border border-amber-200 text-left">
                             <p className="text-[10px] font-black text-amber-800 mb-1">💡 HINT: SIZE LIMIT EXCEEDED</p>
                             <p className="text-[9px] font-bold text-amber-700 leading-tight">Your PDF is {pdfSizeKB}KB. EmailJS Free plan has a 50KB limit. Upgrade your EmailJS plan or reduce invoice content.</p>
                          </div>
                        )}
                     </div>
                     <div className="flex gap-3">
                        <button onClick={() => { setIsDispatching(false); setShowSettings(true); }} className="flex-1 p-5 bg-slate-900 text-white rounded-[2rem] font-black text-[10px] uppercase tracking-widest shadow-xl">Check Settings</button>
                        <button onClick={startRapidDispatch} className="flex-1 p-5 bg-rose-600 text-white rounded-[2rem] font-black text-[10px] uppercase tracking-widest shadow-xl">Retry</button>
                     </div>
                  </div>
                )}
             </div>
          </div>
        </div>
      )}

      {/* Primary Navigation */}
      <nav className="no-print bg-white/80 border-b border-blue-50 px-12 py-8 sticky top-0 z-50 glass-card flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-10">
          <SomaLogo size="small" className="flex-row items-center gap-10" />
          <div className="h-10 w-px bg-slate-100 hidden md:block"></div>
          <div className="hidden md:flex flex-col">
            <span className="text-[10px] font-black text-blue-300 uppercase tracking-[0.4em] leading-none mb-1">Clinic Portal</span>
            <span className="text-xs font-bold text-slate-400 italic">George Salama | Practitioner</span>
          </div>
        </div>
        <div className="flex items-center gap-8">
          {invoices.length > 0 && (
            <div className="text-right border-r border-slate-100 pr-8">
               <p className="text-[9px] font-black text-blue-400 uppercase tracking-[0.3em] mb-1">Batch Outstanding</p>
               <p className="text-3xl font-[900] text-[#1E3A8A] tracking-tighter leading-none">${batchTotal.toFixed(2)}</p>
            </div>
          )}
          <button onClick={() => setShowSettings(true)} className="p-4 bg-slate-50 text-slate-400 rounded-2xl hover:bg-slate-100 transition-all border border-slate-100">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
          </button>
        </div>
      </nav>

      <main className="flex-grow p-12 lg:p-16 grid grid-cols-12 gap-16 max-w-[1800px] mx-auto w-full">
        <div className="no-print col-span-4 space-y-12">
           <section className="bg-white p-10 rounded-[3.5rem] border border-blue-100 shadow-medical">
              <h2 className="text-2xl font-[900] text-[#1E3A8A] italic mb-8">Clinical Input</h2>
              <textarea 
                className="w-full h-64 p-8 bg-blue-50/30 rounded-[2.5rem] text-sm font-bold border-2 border-transparent focus:bg-white focus:border-blue-400 outline-none transition-all resize-none shadow-inner leading-relaxed text-[#1E3A8A]"
                placeholder="Paste session notes here..."
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
              />
              <button 
                onClick={handleParse}
                disabled={isParsing}
                className="w-full mt-10 py-7 bg-blue-600 text-white rounded-[2.5rem] font-black text-[12px] uppercase tracking-[0.5em] hover:bg-blue-700 shadow-xl disabled:opacity-50 transition-all"
              >
                {isParsing ? 'Processing...' : 'Sync Clinical Records'}
              </button>
           </section>

           {invoices.length > 0 && (
             <section className="bg-white rounded-[3.5rem] border border-blue-50 shadow-medical overflow-hidden">
                <div className="p-8 border-b border-blue-50 flex justify-between items-center bg-slate-50">
                   <h3 className="text-[10px] font-black text-blue-400 uppercase tracking-[0.4em]">Active Queue</h3>
                   <div className="flex gap-2">
                      <button onClick={() => setFilter('all')} className={`text-[8px] font-black px-4 py-2 rounded-xl transition-all ${filter === 'all' ? 'bg-blue-600 text-white' : 'text-blue-300'}`}>All</button>
                      <button onClick={() => setFilter('sent')} className={`text-[8px] font-black px-4 py-2 rounded-xl transition-all ${filter === 'sent' ? 'bg-emerald-500 text-white' : 'text-blue-300'}`}>Sent</button>
                   </div>
                </div>
                <div className="max-h-[600px] overflow-y-auto p-6 space-y-4">
                   {filteredInvoices.map(inv => (
                      <div key={inv.id} onClick={() => {setSelectedInvoiceId(inv.id); setIsEditing(false);}} className={`p-8 rounded-[2.5rem] cursor-pointer transition-all border-2 text-left relative group ${selectedInvoiceId === inv.id ? 'bg-blue-50 border-blue-200 shadow-md' : 'border-transparent hover:bg-slate-50'}`}>
                         <div className="flex justify-between items-start mb-3">
                            <span className={`font-[900] text-lg italic ${selectedInvoiceId === inv.id ? 'text-[#1E3A8A]' : 'text-slate-700'}`}>{inv.clientName}</span>
                            <span className={`text-[9px] font-black uppercase px-3 py-1.5 rounded-full ${inv.dispatchStatus === 'sent' ? 'bg-emerald-500 text-white' : 'bg-blue-100 text-[#1E3A8A]'}`}>
                               {inv.dispatchStatus === 'sent' ? '✓ Sent' : 'Ready'}
                            </span>
                         </div>
                         <div className="flex justify-between items-end">
                            <span className="text-[10px] font-bold text-blue-300 uppercase tracking-widest">#{inv.invoiceNumber}</span>
                            <span className={`font-black text-xl italic ${selectedInvoiceId === inv.id ? 'text-[#1E3A8A]' : 'text-blue-600'}`}>${inv.totalAmount.toFixed(2)}</span>
                         </div>
                      </div>
                   ))}
                </div>
             </section>
           )}
        </div>

        <div className="col-span-8">
           {currentInvoice ? (
             <div className="space-y-10 flex flex-col h-full">
                <div className="no-print bg-white p-6 rounded-[3rem] border border-blue-100 flex justify-between items-center shadow-medical">
                   <button onClick={() => setIsEditing(!isEditing)} className={`px-10 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] border transition-all ${isEditing ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]' : 'bg-white text-blue-400 border-blue-100'}`}>
                      {isEditing ? '✓ Save Changes' : 'Modify Record'}
                   </button>
                   {!isEditing && (
                     <button onClick={startRapidDispatch} className="px-12 py-4 bg-[#1E3A8A] text-white rounded-2xl font-black text-[11px] uppercase tracking-[0.4em] shadow-xl hover:brightness-110 flex items-center gap-4">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                        Instant AI Dispatch
                     </button>
                   )}
                </div>

                <div className="flex-grow flex justify-center bg-blue-50 rounded-[5rem] p-16 overflow-hidden relative shadow-inner border-[16px] border-white min-h-[1000px]">
                   {isEditing ? (
                     <div className="bg-white w-full max-w-[850px] p-16 rounded-[4rem] shadow-2xl animate-in zoom-in-95 text-left overflow-y-auto">
                        <h3 className="text-3xl font-[900] text-[#1E3A8A] italic mb-12 border-b border-blue-50 pb-8 tracking-tighter">Record Editor</h3>
                        <div className="grid grid-cols-2 gap-10 mb-12">
                           <input type="text" value={currentInvoice.clientName} onChange={(e) => updateInvoice({...currentInvoice, clientName: e.target.value})} className="w-full p-6 bg-slate-50 rounded-2xl font-black text-[#1E3A8A] outline-none border-2 border-transparent focus:border-blue-400 transition-all" placeholder="Patient Name" />
                           <input type="email" value={currentInvoice.recipientEmail} onChange={(e) => updateInvoice({...currentInvoice, recipientEmail: e.target.value})} className="w-full p-6 bg-slate-50 rounded-2xl font-black text-[#1E3A8A] outline-none border-2 border-transparent focus:border-blue-400 transition-all" placeholder="Insurance Email" />
                        </div>
                        <button onClick={() => setIsEditing(false)} className="px-16 py-6 bg-[#1E3A8A] text-white rounded-[2rem] font-black text-[12px] uppercase tracking-[0.4em] shadow-2xl">Preview Record</button>
                     </div>
                   ) : (
                     <div id="invoice-container-to-print" className="scale-100 origin-top shadow-2xl">
                        <InvoiceDocument invoice={currentInvoice} profile={SOMA_PROFILE} />
                     </div>
                   )}
                </div>
             </div>
           ) : (
             <div className="h-full bg-white rounded-[6rem] border-8 border-dashed border-blue-50 flex flex-col items-center justify-center p-24 text-center">
                <SomaLogo size="large" className="opacity-40 grayscale mb-16" />
                <p className="text-slate-400 font-bold italic text-lg max-w-sm">Paste patient data to start automated dispatch.</p>
             </div>
           )}
        </div>
      </main>

      <div className="print-only">
         {currentInvoice && <InvoiceDocument invoice={currentInvoice} profile={SOMA_PROFILE} />}
      </div>
    </div>
  );
};

export default App;