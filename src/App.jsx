import React, { useState, useEffect } from 'react';
import { 
  MonitorUp, 
  MonitorDown, 
  ShieldCheck, 
  Lock, 
  Download, 
  Plus, 
  Search, 
  CheckCircle2, 
  XCircle,
  Home,
  QrCode,
  Laptop,
  Camera,
  Edit,
  Trash2,
  Save,
  X,
  ListPlus,
  Wrench,
  AlertTriangle,
  Info,
  Tag,
  ExternalLink,
  Settings2,
  Stars,
  FileSpreadsheet
} from 'lucide-react';

import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, updateDoc, deleteDoc, onSnapshot } from 'firebase/firestore';

const fallbackConfig = {
  apiKey: "AIzaSyCIe3fWbnQSi2lB8ynXsYFvqma3-FX0KkA",
  authDomain: "inventori-ict-sjkc-kung-ming.firebaseapp.com",
  projectId: "inventori-ict-sjkc-kung-ming",
  storageBucket: "inventori-ict-sjkc-kung-ming.firebasestorage.app",
  messagingSenderId: "249259589006",
  appId: "1:249259589006:web:3b014c40e1831bc65d38df",
  measurementId: "G-ZEKV140F0Z"
};

const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : fallbackConfig;
const appId = typeof __app_id !== 'undefined' ? __app_id : 'kungming-app';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const KATEGORI_OPTIONS = [
  "Komputer Riba", "Projektor", "Tablet", "Papan Pintar", "Aksesori", "Router", "Printer", "Lain-lain"
];

const GalaxyBackground = () => (
  <div className="fixed inset-0 z-[-1] overflow-hidden bg-gradient-to-br from-[#020617] via-[#0b0e24] to-[#1e1b4b]">
    <div className="absolute inset-0">
      {[...Array(100)].map((_, i) => (
        <div 
          key={i} 
          className="absolute bg-white rounded-full opacity-0 animate-twinkle"
          style={{
            width: Math.random() * 2.5 + 0.5 + 'px',
            height: Math.random() * 2.5 + 0.5 + 'px',
            top: Math.random() * 100 + '%',
            left: Math.random() * 100 + '%',
            animationDelay: Math.random() * 10 + 's',
            animationDuration: Math.random() * 4 + 3 + 's'
          }}
        />
      ))}
    </div>
    <div className="absolute inset-0">
      {[...Array(6)].map((_, i) => (
        <div 
          key={i} 
          className="absolute h-[1.5px] w-[120px] bg-gradient-to-r from-transparent via-indigo-300 to-transparent opacity-0 animate-shooting-star"
          style={{
            top: Math.random() * 60 + '%',
            left: Math.random() * 80 + '%',
            transform: 'rotate(-35deg)',
            animationDelay: Math.random() * 15 + 's',
            animationDuration: (Math.random() * 3 + 2) + 's'
          }}
        />
      ))}
    </div>
    <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_-20%,rgba(120,119,198,0.15),rgba(255,255,255,0))]"></div>
  </div>
);

