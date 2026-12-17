import React, { useState, useEffect } from 'react';
import { 
  School, LayoutDashboard, Users, GraduationCap, Settings, 
  HelpCircle, Menu, X, Globe, Calendar, LogOut, CheckCircle,
  RefreshCw, CheckSquare, Award, ArrowLeft, Percent, ChevronDown, ChevronRight, FileText
} from 'lucide-react';
import { getSystemState, saveSystemState, SystemState } from './data/mockData';
import { SchoolInfo, Teacher, Classroom, Student, StudentScore, StudentAttendance, TeacherAttendance, HomeTeacherTask, PreStartConfig } from './types';

// Importing child views
import Dashboard from './components/Dashboard';
import SchoolSettings from './components/SchoolSettings';
import TeacherManagement from './components/TeacherManagement';
import StudentManagement from './components/StudentManagement';
import ClassroomDetails from './components/ClassroomDetails';
import GradingSettings from './components/GradingSettings';
import SchoolReports from './components/SchoolReports';

// Academic years generation helper
function toKhmerDigits(num: number | string): string {
  const khmerDigits = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
  return num.toString().split('').map(digit => {
    const d = parseInt(digit, 10);
    return isNaN(d) ? digit : khmerDigits[d];
  }).join('');
}

function toArabicClassnameWithPrefix(name: string): string {
  if (!name) return '';
  const prefix = name.startsWith('ថ្នាក់ទី') ? 'ថ្នាក់ទី ' : name.startsWith('ថ្នាក់') ? 'ថ្នាក់ ' : '';
  const clean = name.replace(/^(ថ្នាក់ទី|ថ្នាក់)\s*/g, '').trim();
  const khmerToArabic: { [key: string]: string } = {
    '០': '0', '១': '1', '២': '2', '៣': '3', '៤': '4',
    '៥': '5', '៦': '6', '៧': '7', '៨': '8', '៩': '9'
  };
  let replaced = '';
  for (let i = 0; i < clean.length; i++) {
    const char = clean[i];
    if (khmerToArabic[char] !== undefined) {
      replaced += khmerToArabic[char];
    } else {
      replaced += char;
    }
  }
  return prefix + replaced
    .replace(/អា/gi, 'A')
    .replace(/ប៊ី/gi, 'B')
    .replace(/ស៊ី/gi, 'C')
    .replace(/ឌី/gi, 'D')
    .replace(/អេ/gi, 'A')
    .replace(/បេ/gi, 'B')
    .replace(/សេ/gi, 'C')
    .replace(/ដេ/gi, 'D')
    .replace(/\s+/g, '');
}

const ACADEMIC_YEARS_LIST = (() => {
  const list = [];
  for (let yr = 2026; yr <= 2049; yr++) {
    const nextYr = yr + 1;
    const yearStr = `${yr}-${nextYr}`;
    const label = `${toKhmerDigits(yr)}-${toKhmerDigits(nextYr)}`;
    list.push({ val: yearStr, label });
  }
  return list;
})();

