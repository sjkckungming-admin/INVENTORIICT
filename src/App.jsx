import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Calendar as CalendarIcon, Users, BookOpen, CreditCard, Home, CheckCircle, XCircle, AlertCircle, Edit, Trash, Plus, ChevronLeft, ChevronRight, Clock, Cloud, RefreshCw, FileText, Camera, Image as ImageIcon, Loader } from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, onSnapshot, deleteDoc } from 'firebase/firestore';

// ---------------------------------------------------------
// 1. Firebase 配置 
// ---------------------------------------------------------
const firebaseConfig = {
  apiKey: "AIzaSyAbqVQAro3b4NUZr_Dv21Epnn26uEX8ciw",
  authDomain: "sea-tuition.firebaseapp.com",
  projectId: "sea-tuition",
  storageBucket: "sea-tuition.firebasestorage.app",
  messagingSenderId: "896839237738",
  appId: "1:896839237738:web:0faf4b660e479564ecca13",
  measurementId: "G-Q9466WWFNW"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appIdStr = "sea-tuition-app";

// ---------------------------------------------------------
// 工具函数：压缩图片
// ---------------------------------------------------------
const compressImage = (file) => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 800;
        let width = img.width;
        let height = img.height;
        if (width > MAX_WIDTH) {
          height *= MAX_WIDTH / width;
          width = MAX_WIDTH;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.6));
      };
    };
  });
};