export default function App() {
  const [user, setUser] = useState(null);
  const [isDbReady, setIsDbReady] = useState(false);
  const [view, setView] = useState('home'); 
  const [adminPassword, setAdminPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  
  const [assets, setAssets] = useState([]);
  const [loans, setLoans] = useState([]);
  const [services, setServices] = useState([]);

  const [scanId, setScanId] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [selectedBorrowAssets, setSelectedBorrowAssets] = useState([]); 
  const [activeReturnAsset, setActiveReturnAsset] = useState(null);       
  const [showAllActiveLoans, setShowAllActiveLoans] = useState(false);
  
  const [borrowForm, setBorrowForm] = useState({ teacherName: '', purpose: '', location: '', expectedReturn: '' });
  const [adminTab, setAdminTab] = useState('assets'); 
  const [newAsset, setNewAsset] = useState({ id: '', kategori: 'Komputer Riba', model: '', location: '', dateIn: '' });
  const [editingLoan, setEditingLoan] = useState(null);
  const [editingAsset, setEditingAsset] = useState(null);
  const [editingService, setEditingService] = useState(null);
  const [serviceForm, setServiceForm] = useState({ assetId: '', issue: '', reporter: '', dateReported: '', isdDate: '' });
  const [isScanningAdmin, setIsScanningAdmin] = useState(false);
  
  // Month picker for Excel reporting (Format: YYYY-MM)
  const [loanReportMonth, setLoanReportMonth] = useState(new Date().toISOString().substring(0, 7));

  // Custom Modal State to replace native alerts/confirms
  const [modalState, setModalState] = useState({ isOpen: false, title: '', message: '', isConfirm: false, onConfirm: null });

  useEffect(() => {
    const style = document.createElement('style');
    style.innerHTML = `
      @keyframes twinkle {
        0%, 100% { opacity: 0.1; transform: scale(1); }
        50% { opacity: 0.8; transform: scale(1.4); }
      }
      @keyframes shooting-star {
        0% { transform: translateX(0) translateY(0) rotate(-35deg); opacity: 0; width: 0; }
        10% { opacity: 1; width: 100px; }
        30% { opacity: 0.8; width: 150px; }
        100% { transform: translateX(800px) translateY(560px) rotate(-35deg); opacity: 0; width: 0; }
      }
      .animate-twinkle { animation: twinkle linear infinite; }
      .animate-shooting-star { animation: shooting-star linear infinite; }
      #root { max-width: none !important; margin: 0 !important; padding: 0 !important; text-align: left !important; width: 100% !important; }
      body { 
        margin: 0 !important; 
        display: block !important; 
        min-width: 100vw !important; 
        min-height: 100vh !important; 
        color: #f1f5f9 !important; 
        font-size: 1.15rem;
        overflow-x: hidden;
      }
      .galaxy-card {
        background: rgba(15, 23, 42, 0.8);
        backdrop-filter: blur(25px);
        border: 1px solid rgba(129, 140, 248, 0.3);
        box-shadow: 0 15px 35px rgba(0, 0, 0, 0.3);
      }
      input, select, textarea { 
        background: rgba(255, 255, 255, 0.07) !important; 
        color: white !important; 
        border: 1px solid rgba(255, 255, 255, 0.15) !important;
        font-size: 1.2rem !important;
        padding: 0.85rem !important;
        border-radius: 1rem !important;
        outline: none !important;
        color-scheme: dark;
      }
      #qr-reader__scan_region video {
        border-radius: 1.5rem !important;
        object-fit: cover !important;
      }
    `;
    document.head.appendChild(style);

    if (!document.getElementById('tailwind-cdn')) {
      const script = document.createElement('script');
      script.id = 'tailwind-cdn';
      script.src = 'https://cdn.tailwindcss.com';
      document.head.appendChild(script);
    }
    if (!document.getElementById('html5-qrcode-script')) {
      const qrScript = document.createElement('script');
      qrScript.id = 'html5-qrcode-script';
      qrScript.src = 'https://unpkg.com/html5-qrcode';
      qrScript.async = true;
      document.head.appendChild(qrScript);
    }
    if (!document.getElementById('xlsx-script')) {
      const xlsxScript = document.createElement('script');
      xlsxScript.id = 'xlsx-script';
      xlsxScript.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
      document.head.appendChild(xlsxScript);
    }
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else { await signInAnonymously(auth); }
      } catch (error) { console.error(error); }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return; 
    const unsubAssets = onSnapshot(collection(db, 'artifacts', appId, 'public', 'data', 'assets'), (s) => {
      const d = s.docs.map(doc => doc.data());
      d.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      setAssets(d); setIsDbReady(true);
    }, (err) => console.error(err));
    const unsubLoans = onSnapshot(collection(db, 'artifacts', appId, 'public', 'data', 'loans'), (s) => {
      const d = s.docs.map(doc => doc.data());
      d.sort((a, b) => b.timestamp - a.timestamp);
      setLoans(d);
    }, (err) => console.error(err));
    const unsubSvc = onSnapshot(collection(db, 'artifacts', appId, 'public', 'data', 'services'), (s) => {
      const d = s.docs.map(doc => doc.data());
      d.sort((a, b) => b.timestamp - a.timestamp);
      setServices(d);
    }, (err) => console.error(err));
    return () => { unsubAssets(); unsubLoans(); unsubSvc(); };
  }, [user, appId]);

  useEffect(() => {
    let scanner = null;
    const startScanner = async () => {
      if (isScanning && window.Html5QrcodeScanner) {
        try {
          const config = {
            fps: 15,
            qrbox: { width: 280, height: 280 },
            aspectRatio: 1.0,
            rememberLastUsedCamera: true,
            supportedScanTypes: [0]
          };
          scanner = new window.Html5QrcodeScanner("qr-reader", config, false);
          const onScanSuccess = (decodedText) => {
            processScannedId(decodedText);
            setIsScanning(false);
            if (scanner) scanner.clear().catch(e => console.error(e));
          };
          scanner.render(onScanSuccess, () => {});
        } catch (e) { console.error("Scanner setup failed", e); }
      }
    };
    const timer = setTimeout(startScanner, 300);
    return () => {
      clearTimeout(timer);
      if (scanner) scanner.clear().catch(e => console.error(e));
    };
  }, [isScanning]);

  useEffect(() => {
    let scannerAdmin = null;
    if (isScanningAdmin && window.Html5QrcodeScanner) {
      setTimeout(() => {
        scannerAdmin = new window.Html5QrcodeScanner("qr-reader-admin", { fps: 15, qrbox: 250 }, false);
        scannerAdmin.render((text) => {
          setServiceForm(prev => ({ ...prev, assetId: text.toUpperCase() }));
          setIsScanningAdmin(false);
          if (scannerAdmin) scannerAdmin.clear();
        }, () => {});
      }, 300);
    }
    return () => { if (scannerAdmin) scannerAdmin.clear(); };
  }, [isScanningAdmin]);

  const showConfirm = (title, message, onConfirmCallback) => {
    setModalState({ isOpen: true, title, message, isConfirm: true, onConfirm: onConfirmCallback });
  };

  const showAlert = (title, message) => {
    setModalState({ isOpen: true, title, message, isConfirm: false, onConfirm: null });
  };

  const handleNav = (v) => {
    setView(v); setErrorMsg(''); setSuccessMsg(''); setScanId('');
    setSelectedBorrowAssets([]); setActiveReturnAsset(null); setIsScanning(false); setIsScanningAdmin(false);
    setBorrowForm({ teacherName: '', purpose: '', location: '', expectedReturn: '' });
    setServiceForm({ assetId: '', issue: '', reporter: '', dateReported: '', isdDate: '' });
    setAdminPassword(''); setEditingLoan(null); setEditingAsset(null); setEditingService(null);
  };

  const submitBorrow = async (e) => {
    e.preventDefault();
    if (!user) return;
    const ps = selectedBorrowAssets.map((asset, i) => {
      const lid = 'L-' + Date.now() + '-' + i;
      return setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'loans', lid), {
        loanId: lid, assetId: asset.id, assetModel: asset.model, teacherName: borrowForm.teacherName,
        purpose: borrowForm.purpose, useLocation: borrowForm.location, dateBorrowed: new Date().toISOString().split('T')[0],
        expectedReturn: borrowForm.expectedReturn, actualReturn: null, timestamp: Date.now() + i
      });
    });
    await Promise.all(ps);
    showSuccess('Peminjaman Berjaya Disimpan!');
  };

  const submitReturn = async () => {
    if (!user) return;
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'loans', activeReturnAsset.loanId), { 
      actualReturn: new Date().toISOString().split('T')[0] 
    });
    showSuccess('Pemulangan Aset Berjaya!');
  };

  const showSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => { setSuccessMsg(''); handleNav('home'); }, 2000);
  };

  const handleAdminLogin = (e) => {
    e.preventDefault();
    if (adminPassword === 'xcc6027') setView('adminDashboard');
    else setErrorMsg('Kata laluan salah!');
  };

  const handleAddAsset = async (e) => {
    e.preventDefault();
    if (!user) return;
    const sid = newAsset.id.toUpperCase().replace(/\//g, '-');
    await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'assets', sid), { ...newAsset, id: newAsset.id.toUpperCase(), timestamp: Date.now() });
    setNewAsset({ id: '', kategori: 'Komputer Riba', model: '', location: '', dateIn: '' });
    showAlert('Berjaya', "Unit baharu telah ditambah.");
  };

  const handleDeleteAsset = (id) => {
    showConfirm('Pengesahan Padam', "Adakah anda pasti mahu memadam aset ini?", async () => {
      if (!user) return;
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'assets', id.replace(/\//g, '-')));
    });
  };

  const handleUpdateAsset = async () => {
    if (!user) return;
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'assets', editingAsset.id.replace(/\//g, '-')), editingAsset);
    setEditingAsset(null);
    showAlert('Berjaya', "Maklumat berjaya dikemas kini.");
  };

  const handleUpdateLoan = async () => {
    if (!user) return;
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'loans', editingLoan.loanId), editingLoan);
    setEditingLoan(null);
  };

  const handleAddService = async (e) => {
    e.preventDefault();
    if (!user) return;
    const sid = 'S-' + Date.now();
    const asset = assets.find(a => a.id.toUpperCase() === serviceForm.assetId.toUpperCase());
    if(!asset) { showAlert('Ralat', "ID Aset tidak dijumpai!"); return; }
    await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'services', sid), {
      ...serviceForm, serviceId: sid, assetId: asset.id, assetModel: asset.model, status: 'pending', timestamp: Date.now()
    });
    setServiceForm({ assetId: '', issue: '', reporter: '', dateReported: '', isdDate: '' });
    showAlert('Berjaya', "Kerosakan berjaya dilaporkan.");
  };

  const handleUpdateService = async () => {
    if (!user) return;
    if (editingService.status === 'resolved' && !editingService.resolvedDate) {
      editingService.resolvedDate = new Date().toISOString().split('T')[0];
    }
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'services', editingService.serviceId), editingService);
    setEditingService(null);
  };

  const handleUpdateServiceStatus = async (id, s) => {
    if (!user) return;
    const p = { status: s };
    if (s === 'resolved') p.resolvedDate = new Date().toISOString().split('T')[0];
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'services', id), p);
  };

  const handleDeleteService = (id) => {
    showConfirm('Pengesahan Padam', "Padam rekod penyelenggaraan ini?", async () => {
      if (!user) return;
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'services', id));
    });
  };

  const processScannedId = (idString) => {
    setErrorMsg('');
    if (!idString) return;
    const upperScanId = idString.toUpperCase();
    if (view === 'borrow') {
      const asset = assets.find(a => a.id.toUpperCase() === upperScanId);
      if (!asset) { setErrorMsg(`ID Aset ${upperScanId} tidak dijumpai.`); return; }
      if (loans.some(l => l.assetId === asset.id && !l.actualReturn)) { setErrorMsg(`Aset sedang dipinjam.`); return; }
      if (services.some(s => s.assetId === asset.id && s.status !== 'resolved')) { setErrorMsg(`Aset dalam penyelenggaraan.`); return; }
      if (!selectedBorrowAssets.some(a => a.id === asset.id)) setSelectedBorrowAssets(prev => [...prev, asset]);
      setScanId('');
    } else if (view === 'return') {
      const activeLoan = loans.find(l => l.assetId.toUpperCase() === upperScanId && !l.actualReturn);
      if (!activeLoan) { setErrorMsg(`Tiada rekod pinjaman aktif untuk unit ini.`); return; }
      setActiveReturnAsset(activeLoan);
      setScanId('');
    }
  };

  const triggerExcelDownload = (data, filename) => {
    if (!window.XLSX) {
      showAlert('Ralat', "Sistem sedang memuat turun pemalam Excel, sila cuba sebentar lagi.");
      return;
    }
    try {
      const worksheet = window.XLSX.utils.json_to_sheet(data);
      const workbook = window.XLSX.utils.book_new();
      window.XLSX.utils.book_append_sheet(workbook, worksheet, "Senarai_Data");
      window.XLSX.writeFile(workbook, `${filename}.xlsx`);
    } catch(err) {
      console.error(err);
      showAlert('Ralat', "Ralat semasa memuat turun Excel.");
    }
  };

  const exportAssetsToExcel = () => {
    const formattedData = assets.map(a => ({
      "ID ASET": a.id,
      "KATEGORI": a.kategori,
      "MODEL": a.model,
      "LOKASI": a.location,
      "TARIKH MASUK": a.dateIn
    }));
    triggerExcelDownload(formattedData, "Laporan_Aset_ICT_SJKCKM");
  };

  const exportServicesToExcel = () => {
    const formattedData = services.map(s => {
      let statusStr = "TIDAK DIKETAHUI";
      if (s.status === 'pending') statusStr = 'BELUM REPORT';
      else if (s.status === 'active') statusStr = 'SUDAH LAPOR ISD';
      else if (s.status === 'repairing') statusStr = 'SEDANG BAIKI';
      else if (s.status === 'resolved') statusStr = 'SELESAI';

      return {
        "ID ASET": s.assetId,
        "MODEL": s.assetModel,
        "ISU / MASALAH": s.issue,
        "NAMA PELAPOR": s.reporter,
        "TARIKH LAPORAN": s.dateReported,
        "TARIKH LAPOR ISD": s.isdDate || '-',
        "STATUS": statusStr,
        "TARIKH SELESAI": s.resolvedDate || '-'
      };
    });
    triggerExcelDownload(formattedData, "Laporan_Penyelenggaraan_ICT");
  };

  const exportMonthlyLoansToExcel = () => {
    // Filter loans matching YYYY-MM
    const filteredLoans = loans.filter(l => l.dateBorrowed.startsWith(loanReportMonth));
    
    if (filteredLoans.length === 0) {
      showAlert('Info', `Tiada rekod peminjaman untuk bulan ${loanReportMonth}.`);
      return;
    }

    const formattedData = filteredLoans.map(l => ({
      "ID ASET": l.assetId,
      "MODEL": l.assetModel,
      "NAMA GURU (PEMINJAM)": l.teacherName,
      "TUJUAN KEGUNAAN": l.purpose,
      "LOKASI PENGGUNAAN": l.useLocation,
      "TARIKH PINJAM": l.dateBorrowed,
      "JANGKAAN PULANG": l.expectedReturn,
      "PULANG SEBENAR": l.actualReturn || 'MASIH DIPINJAM'
    }));

    triggerExcelDownload(formattedData, `Laporan_Peminjaman_${loanReportMonth}`);
  };

  const checkIsOverdue = (dateStr) => {
    const bDate = new Date(dateStr);
    const limit = new Date();
    limit.setMonth(limit.getMonth() - 1);
    return bDate < limit;
  };

  const activeBorrowed = loans.filter(l => !l.actualReturn);
  const activeService = services.filter(s => s.status !== 'resolved');
  const availableCount = Math.max(0, assets.length - activeBorrowed.length - activeService.length);
  const categoryCounts = assets.filter(a => !activeBorrowed.some(l => l.assetId === a.id) && !activeService.some(s => s.assetId === a.id))
    .reduce((acc, a) => { const c = a.kategori || 'Lain-lain'; acc[c] = (acc[c] || 0) + 1; return acc; }, {});
  const top3Laptops = assets.filter(a => a.kategori === 'Komputer Riba' && !activeBorrowed.some(l => l.assetId === a.id) && !activeService.some(s => s.assetId === a.id)).slice(0, 3);

  const renderModal = () => {
    if (!modalState.isOpen) return null;
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
        <div className="galaxy-card p-8 rounded-[2rem] max-w-md w-full border border-indigo-500/50 shadow-[0_0_50px_rgba(99,102,241,0.2)] animate-in zoom-in-95 duration-200">
          <h3 className="text-2xl font-black mb-4 uppercase tracking-widest text-indigo-300">{modalState.title}</h3>
          <p className="text-slate-300 font-bold mb-8">{modalState.message}</p>
          <div className="flex justify-end gap-4">
            <button
              onClick={() => setModalState({ isOpen: false })}
              className="px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest bg-slate-800 hover:bg-slate-700 transition-colors"
            >
              Tutup
            </button>
            {modalState.isConfirm && (
              <button
                onClick={() => {
                  if (modalState.onConfirm) modalState.onConfirm();
                  setModalState({ isOpen: false });
                }}
                className="px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest bg-rose-600 hover:bg-rose-500 shadow-[0_0_15px_rgba(225,29,72,0.4)] transition-colors"
              >
                Sahkan
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderHome = () => (
    <div className="flex flex-col items-center min-h-[85vh] px-4 py-10 space-y-12 max-w-6xl mx-auto w-full">
      <div className="text-center space-y-6 pt-4">
        <h1 className="text-5xl md:text-7xl font-black text-white tracking-tighter uppercase italic drop-shadow-[0_4px_15px_rgba(129,140,248,0.5)] leading-tight">
          INVENTORI ASET ICT<br/>SJKC KUNG MING
        </h1>
        <h2 className="text-xl md:text-3xl font-mono text-indigo-300 tracking-[0.5em] uppercase drop-shadow-md">BEAUFORT, SABAH</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-5xl">
        <button onClick={() => handleNav('borrow')} className="group galaxy-card p-12 rounded-[3.5rem] hover:bg-indigo-600/20 hover:scale-[1.03] flex flex-col items-center border-indigo-400/40 transition-all">
          <div className="bg-indigo-500/30 p-8 rounded-full text-indigo-200 mb-6 group-hover:scale-110 shadow-lg shadow-indigo-500/30"><MonitorUp size={84} /></div>
          <h3 className="text-4xl font-black text-white tracking-widest uppercase italic">PINJAM</h3>
          <p className="text-indigo-300/60 text-sm mt-3 font-mono font-bold tracking-widest uppercase">BORROW_UNIT</p>
        </button>
        <button onClick={() => handleNav('return')} className="group galaxy-card p-12 rounded-[3.5rem] hover:bg-emerald-600/20 hover:scale-[1.03] flex flex-col items-center border-emerald-500/40 transition-all">
          <div className="bg-emerald-500/30 p-8 rounded-full text-emerald-200 mb-6 group-hover:scale-110 shadow-lg shadow-emerald-500/30"><MonitorDown size={84} /></div>
          <h3 className="text-4xl font-black text-white tracking-widest uppercase italic">KEMBALI</h3>
          <p className="text-emerald-300/60 text-sm mt-3 font-mono font-bold tracking-widest uppercase">RETRACT_UNIT</p>
        </button>
      </div>

      <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl">
        <div className="galaxy-card p-8 rounded-[2.5rem] border-l-[10px] border-emerald-500 flex items-center justify-between">
          <div><p className="text-xs font-black text-emerald-400 uppercase tracking-widest">Tersedia</p><p className="text-6xl font-black mt-2 text-white">{availableCount}</p></div>
          <CheckCircle2 size={48} className="text-emerald-500/10" />
        </div>
        <div className="galaxy-card p-8 rounded-[2.5rem] border-l-[10px] border-amber-500 flex items-center justify-between">
          <div><p className="text-xs font-black text-amber-400 uppercase tracking-widest">Dipinjam</p><p className="text-6xl font-black mt-2 text-white">{activeBorrowed.length}</p></div>
          <MonitorUp size={48} className="text-amber-500/10" />
        </div>
        <div className="galaxy-card p-8 rounded-[2.5rem] border-l-[10px] border-rose-500 flex items-center justify-between">
          <div><p className="text-xs font-black text-rose-400 uppercase tracking-widest">Servis</p><p className="text-6xl font-black mt-2 text-white">{activeService.length}</p></div>
          <Wrench size={48} className="text-rose-500/10" />
        </div>
      </div>

      <div className="w-full grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-5xl">
        <div className="lg:col-span-2 galaxy-card p-10 rounded-[2.5rem]">
          <h3 className="text-2xl font-black text-indigo-300 mb-8 flex items-center italic uppercase tracking-widest border-b border-white/5 pb-4"><Tag size={28} className="mr-3 text-indigo-400"/> Taburan Kategori</h3>
          <div className="flex flex-wrap gap-4">
             {Object.entries(categoryCounts).map(([catN, ctn]) => (
                <div key={catN} className="bg-white/5 border border-white/10 px-6 py-4 rounded-2xl flex items-center text-xl font-bold">
                  {catN} <span className="ml-4 bg-indigo-500 text-white text-sm px-4 py-1 rounded-full font-black shadow-md">{ctn}</span>
                </div>
             ))}
          </div>
        </div>
        <div className="galaxy-card p-10 rounded-[2.5rem]">
          <h3 className="text-2xl font-black text-emerald-300 mb-8 flex items-center italic uppercase tracking-widest border-b border-white/5 pb-4"><Laptop size={28} className="mr-3 text-emerald-400"/> Laptop Ready</h3>
          <div className="space-y-4">
             {top3Laptops.map(a => (
                <div key={a.id} className="text-lg bg-white/5 p-4 rounded-xl border border-white/5 flex justify-between items-center transition-all">
                  <span className="font-bold truncate mr-4">{a.model}</span><span className="text-emerald-400 font-mono font-black text-sm">{a.id}</span>
                </div>
             ))}
          </div>
        </div>
      </div>

      <div className="w-full galaxy-card p-10 rounded-[3.5rem] border-t-4 border-amber-500/40 shadow-2xl max-w-5xl">
        <div className="flex flex-col md:flex-row justify-between items-center mb-10 gap-6">
          <h3 className="text-3xl font-black tracking-tighter flex items-center uppercase italic text-amber-400"><MonitorUp size={36} className="mr-5" /> Senarai Aset Telah Dipinjam</h3>
          {activeBorrowed.length > 5 && (
            <button onClick={() => setShowAllActiveLoans(!showAllActiveLoans)} className="text-sm font-black bg-indigo-600 px-8 py-3 rounded-full border border-indigo-400/50 hover:bg-indigo-500 transition-all shadow-xl">
              {showAllActiveLoans ? 'TUTUP' : 'PAPAR SEMUA'}
            </button>
          )}
        </div>
        <div className="space-y-5">
          {(showAllActiveLoans ? activeBorrowed : activeBorrowed.slice(0, 5)).map(l => {
            const overdue = checkIsOverdue(l.dateBorrowed);
            return (
              <div key={l.loanId} className={`p-8 rounded-[2rem] border flex flex-col md:flex-row justify-between items-center transition-all ${overdue ? 'bg-rose-950/60 border-rose-500 shadow-[0_0_30px_rgba(244,63,94,0.4)] animate-pulse' : 'bg-white/5 border-white/10 hover:bg-white/10'}`}>
                <div className="text-center md:text-left">
                  <p className={`text-2xl font-black ${overdue ? 'text-rose-400' : 'text-white'}`}>{l.assetId} <span className="text-indigo-400 ml-3 text-base">[{l.assetModel}]</span></p>
                  <p className="text-sm text-slate-400 mt-2 uppercase font-mono font-bold tracking-widest">Pinjam Oleh: <span className={overdue ? 'text-rose-300 font-black' : 'text-slate-200'}>{l.teacherName}</span></p>
                </div>
                <div className="mt-6 md:mt-0 text-center md:text-right">
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Tarikh Pinjam</p>
                  <p className={`font-mono text-xl ${overdue ? 'text-rose-400 font-black' : 'text-white'}`}>
                    {l.dateBorrowed} {overdue && <span className="ml-4 inline-flex items-center text-xs bg-rose-600 text-white px-4 py-2 rounded-xl font-black">LEBIH 1 BULAN!</span>}
                  </p>
                </div>
              </div>
            );
          })}
          {activeBorrowed.length === 0 && <p className="text-center text-slate-500 font-mono py-16 italic tracking-[0.3em] uppercase">No active deployments</p>}
        </div>
      </div>

      <button onClick={() => handleNav('adminLogin')} className="text-slate-600 hover:text-indigo-400 text-xs font-black transition-colors tracking-[0.3em] flex items-center uppercase py-10 opacity-30"><ShieldCheck size={18} className="mr-3" /> Root_Terminal_Access</button>
    </div>
  );

  const renderBorrow = () => (
    <div className="max-w-4xl mx-auto mt-10 p-12 galaxy-card rounded-[3.5rem] border-2 border-indigo-500/30">
      <div className="flex justify-between items-center mb-10 border-b border-white/10 pb-8">
        <h2 className="text-4xl font-black flex items-center tracking-tighter italic uppercase text-blue-400">MOD_PEMINJAMAN</h2>
        <button onClick={() => handleNav('home')} className="p-4 bg-white/5 rounded-2xl hover:bg-white/10 transition-all"><Home size={32}/></button>
      </div>
      {successMsg ? <div className="text-center py-28 animate-bounce"><CheckCircle2 size={120} className="mx-auto text-emerald-400 mb-8 shadow-xl" /><h3 className="text-5xl font-black uppercase tracking-widest">{successMsg}</h3></div> : (
        <div className="space-y-12">
          <div className="bg-blue-500/10 p-12 rounded-[3rem] border border-blue-500/20 text-center shadow-inner">
            {isScanning ? (
              <div className="space-y-6">
                <div id="qr-reader" className="w-full overflow-hidden rounded-[2rem] border-4 border-white/10 bg-black shadow-2xl"></div>
                <button type="button" onClick={() => setIsScanning(false)} className="w-full bg-rose-500/20 text-rose-400 border border-rose-500/30 p-4 rounded-2xl font-black uppercase tracking-widest hover:bg-rose-500 hover:text-white transition-all">Tutup Kamera</button>
              </div>
            ) : (
              <div className="space-y-8">
                <QrCode size={80} className="mx-auto text-blue-500/40" />
                
                <button type="button" onClick={() => setIsScanning(true)} className="w-full bg-blue-600 p-6 rounded-[2rem] font-black text-2xl uppercase tracking-widest hover:bg-blue-500 shadow-xl transition-all flex justify-center items-center">
                  <Camera size={36} className="mr-4"/> IMBAS QR CODE
                </button>
                
                <div className="flex items-center justify-center gap-4 text-slate-500 font-mono text-sm font-bold">
                   <div className="w-1/4 border-t border-white/10"></div> ATAU MASUKKAN ID <div className="w-1/4 border-t border-white/10"></div>
                </div>

                <form onSubmit={(e) => { e.preventDefault(); processScannedId(scanId); }} className="flex gap-4">
                  <input type="text" autoFocus placeholder="CONTOH: KM-001" className="flex-1 text-center text-2xl md:text-3xl p-6 rounded-3xl outline-none focus:ring-4 focus:ring-blue-500 uppercase font-mono bg-black/50" value={scanId} onChange={e => setScanId(e.target.value)} />
                  <button type="submit" className="bg-slate-700 p-6 rounded-3xl hover:bg-slate-600 transition-all flex items-center justify-center"><Search size={36}/></button>
                </form>
              </div>
            )}
            {errorMsg && <p className="mt-8 text-rose-400 font-mono text-lg font-black uppercase tracking-widest animate-pulse">! {errorMsg} !</p>}
          </div>
          {selectedBorrowAssets.length > 0 && (
            <form onSubmit={submitBorrow} className="space-y-10 animate-in fade-in zoom-in-95 duration-500">
               <div className="bg-white/5 p-8 rounded-[2.5rem] border border-white/10 space-y-4 shadow-xl">
                 <p className="text-sm font-black text-blue-400 uppercase tracking-widest mb-4 italic">Senarai Unit:</p>
                 {selectedBorrowAssets.map(a => <div key={a.id} className="flex justify-between items-center bg-indigo-900/30 p-5 rounded-2xl border border-indigo-500/20 text-2xl font-bold"><span>{a.id} - {a.model}</span><button type="button" onClick={() => setSelectedBorrowAssets(prev => prev.filter(x => x.id !== a.id))} className="text-rose-500 p-3 hover:bg-rose-500/10 rounded-xl"><Trash2 size={24}/></button></div>)}
               </div>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="md:col-span-2"><label className="text-xs font-black text-slate-500 ml-4 mb-2 block uppercase tracking-widest">Nama Guru</label><input type="text" required className="w-full p-6 rounded-2xl font-black uppercase" value={borrowForm.teacherName} onChange={e => setBorrowForm({...borrowForm, teacherName: e.target.value})} placeholder="CONTOH: CIKGU LING" /></div>
                  <div><label className="text-xs font-black text-slate-500 ml-4 mb-2 block uppercase tracking-widest">Tujuan / Kegunaan</label><input type="text" required className="w-full p-6 rounded-2xl font-bold" value={borrowForm.purpose} onChange={e => setBorrowForm({...borrowForm, purpose: e.target.value})} /></div>
                  <div><label className="text-xs font-black text-slate-500 ml-4 mb-2 block uppercase tracking-widest">Lokasi Guna</label><input type="text" required className="w-full p-6 rounded-2xl font-bold" value={borrowForm.location} onChange={e => setBorrowForm({...borrowForm, location: e.target.value})} /></div>
                  <div className="md:col-span-2"><label className="text-xs font-black text-slate-500 ml-4 mb-2 block uppercase tracking-widest text-indigo-300 font-bold underline">Tarikh Jangka Kembali</label><input type="date" required className="w-full p-6 rounded-2xl font-black text-white" value={borrowForm.expectedReturn} onChange={e => setBorrowForm({...borrowForm, expectedReturn: e.target.value})} /></div>
               </div>
               <button type="submit" className="w-full bg-blue-600 p-8 rounded-[2.5rem] font-black text-3xl tracking-[0.3em] shadow-[0_0_50px_rgba(37,99,235,0.5)] hover:bg-blue-500 uppercase italic transition-all">START_DEPLOYMENT</button>
            </form>
          )}
        </div>
      )}
    </div>
  );

  const renderReturn = () => (
    <div className="max-w-3xl mx-auto mt-10 p-12 galaxy-card rounded-[3.5rem] border-2 border-teal-500/30">
       <div className="flex justify-between items-center mb-10 border-b border-white/10 pb-8">
        <h2 className="text-4xl font-black flex items-center tracking-tighter italic uppercase text-teal-300">RETRACT_UNIT</h2>
        <button onClick={() => handleNav('home')} className="p-4 bg-white/5 rounded-2xl hover:bg-white/10 transition-all"><Home size={32}/></button>
      </div>
      {successMsg ? <div className="text-center py-28 animate-in zoom-in"><CheckCircle2 size={120} className="mx-auto text-teal-400 mb-8 shadow-xl" /><h3 className="text-5xl font-black uppercase tracking-widest">{successMsg}</h3></div> : (
        <div className="space-y-12">
          {!activeReturnAsset ? (
            <div className="bg-teal-500/10 p-12 rounded-[3rem] border border-teal-500/20 text-center shadow-inner">
               {isScanning ? (
                 <div className="space-y-6">
                   <div id="qr-reader" className="w-full overflow-hidden rounded-[2rem] border-4 border-white/10 bg-black shadow-2xl"></div>
                   <button type="button" onClick={() => setIsScanning(false)} className="w-full bg-rose-500/20 text-rose-400 border border-rose-500/30 p-4 rounded-2xl font-black uppercase tracking-widest hover:bg-rose-500 hover:text-white transition-all">Tutup Kamera</button>
                 </div>
               ) : (
                 <div className="space-y-8">
                   <QrCode size={80} className="mx-auto text-teal-500/40" />
                   
                   <button type="button" onClick={() => setIsScanning(true)} className="w-full bg-teal-600 p-6 rounded-[2rem] font-black text-2xl uppercase tracking-widest hover:bg-teal-500 shadow-xl transition-all flex justify-center items-center">
                     <Camera size={36} className="mr-4"/> IMBAS QR CODE
                   </button>
                   
                   <div className="flex items-center justify-center gap-4 text-slate-500 font-mono text-sm font-bold">
                      <div className="w-1/4 border-t border-white/10"></div> ATAU MASUKKAN ID <div className="w-1/4 border-t border-white/10"></div>
                   </div>

                   <form onSubmit={(e) => { e.preventDefault(); processScannedId(scanId); }} className="flex gap-4">
                     <input type="text" autoFocus required placeholder="CONTOH: KM-001" className="flex-1 text-center text-2xl md:text-3xl p-6 rounded-3xl outline-none focus:ring-4 focus:ring-teal-500 uppercase font-mono bg-black/50 shadow-inner" value={scanId} onChange={e => setScanId(e.target.value)} />
                     <button type="submit" className="bg-slate-700 p-6 rounded-3xl hover:bg-slate-600 transition-all flex items-center justify-center"><Search size={36}/></button>
                   </form>
                 </div>
               )}
               {errorMsg && <p className="mt-8 text-rose-400 font-mono text-lg font-black uppercase tracking-widest animate-pulse">! {errorMsg} !</p>}
            </div>
          ) : (
            <div className="space-y-12 animate-in slide-in-from-bottom-12">
              <div className="bg-white/5 p-12 rounded-[3rem] border border-white/10 grid grid-cols-2 gap-8 text-2xl font-bold shadow-2xl">
                 <div className="col-span-2 text-teal-400 border-b border-white/5 pb-6 mb-4 text-3xl font-black uppercase italic tracking-widest">Record Found:</div>
                 <div className="text-slate-500 text-sm uppercase font-black tracking-widest">No. Aset:</div><div className="text-white font-mono">{activeReturnAsset.assetId}</div>
                 <div className="text-slate-500 text-sm uppercase font-black tracking-widest">Peminjam:</div><div className="text-indigo-400 font-black">{activeReturnAsset.teacherName}</div>
              </div>
              <button onClick={submitReturn} className="w-full bg-emerald-600 p-8 rounded-[2.5rem] font-black text-3xl shadow-[0_0_50px_rgba(5,150,105,0.6)] hover:bg-emerald-500 transition-all uppercase tracking-widest italic">SAHKAN_KEMBALI</button>
              <button onClick={()=>setActiveReturnAsset(null)} className="w-full text-slate-500 font-mono text-sm uppercase tracking-widest hover:text-rose-400 transition-colors">Abort Retraction</button>
            </div>
          )}
        </div>
      )}
    </div>
  );

  const renderAdminLogin = () => (
    <div className="max-w-md mx-auto mt-20 p-12 galaxy-card rounded-[3.5rem] text-center border-2 border-indigo-500/40 shadow-2xl">
       <div className="bg-indigo-500/10 w-32 h-32 rounded-full flex items-center justify-center mx-auto mb-12 border border-indigo-500/30 shadow-inner">
          <Lock size={60} className="text-indigo-400" />
       </div>
       <h2 className="text-3xl font-black tracking-[0.3em] uppercase mb-12 italic text-indigo-300">ROOT_LOGIN</h2>
       <form onSubmit={handleAdminLogin} className="space-y-10">
          <input type="password" required autoFocus className="w-full p-6 rounded-2xl text-center text-3xl font-mono tracking-widest bg-black/60 border border-white/10 text-white outline-none focus:ring-2 focus:ring-indigo-500 transition-all shadow-inner shadow-indigo-500/10" placeholder="••••••••" value={adminPassword} onChange={e=>setAdminPassword(e.target.value)} />
          <button type="submit" className="w-full bg-indigo-600 p-6 rounded-2xl font-black text-xl uppercase tracking-[0.2em] shadow-xl shadow-indigo-600/30 hover:bg-indigo-500 transition-all">Access Granted</button>
          <button type="button" onClick={()=>handleNav('home')} className="text-slate-500 text-[10px] uppercase font-mono tracking-widest hover:text-slate-300">Abort</button>
       </form>
    </div>
  );

  const renderAdminDashboard = () => (
    <div className="max-w-7xl mx-auto mt-6 bg-slate-900/95 backdrop-blur-3xl rounded-[3.5rem] border border-white/10 overflow-hidden min-h-[90vh] flex flex-col shadow-[0_0_60px_rgba(0,0,0,0.7)] relative">
       <div className="p-12 flex flex-col lg:flex-row justify-between items-center bg-white/5 border-b border-white/5 gap-8">
          <div className="flex items-center">
            <div className="bg-indigo-500/20 p-5 rounded-3xl mr-6 border border-indigo-500/30 shadow-2xl"><ShieldCheck size={44} className="text-indigo-400" /></div>
            <div>
              <h2 className="text-2xl md:text-3xl font-black uppercase text-white leading-tight">INVENTORI ASET ICT SJKC KUNG MING</h2>
              <p className="text-xs font-mono text-indigo-400 mt-2 uppercase opacity-60 tracking-[0.3em]">Master Management Console v3.2</p>
            </div>
          </div>
          <button onClick={() => handleNav('home')} className="bg-rose-500/20 text-rose-400 px-10 py-4 rounded-full text-xs font-black border border-rose-500/30 hover:bg-rose-500/40 uppercase transition-all tracking-widest shadow-lg">TAMAT SESI</button>
       </div>
       <div className="p-10 lg:p-12 flex-1">
          <div className="flex space-x-3 mb-12 bg-black/50 p-2.5 rounded-[2rem] shadow-inner border border-white/5">
             <button onClick={() => { setAdminTab('assets'); setEditingAsset(null); }} className={`flex-1 py-5 rounded-[1.5rem] font-black text-xs uppercase tracking-widest transition-all ${adminTab === 'assets' ? 'bg-indigo-600 text-white shadow-2xl' : 'text-slate-500 hover:text-slate-300'}`}>Assets_Data</button>
             <button onClick={() => { setAdminTab('loans'); setEditingLoan(null); }} className={`flex-1 py-5 rounded-[1.5rem] font-black text-xs uppercase tracking-widest transition-all ${adminTab === 'loans' ? 'bg-teal-600 text-white shadow-2xl' : 'text-slate-500 hover:text-slate-300'}`}>PEMINJAMAN</button>
             <button onClick={() => { setAdminTab('services'); setEditingService(null); }} className={`flex-1 py-5 rounded-[1.5rem] font-black text-xs uppercase tracking-widest transition-all ${adminTab === 'services' ? 'bg-rose-600 text-white shadow-2xl' : 'text-slate-500 hover:text-slate-300'}`}>PENYELENGARAAN</button>
          </div>

          {}
          {adminTab === 'assets' && (
            <div className="space-y-12 animate-in fade-in duration-1000">
              
              <div className="flex justify-between items-center bg-black/40 p-6 rounded-[2rem] border border-white/5">
                 <div className="text-indigo-300 font-black uppercase text-sm tracking-widest pl-4">Pengurusan Senarai Aset</div>
                 <button onClick={exportAssetsToExcel} className="bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 hover:bg-indigo-600 hover:text-white px-6 py-3 rounded-xl font-black text-xs uppercase flex items-center transition-all shadow-lg">
                   <FileSpreadsheet size={16} className="mr-2"/> Muat Turun Excel
                 </button>
              </div>

              <form onSubmit={handleAddAsset} className="grid grid-cols-1 md:grid-cols-7 gap-6 items-end bg-white/5 p-10 rounded-[3.5rem] border border-white/5 shadow-2xl">
                <div className="md:col-span-1"><label className="text-[11px] font-black text-slate-500 ml-4 mb-2 block uppercase tracking-widest">No. Aset</label><input type="text" required className="w-full p-4 rounded-2xl font-black uppercase text-sm" value={newAsset.id} onChange={e => setNewAsset({...newAsset, id: e.target.value.toUpperCase()})} /></div>
                <div className="md:col-span-1"><label className="text-[11px] font-black text-slate-500 ml-4 mb-2 block uppercase tracking-widest">Kategori</label><select className="w-full p-4 rounded-2xl font-bold appearance-none text-sm" value={newAsset.kategori} onChange={e => setNewAsset({...newAsset, kategori: e.target.value})}>{KATEGORI_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}</select></div>
                <div className="md:col-span-2"><label className="text-[11px] font-black text-slate-500 ml-4 mb-2 block uppercase tracking-widest">Model Unit</label><input type="text" required className="w-full p-4 rounded-2xl font-bold text-sm" value={newAsset.model} onChange={e => setNewAsset({...newAsset, model: e.target.value})} /></div>
                <div className="md:col-span-1"><label className="text-[11px] font-black text-slate-500 ml-4 mb-2 block uppercase tracking-widest">Lokasi</label><input type="text" required className="w-full p-4 rounded-2xl font-bold text-sm" value={newAsset.location} onChange={e => setNewAsset({...newAsset, location: e.target.value})} /></div>
                <div className="md:col-span-1"><label className="text-[11px] font-black text-slate-500 ml-4 mb-2 block uppercase tracking-widest text-indigo-300 font-bold">Tarikh Masuk</label><input type="date" required className="w-full p-4 rounded-2xl text-xs font-black text-slate-500" value={newAsset.dateIn} onChange={e => setNewAsset({...newAsset, dateIn: e.target.value})} /></div>
                <button type="submit" className="bg-indigo-600 p-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-500 shadow-xl transition-all h-[56px]">Store</button>
              </form>
              <div className="overflow-x-auto bg-black/30 rounded-[3rem] border border-white/5 shadow-2xl">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-white/5 text-slate-500 font-mono text-[11px] uppercase tracking-[0.2em]">
                    <tr><th className="p-8">ID_UNIT</th><th className="p-8">Kategori</th><th className="p-8">Model</th><th className="p-8">Lokasi</th><th className="p-8">Status</th><th className="p-8 text-center">Tindakan</th></tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-mono">
                    {assets.map((a) => {
                      const isB = loans.some(l => l.assetId === a.id && !l.actualReturn);
                      const isS = services.some(s => s.assetId === a.id && s.status !== 'resolved');
                      const isEd = editingAsset?.id === a.id;
                      if(isEd) return (
                         <tr key={a.id} className="bg-indigo-500/20 animate-in fade-in">
                           <td className="p-6 font-black">{a.id}</td>
                           <td className="p-6"><select className="w-full p-2 text-xs" value={editingAsset.kategori} onChange={e=>setEditingAsset({...editingAsset, kategori:e.target.value})}>{KATEGORI_OPTIONS.map(o=><option key={o} value={o}>{o}</option>)}</select></td>
                           <td className="p-6"><input className="w-full p-2 text-xs" value={editingAsset.model} onChange={e=>setEditingAsset({...editingAsset, model:e.target.value})} /></td>
                           <td className="p-6"><input className="w-full p-2 text-xs" value={editingAsset.location} onChange={e=>setEditingAsset({...editingAsset, location:e.target.value})} /></td>
                           <td colSpan="2" className="p-6 text-right"><button onClick={handleUpdateAsset} className="bg-emerald-600 p-2 px-6 rounded-xl mr-3 font-black text-xs shadow-lg shadow-emerald-500/20 transition-all">SAVE</button><button onClick={()=>setEditingAsset(null)} className="bg-slate-700 p-2 px-6 rounded-xl font-black text-xs transition-all">ESC</button></td>
                         </tr>
                      );
                      return (
                        <tr key={a.id} className="hover:bg-white/5 transition-colors group">
                          <td className="p-8 font-black text-white text-xl tracking-widest">{a.id}</td>
                          <td className="p-8 text-indigo-400 font-bold text-lg">{a.kategori}</td>
                          <td className="p-8 text-slate-300 font-bold">{a.model}</td>
                          <td className="p-8 text-amber-200/80 font-bold uppercase text-sm tracking-widest">{a.location || '-'}</td>
                          <td className="p-8">
                            {isS ? <span className="bg-rose-900/50 text-rose-400 px-4 py-1.5 rounded-xl border border-rose-500/30 font-black text-xs italic shadow-lg shadow-rose-900/20">! SERVIS</span> : 
                             isB ? <span className="bg-amber-900/50 text-amber-400 px-4 py-1.5 rounded-xl border border-amber-500/30 font-black text-xs italic shadow-lg shadow-amber-900/20">@ DIPINJAM</span> : 
                             <span className="bg-emerald-900/50 text-emerald-400 px-4 py-1.5 rounded-xl border border-emerald-500/30 font-black text-xs italic shadow-lg shadow-emerald-900/20"># READY</span>}
                          </td>
                          <td className="p-8 flex justify-center gap-8 opacity-0 group-hover:opacity-100 transition-all transform translate-x-4 group-hover:translate-x-0"><button onClick={()=>setEditingAsset({...a})} className="text-blue-400 hover:text-white transition-colors"><Edit size={28}/></button><button onClick={()=>handleDeleteAsset(a.id)} className="text-rose-500 hover:text-white transition-colors"><Trash2 size={28}/></button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {}
          {adminTab === 'loans' && (
            <div className="space-y-12 animate-in slide-in-from-right-12">
               
               <div className="flex flex-col md:flex-row justify-between items-center bg-black/40 p-6 rounded-[2rem] border border-white/5 gap-4">
                 <div className="text-teal-300 font-black uppercase text-sm tracking-widest pl-4">Laporan Bulanan Peminjaman</div>
                 <div className="flex gap-4 items-center w-full md:w-auto">
                    <input 
                      type="month" 
                      value={loanReportMonth} 
                      onChange={e => setLoanReportMonth(e.target.value)} 
                      className="bg-black/50 border border-white/10 text-white px-4 py-3 rounded-xl font-mono text-sm outline-none focus:border-teal-500 flex-1 md:flex-none" 
                    />
                    <button onClick={exportMonthlyLoansToExcel} className="bg-teal-600/30 text-teal-400 border border-teal-500/40 hover:bg-teal-600 hover:text-white px-6 py-3 rounded-xl font-black text-xs uppercase flex items-center transition-all shadow-lg whitespace-nowrap">
                      <FileSpreadsheet size={16} className="mr-2"/> Muat Turun
                    </button>
                 </div>
              </div>

               <div className="overflow-x-auto bg-black/30 rounded-[3rem] border border-white/5 shadow-2xl">
                 <table className="w-full text-left text-sm font-mono whitespace-nowrap">
                    <thead className="bg-white/5 text-[11px] text-slate-500 uppercase tracking-[0.2em]">
                      <tr><th className="p-8">Unit_Identiti</th><th className="p-8">Nama_Peminjam</th><th className="p-8">Status_Pinjaman</th><th className="p-8 text-center">Tindakan</th></tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {loans.map(l => {
                         const isEd = editingLoan?.loanId === l.loanId;
                         if(isEd) return (
                           <tr key={l.loanId} className="bg-teal-500/20 animate-in fade-in">
                              <td className="p-6 font-black">{l.assetId}</td>
                              <td className="p-6"><input className="w-full p-2 font-bold text-sm" value={editingLoan.teacherName} onChange={e=>setEditingLoan({...editingLoan, teacherName:e.target.value})} /></td>
                              <td className="p-6"><input className="w-full p-2 font-bold text-sm" value={editingLoan.actualReturn || ''} onChange={e=>setEditingLoan({...editingLoan, actualReturn:e.target.value})} placeholder="YYYY-MM-DD" /></td>
                              <td className="p-6 text-right"><button onClick={handleUpdateLoan} className="bg-emerald-600 p-2 px-6 rounded-xl mr-3 font-black text-xs shadow-lg shadow-emerald-500/20">SAVE</button><button onClick={()=>setEditingLoan(null)} className="bg-slate-700 p-2 px-6 rounded-xl font-black text-xs">ESC</button></td>
                           </tr>
                         );
                         return (
                          <tr key={l.loanId} className="hover:bg-white/5 group transition-colors">
                            <td className="p-8">
                              <p className="font-black text-white text-2xl tracking-widest">{l.assetId}</p>
                              <p className="text-xs text-indigo-400 font-bold uppercase mt-1">[{l.assetModel}]</p>
                            </td>
                            <td className="p-8 font-black text-slate-200 text-xl uppercase tracking-wider italic">{l.teacherName}</td>
                            <td className="p-8 font-black">
                               {l.actualReturn ? 
                                 <span className="text-emerald-400 border-2 border-emerald-500/20 px-5 py-2 rounded-2xl bg-emerald-500/5 text-xs shadow-inner shadow-emerald-500/10 tracking-widest font-black">SELESAI_{l.actualReturn}</span> : 
                                 <span className="text-amber-400 border-2 border-amber-500/20 px-5 py-2 rounded-2xl bg-amber-500/5 text-xs animate-pulse shadow-inner shadow-amber-500/10 tracking-widest font-black">DEPLOYED_{l.dateBorrowed}</span>}
                            </td>
                            <td className="p-8 flex justify-center gap-8 opacity-0 group-hover:opacity-100 transition-all transform translate-x-4 group-hover:translate-x-0">
                              <button onClick={()=>setEditingLoan({...l})}><Edit size={28} className="text-teal-400 hover:text-white transition-colors"/></button>
                              <button onClick={()=>showConfirm('Pengesahan Padam', "Hapus rekod ini?", async () => { if (!user) return; await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'loans', l.loanId)) })}><Trash2 size={28} className="text-rose-500 hover:text-white transition-colors"/></button>
                            </td>
                          </tr>
                         );
                      })}
                    </tbody>
                 </table>
               </div>
            </div>
          )}

          {}
          {adminTab === 'services' && (
             <div className="space-y-12 animate-in fade-in duration-1000">

                <div className="flex justify-between items-center bg-black/40 p-6 rounded-[2rem] border border-white/5">
                   <div className="text-rose-300 font-black uppercase text-sm tracking-widest pl-4">Laporan Penyelenggaraan</div>
                   <button onClick={exportServicesToExcel} className="bg-rose-600/30 text-rose-300 border border-rose-500/40 hover:bg-rose-600 hover:text-white px-6 py-3 rounded-xl font-black text-xs uppercase flex items-center transition-all shadow-lg">
                     <FileSpreadsheet size={16} className="mr-2"/> Muat Turun Excel
                   </button>
                </div>

                <div className="galaxy-card p-10 rounded-[3rem] border border-indigo-500/30 shadow-2xl shadow-indigo-500/10">
                  <div className="flex flex-col md:flex-row items-center gap-8">
                    <div className="bg-indigo-500/30 p-6 rounded-[2rem] shadow-2xl border border-indigo-500/40"><Info className="text-indigo-300" size={48} /></div>
                    <div>
                      <p className="text-2xl font-black uppercase tracking-widest text-indigo-200 italic mb-1">PORTAL ISD KPM (OFFICIAL)</p>
                      <a href="https://isd.moe.gov.my/ui/home" target="_blank" rel="noopener noreferrer" className="text-indigo-500 font-mono underline hover:text-indigo-400 font-black text-xl transition-colors">https://isd.moe.gov.my/ui/home</a>
                    </div>
                  </div>
                  <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8 font-mono">
                    <div className="bg-black/50 p-6 rounded-2xl border border-white/5 flex justify-between items-center shadow-inner tracking-widest"><span className="text-slate-500 text-sm font-black uppercase">Username:</span> <span className="text-indigo-300 font-bold text-lg select-all">xcc6027@moe-dl.edu.my</span></div>
                    <div className="bg-black/50 p-6 rounded-2xl border border-white/5 flex justify-between items-center shadow-inner tracking-widest"><span className="text-slate-500 text-sm font-black uppercase">Password:</span> <span className="text-indigo-300 font-bold text-lg select-all">kmbft@211598</span></div>
                  </div>
                </div>

                <form onSubmit={handleAddService} className="grid grid-cols-1 md:grid-cols-6 gap-8 items-end bg-rose-900/15 p-12 rounded-[3.5rem] border border-rose-500/30 shadow-2xl shadow-rose-900/10 transition-all">
                  <div className="lg:col-span-1"><label className="text-[11px] font-black text-slate-500 ml-4 mb-3 block uppercase tracking-widest">Id Aset</label><input type="text" required className="w-full p-5 rounded-2xl font-black uppercase text-sm" value={serviceForm.assetId} onChange={e=>setServiceForm({...serviceForm, assetId:e.target.value.toUpperCase()})} /></div>
                  <div className="lg:col-span-1"><label className="text-[11px] font-black text-slate-500 ml-4 mb-3 block uppercase tracking-widest">Kerosakan</label><input type="date" required className="w-full p-5 rounded-2xl font-black text-slate-400 text-sm" value={serviceForm.dateReported} onChange={e=>setServiceForm({...serviceForm, dateReported:e.target.value})} /></div>
                  <div className="lg:col-span-1"><label className="text-[11px] font-black text-slate-500 ml-4 mb-3 block uppercase tracking-widest text-indigo-300 underline font-bold">Lapor ISD</label><input type="date" className="w-full p-5 rounded-2xl font-black text-indigo-400 text-sm" value={serviceForm.isdDate} onChange={e=>setServiceForm({...serviceForm, isdDate:e.target.value})} /></div>
                  <div className="lg:col-span-1"><label className="text-[11px] font-black text-slate-500 ml-4 mb-3 block uppercase tracking-widest">Pelapor</label><input type="text" required className="w-full p-5 rounded-2xl font-bold text-sm uppercase" value={serviceForm.reporter} onChange={e=>setServiceForm({...serviceForm, reporter:e.target.value})} /></div>
                  <div className="lg:col-span-1"><label className="text-[11px] font-black text-slate-500 ml-4 mb-3 block uppercase tracking-widest">Masalah</label><input type="text" required className="w-full p-5 rounded-2xl font-bold text-sm" value={serviceForm.issue} onChange={e=>setServiceForm({...serviceForm, issue:e.target.value})} /></div>
                  <button type="submit" className="bg-rose-600 p-5 rounded-2xl font-black text-sm uppercase tracking-widest shadow-2xl hover:bg-rose-500 h-[68px] transition-all">LAPOR</button>
                </form>

                {isScanningAdmin && <div className="max-w-md mx-auto p-6 bg-black/60 rounded-[3rem] border border-white/10 shadow-3xl animate-in zoom-in"><div id="qr-reader-admin" className="w-full overflow-hidden rounded-3xl"></div><button onClick={()=>setIsScanningAdmin(false)} className="w-full mt-6 text-xs font-black text-rose-400 py-3 border border-rose-400/30 rounded-2xl hover:bg-rose-400/10 uppercase tracking-widest">CLOSE_CAMERA</button></div>}

                <div className="overflow-x-auto bg-black/30 rounded-[3rem] border border-white/5 shadow-2xl">
                   <table className="w-full text-left text-sm font-mono whitespace-nowrap">
                      <thead className="bg-white/5 text-[11px] text-slate-500 uppercase tracking-[0.2em]">
                        <tr><th className="p-8">Unit_Pointer</th><th className="p-8">Fault/ISD_Dates</th><th className="p-8">Progress_Status</th><th className="p-8 text-center">Management</th></tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {services.map(s => {
                           const isEd = editingService?.serviceId === s.serviceId;
                           if(isEd) return (
                              <tr key={s.serviceId} className="bg-rose-500/20 animate-in fade-in">
                                <td className="p-4 font-black">{s.assetId}</td>
                                <td className="p-4 space-y-3"><input className="w-full p-2 text-xs font-bold" value={editingService.issue} onChange={e=>setEditingService({...editingService, issue:e.target.value})} /><input type="date" className="w-full p-2 text-xs font-black text-indigo-400" value={editingService.isdDate || ''} onChange={e=>setEditingService({...editingService, isdDate:e.target.value})} /></td>
                                <td className="p-4"><select className="w-full p-2 font-black text-indigo-300 text-xs" value={editingService.status} onChange={e=>setEditingService({...editingService, status:e.target.value})}><option value="pending">BELUM_REPORT</option><option value="active">SUDAH_LAPOR_ISD</option><option value="repairing">SEDANG_BAIKI</option><option value="resolved">SELESAI</option></select></td>
                                <td className="p-4 text-right space-x-3"><button onClick={handleUpdateService} className="bg-emerald-600 p-2 px-6 rounded-xl font-black text-xs shadow-lg shadow-emerald-500/20 transition-all">SAVE</button><button onClick={()=>setEditingService(null)} className="bg-slate-700 p-2 px-6 rounded-xl font-black text-xs transition-all">ESC</button></td>
                              </tr>
                           );
                           return (
                            <tr key={s.serviceId} className="hover:bg-white/5 group transition-colors">
                              <td className="p-8 font-black text-white text-2xl tracking-widest leading-none">{s.assetId}<span className="block opacity-30 font-normal uppercase text-[10px] mt-2 italic font-mono font-bold">[{s.assetModel}]</span></td>
                              <td className="p-8 font-bold text-rose-400 uppercase leading-relaxed text-lg">{s.issue}<span className="block text-indigo-400 text-xs mt-2 italic tracking-widest font-black">ISD_REPORT: {s.isdDate || 'BELUM_LAPOR'}</span></td>
                              <td className="p-8 text-center">
                                 <div className="flex flex-col gap-4 items-center">
                                    <span className={`w-full px-6 py-2 rounded-2xl font-black border-2 text-xs shadow-lg ${s.status==='pending'?'bg-slate-900/60 border-slate-500 text-slate-400 shadow-slate-900/20':s.status==='active'?'bg-rose-900/60 border-rose-500 text-rose-400 shadow-rose-900/20':s.status==='repairing'?'bg-amber-900/60 border-amber-500 text-amber-400 shadow-amber-900/20':'bg-emerald-900/60 border-emerald-500 text-emerald-400 shadow-emerald-900/20'}`}>
                                      {s.status === 'pending' ? 'BELUM_REPORT' : s.status === 'active' ? 'SUDAH_LAPOR' : s.status === 'repairing' ? 'SEDANG_BAIKI' : 'SELESAI'}
                                    </span>
                                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                      {s.status==='pending' && <button onClick={()=>handleUpdateServiceStatus(s.serviceId, 'active')} className="text-[10px] bg-indigo-600/40 border border-indigo-400/50 px-3 py-1.5 rounded-xl font-black uppercase hover:bg-indigo-600 transition-all shadow-lg">SET_LAPOR</button>}
                                      {s.status==='active' && <button onClick={()=>handleUpdateServiceStatus(s.serviceId, 'repairing')} className="text-[10px] bg-amber-600/40 border border-amber-400/50 px-3 py-1.5 rounded-xl font-black uppercase hover:bg-amber-600 transition-all shadow-lg">BAIKI</button>}
                                      {s.status==='repairing' && <button onClick={()=>handleUpdateServiceStatus(s.serviceId, 'resolved')} className="text-[10px] bg-emerald-600/40 border border-emerald-500/50 px-3 py-1.5 rounded-xl font-black uppercase hover:bg-emerald-600 transition-all shadow-lg">SELESAI</button>}
                                    </div>
                                 </div>
                              </td>
                              <td className="p-8 flex justify-center gap-8 opacity-0 group-hover:opacity-100 transition-all transform translate-x-4 group-hover:translate-x-0"><button onClick={()=>setEditingService({...s})} className="text-indigo-400 hover:text-white transition-colors"><Edit size={32}/></button><button onClick={()=>handleDeleteService(s.serviceId)} className="text-rose-500 hover:text-white transition-colors"><Trash2 size={32}/></button></td>
                            </tr>
                           );
                        })}
                      </tbody>
                   </table>
                   {services.length === 0 && <p className="text-center py-24 text-slate-600 font-black tracking-[0.5em] opacity-40 uppercase italic">Zero_Fault_Database</p>}
                </div>
             </div>
          )}
       </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <GalaxyBackground />
      <header className="bg-white/5 backdrop-blur-3xl border-b border-white/10 py-6 px-10 sticky top-0 z-50 shadow-2xl">
        <div className="max-w-7xl mx-auto flex justify-between items-center font-black tracking-[0.2em] uppercase text-xs">
          <div className="flex items-center text-indigo-300 drop-shadow-[0_0_15px_rgba(165,180,252,0.7)]">
            <MonitorUp className="mr-4" size={26} /> GALAXY_CONSOLE_V3.3
          </div>
          {isDbReady && (
            <div className="flex items-center text-[10px] text-emerald-400 font-mono bg-emerald-500/5 px-5 py-2 rounded-full border border-emerald-500/20 shadow-inner">
              <span className="w-3 h-3 rounded-full bg-emerald-500 mr-3 animate-ping"></span> 
              SISTEM_AKTIF
            </div>
          )}
        </div>
      </header>
      <main className="pb-32 relative">
        {view === 'home' && renderHome()}
        {view === 'borrow' && renderBorrow()}
        {view === 'return' && renderReturn()}
        {view === 'adminLogin' && renderAdminLogin()}
        {view === 'adminDashboard' && renderAdminDashboard()}
      </main>
      
      {/* Replace native alerts with this custom modal */}
      {renderModal()}
    </div>
  );
}