export default function App() {
  // Global App State
  const [state, setState] = useState<SystemState>(() => getSystemState());

  // Deep route drill-down state (e.g. entering a class's scorecard)
  const [selectedClassroomId, setSelectedClassroomId] = useState<string | null>(null);

  // Active tab within the selected classroom detail view
  const [classroomActiveTab, setClassroomActiveTab] = useState<'config' | 'register' | 'tasks' | 'scores' | 'results' | 'attendance'>('register');
  const [tasksSubTab, setTasksSubTab] = useState<'cleaning' | 'desk_labels' | 'inventory' | 'attendance_sheet'>('cleaning');
  const [isTasksMenuOpen, setIsTasksMenuOpen] = useState<boolean>(false);
  const [scoreSubTab, setScoreSubTab] = useState<'monthly' | 'semester' | 'annual'>('monthly');
  const [isScoresMenuOpen, setIsScoresMenuOpen] = useState<boolean>(false);
  const [resultsSubTab, setResultsSubTab] = useState<'ranking' | 'honor' | 'study_info' | 'report_card' | 'sikha_karik' | 'subject_stats'>('ranking');
  const [isResultsMenuOpen, setIsResultsMenuOpen] = useState<boolean>(false);
  const [attendanceSubTab, setAttendanceSubTab] = useState<'monthly' | 'semester' | 'annual'>('monthly');
  const [isAttendanceMenuOpen, setIsAttendanceMenuOpen] = useState<boolean>(false);

  // General tab navigation
  const [activeTab, setActiveTab] = useState<string>('dashboard');

  // Subtab navigation for teachers (embedded submenu)
  const [activeTeacherSubTab, setActiveTeacherSubTab] = useState<'list' | 'roles' | 'attendance'>('list');

  // Subtab navigation for students (embedded submenu)
  const [activeStudentSubTab, setActiveStudentSubTab] = useState<'classes_list' | 'classes' | 'students' | 'coefficients' | 'months'>('classes_list');

  // Selected Academic Year state
  const [selectedAcademicYear, setSelectedAcademicYear] = useState<string>('2026-2027');
  const [isAcademicYearOpen, setIsAcademicYearOpen] = useState(false);

  // Collapsible sidebar visibility state (for both desktop and mobile viewports)
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Sync state changes with robust LocalStorage
  useEffect(() => {
    saveSystemState(state);
  }, [state]);

  const handleUpdateSchoolInfo = (info: SchoolInfo) => {
    setState(prev => ({ ...prev, schoolInfo: info }));
  };

  const handleUpdateTeachers = (list: Teacher[]) => {
    const updatedClassrooms = state.classrooms.map(c => {
      const chargeTeacher = list.find(t => t.classCharge === c.name);
      const newHTName = chargeTeacher ? chargeTeacher.name : 'មិនទាន់កំណត់';
      if (c.preStartConfig && c.preStartConfig.homeTeacherName !== newHTName) {
        return {
          ...c,
          preStartConfig: {
            ...c.preStartConfig,
            homeTeacherName: newHTName
          }
        };
      }
      if (!c.preStartConfig && chargeTeacher) {
        return {
          ...c,
          preStartConfig: {
            classroomId: c.id,
            homeTeacherName: newHTName,
            academicYear: '២០២៥-២០២៦',
            semester1Months: ['វិច្ឆិកា', 'ធ្នូ', 'មករា', 'កុម្ភៈ', 'មីនា'],
            semester2Months: ['មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា'],
            activeMonthsForAverage: ['វិច្ឆិកា', 'ធ្នូ'],
            subjects: []
          }
        };
      }
      return c;
    });

    setState(prev => ({ 
      ...prev, 
      teachers: list,
      classrooms: updatedClassrooms
    }));
  };

  const handleUpdateClassrooms = (list: Classroom[]) => {
    setState(prev => ({ ...prev, classrooms: list }));
  };

  const handleUpdateStudents = (list: Student[]) => {
    setState(prev => ({ ...prev, students: list }));
  };

  const handleUpdateScores = (list: StudentScore[]) => {
    setState(prev => ({ ...prev, studentScores: list }));
  };

  const handleUpdateStudentAttendance = (list: StudentAttendance[]) => {
    setState(prev => ({ ...prev, studentAttendance: list }));
  };

  const handleUpdateTeacherAttendance = (list: TeacherAttendance[]) => {
    setState(prev => ({ ...prev, teacherAttendance: list }));
  };

  const handleUpdateHTTasks = (list: HomeTeacherTask[]) => {
    setState(prev => ({ ...prev, htTasks: list }));
  };

  const handleUpdatePreStartConfig = (classId: string, config: PreStartConfig) => {
    const targetClass = state.classrooms.find(c => c.id === classId);
    const className = targetClass ? targetClass.name : '';
    
    const updatedTeachers = state.teachers.map(t => {
      if (t.classCharge === className && t.name !== config.homeTeacherName) {
        return { ...t, classCharge: '' };
      }
      if (t.name === config.homeTeacherName && config.homeTeacherName !== 'មិនទាន់កំណត់') {
        return { ...t, classCharge: className };
      }
      return t;
    });

    const updatedClasses = state.classrooms.map(c => 
      c.id === classId ? { ...c, preStartConfig: config } : c
    );

    setState(prev => ({ 
      ...prev, 
      classrooms: updatedClasses,
      teachers: updatedTeachers
    }));
  };

  const handleNavigate = (tab: string, activeId?: string) => {
    setActiveTab(tab);
    if (activeId) {
      if (tab === 'teachers') {
        setActiveTeacherSubTab(activeId as any);
        setSelectedClassroomId(null);
      } else if (tab === 'students') {
        setActiveStudentSubTab(activeId as any);
        setSelectedClassroomId(null);
      } else {
        setSelectedClassroomId(activeId);
      }
    } else {
      setSelectedClassroomId(null);
      if (tab === 'teachers') {
        setActiveTeacherSubTab('list');
      } else if (tab === 'students') {
        setActiveStudentSubTab('students');
      }
    }
    // Close sidebar on mobile devices (width < 768px matches Tailwind md:)
    if (window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  };

  // Find active classroom details
  const activeClassroomFull = state.classrooms.find(c => c.id === selectedClassroomId);

  // Pre-load layout print configs
  const appNameKh = "ប្រព័ន្ធគ្រប់គ្រងទិន្នន័យសិស្សមធ្យមសិក្សា";

  return (
    <div 
      id="secondary-school-management-root" 
      className={`${(activeTab === 'teachers' || activeTab === 'students') ? 'h-screen overflow-hidden' : 'min-h-screen'} bg-slate-50 flex text-slate-800`}
    >
      
      {/* Mobile background backdrop overlay to close sidebar easily on tap */}
      {isSidebarOpen && (
        <div 
          onClick={() => setIsSidebarOpen(false)}
          className="print:hidden fixed inset-0 bg-slate-950/40 backdrop-blur-xs z-35 md:hidden"
        />
      )}

      {/* 2. UPPER BANNER HEADER (Hidden on Print layout, stretching completely across the screen width) */}
      <header className="print:hidden fixed top-0 left-0 right-0 z-50 h-[76px] sm:h-12 bg-[#2e806d] border-b border-[#246657] text-white shadow-xs flex flex-col sm:flex-row sm:items-center justify-between px-4 sm:px-6 py-0.5 sm:py-0">
        <div className="flex items-center justify-start gap-1 w-full sm:w-auto h-10 sm:h-12">
          {/* Universal hamburger menu toggle for showing and hiding sidebar on both desktop & mobile */}
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-1 hover:bg-white/15 text-white/90 hover:text-white rounded-xl cursor-pointer flex items-center justify-center transition-colors"
            title="បង្ហាញ/លាក់ម៉ឺនុយខាងឆ្វេង"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            onClick={() => window.location.reload()}
            className="p-1 hover:bg-white/15 text-white/90 hover:text-white rounded-xl cursor-pointer flex items-center justify-center transition-colors"
            title="ផ្ទុកឡើងវិញ (Refresh)"
            type="button"
          >
            <RefreshCw className="w-4 h-4 animate-hover-spin" />
          </button>

          {/* Title changes dynamically based on screen width */}
          <span className="text-[15px] xs:text-[17px] sm:text-[19px] font-serif text-white font-bold lg:hidden whitespace-nowrap pl-0.5">
            ប្រព័ន្ធគ្រប់គ្រងទិន្នន័យសិស្ស
          </span>
          <span className="text-[19px] md:text-[20px] font-serif text-white font-bold lg:inline hidden whitespace-nowrap pl-0.5">
            ប្រព័ន្ធគ្រប់គ្រងទិន្នន័យសិស្សមធ្យមសិក្សា
          </span>
        </div>

        <div className="flex items-center justify-center sm:justify-end w-full sm:w-auto h-8 sm:h-12 shrink-0">
          <div className="relative select-none w-[165px]">
            <button
              onClick={() => setIsAcademicYearOpen(!isAcademicYearOpen)}
              className="px-3 py-1 bg-white hover:bg-emerald-50 border border-[#145345]/30 rounded-xl flex items-center gap-1 text-xs text-[#0f3d33] shadow-sm w-full h-[30px] justify-between cursor-pointer focus:outline-none transition-colors"
            >
              <span className="text-[#145345] whitespace-nowrap">ឆ្នាំសិក្សា ៖</span>
              <span className="text-[#092b24] whitespace-nowrap">
                {ACADEMIC_YEARS_LIST.find((y) => y.val === selectedAcademicYear)?.label || selectedAcademicYear}
              </span>
            </button>
            
            {isAcademicYearOpen && (
              <>
                {/* Backdrop to dismiss */}
                <div 
                  className="fixed inset-0 z-40 bg-transparent" 
                  onClick={() => setIsAcademicYearOpen(false)} 
                />
                
                {/* Rounded, offset downwards, centered dropdown menu list with custom scrollbar */}
                <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 bg-white border border-[#145345]/40 rounded-2xl shadow-md py-1.5 max-h-72 overflow-y-auto pr-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-teal-100/30 [&::-webkit-scrollbar-thumb]:bg-teal-400 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-teal-500">
                  {ACADEMIC_YEARS_LIST.map((item) => (
                    <button
                      key={item.val}
                      onClick={() => {
                        setSelectedAcademicYear(item.val);
                        setIsAcademicYearOpen(false);
                      }}
                      className={`w-full py-1.75 text-xs text-center transition-colors block cursor-pointer select-none ${
                        selectedAcademicYear === item.val
                          ? 'text-[#092b24] bg-teal-100/80'
                          : 'text-[#145345] hover:bg-teal-50'
                      }`}
                      style={{ fontFamily: '"Khmer OS Siemreap", "Siemreap", sans-serif' }}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* 1. LEFT SIDEBAR NAVIGATION PANEL (Hidden on Print layout, fully toggleable) */}
      <aside className={`print:hidden fixed inset-y-0 left-0 z-40 w-fit min-w-[148px] bg-white border-r border-slate-200 text-slate-800 flex flex-col justify-between transition-transform duration-300 transform pt-[76px] sm:pt-12 ${
        isSidebarOpen ? 'translate-x-0 md:sticky md:top-0 md:h-screen md:shrink-0' : '-translate-x-full'
      }`}>
        <div className="flex-1 flex flex-col overflow-y-auto">
          {/* Navigation Items (Khmer Characters corresponding strictly to Requirements) */}
          <nav className="px-2 pt-3.5 pb-4 space-y-0.5 flex-1">

            {!selectedClassroomId && (
              <>
                {/* ១. ផ្ទាំងទំព័រដើម (Dashboard) */}
                <button
                  onClick={() => handleNavigate('dashboard')}
                  className={`w-full flex items-center gap-2 px-2 py-1.75 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'dashboard' && !selectedClassroomId
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  ទំព័រដើម
                </button>

                {/* ២. កំណត់ព័ត៌មាន (Settings) */}
                <button
                  onClick={() => handleNavigate('settings')}
                  className={`w-full flex items-center gap-2 px-2 py-1.75 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'settings'
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Settings className="w-4 h-4 shrink-0" />
                  ព័ត៌មានសាលា
                </button>

                {/* កំណត់និទ្ទេស (Grading Scale) */}
                <button
                  onClick={() => handleNavigate('grading')}
                  className={`w-full flex items-center gap-2 px-2 py-1.75 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'grading'
                      ? 'bg-teal-600 text-white shadow-xs font-extrabold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Award className="w-4 h-4 shrink-0" />
                  កំណត់និទ្ទេស
                </button>

                {/* ៣. បញ្ជីថ្នាក់រៀន (Class list) */}
                <button
                  onClick={() => {
                    handleNavigate('students');
                    setActiveStudentSubTab('classes_list');
                  }}
                  className={`w-full flex items-center gap-2 px-2 py-1.75 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'students' && activeStudentSubTab === 'classes_list' && !selectedClassroomId
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <School className="w-4 h-4 shrink-0" />
                  បញ្ជីថ្នាក់រៀន
                </button>

                {/* ប៊ូតុង មេគុណ (Coefficients) */}
                <button
                  onClick={() => {
                    handleNavigate('students', 'coefficients');
                  }}
                  className={`w-full flex items-center gap-2 px-2 py-1.75 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'students' && activeStudentSubTab === 'coefficients' && !selectedClassroomId
                      ? 'bg-teal-600 text-white shadow-xs font-extrabold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Percent className="w-4 h-4 shrink-0" />
                  មុខវិជ្ជានិងមេគុណ
                </button>

                {/* ប៊ូតុង ខែយកពិន្ទុ (Months) */}
                <button
                  onClick={() => {
                    handleNavigate('students', 'months');
                  }}
                  className={`w-full flex items-center gap-2 px-2 py-1.75 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'students' && activeStudentSubTab === 'months' && !selectedClassroomId
                      ? 'bg-teal-600 text-white shadow-xs font-extrabold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Calendar className="w-4 h-4 shrink-0" />
                  ខែក្នុងឆមាស
                </button>

                {/* ៤. បញ្ជីឈ្មោះគ្រូ (Teacher list) */}
                <button
                  onClick={() => {
                    handleNavigate('teachers');
                    setActiveTeacherSubTab('list');
                  }}
                  className={`w-full flex items-center gap-2 px-2 py-1.75 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'teachers' && activeTeacherSubTab === 'list'
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Users className="w-4 h-4 shrink-0" />
                  បញ្ជីឈ្មោះគ្រូ
                </button>


                {/* បញ្ជីឈ្មោះសិស្ស (Student List) */}
                <button
                  onClick={() => {
                    handleNavigate('students');
                    setActiveStudentSubTab('students');
                  }}
                  className={`w-full flex items-center gap-2 px-2 py-1.75 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'students' && activeStudentSubTab === 'students' && !selectedClassroomId
                      ? 'bg-teal-600 text-white shadow-xs font-extrabold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <GraduationCap className="w-4 h-4 shrink-0" />
                  បញ្ជីឈ្មោះសិស្ស
                </button>

                {/* ប៊ូតុង គ្រប់គ្រងថ្នាក់ (Classroom management) */}
                <button
                  onClick={() => {
                    handleNavigate('students', 'classes');
                  }}
                  className={`w-full flex items-center gap-2 px-2 py-1.75 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'students' && activeStudentSubTab === 'classes' && !selectedClassroomId
                      ? 'bg-teal-600 text-white shadow-xs font-extrabold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <School className="w-4 h-4 shrink-0" />
                  គ្រប់គ្រងថ្នាក់រៀន
                </button>

                {/* ប៊ូតុង របាយការណ៍ (School Reports) */}
                <button
                  onClick={() => handleNavigate('reports')}
                  className={`w-full flex items-center gap-2 px-2 py-1.75 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'reports' && !selectedClassroomId
                      ? 'bg-teal-600 text-white shadow-xs font-extrabold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <FileText className="w-4 h-4 shrink-0" />
                  របាយការណ៍
                </button>
              </>
            )}

            {selectedClassroomId && (
              <div className="pt-2.5 border-t border-slate-200 mt-2.5 space-y-1">
                <button
                  onClick={() => handleNavigate('students', 'classes')}
                  className="w-full flex items-center gap-2 px-2 py-2 bg-orange-50 hover:bg-orange-100 border border-orange-300 rounded-xl text-xs font-bold text-orange-600 transition-all cursor-pointer whitespace-nowrap mb-1.5"
                >
                  <ArrowLeft className="w-4 h-4 shrink-0 text-orange-600" />
                  ត្រឡប់ក្រោយ
                </button>
                <div className="relative px-1">
                  <select
                    value={selectedClassroomId || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val) {
                        setSelectedClassroomId(val);
                      }
                    }}
                    className="w-full pl-8 pr-3 py-2 rounded-xl text-xs font-bold bg-teal-50 text-teal-700 border border-teal-200 mb-1 hover:bg-teal-100/50 transition-colors cursor-pointer appearance-none outline-none focus:ring-1 focus:ring-teal-500 truncate"
                  >
                    {state.classrooms.map((c) => (
                      <option key={c.id} value={c.id}>
                        {toArabicClassnameWithPrefix(c.name)}
                      </option>
                    ))}
                  </select>
                  <School className="absolute left-3 top-2.5 w-3.5 h-3.5 text-teal-500 pointer-events-none" />
                </div>

                {/* Sub-tabs under selected class */}
                <div className="space-y-0.5 pt-1">
                  {[
                    { id: 'config', label: 'ព័ត៌មានគ្រូបន្ទុកថ្នាក់', icon: Settings },
                    { id: 'register', label: 'បញ្ជីឈ្មោះសិស្ស', icon: Users },
                    { id: 'tasks', label: 'ភារកិច្ចគ្រូបន្ទុកថ្នាក់', icon: CheckSquare },
                    { id: 'attendance', label: 'វត្តមានសិស្ស', icon: Calendar },
                    { id: 'scores', label: 'ស្រង់ពិន្ទុសិស្ស', icon: GraduationCap },
                    { id: 'results', label: 'លទ្ធផលសិក្សា', icon: Award },
                  ].map((subTab) => {
                    const IconComp = subTab.icon;
                    const isActiveSub = classroomActiveTab === subTab.id;
                    const isTasksItem = subTab.id === 'tasks';
                    const isScoresItem = subTab.id === 'scores';
                    const isResultsItem = subTab.id === 'results';
                    const isAttendanceItem = subTab.id === 'attendance';
                    const hasChildren = isTasksItem || isScoresItem || isResultsItem || isAttendanceItem;
                    const isExpanded = isTasksItem
                      ? (isTasksMenuOpen && isActiveSub)
                      : isScoresItem
                        ? (isScoresMenuOpen && isActiveSub)
                        : isResultsItem
                          ? (isResultsMenuOpen && isActiveSub)
                          : isAttendanceItem
                            ? (isAttendanceMenuOpen && isActiveSub)
                            : false;

                    return (
                      <div key={subTab.id} className="space-y-0.5">
                        <button
                          onClick={() => {
                            if (isTasksItem) {
                              setIsScoresMenuOpen(false);
                              setIsResultsMenuOpen(false);
                              setIsAttendanceMenuOpen(false);
                              if (classroomActiveTab === 'tasks') {
                                setIsTasksMenuOpen(prev => !prev);
                              } else {
                                setClassroomActiveTab('tasks');
                                setIsTasksMenuOpen(true);
                              }
                            } else if (isScoresItem) {
                              setIsTasksMenuOpen(false);
                              setIsResultsMenuOpen(false);
                              setIsAttendanceMenuOpen(false);
                              if (classroomActiveTab === 'scores') {
                                setIsScoresMenuOpen(prev => !prev);
                              } else {
                                setClassroomActiveTab('scores');
                                setIsScoresMenuOpen(true);
                              }
                            } else if (isResultsItem) {
                              setIsTasksMenuOpen(false);
                              setIsScoresMenuOpen(false);
                              setIsAttendanceMenuOpen(false);
                              if (classroomActiveTab === 'results') {
                                setIsResultsMenuOpen(prev => !prev);
                              } else {
                                setClassroomActiveTab('results');
                                setIsResultsMenuOpen(true);
                              }
                            } else if (isAttendanceItem) {
                              setIsTasksMenuOpen(false);
                              setIsScoresMenuOpen(false);
                              setIsResultsMenuOpen(false);
                              if (classroomActiveTab === 'attendance') {
                                setIsAttendanceMenuOpen(prev => !prev);
                              } else {
                                setClassroomActiveTab('attendance');
                                setIsAttendanceMenuOpen(true);
                              }
                            } else {
                              setClassroomActiveTab(subTab.id as any);
                              setIsTasksMenuOpen(false);
                              setIsScoresMenuOpen(false);
                              setIsResultsMenuOpen(false);
                              setIsAttendanceMenuOpen(false);
                            }
                          }}
                          className={`w-full text-left px-2 py-1.75 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-between gap-1.5 whitespace-nowrap ${
                            isActiveSub
                              ? 'bg-teal-600 text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <IconComp className={`w-4 h-4 shrink-0 ${isActiveSub ? 'text-white' : 'text-slate-400'}`} />
                            <span>{subTab.label}</span>
                          </div>
                          {hasChildren && (
                            isExpanded
                              ? <ChevronDown className="w-3.5 h-3.5 shrink-0 text-white/90" />
                              : <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${isActiveSub ? 'text-white/90' : 'text-slate-400'}`} />
                          )}
                        </button>

                        {isTasksItem && isActiveSub && isTasksMenuOpen && (
                          <div className="ml-3 pl-2 border-l-2 border-teal-200/80 space-y-0.5 py-0.5">
                            {[
                              { id: 'cleaning', label: 'វេនសម្អាត' },
                              { id: 'desk_labels', label: 'ស្លាកឈ្មោះបិទតុ' },
                              { id: 'inventory', label: 'បញ្ជីសារពើភ័ណ្ឌ' },
                              { id: 'attendance_sheet', label: 'បញ្ជីតាមដានវត្តមាន' },
                            ].map(child => {
                              const isChildActive = classroomActiveTab === 'tasks' && tasksSubTab === child.id;
                              return (
                                <button
                                  key={child.id}
                                  onClick={() => {
                                    setClassroomActiveTab('tasks');
                                    setTasksSubTab(child.id as any);
                                    if (window.innerWidth < 768) {
                                      setIsSidebarOpen(false);
                                    }
                                  }}
                                  className={`w-full text-left px-2 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                                    isChildActive
                                      ? 'bg-teal-50 text-teal-700 font-extrabold shadow-2xs'
                                      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                                  }`}
                                >
                                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isChildActive ? 'bg-teal-600' : 'bg-slate-300'}`} />
                                  <span>{child.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {isAttendanceItem && isActiveSub && isAttendanceMenuOpen && (
                          <div className="ml-3 pl-2 border-l-2 border-teal-200/80 space-y-0.5 py-0.5">
                            {[
                              { id: 'monthly', label: 'វត្តមានប្រចាំខែ' },
                              { id: 'semester', label: 'វត្តមានប្រចាំឆមាស' },
                              { id: 'annual', label: 'វត្តមានប្រចាំឆ្នាំ' },
                            ].map(child => {
                              const isChildActive = classroomActiveTab === 'attendance' && attendanceSubTab === child.id;
                              return (
                                <button
                                  key={child.id}
                                  onClick={() => {
                                    setClassroomActiveTab('attendance');
                                    setAttendanceSubTab(child.id as any);
                                    if (window.innerWidth < 768) {
                                      setIsSidebarOpen(false);
                                    }
                                  }}
                                  className={`w-full text-left px-2 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                                    isChildActive
                                      ? 'bg-teal-50 text-teal-700 font-extrabold shadow-2xs'
                                      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                                  }`}
                                >
                                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isChildActive ? 'bg-teal-600' : 'bg-slate-300'}`} />
                                  <span>{child.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {isScoresItem && isActiveSub && isScoresMenuOpen && (
                          <div className="ml-3 pl-2 border-l-2 border-teal-200/80 space-y-0.5 py-0.5">
                            {[
                              { id: 'monthly', label: 'ស្រង់ពិន្ទុប្រចាំខែ' },
                              { id: 'semester', label: 'ស្រង់ពិន្ទុប្រចាំឆមាស' },
                              { id: 'annual', label: 'មធ្យមភាគប្រចាំឆ្នាំ' },
                            ].map(child => {
                              const isChildActive = classroomActiveTab === 'scores' && scoreSubTab === child.id;
                              return (
                                <button
                                  key={child.id}
                                  onClick={() => {
                                    setClassroomActiveTab('scores');
                                    setScoreSubTab(child.id as any);
                                    if (window.innerWidth < 768) {
                                      setIsSidebarOpen(false);
                                    }
                                  }}
                                  className={`w-full text-left px-2 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                                    isChildActive
                                      ? 'bg-teal-50 text-teal-700 font-extrabold shadow-2xs'
                                      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                                  }`}
                                >
                                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isChildActive ? 'bg-teal-600' : 'bg-slate-300'}`} />
                                  <span>{child.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {isResultsItem && isActiveSub && isResultsMenuOpen && (
                          <div className="ml-3 pl-2 border-l-2 border-teal-200/80 space-y-0.5 py-0.5">
                            {[
                              { id: 'ranking', label: 'តារាងចំណាត់ថ្នាក់' },
                              { id: 'honor', label: 'តារាងកិត្តិយស' },
                              { id: 'study_info', label: 'ព័ត៌មានសិក្សា' },
                              { id: 'report_card', label: 'ព្រឹត្តបត្រពិន្ទុ' },
                              { id: 'sikha_karik', label: 'សិក្ខាគារិក' },
                              { id: 'subject_stats', label: 'រាប់សិស្សតាមមុខវិជ្ជា' },
                            ].map(child => {
                              const isChildActive = classroomActiveTab === 'results' && resultsSubTab === child.id;
                              return (
                                <button
                                  key={child.id}
                                  onClick={() => {
                                    setClassroomActiveTab('results');
                                    setResultsSubTab(child.id as any);
                                    if (window.innerWidth < 768) {
                                      setIsSidebarOpen(false);
                                    }
                                  }}
                                  className={`w-full text-left px-2 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                                    isChildActive
                                      ? 'bg-teal-50 text-teal-700 font-extrabold shadow-2xs'
                                      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                                  }`}
                                >
                                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isChildActive ? 'bg-teal-600' : 'bg-slate-300'}`} />
                                  <span>{child.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </nav>
        </div>

      </aside>

      {/* 2. MAIN APP CONTAINER WRAPPER */}
      <div className={`flex-1 flex flex-col pt-[76px] sm:pt-12 print:pt-0 print:pl-0 transition-all duration-300 focus:outline-none min-w-0 max-w-full overflow-hidden print:overflow-visible ${
        (activeTab === 'teachers' || activeTab === 'students') ? 'h-full overflow-hidden' : ''
      }`}>
        
        {/* MAIN BODY CORE CONTENT SECTION */}
        <main className={`flex-1 p-4 md:p-8 outline-none print:p-0 print:m-0 min-w-0 max-w-full ${
          (activeTab === 'teachers' || activeTab === 'students') ? 'h-full flex flex-col overflow-hidden min-h-0 pb-4 md:pb-6' : ''
        }`}>
          
          {/* Conditional rendering depending on target views */}
          <div className={`w-full min-w-0 max-w-full ${
            (activeTab === 'teachers' || activeTab === 'students') ? 'flex-1 flex flex-col overflow-hidden min-h-0' : ''
          }`}>
            {/* If selected classroom is active, render ClassroomDetails sheets directly */}
            {selectedClassroomId && activeClassroomFull ? (
              <ClassroomDetails
                classroom={activeClassroomFull}
                classrooms={state.classrooms}
                students={state.students}
                studentScores={state.studentScores}
                studentAttendance={state.studentAttendance}
                htTasks={state.htTasks}
                schoolInfo={state.schoolInfo}
                teachers={state.teachers}
                onUpdateTeachers={handleUpdateTeachers}
                onBack={() => handleNavigate('students', 'classes')}
                onUpdatePreStartConfig={handleUpdatePreStartConfig}
                onUpdateScores={handleUpdateScores}
                onUpdateAttendance={handleUpdateStudentAttendance}
                onUpdateHTTasks={handleUpdateHTTasks}
                onUpdateStudents={handleUpdateStudents}
                activeTab={classroomActiveTab}
                onActiveTabChange={setClassroomActiveTab}
                tasksSubTab={tasksSubTab}
                onTasksSubTabChange={setTasksSubTab}
                scoreSubTab={scoreSubTab}
                onScoreSubTabChange={setScoreSubTab}
                resultsSubTab={resultsSubTab}
                onResultsSubTabChange={setResultsSubTab}
                attendanceSubTab={attendanceSubTab}
                onAttendanceSubTabChange={setAttendanceSubTab}
              />
            ) : (
              <>
                {activeTab === 'dashboard' && (
                  <Dashboard
                    teachers={state.teachers}
                    students={state.students}
                    classrooms={state.classrooms}
                    teacherAttendance={state.teacherAttendance}
                    studentAttendance={state.studentAttendance}
                    htTasks={state.htTasks}
                    schoolInfo={state.schoolInfo}
                    onNavigate={handleNavigate}
                  />
                )}

                {activeTab === 'settings' && (
                  <SchoolSettings
                    schoolInfo={state.schoolInfo}
                    onSave={handleUpdateSchoolInfo}
                  />
                )}

                {activeTab === 'grading' && (
                  <GradingSettings />
                )}

                {activeTab === 'teachers' && (
                  <TeacherManagement
                    teachers={state.teachers}
                    teacherAttendance={state.teacherAttendance}
                    schoolInfo={state.schoolInfo}
                    onUpdateTeachers={handleUpdateTeachers}
                    onUpdateAttendance={handleUpdateTeacherAttendance}
                    activeSubTab={activeTeacherSubTab}
                    classrooms={state.classrooms}
                  />
                )}

                {activeTab === 'students' && (
                  <StudentManagement
                    students={state.students}
                    classrooms={state.classrooms}
                    schoolInfo={state.schoolInfo}
                    onUpdateStudents={handleUpdateStudents}
                    onUpdateClassrooms={handleUpdateClassrooms}
                    onSelectClassroom={(classId) => {
                      setSelectedClassroomId(classId);
                      setClassroomActiveTab('register');
                      setIsTasksMenuOpen(false);
                      setIsScoresMenuOpen(false);
                      setIsResultsMenuOpen(false);
                      setIsAttendanceMenuOpen(false);
                    }}
                    activeSubTab={activeStudentSubTab}
                  />
                )}

                {activeTab === 'reports' && (
                  <SchoolReports
                    schoolInfo={state.schoolInfo}
                    classrooms={state.classrooms}
                    students={state.students}
                    teachers={state.teachers}
                    studentScores={state.studentScores}
                    studentAttendance={state.studentAttendance}
                    teacherAttendance={state.teacherAttendance}
                    academicYear={ACADEMIC_YEARS_LIST.find((y) => y.val === selectedAcademicYear)?.label || selectedAcademicYear}
                    onSelectClassroom={(classId) => {
                      setSelectedClassroomId(classId);
                      setClassroomActiveTab('register');
                      setIsTasksMenuOpen(false);
                      setIsScoresMenuOpen(false);
                      setIsResultsMenuOpen(false);
                      setIsAttendanceMenuOpen(false);
                    }}
                  />
                )}
              </>
            )}
          </div>

          {/* Under print layout configuration, browser displays only the focused target element (this is handled in page CSS natively) */}
        </main>
      </div>
    </div>
  );
}
