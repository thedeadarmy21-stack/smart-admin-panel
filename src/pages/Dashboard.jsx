import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const [stats, setStats] = useState({ totalStudents: 0, presentToday: 0, absentToday: 0 });
  const [teacherStats, setTeacherStats] = useState({ totalTeachers: 0, presentTeachers: 0 });
  const [classStats, setClassStats] = useState([]);
  const [lowAttendance, setLowAttendance] = useState([]);
  const [absentStudents, setAbsentStudents] = useState([]);
  const [weeklyData, setWeeklyData] = useState([]);
  const [selectedClassFilter, setSelectedClassFilter] = useState(''); 
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  
  const [activeTab, setActiveTab] = useState('admin');
  const [teachersList, setTeachersList] = useState([]);
  const [profileData, setProfileData] = useState({ newUsername: '', currentPassword: '', newPassword: '' });
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [teacherUpdateData, setTeacherUpdateData] = useState({ newUsername: '', newPassword: '' });
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [updating, setUpdating] = useState(false);
  
  const token = localStorage.getItem('adminToken');
  const adminData = JSON.parse(localStorage.getItem('adminData') || '{}');
  const schoolName = adminData.schoolName || 'Smart School';

  const fetchData = async () => {
    try {
      const [statsRes, classRes, lowRes, teacherStatsRes, teachersRes, absentRes, weeklyRes] = await Promise.all([
        axios.get('https://smart-attendance-backend-one.vercel.app/api/attendance/dashboard-stats', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('https://smart-attendance-backend-one.vercel.app/api/attendance/class-stats', { headers: { Authorization: `Bearer ${token}` } }),
        selectedClassFilter 
          ? axios.get(`https://smart-attendance-backend-one.vercel.app/api/attendance/low-attendance?className=${selectedClassFilter}`, { headers: { Authorization: `Bearer ${token}` } })
          : Promise.resolve({ data: { data: [] } }),
        axios.get('https://smart-attendance-backend-one.vercel.app/api/teacher-attendance/stats', { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: { totalTeachers: 0, presentTeachers: 0 } })),
        axios.get('https://smart-attendance-backend-one.vercel.app/api/auth/all-teachers', { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: { teachers: [] } })),
        axios.get('https://smart-attendance-backend-one.vercel.app/api/attendance/today-absent', { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: { data: [] } })),
        axios.get('https://smart-attendance-backend-one.vercel.app/api/attendance/weekly-stats', { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: { data: [] } }))
      ]);
      setStats(statsRes.data);
      setClassStats(classRes.data.data);
      setLowAttendance(lowRes.data.data);
      setTeacherStats(teacherStatsRes.data);
      setAbsentStudents(absentRes.data.data || []);
      setWeeklyData(weeklyRes.data.data || []);
      
      const onlyTeachers = teachersRes.data.teachers.filter(t => t.role === 'teacher');
      setTeachersList(onlyTeachers);

    } catch (error) {
      console.error('Error fetching data', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token, selectedClassFilter]);

  const handleUpdateAdmin = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    setUpdating(true);
    
    try {
      const res = await axios.put('https://smart-attendance-backend-one.vercel.app/api/auth/update-profile', profileData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      localStorage.setItem('adminData', JSON.stringify(res.data.teacher));
      setMsg({ type: 'success', text: 'Admin profile updated successfully!' });
      
      setTimeout(() => { 
        setShowModal(false); 
        window.location.reload(); 
      }, 1500);
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Failed to update admin profile' });
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateTeacher = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    if (!selectedTeacherId) {
      return setMsg({ type: 'error', text: 'Please select a teacher first.' });
    }
    setUpdating(true);
    
    try {
      const res = await axios.put(`https://smart-attendance-backend-one.vercel.app/api/auth/update-teacher/${selectedTeacherId}`, teacherUpdateData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setMsg({ type: 'success', text: res.data.message });
      setTeacherUpdateData({ newUsername: '', newPassword: '' });
      fetchData();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Failed to update teacher profile' });
    } finally {
      setUpdating(false);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setMsg({ type: '', text: '' });
    setProfileData({ newUsername: '', currentPassword: '', newPassword: '' });
    setTeacherUpdateData({ newUsername: '', newPassword: '' });
    setSelectedTeacherId('');
  };

  const maxWeeklyCount = Math.max(...weeklyData.map(d => d.count), 10);

  return (
    <div style={{ backgroundColor: 'transparent' }} className="space-y-4 md:space-y-8 animate-pop relative">
      
      {/* WELCOME BANNER */}
      <div className="bg-gradient-to-r from-[#3a0505] via-[#7a0a0a] to-[#b91c1c] p-5 md:p-8 rounded-2xl md:rounded-3xl shadow-lg text-white relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border border-red-500/30">
        <div className="relative z-10 w-full md:w-auto">
          <h3 className="text-xl md:text-3xl font-black mb-2 md:mb-3 tracking-tight text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">
            Welcome back, {adminData.name || 'Principal'}!
          </h3>
          <p className="text-red-50 text-sm md:text-base max-w-2xl leading-relaxed drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)]">
            Manage school with confidence. <span className="font-bold text-white underline decoration-red-400 underline-offset-4">{schoolName}</span>.
          </p>
        </div>
        <button onClick={() => setShowModal(true)} className="w-full md:w-auto justify-center bg-white/10 hover:bg-white/20 transition-all px-4 py-2.5 md:px-6 md:py-3 rounded-xl text-xs md:text-sm font-bold backdrop-blur-md border border-white/20 z-10 whitespace-nowrap flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
          Security
        </button>
      </div>

      {/* SECURITY MODAL (Guaranteed Blur with Inline Style) */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* 🚀 Blurred Dark Overlay with Inline Style */}
          <div 
            style={{ 
              position: 'fixed', 
              inset: 0, 
              backgroundColor: 'rgba(0, 0, 0, 0.7)', 
              backdropFilter: 'blur(10px)', 
              WebkitBackdropFilter: 'blur(10px)',
              zIndex: 40
            }} 
            onClick={closeModal}
          ></div>
          
          <div className="relative bg-white dark:bg-[#121212] rounded-3xl shadow-2xl w-full max-w-md border border-slate-200 dark:border-red-900/30 overflow-hidden max-h-[90vh] overflow-y-auto z-50 animate-pop">
            
            <div className="p-5 md:p-6 bg-slate-50 dark:bg-[#0a0a0a] border-b border-slate-200 dark:border-red-900/30 flex items-center gap-3">
              <div className="h-10 w-10 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center text-red-600 dark:text-red-500">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
              </div>
              <div>
                <h3 className="text-lg md:text-xl font-bold text-slate-800 dark:text-white">Security</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Manage credentials</p>
              </div>
            </div>

            <div className="flex border-b border-slate-200 dark:border-red-900/30">
              <button 
                onClick={() => { setActiveTab('admin'); setMsg({type:'',text:''}); }}
                className={`flex-1 py-3 text-xs md:text-sm font-bold transition-colors ${activeTab === 'admin' ? 'text-red-600 border-b-2 border-red-600 dark:text-red-500 dark:border-red-500' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
              >
                My Account
              </button>
              <button 
                onClick={() => { setActiveTab('teacher'); setMsg({type:'',text:''}); }}
                className={`flex-1 py-3 text-xs md:text-sm font-bold transition-colors ${activeTab === 'teacher' ? 'text-red-600 border-b-2 border-red-600 dark:text-red-500 dark:border-red-500' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
              >
                Manage Teacher
              </button>
            </div>

            <div className="p-5 md:p-6">
              {msg.text && (
                <div className={`p-3 rounded-xl mb-4 text-xs md:text-sm font-bold flex items-center gap-2 ${msg.type === 'success' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400'}`}>
                  {msg.text}
                </div>
              )}

              {activeTab === 'admin' && (
                <form onSubmit={handleUpdateAdmin} className="space-y-4 animate-fadeIn">
                  <div>
                    <label className="block text-xs md:text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Current Password <span className="text-red-500">*</span></label>
                    <input type="password" value={profileData.currentPassword} onChange={(e) => setProfileData({...profileData, currentPassword: e.target.value})} className="w-full px-3 py-2.5 md:px-4 md:py-3 bg-slate-50 dark:bg-[#0a0a0a] border border-slate-200 dark:border-red-900/30 rounded-xl focus:ring-2 focus:ring-red-500 text-slate-800 dark:text-white text-sm" required placeholder="Enter current password" />
                  </div>
                  
                  <div className="h-px bg-slate-200 dark:bg-red-900/30 my-2"></div>
                  
                  <div>
                    <label className="block text-xs md:text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">New Username</label>
                    <input type="text" value={profileData.newUsername} onChange={(e) => setProfileData({...profileData, newUsername: e.target.value})} className="w-full px-3 py-2.5 md:px-4 md:py-3 bg-slate-50 dark:bg-[#0a0a0a] border border-slate-200 dark:border-red-900/30 rounded-xl focus:ring-2 focus:ring-red-500 text-slate-800 dark:text-white text-sm" placeholder="Leave blank to keep current" />
                  </div>
                  
                  <div>
                    <label className="block text-xs md:text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">New Password</label>
                    <input type="password" value={profileData.newPassword} onChange={(e) => setProfileData({...profileData, newPassword: e.target.value})} className="w-full px-3 py-2.5 md:px-4 md:py-3 bg-slate-50 dark:bg-[#0a0a0a] border border-slate-200 dark:border-red-900/30 rounded-xl focus:ring-2 focus:ring-red-500 text-slate-800 dark:text-white text-sm" placeholder="Leave blank to keep current" />
                  </div>
                  
                  <div className="flex gap-2 pt-2">
                    <button type="button" onClick={closeModal} className="flex-1 bg-slate-100 dark:bg-[#1a1a1a] text-slate-700 dark:text-white font-bold py-2.5 md:py-3 rounded-xl hover:bg-slate-200 transition text-xs md:text-sm">Cancel</button>
                    <button type="submit" disabled={updating} className="flex-1 bg-gradient-to-r from-red-700 to-red-900 text-white font-bold py-2.5 md:py-3 rounded-xl hover:from-red-600 hover:to-red-800 transition flex justify-center items-center text-xs md:text-sm">
                      {updating ? 'Updating...' : 'Update'}
                    </button>
                  </div>
                </form>
              )}

              {activeTab === 'teacher' && (
                <form onSubmit={handleUpdateTeacher} className="space-y-4 animate-fadeIn">
                  <div>
                    <label className="block text-xs md:text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Select Teacher <span className="text-red-500">*</span></label>
                    <select 
                      value={selectedTeacherId} 
                      onChange={(e) => setSelectedTeacherId(e.target.value)} 
                      className="w-full px-3 py-2.5 md:px-4 md:py-3 bg-slate-50 dark:bg-[#0a0a0a] border border-slate-200 dark:border-red-900/30 rounded-xl focus:ring-2 focus:ring-red-500 text-slate-800 dark:text-white cursor-pointer text-sm"
                      required
                    >
                      <option value="">-- Select a Teacher --</option>
                      {teachersList.map((teacher) => (
                        <option key={teacher._id} value={teacher._id}>{teacher.name} ({teacher.username})</option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="h-px bg-slate-200 dark:bg-red-900/30 my-2"></div>
                  
                  <div>
                    <label className="block text-xs md:text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">New Username</label>
                    <input type="text" value={teacherUpdateData.newUsername} onChange={(e) => setTeacherUpdateData({...teacherUpdateData, newUsername: e.target.value})} className="w-full px-3 py-2.5 md:px-4 md:py-3 bg-slate-50 dark:bg-[#0a0a0a] border border-slate-200 dark:border-red-900/30 rounded-xl focus:ring-2 focus:ring-red-500 text-slate-800 dark:text-white text-sm" placeholder="Leave blank to keep current" />
                  </div>
                  
                  <div>
                    <label className="block text-xs md:text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">New Password</label>
                    <input type="password" value={teacherUpdateData.newPassword} onChange={(e) => setTeacherUpdateData({...teacherUpdateData, newPassword: e.target.value})} className="w-full px-3 py-2.5 md:px-4 md:py-3 bg-slate-50 dark:bg-[#0a0a0a] border border-slate-200 dark:border-red-900/30 rounded-xl focus:ring-2 focus:ring-red-500 text-slate-800 dark:text-white text-sm" placeholder="Leave blank to keep current" />
                  </div>
                  
                  <div className="flex gap-2 pt-2">
                    <button type="button" onClick={closeModal} className="flex-1 bg-slate-100 dark:bg-[#1a1a1a] text-slate-700 dark:text-white font-bold py-2.5 md:py-3 rounded-xl hover:bg-slate-200 transition text-xs md:text-sm">Cancel</button>
                    <button type="submit" disabled={updating} className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold py-2.5 md:py-3 rounded-xl hover:from-emerald-700 hover:to-teal-700 transition flex justify-center items-center text-xs md:text-sm">
                      {updating ? 'Updating...' : 'Update'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* LIVE STATS CARDS (Mobile: 2 cols, Desktop: 5 cols) */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 md:gap-4">
        <div className="bg-white dark:bg-[#121212] p-3 md:p-5 rounded-2xl md:rounded-3xl shadow-sm border border-slate-200 dark:border-red-900/20 flex flex-col md:flex-row items-start md:items-center md:space-x-4 space-y-1 md:space-y-0 transition-all duration-300">
          <div className="p-2 md:p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-500 rounded-lg md:rounded-xl">
            <svg className="w-4 h-4 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400 text-[9px] md:text-xs font-bold uppercase tracking-wider mb-0.5">Students</p>
            <p className="text-base md:text-2xl font-extrabold text-slate-800 dark:text-white">{loading ? '-' : stats.totalStudents}</p>
          </div>
        </div>

        <div className="bg-white dark:bg-[#121212] p-3 md:p-5 rounded-2xl md:rounded-3xl shadow-sm border border-slate-200 dark:border-red-900/20 flex flex-col md:flex-row items-start md:items-center md:space-x-4 space-y-1 md:space-y-0 transition-all duration-300">
          <div className="p-2 md:p-3 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-500 rounded-lg md:rounded-xl">
            <svg className="w-4 h-4 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400 text-[9px] md:text-xs font-bold uppercase tracking-wider mb-0.5">Present</p>
            <p className="text-base md:text-2xl font-extrabold text-emerald-600 dark:text-emerald-500">{loading ? '-' : stats.presentToday}</p>
          </div>
        </div>

        <Link to="/reports" className="bg-white dark:bg-[#121212] p-3 md:p-5 rounded-2xl md:rounded-3xl shadow-sm border border-slate-200 dark:border-red-900/20 flex flex-col md:flex-row items-start md:items-center md:space-x-4 space-y-1 md:space-y-0 transition-all duration-300">
          <div className="p-2 md:p-3 bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-500 rounded-lg md:rounded-xl">
            <svg className="w-4 h-4 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400 text-[9px] md:text-xs font-bold uppercase tracking-wider mb-0.5">Absent</p>
            <p className="text-base md:text-2xl font-extrabold text-amber-600 dark:text-amber-500">{loading ? '-' : absentStudents.length}</p>
          </div>
        </Link>

        <Link to="/teachers-attendance" className="bg-white dark:bg-[#121212] p-3 md:p-5 rounded-2xl md:rounded-3xl shadow-sm border border-slate-200 dark:border-red-900/20 flex flex-col md:flex-row items-start md:items-center md:space-x-4 space-y-1 md:space-y-0 transition-all duration-300">
          <div className="p-2 md:p-3 bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-500 rounded-lg md:rounded-xl">
            <svg className="w-4 h-4 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400 text-[9px] md:text-xs font-bold uppercase tracking-wider mb-0.5">Teachers</p>
            <p className="text-base md:text-2xl font-extrabold text-slate-800 dark:text-white">{loading ? '-' : teacherStats.totalTeachers}</p>
          </div>
        </Link>

        <Link to="/teachers-attendance" className="bg-white dark:bg-[#121212] p-3 md:p-5 rounded-2xl md:rounded-3xl shadow-sm border border-slate-200 dark:border-red-900/20 flex flex-col md:flex-row items-start md:items-center md:space-x-4 space-y-1 md:space-y-0 transition-all duration-300">
          <div className="p-2 md:p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-500 rounded-lg md:rounded-xl">
            <svg className="w-4 h-4 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400 text-[9px] md:text-xs font-bold uppercase tracking-wider mb-0.5">T. Present</p>
            <p className="text-base md:text-2xl font-extrabold text-red-600 dark:text-red-500">{loading ? '-' : teacherStats.presentTeachers}</p>
          </div>
        </Link>
      </div>

      {/* GRAPH & CLASS-WISE OVERVIEW */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        
        {/* WEEKLY GRAPH (Mobile scroll fixed) */}
        <div className="bg-white dark:bg-[#121212] p-4 md:p-6 rounded-2xl md:rounded-3xl shadow-sm border border-slate-200 dark:border-red-900/20 transition-colors">
          <div className="flex justify-between items-center mb-4 md:mb-6">
            <h4 className="font-bold text-sm md:text-lg text-slate-800 dark:text-white">Weekly Attendance</h4>
            <span className="text-[9px] md:text-xs font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-[#0a0a0a] px-2 py-1 rounded-lg border border-slate-200 dark:border-red-900/20">Last 7 Days</span>
          </div>
          
          <div className="flex items-end justify-between h-32 md:h-56 gap-1 md:gap-4">
            {weeklyData.length === 0 ? (
              <p className="text-slate-500 text-xs w-full text-center">No data available.</p>
            ) : (
              weeklyData.map((day, idx) => (
                <div key={idx} className="flex flex-col items-center flex-1 group h-full justify-end">
                  <div className="w-full relative flex justify-center">
                    <div 
                      className="w-full max-w-[24px] md:max-w-[48px] bg-gradient-to-t from-red-900 to-red-600 rounded-t-sm md:rounded-t-md hover:from-red-800 hover:to-red-500 transition-all duration-500"
                      style={{ height: `${Math.max((day.count / maxWeeklyCount) * (window.innerWidth < 768 ? 80 : 160), 6)}px` }}
                    ></div>
                  </div>
                  <span className="text-[9px] md:text-xs text-slate-500 dark:text-slate-400 mt-2 md:mt-3 font-bold">{day.dayName}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* CLASS-WISE OVERVIEW */}
        <div className="bg-white dark:bg-[#121212] p-4 md:p-6 rounded-2xl md:rounded-3xl shadow-sm border border-slate-200 dark:border-red-900/20 transition-colors">
          <h4 className="font-bold text-sm md:text-lg text-slate-800 dark:text-white mb-3 md:mb-4">Class Overview</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-3 max-h-40 md:max-h-48 overflow-y-auto pr-1 custom-scrollbar">
            {classStats.length === 0 ? (
              <p className="text-slate-500 text-xs col-span-full">No data available.</p>
            ) : (
              classStats.map((cls, idx) => (
                <div key={idx} className="flex items-center justify-between p-2 md:p-3 bg-slate-50 dark:bg-[#0a0a0a] rounded-xl border border-slate-100 dark:border-red-900/20">
                  <span className="font-bold text-slate-700 dark:text-slate-300 text-xs md:text-sm truncate max-w-[80px] md:max-w-none">Class {cls.className}</span>
                  <div className="flex gap-2 md:gap-3 text-[10px] md:text-xs font-bold">
                    <span className="text-emerald-500 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> {cls.present}</span>
                    <span className="text-red-500 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-red-500"></span> {cls.absent}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* LOW ATTENDANCE ALERT (Mobile Optimized) */}
      <div className="bg-white dark:bg-[#121212] p-4 md:p-6 rounded-2xl md:rounded-3xl shadow-sm border border-red-200 dark:border-red-900/30 transition-colors">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 md:gap-4 mb-4 md:mb-6">
          
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-lg md:text-2xl">⚠️</span>
            <h4 className="font-bold text-xs md:text-lg text-red-600 dark:text-red-500">
              LOW ATTENDANCE ALERT
            </h4>
            {selectedClassFilter && lowAttendance.length > 0 && (
              <span className="bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 px-2 py-0.5 rounded-full text-[10px] font-bold border border-red-200 dark:border-red-800">
                Total: {lowAttendance.length}
              </span>
            )}
          </div>
          
          <div className="w-full md:w-64">
            <select
              value={selectedClassFilter}
              onChange={(e) => setSelectedClassFilter(e.target.value)}
              className="w-full px-3 py-2 md:px-4 md:py-3 bg-slate-50 dark:bg-[#0a0a0a] border border-red-200 dark:border-red-900/30 text-slate-800 dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 font-bold text-xs md:text-sm cursor-pointer shadow-sm appearance-none"
              style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%23ef4444'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 0.75rem center', backgroundSize: '1.2em' }}
            >
              <option value="">-- Select Class --</option>
              <option value="all">All Classes</option>
              {classStats.map((cls, idx) => (
                <option key={idx} value={cls.className}>Class {cls.className}</option>
              ))}
            </select>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 md:gap-4">
          {!selectedClassFilter ? (
            <p className="text-slate-500 text-xs md:text-sm col-span-full text-center py-4 md:py-8">
              Please select a class to view students.
            </p>
          ) : lowAttendance.length === 0 ? (
            <div className="col-span-full flex flex-col items-center justify-center py-6 md:py-8 bg-emerald-50 dark:bg-emerald-900/10 rounded-2xl border border-emerald-100 dark:border-emerald-900/30">
              <span className="text-2xl md:text-3xl mb-2">sarkar</span>
              <p className="text-emerald-700 dark:text-emerald-400 text-xs md:text-base font-bold text-center px-4">
                Excellent! No students found with low attendance.
              </p>
            </div>
          ) : (
            lowAttendance.map((student) => {
              const isCritical = student.status === 'Critical';
              const bgClass = isCritical ? 'bg-red-50 dark:bg-red-900/10' : 'bg-yellow-50 dark:bg-yellow-900/10';
              const borderClass = isCritical ? 'border-red-100 dark:border-red-900/30' : 'border-yellow-200 dark:border-yellow-900/30';
              const badgeClass = isCritical ? 'bg-red-700' : 'bg-yellow-600';

              return (
                <Link to={`/student/${student._id}`} key={student._id} className={`flex items-center justify-between p-2 md:p-3 ${bgClass} rounded-xl border ${borderClass} hover:shadow-md transition`}>
                  <div className="overflow-hidden pr-2">
                    <p className="font-bold text-slate-800 dark:text-white text-xs md:text-sm truncate">{student.name}</p>
                    <p className="text-[10px] md:text-xs text-slate-500 dark:text-slate-400 truncate">Roll: {student.rollNumber}</p>
                  </div>
                  <div className={`${badgeClass} text-white text-[9px] md:text-xs font-bold px-1.5 py-1 md:px-2 rounded-lg flex-shrink-0 flex flex-col items-center`}>
                    <span>{student.percentage}%</span>
                    <span className="text-[7px] md:text-[8px] uppercase tracking-wider opacity-90">{student.status}</span>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;