// ---------------------------------------------------------
// 现代弹窗组件：考勤记录打卡
// ---------------------------------------------------------
const AttendanceModalComponent = ({ modalData, onClose, onSave }) => {
  const { dateStr, subject, kid, record, displayDate } = modalData;
  const [status, setStatus] = useState((record && record.status) ? record.status : '');
  const [makeupDate, setMakeupDate] = useState((record && record.makeupDate) ? record.makeupDate : '');
  const [remarks, setRemarks] = useState((record && record.remarks) ? record.remarks : '');

  const kidName = kid ? kid.name : '未知';

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-end md:items-center justify-center z-[100] transition-opacity">
      <div className="bg-white/95 backdrop-blur-xl rounded-t-[32px] md:rounded-[32px] p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto animate-slide-up shadow-2xl border border-white/50">
        <div className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto mb-6 md:hidden"></div>
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-2xl font-bold text-slate-800 flex items-center"><Edit className="mr-2 text-blue-500" size={28}/> 课程打卡</h3>
          <button onClick={onClose} className="p-2 bg-slate-100 rounded-full text-slate-500 hover:bg-slate-200 transition-colors"><XCircle size={28}/></button>
        </div>
        
        <div className="bg-blue-50/80 p-5 rounded-2xl mb-6 space-y-2 border border-blue-100/50">
          <p className="text-lg text-slate-600">日期: <strong className="text-slate-900 ml-2">{displayDate}</strong></p>
          <p className="text-lg text-slate-600">孩子: <strong className="text-slate-900 ml-2">{kidName}</strong></p>
          <p className="text-lg text-slate-600">科目: <strong className="text-slate-900 ml-2">{subject.name} ({subject.time})</strong></p>
        </div>

        <div className="space-y-6">
          <div>
            <label className="block text-lg font-bold text-slate-800 mb-3">今天补习了吗？</label>
            <div className="flex space-x-3">
              <label className={`flex-1 py-5 px-2 rounded-2xl cursor-pointer text-center font-bold text-xl border-2 transition-all duration-200 ${status === 'present' ? 'border-blue-500 bg-blue-500 text-white shadow-md' : 'border-slate-200 text-slate-500 bg-slate-50 hover:bg-slate-100'}`}>
                <input type="radio" className="hidden" checked={status === 'present'} onChange={() => setStatus('present')} />
                ✅ 已补
              </label>
              <label className={`flex-1 py-5 px-2 rounded-2xl cursor-pointer text-center font-bold text-xl border-2 transition-all duration-200 ${status === 'absent' ? 'border-rose-500 bg-rose-500 text-white shadow-md' : 'border-slate-200 text-slate-500 bg-slate-50 hover:bg-slate-100'}`}>
                <input type="radio" className="hidden" checked={status === 'absent'} onChange={() => setStatus('absent')} />
                ❌ 没补
              </label>
            </div>
          </div>

          {status === 'absent' && (
            <div className="bg-rose-50/50 p-5 rounded-2xl border border-rose-100 animate-fade-in">
              <label className="block text-lg font-bold text-rose-900 mb-3">没补的原因 / 安排几时补回？</label>
              <textarea className="w-full p-4 text-xl rounded-xl border border-rose-200/50 outline-none focus:ring-2 focus:ring-rose-400 bg-white/80 shadow-sm resize-none h-28 transition-all" placeholder="例如：生病请假，下周二补回..." value={remarks} onChange={e => setRemarks(e.target.value)}></textarea>
            </div>
          )}

          {status === 'present' && (
            <div className="animate-fade-in">
              <label className="block text-lg font-bold text-slate-800 mb-3">备注 (选填)</label>
              <textarea className="w-full p-4 text-xl rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-400 bg-slate-50/50 shadow-sm resize-none h-28 transition-all" placeholder="有什么特别需要记录的吗？" value={remarks} onChange={e => setRemarks(e.target.value)}></textarea>
            </div>
          )}

          <button onClick={() => onSave(dateStr, subject.id, { status, makeupDate, remarks })} className="w-full bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-bold text-2xl py-4 rounded-2xl shadow-lg hover:shadow-xl active:scale-[0.98] transition-all mt-4">
            保存记录
          </button>
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------
// 主应用逻辑
// ---------------------------------------------------------
const MainApp = () => {
  const [user, setUser] = useState(null);
  const [syncCode, setSyncCode] = useState("");
  const [joinInput, setJoinInput] = useState("");
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [syncStatus, setSyncStatus] = useState('syncing'); 
  const [errorMessage, setErrorMessage] = useState("");

  const [activeTab, setActiveTab] = useState('dashboard');
  const [currentDate, setCurrentDate] = useState(new Date()); 
  
  const [kids, setKids] = useState([]);
  const [newKid, setNewKid] = useState({ name: '', type: 'own', color: '#60a5fa' });
  const [tutors, setTutors] = useState([]);
  const [attendance, setAttendance] = useState({});

  const [editingKid, setEditingKid] = useState(null); 
  const [editingTutor, setEditingTutor] = useState(null);
  const [editingSubject, setEditingSubject] = useState(null); 
  const [attendanceModal, setAttendanceModal] = useState(null); 

  const [paymentModalData, setPaymentModalData] = useState(null);
  const [viewReceiptUrl, setViewReceiptUrl] = useState(null);
  const [isFetchingReceipt, setIsFetchingReceipt] = useState(false);
  const [historyModalTutor, setHistoryModalTutor] = useState(null); 

  useEffect(() => {
    signInAnonymously(auth).catch(err => setErrorMessage("登录失败，请检查网络或 Firebase 设置。"));
    return onAuthStateChanged(auth, setUser);
  }, []);

  useEffect(() => {
    if (!user) return;
    getDoc(doc(db, 'user_configs', user.uid)).then(snap => {
      if (snap.exists() && snap.data().room) {
        setSyncCode(snap.data().room);
      }
    });
  }, [user]);

  const lastServerData = useRef(null);
  useEffect(() => {
    if (!user) return;
    setIsDataLoaded(false);
    const docRef = syncCode ? doc(db, 'family_rooms', syncCode) : doc(db, 'private_data', user.uid);
    return onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        lastServerData.current = data;
        setKids(data.kids ? data.kids : []);
        setTutors(data.tutors ? data.tutors : []);
        setAttendance(data.attendance ? data.attendance : {});
      } else {
        lastServerData.current = {};
      }
      setIsDataLoaded(true);
      setSyncStatus('synced');
    }, () => setErrorMessage("数据读取失败。请检查网络。"));
  }, [user, syncCode]);

  useEffect(() => {
    if (!user || !isDataLoaded) return;
    const currentData = { kids, tutors, attendance };
    if (JSON.stringify(currentData) === JSON.stringify(lastServerData.current)) return;
    setSyncStatus('syncing');
    const docRef = syncCode ? doc(db, 'family_rooms', syncCode) : doc(db, 'private_data', user.uid);
    const timer = setTimeout(() => {
      setDoc(docRef, currentData, { merge: true }).then(() => setSyncStatus('synced')).catch(() => setSyncStatus('error'));
    }, 1000);
    return () => clearTimeout(timer);
  }, [kids, tutors, attendance, user, isDataLoaded, syncCode]);

  const today = new Date();
  const currentMonthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  
  const getKid = (id) => {
    const kid = kids.find(k => k.id === id);
    return kid ? kid : null;
  };

  const isPaymentReminderDays = today.getDate() >= 1 && today.getDate() <= 5;

  const expenses = useMemo(() => {
    let own = 0, relative = 0;
    tutors.forEach(t => {
      if (!t.subjects || t.subjects.length === 0) return;
      let oc = t.subjects.filter(s => {
        const k = getKid(s.childId);
        return k && k.type === 'own';
      }).length;
      let rc = t.subjects.filter(s => {
        const k = getKid(s.childId);
        return k && k.type === 'relative';
      }).length;
      const total = oc + rc;
      if (total > 0) {
        own += (t.fee * oc) / total;
        relative += (t.fee * rc) / total;
      }
    });
    return { own, relative, total: own + relative };
  }, [tutors, kids]);

  const getPaymentStatus = (tutor) => {
    const records = tutor.paymentRecords ? tutor.paymentRecords : {};
    const currentMonth = today.getMonth() + 1; 
    
    if (tutor.feeType === 'monthly') {
      const record = records[currentMonthKey];
      if (record && record.isPaid) {
        return { isPaid: true, text: `${currentMonth}月已结清`, record, recordId: currentMonthKey };
      }
      return { isPaid: false, text: `${currentMonth}月待付款`, recordId: currentMonthKey };
    } else {
      let packageRecords = [];
      const recordKeys = Object.keys(records);
      for (let i = 0; i < recordKeys.length; i++) {
        const r = records[recordKeys[i]];
        if (r && r.type === 'package') packageRecords.push(r);
      }
      packageRecords = packageRecords.sort((a,b) => (b && b.timestamp ? b.timestamp : 0) - (a && a.timestamp ? a.timestamp : 0));
      
      if (packageRecords.length === 0) return { isPaid: false, text: '配套待付款', recordId: Date.now().toString() };

      const latest = packageRecords[0];
      if (!latest.startMonth || typeof latest.startMonth !== 'string') return { isPaid: false, text: '配套待更新', recordId: Date.now().toString() };

      const dateParts = latest.startMonth.split('-');
      if (dateParts.length < 2) return { isPaid: false, text: '配套待更新', recordId: Date.now().toString() };

      const y = Number(dateParts[0]);
      const m = Number(dateParts[1]);
      const startDate = new Date(y, m - 1, 1);
      const expiryDate = new Date(startDate);
      const duration = latest.duration ? Number(latest.duration) : 1;
      expiryDate.setMonth(expiryDate.getMonth() + duration);

      const now = new Date(today.getFullYear(), today.getMonth(), 1);

      if (now < expiryDate) {
        const remaining = (expiryDate.getFullYear() - now.getFullYear()) * 12 + expiryDate.getMonth() - now.getMonth();
        return { isPaid: true, text: `配套生效 (剩${remaining}个月)`, record: latest, recordId: latest.id || Date.now().toString() };
      } else {
        return { isPaid: false, text: `配套已到期`, recordId: Date.now().toString() };
      }
    }
  };

  const loadReceipt = async (tutorId, recordId) => {
    if (!recordId) return alert('此记录无可用单据号。');
    setIsFetchingReceipt(true);
    try {
      const docId = `${syncCode ? syncCode : user.uid}_${tutorId}_${recordId}`;
      const docRef = syncCode
        ? doc(db, 'artifacts', appIdStr, 'public', 'data', 'receipts', docId)
        : doc(db, 'artifacts', appIdStr, 'users', user.uid, 'receipts', docId);
      
      const snap = await getDoc(docRef);
      if (snap.exists() && snap.data().image) {
        setViewReceiptUrl(snap.data().image);
      } else {
        alert('找不到此付款记录的单据照片哦。可能当时没有上传。');
      }
    } catch(e) {
      console.error(e);
      alert('读取单据出错，请检查网络！');
    }
    setIsFetchingReceipt(false);
  };

  const quickUpdateAttendance = (dateStr, subId, field, value) => {
    const key = `${dateStr}_${subId}`;
    const currentRecord = attendance[key] ? attendance[key] : { status: '', remarks: '' };
    setAttendance(prev => {
      const newState = { ...prev };
      newState[key] = { ...currentRecord, [field]: value };
      return newState;
    });
  };

  const getAllSubjects = () => {
    let all = [];
    tutors.forEach(t => {
      if (t.subjects) all = all.concat(t.subjects);
    });
    return all;
  };

  if (errorMessage) return <div className="p-8 text-center text-rose-500 font-bold text-xl">{errorMessage}</div>;
  if (!isDataLoaded && user) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
      <RefreshCw className="w-12 h-12 text-blue-500 animate-spin mb-4"/>
      <p className="text-slate-600 font-bold text-xl tracking-widest animate-pulse">正在同步数据...</p>
    </div>
  );

  // ---------------------------------------------------------
  // 现代 UI 渲染组件
  // ---------------------------------------------------------
  const renderDashboard = () => {
    const allSubjects = getAllSubjects();
    const todayClasses = allSubjects.filter(s => (s.scheduleType === 'fixed' && s.dayOfWeek === today.getDay()) || (s.scheduleType === 'custom' && s.date === todayStr));

    return (
      <div className="space-y-6 animate-fade-in pb-10">
        
        {/* 顶部欢迎卡片 */}
        <div className="bg-white/80 backdrop-blur-lg p-6 rounded-3xl shadow-sm border border-white">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">概览</h1>
              <p className="text-lg text-slate-500 font-medium mt-1">{today.getMonth()+1}月{today.getDate()}日</p>
            </div>
            <div className={`px-3 py-1.5 rounded-full flex items-center text-sm font-bold shadow-sm ${syncStatus === 'synced' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
              {syncStatus === 'synced' ? <Cloud size={16} className="mr-1.5"/> : <RefreshCw size={16} className="mr-1.5 animate-spin"/>}
              {syncStatus === 'synced' ? '云端已同步' : '同步中'}
            </div>
          </div>

          <div className="bg-blue-50/50 p-5 rounded-2xl border border-blue-100/50 flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <span className="text-lg font-bold text-blue-900"><Cloud className="inline mr-2" size={20}/> {syncCode ? `家庭共享房: ${syncCode}` : '单机模式'}</span>
              {syncCode && <button onClick={() => { if(confirm('确定退出房间吗？')) { setSyncCode(""); setDoc(doc(db, 'user_configs', user.uid), { room: "" }); } }} className="text-sm text-rose-500 font-bold bg-white px-3 py-1.5 rounded-lg shadow-sm border border-rose-100">退出</button>}
            </div>
            {!syncCode && (
              <div className="flex gap-3">
                <input type="text" placeholder="输入6位房间码" value={joinInput} onChange={e => setJoinInput(e.target.value.toUpperCase())} maxLength={6} className="w-full p-4 rounded-xl border border-slate-200 outline-none text-center font-bold text-xl bg-white shadow-sm" />
                <button onClick={() => { if(joinInput.length===6){ setSyncCode(joinInput); setDoc(doc(db, 'user_configs', user.uid), { room: joinInput }); } }} className="bg-blue-500 text-white px-6 rounded-xl font-bold text-lg shadow-md active:scale-95 transition-transform">加入</button>
              </div>
            )}
            {!syncCode && <button onClick={() => { const code = Math.random().toString(36).substring(2,8).toUpperCase(); setSyncCode(code); setDoc(doc(db, 'user_configs', user.uid), { room: code }); }} className="w-full bg-white border border-slate-200 text-slate-600 py-4 rounded-xl font-bold text-lg shadow-sm hover:bg-slate-50 transition-colors">新建共享房间</button>}
          </div>
        </div>

        {isPaymentReminderDays && (
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 p-5 rounded-3xl shadow-sm border border-amber-200/50 flex items-center">
            <AlertCircle className="text-amber-500 mr-4 shrink-0" size={32}/>
            <p className="text-lg font-bold text-amber-900">月初交费提醒！请留意 {today.getMonth() + 1}月份 的账单。</p>
          </div>
        )}

        {/* 今日课程 */}
        <div className="bg-white/80 backdrop-blur-lg p-6 rounded-3xl shadow-sm border border-white">
          <h3 className="text-xl font-bold text-slate-800 mb-5 flex items-center"><Clock className="mr-2 text-blue-500" size={24}/> 今日课程</h3>
          <div className="space-y-3">
            {todayClasses.length > 0 ? (
              todayClasses.map(s => {
                const kid = getKid(s.childId);
                const kidColor = (kid && kid.color) ? kid.color : '#cbd5e1';
                const kidName = kid ? kid.name : '未知';
                return (
                  <div key={s.id} className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl border-l-4 shadow-sm" style={{ borderColor: kidColor }}>
                    <div className="flex flex-col">
                      <span className="font-bold text-slate-800 text-lg flex items-center">
                        <span className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: kidColor }}></span>{kidName}
                      </span>
                      <span className="text-slate-500 font-medium ml-5">{s.name}</span>
                    </div>
                    <span className="text-blue-700 font-bold bg-blue-100/50 px-3 py-1.5 rounded-lg text-lg border border-blue-200/50">{s.time}</span>
                  </div>
                );
              })
            ) : <div className="text-center bg-slate-50/50 rounded-2xl text-slate-400 py-8 text-lg font-medium border border-dashed border-slate-200">今天没有课程安排，好好休息吧 ✨</div>}
          </div>
        </div>

        {/* 财务概览 */}
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2 bg-gradient-to-br from-blue-500 to-cyan-500 p-6 rounded-3xl shadow-md text-white flex justify-between items-center">
            <div>
              <h3 className="text-blue-100 text-lg font-medium mb-1">本月理论总支出</h3>
              <p className="text-4xl font-bold tracking-tight"><span className="text-2xl mr-1">RM</span>{expenses.total.toFixed(0)}</p>
            </div>
            <CreditCard size={48} className="text-white/20" />
          </div>
          <div className="bg-white/80 p-5 rounded-3xl shadow-sm border border-white text-center">
            <h3 className="text-slate-500 text-sm font-bold mb-2">亲生子女</h3>
            <p className="text-2xl font-bold text-slate-800">RM {expenses.own.toFixed(0)}</p>
          </div>
          <div className="bg-white/80 p-5 rounded-3xl shadow-sm border border-white text-center">
            <h3 className="text-slate-500 text-sm font-bold mb-2">亲戚孩子</h3>
            <p className="text-2xl font-bold text-slate-800">RM {expenses.relative.toFixed(0)}</p>
          </div>
        </div>
      </div>
    );
  };

  const renderRecords = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    let monthClasses = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayOfWeek = new Date(year, month, day).getDay();

      tutors.forEach(tutor => {
        if (!tutor.subjects) return;
        tutor.subjects.forEach(sub => {
          if ((sub.scheduleType === 'fixed' && sub.dayOfWeek === dayOfWeek) || (sub.scheduleType === 'custom' && sub.date === dateStr)) {
            monthClasses.push({ ...sub, dateStr, day, dayOfWeek, tutorName: tutor.name });
          }
        });
      });
    }

    return (
      <div className="bg-white/80 backdrop-blur-lg p-5 rounded-3xl shadow-sm border border-white animate-fade-in pb-10">
        <div className="flex justify-between items-center mb-6">
          <button onClick={() => setCurrentDate(new Date(year, month - 1, 1))} className="p-3 bg-white text-slate-600 rounded-full shadow-sm border border-slate-100 hover:bg-slate-50"><ChevronLeft size={24}/></button>
          <span className="text-2xl font-bold text-slate-800">{month + 1}月 打卡</span>
          <button onClick={() => setCurrentDate(new Date(year, month + 1, 1))} className="p-3 bg-white text-slate-600 rounded-full shadow-sm border border-slate-100 hover:bg-slate-50"><ChevronRight size={24}/></button>
        </div>

        <div className="space-y-6">
          {kids.map(kid => {
            const kidClasses = monthClasses.filter(c => c.childId === kid.id).sort((a,b) => a.day - b.day);
            if (kidClasses.length === 0) return null;
            const subjectGroups = {};
            kidClasses.forEach(cls => {
              if (!subjectGroups[cls.id]) subjectGroups[cls.id] = { name: cls.name, time: cls.time, classes: [] };
              subjectGroups[cls.id].classes.push(cls);
            });

            return (
              <div key={kid.id} className="bg-white/60 rounded-3xl p-5 border shadow-sm" style={{ borderColor: kid.color }}>
                <h3 className="text-xl font-bold mb-4 flex items-center text-slate-800">
                  <span className="w-4 h-4 rounded-full mr-3 shadow-inner" style={{ backgroundColor: kid.color }}></span>
                  {kid.name}
                </h3>
                <div className="space-y-4">
                  {Object.keys(subjectGroups).map(subId => {
                    const subData = subjectGroups[subId];
                    const slots = [...subData.classes].slice(0, 7);
                    while (slots.length < 7) slots.push(null);

                    return (
                      <div key={subId} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-lg font-bold text-slate-700">{subData.name}</span>
                          <span className="text-sm text-slate-500 font-medium bg-slate-50 px-2 py-1 rounded-md">{subData.time}</span>
                        </div>
                        <div className="grid grid-cols-7 gap-2">
                          {slots.map((cls, idx) => {
                            if (!cls) {
                              return (
                                <div key={`empty-${idx}`} className="aspect-square rounded-xl border border-dashed border-slate-200 bg-slate-50/50 flex items-center justify-center">
                                  <span className="text-slate-300 text-xs">-</span>
                                </div>
                              );
                            }
                            const attRecord = attendance[`${cls.dateStr}_${cls.id}`] ? attendance[`${cls.dateStr}_${cls.id}`] : {};
                            const isAbsent = attRecord.status === 'absent';
                            const isPresent = attRecord.status === 'present';

                            return (
                              <div key={idx} 
                                   onClick={() => setAttendanceModal({ dateStr: cls.dateStr, subject: cls, kid, record: attRecord, displayDate: cls.dateStr })}
                                   className={`aspect-square rounded-xl flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-all shadow-sm
                                     ${isPresent ? 'bg-emerald-500 text-white border-none' : isAbsent ? 'bg-rose-50 border border-rose-200 text-rose-500' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}
                                   `}>
                                <span className={`text-[11px] font-bold mb-0.5 ${isPresent ? 'text-emerald-100' : ''}`}>{cls.day}日</span>
                                {isPresent && <CheckCircle size={16} />}
                                {isAbsent && <XCircle size={16} />}
                                {!isPresent && !isAbsent && <div className="w-1.5 h-1.5 rounded-full bg-slate-300"></div>}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {kids.every(kid => monthClasses.filter(c => c.childId === kid.id).length === 0) && (
            <div className="text-center py-12 text-slate-400 text-lg font-medium border border-dashed border-slate-200 rounded-3xl bg-white/50">本月暂无课程安排</div>
          )}
        </div>
      </div>
    );
  };

  const renderCalendar = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    
    let days = [];
    for(let i=0; i<firstDay; i++) days.push(null);
    for(let i=1; i<=daysInMonth; i++) days.push(i);

    const allSubjects = getAllSubjects();

    return (
      <div className="bg-white/80 backdrop-blur-lg p-5 rounded-3xl shadow-sm border border-white pb-10">
        <div className="flex justify-between items-center mb-6">
          <button onClick={() => setCurrentDate(new Date(year, month - 1, 1))} className="p-3 bg-white text-slate-600 rounded-full shadow-sm border border-slate-100 hover:bg-slate-50"><ChevronLeft size={24}/></button>
          <span className="text-2xl font-bold text-slate-800">{year}年 {month + 1}月</span>
          <button onClick={() => setCurrentDate(new Date(year, month + 1, 1))} className="p-3 bg-white text-slate-600 rounded-full shadow-sm border border-slate-100 hover:bg-slate-50"><ChevronRight size={24}/></button>
        </div>
        <div className="grid grid-cols-7 gap-1 mb-2">
          {['日','一','二','三','四','五','六'].map(d => <div key={d} className="text-center font-medium text-slate-400 text-sm">{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1 md:gap-2">
          {days.map((day, idx) => {
            if (!day) return <div key={`empty-${idx}`} className="h-24 md:h-32"></div>;
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isToday = dateStr === todayStr;
            
            const classes = allSubjects.filter(s => (s.scheduleType === 'fixed' && s.dayOfWeek === new Date(year, month, day).getDay()) || (s.scheduleType === 'custom' && s.date === dateStr));
            
            return (
              <div key={day} className={`h-24 md:h-32 overflow-y-auto p-1.5 rounded-2xl border flex flex-col ${isToday ? 'bg-blue-50/80 border-blue-300 shadow-sm' : 'bg-white border-slate-100'}`}>
                <span className={`text-sm font-bold text-center mb-1 ${isToday ? 'text-blue-600' : 'text-slate-600'}`}>{day}</span>
                <div className="space-y-1.5 flex-1 no-scrollbar">
                  {classes.map((cls, cIdx) => {
                    const attRecord = attendance[`${dateStr}_${cls.id}`];
                    const theKid = getKid(cls.childId);
                    const kidColor = (theKid && theKid.color) ? theKid.color : '#cbd5e1';
                    const kidName = theKid ? theKid.name : '未知';
                    const recordStatus = attRecord ? attRecord.status : '';

                    return (
                      <div key={cIdx} onClick={() => setAttendanceModal({ dateStr, subject: cls, kid: theKid, record: attRecord, displayDate: dateStr })} 
                           className="px-1.5 py-1 rounded-lg cursor-pointer border border-white/50 shadow-sm flex flex-col items-center" 
                           style={{ backgroundColor: kidColor + '40' }}>
                        <div className="font-bold truncate text-slate-800 text-[10px] leading-tight text-center w-full">
                          {kidName}
                        </div>
                        <div className="font-medium truncate text-slate-600 text-[9px] bg-white/60 px-1 rounded mt-0.5 w-full text-center">
                          {cls.name}
                        </div>
                        {recordStatus === 'present' && <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full mt-1"></div>}
                        {recordStatus === 'absent' && <div className="w-1.5 h-1.5 bg-rose-500 rounded-full mt-1"></div>}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderKids = () => (
    <div className="space-y-6 pb-10">
      <div className="bg-white/80 backdrop-blur-lg p-6 rounded-3xl shadow-sm border border-white">
        <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center"><Users className="mr-3 text-blue-500" size={28} /> 孩子档案</h2>
        
        <div className="bg-slate-50/80 p-5 rounded-2xl flex flex-col gap-4 border border-slate-100">
          <input type="text" className="w-full p-4 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-400 font-bold text-lg bg-white shadow-sm transition-all" value={newKid.name} onChange={e => setNewKid({...newKid, name: e.target.value})} placeholder="输入名字..." />
          <div className="flex gap-3">
            <select className="flex-1 p-4 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-400 font-medium text-lg bg-white shadow-sm" value={newKid.type} onChange={e => setNewKid({...newKid, type: e.target.value})}>
              <option value="own">亲生子女</option>
              <option value="relative">亲戚孩子</option>
            </select>
            <input type="color" className="w-16 h-[58px] p-1 rounded-xl border border-slate-200 bg-white shadow-sm cursor-pointer" value={newKid.color} onChange={e => setNewKid({...newKid, color: e.target.value})} />
          </div>
          <button onClick={() => { if(newKid.name){ setKids([...kids, { ...newKid, id: Date.now().toString() }]); setNewKid({ name: '', type: 'own', color: '#60a5fa' }); } }} className="w-full bg-slate-800 text-white font-bold py-4 rounded-xl shadow-md active:scale-[0.98] transition-all text-lg mt-1">添加孩子</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {kids.map(kid => (
          <div key={kid.id} className="p-5 rounded-3xl bg-white/90 backdrop-blur-sm shadow-sm border-l-4 border-y border-r border-slate-100 flex justify-between items-center" style={{ borderLeftColor: kid.color }}>
            <div>
              <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md mb-2 inline-block">{kid.type === 'own' ? '亲生' : '亲戚'}</span>
              <h3 className="text-2xl font-bold text-slate-800">{kid.name}</h3>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setEditingKid(kid)} className="p-3 bg-slate-50 text-slate-500 rounded-xl hover:bg-slate-100 transition-colors"><Edit size={20}/></button>
              <button onClick={() => { if(confirm(`确定删除 ${kid.name} 吗？`)) setKids(kids.filter(k => k.id !== kid.id)); }} className="p-3 bg-rose-50 text-rose-500 rounded-xl hover:bg-rose-100 transition-colors"><Trash size={20}/></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderTutors = () => (
    <div className="space-y-6 pb-10">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800 flex items-center"><BookOpen className="mr-3 text-blue-500" size={28} /> 补习班管理</h2>
        <button onClick={() => setEditingTutor({ name: '', fee: '', feeType: 'monthly', defaultPackageDuration: 1, subjects: [] })} className="bg-blue-500 text-white p-3 rounded-full shadow-md active:scale-95 transition-transform"><Plus size={24}/></button>
      </div>
      
      <div className="flex flex-col gap-6">
        {tutors.map(tutor => (
          <div key={tutor.id} className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-sm border border-white overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex justify-between items-start bg-slate-50/50">
              <div>
                <h3 className="font-bold text-slate-800 text-xl">{tutor.name}</h3>
                <p className="text-sm text-blue-600 font-medium mt-1">
                  RM {tutor.fee} / {tutor.feeType === 'monthly' ? '月' : `${tutor.defaultPackageDuration || 1}个月`}
                </p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setEditingTutor(tutor)} className="p-2 text-slate-400 hover:text-slate-600"><Edit size={20}/></button>
                <button onClick={() => { if(confirm('删除这位老师？')) setTutors(tutors.filter(t => t.id !== tutor.id)) }} className="p-2 text-rose-400 hover:text-rose-600"><Trash size={20}/></button>
              </div>
            </div>
            
            <div className="p-5 space-y-3">
              {(tutor.subjects || []).map(s => {
                const kid = getKid(s.childId);
                const kidColor = (kid && kid.color) ? kid.color : '#cbd5e1';
                const kidName = kid ? kid.name : '未知';
                return (
                  <div key={s.id} className="flex flex-col p-4 bg-white rounded-2xl border border-slate-100 shadow-sm relative group">
                    <div className="flex items-center mb-2 pr-20">
                      <span className="w-3 h-3 rounded-full mr-2" style={{backgroundColor: kidColor}}></span>
                      <span className="font-bold text-lg text-slate-800">{kidName} <span className="text-slate-500 text-base font-medium ml-2">{s.name}</span></span>
                    </div>
                    <div className="flex items-center text-slate-600 text-sm font-medium">
                       <Clock size={14} className="mr-1 opacity-70"/> 
                       {s.scheduleType === 'fixed' ? `周${['日','一','二','三','四','五','六'][s.dayOfWeek]}` : s.date} · {s.time}
                    </div>
                    <div className="absolute top-4 right-4 flex gap-1 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity">
                       <button onClick={() => setEditingSubject({...s, tutorId: tutor.id})} className="p-2 bg-slate-50 text-slate-600 rounded-lg"><Edit size={16}/></button>
                       <button onClick={() => { if(confirm('删掉这个科目？')) setTutors(tutors.map(t => t.id === tutor.id ? {...t, subjects: t.subjects.filter(sub => sub.id !== s.id)} : t)) }} className="p-2 bg-rose-50 text-rose-500 rounded-lg"><Trash size={16}/></button>
                    </div>
                  </div>
                );
              })}
              <button onClick={() => setEditingSubject({ tutorId: tutor.id, name: '', childId: kids.length > 0 ? kids[0].id : '', scheduleType: 'fixed', dayOfWeek: 1, time: '15:00', date: todayStr })} className="w-full py-4 border-2 border-dashed border-slate-200 text-slate-500 font-bold rounded-2xl hover:bg-slate-50 hover:text-blue-500 transition-colors"><Plus className="inline mr-1" size={20}/> 添加科目</button>
            </div>
          </div>
        ))}
        {!tutors.length && <div className="text-center py-12 text-slate-400 font-medium text-lg border border-dashed border-slate-300 rounded-3xl bg-white/30">点击右上角添加您的第一个补习班</div>}
      </div>
    </div>
  );

  const renderPayments = () => (
    <div className="space-y-6 pb-10">
      <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center px-1"><CreditCard className="mr-3 text-blue-500" size={28} /> {today.getMonth() + 1}月 账单与收据</h2>
      <div className="flex flex-col gap-5">
        {tutors.map(tutor => {
          const { isPaid, text, recordId } = getPaymentStatus(tutor);
          
          return (
            <div key={tutor.id} className="bg-white/90 backdrop-blur-lg p-5 rounded-3xl shadow-sm border border-white flex flex-col gap-4">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-slate-800 text-xl">{tutor.name}</h3>
                  <p className="text-sm text-slate-500 font-medium mt-1">{tutor.subjects ? tutor.subjects.length : 0} 个科目</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-extrabold text-blue-600">RM {tutor.fee}</p>
                  <span className={`inline-block mt-2 px-2.5 py-1 rounded-md text-xs font-bold ${isPaid ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-500'}`}>
                    {text}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-2">
                {!isPaid ? (
                  <button 
                    onClick={() => setPaymentModalData({ tutor, statusInfo: { isPaid, recordId } })}
                    className="col-span-2 py-3 rounded-xl text-base font-bold shadow-md bg-slate-800 text-white active:scale-[0.98] transition-transform"
                  >
                    记录付款 & 上传收据
                  </button>
                ) : (
                  <button 
                    onClick={() => setPaymentModalData({ tutor, statusInfo: { isPaid, recordId } })}
                    className="col-span-2 py-3 rounded-xl text-base font-bold bg-white text-slate-700 border border-slate-200 shadow-sm hover:bg-slate-50 transition-colors flex items-center justify-center"
                  >
                    <CheckCircle className="mr-2 text-emerald-500" size={18}/> 管理本次账单
                  </button>
                )}
                
                <button 
                  onClick={() => setHistoryModalTutor(tutor)}
                  className="col-span-2 py-3 rounded-xl text-sm font-bold bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors flex items-center justify-center"
                >
                  <FileText className="mr-2" size={16}/> 历史账单记录
                </button>
              </div>
            </div>
          )
        })}
        {!tutors.length && <div className="text-center py-12 text-slate-400 font-medium text-lg border border-dashed border-slate-300 rounded-3xl bg-white/30">暂无需要管理的账单</div>}
      </div>
    </div>
  );

  const renderPaymentModal = () => {
    if (!paymentModalData) return null;
    const { tutor, statusInfo } = paymentModalData;
    const isEditingPaid = statusInfo.isPaid;

    return (
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-end md:items-center justify-center z-50 transition-opacity">
        <div className="bg-white rounded-t-[32px] md:rounded-[32px] p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto animate-slide-up shadow-2xl">
          <div className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto mb-6 md:hidden"></div>
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-2xl font-bold text-slate-800 flex items-center"><CreditCard className="mr-2 text-blue-500" size={24}/> {isEditingPaid ? '账单详情' : '确认付款'}</h3>
            <button onClick={() => setPaymentModalData(null)} className="p-2 bg-slate-100 rounded-full text-slate-500 hover:bg-slate-200 transition-colors"><XCircle size={24}/></button>
          </div>

          <div className="text-center mb-8 p-6 bg-slate-50 rounded-3xl border border-slate-100">
            <h4 className="text-xl font-bold text-slate-600">{tutor.name}</h4>
            <p className="text-4xl font-extrabold text-slate-800 mt-2">RM {tutor.fee}</p>
          </div>

          {!isEditingPaid ? (
            <div className="space-y-6">
              {tutor.feeType === 'package' && (
                <div>
                  <label className="block text-sm font-bold text-slate-600 mb-2">本次充值月数</label>
                  <input type="number" id="packageDurInput" defaultValue={tutor.defaultPackageDuration || 1} className="w-full p-4 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-400 font-bold text-xl text-center bg-white shadow-sm" />
                </div>
              )}

              <div>
                <label className="block text-sm font-bold text-slate-600 mb-2 flex items-center"><Camera size={16} className="mr-1"/> 拍照或上传收据图</label>
                <div className="border-2 border-dashed border-slate-200 rounded-2xl p-2 bg-slate-50 hover:bg-slate-100 transition-colors">
                   <input type="file" accept="image/*" id="receiptImageInput" className="w-full text-sm text-slate-500 file:mr-4 file:py-3 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-bold file:bg-blue-50 file:text-blue-600 cursor-pointer" />
                </div>
              </div>

              <button onClick={async () => {
                const fileInput = document.getElementById('receiptImageInput');
                let base64Image = null;
                if (fileInput && fileInput.files[0]) {
                  base64Image = await compressImage(fileInput.files[0]);
                }

                let duration = 1;
                if (tutor.feeType === 'package') {
                  const durInput = document.getElementById('packageDurInput');
                  duration = durInput ? Number(durInput.value) : (tutor.defaultPackageDuration || 1);
                }

                const newRecordId = statusInfo.recordId; 
                
                if (base64Image) {
                   const docId = `${syncCode ? syncCode : user.uid}_${tutor.id}_${newRecordId}`;
                   const docRef = syncCode
                    ? doc(db, 'artifacts', appIdStr, 'public', 'data', 'receipts', docId)
                    : doc(db, 'artifacts', appIdStr, 'users', user.uid, 'receipts', docId);
                   await setDoc(docRef, { image: base64Image });
                }

                const recordData = {
                  isPaid: true,
                  type: tutor.feeType,
                  timestamp: Date.now(),
                  hasReceipt: !!base64Image
                };
                if (tutor.feeType === 'package') {
                  recordData.duration = duration;
                  recordData.startMonth = currentMonthKey; 
                  recordData.id = newRecordId;
                }

                setTutors(tutors.map(t => {
                  if (t.id !== tutor.id) return t;
                  const existingRecords = t.paymentRecords ? t.paymentRecords : {};
                  return {
                    ...t,
                    paymentRecords: {
                      ...existingRecords,
                      [newRecordId]: recordData
                    }
                  }
                }));
                setPaymentModalData(null);

              }} className="w-full bg-slate-800 text-white font-bold text-xl py-4 rounded-xl shadow-md active:scale-[0.98] transition-all">
                确认记录
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <button onClick={() => {
                 loadReceipt(tutor.id, statusInfo.recordId);
              }} className="w-full bg-blue-50 text-blue-600 font-bold text-lg py-4 rounded-xl hover:bg-blue-100 transition-colors flex items-center justify-center">
                {isFetchingReceipt ? <Loader className="animate-spin mr-2"/> : <ImageIcon className="mr-2"/>}
                查看收据底单
              </button>
              
              <button onClick={() => {
                if(confirm('确定要撤销这笔付款吗？相关的收据也会被删除！')) {
                  const docId = `${syncCode ? syncCode : user.uid}_${tutor.id}_${statusInfo.recordId}`;
                  const docRef = syncCode
                    ? doc(db, 'artifacts', appIdStr, 'public', 'data', 'receipts', docId)
                    : doc(db, 'artifacts', appIdStr, 'users', user.uid, 'receipts', docId);
                  deleteDoc(docRef).catch(()=>console.log('No receipt to delete'));

                  setTutors(tutors.map(t => {
                    if (t.id !== tutor.id) return t;
                    const newRecords = { ...t.paymentRecords };
                    delete newRecords[statusInfo.recordId];
                    return { ...t, paymentRecords: newRecords };
                  }));
                  setPaymentModalData(null);
                }
              }} className="w-full bg-white text-rose-500 font-bold text-lg py-4 rounded-xl border border-rose-200 hover:bg-rose-50 transition-colors flex items-center justify-center">
                <Trash className="mr-2" size={18}/> 撤销此付款记录
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderReceiptView = () => {
    if (!viewReceiptUrl) return null;
    return (
      <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-sm flex flex-col items-center justify-center z-[110] p-4 animate-fade-in">
         <div className="w-full flex justify-end mb-4">
            <button onClick={() => setViewReceiptUrl(null)} className="p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"><XCircle size={32}/></button>
         </div>
         <img src={viewReceiptUrl} alt="收据" className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl" />
      </div>
    )
  };

  const renderHistoryModal = () => {
    if (!historyModalTutor) return null;
    
    let records = [];
    const pm = historyModalTutor.paymentRecords ? historyModalTutor.paymentRecords : {};
    const keys = Object.keys(pm);
    for(let i=0; i<keys.length; i++){
      records.push({ id: keys[i], ...pm[keys[i]] });
    }
    
    records = records.sort((a, b) => {
        const timeA = a.timestamp ? a.timestamp : 0;
        const timeB = b.timestamp ? b.timestamp : 0;
        return timeB - timeA;
    });

    return (
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-end md:items-center justify-center z-[105] transition-opacity">
        <div className="bg-white rounded-t-[32px] md:rounded-[32px] p-6 w-full max-w-lg max-h-[90vh] flex flex-col animate-slide-up shadow-2xl">
          <div className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto mb-6 md:hidden shrink-0"></div>
          
          <div className="flex justify-between items-center mb-6 shrink-0">
            <h3 className="text-2xl font-bold text-slate-800 flex items-center">历史账单</h3>
            <button onClick={() => setHistoryModalTutor(null)} className="p-2 bg-slate-100 rounded-full text-slate-500 hover:bg-slate-200 transition-colors"><XCircle size={24}/></button>
          </div>
          
          <div className="overflow-y-auto flex-1 space-y-3 pr-1">
            {records.length > 0 ? records.map(record => {
              const date = new Date(record.timestamp ? record.timestamp : Date.now());
              const dateStr = `${date.getFullYear()}/${date.getMonth()+1}/${date.getDate()}`;
              const title = record.type === 'monthly' 
                ? `${record.id.split('-')[1]}月账单` 
                : `${record.startMonth}起 (${record.duration}个月)`;
              
              return (
                <div key={record.id} className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm flex justify-between items-center">
                  <div>
                    <p className="text-lg font-bold text-slate-800">{title}</p>
                    <p className="text-sm text-slate-500 font-medium mt-0.5">{dateStr}</p>
                  </div>
                  
                  {record.hasReceipt ? (
                    <button 
                      onClick={() => loadReceipt(historyModalTutor.id, record.id)}
                      className="p-3 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition-colors"
                    >
                      {isFetchingReceipt ? <Loader className="animate-spin" size={20}/> : <ImageIcon size={20}/>}
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400 font-medium px-2 bg-slate-50 rounded border border-slate-100">无图</span>
                  )}
                </div>
              );
            }) : (
              <div className="text-center py-12 text-slate-400 font-medium">暂无任何历史记录</div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // 全新编辑弹窗渲染 (统一风格)
  const renderEditModals = () => {
    return (
      <>
        {editingKid && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-end md:items-center justify-center z-50 transition-opacity">
            <div className="bg-white rounded-t-[32px] md:rounded-[32px] p-6 w-full max-w-lg animate-slide-up shadow-2xl">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold text-slate-800">编辑孩子</h3>
              </div>
              <div className="space-y-4">
                <input type="text" className="w-full p-4 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-400 font-bold text-lg bg-white" value={editingKid.name} onChange={e => setEditingKid({...editingKid, name: e.target.value})} />
                <div className="flex gap-3">
                  <select className="flex-1 p-4 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-400 font-medium text-lg bg-white" value={editingKid.type} onChange={e => setEditingKid({...editingKid, type: e.target.value})}>
                    <option value="own">亲生子女</option>
                    <option value="relative">亲戚孩子</option>
                  </select>
                  <input type="color" className="w-16 h-[60px] p-1 rounded-xl border border-slate-200 bg-white cursor-pointer" value={editingKid.color} onChange={e => setEditingKid({...editingKid, color: e.target.value})} />
                </div>
                <div className="flex gap-3 mt-6">
                  <button onClick={() => setEditingKid(null)} className="w-1/3 py-4 bg-slate-100 rounded-xl font-bold text-slate-600 hover:bg-slate-200">取消</button>
                  <button onClick={() => { if(editingKid.name){ setKids(kids.map(k => k.id === editingKid.id ? editingKid : k)); setEditingKid(null); } }} className="flex-1 py-4 bg-slate-800 text-white rounded-xl font-bold shadow-md hover:bg-slate-700">保存</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {editingTutor && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-end md:items-center justify-center z-50 transition-opacity">
            <div className="bg-white rounded-t-[32px] md:rounded-[32px] p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto animate-slide-up shadow-2xl">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold text-slate-800">{editingTutor.id ? '编辑机构' : '新增机构'}</h3>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-slate-500 mb-1.5 ml-1">名称</label>
                  <input type="text" className="w-full p-4 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-400 font-bold text-lg bg-white" placeholder="如：小天才补习中心" value={editingTutor.name} onChange={e => setEditingTutor({...editingTutor, name: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-500 mb-1.5 ml-1">收费金额 (RM)</label>
                  <input type="number" className="w-full p-4 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-400 font-bold text-lg bg-white" placeholder="0" value={editingTutor.fee} onChange={e => setEditingTutor({...editingTutor, fee: Number(e.target.value)})} />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-500 mb-1.5 ml-1">收费模式</label>
                  <select className="w-full p-4 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-400 font-medium text-lg bg-white" value={editingTutor.feeType} onChange={e => setEditingTutor({...editingTutor, feeType: e.target.value})}>
                    <option value="monthly">按月缴费</option>
                    <option value="package">购买配套</option>
                  </select>
                </div>
                {editingTutor.feeType === 'package' && (
                  <div className="animate-fade-in pt-2">
                    <label className="block text-sm font-bold text-slate-500 mb-1.5 ml-1">配套包含月数</label>
                    <input type="number" className="w-full p-4 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-400 font-bold text-lg bg-white" placeholder="1" value={editingTutor.defaultPackageDuration || 1} onChange={e => setEditingTutor({...editingTutor, defaultPackageDuration: Number(e.target.value)})} />
                  </div>
                )}
                <div className="flex gap-3 mt-6">
                  <button onClick={() => setEditingTutor(null)} className="w-1/3 py-4 bg-slate-100 rounded-xl font-bold text-slate-600 hover:bg-slate-200">取消</button>
                  <button onClick={() => { 
                    if(editingTutor.name){ 
                      if(editingTutor.id) setTutors(tutors.map(t => t.id === editingTutor.id ? editingTutor : t));
                      else setTutors([...tutors, { ...editingTutor, id: 't_'+Date.now() }]);
                      setEditingTutor(null); 
                    }
                  }} className="flex-1 py-4 bg-blue-500 text-white rounded-xl font-bold shadow-md hover:bg-blue-600">保存资料</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {editingSubject && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-end md:items-center justify-center z-50 transition-opacity">
            <div className="bg-white rounded-t-[32px] md:rounded-[32px] p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto animate-slide-up shadow-2xl">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold text-slate-800">{editingSubject.id ? '编辑课程' : '安排课程'}</h3>
              </div>
              <div className="space-y-4">
                <input type="text" className="w-full p-4 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-400 font-bold text-lg bg-white" placeholder="科目名 (如: 英文)" value={editingSubject.name} onChange={e => setEditingSubject({...editingSubject, name: e.target.value})} />
                
                <select className="w-full p-4 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-400 font-medium text-lg bg-white" value={editingSubject.childId} onChange={e => setEditingSubject({...editingSubject, childId: e.target.value})}>
                  {kids.map(k => <option key={k.id} value={k.id}>{k.name}</option>)}
                  {!kids.length && <option disabled>请先去添加孩子</option>}
                </select>

                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    <button onClick={() => setEditingSubject({...editingSubject, scheduleType: 'fixed'})} className={`py-3 rounded-xl text-sm font-bold transition-colors ${editingSubject.scheduleType === 'fixed' ? 'bg-white text-blue-600 shadow-sm border border-slate-200' : 'text-slate-500'}`}>固定每周</button>
                    <button onClick={() => setEditingSubject({...editingSubject, scheduleType: 'custom'})} className={`py-3 rounded-xl text-sm font-bold transition-colors ${editingSubject.scheduleType === 'custom' ? 'bg-white text-blue-600 shadow-sm border border-slate-200' : 'text-slate-500'}`}>特定日期</button>
                  </div>
                  <div className="flex gap-2">
                    {editingSubject.scheduleType === 'fixed' ? (
                      <select className="flex-1 p-3 rounded-xl bg-white border border-slate-200 outline-none font-medium" value={editingSubject.dayOfWeek} onChange={e => setEditingSubject({...editingSubject, dayOfWeek: Number(e.target.value)})}>
                        {[0,1,2,3,4,5,6].map(i => <option key={i} value={i}>周{['日','一','二','三','四','五','六'][i]}</option>)}
                      </select>
                    ) : <input type="date" className="flex-1 p-3 rounded-xl bg-white border border-slate-200 outline-none font-medium" value={editingSubject.date} onChange={e => setEditingSubject({...editingSubject, date: e.target.value})} />}
                    <input type="time" className="w-24 p-3 rounded-xl bg-white border border-slate-200 outline-none font-medium text-center" value={editingSubject.time} onChange={e => setEditingSubject({...editingSubject, time: e.target.value})} />
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button onClick={() => setEditingSubject(null)} className="w-1/3 py-4 bg-slate-100 rounded-xl font-bold text-slate-600 hover:bg-slate-200">取消</button>
                  <button onClick={() => { 
                    if(editingSubject.name){ 
                      setTutors(tutors.map(t => {
                        if(t.id === editingSubject.tutorId) {
                          if (editingSubject.id) {
                             return { ...t, subjects: t.subjects.map(s => s.id === editingSubject.id ? editingSubject : s) };
                          } else {
                             return { ...t, subjects: [...(t.subjects||[]), { ...editingSubject, id: 's_'+Date.now() }] };
                          }
                        }
                        return t;
                      }));
                      setEditingSubject(null); 
                    }
                  }} className="flex-1 py-4 bg-blue-500 text-white rounded-xl font-bold shadow-md hover:bg-blue-600">保存</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </>
    );
  };

  return (
    <div className="min-h-screen relative font-sans text-slate-800 selection:bg-blue-200">
      <style>{`
        body { background-color: #f1f5f9; }
        .modern-gradient-bg {
          position: fixed; inset: 0; z-index: -2;
          background: linear-gradient(135deg, #e0f2fe 0%, #f0f9ff 50%, #dbeafe 100%);
        }
        .modern-blob {
          position: fixed; filter: blur(60px); opacity: 0.6; z-index: -1; animation: slowFloat 20s ease-in-out infinite alternate;
        }
        .blob-1 { top: -10%; left: -10%; width: 50vw; height: 50vw; background: #bfdbfe; }
        .blob-2 { bottom: -10%; right: -10%; width: 60vw; height: 60vw; background: #93c5fd; animation-delay: -10s; }
        
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        
        @keyframes slideUp { from { opacity: 0; transform: translateY(40px); } to { opacity: 1; transform: translateY(0); } }
        .animate-slide-up { animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .animate-fade-in { animation: fadeIn 0.4s ease-out forwards; }
        
        @keyframes slowFloat { 0% { transform: translate(0, 0) scale(1); } 100% { transform: translate(5%, 10%) scale(1.1); } }
      `}</style>
      
      {/* 现代柔和背景 */}
      <div className="modern-gradient-bg"></div>
      <div className="modern-blob blob-1"></div>
      <div className="modern-blob blob-2"></div>
      
      <div className="max-w-md md:max-w-xl mx-auto p-4 pt-6">
        
        {/* 🚀 现代顶部胶囊导航 */}
        <nav className="sticky top-2 z-40 bg-white/70 backdrop-blur-xl p-1.5 rounded-full shadow-sm border border-white mb-6">
          <div className="flex overflow-x-auto no-scrollbar gap-1 relative">
            {[
              { id: 'dashboard', icon: Home, label: '主页' },
              { id: 'records', icon: FileText, label: '打卡' },
              { id: 'calendar', icon: CalendarIcon, label: '日历' },
              { id: 'kids', icon: Users, label: '孩子' },
              { id: 'tutors', icon: BookOpen, label: '补习' },
              { id: 'payments', icon: CreditCard, label: '账单' },
            ].map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex-shrink-0 flex items-center justify-center py-2.5 px-4 rounded-full transition-all duration-300 ${activeTab === tab.id ? 'bg-white text-blue-600 shadow-[0_2px_10px_rgba(0,0,0,0.05)] font-bold' : 'text-slate-500 font-medium hover:text-slate-800 hover:bg-white/50'}`}>
                <tab.icon size={18} className="mr-1.5" strokeWidth={activeTab === tab.id ? 2.5 : 2} />
                <span className="text-sm">{tab.label}</span>
              </button>
            ))}
          </div>
        </nav>

        {activeTab === 'dashboard' && renderDashboard()}
        {activeTab === 'records' && renderRecords()}
        {activeTab === 'calendar' && renderCalendar()}
        {activeTab === 'kids' && renderKids()}
        {activeTab === 'tutors' && renderTutors()}
        {activeTab === 'payments' && renderPayments()}
      </div>

      {attendanceModal && (
        <AttendanceModalComponent key={`${attendanceModal.dateStr}_${attendanceModal.subject.id}`} modalData={attendanceModal} onClose={() => setAttendanceModal(null)} onSave={(dateStr, subjectId, recordData) => { 
          setAttendance(prev => {
            const newState = { ...prev };
            newState[`${dateStr}_${subjectId}`] = recordData;
            return newState;
          }); 
          setAttendanceModal(null); 
        }} />
      )}

      {renderEditModals()}
      {renderPaymentModal()}
      {renderHistoryModal()}
      {renderReceiptView()}
    </div>
  );
};

// =========================================================
// 安全防崩溃包裹层 
// =========================================================
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
          <div className="bg-white p-8 rounded-3xl shadow-xl max-w-sm w-full text-center">
            <AlertCircle className="text-rose-500 w-20 h-20 mx-auto mb-6" />
            <h1 className="text-2xl font-bold text-slate-800 mb-3">系统正在重置缓存</h1>
            <p className="text-slate-500 mb-8 font-medium">为了保证新版本正常运行，请点击下方按钮完成更新。</p>
            <button
              onClick={() => { localStorage.clear(); sessionStorage.clear(); window.location.reload(true); }}
              className="w-full bg-slate-800 text-white py-4 rounded-xl font-bold text-lg shadow-lg active:scale-95 transition-transform"
            >
              刷新进入新版本
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function AppWrapper() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
