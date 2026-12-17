import React, { useState, useEffect, useMemo } from 'react';
import { 
  ArrowLeft, Settings, Users, CheckSquare, Edit, FileText, 
  Calendar, Award, Plus, Trash2, CheckCircle2, Save, X, Star, Printer,
  Search, Eye, Edit2, GraduationCap, BookOpen, BarChart3, ChevronLeft, ChevronRight,
  Sparkles, Tag, Package, ClipboardList
} from 'lucide-react';
import { 
  Classroom, Student, StudentScore, StudentAttendance, 
  HomeTeacherTask, PreStartConfig, SubjectConfig, SchoolInfo,
  Teacher, CleaningScheduleDay, ClassroomInventoryItem
} from '../types';
import { getDefaultSubjectsForClass, isSubjectExcludedForGrade } from '../data/subjectLayouts';

const toArabicClassname = (name: string): string => {
  if (!name) return '';
  let clean = name.replace(/^(ថ្នាក់ទី|ថ្នាក់)\s*/g, '').trim();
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
  return replaced
    .replace(/អា/gi, 'A')
    .replace(/ប៊ី/gi, 'B')
    .replace(/ស៊ី/gi, 'C')
    .replace(/ឌី/gi, 'D')
    .replace(/អេ/gi, 'A')
    .replace(/បេ/gi, 'B')
    .replace(/សេ/gi, 'C')
    .replace(/ដេ/gi, 'D')
    .replace(/\s+/g, '');
};

const toArabicClassnameWithPrefix = (name: string): string => {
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
};

const formatToDDMMYYYY = (dateStr: string): string => {
  if (!dateStr) return '-';
  const clean = dateStr.trim();
  
  // Try matching standard YYYY-MM-DD
  const matchIso = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (matchIso) {
    return `${matchIso[3]}-${matchIso[2]}-${matchIso[1]}`;
  }
  
  // If it matches DD-MM-YYYY or DD/MM/YYYY, return with hyphens
  const matchDmy = clean.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
  if (matchDmy) {
    return `${matchDmy[1]}-${matchDmy[2]}-${matchDmy[3]}`;
  }
  
  // Try fallback parsing via native Date
  const d = new Date(clean);
  if (!isNaN(d.getTime())) {
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  }
  
  return dateStr;
};

const calculateYearsOfService = (dateStr?: string, teacherServiceLimitDate?: string): number => {
  if (!dateStr) return 0;
  const joinDateObj = new Date(dateStr);
  const today = teacherServiceLimitDate ? new Date(teacherServiceLimitDate) : new Date();
  if (isNaN(joinDateObj.getTime())) return 0;
  
  let diffYears = today.getFullYear() - joinDateObj.getFullYear();
  const monthDiff = today.getMonth() - joinDateObj.getMonth();
  const dayDiff = today.getDate() - joinDateObj.getDate();
  
  if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
    diffYears--;
  }
  return Math.max(0, diffYears);
};

const calculateTeacherAge = (dobStr: string, teacherAgeLimitDate?: string): string => {
  if (!dobStr) return '';
  const birthDate = new Date(dobStr);
  if (isNaN(birthDate.getTime())) return '';
  const today = teacherAgeLimitDate ? new Date(teacherAgeLimitDate) : new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age >= 0 ? String(age) : '';
};

export type ResultsSubTab = 'ranking' | 'honor' | 'study_info' | 'report_card' | 'sikha_karik' | 'subject_stats';
export type TasksSubTab = 'cleaning' | 'desk_labels' | 'inventory' | 'attendance_sheet';

interface ClassroomDetailsProps {
  classroom: Classroom;
  classrooms: Classroom[];
  students: Student[];
  studentScores: StudentScore[];
  studentAttendance: StudentAttendance[];
  htTasks: HomeTeacherTask[];
  schoolInfo: SchoolInfo;
  teachers?: Teacher[];
  onUpdateTeachers?: (teachers: Teacher[]) => void;
  onBack: () => void;
  onUpdatePreStartConfig: (classId: string, config: PreStartConfig) => void;
  onUpdateScores: (scores: StudentScore[]) => void;
  onUpdateAttendance: (attendance: StudentAttendance[]) => void;
  onUpdateHTTasks: (tasks: HomeTeacherTask[]) => void;
  onUpdateStudents?: (students: Student[]) => void;
  activeTab?: 'config' | 'register' | 'tasks' | 'scores' | 'results' | 'attendance';
  onActiveTabChange?: (tab: 'config' | 'register' | 'tasks' | 'scores' | 'results' | 'attendance') => void;
  tasksSubTab?: TasksSubTab;
  onTasksSubTabChange?: (subTab: TasksSubTab) => void;
  scoreSubTab?: 'monthly' | 'semester' | 'annual';
  onScoreSubTabChange?: (subTab: 'monthly' | 'semester' | 'annual') => void;
  resultsSubTab?: ResultsSubTab;
  onResultsSubTabChange?: (subTab: ResultsSubTab) => void;
  attendanceSubTab?: 'monthly' | 'semester' | 'annual';
  onAttendanceSubTabChange?: (subTab: 'monthly' | 'semester' | 'annual') => void;
}

export default function ClassroomDetails({
  classroom,
  classrooms,
  students,
  studentScores,
  studentAttendance,
  schoolInfo,
  teachers = [],
  onBack,
  onUpdatePreStartConfig,
  onUpdateScores,
  onUpdateAttendance,
  onUpdateStudents,
  activeTab: activeTabProp,
  onActiveTabChange: onActiveTabChangeProp,
  tasksSubTab: tasksSubTabProp,
  onTasksSubTabChange: onTasksSubTabChangeProp,
  scoreSubTab: scoreSubTabProp,
  onScoreSubTabChange: onScoreSubTabChangeProp,
  resultsSubTab: resultsSubTabProp,
  onResultsSubTabChange: onResultsSubTabChangeProp,
  attendanceSubTab: attendanceSubTabProp,
  onAttendanceSubTabChange: onAttendanceSubTabChangeProp,
}: ClassroomDetailsProps) {
  // Navigation Tabs specific to ClassroomDetails
  const [localActiveTab, setLocalActiveTab] = useState<'config' | 'register' | 'tasks' | 'scores' | 'results' | 'attendance'>('register');
  const [localTasksSubTab, setLocalTasksSubTab] = useState<TasksSubTab>('cleaning');
  const [localScoreSubTab, setLocalScoreSubTab] = useState<'monthly' | 'semester' | 'annual'>('monthly');
  const [localResultsSubTab, setLocalResultsSubTab] = useState<ResultsSubTab>('ranking');
  const [localAttendanceSubTab, setLocalAttendanceSubTab] = useState<'monthly' | 'semester' | 'annual'>('monthly');

  const activeTab = activeTabProp !== undefined ? activeTabProp : localActiveTab;
  const setActiveTab = onActiveTabChangeProp !== undefined ? onActiveTabChangeProp : setLocalActiveTab;
  const tasksSubTab = tasksSubTabProp !== undefined ? tasksSubTabProp : localTasksSubTab;
  const setTasksSubTab = onTasksSubTabChangeProp !== undefined ? onTasksSubTabChangeProp : setLocalTasksSubTab;
  const scoreSubTab = scoreSubTabProp !== undefined ? scoreSubTabProp : localScoreSubTab;
  const setScoreSubTab = onScoreSubTabChangeProp !== undefined ? onScoreSubTabChangeProp : setLocalScoreSubTab;
  const resultsSubTab = resultsSubTabProp !== undefined ? resultsSubTabProp : localResultsSubTab;
  const setResultsSubTab = onResultsSubTabChangeProp !== undefined ? onResultsSubTabChangeProp : setLocalResultsSubTab;
  const attendanceSubTab = attendanceSubTabProp !== undefined ? attendanceSubTabProp : localAttendanceSubTab;
  const setAttendanceSubTab = onAttendanceSubTabChangeProp !== undefined ? onAttendanceSubTabChangeProp : setLocalAttendanceSubTab;

  // Load / Initialize PreStartConfig
  const config: PreStartConfig = useMemo(() => {
    const defaultSubs = getDefaultSubjectsForClass(classroom.grade, classroom.classType);
    const baseConfig: PreStartConfig = classroom.preStartConfig || {
      classroomId: classroom.id,
      homeTeacherName: 'មិនទាន់កំណត់',
      academicYear: '២០២៥-២០២៦',
      semester1Months: ['វិច្ឆិកា', 'ធ្នូ', 'មករា', 'កុម្ភៈ', 'មីនា'],
      semester2Months: ['មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា'],
      activeMonthsForAverage: ['វិច្ឆិកា', 'ធ្នូ'],
      subjects: defaultSubs,
      semesterSubjects: defaultSubs,
    };
    const effectiveSubs = baseConfig.subjects && baseConfig.subjects.length > 0 ? baseConfig.subjects : defaultSubs;
    const effectiveSemSubs = baseConfig.semesterSubjects && baseConfig.semesterSubjects.length > 0
      ? baseConfig.semesterSubjects
      : effectiveSubs;
    return {
      ...baseConfig,
      subjects: effectiveSubs.filter(sub => !isSubjectExcludedForGrade(classroom.grade, sub.name, sub.id)),
      semesterSubjects: effectiveSemSubs.filter(sub => !isSubjectExcludedForGrade(classroom.grade, sub.name, sub.id)),
    };
  }, [classroom]);

  // Form Config Local State
  const [configHTName, setConfigHTName] = useState(config.homeTeacherName);
  const [configYear, setConfigYear] = useState(config.academicYear);
  const [activeMonthsLocal, setActiveMonthsLocal] = useState<string[]>(config.activeMonthsForAverage);
  const [subjectsLocal, setSubjectsLocal] = useState<SubjectConfig[]>(config.subjects);

  // Desk Labels, Inventory & Attendance Sheet UI states
  const [deskLabelCols, setDeskLabelCols] = useState<2 | 3>(3);
  const [deskLabelShowPhoto, setDeskLabelShowPhoto] = useState(false);
  const [deskLabelShowId, setDeskLabelShowId] = useState(true);
  const [deskLabelSearch, setDeskLabelSearch] = useState('');

  const [newInvName, setNewInvName] = useState('');
  const [newInvUnit, setNewInvUnit] = useState('ឈុត');
  const [newInvQty, setNewInvQty] = useState<number>(1);
  const [newInvGood, setNewInvGood] = useState<number>(1);
  const [newInvDamaged, setNewInvDamaged] = useState<number>(0);
  const [newInvNotes, setNewInvNotes] = useState('');

  const [trackSheetDaysCount, setTrackSheetDaysCount] = useState<26 | 28 | 30 | 31>(31);
  const [trackSheetShowRecorded, setTrackSheetShowRecorded] = useState(true);
  const [trackSheetSearch, setTrackSheetSearch] = useState('');

  // Filter students belonging to this class
  const classStudents = useMemo(() => students.filter(s => s.classroomId === classroom.id), [students, classroom]);

  // Student List Search, Filter, Sort States
  const [searchTerm, setSearchTerm] = useState('');
  const [classFilter, setClassFilter] = useState(classroom.id); // Defaults to current classroom ID!
  const [studentSortField, setStudentSortField] = useState<'name' | 'classroom' | null>(null);
  const [studentSortDirection, setStudentSortDirection] = useState<'asc' | 'desc'>('asc');
  const [activeSortMenu, setActiveSortMenu] = useState<'name' | 'classroom' | null>(null);

  // Drag and drop states for students list
  const [draggingStudentId, setDraggingStudentId] = useState<string | null>(null);
  const [dragOverStudentId, setDragOverStudentId] = useState<string | null>(null);

  // Viewing/editing modals
  const [viewingStudent, setViewingStudent] = useState<Student | null>(null);

  useEffect(() => {
    setClassFilter(classroom.id);
  }, [classroom.id]);

  const calculateAge = (dobString: string, referenceDateString?: string): string => {
    if (!dobString) return '';
    const birthDate = new Date(dobString);
    if (isNaN(birthDate.getTime())) return '';
    const today = referenceDateString ? new Date(referenceDateString) : new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age >= 0 ? String(age) : '';
  };

  const filteredStudents = useMemo(() => {
    const filtered = students.filter(s => {
      const matchesSearch = s.nameKhmer.includes(searchTerm) || 
        s.nameLatin.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.studentIdCard.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesClass = classFilter ? s.classroomId === classFilter : true;
      return matchesSearch && matchesClass;
    });

    if (!studentSortField) {
      return filtered;
    }

    return [...filtered].sort((a, b) => {
      let comparison = 0;
      if (studentSortField === 'name') {
        comparison = a.nameKhmer.localeCompare(b.nameKhmer, 'km');
      } else if (studentSortField === 'classroom') {
        const clsA = classrooms.find(c => c.id === a.classroomId)?.name || '';
        const clsB = classrooms.find(c => c.id === b.classroomId)?.name || '';
        comparison = clsA.localeCompare(clsB, 'km');
      }
      return studentSortDirection === 'asc' ? comparison : -comparison;
    });
  }, [students, searchTerm, classFilter, studentSortField, studentSortDirection, classrooms]);

  const handleStudentDragStart = (e: React.DragEvent, id: string) => {
    const target = e.target as HTMLElement;
    if (target.closest('input') || target.closest('button') || target.closest('select')) {
      e.preventDefault();
      return;
    }
    setDraggingStudentId(id);
  };

  const handleStudentDragOver = (e: React.DragEvent, id: string) => {
    if (draggingStudentId && draggingStudentId !== id) {
      e.preventDefault();
      if (dragOverStudentId !== id) {
        setDragOverStudentId(id);
      }
    }
  };

  const handleStudentDropRow = (targetId: string) => {
    if (!draggingStudentId || draggingStudentId === targetId || !onUpdateStudents) return;

    const sourceIndex = students.findIndex(s => s.id === draggingStudentId);
    const targetIndex = students.findIndex(s => s.id === targetId);

    if (sourceIndex === -1 || targetIndex === -1) return;

    const updated = [...students];
    const [movedItem] = updated.splice(sourceIndex, 1);
    updated.splice(targetIndex, 0, movedItem);

    const classroomIdsToUpdate = Array.from(new Set([movedItem.classroomId, students[targetIndex].classroomId]));
    
    classroomIdsToUpdate.forEach(classId => {
      let count = 1;
      for (let i = 0; i < updated.length; i++) {
        if (updated[i].classroomId === classId) {
          updated[i] = {
            ...updated[i],
            rollNumber: String(count++)
          };
        }
      }
    });

    onUpdateStudents(updated);

    setDraggingStudentId(null);
    setDragOverStudentId(null);
  };

  const handleStudentDragEnd = () => {
    setDraggingStudentId(null);
    setDragOverStudentId(null);
  };

  const handleDeleteStudent = (studentId: string, nameKhmer: string) => {
    if (!onUpdateStudents) return;
    const confirmDelete = window.confirm(`តើអ្នកពិតជាចង់លុបទិន្នន័យរបស់សិស្សឈ្មោះ «${nameKhmer}» មែនទេ?`);
    if (confirmDelete) {
      const updated = students.filter(s => s.id !== studentId);
      onUpdateStudents(updated);
    }
  };

  // General Month Selector helper mapping
  const allConfigMonths = useMemo(() => [...config.semester1Months, ...config.semester2Months], [config]);
  const allAttendanceMonths = useMemo(() => {
    const sem1Att = config.semester1AttendanceMonths || config.semester1Months;
    const sem2Att = config.semester2AttendanceMonths || config.semester2Months;
    return [...sem1Att, ...sem2Att];
  }, [config]);
  const [selectedScoreMonth, setSelectedScoreMonth] = useState<string>(allConfigMonths[0] || 'វិច្ឆិកា');

  const selectedTeacher = useMemo(() => {
    return teachers.find(t => {
      if (!t.classCharge) return false;
      const tChargeClean = toArabicClassname(t.classCharge).trim().toLowerCase();
      const clsNameClean = toArabicClassname(classroom.name).trim().toLowerCase();
      return tChargeClean === clsNameClean;
    }) || null;
  }, [teachers, classroom.name]);

  // Keep homeTeacherName in PreStartConfig automatically synchronized with the matched teacher
  useEffect(() => {
    const correctHTName = selectedTeacher ? selectedTeacher.name : 'មិនទាន់កំណត់';
    if (config.homeTeacherName !== correctHTName) {
      onUpdatePreStartConfig(classroom.id, {
        ...config,
        homeTeacherName: correctHTName,
      });
    }
  }, [selectedTeacher, config, classroom.id, onUpdatePreStartConfig]);

  // Input states for scores layout matrix
  const [editingScoresLocal, setEditingScoresLocal] = useState<{ [studentId: string]: { [subjId: string]: string } }>({});
  const [selectedSemester, setSelectedSemester] = useState<'ឆមាសទី១' | 'ឆមាសទី២'>('ឆមាសទី១');
  const [editingSemesterScoresLocal, setEditingSemesterScoresLocal] = useState<{ [studentId: string]: { [subjId: string]: string } }>({});
  const [scoreSaveToast, setScoreSaveToast] = useState<string | null>(null);

  // Active student for print Certificate of Merit (ប័ណ្ណសរសើរ) & Results controls
  const [certificateStudent, setCertificateStudent] = useState<Student | null>(null);
  const [certificateRank, setCertificateRank] = useState('១');
  const [resultsPeriodType, setResultsPeriodType] = useState<'monthly' | 'sem1' | 'sem2' | 'annual'>('monthly');
  const [resultsMonth, setResultsMonth] = useState<string>(allConfigMonths[0] || 'វិច្ឆិកា');
  const [resultsSearchTerm, setResultsSearchTerm] = useState('');
  const [honorFilterMode, setHonorFilterMode] = useState<'top5' | 'gte38'>('top5');
  const [selectedReportStudentId, setSelectedReportStudentId] = useState<string>(classStudents[0]?.id || '');
  const [teacherRemarksMap, setTeacherRemarksMap] = useState<{ [studentId: string]: string }>({});
  const [honorPrintTarget, setHonorPrintTarget] = useState<'honor_roll' | 'certificate'>('honor_roll');
  const [pendingPrint, setPendingPrint] = useState<boolean>(false);

  useEffect(() => {
    if (allConfigMonths.length > 0 && !allConfigMonths.includes(resultsMonth)) {
      setResultsMonth(allConfigMonths[0]);
    }
  }, [allConfigMonths, resultsMonth]);

  useEffect(() => {
    if (classStudents.length > 0 && !classStudents.some(s => s.id === selectedReportStudentId)) {
      setSelectedReportStudentId(classStudents[0].id);
    }
  }, [classStudents, selectedReportStudentId]);

  useEffect(() => {
    if (pendingPrint) {
      const t = setTimeout(() => {
        window.print();
        setPendingPrint(false);
      }, 60);
      return () => clearTimeout(t);
    }
  }, [pendingPrint]);

  // Attendance Dates & Filters
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedAttendanceMonth, setSelectedAttendanceMonth] = useState<string>(allAttendanceMonths[0] || 'វិច្ឆិកា');
  const [selectedAttendanceSemester, setSelectedAttendanceSemester] = useState<'ឆមាសទី១' | 'ឆមាសទី២'>('ឆមាសទី១');
  const [attendanceSearchTerm, setAttendanceSearchTerm] = useState('');

  useEffect(() => {
    if (allAttendanceMonths.length > 0 && !allAttendanceMonths.includes(selectedAttendanceMonth)) {
      setSelectedAttendanceMonth(allAttendanceMonths[0]);
    }
  }, [allAttendanceMonths, selectedAttendanceMonth]);

  // Initialize Config Panel inputs on mount or config update
  useEffect(() => {
    setConfigHTName(config.homeTeacherName);
    setConfigYear(config.academicYear);
    setActiveMonthsLocal(config.activeMonthsForAverage);
    setSubjectsLocal(config.subjects);
  }, [config]);

  // Load scores to local edit buffers when changing selected month
  useEffect(() => {
    const buffers: typeof editingScoresLocal = {};
    classStudents.forEach(s => {
      const dbScore = studentScores.find(sc => sc.studentId === s.id && sc.month === selectedScoreMonth);
      buffers[s.id] = {};
      config.subjects.forEach(sub => {
        if (sub.isActive) {
          buffers[s.id][sub.id] = dbScore?.scores[sub.id] !== undefined ? String(dbScore.scores[sub.id]) : '';
        }
      });
    });
    setEditingScoresLocal(buffers);
  }, [selectedScoreMonth, classStudents, config, studentScores]);

  // Load semester exam scores to local edit buffers when changing selected semester
  useEffect(() => {
    const buffers: typeof editingSemesterScoresLocal = {};
    const semSubs = config.semesterSubjects || config.subjects;
    classStudents.forEach(s => {
      const dbScore = studentScores.find(sc => sc.studentId === s.id && sc.month === selectedSemester);
      buffers[s.id] = {};
      semSubs.forEach(sub => {
        if (sub.isActive) {
          buffers[s.id][sub.id] = dbScore?.scores[sub.id] !== undefined ? String(dbScore.scores[sub.id]) : '';
        }
      });
    });
    setEditingSemesterScoresLocal(buffers);
  }, [selectedSemester, classStudents, config, studentScores]);

  // CONFIGURATION SAVE
  const handleSaveConfig = () => {
    const updatedConfig: PreStartConfig = {
      ...config,
      homeTeacherName: configHTName,
      academicYear: configYear,
      activeMonthsForAverage: activeMonthsLocal,
      subjects: subjectsLocal,
    };
    onUpdatePreStartConfig(classroom.id, updatedConfig);
    alert('រក្សាទុកព័ត៌មានមុនចាប់ផ្ដើមដោយជោគជ័យ!');
  };

  const handleToggleMonthAverage = (mName: string) => {
    if (activeMonthsLocal.includes(mName)) {
      setActiveMonthsLocal(activeMonthsLocal.filter(x => x !== mName));
    } else {
      setActiveMonthsLocal([...activeMonthsLocal, mName]);
    }
  };

  const handleToggleSubjectActive = (subId: string) => {
    setSubjectsLocal(subjectsLocal.map(s => s.id === subId ? { ...s, isActive: !s.isActive } : s));
  };

  const handleUpdateSubjectCoeff = (subId: string, val: number) => {
    setSubjectsLocal(subjectsLocal.map(s => s.id === subId ? { ...s, coefficient: val } : s));
  };

  // HOME TEACHER DUTIES (ភារកិច្ចគ្រូបន្ទុកថ្នាក់): Cleaning Roster, Inventory, Attendance Sheet
  const DEFAULT_CLEANING_DAYS: CleaningScheduleDay[] = useMemo(() => [
    { day: 'ចន្ទ', groupName: 'ក្រុមទី ១', studentIds: [], tasks: 'បោសសម្អាតថ្នាក់ លុបក្ដារខៀន និងស្រោចផ្កា' },
    { day: 'អង្គារ', groupName: 'ក្រុមទី ២', studentIds: [], tasks: 'បោសសម្អាតថ្នាក់ លុបក្ដារខៀន និងរៀបចំតុកៅអី' },
    { day: 'ពុធ', groupName: 'ក្រុមទី ៣', studentIds: [], tasks: 'បោសសម្អាតថ្នាក់ លុបក្ដារខៀន និងចាក់សំរាម' },
    { day: 'ព្រហស្បតិ៍', groupName: 'ក្រុមទី ៤', studentIds: [], tasks: 'បោសសម្អាតថ្នាក់ ជូតបង្អួច និងស្រោចផ្កា' },
    { day: 'សុក្រ', groupName: 'ក្រុមទី ៥', studentIds: [], tasks: 'បោសសម្អាតថ្នាក់ លុបក្ដារខៀន និងរៀបចំតុកៅអី' },
    { day: 'សៅរ៍', groupName: 'ក្រុមទី ៦', studentIds: [], tasks: 'សម្អាតទូទៅក្នុងថ្នាក់ និងបរិវេណជុំវិញថ្នាក់' },
  ], []);

  const cleaningRoster: CleaningScheduleDay[] = useMemo(() => {
    if (config.cleaningRoster && config.cleaningRoster.length > 0) {
      return config.cleaningRoster;
    }
    return DEFAULT_CLEANING_DAYS;
  }, [config.cleaningRoster, DEFAULT_CLEANING_DAYS]);

  const saveCleaningRoster = (nextRoster: CleaningScheduleDay[]) => {
    onUpdatePreStartConfig(classroom.id, {
      ...config,
      cleaningRoster: nextRoster,
    });
  };

  const handleAutoAssignCleaningRoster = () => {
    if (classStudents.length === 0) return;
    const buckets: string[][] = DEFAULT_CLEANING_DAYS.map(() => []);
    classStudents.forEach((student, idx) => {
      buckets[idx % 6].push(student.id);
    });
    const nextRoster: CleaningScheduleDay[] = cleaningRoster.map((dayItem, idx) => {
      const assignedIds = buckets[idx] || [];
      return {
        ...dayItem,
        studentIds: assignedIds,
        leaderId: assignedIds[0] || undefined,
      };
    });
    saveCleaningRoster(nextRoster);
  };

  const handleAddCleaningStudent = (dayIndex: number, studentId: string) => {
    if (!studentId) return;
    const nextRoster = cleaningRoster.map((item, idx) => {
      if (idx !== dayIndex) return item;
      if (item.studentIds.includes(studentId)) return item;
      const nextIds = [...item.studentIds, studentId];
      return {
        ...item,
        studentIds: nextIds,
        leaderId: item.leaderId || studentId,
      };
    });
    saveCleaningRoster(nextRoster);
  };

  const handleRemoveCleaningStudent = (dayIndex: number, studentId: string) => {
    const nextRoster = cleaningRoster.map((item, idx) => {
      if (idx !== dayIndex) return item;
      const nextIds = item.studentIds.filter(id => id !== studentId);
      return {
        ...item,
        studentIds: nextIds,
        leaderId: item.leaderId === studentId ? nextIds[0] : item.leaderId,
      };
    });
    saveCleaningRoster(nextRoster);
  };

  const handleToggleCleaningLeader = (dayIndex: number, studentId: string) => {
    const nextRoster = cleaningRoster.map((item, idx) => {
      if (idx !== dayIndex) return item;
      return {
        ...item,
        leaderId: item.leaderId === studentId ? undefined : studentId,
      };
    });
    saveCleaningRoster(nextRoster);
  };

  const handleUpdateCleaningField = (dayIndex: number, field: 'groupName' | 'tasks', value: string) => {
    const nextRoster = cleaningRoster.map((item, idx) =>
      idx === dayIndex ? { ...item, [field]: value } : item
    );
    saveCleaningRoster(nextRoster);
  };

  const inventoryItems: ClassroomInventoryItem[] = useMemo(
    () => config.inventoryItems || [],
    [config.inventoryItems]
  );

  const saveInventoryItems = (nextItems: ClassroomInventoryItem[]) => {
    onUpdatePreStartConfig(classroom.id, {
      ...config,
      inventoryItems: nextItems,
    });
  };

  const handleAddInventoryItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInvName.trim()) return;
    const qty = Math.max(0, Number(newInvQty) || 0);
    const good = Math.max(0, Math.min(qty, Number(newInvGood) || 0));
    const damaged = Math.max(0, Number(newInvDamaged) || 0);
    const newItem: ClassroomInventoryItem = {
      id: `INV-${Date.now()}`,
      name: newInvName.trim(),
      unit: newInvUnit.trim() || 'គ្រឿង',
      quantity: qty,
      goodCount: good,
      damagedCount: damaged,
      notes: newInvNotes.trim(),
    };
    saveInventoryItems([...inventoryItems, newItem]);
    setNewInvName('');
    setNewInvUnit('ឈុត');
    setNewInvQty(1);
    setNewInvGood(1);
    setNewInvDamaged(0);
    setNewInvNotes('');
  };

  const handleUpdateInventoryItem = (
    itemId: string,
    field: keyof ClassroomInventoryItem,
    value: string | number
  ) => {
    const nextItems = inventoryItems.map(item =>
      item.id === itemId ? { ...item, [field]: value } : item
    );
    saveInventoryItems(nextItems);
  };

  const handleDeleteInventoryItem = (itemId: string) => {
    saveInventoryItems(inventoryItems.filter(item => item.id !== itemId));
  };

  const handleSeedDefaultInventory = () => {
    const studentDesks = Math.max(15, Math.ceil(classStudents.length / 2));
    const defaultItems: ClassroomInventoryItem[] = [
      { id: `INV-${Date.now()}-1`, name: 'តុ-កៅអីសិស្ស', unit: 'ឈុត', quantity: studentDesks, goodCount: studentDesks, damagedCount: 0, notes: '' },
      { id: `INV-${Date.now()}-2`, name: 'តុគ្រូ', unit: 'គ្រឿង', quantity: 1, goodCount: 1, damagedCount: 0, notes: '' },
      { id: `INV-${Date.now()}-3`, name: 'កៅអីគ្រូ', unit: 'គ្រឿង', quantity: 1, goodCount: 1, damagedCount: 0, notes: '' },
      { id: `INV-${Date.now()}-4`, name: 'ក្ដារខៀន', unit: 'ផ្ទាំង', quantity: 1, goodCount: 1, damagedCount: 0, notes: '' },
      { id: `INV-${Date.now()}-5`, name: 'ទូដាក់ឯកសារ', unit: 'គ្រឿង', quantity: 1, goodCount: 1, damagedCount: 0, notes: '' },
      { id: `INV-${Date.now()}-6`, name: 'កង្ហារពិតាន / ជញ្ជាំង', unit: 'គ្រឿង', quantity: 4, goodCount: 4, damagedCount: 0, notes: '' },
      { id: `INV-${Date.now()}-7`, name: 'អំពូលភ្លើង', unit: 'គ្រឿង', quantity: 6, goodCount: 6, damagedCount: 0, notes: '' },
      { id: `INV-${Date.now()}-8`, name: 'ធុងសំរាម និងប្រដាប់បោស', unit: 'ឈុត', quantity: 2, goodCount: 2, damagedCount: 0, notes: '' },
    ];
    saveInventoryItems([...inventoryItems, ...defaultItems]);
  };

  const [trackSheetMonth, setTrackSheetMonth] = useState<string>(allAttendanceMonths[0] || 'វិច្ឆិកា');
  useEffect(() => {
    if (allAttendanceMonths.length > 0 && !allAttendanceMonths.includes(trackSheetMonth)) {
      setTrackSheetMonth(allAttendanceMonths[0]);
    }
  }, [allAttendanceMonths, trackSheetMonth]);

  // SCORES RECORDING SAVE (Monthly)
  const handleSaveScoresMatrix = () => {
    let updatedScores = [...studentScores];

    classStudents.forEach(s => {
      const localMap = editingScoresLocal[s.id] || {};
      const scoreObj: { [id: string]: number } = {};
      
      config.subjects.forEach(sub => {
        if (sub.isActive && localMap[sub.id] !== undefined && localMap[sub.id] !== '') {
          const parsed = parseFloat(localMap[sub.id]);
          if (!isNaN(parsed)) {
            scoreObj[sub.id] = parsed;
          }
        }
      });

      const idx = updatedScores.findIndex(x => x.studentId === s.id && x.month === selectedScoreMonth);
      if (idx > -1) {
        updatedScores[idx] = {
          ...updatedScores[idx],
          scores: scoreObj,
        };
      } else {
        updatedScores.push({
          id: `SC-${Date.now()}-${s.id}`,
          studentId: s.id,
          classroomId: classroom.id,
          month: selectedScoreMonth,
          scores: scoreObj,
        });
      }
    });

    onUpdateScores(updatedScores);
    setScoreSaveToast(`រក្សាទុកពិន្ទុប្រចាំខែ «${selectedScoreMonth}» រួចរាល់!`);
    setTimeout(() => setScoreSaveToast(null), 3000);
  };

  // SCORES RECORDING SAVE (Semester Exam)
  const handleSaveSemesterScoresMatrix = () => {
    let updatedScores = [...studentScores];

    const semSubs = config.semesterSubjects || config.subjects;
    classStudents.forEach(s => {
      const localMap = editingSemesterScoresLocal[s.id] || {};
      const scoreObj: { [id: string]: number } = {};
      
      semSubs.forEach(sub => {
        if (sub.isActive && localMap[sub.id] !== undefined && localMap[sub.id] !== '') {
          const parsed = parseFloat(localMap[sub.id]);
          if (!isNaN(parsed)) {
            scoreObj[sub.id] = parsed;
          }
        }
      });

      const idx = updatedScores.findIndex(x => x.studentId === s.id && x.month === selectedSemester);
      if (idx > -1) {
        updatedScores[idx] = {
          ...updatedScores[idx],
          scores: scoreObj,
        };
      } else {
        updatedScores.push({
          id: `SC-${Date.now()}-${s.id}-${selectedSemester}`,
          studentId: s.id,
          classroomId: classroom.id,
          month: selectedSemester,
          scores: scoreObj,
        });
      }
    });

    onUpdateScores(updatedScores);
    setScoreSaveToast(`រក្សាទុកពិន្ទុប្រឡង «${selectedSemester}» រួចរាល់!`);
    setTimeout(() => setScoreSaveToast(null), 3000);
  };

  // MATH CALCULATOR ENGINE FOR ANALYSIS
  const activeConfigMonths = config.activeMonthsForAverage;
  const activeMonthlySubjects = useMemo(() => config.subjects.filter(s => s.isActive), [config]);
  const monthlyTotalCoefficients = useMemo(() => {
    const sum = activeMonthlySubjects.reduce((acc, s) => {
      const coeff = s.maxScore ? s.maxScore / 50 : s.coefficient;
      return acc + coeff;
    }, 0);
    return parseFloat(sum.toFixed(2));
  }, [activeMonthlySubjects]);

  const activeSemesterSubjects = useMemo(
    () => (config.semesterSubjects || config.subjects).filter(s => s.isActive),
    [config]
  );
  const semesterTotalCoefficients = useMemo(() => {
    const sum = activeSemesterSubjects.reduce((acc, s) => {
      const coeff = s.maxScore ? s.maxScore / 50 : s.coefficient;
      return acc + coeff;
    }, 0);
    return parseFloat(sum.toFixed(2));
  }, [activeSemesterSubjects]);

  const activeAnnualSubjects = useMemo(() => {
    const seenIds = new Set<string>();
    const combined: SubjectConfig[] = [];
    [...activeSemesterSubjects, ...activeMonthlySubjects].forEach(sub => {
      if (!seenIds.has(sub.id)) {
        seenIds.add(sub.id);
        combined.push(sub);
      }
    });
    return combined;
  }, [activeSemesterSubjects, activeMonthlySubjects]);

  const activeResultsSubjects = useMemo(() => {
    if (resultsPeriodType === 'monthly') return activeMonthlySubjects;
    if (resultsPeriodType === 'sem1' || resultsPeriodType === 'sem2') return activeSemesterSubjects;
    return activeAnnualSubjects;
  }, [resultsPeriodType, activeMonthlySubjects, activeSemesterSubjects, activeAnnualSubjects]);

  // Grading scale helper synced with GradingSettings
  const getGradeFromAverage = (avg: number): string => {
    if (avg <= 0) return '-';
    try {
      const activeScale = (localStorage.getItem('active_grading_scale_v1') as 'english6' | 'khmer6' | 'khmer4') || 'english6';
      const savedConfigRaw = localStorage.getItem('secondary_school_grading_config_v1');
      if (savedConfigRaw) {
        const savedConfig = JSON.parse(savedConfigRaw);
        const table = savedConfig[activeScale];
        if (Array.isArray(table)) {
          for (const item of table) {
            const min = parseFloat(item.minScore);
            const max = parseFloat(item.maxScore);
            if (!isNaN(min) && !isNaN(max) && avg >= min && avg <= max) {
              return item.grade;
            }
          }
        }
      }
    } catch {
      // Fallback to default scale below
    }
    if (avg >= 45) return 'A';
    if (avg >= 40) return 'B';
    if (avg >= 35) return 'C';
    if (avg >= 30) return 'D';
    if (avg >= 25) return 'E';
    return 'F';
  };

  // Live Monthly Rankings from current editingScoresLocal
  const monthlyLiveSummary = useMemo(() => {
    const denom = monthlyTotalCoefficients || 1;
    const rows = classStudents.map(s => {
      const localMap = editingScoresLocal[s.id] || {};
      let total = 0;
      let hasAny = false;
      activeMonthlySubjects.forEach(sub => {
        const raw = localMap[sub.id];
        if (raw !== undefined && raw !== '') {
          const val = parseFloat(raw);
          if (!isNaN(val)) {
            total += val;
            hasAny = true;
          }
        }
      });
      const average = hasAny ? parseFloat((total / denom).toFixed(2)) : 0;
      return {
        studentId: s.id,
        total: parseFloat(total.toFixed(2)),
        average,
        hasAny,
      };
    });

    const sortedAvgs = [...rows].filter(r => r.hasAny).sort((a, b) => b.average - a.average);
    const rankMap: { [id: string]: number | null } = {};
    rows.forEach(r => {
      if (!r.hasAny) {
        rankMap[r.studentId] = null;
      } else {
        const firstIdx = sortedAvgs.findIndex(x => x.average === r.average);
        rankMap[r.studentId] = firstIdx >= 0 ? firstIdx + 1 : null;
      }
    });

    const summaryMap: { [id: string]: { total: number; average: number; rank: number | null; grade: string; hasAny: boolean } } = {};
    rows.forEach(r => {
      summaryMap[r.studentId] = {
        total: r.total,
        average: r.average,
        rank: rankMap[r.studentId],
        grade: r.hasAny ? getGradeFromAverage(r.average) : '-',
        hasAny: r.hasAny,
      };
    });
    return summaryMap;
  }, [classStudents, editingScoresLocal, activeMonthlySubjects, monthlyTotalCoefficients]);

  // Helper to compute monthly average for a student across a list of months
  const getStudentMonthsAverage = (studentId: string, monthsList: string[]): { avg: number; count: number } => {
    const denom = monthlyTotalCoefficients || 1;
    let sumMonthlyAvgs = 0;
    let count = 0;
    monthsList.forEach(mon => {
      const rec = studentScores.find(sc => sc.studentId === studentId && sc.month === mon);
      if (!rec) return;
      let monthTotal = 0;
      let hasAny = false;
      activeMonthlySubjects.forEach(sub => {
        const val = rec.scores[sub.id];
        if (val !== undefined) {
          monthTotal += val;
          hasAny = true;
        }
      });
      if (hasAny) {
        sumMonthlyAvgs += monthTotal / denom;
        count++;
      }
    });
    return {
      avg: count > 0 ? parseFloat((sumMonthlyAvgs / count).toFixed(2)) : 0,
      count,
    };
  };

  // Helper to compute semester exam average from stored studentScores
  const getStudentSemesterExamAvg = (studentId: string, sem: 'ឆមាសទី១' | 'ឆមាសទី២'): { total: number; examAvg: number; hasExam: boolean } => {
    const denom = semesterTotalCoefficients || 1;
    const rec = studentScores.find(sc => sc.studentId === studentId && sc.month === sem);
    if (!rec) return { total: 0, examAvg: 0, hasExam: false };
    let total = 0;
    let hasExam = false;
    activeSemesterSubjects.forEach(sub => {
      const val = rec.scores[sub.id];
      if (val !== undefined) {
        total += val;
        hasExam = true;
      }
    });
    return {
      total: parseFloat(total.toFixed(2)),
      examAvg: hasExam ? parseFloat((total / denom).toFixed(2)) : 0,
      hasExam,
    };
  };

  // Live Semester Summary from editingSemesterScoresLocal + monthly averages in that semester
  const semesterLiveSummary = useMemo(() => {
    const denom = semesterTotalCoefficients || 1;
    const semMonths = selectedSemester === 'ឆមាសទី១' ? config.semester1Months : config.semester2Months;
    const rows = classStudents.map(s => {
      const localMap = editingSemesterScoresLocal[s.id] || {};
      let examTotal = 0;
      let hasExam = false;
      activeSemesterSubjects.forEach(sub => {
        const raw = localMap[sub.id];
        if (raw !== undefined && raw !== '') {
          const val = parseFloat(raw);
          if (!isNaN(val)) {
            examTotal += val;
            hasExam = true;
          }
        }
      });
      const examAvg = hasExam ? parseFloat((examTotal / denom).toFixed(2)) : 0;
      const monthlyRes = getStudentMonthsAverage(s.id, semMonths);
      const hasMonthly = monthlyRes.count > 0;
      let semAvg = 0;
      if (hasExam && hasMonthly) {
        semAvg = parseFloat(((examAvg + monthlyRes.avg) / 2).toFixed(2));
      } else if (hasExam) {
        semAvg = examAvg;
      } else if (hasMonthly) {
        semAvg = monthlyRes.avg;
      }
      return {
        studentId: s.id,
        examTotal: parseFloat(examTotal.toFixed(2)),
        examAvg,
        monthlyAvg: monthlyRes.avg,
        semAvg,
        hasAny: hasExam || hasMonthly,
      };
    });

    const sorted = [...rows].filter(r => r.hasAny).sort((a, b) => b.semAvg - a.semAvg);
    const summaryMap: {
      [id: string]: {
        examTotal: number;
        examAvg: number;
        monthlyAvg: number;
        semAvg: number;
        rank: number | null;
        grade: string;
        hasAny: boolean;
      };
    } = {};

    rows.forEach(r => {
      const firstIdx = r.hasAny ? sorted.findIndex(x => x.semAvg === r.semAvg) : -1;
      summaryMap[r.studentId] = {
        examTotal: r.examTotal,
        examAvg: r.examAvg,
        monthlyAvg: r.monthlyAvg,
        semAvg: r.semAvg,
        rank: firstIdx >= 0 ? firstIdx + 1 : null,
        grade: r.hasAny ? getGradeFromAverage(r.semAvg) : '-',
        hasAny: r.hasAny,
      };
    });
    return summaryMap;
  }, [classStudents, editingSemesterScoresLocal, activeMonthlySubjects, monthlyTotalCoefficients, activeSemesterSubjects, semesterTotalCoefficients, selectedSemester, config, studentScores]);

  // Annual Average Report per MoEYS directive: (Sem 1 Avg + Sem 2 Avg) / 2
  const annualReport = useMemo(() => {
    const rows = classStudents.map(student => {
      const s1Months = getStudentMonthsAverage(student.id, config.semester1Months);
      const s1Exam = getStudentSemesterExamAvg(student.id, 'ឆមាសទី១');
      const hasS1 = s1Months.count > 0 || s1Exam.hasExam;
      const sem1Avg = s1Months.count > 0 && s1Exam.hasExam
        ? parseFloat(((s1Months.avg + s1Exam.examAvg) / 2).toFixed(2))
        : s1Exam.hasExam
          ? s1Exam.examAvg
          : s1Months.avg;

      const s2Months = getStudentMonthsAverage(student.id, config.semester2Months);
      const s2Exam = getStudentSemesterExamAvg(student.id, 'ឆមាសទី២');
      const hasS2 = s2Months.count > 0 || s2Exam.hasExam;
      const sem2Avg = s2Months.count > 0 && s2Exam.hasExam
        ? parseFloat(((s2Months.avg + s2Exam.examAvg) / 2).toFixed(2))
        : s2Exam.hasExam
          ? s2Exam.examAvg
          : s2Months.avg;

      const hasAnnual = hasS1 || hasS2;
      const annualAvg = hasS1 && hasS2
        ? parseFloat(((sem1Avg + sem2Avg) / 2).toFixed(2))
        : hasS1
          ? sem1Avg
          : sem2Avg;

      return {
        student,
        s1MonthlyAvg: s1Months.avg,
        s1ExamAvg: s1Exam.examAvg,
        sem1Avg,
        hasS1,
        s2MonthlyAvg: s2Months.avg,
        s2ExamAvg: s2Exam.examAvg,
        sem2Avg,
        hasS2,
        annualAvg,
        hasAnnual,
        grade: hasAnnual ? getGradeFromAverage(annualAvg) : '-',
        isPassed: annualAvg >= 25,
      };
    });

    const sorted = [...rows].filter(r => r.hasAnnual).sort((a, b) => b.annualAvg - a.annualAvg);
    return rows.map(r => {
      const rankIdx = r.hasAnnual ? sorted.findIndex(x => x.annualAvg === r.annualAvg) : -1;
      return {
        ...r,
        rank: rankIdx >= 0 ? rankIdx + 1 : null,
      };
    });
  }, [classStudents, studentScores, config, activeMonthlySubjects, monthlyTotalCoefficients, activeSemesterSubjects, semesterTotalCoefficients]);

  // Attendance counter helper per period
  const getStudentAttendanceCounts = (studentId: string, period: 'monthly' | 'sem1' | 'sem2' | 'annual', monthName: string) => {
    const sem1Att = config.semester1AttendanceMonths || config.semester1Months;
    const sem2Att = config.semester2AttendanceMonths || config.semester2Months;
    const filtered = studentAttendance.filter(a => {
      if (a.studentId !== studentId) return false;
      if (period === 'monthly') return a.month === monthName;
      if (period === 'sem1') return a.semester === 'ឆមាសទី១' || sem1Att.includes(a.month);
      if (period === 'sem2') return a.semester === 'ឆមាសទី២' || sem2Att.includes(a.month);
      return true;
    });
    const excused = filtered.filter(a => a.status === 'អវត្តមានមានច្បាប់').length;
    const unexcused = filtered.filter(a => a.status === 'អវត្តមានគ្មានច្បាប់').length;
    return { excused, unexcused, totalAbsent: excused + unexcused };
  };

  // Unified MoEYS Academic Results Report for the selected resultsPeriodType
  const resultsPeriodLabel = useMemo(() => {
    if (resultsPeriodType === 'monthly') return `ប្រចាំខែ ${resultsMonth}`;
    if (resultsPeriodType === 'sem1') return 'ប្រចាំឆមាសទី១';
    if (resultsPeriodType === 'sem2') return 'ប្រចាំឆមាសទី២';
    return 'ប្រចាំឆ្នាំ';
  }, [resultsPeriodType, resultsMonth]);

  const resultsPeriodReport = useMemo(() => {
    const monthlyDenom = monthlyTotalCoefficients || 1;
    const rows = classStudents.map(student => {
      const subjectScores: { [subjId: string]: number | null } = {};
      let totalPoints = 0;
      let average = 0;
      let hasData = false;

      if (resultsPeriodType === 'monthly') {
        const rec = studentScores.find(sc => sc.studentId === student.id && sc.month === resultsMonth);
        activeMonthlySubjects.forEach(sub => {
          const val = rec?.scores[sub.id];
          if (val !== undefined) {
            subjectScores[sub.id] = val;
            totalPoints += val;
            hasData = true;
          } else {
            subjectScores[sub.id] = null;
          }
        });
        average = hasData ? parseFloat((totalPoints / monthlyDenom).toFixed(2)) : 0;
      } else if (resultsPeriodType === 'sem1' || resultsPeriodType === 'sem2') {
        const semLabel = resultsPeriodType === 'sem1' ? 'ឆមាសទី១' : 'ឆមាសទី២';
        const semMonths = resultsPeriodType === 'sem1' ? config.semester1Months : config.semester2Months;
        const examRes = getStudentSemesterExamAvg(student.id, semLabel);
        const monthlyRes = getStudentMonthsAverage(student.id, semMonths);
        const examRec = studentScores.find(sc => sc.studentId === student.id && sc.month === semLabel);

        activeSemesterSubjects.forEach(sub => {
          const examVal = examRes.hasExam ? examRec?.scores[sub.id] : undefined;
          if (examVal !== undefined) {
            subjectScores[sub.id] = examVal;
            totalPoints += examVal;
          } else {
            let sumM = 0;
            let cntM = 0;
            semMonths.forEach(m => {
              const mRec = studentScores.find(sc => sc.studentId === student.id && sc.month === m);
              if (mRec && mRec.scores[sub.id] !== undefined) {
                sumM += mRec.scores[sub.id];
                cntM++;
              }
            });
            subjectScores[sub.id] = cntM > 0 ? parseFloat((sumM / cntM).toFixed(2)) : null;
            if (!examRes.hasExam && cntM > 0) {
              totalPoints += sumM / cntM;
            }
          }
        });

        hasData = examRes.hasExam || monthlyRes.count > 0;
        if (examRes.hasExam && monthlyRes.count > 0) {
          average = parseFloat(((examRes.examAvg + monthlyRes.avg) / 2).toFixed(2));
        } else if (examRes.hasExam) {
          average = examRes.examAvg;
        } else if (monthlyRes.count > 0) {
          average = monthlyRes.avg;
        }
      } else {
        // annual
        const annItem = annualReport.find(a => a.student.id === student.id);
        const allPeriods = [...config.semester1Months, 'ឆមាសទី១', ...config.semester2Months, 'ឆមាសទី២'];
        activeAnnualSubjects.forEach(sub => {
          let sSum = 0;
          let sCnt = 0;
          allPeriods.forEach(p => {
            const pRec = studentScores.find(sc => sc.studentId === student.id && sc.month === p);
            if (pRec && pRec.scores[sub.id] !== undefined) {
              sSum += pRec.scores[sub.id];
              sCnt++;
            }
          });
          const subVal = sCnt > 0 ? parseFloat((sSum / sCnt).toFixed(2)) : null;
          subjectScores[sub.id] = subVal;
          if (subVal !== null) totalPoints += subVal;
        });
        hasData = annItem?.hasAnnual || false;
        average = annItem?.annualAvg || 0;
      }

      const att = getStudentAttendanceCounts(student.id, resultsPeriodType, resultsMonth);
      return {
        student,
        subjectScores,
        totalPoints: parseFloat(totalPoints.toFixed(2)),
        average,
        hasData,
        grade: hasData ? getGradeFromAverage(average) : '-',
        isPassed: hasData && average >= 25,
        attendance: att,
      };
    });

    const rankedPool = [...rows].filter(r => r.hasData).sort((a, b) => b.average - a.average);
    const rankedRows = rows.map(r => {
      const rankIdx = r.hasData ? rankedPool.findIndex(x => x.average === r.average) : -1;
      return {
        ...r,
        rank: rankIdx >= 0 ? rankIdx + 1 : null,
      };
    });

    return [...rankedRows].sort((a, b) => {
      if (a.rank !== null && b.rank !== null) return a.rank - b.rank;
      if (a.rank !== null) return -1;
      if (b.rank !== null) return 1;
      return (Number(a.student.rollNumber) || 999) - (Number(b.student.rollNumber) || 999);
    });
  }, [classStudents, studentScores, studentAttendance, resultsPeriodType, resultsMonth, activeMonthlySubjects, monthlyTotalCoefficients, activeSemesterSubjects, activeAnnualSubjects, config, annualReport]);

  // Honor roll students (top 5 or average >= 38)
  const honorRollStudents = useMemo(() => {
    const withData = resultsPeriodReport.filter(r => r.hasData && r.rank !== null);
    if (honorFilterMode === 'top5') {
      return withData.filter(r => (r.rank ?? 999) <= 5);
    }
    return withData.filter(r => r.average >= 38);
  }, [resultsPeriodReport, honorFilterMode]);

  // Subject-by-subject student count & grade distribution
  const subjectStatsReport = useMemo(() => {
    const getGradeBucket = (norm50: number): 'A' | 'B' | 'C' | 'D' | 'E' | 'F' => {
      if (norm50 >= 45) return 'A';
      if (norm50 >= 40) return 'B';
      if (norm50 >= 35) return 'C';
      if (norm50 >= 30) return 'D';
      if (norm50 >= 25) return 'E';
      return 'F';
    };

    return activeResultsSubjects.map(sub => {
      const mx = sub.maxScore || (sub.coefficient * 50) || 50;
      let totalCount = 0;
      let femaleCount = 0;
      let passedTotal = 0;
      let passedFemale = 0;
      let failedTotal = 0;
      let failedFemale = 0;
      let scoreSum = 0;
      const grades = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };

      resultsPeriodReport.forEach(r => {
        const val = r.subjectScores[sub.id];
        if (val === null || val === undefined) return;
        const isFemale = r.student.gender === 'ស្រី';
        totalCount++;
        if (isFemale) femaleCount++;
        scoreSum += val;

        const norm50 = (val / mx) * 50;
        const bucket = getGradeBucket(norm50);
        grades[bucket]++;

        if (norm50 >= 25) {
          passedTotal++;
          if (isFemale) passedFemale++;
        } else {
          failedTotal++;
          if (isFemale) failedFemale++;
        }
      });

      return {
        subject: sub,
        maxScore: mx,
        totalCount,
        femaleCount,
        grades,
        passedTotal,
        passedFemale,
        failedTotal,
        failedFemale,
        passRate: totalCount > 0 ? parseFloat(((passedTotal / totalCount) * 100).toFixed(1)) : 0,
        meanScore: totalCount > 0 ? parseFloat((scoreSum / totalCount).toFixed(2)) : 0,
      };
    });
  }, [activeResultsSubjects, resultsPeriodReport]);

  // STUDENT ATTENDANCE LOCAL CONTROLLER
  const sem1AttendanceMonths = useMemo(() => config.semester1AttendanceMonths || config.semester1Months, [config]);
  const sem2AttendanceMonths = useMemo(() => config.semester2AttendanceMonths || config.semester2Months, [config]);

  const handleMarkStudentAttendance = (studentId: string, status: typeof studentAttendance[0]['status'], noteValue?: string) => {
    const semester: 'ឆមាសទី១' | 'ឆមាសទី២' = sem1AttendanceMonths.includes(selectedAttendanceMonth) ? 'ឆមាសទី១' : 'ឆមាសទី២';

    const todayRosterIdx = studentAttendance.findIndex(a => 
      a.studentId === studentId && 
      a.date === attendanceDate
    );
    const updated = [...studentAttendance];

    if (todayRosterIdx > -1) {
      updated[todayRosterIdx] = {
        ...updated[todayRosterIdx],
        month: selectedAttendanceMonth,
        semester,
        status,
        notes: noteValue !== undefined ? noteValue : (updated[todayRosterIdx].notes || ''),
      };
    } else {
      updated.push({
        id: `SATT-${Date.now()}-${studentId}`,
        studentId,
        classroomId: classroom.id,
        date: attendanceDate,
        month: selectedAttendanceMonth,
        semester,
        status,
        notes: noteValue || '',
      });
    }

    onUpdateAttendance(updated);
  };

  const handleMarkAllAttendancePresent = () => {
    const semester: 'ឆមាសទី១' | 'ឆមាសទី២' = sem1AttendanceMonths.includes(selectedAttendanceMonth) ? 'ឆមាសទី១' : 'ឆមាសទី២';
    let updated = [...studentAttendance];

    classStudents.forEach(s => {
      const idx = updated.findIndex(a => a.studentId === s.id && a.date === attendanceDate);
      if (idx > -1) {
        updated[idx] = {
          ...updated[idx],
          month: selectedAttendanceMonth,
          semester,
          status: 'វត្តមាន',
        };
      } else {
        updated.push({
          id: `SATT-${Date.now()}-${s.id}`,
          studentId: s.id,
          classroomId: classroom.id,
          date: attendanceDate,
          month: selectedAttendanceMonth,
          semester,
          status: 'វត្តមាន',
          notes: '',
        });
      }
    });

    onUpdateAttendance(updated);
  };

  return (
    <div id="classroom-details-roster" className={`space-y-6 ${activeTab === 'register' ? 'flex-1 flex flex-col h-full min-h-0' : 'flex-1 overflow-y-auto min-h-0 h-full scrollbar-thin pr-1'}`}>
      {/* 2. REGISTER TAB - LIST OF CLASSROOM STUDENTS */}
      {activeTab === 'register' && (
        <div className="bg-white p-4 sm:p-6 rounded-xl sm:rounded-2xl border border-slate-200 shadow-xs space-y-5 animate-fade-in text-slate-755 w-full max-w-full overflow-hidden flex-1 flex flex-col min-h-0">
          {/* Integrated Header Container */}
          <div className="border-b border-slate-100 pb-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 w-full">
            {/* Title */}
            <h2 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <Users className="w-5 h-5 text-teal-600" />
              បញ្ជីឈ្មោះសិស្ស {toArabicClassnameWithPrefix(classroom.name)}
            </h2>
            
            {/* Controls Container */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between xl:justify-end gap-3 w-full xl:w-auto">
              
              {/* Left Group: Search box */}
              <div className="flex flex-row items-center gap-2 w-full sm:w-auto min-w-0">
                {/* Search box */}
                <div className="relative flex-1 sm:w-44 xl:w-48 sm:shrink-0 min-w-0">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Search className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="ស្វែងរកសិស្ស"
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="block w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-1 focus:ring-teal-500 outline-none font-medium"
                  />
                </div>
              </div>

            </div>
          </div>

          {/* Students Table */}
          <div className="border border-slate-200 rounded-xl shadow-xs flex-1 flex flex-col overflow-hidden min-h-0 w-full max-w-full">
            <div className="flex-1 overflow-y-auto overflow-x-auto min-h-0 scrollbar-thin">
              <table className="w-full text-left border-collapse table-auto whitespace-nowrap">
                <thead className="sticky top-0 z-20 bg-emerald-700 whitespace-nowrap text-white">
                  <tr className="bg-emerald-700 text-white font-bold text-xs uppercase whitespace-nowrap" id="students-list-th-row">
                    <th className="w-[70px] min-w-[70px] max-w-[70px] px-4 py-3 text-center bg-emerald-700 whitespace-nowrap border-l border-r border-b border-white/30 sticky left-0 z-30" rowSpan={2}>ល.រ</th>
                    <th className="w-[110px] min-w-[110px] max-w-[110px] px-4 py-3 text-center bg-emerald-700 whitespace-nowrap border-r border-b border-white/30 sticky left-[70px] z-30" rowSpan={2}>អត្តលេខ</th>
                    <th className="w-[180px] min-w-[180px] max-w-[180px] px-4 py-3 text-center bg-emerald-700 relative select-none whitespace-nowrap border-r border-b border-white/30 sticky left-[180px] z-30" rowSpan={2}>គោត្តនាម-នាម</th>
                    <th className="px-4 py-3 bg-emerald-700 whitespace-nowrap border-r border-b border-white/30" rowSpan={2}>ឈ្មោះឡាតាំង</th>
                    <th className="px-3 py-3 text-center bg-emerald-700 whitespace-nowrap border-r border-b border-white/30" rowSpan={2}>ភេទ</th>
                    <th className="px-4 py-3 text-center bg-emerald-700 whitespace-nowrap border-r border-b border-white/30" rowSpan={2}>ថ្ងៃខែឆ្នាំកំណើត</th>
                    <th className="px-4 py-3 text-center bg-emerald-700 whitespace-nowrap border-r border-b border-white/30" rowSpan={2}>អាយុ</th>
                    <th className="px-4 py-3 bg-emerald-700 whitespace-nowrap border-r border-b border-white/30" rowSpan={2}>ថ្នាក់</th>
                    <th 
                      colSpan={4} 
                      className="px-4 py-2 text-center bg-emerald-700 border-r border-b border-white/30 font-bold whitespace-nowrap"
                      style={{ fontFamily: '"Khmer OS Siemreap", "Siemreap", sans-serif' }}
                    >
                      ទីកន្លែងកំណើត
                    </th>
                    <th className="px-4 py-3 bg-emerald-700 whitespace-nowrap border-r border-b border-white/30" rowSpan={2}>បញ្ហារបស់សិស្ស</th>
                    <th className="px-4 py-3 bg-emerald-700 whitespace-nowrap border-r border-b border-white/30" rowSpan={2}>ស្ថានភាពសិស្ស</th>
                    <th className="px-4 py-3 bg-emerald-700 whitespace-nowrap border-r border-b border-white/30" rowSpan={2}>ប្រភេទសិស្ស</th>
                    <th className="px-4 py-3 bg-emerald-700 whitespace-nowrap border-r border-b border-white/30" rowSpan={2}>ជនជាតិដើមភាគតិច</th>
                    
                    <th 
                      colSpan={4} 
                      className="px-4 py-2 text-center bg-emerald-700 border-r border-b border-white/30 font-bold whitespace-nowrap"
                      style={{ fontFamily: '"Khmer OS Siemreap", "Siemreap", sans-serif' }}
                    >
                      ប្រឡងសញ្ញាបត្រមធ្យមសិក្សាបឋមភូមិ
                    </th>

                    {/* បន្ថែមជួរឈរ "អតីតសិស្ស" មាន ២ ជួរឈរតូច */}
                    <th 
                      colSpan={2} 
                      className="px-4 py-2 text-center bg-emerald-700 border-r border-b border-white/30 font-bold whitespace-nowrap"
                      style={{ fontFamily: '"Khmer OS Siemreap", "Siemreap", sans-serif' }}
                    >
                      អតីតសិស្ស
                    </th>

                    <th className="px-4 py-3 bg-emerald-700 whitespace-nowrap border-r border-b border-white/30" rowSpan={2}>ឈ្មោះឪពុក</th>
                    <th className="px-4 py-3 bg-emerald-700 whitespace-nowrap border-r border-b border-white/30" rowSpan={2}>មុខរបរឪពុក</th>
                    <th className="px-4 py-3 bg-emerald-700 whitespace-nowrap border-r border-b border-white/30" rowSpan={2}>ឈ្មោះម្ដាយ</th>
                    <th className="px-4 py-3 bg-emerald-700 whitespace-nowrap border-r border-b border-white/30" rowSpan={2}>មុខរបរម្ដាយ</th>
                    <th className="px-4 py-3 bg-emerald-700 whitespace-nowrap border-r border-b border-white/30" rowSpan={2}>លេខទូរស័ព្ទអាណាព្យាបាល</th>
                    <th 
                      colSpan={4} 
                      className="px-4 py-2 text-center bg-emerald-700 border-r border-b border-white/30 font-bold whitespace-nowrap"
                      style={{ fontFamily: '"Khmer OS Siemreap", "Siemreap", sans-serif' }}
                    >
                      ទីលំនៅបច្ចុប្បន្ន
                    </th>
                    <th className="px-4 py-3 text-center bg-emerald-700 whitespace-nowrap border-b border-white/30" rowSpan={2}>សកម្មភាព</th>
                  </tr>
                  <tr className="bg-emerald-700 text-white font-bold text-[10px] uppercase border-b border-white/30 whitespace-nowrap">
                    {/* ទីកន្លែងកំណើត sub-headers */}
                    <th className="px-3 py-1.5 text-center border-r border-b border-white/30 whitespace-nowrap" style={{ fontFamily: '"Khmer OS Siemreap", "Siemreap", sans-serif' }}>រាជធានី/ខេត្ត</th>
                    <th className="px-3 py-1.5 text-center border-r border-b border-white/30 whitespace-nowrap" style={{ fontFamily: '"Khmer OS Siemreap", "Siemreap", sans-serif' }}>ស្រុក/ក្រុង/ខណ្ឌ</th>
                    <th className="px-3 py-1.5 text-center border-r border-b border-white/30 whitespace-nowrap" style={{ fontFamily: '"Khmer OS Siemreap", "Siemreap", sans-serif' }}>ឃុំ/សង្កាត់</th>
                    <th className="px-3 py-1.5 text-center border-r border-b border-white/30 whitespace-nowrap" style={{ fontFamily: '"Khmer OS Siemreap", "Siemreap", sans-serif' }}>ភូមិ</th>

                    {/* ប្រឡងសញ្ញាបត្រ sub-headers */}
                    <th className="px-3 py-1.5 text-center border-r border-b border-white/30 whitespace-nowrap" style={{ fontFamily: '"Khmer OS Siemreap", "Siemreap", sans-serif' }}>សម័យប្រឡង</th>
                    <th className="px-3 py-1.5 text-center border-r border-b border-white/30 whitespace-nowrap" style={{ fontFamily: '"Khmer OS Siemreap", "Siemreap", sans-serif' }}>មណ្ឌលប្រឡង</th>
                    <th className="px-3 py-1.5 text-center border-r border-b border-white/30 whitespace-nowrap" style={{ fontFamily: '"Khmer OS Siemreap", "Siemreap", sans-serif' }}>លេខបន្ទប់</th>
                    <th className="px-3 py-1.5 text-center border-r border-b border-white/30 whitespace-nowrap" style={{ fontFamily: '"Khmer OS Siemreap", "Siemreap", sans-serif' }}>លេខតុ</th>

                    {/* អតីតសិស្ស sub-headers */}
                    <th className="px-3 py-1.5 text-center border-r border-b border-white/30 whitespace-nowrap" style={{ fontFamily: '"Khmer OS Siemreap", "Siemreap", sans-serif' }}>សាលារៀន</th>
                    <th className="px-3 py-1.5 text-center border-r border-b border-white/30 whitespace-nowrap" style={{ fontFamily: '"Khmer OS Siemreap", "Siemreap", sans-serif' }}>ថ្នាក់ទី</th>

                    {/* ទីលំនៅបច្ចុប្បន្ន sub-headers */}
                    <th className="px-3 py-1.5 text-center border-r border-b border-white/30 whitespace-nowrap" style={{ fontFamily: '"Khmer OS Siemreap", "Siemreap", sans-serif' }}>រាជធានី/ខេត្ត</th>
                    <th className="px-3 py-1.5 text-center border-r border-b border-white/30 whitespace-nowrap" style={{ fontFamily: '"Khmer OS Siemreap", "Siemreap", sans-serif' }}>ស្រុក/ក្រុង/ខណ្ឌ</th>
                    <th className="px-3 py-1.5 text-center border-r border-b border-white/30 whitespace-nowrap" style={{ fontFamily: '"Khmer OS Siemreap", "Siemreap", sans-serif' }}>ឃុំ/សង្កាត់</th>
                    <th className="px-3 py-1.5 text-center border-r border-b border-white/30 whitespace-nowrap" style={{ fontFamily: '"Khmer OS Siemreap", "Siemreap", sans-serif' }}>ភូមិ</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={35} className="px-4 py-12 text-center text-slate-400 text-xs font-semibold">
                        រកមិនឃើញទិន្នន័យសិស្សានុសិស្សត្រូវបានកំណត់ឡើយ។
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((s, idx) => {
                      const cls = classrooms.find(c => c.id === s.classroomId);
                      return (
                        <tr 
                          key={s.id} 
                          className="border-b border-slate-200 transition-colors text-xs text-slate-700 font-medium group/row whitespace-nowrap hover:bg-slate-50/50"
                        >
                          <td className="w-[70px] min-w-[70px] max-w-[70px] px-4 py-3 text-center font-bold text-slate-400 whitespace-nowrap select-none border-l border-r border-slate-200 border-b border-slate-200 sticky left-0 z-10 bg-white">
                            {s.rollNumber}
                          </td>
                          <td className="w-[110px] min-w-[110px] max-w-[110px] px-4 py-3 text-center font-mono font-semibold text-teal-600 whitespace-nowrap border-r border-slate-200 border-b border-slate-200 sticky left-[70px] z-10 bg-white">{s.studentIdCard}</td>
                          <td className="w-[180px] min-w-[180px] max-w-[180px] px-4 py-3 font-bold text-slate-800 whitespace-nowrap border-r border-slate-200 border-b border-slate-200 sticky left-[180px] z-10 bg-white">
                            <div className="flex items-center gap-2 whitespace-nowrap">
                              {s.photoUrl ? (
                                <img 
                                  src={s.photoUrl} 
                                  alt="រូបថតសិស្ស" 
                                  className="w-6 h-6 rounded-full object-cover border border-slate-200 shrink-0"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[9px] text-white font-bold shrink-0 shadow-xs whitespace-nowrap ${
                                  s.gender === 'ប្រុស' ? 'bg-sky-500' : 'bg-pink-500'
                                }`}>
                                  {s.gender === 'ប្រុស' ? 'ប្រ' : 'ស្រ'}
                                </div>
                              )}
                              <span className="whitespace-nowrap">{s.nameKhmer}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 font-bold text-slate-600 font-mono whitespace-nowrap border-r border-slate-200 border-b border-slate-200">
                            {s.nameLatin || '-'}
                          </td>
                          <td className="px-3 py-3 text-center whitespace-nowrap border-r border-slate-200 border-b border-slate-200">
                            <span className={`text-xs font-bold whitespace-nowrap ${
                              s.gender === 'ប្រុស' ? 'text-sky-600' : 'text-pink-600'
                            }`}>
                              {s.gender || '-'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center text-slate-700 font-mono whitespace-nowrap border-r border-slate-200 border-b border-slate-200">
                            {s.dob ? s.dob.split('-').reverse().join('-') : '-'}
                          </td>
                          <td className="px-4 py-3 text-center text-slate-750 font-bold whitespace-nowrap border-r border-slate-200 border-b border-slate-200">
                            {calculateAge(s.dob, schoolInfo.studentAgeLimitDate) ? `${calculateAge(s.dob, schoolInfo.studentAgeLimitDate)} ឆ្នាំ` : '-'}
                          </td>
                          <td className="px-4 py-3 text-center whitespace-nowrap border-r border-slate-200 border-b border-slate-200">
                            <span className="font-bold text-slate-600 whitespace-nowrap">
                              {cls ? toArabicClassname(cls.name) : '-'}
                            </span>
                          </td>
                          {/* ៤ ជួរឈរទិន្នន័យ ទីកន្លែងកំណើត */}
                          <td className="px-3 py-3 text-center text-slate-700 font-bold border-r border-slate-200 border-b border-slate-200 whitespace-nowrap">
                            {s.pobProvince || '-'}
                          </td>
                          <td className="px-3 py-3 text-center text-slate-700 font-bold border-r border-slate-200 border-b border-slate-200 whitespace-nowrap">
                            {s.pobDistrict || '-'}
                          </td>
                          <td className="px-3 py-3 text-center text-slate-700 font-bold border-r border-slate-200 border-b border-slate-200 whitespace-nowrap">
                            {s.pobCommune || '-'}
                          </td>
                          <td className="px-3 py-3 text-center text-slate-700 font-bold border-r border-slate-200 border-b border-slate-200 whitespace-nowrap">
                            {s.pobVillage || '-'}
                          </td>
                          <td className="px-4 py-3 text-amber-700 font-bold whitespace-nowrap border-r border-slate-200 border-b border-slate-200">
                            {s.studentIssue || 'គ្មាន'}
                          </td>
                          <td className="px-4 py-3 text-center whitespace-nowrap border-r border-slate-200 border-b border-slate-200">
                            <span className={`font-bold whitespace-nowrap ${
                              s.studentStatus === 'ឈប់រៀន' ? 'text-rose-600' :
                              s.studentStatus === 'ផ្ទេរចេញ' ? 'text-amber-600' :
                              s.studentStatus === 'ព្យួរការសិក្សា' ? 'text-indigo-600' :
                              'text-emerald-600'
                            }`}>
                              {s.studentStatus || 'កំពុងរៀន'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center text-slate-800 font-bold whitespace-nowrap border-r border-slate-200 border-b border-slate-200">
                            {s.studentType || '-'}
                          </td>
                          <td className="px-4 py-3 text-center font-bold text-slate-600 whitespace-nowrap border-r border-slate-200 border-b border-slate-200">
                            {s.indigenousGroup || 'ទេ'}
                          </td>
                          
                          {/* ៤ ជួរឈរទិន្នន័យ ប្រឡងសញ្ញាបត្រមធ្យមសិក្សាបឋមភូមិ */}
                          <td className="px-3 py-3 text-center font-mono text-slate-700 border-r border-slate-200 border-b border-slate-200 whitespace-nowrap">
                            {s.diplomaExamSession ? s.diplomaExamSession.split('-').reverse().join('-') : '-'}
                          </td>
                          <td className="px-3 py-3 text-center text-slate-700 border-r border-slate-200 border-b border-slate-200 font-bold whitespace-nowrap">
                            {s.diplomaExamCenter || '-'}
                          </td>
                          <td className="px-3 py-3 text-center font-mono text-slate-700 border-r border-slate-200 border-b border-slate-200 font-bold whitespace-nowrap">
                            {s.diplomaExamRoom || '-'}
                          </td>
                          <td className="px-3 py-3 text-center font-mono text-slate-700 border-r border-slate-200 border-b border-slate-200 font-bold whitespace-nowrap">
                            {s.diplomaExamTable || '-'}
                          </td>

                          {/* ២ ជួរឈរទិន្នន័យ អតីតសិស្ស */}
                          <td className="px-3 py-3 text-center text-slate-700 border-r border-slate-200 border-b border-slate-200 font-bold whitespace-nowrap">
                            {s.formerSchool || '-'}
                          </td>
                          <td className="px-3 py-3 text-center text-slate-700 border-r border-slate-200 border-b border-slate-200 font-bold whitespace-nowrap">
                            {s.formerGrade || '-'}
                          </td>

                          <td className="px-4 py-3 text-slate-700 font-bold whitespace-nowrap border-r border-slate-200 border-b border-slate-200">
                            {s.fatherName || '-'}
                          </td>
                          <td className="px-4 py-3 text-slate-600 whitespace-nowrap border-r border-slate-200 border-b border-slate-200">
                            {s.fatherOccupation || '-'}
                          </td>
                          <td className="px-4 py-3 text-slate-700 font-bold whitespace-nowrap border-r border-slate-200 border-b border-slate-200">
                            {s.motherName || '-'}
                          </td>
                          <td className="px-4 py-3 text-slate-600 whitespace-nowrap border-r border-slate-200 border-b border-slate-200">
                            {s.motherOccupation || '-'}
                          </td>
                          <td className="px-4 py-3 text-center font-mono text-slate-700 font-bold whitespace-nowrap border-r border-slate-200 border-b border-slate-200">
                            {s.parentPhone || '-'}
                          </td>
                          {/* ៤ ជួរឈរទិន្នន័យ ទីលំនៅបច្ចុប្បន្ន */}
                          <td className="px-3 py-3 text-center text-slate-700 font-bold border-r border-slate-200 border-b border-slate-200 whitespace-nowrap">
                            {s.currentAddressProvince || '-'}
                          </td>
                          <td className="px-3 py-3 text-center text-slate-700 font-bold border-r border-slate-200 border-b border-slate-200 whitespace-nowrap">
                            {s.currentAddressDistrict || '-'}
                          </td>
                          <td className="px-3 py-3 text-center text-slate-700 font-bold border-r border-slate-200 border-b border-slate-200 whitespace-nowrap">
                            {s.currentAddressCommune || '-'}
                          </td>
                          <td className="px-3 py-3 text-center text-slate-700 font-bold border-r border-slate-200 border-b border-slate-200 whitespace-nowrap">
                            {s.currentAddressVillage || '-'}
                          </td>
                          <td className="px-4 py-3 text-center border-b border-slate-200">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => setViewingStudent(s)}
                                title="មើលព័ត៌មានលម្អិត"
                                className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 1. CONFIG START TAB - ព័ត៌មានគ្រូទទួលបន្ទុកថ្នាក់ */}
      {activeTab === 'config' && (
        <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm space-y-6">
          <div className="space-y-1 border-b border-slate-100 pb-4">
            <h2 className="font-bold text-slate-800 text-lg">ព័ត៌មានគ្រូទទួលបន្ទុកថ្នាក់</h2>
          </div>

          <div className="max-w-4xl mx-auto">
            {selectedTeacher ? (
              <div className="bg-gradient-to-br from-slate-50 to-slate-100/50 border border-slate-150 rounded-2xl p-6 md:p-8 space-y-6 shadow-xs">
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
                  {selectedTeacher.photoUrl ? (
                    <img
                      src={selectedTeacher.photoUrl}
                      alt={selectedTeacher.name}
                      referrerPolicy="no-referrer"
                      className="w-32 h-40 rounded-2xl object-contain bg-white border border-emerald-500 shadow-sm"
                    />
                  ) : (
                    <div className="w-32 h-40 rounded-2xl bg-white text-emerald-600 flex items-center justify-center text-5xl font-bold uppercase border border-emerald-500 shadow-sm">
                      {selectedTeacher.name.charAt(0)}
                    </div>
                  )}
                  <div className="text-center sm:text-left space-y-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-100/70 text-teal-800 font-bold text-[10px]">
                      គ្រូទទួលបន្ទុកថ្នាក់ផ្លូវការ
                    </span>
                    <div className="space-y-1">
                      <h3 className="font-bold text-slate-800 text-xl">
                        {selectedTeacher.name}
                      </h3>
                      {selectedTeacher.nameLatin && (
                        <div className={`font-mono text-sm font-bold uppercase tracking-wider ${
                          selectedTeacher.gender === 'ប្រុស' ? 'text-blue-600' : 'text-rose-500'
                        }`}>
                          {selectedTeacher.nameLatin}
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 font-medium">អត្តលេខបុគ្គលិក៖ {selectedTeacher.idNumber}</p>
                  </div>
                </div>

                <hr className="border-slate-200/60" />

                {/* Info Grid - 1 column on mobile, 2 columns on medium screens and up */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {/* Left Column: Personal info */}
                  <div className="bg-white p-4 rounded-xl border border-slate-100 space-y-3 shadow-xs">
                    <h5 className="font-bold text-emerald-800 border-b border-slate-100 pb-1.5 flex items-center gap-1.5 text-xs">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      ព័ត៌មានផ្ទាល់ខ្លួន
                    </h5>
                    <div className="grid grid-cols-3 gap-y-2 text-slate-600">
                      <span className="col-span-1 font-bold">ភេទ:</span>
                      <span className="col-span-2 text-slate-800 font-semibold">{selectedTeacher.gender}</span>

                      <span className="col-span-1 font-bold">ថ្ងៃខែឆ្នាំកំណើត:</span>
                      <span className="col-span-2 text-slate-800 font-semibold">{formatToDDMMYYYY(selectedTeacher.dob)}</span>
                      
                      <span className="col-span-1 font-bold">អាយុ:</span>
                      <span className="col-span-2 text-slate-800 font-semibold">{calculateTeacherAge(selectedTeacher.dob, schoolInfo.teacherAgeLimitDate) ? `${calculateTeacherAge(selectedTeacher.dob, schoolInfo.teacherAgeLimitDate)} ឆ្នាំ` : '-'}</span>
                      
                      <span className="col-span-1 font-bold">លេខទូរស័ព្ទ:</span>
                      <span className="col-span-2 text-slate-800 font-mono font-semibold">{selectedTeacher.phone || '-'}</span>

                      <span className="col-span-1 font-bold">ជនជាតិភាគតិច:</span>
                      <span className="col-span-2 text-slate-800 font-semibold">{selectedTeacher.ethnicity || 'ទេ'}</span>

                      <span className="col-span-1 font-bold">កម្រិតវប្បធម៌:</span>
                      <span className="col-span-2 text-slate-800 font-semibold">{selectedTeacher.educationLevel || '-'}</span>
                    </div>
                  </div>

                  {/* Right Column: Work info */}
                  <div className="bg-white p-4 rounded-xl border border-slate-100 space-y-3 shadow-xs">
                    <h5 className="font-bold text-emerald-800 border-b border-slate-100 pb-1.5 flex items-center gap-1.5 text-xs">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      ព័ត៌មានបម្រើការងារ
                    </h5>
                    <div className="grid grid-cols-3 gap-y-2 text-slate-600">
                      <span className="col-span-1 font-bold">ឯកទេស:</span>
                      <span className="col-span-2 text-slate-800 font-semibold">{selectedTeacher.subject}</span>
                      
                      <span className="col-span-1 font-bold">មុខវិជ្ជាបង្រៀន:</span>
                      <span className="col-span-2 text-slate-800 font-semibold">{selectedTeacher.teachingSubjects || '-'}</span>
                      
                      <span className="col-span-1 font-bold">បន្ទុកថ្នាក់:</span>
                      <span className="col-span-2 text-slate-800 font-bold" style={{ fontFamily: '"Khmer OS Siemreap", "Siemreap", sans-serif' }}>
                        {selectedTeacher.classCharge ? toArabicClassnameWithPrefix(selectedTeacher.classCharge) : '-'}
                      </span>

                      <span className="col-span-1 font-bold">ក្របខ័ណ្ឌ:</span>
                      <span className="col-span-2 text-slate-800 font-semibold">{selectedTeacher.framework || '-'}</span>

                      <span className="col-span-1 font-bold">កាំប្រាក់:</span>
                      <span className="col-span-2 text-slate-800 font-bold" style={{ fontFamily: '"Khmer OS Siemreap", "Siemreap", sans-serif' }}>
                        {selectedTeacher.salaryRank || '-'}
                      </span>

                      <span className="col-span-1 font-bold">ថ្ងៃចូលធ្វើការ:</span>
                      <span className="col-span-2 text-slate-800 font-semibold">{formatToDDMMYYYY(selectedTeacher.joinDate || '')}</span>

                      <span className="col-span-1 font-bold">ឆ្នាំបម្រើការ:</span>
                      <span className="col-span-2 text-slate-800 font-semibold">{calculateYearsOfService(selectedTeacher.joinDate, schoolInfo.teacherServiceLimitDate) ? `${calculateYearsOfService(selectedTeacher.joinDate, schoolInfo.teacherServiceLimitDate)} ឆ្នាំ` : '-'}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="min-h-[250px] border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center p-8 text-center space-y-3 bg-slate-50/50">
                <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 border border-slate-200">
                  <Users className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-slate-700 text-sm KhmerOS">មិនទាន់មានគ្រូទទួលបន្ទុកថ្នាក់នៅឡើយទេ</h4>
                <p className="text-xs text-slate-400 max-w-md leading-relaxed">
                  សូមចូលទៅកាន់ផ្នែក <span className="font-bold text-slate-600">«ព័ត៌មានគ្រូបង្រៀន»</span> រួចចុះឈ្មោះ ឬកែសម្រួលព័ត៌មានគ្រូបង្រៀនដោយកំណត់ជ្រើសរើស <span className="font-bold text-teal-600">«បន្ទុកថ្នាក់»</span> របស់គាត់ឱ្យមកថ្នាក់ <span className="font-bold text-teal-600">{toArabicClassnameWithPrefix(classroom.name)}</span> នេះ។
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. HOME TEACHER DUTIES - ភារកិច្ចគ្រូបន្ទុកថ្នាក់ */}
      {activeTab === 'tasks' && (
        <div className="space-y-5 animate-fade-in">
          {/* 3.1 វេនសម្អាត (Cleaning Duty Roster) */}
          {tasksSubTab === 'cleaning' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5 print:border-none print:shadow-none print:p-0">
              {/* Top Toolbar (Screen Only) */}
              <div className="print:hidden flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div className="space-y-1">
                  <h2 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-teal-600 shrink-0" />
                    <span>តារាងវេនសម្អាតប្រចាំសប្ដាហ៍ ({toArabicClassnameWithPrefix(classroom.name)})</span>
                  </h2>
                  <p className="text-slate-500 text-xs">
                    ចាត់តាំងក្រុមសិស្ស ប្រធានក្រុម និងភារកិច្ចសម្អាតពីថ្ងៃចន្ទ ដល់ថ្ងៃសៅរ៍
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleAutoAssignCleaningRoster}
                    disabled={classStudents.length === 0}
                    className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
                  >
                    <Users className="w-3.5 h-3.5" />
                    បែងចែកសិស្សស្វ័យប្រវត្តិ
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-xs transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    បោះពុម្ពតារាងវេន
                  </button>
                </div>
              </div>

              {/* Official MoEYS Print Header */}
              <div className="hidden print:block space-y-2 mb-4">
                <div className="text-center space-y-0.5">
                  <p className="text-xs font-extrabold text-slate-900">ព្រះរាជាណាចក្រកម្ពុជា</p>
                  <p className="text-[11px] font-bold text-slate-700">ជាតិ សាសនា ព្រះមហាក្សត្រ</p>
                </div>
                <div className="flex items-end justify-between text-xs font-bold text-slate-700">
                  <div>
                    <p>មន្ទីរអប់រំ យុវជន និងកីឡា {schoolInfo.province}</p>
                    <p>{schoolInfo.schoolType} {schoolInfo.schoolName}</p>
                  </div>
                  <div className="text-right">
                    <p>ឆ្នាំសិក្សា៖ {config.academicYear}</p>
                    <p>{toArabicClassnameWithPrefix(classroom.name)}</p>
                  </div>
                </div>
                <h3 className="text-center text-base font-extrabold text-slate-900 pt-2 border-t border-slate-300">
                  តារាងបែងចែកវេនសម្អាតប្រចាំសប្ដាហ៍
                </h3>
              </div>

              {classStudents.length === 0 ? (
                <div className="p-10 border border-dashed border-slate-200 rounded-2xl text-center text-slate-400 text-xs font-semibold">
                  សូមបញ្ចូលបញ្ជីឈ្មោះសិស្សក្នុងថ្នាក់ជាមុនសិន ដើម្បីចាត់តាំងវេនសម្អាត!
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-xl print:border-slate-400 print:rounded-none">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-emerald-700 text-white font-bold print:bg-slate-100 print:text-slate-900">
                        <th className="px-3 py-3 text-center w-24 border-r border-emerald-600 print:border-slate-300">ថ្ងៃ</th>
                        <th className="px-3 py-3 text-center w-28 border-r border-emerald-600 print:border-slate-300">ឈ្មោះក្រុម</th>
                        <th className="px-4 py-3 min-w-[260px] border-r border-emerald-600 print:border-slate-300">សមាជិកក្រុម (ផ្កាយ = ប្រធានក្រុម)</th>
                        <th className="px-4 py-3 min-w-[220px]">ភារកិច្ចត្រូវអនុវត្ត</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 print:divide-slate-300">
                      {cleaningRoster.map((dayItem, dayIdx) => {
                        const availableToAdd = classStudents.filter(
                          s => !dayItem.studentIds.includes(s.id)
                        );
                        return (
                          <tr key={dayItem.day} className="hover:bg-slate-50/60 align-top">
                            <td className="px-3 py-3 text-center font-extrabold text-teal-800 bg-teal-50/40 border-r border-slate-100 print:bg-transparent print:text-slate-900 print:border-slate-300 whitespace-nowrap">
                              ថ្ងៃ{dayItem.day}
                            </td>
                            <td className="px-2.5 py-2.5 border-r border-slate-100 print:border-slate-300">
                              <input
                                type="text"
                                value={dayItem.groupName}
                                onChange={e => handleUpdateCleaningField(dayIdx, 'groupName', e.target.value)}
                                className="w-full px-2 py-1.5 text-center font-bold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-teal-500 print:border-none print:bg-transparent print:p-0"
                              />
                            </td>
                            <td className="px-3 py-2.5 border-r border-slate-100 print:border-slate-300 space-y-2">
                              <div className="flex flex-wrap gap-1.5">
                                {dayItem.studentIds.length === 0 ? (
                                  <span className="text-[11px] text-slate-400 italic">មិនទាន់មានសមាជិក</span>
                                ) : (
                                  dayItem.studentIds.map(sid => {
                                    const st = classStudents.find(s => s.id === sid);
                                    if (!st) return null;
                                    const isLeader = dayItem.leaderId === sid;
                                    return (
                                      <span
                                        key={sid}
                                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold border ${
                                          isLeader
                                            ? 'bg-amber-50 border-amber-300 text-amber-800 print:border-slate-400'
                                            : 'bg-slate-50 border-slate-200 text-slate-700 print:bg-white print:border-slate-300'
                                        }`}
                                      >
                                        <button
                                          type="button"
                                          onClick={() => handleToggleCleaningLeader(dayIdx, sid)}
                                          className="print:hidden cursor-pointer text-amber-500 hover:scale-110 transition-transform"
                                          title={isLeader ? 'ប្រធានក្រុម' : 'កំណត់ជាប្រធានក្រុម'}
                                        >
                                          <Star className={`w-3 h-3 ${isLeader ? 'fill-amber-400 text-amber-500' : 'text-slate-300'}`} />
                                        </button>
                                        <span>
                                          {st.nameKhmer}
                                          {isLeader && <span className="hidden print:inline text-[10px] font-extrabold"> (ប្រធាន)</span>}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveCleaningStudent(dayIdx, sid)}
                                          className="print:hidden ml-0.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                                          title="ដកចេញ"
                                        >
                                          <X className="w-3 h-3" />
                                        </button>
                                      </span>
                                    );
                                  })
                                )}
                              </div>
                              {availableToAdd.length > 0 && (
                                <select
                                  value=""
                                  onChange={e => handleAddCleaningStudent(dayIdx, e.target.value)}
                                  className="print:hidden px-2.5 py-1 bg-white border border-dashed border-teal-300 rounded-lg text-[11px] font-semibold text-teal-700 outline-none cursor-pointer hover:border-teal-500"
                                >
                                  <option value="">+ បន្ថែមសិស្សចូលក្រុម...</option>
                                  {availableToAdd.map(st => (
                                    <option key={st.id} value={st.id}>
                                      {st.rollNumber ? `${st.rollNumber}. ` : ''}{st.nameKhmer} ({st.gender})
                                    </option>
                                  ))}
                                </select>
                              )}
                            </td>
                            <td className="px-3 py-2.5">
                              <textarea
                                rows={2}
                                value={dayItem.tasks || ''}
                                onChange={e => handleUpdateCleaningField(dayIdx, 'tasks', e.target.value)}
                                placeholder="កំណត់ភារកិច្ចសម្អាត..."
                                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 outline-none focus:bg-white focus:border-teal-500 resize-none print:border-none print:bg-transparent print:p-0"
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Print Signature Block */}
              <div className="hidden print:flex justify-between items-start pt-6 text-xs text-slate-700 px-6">
                <div className="text-center space-y-10">
                  <p className="font-bold">បានឃើញ និងឯកភាព<br />នាយកសាលា</p>
                  <p className="font-extrabold text-slate-900">{schoolInfo.directorName || '........................'}</p>
                </div>
                <div className="text-center space-y-10">
                  <p className="font-bold">គ្រូបន្ទុកថ្នាក់</p>
                  <p className="font-extrabold text-slate-900">{selectedTeacher?.name || config.homeTeacherName || '........................'}</p>
                </div>
              </div>
            </div>
          )}

          {/* 3.2 ស្លាកឈ្មោះបិទតុ (Printable Student Desk Labels) */}
          {tasksSubTab === 'desk_labels' && (() => {
            const labelStudents = classStudents.filter(s =>
              !deskLabelSearch.trim() ||
              s.nameKhmer.includes(deskLabelSearch.trim()) ||
              s.nameLatin.toLowerCase().includes(deskLabelSearch.trim().toLowerCase()) ||
              (s.studentIdCard || '').toLowerCase().includes(deskLabelSearch.trim().toLowerCase())
            );
            return (
              <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5 print:border-none print:shadow-none print:p-0">
                {/* Toolbar (Hidden on Print) */}
                <div className="print:hidden flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="space-y-1">
                    <h2 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                      <Tag className="w-5 h-5 text-teal-600 shrink-0" />
                      <span>ស្លាកឈ្មោះបិទតុសិស្ស ({toArabicClassnameWithPrefix(classroom.name)})</span>
                    </h2>
                    <p className="text-slate-500 text-xs">
                      បោះពុម្ព និងកាត់តាមបន្ទាត់ដាច់ៗ ដើម្បីបិទលើតុសិស្សម្នាក់ៗ ({labelStudents.length} សន្លឹក)
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={deskLabelSearch}
                        onChange={e => setDeskLabelSearch(e.target.value)}
                        placeholder="ស្វែងរកសិស្ស..."
                        className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-teal-500 w-40"
                      />
                    </div>

                    <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                      {([2, 3] as const).map(col => (
                        <button
                          key={col}
                          type="button"
                          onClick={() => setDeskLabelCols(col)}
                          className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                            deskLabelCols === col ? 'bg-teal-600 text-white' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {col} ជួរឈរ
                        </button>
                      ))}
                    </div>

                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={deskLabelShowId}
                        onChange={e => setDeskLabelShowId(e.target.checked)}
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                      />
                      <span>បង្ហាញអត្តលេខ</span>
                    </label>

                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={deskLabelShowPhoto}
                        onChange={e => setDeskLabelShowPhoto(e.target.checked)}
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                      />
                      <span>បង្ហាញរូបថត</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => window.print()}
                      disabled={labelStudents.length === 0}
                      className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 whitespace-nowrap shadow-xs transition-colors"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      បោះពុម្ពស្លាកឈ្មោះ
                    </button>
                  </div>
                </div>

                {labelStudents.length === 0 ? (
                  <div className="p-10 border border-dashed border-slate-200 rounded-2xl text-center text-slate-400 text-xs font-semibold">
                    មិនមានទិន្នន័យសិស្សសម្រាប់បង្កើតស្លាកឈ្មោះបិទតុទេ!
                  </div>
                ) : (
                  <div
                    className={`grid gap-3.5 ${
                      deskLabelCols === 2
                        ? 'grid-cols-1 sm:grid-cols-2'
                        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3'
                    }`}
                  >
                    {labelStudents.map((s, idx) => {
                      const isFemale = s.gender === 'ស្រី';
                      return (
                        <div
                          key={s.id}
                          className="border-2 border-dashed border-teal-500/70 rounded-xl p-3 bg-white flex flex-col justify-between gap-2 print:break-inside-avoid print:border-slate-500"
                        >
                          {/* Mini Top Bar */}
                          <div className="flex items-center justify-between gap-2 border-b border-teal-100 pb-1.5 text-[10px] font-bold text-teal-800 print:border-slate-300">
                            <span className="truncate">{schoolInfo.schoolName}</span>
                            <span className="px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200 shrink-0 print:border-slate-400">
                              {toArabicClassnameWithPrefix(classroom.name)}
                            </span>
                          </div>

                          {/* Main Label Body */}
                          <div className="flex items-center gap-3 py-1">
                            {deskLabelShowPhoto && (
                              <div className="w-12 h-14 rounded-lg border border-slate-200 bg-slate-50 overflow-hidden shrink-0 flex items-center justify-center">
                                {s.photoUrl ? (
                                  <img src={s.photoUrl} alt={s.nameKhmer} className="w-full h-full object-cover" />
                                ) : (
                                  <Users className="w-5 h-5 text-slate-300" />
                                )}
                              </div>
                            )}
                            <div className="flex-1 min-w-0 text-center">
                              <p className="text-[10px] font-semibold text-slate-400">
                                ល.រ {s.rollNumber || idx + 1} · {s.gender}
                              </p>
                              <p className="text-base font-extrabold text-slate-900 truncate mt-0.5">
                                {s.nameKhmer}
                              </p>
                              <p className={`text-xs font-bold uppercase tracking-wide truncate ${isFemale ? 'text-rose-600' : 'text-blue-700'}`}>
                                {s.nameLatin || '-'}
                              </p>
                            </div>
                          </div>

                          {/* Bottom Strip */}
                          <div className="flex items-center justify-between text-[10px] text-slate-500 border-t border-slate-100 pt-1 print:border-slate-200">
                            <span>ឆ្នាំសិក្សា {config.academicYear}</span>
                            {deskLabelShowId && (
                              <span className="font-mono font-bold text-slate-700">
                                ID: {s.studentIdCard || '-'}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* 3.3 បញ្ជីសារពើភ័ណ្ឌ (Classroom Inventory Register) */}
          {tasksSubTab === 'inventory' && (() => {
            const totalQty = inventoryItems.reduce((acc, it) => acc + (Number(it.quantity) || 0), 0);
            const totalGood = inventoryItems.reduce((acc, it) => acc + (Number(it.goodCount) || 0), 0);
            const totalDamaged = inventoryItems.reduce((acc, it) => acc + (Number(it.damagedCount) || 0), 0);

            return (
              <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5 print:border-none print:shadow-none print:p-0">
                {/* Header Toolbar */}
                <div className="print:hidden flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="space-y-1">
                    <h2 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                      <Package className="w-5 h-5 text-teal-600 shrink-0" />
                      <span>បញ្ជីសារពើភ័ណ្ឌសម្ភារៈក្នុងថ្នាក់ ({toArabicClassnameWithPrefix(classroom.name)})</span>
                    </h2>
                    <p className="text-slate-500 text-xs">
                      កត់ត្រា និងតាមដានស្ថានភាពតុ កៅអី និងបរិក្ខារបង្រៀនប្រចាំបន្ទប់រៀន
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleSeedDefaultInventory}
                      className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      បញ្ចូលបញ្ជីសម្ភារៈគំរូ
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-xs transition-colors"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      បោះពុម្ពបញ្ជីសារពើភ័ណ្ឌ
                    </button>
                  </div>
                </div>

                {/* Official Print Header */}
                <div className="hidden print:block space-y-2 mb-4">
                  <div className="text-center space-y-0.5">
                    <p className="text-xs font-extrabold text-slate-900">ព្រះរាជាណាចក្រកម្ពុជា</p>
                    <p className="text-[11px] font-bold text-slate-700">ជាតិ សាសនា ព្រះមហាក្សត្រ</p>
                  </div>
                  <div className="flex items-end justify-between text-xs font-bold text-slate-700">
                    <div>
                      <p>មន្ទីរអប់រំ យុវជន និងកីឡា {schoolInfo.province}</p>
                      <p>{schoolInfo.schoolType} {schoolInfo.schoolName}</p>
                    </div>
                    <div className="text-right">
                      <p>ឆ្នាំសិក្សា៖ {config.academicYear}</p>
                      <p>{toArabicClassnameWithPrefix(classroom.name)}</p>
                    </div>
                  </div>
                  <h3 className="text-center text-base font-extrabold text-slate-900 pt-2 border-t border-slate-300">
                    បញ្ជីសារពើភ័ណ្ឌសម្ភារៈប្រចាំបន្ទប់រៀន
                  </h3>
                </div>

                {/* Add New Inventory Item Form */}
                <form
                  onSubmit={handleAddInventoryItem}
                  className="print:hidden p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
                >
                  <div className="lg:col-span-3 space-y-1">
                    <label className="text-[11px] font-bold text-slate-600 block">ឈ្មោះសម្ភារៈ *</label>
                    <input
                      type="text"
                      required
                      value={newInvName}
                      onChange={e => setNewInvName(e.target.value)}
                      placeholder="ឧ. តុ-កៅអីសិស្ស"
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                    />
                  </div>
                  <div className="lg:col-span-2 space-y-1">
                    <label className="text-[11px] font-bold text-slate-600 block">ឯកតា</label>
                    <input
                      type="text"
                      value={newInvUnit}
                      onChange={e => setNewInvUnit(e.target.value)}
                      placeholder="ឈុត / គ្រឿង"
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                    />
                  </div>
                  <div className="lg:col-span-1 space-y-1">
                    <label className="text-[11px] font-bold text-slate-600 block">សរុប</label>
                    <input
                      type="number"
                      min={0}
                      value={newInvQty}
                      onChange={e => {
                        const v = Math.max(0, Number(e.target.value) || 0);
                        setNewInvQty(v);
                        setNewInvGood(Math.max(0, v - newInvDamaged));
                      }}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-center font-mono outline-none focus:border-teal-500"
                    />
                  </div>
                  <div className="lg:col-span-1 space-y-1">
                    <label className="text-[11px] font-bold text-emerald-700 block">ល្អ</label>
                    <input
                      type="number"
                      min={0}
                      value={newInvGood}
                      onChange={e => setNewInvGood(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-center font-mono outline-none focus:border-teal-500"
                    />
                  </div>
                  <div className="lg:col-span-1 space-y-1">
                    <label className="text-[11px] font-bold text-rose-600 block">ខូច</label>
                    <input
                      type="number"
                      min={0}
                      value={newInvDamaged}
                      onChange={e => setNewInvDamaged(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-center font-mono outline-none focus:border-teal-500"
                    />
                  </div>
                  <div className="lg:col-span-2 space-y-1">
                    <label className="text-[11px] font-bold text-slate-600 block">កំណត់ចំណាំ</label>
                    <input
                      type="text"
                      value={newInvNotes}
                      onChange={e => setNewInvNotes(e.target.value)}
                      placeholder="ផ្សេងៗ..."
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                    />
                  </div>
                  <div className="lg:col-span-2">
                    <button
                      type="submit"
                      className="w-full py-1.5 px-3 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      បន្ថែមសម្ភារៈ
                    </button>
                  </div>
                </form>

                {/* Inventory Table */}
                {inventoryItems.length === 0 ? (
                  <div className="p-10 border border-dashed border-slate-200 rounded-2xl text-center text-slate-400 text-xs font-semibold">
                    មិនទាន់មានទិន្នន័យសម្ភារៈក្នុងបន្ទប់រៀននៅឡើយទេ។ សូមបន្ថែមថ្មី ឬចុច «បញ្ចូលបញ្ជីសម្ភារៈគំរូ»។
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 rounded-xl print:border-slate-400 print:rounded-none">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-emerald-700 text-white font-bold print:bg-slate-100 print:text-slate-900">
                          <th className="px-3 py-3 text-center w-12 border-r border-emerald-600 print:border-slate-300">ល.រ</th>
                          <th className="px-4 py-3 min-w-[180px] border-r border-emerald-600 print:border-slate-300">ឈ្មោះសម្ភារៈ</th>
                          <th className="px-3 py-3 text-center w-24 border-r border-emerald-600 print:border-slate-300">ឯកតា</th>
                          <th className="px-3 py-3 text-center w-24 border-r border-emerald-600 print:border-slate-300">ចំនួនសរុប</th>
                          <th className="px-3 py-3 text-center w-24 border-r border-emerald-600 bg-emerald-800 print:bg-slate-200 print:border-slate-300">ប្រើការបាន (ល្អ)</th>
                          <th className="px-3 py-3 text-center w-24 border-r border-emerald-600 bg-emerald-800 print:bg-slate-200 print:border-slate-300">ខូចខាត</th>
                          <th className="px-4 py-3 min-w-[160px] border-r border-emerald-600 print:border-slate-300 print:border-r-0">កំណត់ចំណាំ</th>
                          <th className="print:hidden px-3 py-3 text-center w-16">លុប</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 print:divide-slate-300">
                        {inventoryItems.map((item, idx) => (
                          <tr key={item.id} className="hover:bg-slate-50/70">
                            <td className="px-3 py-2.5 text-center font-mono text-slate-500 border-r border-slate-100 print:border-slate-300">
                              {idx + 1}
                            </td>
                            <td className="px-3 py-2 border-r border-slate-100 print:border-slate-300 font-bold text-slate-800">
                              <input
                                type="text"
                                value={item.name}
                                onChange={e => handleUpdateInventoryItem(item.id, 'name', e.target.value)}
                                className="w-full px-2 py-1 bg-transparent hover:bg-slate-50 focus:bg-white rounded border border-transparent focus:border-teal-400 outline-none print:p-0"
                              />
                            </td>
                            <td className="px-2 py-2 text-center border-r border-slate-100 print:border-slate-300">
                              <input
                                type="text"
                                value={item.unit}
                                onChange={e => handleUpdateInventoryItem(item.id, 'unit', e.target.value)}
                                className="w-full px-2 py-1 text-center bg-transparent hover:bg-slate-50 focus:bg-white rounded border border-transparent focus:border-teal-400 outline-none print:p-0"
                              />
                            </td>
                            <td className="px-2 py-2 text-center font-mono border-r border-slate-100 print:border-slate-300">
                              <input
                                type="number"
                                min={0}
                                value={item.quantity}
                                onChange={e => handleUpdateInventoryItem(item.id, 'quantity', Math.max(0, Number(e.target.value) || 0))}
                                className="w-16 px-1.5 py-1 text-center font-bold text-slate-800 bg-transparent hover:bg-slate-50 focus:bg-white rounded border border-transparent focus:border-teal-400 outline-none print:p-0"
                              />
                            </td>
                            <td className="px-2 py-2 text-center font-mono border-r border-slate-100 print:border-slate-300">
                              <input
                                type="number"
                                min={0}
                                value={item.goodCount}
                                onChange={e => handleUpdateInventoryItem(item.id, 'goodCount', Math.max(0, Number(e.target.value) || 0))}
                                className="w-16 px-1.5 py-1 text-center font-bold text-emerald-700 bg-transparent hover:bg-slate-50 focus:bg-white rounded border border-transparent focus:border-teal-400 outline-none print:p-0"
                              />
                            </td>
                            <td className="px-2 py-2 text-center font-mono border-r border-slate-100 print:border-slate-300">
                              <input
                                type="number"
                                min={0}
                                value={item.damagedCount}
                                onChange={e => handleUpdateInventoryItem(item.id, 'damagedCount', Math.max(0, Number(e.target.value) || 0))}
                                className="w-16 px-1.5 py-1 text-center font-bold text-rose-600 bg-transparent hover:bg-slate-50 focus:bg-white rounded border border-transparent focus:border-teal-400 outline-none print:p-0"
                              />
                            </td>
                            <td className="px-3 py-2 border-r border-slate-100 print:border-slate-300 print:border-r-0">
                              <input
                                type="text"
                                value={item.notes || ''}
                                onChange={e => handleUpdateInventoryItem(item.id, 'notes', e.target.value)}
                                placeholder="-"
                                className="w-full px-2 py-1 bg-transparent hover:bg-slate-50 focus:bg-white rounded border border-transparent focus:border-teal-400 outline-none text-slate-600 print:p-0"
                              />
                            </td>
                            <td className="print:hidden px-2 py-2 text-center">
                              <button
                                type="button"
                                onClick={() => handleDeleteInventoryItem(item.id)}
                                className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer transition-colors"
                                title="លុបសម្ភារៈ"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="bg-slate-50 font-extrabold text-slate-800 border-t border-slate-200 print:bg-slate-100 print:border-slate-400">
                          <td colSpan={3} className="px-4 py-2.5 text-right border-r border-slate-200 print:border-slate-300">
                            សរុបរួម ({inventoryItems.length} មុខ)
                          </td>
                          <td className="px-3 py-2.5 text-center font-mono border-r border-slate-200 print:border-slate-300">{totalQty}</td>
                          <td className="px-3 py-2.5 text-center font-mono text-emerald-700 border-r border-slate-200 print:border-slate-300">{totalGood}</td>
                          <td className="px-3 py-2.5 text-center font-mono text-rose-600 border-r border-slate-200 print:border-slate-300">{totalDamaged}</td>
                          <td className="px-3 py-2.5 border-r border-slate-200 print:border-r-0" />
                          <td className="print:hidden" />
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}

                {/* Print Signatures */}
                <div className="hidden print:flex justify-between items-start pt-6 text-xs text-slate-700 px-6">
                  <div className="text-center space-y-10">
                    <p className="font-bold">បានឃើញ និងឯកភាព<br />នាយកសាលា</p>
                    <p className="font-extrabold text-slate-900">{schoolInfo.directorName || '........................'}</p>
                  </div>
                  <div className="text-center space-y-10">
                    <p className="font-bold">គ្រូបន្ទុកថ្នាក់</p>
                    <p className="font-extrabold text-slate-900">{selectedTeacher?.name || config.homeTeacherName || '........................'}</p>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 3.4 បញ្ជីតាមដានវត្តមាន (Printable Monthly Daily Attendance Tracking Register) */}
          {tasksSubTab === 'attendance_sheet' && (() => {
            const daysArray = Array.from({ length: trackSheetDaysCount }, (_, i) => i + 1);
            const filteredTrackStudents = classStudents.filter(s =>
              !trackSheetSearch.trim() ||
              s.nameKhmer.includes(trackSheetSearch.trim()) ||
              (s.studentIdCard || '').toLowerCase().includes(trackSheetSearch.trim().toLowerCase())
            );
            const monthRecords = studentAttendance.filter(
              a => a.classroomId === classroom.id && a.month === trackSheetMonth
            );

            return (
              <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5 print:border-none print:shadow-none print:p-0">
                {/* Screen Controls */}
                <div className="print:hidden flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="space-y-1">
                    <h2 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                      <ClipboardList className="w-5 h-5 text-teal-600 shrink-0" />
                      <span>បញ្ជីតាមដានវត្តមានប្រចាំខែ ({toArabicClassnameWithPrefix(classroom.name)})</span>
                    </h2>
                    <p className="text-slate-500 text-xs">
                      ទម្រង់តាមដានវត្តមានប្រចាំថ្ងៃក្នុងខែ «{trackSheetMonth}» សម្រាប់កត់ត្រាដោយដៃ ឬបោះពុម្ពទិន្នន័យដែលបានស្រង់រួច
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={trackSheetSearch}
                        onChange={e => setTrackSheetSearch(e.target.value)}
                        placeholder="ស្វែងរកសិស្ស..."
                        className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-teal-500 w-36"
                      />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-slate-500">ខែ៖</span>
                      <select
                        value={trackSheetMonth}
                        onChange={e => setTrackSheetMonth(e.target.value)}
                        className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-teal-700 outline-none cursor-pointer focus:border-teal-500"
                      >
                        <optgroup label="ឆមាសទី១">
                          {sem1AttendanceMonths.map(mon => (
                            <option key={`trk-s1-${mon}`} value={mon}>{mon}</option>
                          ))}
                        </optgroup>
                        <optgroup label="ឆមាសទី២">
                          {sem2AttendanceMonths.map(mon => (
                            <option key={`trk-s2-${mon}`} value={mon}>{mon}</option>
                          ))}
                        </optgroup>
                      </select>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-slate-500">ចំនួនថ្ងៃ៖</span>
                      <select
                        value={trackSheetDaysCount}
                        onChange={e => setTrackSheetDaysCount(Number(e.target.value) as 26 | 28 | 30 | 31)}
                        className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none cursor-pointer focus:border-teal-500"
                      >
                        <option value={26}>២៦ ថ្ងៃ</option>
                        <option value={28}>២៨ ថ្ងៃ</option>
                        <option value={30}>៣០ ថ្ងៃ</option>
                        <option value={31}>៣១ ថ្ងៃ</option>
                      </select>
                    </div>

                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer select-none px-1">
                      <input
                        type="checkbox"
                        checked={trackSheetShowRecorded}
                        onChange={e => setTrackSheetShowRecorded(e.target.checked)}
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                      />
                      <span>បង្ហាញទិន្នន័យកត់ត្រារួច</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-xs transition-colors"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      បោះពុម្ពបញ្ជីតាមដាន
                    </button>
                  </div>
                </div>

                {/* Official Print Header */}
                <div className="hidden print:block space-y-2 mb-3">
                  <div className="text-center space-y-0.5">
                    <p className="text-xs font-extrabold text-slate-900">ព្រះរាជាណាចក្រកម្ពុជា</p>
                    <p className="text-[11px] font-bold text-slate-700">ជាតិ សាសនា ព្រះមហាក្សត្រ</p>
                  </div>
                  <div className="flex items-end justify-between text-xs font-bold text-slate-700">
                    <div>
                      <p>មន្ទីរអប់រំ យុវជន និងកីឡា {schoolInfo.province}</p>
                      <p>{schoolInfo.schoolType} {schoolInfo.schoolName}</p>
                    </div>
                    <div className="text-right">
                      <p>ឆ្នាំសិក្សា៖ {config.academicYear}</p>
                      <p>{toArabicClassnameWithPrefix(classroom.name)} · ខែ {trackSheetMonth}</p>
                    </div>
                  </div>
                  <h3 className="text-center text-sm font-extrabold text-slate-900 pt-1.5 border-t border-slate-300">
                    បញ្ជីតាមដានវត្តមានសិស្សប្រចាំខែ {trackSheetMonth}
                  </h3>
                </div>

                {filteredTrackStudents.length === 0 ? (
                  <div className="p-10 border border-dashed border-slate-200 rounded-2xl text-center text-slate-400 text-xs font-semibold">
                    សូមបញ្ចូលបញ្ជីឈ្មោះសិស្សក្នុងថ្នាក់ជាមុនសិន!
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="overflow-x-auto border border-slate-200 rounded-xl print:border-slate-400 print:rounded-none">
                      <table className="w-full text-left border-collapse text-[11px]">
                        <thead>
                          <tr className="bg-emerald-700 text-white font-bold print:bg-slate-100 print:text-slate-900">
                            <th className="px-2 py-2.5 text-center w-9 border-r border-emerald-600 print:border-slate-300 sticky left-0 bg-emerald-700 print:static print:bg-slate-100">ល.រ</th>
                            <th className="px-3 py-2.5 min-w-[140px] border-r border-emerald-600 print:border-slate-300 sticky left-9 bg-emerald-700 print:static print:bg-slate-100">គោត្តនាម-នាម</th>
                            <th className="px-2 py-2.5 text-center w-10 border-r border-emerald-600 print:border-slate-300">ភេទ</th>
                            {daysArray.map(d => (
                              <th
                                key={d}
                                className="px-1 py-2.5 text-center min-w-[24px] font-mono border-r border-emerald-600/70 print:border-slate-300 print:min-w-[18px] print:px-0.5"
                              >
                                {d}
                              </th>
                            ))}
                            <th className="px-2 py-2.5 text-center w-10 border-r border-emerald-600 bg-emerald-800 print:bg-slate-200 print:border-slate-300">ច</th>
                            <th className="px-2 py-2.5 text-center w-10 border-r border-emerald-600 bg-emerald-800 print:bg-slate-200 print:border-slate-300">អ</th>
                            <th className="px-2 py-2.5 text-center w-12 bg-emerald-900 print:bg-slate-200">សរុប</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 print:divide-slate-300">
                          {filteredTrackStudents.map((s, idx) => {
                            const sRecs = monthRecords.filter(a => a.studentId === s.id);
                            const dayStatusMap: { [day: number]: string } = {};
                            let excusedCount = 0;
                            let unexcusedCount = 0;

                            sRecs.forEach(r => {
                              const parts = r.date.split('-');
                              const dayNum = parts.length === 3 ? parseInt(parts[2], 10) : NaN;
                              if (!isNaN(dayNum)) {
                                dayStatusMap[dayNum] = r.status;
                              }
                              if (r.status === 'អវត្តមានមានច្បាប់') excusedCount++;
                              if (r.status === 'អវត្តមានគ្មានច្បាប់') unexcusedCount++;
                            });

                            return (
                              <tr key={s.id} className="hover:bg-slate-50/70">
                                <td className="px-2 py-2 text-center font-mono text-slate-500 border-r border-slate-100 print:border-slate-300 sticky left-0 bg-white print:static">
                                  {s.rollNumber || idx + 1}
                                </td>
                                <td className="px-3 py-2 font-bold text-slate-800 border-r border-slate-100 print:border-slate-300 whitespace-nowrap sticky left-9 bg-white print:static">
                                  {s.nameKhmer}
                                </td>
                                <td className="px-2 py-2 text-center border-r border-slate-100 print:border-slate-300">
                                  {s.gender === 'ស្រី' ? 'ស' : 'ប'}
                                </td>
                                {daysArray.map(d => {
                                  const st = trackSheetShowRecorded ? dayStatusMap[d] : undefined;
                                  let mark = '';
                                  let cls = 'text-slate-300';
                                  if (st === 'វត្តមាន') {
                                    mark = 'វ';
                                    cls = 'text-emerald-600 font-bold';
                                  } else if (st === 'អវត្តមានមានច្បាប់') {
                                    mark = 'ច';
                                    cls = 'text-sky-600 font-extrabold bg-sky-50/70 print:bg-transparent';
                                  } else if (st === 'អវត្តមានគ្មានច្បាប់') {
                                    mark = 'អ';
                                    cls = 'text-rose-600 font-extrabold bg-rose-50/70 print:bg-transparent';
                                  }
                                  return (
                                    <td
                                      key={d}
                                      className={`px-0.5 py-2 text-center border-r border-slate-100 print:border-slate-300 ${cls}`}
                                    >
                                      {mark}
                                    </td>
                                  );
                                })}
                                <td className="px-1.5 py-2 text-center font-mono font-bold text-sky-700 border-r border-slate-100 print:border-slate-300">
                                  {trackSheetShowRecorded && excusedCount > 0 ? excusedCount : ''}
                                </td>
                                <td className="px-1.5 py-2 text-center font-mono font-bold text-rose-600 border-r border-slate-100 print:border-slate-300">
                                  {trackSheetShowRecorded && unexcusedCount > 0 ? unexcusedCount : ''}
                                </td>
                                <td className="px-1.5 py-2 text-center font-mono font-extrabold text-slate-900 bg-slate-50/50 print:bg-transparent">
                                  {trackSheetShowRecorded && (excusedCount + unexcusedCount) > 0 ? (excusedCount + unexcusedCount) : ''}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Legend */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1">
                      <div className="flex flex-wrap items-center gap-3 font-semibold">
                        <span>កំណត់សម្គាល់៖</span>
                        <span className="text-emerald-700 font-bold">វ = វត្តមាន</span>
                        <span className="text-sky-700 font-bold">ច = អវត្តមានមានច្បាប់</span>
                        <span className="text-rose-600 font-bold">អ = អវត្តមានគ្មានច្បាប់</span>
                      </div>
                      <span>សិស្សសរុប៖ {filteredTrackStudents.length} នាក់ (ស្រី {filteredTrackStudents.filter(s => s.gender === 'ស្រី').length} នាក់)</span>
                    </div>

                    {/* Print Signatures */}
                    <div className="hidden print:flex justify-between items-start pt-5 text-xs text-slate-700 px-6">
                      <div className="text-center space-y-10">
                        <p className="font-bold">បានឃើញ និងឯកភាព<br />នាយកសាលា</p>
                        <p className="font-extrabold text-slate-900">{schoolInfo.directorName || '........................'}</p>
                      </div>
                      <div className="text-center space-y-10">
                        <p className="font-bold">គ្រូបន្ទុកថ្នាក់</p>
                        <p className="font-extrabold text-slate-900">{selectedTeacher?.name || config.homeTeacherName || '........................'}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* 4. SCORES INPUT TAB - ស្រង់ពិន្ទុសិស្ស */}
      {activeTab === 'scores' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5 animate-fade-in">
          {/* Header + Sub-tab Quick Switcher */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <h2 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-teal-600 shrink-0" />
                {scoreSubTab === 'monthly' && 'ស្រង់ពិន្ទុប្រចាំខែ'}
                {scoreSubTab === 'semester' && 'ស្រង់ពិន្ទុប្រចាំឆមាស'}
                {scoreSubTab === 'annual' && 'មធ្យមភាគប្រចាំឆ្នាំ'}
              </h2>
              <p className="text-slate-500 text-xs">
                {scoreSubTab === 'monthly' && `បញ្ចូលពិន្ទុប្រចាំខែសម្រាប់សិស្សម្នាក់ៗតាមមុខវិជ្ជា (សន្ទស្សន៍ i = ${monthlyTotalCoefficients})`}
                {scoreSubTab === 'semester' && `បញ្ចូលពិន្ទុប្រឡងប្រចាំឆមាស និងគណនាមធ្យមភាគប្រចាំឆមាស (សន្ទស្សន៍ i = ${semesterTotalCoefficients})`}
                {scoreSubTab === 'annual' && 'តារាងសរុបមធ្យមភាគឆមាសទី១ ឆមាសទី២ និងមធ្យមភាគប្រចាំឆ្នាំរបស់សិស្ស'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {scoreSubTab === 'monthly' && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500">ជ្រើសរើសខែស្រង់ពិន្ទុ៖</span>
                  <select
                    value={selectedScoreMonth}
                    onChange={e => setSelectedScoreMonth(e.target.value)}
                    className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none font-bold text-teal-700 cursor-pointer focus:border-teal-500"
                  >
                    <optgroup label="ឆមាសទី១">
                      {config.semester1Months.map(mon => (
                        <option key={`s1-${mon}`} value={mon}>{mon}</option>
                      ))}
                    </optgroup>
                    <optgroup label="ឆមាសទី២">
                      {config.semester2Months.map(mon => (
                        <option key={`s2-${mon}`} value={mon}>{mon}</option>
                      ))}
                    </optgroup>
                  </select>
                </div>
              )}

              {scoreSubTab === 'semester' && (
                <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                  {(['ឆមាសទី១', 'ឆមាសទី២'] as const).map(sem => (
                    <button
                      key={sem}
                      type="button"
                      onClick={() => setSelectedSemester(sem)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        selectedSemester === sem
                          ? 'bg-teal-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {sem}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {scoreSaveToast && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2 animate-fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{scoreSaveToast}</span>
            </div>
          )}

          {classStudents.length === 0 ? (
            <div className="p-10 text-center text-slate-400 text-xs">
              សូមបញ្ចូលសិស្សានុសិស្សមកកាន់ថ្នាក់រៀននេះជាមុនសិន!
            </div>
          ) : (
            <>
              {/* 4.1 MONTHLY SCORES MATRIX */}
              {scoreSubTab === 'monthly' && (
                <div className="space-y-4">
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-emerald-700 text-white font-bold text-xs whitespace-nowrap">
                          <th className="px-3 py-3 text-center w-12 border-r border-emerald-600 sticky left-0 bg-emerald-700 z-10">ល.រ</th>
                          <th className="px-4 py-3 min-w-[160px] border-r border-emerald-600 sticky left-12 bg-emerald-700 z-10">ឈ្មោះសិស្សខ្មែរ</th>
                          {activeMonthlySubjects.map(sub => {
                            const mx = sub.maxScore || (sub.coefficient * 50);
                            return (
                              <th key={sub.id} className="px-2.5 py-2.5 text-center min-w-[92px] border-r border-emerald-600">
                                <div className="whitespace-nowrap">{sub.name}</div>
                                <div className="text-[10px] text-emerald-100 font-medium whitespace-nowrap mt-0.5">
                                  ({mx})
                                </div>
                              </th>
                            );
                          })}
                          <th className="px-3 py-3 text-center min-w-[85px] border-r border-emerald-600 bg-emerald-800">ពិន្ទុសរុប</th>
                          <th className="px-3 py-3 text-center min-w-[85px] border-r border-emerald-600 bg-emerald-800">មធ្យមភាគ</th>
                          <th className="px-3 py-3 text-center min-w-[75px] border-r border-emerald-600 bg-emerald-800">ចំណាត់ថ្នាក់</th>
                          <th className="px-3 py-3 text-center min-w-[75px] bg-emerald-800">និទ្ទេស</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {classStudents.map((s, idx) => {
                          const rowSummary = monthlyLiveSummary[s.id];
                          return (
                            <tr key={s.id} className="hover:bg-slate-50/70 transition-colors text-xs font-semibold">
                              <td className="px-3 py-2.5 text-center font-mono text-slate-500 border-r border-slate-100 sticky left-0 bg-white">
                                {s.rollNumber || idx + 1}
                              </td>
                              <td className="px-4 py-2.5 font-bold text-slate-800 border-r border-slate-100 sticky left-12 bg-white whitespace-nowrap">
                                {s.nameKhmer}
                              </td>
                              {activeMonthlySubjects.map(sub => {
                                const val = editingScoresLocal[s.id]?.[sub.id] || '';
                                const mx = sub.maxScore || (sub.coefficient * 50);
                                const numVal = parseFloat(val);
                                const isOverMax = !isNaN(numVal) && numVal > mx;
                                return (
                                  <td key={sub.id} className="px-1.5 py-1.5 border-r border-slate-100">
                                    <input
                                      type="number"
                                      min="0"
                                      max={mx}
                                      step="0.25"
                                      value={val}
                                      onChange={e => {
                                        const cpy = { ...editingScoresLocal };
                                        if (!cpy[s.id]) cpy[s.id] = {};
                                        cpy[s.id][sub.id] = e.target.value;
                                        setEditingScoresLocal(cpy);
                                      }}
                                      placeholder={`0-${mx}`}
                                      className={`w-full px-2 py-1.5 border text-center text-xs font-bold rounded-lg outline-none transition-colors ${
                                        isOverMax
                                          ? 'bg-rose-50 border-rose-400 text-rose-700'
                                          : 'bg-slate-50 border-slate-200 focus:bg-white focus:border-teal-500 text-slate-800'
                                      }`}
                                    />
                                  </td>
                                );
                              })}
                              <td className="px-3 py-2 text-center font-mono font-bold text-slate-700 border-r border-slate-100 bg-slate-50/40">
                                {rowSummary?.hasAny ? rowSummary.total : '-'}
                              </td>
                              <td className="px-3 py-2 text-center font-mono font-extrabold text-teal-700 border-r border-slate-100 bg-teal-50/30">
                                {rowSummary?.hasAny ? rowSummary.average.toFixed(2) : '-'}
                              </td>
                              <td className="px-3 py-2 text-center font-mono font-bold text-violet-700 border-r border-slate-100">
                                {rowSummary?.rank ?? '-'}
                              </td>
                              <td className="px-3 py-2 text-center font-bold text-slate-800">
                                {rowSummary?.grade || '-'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      onClick={handleSaveScoresMatrix}
                      className="px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs cursor-pointer transition-colors"
                    >
                      <Save className="w-4 h-4" />
                      រក្សាទុកពិន្ទុប្រចាំខែ ({selectedScoreMonth})
                    </button>
                  </div>
                </div>
              )}

              {/* 4.2 SEMESTER SCORES MATRIX */}
              {scoreSubTab === 'semester' && (
                <div className="space-y-4">
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-emerald-700 text-white font-bold text-xs whitespace-nowrap">
                          <th className="px-3 py-3 text-center w-12 border-r border-emerald-600 sticky left-0 bg-emerald-700 z-10">ល.រ</th>
                          <th className="px-4 py-3 min-w-[160px] border-r border-emerald-600 sticky left-12 bg-emerald-700 z-10">ឈ្មោះសិស្សខ្មែរ</th>
                          {activeSemesterSubjects.map(sub => {
                            const mx = sub.maxScore || (sub.coefficient * 50);
                            return (
                              <th key={sub.id} className="px-2.5 py-2.5 text-center min-w-[92px] border-r border-emerald-600">
                                <div className="whitespace-nowrap">{sub.name}</div>
                                <div className="text-[10px] text-emerald-100 font-medium whitespace-nowrap mt-0.5">
                                  ({mx})
                                </div>
                              </th>
                            );
                          })}
                          <th className="px-3 py-3 text-center min-w-[90px] border-r border-emerald-600 bg-emerald-800">សរុបប្រឡង</th>
                          <th className="px-3 py-3 text-center min-w-[95px] border-r border-emerald-600 bg-emerald-800">ម.ប្រឡងឆមាស</th>
                          <th className="px-3 py-3 text-center min-w-[95px] border-r border-emerald-600 bg-emerald-800">ម.ខែប្រចាំឆមាស</th>
                          <th className="px-3 py-3 text-center min-w-[95px] border-r border-emerald-600 bg-emerald-900">ម.ប្រចាំឆមាស</th>
                          <th className="px-3 py-3 text-center min-w-[75px] border-r border-emerald-600 bg-emerald-900">ចំណាត់ថ្នាក់</th>
                          <th className="px-3 py-3 text-center min-w-[75px] bg-emerald-900">និទ្ទេស</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {classStudents.map((s, idx) => {
                          const semSummary = semesterLiveSummary[s.id];
                          return (
                            <tr key={s.id} className="hover:bg-slate-50/70 transition-colors text-xs font-semibold">
                              <td className="px-3 py-2.5 text-center font-mono text-slate-500 border-r border-slate-100 sticky left-0 bg-white">
                                {s.rollNumber || idx + 1}
                              </td>
                              <td className="px-4 py-2.5 font-bold text-slate-800 border-r border-slate-100 sticky left-12 bg-white whitespace-nowrap">
                                {s.nameKhmer}
                              </td>
                              {activeSemesterSubjects.map(sub => {
                                const val = editingSemesterScoresLocal[s.id]?.[sub.id] || '';
                                const mx = sub.maxScore || (sub.coefficient * 50);
                                const numVal = parseFloat(val);
                                const isOverMax = !isNaN(numVal) && numVal > mx;
                                return (
                                  <td key={sub.id} className="px-1.5 py-1.5 border-r border-slate-100">
                                    <input
                                      type="number"
                                      min="0"
                                      max={mx}
                                      step="0.25"
                                      value={val}
                                      onChange={e => {
                                        const cpy = { ...editingSemesterScoresLocal };
                                        if (!cpy[s.id]) cpy[s.id] = {};
                                        cpy[s.id][sub.id] = e.target.value;
                                        setEditingSemesterScoresLocal(cpy);
                                      }}
                                      placeholder={`0-${mx}`}
                                      className={`w-full px-2 py-1.5 border text-center text-xs font-bold rounded-lg outline-none transition-colors ${
                                        isOverMax
                                          ? 'bg-rose-50 border-rose-400 text-rose-700'
                                          : 'bg-slate-50 border-slate-200 focus:bg-white focus:border-teal-500 text-slate-800'
                                      }`}
                                    />
                                  </td>
                                );
                              })}
                              <td className="px-3 py-2 text-center font-mono font-bold text-slate-700 border-r border-slate-100 bg-slate-50/40">
                                {semSummary?.examTotal ? semSummary.examTotal : '-'}
                              </td>
                              <td className="px-3 py-2 text-center font-mono font-bold text-sky-700 border-r border-slate-100">
                                {semSummary?.examAvg ? semSummary.examAvg.toFixed(2) : '-'}
                              </td>
                              <td className="px-3 py-2 text-center font-mono font-bold text-indigo-700 border-r border-slate-100">
                                {semSummary?.monthlyAvg ? semSummary.monthlyAvg.toFixed(2) : '-'}
                              </td>
                              <td className="px-3 py-2 text-center font-mono font-extrabold text-teal-700 border-r border-slate-100 bg-teal-50/40">
                                {semSummary?.hasAny ? semSummary.semAvg.toFixed(2) : '-'}
                              </td>
                              <td className="px-3 py-2 text-center font-mono font-bold text-violet-700 border-r border-slate-100">
                                {semSummary?.rank ?? '-'}
                              </td>
                              <td className="px-3 py-2 text-center font-bold text-slate-800">
                                {semSummary?.grade || '-'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      onClick={handleSaveSemesterScoresMatrix}
                      className="px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs cursor-pointer transition-colors"
                    >
                      <Save className="w-4 h-4" />
                      រក្សាទុកពិន្ទុប្រឡង ({selectedSemester})
                    </button>
                  </div>
                </div>
              )}

              {/* 4.3 ANNUAL AVERAGE REPORT */}
              {scoreSubTab === 'annual' && (
                <div className="space-y-4">
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-emerald-700 text-white font-bold text-xs whitespace-nowrap">
                          <th rowSpan={2} className="px-3 py-3 text-center w-12 border-r border-emerald-600">ល.រ</th>
                          <th rowSpan={2} className="px-3 py-3 text-center border-r border-emerald-600">អត្តលេខ</th>
                          <th rowSpan={2} className="px-4 py-3 min-w-[150px] border-r border-emerald-600">ឈ្មោះសិស្សខ្មែរ</th>
                          <th rowSpan={2} className="px-3 py-3 text-center border-r border-emerald-600">ភេទ</th>
                          <th colSpan={3} className="px-3 py-2 text-center border-r border-b border-emerald-600 bg-emerald-800">ឆមាសទី១</th>
                          <th colSpan={3} className="px-3 py-2 text-center border-r border-b border-emerald-600 bg-emerald-800">ឆមាសទី២</th>
                          <th rowSpan={2} className="px-3 py-3 text-center border-r border-emerald-600 bg-emerald-900">មធ្យមភាគប្រចាំឆ្នាំ</th>
                          <th rowSpan={2} className="px-3 py-3 text-center border-r border-emerald-600 bg-emerald-900">ចំណាត់ថ្នាក់</th>
                          <th rowSpan={2} className="px-3 py-3 text-center border-r border-emerald-600 bg-emerald-900">និទ្ទេស</th>
                          <th rowSpan={2} className="px-3 py-3 text-center bg-emerald-900">លទ្ធផល</th>
                        </tr>
                        <tr className="bg-emerald-600 text-white font-bold text-[11px] whitespace-nowrap">
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-500">ម.ខែ</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-500">ម.ប្រឡង</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-600 bg-emerald-700/70">ម.ឆមាស១</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-500">ម.ខែ</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-500">ម.ប្រឡង</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-600 bg-emerald-700/70">ម.ឆមាស២</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {annualReport.map((item, idx) => (
                          <tr key={item.student.id} className="hover:bg-slate-50/70 transition-colors text-xs font-semibold">
                            <td className="px-3 py-2.5 text-center font-mono text-slate-500 border-r border-slate-100">
                              {item.student.rollNumber || idx + 1}
                            </td>
                            <td className="px-3 py-2.5 text-center font-mono text-teal-600 border-r border-slate-100">
                              {item.student.studentIdCard}
                            </td>
                            <td className="px-4 py-2.5 font-bold text-slate-800 border-r border-slate-100 whitespace-nowrap">
                              {item.student.nameKhmer}
                            </td>
                            <td className="px-3 py-2.5 text-center border-r border-slate-100">
                              <span className={`px-2 py-0.5 rounded-sm text-[10px] font-bold ${
                                item.student.gender === 'ប្រុស' ? 'bg-sky-50 text-sky-700' : 'bg-pink-50 text-pink-700'
                              }`}>
                                {item.student.gender}
                              </span>
                            </td>
                            <td className="px-2.5 py-2.5 text-center font-mono text-slate-600 border-r border-slate-100">
                              {item.s1MonthlyAvg > 0 ? item.s1MonthlyAvg.toFixed(2) : '-'}
                            </td>
                            <td className="px-2.5 py-2.5 text-center font-mono text-slate-600 border-r border-slate-100">
                              {item.s1ExamAvg > 0 ? item.s1ExamAvg.toFixed(2) : '-'}
                            </td>
                            <td className="px-2.5 py-2.5 text-center font-mono font-bold text-sky-700 border-r border-slate-100 bg-sky-50/30">
                              {item.hasS1 ? item.sem1Avg.toFixed(2) : '-'}
                            </td>
                            <td className="px-2.5 py-2.5 text-center font-mono text-slate-600 border-r border-slate-100">
                              {item.s2MonthlyAvg > 0 ? item.s2MonthlyAvg.toFixed(2) : '-'}
                            </td>
                            <td className="px-2.5 py-2.5 text-center font-mono text-slate-600 border-r border-slate-100">
                              {item.s2ExamAvg > 0 ? item.s2ExamAvg.toFixed(2) : '-'}
                            </td>
                            <td className="px-2.5 py-2.5 text-center font-mono font-bold text-indigo-700 border-r border-slate-100 bg-indigo-50/30">
                              {item.hasS2 ? item.sem2Avg.toFixed(2) : '-'}
                            </td>
                            <td className="px-3 py-2.5 text-center font-mono font-extrabold text-teal-700 border-r border-slate-100 bg-teal-50/40 text-sm">
                              {item.hasAnnual ? item.annualAvg.toFixed(2) : '-'}
                            </td>
                            <td className="px-3 py-2.5 text-center font-mono font-bold text-violet-700 border-r border-slate-100">
                              {item.rank ?? '-'}
                            </td>
                            <td className="px-3 py-2.5 text-center font-bold text-slate-800 border-r border-slate-100">
                              {item.grade}
                            </td>
                            <td className="px-3 py-2.5 text-center whitespace-nowrap">
                              {item.hasAnnual ? (
                                <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                                  item.isPassed ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                                }`}>
                                  {item.isPassed ? 'ឡើងថ្នាក់' : 'ធ្លាក់'}
                                </span>
                              ) : '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* 5. STUDENT ATTENDANCE TAB - វត្តមានសិស្ស */}
      {activeTab === 'attendance' && (() => {
        const filteredAttStudents = classStudents.filter(s =>
          !attendanceSearchTerm.trim() ||
          s.nameKhmer.includes(attendanceSearchTerm.trim()) ||
          s.nameLatin.toLowerCase().includes(attendanceSearchTerm.toLowerCase()) ||
          s.studentIdCard.toLowerCase().includes(attendanceSearchTerm.toLowerCase())
        );

        const countForMonths = (studentId: string, monthsList: string[], semFilter?: 'ឆមាសទី១' | 'ឆមាសទី២') => {
          const recs = studentAttendance.filter(a => {
            if (a.studentId !== studentId) return false;
            if (monthsList.length > 0 && monthsList.includes(a.month)) return true;
            if (semFilter && a.semester === semFilter) return true;
            return false;
          });
          const present = recs.filter(r => r.status === 'វត្តមាន').length;
          const excused = recs.filter(r => r.status === 'អវត្តមានមានច្បាប់').length;
          const unexcused = recs.filter(r => r.status === 'អវត្តមានគ្មានច្បាប់').length;
          const total = present + excused + unexcused;
          const rate = total > 0 ? parseFloat(((present / total) * 100).toFixed(1)) : 100;
          return { present, excused, unexcused, totalAbsent: excused + unexcused, total, rate };
        };

        const activeSemMonths = selectedAttendanceSemester === 'ឆមាសទី១' ? sem1AttendanceMonths : sem2AttendanceMonths;

        return (
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5 print:border-none print:shadow-none print:p-0">
            {/* Print Header */}
            <div className="hidden print:block text-center space-y-1 pb-3 border-b border-slate-300">
              <p className="text-xs font-bold">ព្រះរាជាណាចក្រកម្ពុជា · ជាតិ សាសនា ព្រះមហាក្សត្រ</p>
              <p className="text-xs font-bold text-left">{schoolInfo.schoolType} {schoolInfo.schoolName}</p>
              <h3 className="text-base font-extrabold pt-1">
                {attendanceSubTab === 'monthly' && `បញ្ជីវត្តមានសិស្សប្រចាំខែ ${selectedAttendanceMonth}`}
                {attendanceSubTab === 'semester' && `សរុបវត្តមានសិស្សប្រចាំ${selectedAttendanceSemester}`}
                {attendanceSubTab === 'annual' && 'សរុបវត្តមានសិស្សប្រចាំឆ្នាំ'}
              </h3>
              <p className="text-xs">{toArabicClassnameWithPrefix(classroom.name)} · ឆ្នាំសិក្សា {config.academicYear}</p>
            </div>

            {/* Header & Controls */}
            <div className="print:hidden flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="space-y-0.5">
                <h2 className="font-bold text-slate-800 text-base sm:text-lg flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-teal-600 shrink-0" />
                  <span>
                    {attendanceSubTab === 'monthly' && `វត្តមានប្រចាំខែ (${selectedAttendanceMonth})`}
                    {attendanceSubTab === 'semester' && `វត្តមានប្រចាំឆមាស (${selectedAttendanceSemester})`}
                    {attendanceSubTab === 'annual' && 'វត្តមានប្រចាំឆ្នាំ'}
                  </span>
                </h2>
                <p className="text-slate-500 text-xs flex items-center gap-2">
                  <span>{toArabicClassnameWithPrefix(classroom.name)}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {attendanceSubTab === 'monthly' && 'កត់ត្រាវត្តមានប្រចាំថ្ងៃ និងបូកសរុបប្រចាំខែសម្រាប់សិស្សម្នាក់ៗ'}
                    {attendanceSubTab === 'semester' && 'តារាងបូកសរុបវត្តមាន ច្បាប់ និងអវត្តមានគ្មានច្បាប់តាមខែក្នុងឆមាស'}
                    {attendanceSubTab === 'annual' && 'តារាងបូកសរុបវត្តមានឆមាសទី១ ឆមាសទី២ និងពេញមួយឆ្នាំសិក្សា'}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={attendanceSearchTerm}
                    onChange={e => setAttendanceSearchTerm(e.target.value)}
                    placeholder="ស្វែងរកសិស្ស..."
                    className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-teal-500 w-40"
                  />
                </div>

                {attendanceSubTab === 'monthly' && (
                  <>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-slate-500">ថ្ងៃ៖</span>
                      <input
                        type="date"
                        value={attendanceDate}
                        onChange={e => setAttendanceDate(e.target.value)}
                        className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-teal-500"
                      />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-slate-500">ខែ៖</span>
                      <select
                        value={selectedAttendanceMonth}
                        onChange={e => setSelectedAttendanceMonth(e.target.value)}
                        className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-teal-700 outline-none cursor-pointer focus:border-teal-500"
                      >
                        <optgroup label="ឆមាសទី១">
                          {sem1AttendanceMonths.map(mon => (
                            <option key={`att-s1-${mon}`} value={mon}>{mon}</option>
                          ))}
                        </optgroup>
                        <optgroup label="ឆមាសទី២">
                          {sem2AttendanceMonths.map(mon => (
                            <option key={`att-s2-${mon}`} value={mon}>{mon}</option>
                          ))}
                        </optgroup>
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={handleMarkAllAttendancePresent}
                      className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      វត្តមានទាំងអស់
                    </button>
                  </>
                )}

                {attendanceSubTab === 'semester' && (
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                    {(['ឆមាសទី១', 'ឆមាសទី២'] as const).map(sem => (
                      <button
                        key={sem}
                        type="button"
                        onClick={() => setSelectedAttendanceSemester(sem)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                          selectedAttendanceSemester === sem
                            ? 'bg-teal-600 text-white shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {sem}
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  បោះពុម្ព
                </button>
              </div>
            </div>

            {classStudents.length === 0 ? (
              <div className="p-10 text-center text-slate-400 text-xs font-semibold">
                សូមបញ្ចូលសិស្សានុសិស្សមកកាន់ថ្នាក់រៀននេះជាមុនសិន!
              </div>
            ) : (
              <>
                {/* 5.1 វត្តមានប្រចាំខែ (Daily Entry + Monthly Totals) */}
                {attendanceSubTab === 'monthly' && (
                  <div className="overflow-x-auto border border-slate-200 rounded-xl print:border-slate-400 print:rounded-none">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-emerald-700 text-white font-bold text-xs whitespace-nowrap print:bg-slate-100 print:text-slate-900">
                          <th className="px-3 py-3 text-center w-12 border-r border-emerald-600 print:border-slate-300">ល.រ</th>
                          <th className="px-4 py-3 min-w-[150px] border-r border-emerald-600 print:border-slate-300">គោត្តនាម-នាម</th>
                          <th className="px-3 py-3 text-center border-r border-emerald-600 print:border-slate-300">ភេទ</th>
                          <th className="print:hidden px-4 py-3 text-center border-r border-emerald-600">កត់ត្រាវត្តមាន ({attendanceDate})</th>
                          <th className="print:hidden px-4 py-3 min-w-[160px] border-r border-emerald-600">កំណត់ចំណាំ / មូលហេតុ</th>
                          <th className="px-3 py-3 text-center border-r border-emerald-600 bg-emerald-800 print:bg-slate-200 print:border-slate-300">វត្តមាន (វ)</th>
                          <th className="px-3 py-3 text-center border-r border-emerald-600 bg-emerald-800 print:bg-slate-200 print:border-slate-300">ច្បាប់ (ច)</th>
                          <th className="px-3 py-3 text-center border-r border-emerald-600 bg-emerald-800 print:bg-slate-200 print:border-slate-300">អត់ច្បាប់ (អ)</th>
                          <th className="px-3 py-3 text-center bg-emerald-900 print:bg-slate-200">សរុបអវត្តមាន</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 print:divide-slate-300">
                        {filteredAttStudents.map((s, idx) => {
                          const sAtt = studentAttendance.find(a => a.studentId === s.id && a.date === attendanceDate);
                          const monStats = countForMonths(s.id, [selectedAttendanceMonth]);
                          return (
                            <tr key={s.id} className="hover:bg-slate-50/70 transition-colors text-xs font-semibold">
                              <td className="px-3 py-2.5 text-center font-mono tabular-nums text-slate-500 border-r border-slate-100 print:border-slate-300">
                                {s.rollNumber || idx + 1}
                              </td>
                              <td className="px-4 py-2.5 font-bold text-slate-800 border-r border-slate-100 whitespace-nowrap print:border-slate-300">
                                {s.nameKhmer}
                              </td>
                              <td className="px-3 py-2.5 text-center border-r border-slate-100 print:border-slate-300">
                                {s.gender}
                              </td>
                              <td className="print:hidden px-3 py-2 border-r border-slate-100">
                                <div className="flex justify-center items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleMarkStudentAttendance(s.id, 'វត្តមាន')}
                                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                                      sAtt?.status === 'វត្តមាន'
                                        ? 'bg-emerald-600 text-white shadow-2xs'
                                        : !sAtt
                                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                                  >
                                    វត្តមាន (វ)
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleMarkStudentAttendance(s.id, 'អវត្តមានមានច្បាប់')}
                                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                                      sAtt?.status === 'អវត្តមានមានច្បាប់'
                                        ? 'bg-sky-600 text-white shadow-2xs'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                                  >
                                    ច្បាប់ (ច)
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleMarkStudentAttendance(s.id, 'អវត្តមានគ្មានច្បាប់')}
                                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                                      sAtt?.status === 'អវត្តមានគ្មានច្បាប់'
                                        ? 'bg-rose-600 text-white shadow-2xs'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                                  >
                                    អត់ច្បាប់ (អ)
                                  </button>
                                </div>
                              </td>
                              <td className="print:hidden px-3 py-2 border-r border-slate-100">
                                <input
                                  type="text"
                                  value={sAtt?.notes || ''}
                                  onChange={e => handleMarkStudentAttendance(s.id, sAtt?.status || 'វត្តមាន', e.target.value)}
                                  placeholder="មូលហេតុ..."
                                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 text-xs rounded-lg focus:bg-white focus:border-teal-500 outline-none"
                                />
                              </td>
                              <td className="px-3 py-2.5 text-center font-mono tabular-nums font-bold text-emerald-700 border-r border-slate-100 bg-emerald-50/20 print:border-slate-300">
                                {monStats.present}
                              </td>
                              <td className="px-3 py-2.5 text-center font-mono tabular-nums font-bold text-sky-700 border-r border-slate-100 print:border-slate-300">
                                {monStats.excused}
                              </td>
                              <td className="px-3 py-2.5 text-center font-mono tabular-nums font-bold text-rose-600 border-r border-slate-100 print:border-slate-300">
                                {monStats.unexcused}
                              </td>
                              <td className="px-3 py-2.5 text-center font-mono tabular-nums font-extrabold text-slate-800 bg-slate-50/60 print:border-slate-300">
                                {monStats.totalAbsent}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* 5.2 វត្តមានប្រចាំឆមាស (Semester Summary by Month) */}
                {attendanceSubTab === 'semester' && (
                  <div className="overflow-x-auto border border-slate-200 rounded-xl print:border-slate-400 print:rounded-none">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-emerald-700 text-white font-bold text-xs whitespace-nowrap print:bg-slate-100 print:text-slate-900">
                          <th rowSpan={2} className="px-3 py-2.5 text-center w-12 border-r border-emerald-600 print:border-slate-300">ល.រ</th>
                          <th rowSpan={2} className="px-3 py-2.5 text-center border-r border-emerald-600 print:border-slate-300">អត្តលេខ</th>
                          <th rowSpan={2} className="px-4 py-2.5 min-w-[150px] border-r border-emerald-600 print:border-slate-300">គោត្តនាម-នាម</th>
                          <th rowSpan={2} className="px-3 py-2.5 text-center border-r border-emerald-600 print:border-slate-300">ភេទ</th>
                          <th colSpan={Math.max(activeSemMonths.length, 1)} className="px-3 py-1.5 text-center border-r border-b border-emerald-600 bg-emerald-800 print:bg-slate-200 print:border-slate-300">
                            អវត្តមានតាមខែ ({selectedAttendanceSemester} · ច/អ)
                          </th>
                          <th rowSpan={2} className="px-3 py-2.5 text-center border-r border-emerald-600 bg-emerald-900 print:bg-slate-200 print:border-slate-300">វត្តមាន</th>
                          <th rowSpan={2} className="px-3 py-2.5 text-center border-r border-emerald-600 bg-emerald-900 print:bg-slate-200 print:border-slate-300">មានច្បាប់ (ច)</th>
                          <th rowSpan={2} className="px-3 py-2.5 text-center border-r border-emerald-600 bg-emerald-900 print:bg-slate-200 print:border-slate-300">គ្មានច្បាប់ (អ)</th>
                          <th rowSpan={2} className="px-3 py-2.5 text-center border-r border-emerald-600 bg-emerald-900 print:bg-slate-200 print:border-slate-300">សរុបអវត្តមាន</th>
                          <th rowSpan={2} className="px-3 py-2.5 text-center bg-emerald-900 print:bg-slate-200">% វត្តមាន</th>
                        </tr>
                        <tr className="bg-emerald-600 text-white font-bold text-[11px] whitespace-nowrap print:bg-slate-100 print:text-slate-900">
                          {activeSemMonths.length > 0 ? activeSemMonths.map(mon => (
                            <th key={`sem-h-${mon}`} className="px-2.5 py-1.5 text-center border-r border-emerald-500 print:border-slate-300">
                              {mon}
                            </th>
                          )) : (
                            <th className="px-2.5 py-1.5 text-center border-r border-emerald-500">-</th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 tabular-nums font-semibold text-xs">
                        {filteredAttStudents.map((s, idx) => {
                          const semStats = countForMonths(s.id, activeSemMonths, selectedAttendanceSemester);
                          return (
                            <tr key={s.id} className="hover:bg-slate-50/70">
                              <td className="px-3 py-2.5 text-center font-mono text-slate-500 border-r border-slate-100 print:border-slate-300">
                                {s.rollNumber || idx + 1}
                              </td>
                              <td className="px-3 py-2.5 text-center font-mono text-teal-600 border-r border-slate-100 print:border-slate-300">
                                {s.studentIdCard || '-'}
                              </td>
                              <td className="px-4 py-2.5 font-bold text-slate-800 border-r border-slate-100 whitespace-nowrap print:border-slate-300">
                                {s.nameKhmer}
                              </td>
                              <td className="px-3 py-2.5 text-center border-r border-slate-100 print:border-slate-300">
                                {s.gender}
                              </td>
                              {activeSemMonths.length > 0 ? activeSemMonths.map(mon => {
                                const mStats = countForMonths(s.id, [mon]);
                                return (
                                  <td key={`sem-c-${s.id}-${mon}`} className="px-2.5 py-2.5 text-center font-mono border-r border-slate-100 print:border-slate-300">
                                    {mStats.totalAbsent > 0 ? (
                                      <span>
                                        <span className="text-sky-700">{mStats.excused}</span>
                                        <span className="text-slate-300">/</span>
                                        <span className="text-rose-600">{mStats.unexcused}</span>
                                      </span>
                                    ) : (
                                      <span className="text-slate-300">-</span>
                                    )}
                                  </td>
                                );
                              }) : (
                                <td className="px-2.5 py-2.5 text-center text-slate-300 border-r border-slate-100">-</td>
                              )}
                              <td className="px-3 py-2.5 text-center font-mono font-bold text-emerald-700 border-r border-slate-100 bg-emerald-50/20 print:border-slate-300">
                                {semStats.present}
                              </td>
                              <td className="px-3 py-2.5 text-center font-mono font-bold text-sky-700 border-r border-slate-100 print:border-slate-300">
                                {semStats.excused}
                              </td>
                              <td className="px-3 py-2.5 text-center font-mono font-bold text-rose-600 border-r border-slate-100 print:border-slate-300">
                                {semStats.unexcused}
                              </td>
                              <td className="px-3 py-2.5 text-center font-mono font-extrabold text-slate-800 border-r border-slate-100 bg-slate-50/50 print:border-slate-300">
                                {semStats.totalAbsent}
                              </td>
                              <td className="px-3 py-2.5 text-center font-mono font-bold text-teal-700 print:border-slate-300">
                                {semStats.total > 0 ? `${semStats.rate}%` : '-'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* 5.3 វត្តមានប្រចាំឆ្នាំ (Annual Attendance Summary) */}
                {attendanceSubTab === 'annual' && (
                  <div className="overflow-x-auto border border-slate-200 rounded-xl print:border-slate-400 print:rounded-none">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-emerald-700 text-white font-bold text-xs whitespace-nowrap print:bg-slate-100 print:text-slate-900">
                          <th rowSpan={2} className="px-3 py-2.5 text-center w-12 border-r border-emerald-600 print:border-slate-300">ល.រ</th>
                          <th rowSpan={2} className="px-3 py-2.5 text-center border-r border-emerald-600 print:border-slate-300">អត្តលេខ</th>
                          <th rowSpan={2} className="px-4 py-2.5 min-w-[150px] border-r border-emerald-600 print:border-slate-300">គោត្តនាម-នាម</th>
                          <th rowSpan={2} className="px-3 py-2.5 text-center border-r border-emerald-600 print:border-slate-300">ភេទ</th>
                          <th colSpan={3} className="px-3 py-1.5 text-center border-r border-b border-emerald-600 bg-emerald-800 print:bg-slate-200 print:border-slate-300">ឆមាសទី១</th>
                          <th colSpan={3} className="px-3 py-1.5 text-center border-r border-b border-emerald-600 bg-emerald-800 print:bg-slate-200 print:border-slate-300">ឆមាសទី២</th>
                          <th colSpan={5} className="px-3 py-1.5 text-center border-b border-emerald-600 bg-emerald-900 print:bg-slate-200 print:border-slate-300">សរុបប្រចាំឆ្នាំ</th>
                        </tr>
                        <tr className="bg-emerald-600 text-white font-bold text-[11px] whitespace-nowrap print:bg-slate-100 print:text-slate-900">
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-500 print:border-slate-300">ច្បាប់</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-500 print:border-slate-300">អត់ច្បាប់</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-600 bg-emerald-700/70 print:bg-slate-200 print:border-slate-300">សរុប</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-500 print:border-slate-300">ច្បាប់</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-500 print:border-slate-300">អត់ច្បាប់</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-600 bg-emerald-700/70 print:bg-slate-200 print:border-slate-300">សរុប</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-500 print:border-slate-300">វត្តមាន</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-500 print:border-slate-300">ច្បាប់</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-500 print:border-slate-300">អត់ច្បាប់</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-500 print:border-slate-300">សរុបអវត្តមាន</th>
                          <th className="px-2.5 py-1.5 text-center print:border-slate-300">% វត្តមាន</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 tabular-nums font-semibold text-xs">
                        {filteredAttStudents.map((s, idx) => {
                          const s1 = countForMonths(s.id, sem1AttendanceMonths, 'ឆមាសទី១');
                          const s2 = countForMonths(s.id, sem2AttendanceMonths, 'ឆមាសទី២');
                          const totalPresent = s1.present + s2.present;
                          const totalExcused = s1.excused + s2.excused;
                          const totalUnexcused = s1.unexcused + s2.unexcused;
                          const totalAbsent = totalExcused + totalUnexcused;
                          const totalRecords = totalPresent + totalAbsent;
                          const rate = totalRecords > 0 ? parseFloat(((totalPresent / totalRecords) * 100).toFixed(1)) : 0;

                          return (
                            <tr key={s.id} className="hover:bg-slate-50/70">
                              <td className="px-3 py-2.5 text-center font-mono text-slate-500 border-r border-slate-100 print:border-slate-300">
                                {s.rollNumber || idx + 1}
                              </td>
                              <td className="px-3 py-2.5 text-center font-mono text-teal-600 border-r border-slate-100 print:border-slate-300">
                                {s.studentIdCard || '-'}
                              </td>
                              <td className="px-4 py-2.5 font-bold text-slate-800 border-r border-slate-100 whitespace-nowrap print:border-slate-300">
                                {s.nameKhmer}
                              </td>
                              <td className="px-3 py-2.5 text-center border-r border-slate-100 print:border-slate-300">
                                {s.gender}
                              </td>
                              <td className="px-2.5 py-2.5 text-center font-mono text-sky-700 border-r border-slate-100 print:border-slate-300">{s1.excused}</td>
                              <td className="px-2.5 py-2.5 text-center font-mono text-rose-600 border-r border-slate-100 print:border-slate-300">{s1.unexcused}</td>
                              <td className="px-2.5 py-2.5 text-center font-mono font-bold text-slate-800 border-r border-slate-100 bg-slate-50/40 print:border-slate-300">{s1.totalAbsent}</td>
                              <td className="px-2.5 py-2.5 text-center font-mono text-sky-700 border-r border-slate-100 print:border-slate-300">{s2.excused}</td>
                              <td className="px-2.5 py-2.5 text-center font-mono text-rose-600 border-r border-slate-100 print:border-slate-300">{s2.unexcused}</td>
                              <td className="px-2.5 py-2.5 text-center font-mono font-bold text-slate-800 border-r border-slate-100 bg-slate-50/40 print:border-slate-300">{s2.totalAbsent}</td>
                              <td className="px-2.5 py-2.5 text-center font-mono font-bold text-emerald-700 border-r border-slate-100 bg-emerald-50/20 print:border-slate-300">{totalPresent}</td>
                              <td className="px-2.5 py-2.5 text-center font-mono font-bold text-sky-700 border-r border-slate-100 print:border-slate-300">{totalExcused}</td>
                              <td className="px-2.5 py-2.5 text-center font-mono font-bold text-rose-600 border-r border-slate-100 print:border-slate-300">{totalUnexcused}</td>
                              <td className="px-2.5 py-2.5 text-center font-mono font-extrabold text-slate-900 border-r border-slate-100 bg-slate-50/60 print:border-slate-300">{totalAbsent}</td>
                              <td className="px-3 py-2.5 text-center font-mono font-bold text-teal-700 print:border-slate-300">
                                {totalRecords > 0 ? `${rate}%` : '-'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>
        );
      })()}

      {/* 6. RESULTS & REPORTS SUITE - លទ្ធផលសិក្សា */}
      {activeTab === 'results' && (
        <div className="space-y-5">
          {/* Shared Period & Sub-View Header Bar (Hidden when printing) */}
          <div className="print:hidden bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <h2 className="font-bold text-slate-800 text-base sm:text-lg flex items-center gap-2">
                {resultsSubTab === 'ranking' && <Award className="w-5 h-5 text-teal-600 shrink-0" />}
                {resultsSubTab === 'honor' && <Star className="w-5 h-5 text-amber-500 shrink-0" />}
                {resultsSubTab === 'study_info' && <GraduationCap className="w-5 h-5 text-teal-600 shrink-0" />}
                {resultsSubTab === 'report_card' && <FileText className="w-5 h-5 text-teal-600 shrink-0" />}
                {resultsSubTab === 'sikha_karik' && <BookOpen className="w-5 h-5 text-teal-600 shrink-0" />}
                {resultsSubTab === 'subject_stats' && <BarChart3 className="w-5 h-5 text-teal-600 shrink-0" />}
                <span>
                  {resultsSubTab === 'ranking' && 'តារាងចំណាត់ថ្នាក់'}
                  {resultsSubTab === 'honor' && 'តារាងកិត្តិយស'}
                  {resultsSubTab === 'study_info' && 'ព័ត៌មានសិក្សា'}
                  {resultsSubTab === 'report_card' && 'ព្រឹត្តបត្រពិន្ទុ'}
                  {resultsSubTab === 'sikha_karik' && 'សិក្ខាគារិក'}
                  {resultsSubTab === 'subject_stats' && 'រាប់សិស្សតាមមុខវិជ្ជា'}
                </span>
              </h2>
              <p className="text-xs text-slate-500 flex items-center gap-2">
                <span>{toArabicClassnameWithPrefix(classroom.name)}</span>
                <span aria-hidden="true">·</span>
                <span>{resultsPeriodLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">សិស្សសរុប {classStudents.length} នាក់</span>
              </p>
            </div>

            {/* Period Selector Controls */}
            {resultsSubTab !== 'sikha_karik' && (
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                  {[
                    { id: 'monthly', label: 'ប្រចាំខែ' },
                    { id: 'sem1', label: 'ឆមាសទី១' },
                    { id: 'sem2', label: 'ឆមាសទី២' },
                    { id: 'annual', label: 'ប្រចាំឆ្នាំ' },
                  ].map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setResultsPeriodType(p.id as any)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        resultsPeriodType === p.id
                          ? 'bg-teal-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                {resultsPeriodType === 'monthly' && (
                  <select
                    value={resultsMonth}
                    onChange={e => setResultsMonth(e.target.value)}
                    className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-teal-700 outline-none cursor-pointer focus:border-teal-500"
                  >
                    <optgroup label="ឆមាសទី១">
                      {config.semester1Months.map(mon => (
                        <option key={`r-s1-${mon}`} value={mon}>{mon}</option>
                      ))}
                    </optgroup>
                    <optgroup label="ឆមាសទី២">
                      {config.semester2Months.map(mon => (
                        <option key={`r-s2-${mon}`} value={mon}>{mon}</option>
                      ))}
                    </optgroup>
                  </select>
                )}
              </div>
            )}
          </div>

          {classStudents.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200/80 text-center text-slate-400 text-xs font-semibold">
              មិនទាន់មានទិន្នន័យសិស្សនៅក្នុងថ្នាក់រៀននេះនៅឡើយទេ។ សូមបញ្ចូលសិស្សជាមុនសិន។
            </div>
          ) : (
            <>
              {/* 6.1 តារាងចំណាត់ថ្នាក់ (Ranking Table) */}
              {resultsSubTab === 'ranking' && (() => {
                const rankedOnly = resultsPeriodReport.filter(r => r.hasData);
                const passedCount = rankedOnly.filter(r => r.isPassed).length;
                const femaleCount = classStudents.filter(s => s.gender === 'ស្រី').length;
                const classAvg = rankedOnly.length > 0
                  ? (rankedOnly.reduce((sum, r) => sum + r.average, 0) / rankedOnly.length).toFixed(2)
                  : '0.00';
                const filteredRows = resultsPeriodReport.filter(r =>
                  !resultsSearchTerm.trim() ||
                  r.student.nameKhmer.includes(resultsSearchTerm.trim()) ||
                  r.student.nameLatin.toLowerCase().includes(resultsSearchTerm.toLowerCase()) ||
                  r.student.studentIdCard.toLowerCase().includes(resultsSearchTerm.toLowerCase())
                );

                return (
                  <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5 print:border-none print:shadow-none print:p-0">
                    {/* Print Header */}
                    <div className="hidden print:block text-center space-y-1 pb-4 border-b border-slate-300">
                      <p className="text-xs font-bold">ព្រះរាជាណាចក្រកម្ពុជា · ជាតិ សាសនា ព្រះមហាក្សត្រ</p>
                      <p className="text-xs font-bold text-left">{schoolInfo.schoolType} {schoolInfo.schoolName}</p>
                      <h3 className="text-base font-extrabold pt-2">តារាងចំណាត់ថ្នាក់សិស្ស {toArabicClassnameWithPrefix(classroom.name)}</h3>
                      <p className="text-xs">{resultsPeriodLabel} · ឆ្នាំសិក្សា {config.academicYear}</p>
                    </div>

                    {/* Toolbar + Clean KPIs */}
                    <div className="print:hidden flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 tabular-nums">
                        <span>សិស្សសរុប <strong className="text-slate-900">{classStudents.length}</strong> នាក់ (ស្រី {femaleCount})</span>
                        <span className="text-slate-300" aria-hidden="true">|</span>
                        <span>ជាប់មធ្យមភាគ <strong className="text-emerald-700">{passedCount}</strong>/{rankedOnly.length}</span>
                        <span className="text-slate-300" aria-hidden="true">|</span>
                        <span>មធ្យមភាគថ្នាក់ <strong className="text-teal-700">{classAvg}</strong></span>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            value={resultsSearchTerm}
                            onChange={e => setResultsSearchTerm(e.target.value)}
                            placeholder="ស្វែងរកសិស្ស..."
                            className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:bg-white focus:border-teal-500 w-44"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          បោះពុម្ព
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto border border-slate-200 rounded-xl print:border-slate-400 print:rounded-none">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-emerald-700 text-white font-bold text-xs whitespace-nowrap print:bg-slate-100 print:text-slate-900">
                            <th className="px-3 py-3 text-center border-r border-emerald-600 print:border-slate-300">ចំណាត់ថ្នាក់</th>
                            <th className="px-3 py-3 text-center border-r border-emerald-600 print:border-slate-300">អត្តលេខ</th>
                            <th className="px-4 py-3 border-r border-emerald-600 print:border-slate-300">គោត្តនាម-នាម</th>
                            <th className="px-4 py-3 border-r border-emerald-600 print:border-slate-300">ឈ្មោះឡាតាំង</th>
                            <th className="px-3 py-3 text-center border-r border-emerald-600 print:border-slate-300">ភេទ</th>
                            <th className="px-4 py-3 text-right border-r border-emerald-600 print:border-slate-300">ពិន្ទុបូកសរុប</th>
                            <th className="px-4 py-3 text-center border-r border-emerald-600 print:border-slate-300">មធ្យមភាគ</th>
                            <th className="px-3 py-3 text-center border-r border-emerald-600 print:border-slate-300">និទ្ទេស</th>
                            <th className="px-3 py-3 text-center border-r border-emerald-600 print:border-slate-300">លទ្ធផល</th>
                            <th className="print:hidden px-3 py-3 text-right">សកម្មភាព</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 print:divide-slate-300">
                          {filteredRows.map(item => (
                            <tr key={item.student.id} className="hover:bg-slate-50/70 transition-colors text-xs font-semibold">
                              <td className="px-3 py-2.5 text-center font-mono tabular-nums font-extrabold text-slate-800 border-r border-slate-100 print:border-slate-300">
                                {item.rank !== null ? item.rank : '-'}
                              </td>
                              <td className="px-3 py-2.5 text-center font-mono tabular-nums text-teal-600 border-r border-slate-100 print:border-slate-300">
                                {item.student.studentIdCard || '-'}
                              </td>
                              <td className="px-4 py-2.5 font-bold text-slate-800 border-r border-slate-100 whitespace-nowrap print:border-slate-300">
                                {item.student.nameKhmer}
                              </td>
                              <td className={`px-4 py-2.5 uppercase font-mono border-r border-slate-100 whitespace-nowrap print:border-slate-300 ${
                                item.student.gender === 'ប្រុស' ? 'text-blue-600' : 'text-rose-600'
                              }`}>
                                {item.student.nameLatin || '-'}
                              </td>
                              <td className="px-3 py-2.5 text-center border-r border-slate-100 print:border-slate-300">
                                {item.student.gender}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700 border-r border-slate-100 print:border-slate-300">
                                {item.hasData ? item.totalPoints.toFixed(2) : '-'}
                              </td>
                              <td className="px-4 py-2.5 text-center font-mono tabular-nums font-extrabold text-teal-700 border-r border-slate-100 bg-teal-50/30 print:border-slate-300">
                                {item.hasData ? item.average.toFixed(2) : '-'}
                              </td>
                              <td className="px-3 py-2.5 text-center font-bold text-slate-800 border-r border-slate-100 print:border-slate-300">
                                {item.grade}
                              </td>
                              <td className={`px-3 py-2.5 text-center font-bold border-r border-slate-100 whitespace-nowrap print:border-slate-300 ${
                                !item.hasData ? 'text-slate-400' : item.isPassed ? 'text-emerald-700' : 'text-rose-600'
                              }`}>
                                {item.hasData ? (item.isPassed ? 'ជាប់' : 'ធ្លាក់') : '-'}
                              </td>
                              <td className="print:hidden px-3 py-2 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedReportStudentId(item.student.id);
                                      setResultsSubTab('report_card');
                                    }}
                                    className="px-2.5 py-1 bg-slate-100 hover:bg-teal-600 text-slate-700 hover:text-white rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                                  >
                                    ព្រឹត្តបត្រ
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setCertificateStudent(item.student);
                                      setCertificateRank(String(item.rank ?? '-'));
                                      setResultsSubTab('honor');
                                    }}
                                    className="px-2.5 py-1 bg-amber-50 hover:bg-amber-600 text-amber-800 hover:text-white rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                                  >
                                    ប័ណ្ណសរសើរ
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}

              {/* 6.2 តារាងកិត្តិយស (Honor Roll & Certificate of Merit) */}
              {resultsSubTab === 'honor' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Honor Roll List */}
                  <div className={`lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5 ${
                    honorPrintTarget === 'certificate' ? 'print:hidden' : 'print:border-none print:shadow-none print:col-span-12'
                  }`}>
                    {/* Print Header for Honor Roll */}
                    <div className="hidden print:block text-center space-y-1 pb-4 border-b border-amber-300">
                      <p className="text-xs font-bold">ព្រះរាជាណាចក្រកម្ពុជា · ជាតិ សាសនា ព្រះមហាក្សត្រ</p>
                      <p className="text-xs font-bold text-left">{schoolInfo.schoolType} {schoolInfo.schoolName}</p>
                      <h2 className="text-xl font-extrabold text-amber-700 pt-2">តារាងកិត្តិយស</h2>
                      <p className="text-xs font-bold">{toArabicClassnameWithPrefix(classroom.name)} · {resultsPeriodLabel} · ឆ្នាំសិក្សា {config.academicYear}</p>
                    </div>

                    <div className="print:hidden flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                      <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                        <button
                          type="button"
                          onClick={() => setHonorFilterMode('top5')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            honorFilterMode === 'top5' ? 'bg-amber-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          កំពូលទាំង ៥ នាក់
                        </button>
                        <button
                          type="button"
                          onClick={() => setHonorFilterMode('gte38')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            honorFilterMode === 'gte38' ? 'bg-amber-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          មធ្យមភាគ ≥ ៣៨
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setHonorPrintTarget('honor_roll');
                          setPendingPrint(true);
                        }}
                        className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        បោះពុម្ពតារាងកិត្តិយស
                      </button>
                    </div>

                    {honorRollStudents.length === 0 ? (
                      <div className="py-12 text-center text-xs text-slate-400 font-semibold border border-dashed border-slate-200 rounded-xl">
                        មិនទាន់មានទិន្នន័យសិស្សសម្រាប់តារាងកិត្តិយសក្នុងរយៈពេលនេះនៅឡើយទេ។
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                        {honorRollStudents.map(h => {
                          const isSelected = certificateStudent?.id === h.student.id;
                          return (
                            <div
                              key={h.student.id}
                              onClick={() => {
                                setCertificateStudent(h.student);
                                setCertificateRank(String(h.rank ?? '១'));
                              }}
                              className={`p-3.5 flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                                isSelected ? 'bg-amber-50/70' : 'hover:bg-slate-50'
                              }`}
                            >
                              <div className="flex items-center gap-3.5 min-w-0">
                                <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-mono font-extrabold text-sm tabular-nums shrink-0 ${
                                  h.rank === 1 ? 'bg-amber-500 text-white' :
                                  h.rank === 2 ? 'bg-slate-700 text-white' :
                                  h.rank === 3 ? 'bg-amber-700 text-white' : 'bg-slate-100 text-slate-700'
                                }`}>
                                  {h.rank}
                                </div>
                                {h.student.photoUrl ? (
                                  <img
                                    src={h.student.photoUrl}
                                    alt={h.student.nameKhmer}
                                    className="w-10 h-10 rounded-lg object-cover object-top border border-slate-200 shrink-0"
                                    referrerPolicy="no-referrer"
                                  />
                                ) : (
                                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0 ${
                                    h.student.gender === 'ប្រុស' ? 'bg-sky-600' : 'bg-rose-500'
                                  }`}>
                                    {h.student.gender === 'ប្រុស' ? 'ប' : 'ស'}
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <p className="font-bold text-slate-900 text-sm truncate">{h.student.nameKhmer}</p>
                                  <p className="text-[11px] text-slate-500 flex items-center gap-2">
                                    <span>{h.student.studentIdCard || '-'}</span>
                                    <span aria-hidden="true">·</span>
                                    <span>{h.student.gender}</span>
                                    <span aria-hidden="true">·</span>
                                    <span>និទ្ទេស {h.grade}</span>
                                  </p>
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <p className="text-sm font-mono tabular-nums font-extrabold text-amber-700">{h.average.toFixed(2)}</p>
                                <p className="text-[11px] text-slate-400 tabular-nums">ចំណាត់ថ្នាក់ទី {h.rank}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Certificate of Merit Preview & Print */}
                  <div className={`lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4 ${
                    honorPrintTarget === 'honor_roll' ? 'print:hidden' : ''
                  }`}>
                    <h3 className="print:hidden font-bold text-slate-800 text-sm flex items-center gap-2 border-b border-slate-100 pb-3">
                      <Award className="w-4 h-4 text-teal-600" />
                      <span>ប័ណ្ណសរសើរ / លិខិតកោតសរសើរ</span>
                    </h3>

                    {certificateStudent ? (
                      <div className="space-y-4 text-center">
                        <div className="print:hidden text-xs text-slate-600">
                          សិស្ស៖ <strong className="text-slate-900">{certificateStudent.nameKhmer}</strong> · ចំណាត់ថ្នាក់ទី <strong className="text-amber-700">{certificateRank}</strong>
                        </div>

                        <div className="p-5 bg-amber-50/40 rounded-xl border-4 border-amber-500 flex flex-col items-center justify-center text-center space-y-2.5 relative print:max-w-xl print:mx-auto print:p-10 print:border-[10px]">
                          <div className="absolute inset-1.5 border border-dashed border-amber-600/40 pointer-events-none" />
                          <p className="text-[10px] font-extrabold text-slate-700">ព្រះរាជាណាចក្រកម្ពុជា</p>
                          <p className="text-[9px] font-bold text-slate-500">ជាតិ សាសនា ព្រះមហាក្សត្រ</p>
                          <div className="w-16 border-b border-slate-300" />
                          <p className="text-sm font-extrabold text-amber-700 pt-1">ប័ណ្ណសរសើរ</p>
                          <p className="text-xs text-slate-700 leading-relaxed px-2">
                            {schoolInfo.schoolType} {schoolInfo.schoolName} សូមកោតសរសើរ និងជូនប័ណ្ណសរសើរនេះចំពោះសិស្ស <strong className="text-slate-900">{certificateStudent.nameKhmer}</strong> សិក្សានៅ <strong className="text-slate-900">{toArabicClassnameWithPrefix(classroom.name)}</strong> ដែលបានទទួលចំណាត់ថ្នាក់ទី <strong className="text-amber-800">{certificateRank}</strong> ក្នុង {resultsPeriodLabel} ឆ្នាំសិក្សា {config.academicYear}។
                          </p>
                          <div className="w-full pt-4 flex justify-between text-[10px] text-slate-600 font-semibold px-2">
                            <div className="text-left">
                              <p>គ្រូបន្ទុកថ្នាក់</p>
                              <p className="pt-4 font-bold text-slate-800">{selectedTeacher?.name || config.homeTeacherName}</p>
                            </div>
                            <div className="text-right">
                              <p>នាយកសាលា</p>
                              <p className="pt-4 font-bold text-slate-800">{schoolInfo.directorName}</p>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setHonorPrintTarget('certificate');
                            setPendingPrint(true);
                          }}
                          className="print:hidden py-2.5 px-4 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer w-full transition-colors"
                        >
                          <Printer className="w-4 h-4" />
                          បោះពុម្ពប័ណ្ណសរសើរ
                        </button>
                      </div>
                    ) : (
                      <div className="py-12 border border-dashed border-slate-200 rounded-xl text-center text-slate-400 text-xs">
                        សូមចុចជ្រើសរើសឈ្មោះសិស្សពីតារាងកិត្តិយសខាងឆ្វេង ដើម្បីមើល និងបោះពុម្ពប័ណ្ណសរសើរ។
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 6.3 ព័ត៌មានសិក្សា (Academic Info / Full Subject Score Matrix) */}
              {resultsSubTab === 'study_info' && (
                <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4 print:border-none print:shadow-none print:p-0">
                  <div className="hidden print:block text-center space-y-1 pb-3 border-b border-slate-300">
                    <p className="text-xs font-bold">ព្រះរាជាណាចក្រកម្ពុជា · ជាតិ សាសនា ព្រះមហាក្សត្រ</p>
                    <p className="text-xs font-bold text-left">{schoolInfo.schoolType} {schoolInfo.schoolName}</p>
                    <h3 className="text-base font-extrabold pt-1">តារាងព័ត៌មានសិក្សា {toArabicClassnameWithPrefix(classroom.name)}</h3>
                    <p className="text-xs">{resultsPeriodLabel} · ឆ្នាំសិក្សា {config.academicYear}</p>
                  </div>

                  <div className="print:hidden flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <p className="text-xs text-slate-500">
                      តារាងលម្អិតពិន្ទុតាមមុខវិជ្ជានីមួយៗ មធ្យមភាគ ចំណាត់ថ្នាក់ និទ្ទេស និងវត្តមានរបស់សិស្ស
                    </p>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      បោះពុម្ព
                    </button>
                  </div>

                  <div className="overflow-x-auto border border-slate-200 rounded-xl print:border-slate-400 print:rounded-none">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-emerald-700 text-white font-bold text-xs whitespace-nowrap print:bg-slate-100 print:text-slate-900">
                          <th className="px-3 py-3 text-center w-12 border-r border-emerald-600 sticky left-0 bg-emerald-700 z-10 print:static print:bg-slate-100">ល.រ</th>
                          <th className="px-4 py-3 min-w-[150px] border-r border-emerald-600 sticky left-12 bg-emerald-700 z-10 print:static print:bg-slate-100">គោត្តនាម-នាម</th>
                          <th className="px-3 py-3 text-center border-r border-emerald-600">ភេទ</th>
                          {activeResultsSubjects.map(sub => {
                            const mx = sub.maxScore || (sub.coefficient * 50);
                            return (
                              <th key={sub.id} className="px-2.5 py-2.5 text-center min-w-[76px] border-r border-emerald-600">
                                <div>{sub.name}</div>
                                <div className="text-[10px] text-emerald-100 print:text-slate-600">({mx})</div>
                              </th>
                            );
                          })}
                          <th className="px-3 py-3 text-center border-r border-emerald-600 bg-emerald-800 print:bg-slate-200">សរុប</th>
                          <th className="px-3 py-3 text-center border-r border-emerald-600 bg-emerald-800 print:bg-slate-200">មធ្យមភាគ</th>
                          <th className="px-3 py-3 text-center border-r border-emerald-600 bg-emerald-800 print:bg-slate-200">ចំណាត់ថ្នាក់</th>
                          <th className="px-3 py-3 text-center border-r border-emerald-600 bg-emerald-800 print:bg-slate-200">និទ្ទេស</th>
                          <th className="px-3 py-3 text-center border-r border-emerald-600 bg-emerald-900 print:bg-slate-200">ច្បាប់/អត់ច្បាប់</th>
                          <th className="px-3 py-3 text-center bg-emerald-900 print:bg-slate-200">លទ្ធផល</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {resultsPeriodReport.map((item, idx) => (
                          <tr key={item.student.id} className="hover:bg-slate-50/70 text-xs font-semibold">
                            <td className="px-3 py-2 text-center font-mono tabular-nums text-slate-500 border-r border-slate-100 sticky left-0 bg-white print:static">
                              {item.student.rollNumber || idx + 1}
                            </td>
                            <td className="px-4 py-2 font-bold text-slate-800 border-r border-slate-100 sticky left-12 bg-white whitespace-nowrap print:static">
                              {item.student.nameKhmer}
                            </td>
                            <td className="px-3 py-2 text-center border-r border-slate-100">
                              {item.student.gender}
                            </td>
                            {activeResultsSubjects.map(sub => {
                              const val = item.subjectScores[sub.id];
                              const mx = sub.maxScore || (sub.coefficient * 50);
                              const isLow = val !== null && val !== undefined && val < mx / 2;
                              return (
                                <td
                                  key={sub.id}
                                  className={`px-2.5 py-2 text-center font-mono tabular-nums border-r border-slate-100 ${
                                    val === null ? 'text-slate-300' : isLow ? 'text-rose-600' : 'text-slate-700'
                                  }`}
                                >
                                  {val !== null ? val : '-'}
                                </td>
                              );
                            })}
                            <td className="px-3 py-2 text-center font-mono tabular-nums font-bold text-slate-700 border-r border-slate-100 bg-slate-50/50">
                              {item.hasData ? item.totalPoints.toFixed(1) : '-'}
                            </td>
                            <td className="px-3 py-2 text-center font-mono tabular-nums font-extrabold text-teal-700 border-r border-slate-100 bg-teal-50/30">
                              {item.hasData ? item.average.toFixed(2) : '-'}
                            </td>
                            <td className="px-3 py-2 text-center font-mono tabular-nums font-bold text-violet-700 border-r border-slate-100">
                              {item.rank ?? '-'}
                            </td>
                            <td className="px-3 py-2 text-center font-bold text-slate-800 border-r border-slate-100">
                              {item.grade}
                            </td>
                            <td className="px-3 py-2 text-center font-mono tabular-nums text-slate-600 border-r border-slate-100 whitespace-nowrap">
                              {item.attendance.excused} / {item.attendance.unexcused}
                            </td>
                            <td className={`px-3 py-2 text-center font-bold whitespace-nowrap ${
                              !item.hasData ? 'text-slate-400' : item.isPassed ? 'text-emerald-700' : 'text-rose-600'
                            }`}>
                              {item.hasData ? (item.isPassed ? 'ជាប់' : 'ធ្លាក់') : '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 6.4 ព្រឹត្តបត្រពិន្ទុ (Individual Student Report Card) */}
              {resultsSubTab === 'report_card' && (() => {
                const currentIdx = classStudents.findIndex(s => s.id === selectedReportStudentId);
                const activeStudent = currentIdx >= 0 ? classStudents[currentIdx] : classStudents[0];
                const studentReport = resultsPeriodReport.find(r => r.student.id === activeStudent?.id);

                return (
                  <div className="space-y-4">
                    {/* Student Switcher Bar */}
                    <div className="print:hidden bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={currentIdx <= 0}
                          onClick={() => currentIdx > 0 && setSelectedReportStudentId(classStudents[currentIdx - 1].id)}
                          className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                          title="សិស្សមុន"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <select
                          value={activeStudent?.id || ''}
                          onChange={e => setSelectedReportStudentId(e.target.value)}
                          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-teal-500 min-w-[220px]"
                        >
                          {classStudents.map((s, idx) => (
                            <option key={s.id} value={s.id}>
                              {s.rollNumber || idx + 1}. {s.nameKhmer} ({s.studentIdCard || '-'})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={currentIdx < 0 || currentIdx >= classStudents.length - 1}
                          onClick={() => currentIdx < classStudents.length - 1 && setSelectedReportStudentId(classStudents[currentIdx + 1].id)}
                          className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                          title="សិស្សបន្ទាប់"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
                      >
                        <Printer className="w-4 h-4" />
                        បោះពុម្ពព្រឹត្តបត្រពិន្ទុ
                      </button>
                    </div>

                    {/* Printable Official Cambodian Report Card Sheet */}
                    {activeStudent && studentReport && (
                      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-xs max-w-4xl mx-auto space-y-6 print:border-none print:shadow-none print:p-4 print:max-w-none">
                        {/* MoEYS Header */}
                        <div className="text-center space-y-1">
                          <p className="text-xs font-extrabold text-slate-800">ព្រះរាជាណាចក្រកម្ពុជា</p>
                          <p className="text-[11px] font-bold text-slate-600">ជាតិ សាសនា ព្រះមហាក្សត្រ</p>
                          <div className="w-24 border-b border-slate-300 mx-auto my-1" />
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 text-xs font-bold text-slate-700">
                          <div>
                            <p>មន្ទីរអប់រំ យុវជន និងកីឡា {schoolInfo.province}</p>
                            <p>{schoolInfo.schoolType} {schoolInfo.schoolName}</p>
                          </div>
                          <div className="sm:text-right">
                            <p>ឆ្នាំសិក្សា៖ {config.academicYear}</p>
                            <p>{toArabicClassnameWithPrefix(classroom.name)}</p>
                          </div>
                        </div>

                        <div className="text-center py-2 border-y border-slate-200">
                          <h3 className="text-base font-extrabold text-slate-900">ព្រឹត្តបត្រពិន្ទុសិស្ស</h3>
                          <p className="text-xs font-bold text-teal-700 mt-0.5">{resultsPeriodLabel}</p>
                        </div>

                        {/* Student Identity Strip */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-50/70 p-4 rounded-xl border border-slate-200/80">
                          <div>
                            <span className="text-slate-500">គោត្តនាម-នាម៖ </span>
                            <strong className="text-slate-900">{activeStudent.nameKhmer}</strong>
                          </div>
                          <div>
                            <span className="text-slate-500">អត្តលេខ៖ </span>
                            <strong className="font-mono text-teal-700">{activeStudent.studentIdCard || '-'}</strong>
                          </div>
                          <div>
                            <span className="text-slate-500">ភេទ៖ </span>
                            <strong className="text-slate-900">{activeStudent.gender}</strong>
                            <span className="text-slate-400 mx-1.5">·</span>
                            <span className="text-slate-500">ថ្ងៃកំណើត៖ </span>
                            <strong className="text-slate-900">{formatToDDMMYYYY(activeStudent.dob)}</strong>
                          </div>
                        </div>

                        {/* Subject Breakdown Table */}
                        <div className="overflow-x-auto border border-slate-300 rounded-xl print:rounded-none">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-emerald-700 text-white font-bold print:bg-slate-100 print:text-slate-900">
                                <th className="px-3 py-2.5 text-center w-12 border-r border-emerald-600 print:border-slate-300">ល.រ</th>
                                <th className="px-4 py-2.5 border-r border-emerald-600 print:border-slate-300">មុខវិជ្ជា</th>
                                <th className="px-3 py-2.5 text-center border-r border-emerald-600 print:border-slate-300">ពិន្ទុអតិបរមា</th>
                                <th className="px-3 py-2.5 text-center border-r border-emerald-600 print:border-slate-300">ពិន្ទុទទួលបាន</th>
                                <th className="px-3 py-2.5 text-center border-r border-emerald-600 print:border-slate-300">និទ្ទេស</th>
                                <th className="px-4 py-2.5">មតិយោបល់</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                              {activeResultsSubjects.map((sub, idx) => {
                                const mx = sub.maxScore || (sub.coefficient * 50) || 50;
                                const sc = studentReport.subjectScores[sub.id];
                                const norm50 = sc !== null && sc !== undefined ? (sc / mx) * 50 : 0;
                                const subGrade = sc !== null && sc !== undefined ? getGradeFromAverage(norm50) : '-';
                                const remark = sc === null || sc === undefined
                                  ? '-'
                                  : norm50 >= 40
                                    ? 'ល្អណាស់'
                                    : norm50 >= 25
                                      ? 'មធ្យម/ល្អ'
                                      : 'ត្រូវខិតខំបន្ថែម';
                                return (
                                  <tr key={sub.id} className="font-semibold">
                                    <td className="px-3 py-2 text-center font-mono tabular-nums text-slate-500 border-r border-slate-200">{idx + 1}</td>
                                    <td className="px-4 py-2 font-bold text-slate-800 border-r border-slate-200">{sub.name}</td>
                                    <td className="px-3 py-2 text-center font-mono tabular-nums text-slate-500 border-r border-slate-200">{mx}</td>
                                    <td className={`px-3 py-2 text-center font-mono tabular-nums font-bold border-r border-slate-200 ${
                                      sc !== null && sc < mx / 2 ? 'text-rose-600' : 'text-slate-900'
                                    }`}>
                                      {sc !== null ? sc : '-'}
                                    </td>
                                    <td className="px-3 py-2 text-center font-bold border-r border-slate-200">{subGrade}</td>
                                    <td className="px-4 py-2 text-slate-600">{remark}</td>
                                  </tr>
                                );
                              })}
                            </tbody>
                            <tfoot>
                              <tr className="bg-slate-50 font-extrabold text-slate-900 border-t-2 border-slate-300">
                                <td colSpan={3} className="px-4 py-2.5 text-right border-r border-slate-200">ពិន្ទុសរុប / មធ្យមភាគ / ចំណាត់ថ្នាក់</td>
                                <td className="px-3 py-2.5 text-center font-mono tabular-nums border-r border-slate-200">
                                  {studentReport.hasData ? studentReport.totalPoints.toFixed(2) : '-'}
                                </td>
                                <td className="px-3 py-2.5 text-center font-mono tabular-nums text-teal-700 border-r border-slate-200">
                                  {studentReport.hasData ? `${studentReport.average.toFixed(2)} (${studentReport.grade})` : '-'}
                                </td>
                                <td className="px-4 py-2.5 text-violet-700 tabular-nums">
                                  ចំណាត់ថ្នាក់៖ {studentReport.rank ?? '-'} / {resultsPeriodReport.filter(r => r.hasData).length}
                                </td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>

                        {/* Attendance & Remark Footer */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                          <div className="p-3.5 rounded-xl border border-slate-200 space-y-1.5">
                            <p className="font-bold text-slate-800">សង្ខេបវត្តមាន និងលទ្ធផល</p>
                            <p className="text-slate-600 tabular-nums">
                              អវត្តមានមានច្បាប់៖ <strong>{studentReport.attendance.excused}</strong> ដង · គ្មានច្បាប់៖ <strong className="text-rose-600">{studentReport.attendance.unexcused}</strong> ដង
                            </p>
                            <p className="text-slate-600">
                              លទ្ធផល៖ <strong className={studentReport.isPassed ? 'text-emerald-700' : 'text-rose-600'}>
                                {studentReport.hasData ? (studentReport.isPassed ? 'ជាប់មធ្យមភាគ' : 'ធ្លាក់មធ្យមភាគ') : 'មិនទាន់មានពិន្ទុ'}
                              </strong>
                            </p>
                          </div>

                          <div className="p-3.5 rounded-xl border border-slate-200 space-y-1.5">
                            <label className="block font-bold text-slate-800">មតិយោបល់របស់គ្រូបន្ទុកថ្នាក់</label>
                            <textarea
                              rows={2}
                              value={teacherRemarksMap[activeStudent.id] ?? (
                                !studentReport.hasData
                                  ? 'មិនទាន់មានទិន្នន័យវាយតម្លៃ'
                                  : studentReport.average >= 40
                                    ? 'សិស្សមានការខិតខំប្រឹងប្រែងរៀនសូត្របានល្អប្រសើរ និងមានវិន័យល្អ។'
                                    : studentReport.isPassed
                                      ? 'សិស្សរៀនបានមធ្យម សូមបន្តការខិតខំប្រឹងប្រែងបន្ថែមទៀត។'
                                      : 'សូមអាណាព្យាបាលជួយជំរុញ និងតាមដានការសិក្សារបស់សិស្សបន្ថែម។'
                              )}
                              onChange={e => setTeacherRemarksMap(prev => ({ ...prev, [activeStudent.id]: e.target.value }))}
                              className="w-full text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-2 outline-none focus:bg-white focus:border-teal-500 print:border-none print:bg-transparent print:p-0 resize-none"
                            />
                          </div>
                        </div>

                        {/* Signature Block */}
                        <div className="pt-6 grid grid-cols-3 gap-4 text-center text-xs text-slate-700 font-semibold">
                          <div>
                            <p>មតិអាណាព្យាបាលសិស្ស</p>
                            <p className="pt-12 text-slate-400">.................................</p>
                          </div>
                          <div>
                            <p>គ្រូទទួលបន្ទុកថ្នាក់</p>
                            <p className="pt-12 font-bold text-slate-900">{selectedTeacher?.name || config.homeTeacherName}</p>
                          </div>
                          <div>
                            <p>បានឃើញ និងឯកភាព</p>
                            <p className="text-[11px] text-slate-500">នាយកសាលា</p>
                            <p className="pt-10 font-bold text-slate-900">{schoolInfo.directorName}</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* 6.5 សិក្ខាគារិក (Official Cumulative Student Record) */}
              {resultsSubTab === 'sikha_karik' && (() => {
                const currentIdx = classStudents.findIndex(s => s.id === selectedReportStudentId);
                const activeStudent = currentIdx >= 0 ? classStudents[currentIdx] : classStudents[0];
                const annRow = annualReport.find(a => a.student.id === activeStudent?.id);

                const sem1Att = activeStudent ? getStudentAttendanceCounts(activeStudent.id, 'sem1', '') : { excused: 0, unexcused: 0, totalAbsent: 0 };
                const sem2Att = activeStudent ? getStudentAttendanceCounts(activeStudent.id, 'sem2', '') : { excused: 0, unexcused: 0, totalAbsent: 0 };
                const yearAtt = activeStudent ? getStudentAttendanceCounts(activeStudent.id, 'annual', '') : { excused: 0, unexcused: 0, totalAbsent: 0 };

                const getSubjectAvgForMonths = (studentId: string, subjId: string, months: string[]): number | null => {
                  let sum = 0;
                  let cnt = 0;
                  months.forEach(m => {
                    const rec = studentScores.find(sc => sc.studentId === studentId && sc.month === m);
                    if (rec && rec.scores[subjId] !== undefined) {
                      sum += rec.scores[subjId];
                      cnt++;
                    }
                  });
                  return cnt > 0 ? parseFloat((sum / cnt).toFixed(2)) : null;
                };

                const getSubjectExamScore = (studentId: string, subjId: string, sem: 'ឆមាសទី១' | 'ឆមាសទី២'): number | null => {
                  const rec = studentScores.find(sc => sc.studentId === studentId && sc.month === sem);
                  return rec && rec.scores[subjId] !== undefined ? rec.scores[subjId] : null;
                };

                return (
                  <div className="space-y-4">
                    <div className="print:hidden bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={currentIdx <= 0}
                          onClick={() => currentIdx > 0 && setSelectedReportStudentId(classStudents[currentIdx - 1].id)}
                          className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <select
                          value={activeStudent?.id || ''}
                          onChange={e => setSelectedReportStudentId(e.target.value)}
                          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-teal-500 min-w-[220px]"
                        >
                          {classStudents.map((s, idx) => (
                            <option key={s.id} value={s.id}>
                              {s.rollNumber || idx + 1}. {s.nameKhmer} ({s.studentIdCard || '-'})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={currentIdx < 0 || currentIdx >= classStudents.length - 1}
                          onClick={() => currentIdx < classStudents.length - 1 && setSelectedReportStudentId(classStudents[currentIdx + 1].id)}
                          className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
                      >
                        <Printer className="w-4 h-4" />
                        បោះពុម្ពសិក្ខាគារិក
                      </button>
                    </div>

                    {activeStudent && (
                      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-xs max-w-5xl mx-auto space-y-6 print:border-none print:shadow-none print:p-3 print:max-w-none">
                        <div className="text-center space-y-1">
                          <p className="text-xs font-extrabold text-slate-800">ព្រះរាជាណាចក្រកម្ពុជា</p>
                          <p className="text-[11px] font-bold text-slate-600">ជាតិ សាសនា ព្រះមហាក្សត្រ</p>
                          <div className="w-24 border-b border-slate-300 mx-auto my-1" />
                          <h3 className="text-base font-extrabold text-teal-800 pt-2">សៀវភៅសិក្ខាគារិកសិស្ស</h3>
                          <p className="text-xs font-semibold text-slate-600">
                            {schoolInfo.schoolType} {schoolInfo.schoolName} · {toArabicClassnameWithPrefix(classroom.name)} · ឆ្នាំសិក្សា {config.academicYear}
                          </p>
                        </div>

                        {/* Personal & Family Profile */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50/70 border border-slate-200 text-xs">
                          <div className="space-y-1.5">
                            <p className="font-extrabold text-slate-800 border-b border-slate-200 pb-1">ប្រវត្តិរូបសិស្ស</p>
                            <p><span className="text-slate-500">គោត្តនាម-នាម៖ </span><strong>{activeStudent.nameKhmer}</strong> ({activeStudent.nameLatin || '-'})</p>
                            <p><span className="text-slate-500">អត្តលេខ៖ </span><strong className="font-mono text-teal-700">{activeStudent.studentIdCard || '-'}</strong> · <span>ភេទ៖ </span><strong>{activeStudent.gender}</strong></p>
                            <p><span className="text-slate-500">ថ្ងៃខែឆ្នាំកំណើត៖ </span><strong>{formatToDDMMYYYY(activeStudent.dob)}</strong></p>
                            <p><span className="text-slate-500">ទីកន្លែងកំណើត៖ </span><strong>{[activeStudent.pobVillage, activeStudent.pobCommune, activeStudent.pobDistrict, activeStudent.pobProvince].filter(Boolean).join(' ') || activeStudent.pob || '-'}</strong></p>
                          </div>
                          <div className="space-y-1.5">
                            <p className="font-extrabold text-slate-800 border-b border-slate-200 pb-1">ព័ត៌មានគ្រួសារ និងទំនាក់ទំនង</p>
                            <p><span className="text-slate-500">ឪពុកឈ្មោះ៖ </span><strong>{activeStudent.fatherName || '-'}</strong> ({activeStudent.fatherOccupation || '-'})</p>
                            <p><span className="text-slate-500">ម្ដាយឈ្មោះ៖ </span><strong>{activeStudent.motherName || '-'}</strong> ({activeStudent.motherOccupation || '-'})</p>
                            <p><span className="text-slate-500">ទូរស័ព្ទអាណាព្យាបាល៖ </span><strong className="font-mono">{activeStudent.parentPhone || '-'}</strong></p>
                            <p><span className="text-slate-500">អាសយដ្ឋានបច្ចុប្បន្ន៖ </span><strong>{[activeStudent.currentAddressVillage, activeStudent.currentAddressCommune, activeStudent.currentAddressDistrict, activeStudent.currentAddressProvince].filter(Boolean).join(' ') || activeStudent.currentAddress || '-'}</strong></p>
                          </div>
                        </div>

                        {/* Longitudinal Academic Matrix */}
                        <div className="overflow-x-auto border border-slate-300 rounded-xl print:rounded-none">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-emerald-700 text-white font-bold print:bg-slate-100 print:text-slate-900">
                                <th rowSpan={2} className="px-3 py-2 text-center w-10 border-r border-emerald-600 print:border-slate-300">ល.រ</th>
                                <th rowSpan={2} className="px-4 py-2 border-r border-emerald-600 print:border-slate-300">មុខវិជ្ជា</th>
                                <th rowSpan={2} className="px-2.5 py-2 text-center border-r border-emerald-600 print:border-slate-300">អតិបរមា</th>
                                <th colSpan={2} className="px-3 py-1.5 text-center border-r border-b border-emerald-600 bg-emerald-800 print:bg-slate-200 print:border-slate-300">ឆមាសទី១</th>
                                <th colSpan={2} className="px-3 py-1.5 text-center border-r border-b border-emerald-600 bg-emerald-800 print:bg-slate-200 print:border-slate-300">ឆមាសទី២</th>
                                <th rowSpan={2} className="px-3 py-2 text-center bg-emerald-900 print:bg-slate-200">មធ្យមប្រចាំឆ្នាំ</th>
                              </tr>
                              <tr className="bg-emerald-600 text-white font-bold text-[11px] print:bg-slate-100 print:text-slate-900">
                                <th className="px-2.5 py-1.5 text-center border-r border-emerald-500 print:border-slate-300">ម.ខែ</th>
                                <th className="px-2.5 py-1.5 text-center border-r border-emerald-600 print:border-slate-300">ប្រឡង</th>
                                <th className="px-2.5 py-1.5 text-center border-r border-emerald-500 print:border-slate-300">ម.ខែ</th>
                                <th className="px-2.5 py-1.5 text-center border-r border-emerald-600 print:border-slate-300">ប្រឡង</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                              {activeAnnualSubjects.map((sub, idx) => {
                                const mx = sub.maxScore || (sub.coefficient * 50) || 50;
                                const s1m = getSubjectAvgForMonths(activeStudent.id, sub.id, config.semester1Months);
                                const s1e = getSubjectExamScore(activeStudent.id, sub.id, 'ឆមាសទី១');
                                const s2m = getSubjectAvgForMonths(activeStudent.id, sub.id, config.semester2Months);
                                const s2e = getSubjectExamScore(activeStudent.id, sub.id, 'ឆមាសទី២');
                                const vals = [s1m, s1e, s2m, s2e].filter((v): v is number => v !== null);
                                const yrSubAvg = vals.length > 0 ? parseFloat((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2)) : null;

                                return (
                                  <tr key={sub.id} className="font-semibold">
                                    <td className="px-3 py-2 text-center font-mono tabular-nums text-slate-500 border-r border-slate-200">{idx + 1}</td>
                                    <td className="px-4 py-2 font-bold text-slate-800 border-r border-slate-200">{sub.name}</td>
                                    <td className="px-2.5 py-2 text-center font-mono tabular-nums text-slate-500 border-r border-slate-200">{mx}</td>
                                    <td className="px-2.5 py-2 text-center font-mono tabular-nums border-r border-slate-200">{s1m ?? '-'}</td>
                                    <td className="px-2.5 py-2 text-center font-mono tabular-nums border-r border-slate-200">{s1e ?? '-'}</td>
                                    <td className="px-2.5 py-2 text-center font-mono tabular-nums border-r border-slate-200">{s2m ?? '-'}</td>
                                    <td className="px-2.5 py-2 text-center font-mono tabular-nums border-r border-slate-200">{s2e ?? '-'}</td>
                                    <td className="px-3 py-2 text-center font-mono tabular-nums font-bold text-teal-700 bg-teal-50/20">
                                      {yrSubAvg ?? '-'}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                            <tfoot>
                              <tr className="bg-slate-50 font-extrabold text-slate-900 border-t-2 border-slate-300 tabular-nums">
                                <td colSpan={3} className="px-4 py-2.5 text-right border-r border-slate-200">មធ្យមភាគរួម</td>
                                <td className="px-2.5 py-2.5 text-center font-mono border-r border-slate-200">{annRow?.s1MonthlyAvg ? annRow.s1MonthlyAvg.toFixed(2) : '-'}</td>
                                <td className="px-2.5 py-2.5 text-center font-mono border-r border-slate-200">{annRow?.s1ExamAvg ? annRow.s1ExamAvg.toFixed(2) : '-'}</td>
                                <td className="px-2.5 py-2.5 text-center font-mono border-r border-slate-200">{annRow?.s2MonthlyAvg ? annRow.s2MonthlyAvg.toFixed(2) : '-'}</td>
                                <td className="px-2.5 py-2.5 text-center font-mono border-r border-slate-200">{annRow?.s2ExamAvg ? annRow.s2ExamAvg.toFixed(2) : '-'}</td>
                                <td className="px-3 py-2.5 text-center font-mono text-teal-700 text-sm">
                                  {annRow?.hasAnnual ? `${annRow.annualAvg.toFixed(2)} (${annRow.grade})` : '-'}
                                </td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>

                        {/* Attendance & Promotion Decision */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          <div className="p-4 rounded-xl border border-slate-200 space-y-1.5 tabular-nums">
                            <p className="font-extrabold text-slate-800 border-b border-slate-100 pb-1">កំណត់ត្រាវត្តមានប្រចាំឆ្នាំ</p>
                            <p>ឆមាសទី១៖ ច្បាប់ <strong>{sem1Att.excused}</strong> ដង · គ្មានច្បាប់ <strong className="text-rose-600">{sem1Att.unexcused}</strong> ដង</p>
                            <p>ឆមាសទី២៖ ច្បាប់ <strong>{sem2Att.excused}</strong> ដង · គ្មានច្បាប់ <strong className="text-rose-600">{sem2Att.unexcused}</strong> ដង</p>
                            <p>សរុបប្រចាំឆ្នាំ៖ ច្បាប់ <strong>{yearAtt.excused}</strong> ដង · គ្មានច្បាប់ <strong className="text-rose-600">{yearAtt.unexcused}</strong> ដង (សរុប {yearAtt.totalAbsent} ដង)</p>
                          </div>

                          <div className="p-4 rounded-xl border border-slate-200 space-y-1.5">
                            <p className="font-extrabold text-slate-800 border-b border-slate-100 pb-1">សេចក្ដីសម្រេចប្រចាំឆ្នាំ</p>
                            <p>ចំណាត់ថ្នាក់ប្រចាំឆ្នាំ៖ <strong className="text-violet-700 tabular-nums">{annRow?.rank ?? '-'}</strong> / {annualReport.filter(a => a.hasAnnual).length}</p>
                            <p>
                              ការវាយតម្លៃឡើងថ្នាក់៖{' '}
                              <strong className={!annRow?.hasAnnual ? 'text-slate-400' : annRow.isPassed ? 'text-emerald-700' : 'text-rose-600'}>
                                {annRow?.hasAnnual ? (annRow.isPassed ? 'អនុញ្ញាតឱ្យឡើងថ្នាក់' : 'ត្រូវរៀនត្រួតថ្នាក់') : 'មិនទាន់មានទិន្នន័យគ្រប់គ្រាន់'}
                              </strong>
                            </p>
                          </div>
                        </div>

                        <div className="pt-4 grid grid-cols-2 gap-6 text-center text-xs text-slate-700 font-semibold">
                          <div>
                            <p>គ្រូទទួលបន្ទុកថ្នាក់</p>
                            <p className="pt-12 font-bold text-slate-900">{selectedTeacher?.name || config.homeTeacherName}</p>
                          </div>
                          <div>
                            <p>បានឃើញ និងឯកភាព · នាយកសាលា</p>
                            <p className="pt-12 font-bold text-slate-900">{schoolInfo.directorName}</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* 6.6 រាប់សិស្សតាមមុខវិជ្ជា (Subject Student Count & Grade Distribution) */}
              {resultsSubTab === 'subject_stats' && (
                <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4 print:border-none print:shadow-none print:p-0">
                  <div className="hidden print:block text-center space-y-1 pb-3 border-b border-slate-300">
                    <p className="text-xs font-bold">ព្រះរាជាណាចក្រកម្ពុជា · ជាតិ សាសនា ព្រះមហាក្សត្រ</p>
                    <p className="text-xs font-bold text-left">{schoolInfo.schoolType} {schoolInfo.schoolName}</p>
                    <h3 className="text-base font-extrabold pt-1">តារាងរាប់ចំនួនសិស្សតាមមុខវិជ្ជា {toArabicClassnameWithPrefix(classroom.name)}</h3>
                    <p className="text-xs">{resultsPeriodLabel} · ឆ្នាំសិក្សា {config.academicYear}</p>
                  </div>

                  <div className="print:hidden flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <p className="text-xs text-slate-500">
                      ស្ថិតិចំនួនសិស្សតាមមុខវិជ្ជានីមួយៗ បែងចែកតាមនិទ្ទេស A ដល់ F និងភាគរយជាប់/ធ្លាក់ (គិតលើកម្រិត ៥០%)
                    </p>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      បោះពុម្ព
                    </button>
                  </div>

                  <div className="overflow-x-auto border border-slate-200 rounded-xl print:border-slate-400 print:rounded-none">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-emerald-700 text-white font-bold whitespace-nowrap print:bg-slate-100 print:text-slate-900">
                          <th rowSpan={2} className="px-3 py-2.5 text-center w-10 border-r border-emerald-600 print:border-slate-300">ល.រ</th>
                          <th rowSpan={2} className="px-4 py-2.5 border-r border-emerald-600 print:border-slate-300">មុខវិជ្ជា</th>
                          <th rowSpan={2} className="px-2.5 py-2.5 text-center border-r border-emerald-600 print:border-slate-300">អតិបរមា</th>
                          <th colSpan={2} className="px-3 py-1.5 text-center border-r border-b border-emerald-600 bg-emerald-800 print:bg-slate-200 print:border-slate-300">មានពិន្ទុ</th>
                          <th colSpan={6} className="px-3 py-1.5 text-center border-r border-b border-emerald-600 bg-emerald-800 print:bg-slate-200 print:border-slate-300">ចំនួនសិស្សតាមនិទ្ទេស</th>
                          <th colSpan={2} className="px-3 py-1.5 text-center border-r border-b border-emerald-600 bg-emerald-900 print:bg-slate-200 print:border-slate-300">ជាប់ (≥៥០%)</th>
                          <th colSpan={2} className="px-3 py-1.5 text-center border-r border-b border-emerald-600 bg-emerald-900 print:bg-slate-200 print:border-slate-300">ធ្លាក់ (&lt;៥០%)</th>
                          <th rowSpan={2} className="px-3 py-2.5 text-center border-r border-emerald-600 bg-emerald-900 print:bg-slate-200 print:border-slate-300">% ជាប់</th>
                          <th rowSpan={2} className="px-3 py-2.5 text-center bg-emerald-900 print:bg-slate-200">មធ្យមភាគ</th>
                        </tr>
                        <tr className="bg-emerald-600 text-white font-bold text-[11px] whitespace-nowrap print:bg-slate-100 print:text-slate-900">
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-500 print:border-slate-300">សរុប</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-600 print:border-slate-300">ស្រី</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-500 print:border-slate-300">A</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-500 print:border-slate-300">B</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-500 print:border-slate-300">C</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-500 print:border-slate-300">D</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-500 print:border-slate-300">E</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-600 print:border-slate-300">F</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-500 print:border-slate-300">សរុប</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-600 print:border-slate-300">ស្រី</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-500 print:border-slate-300">សរុប</th>
                          <th className="px-2.5 py-1.5 text-center border-r border-emerald-600 print:border-slate-300">ស្រី</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 tabular-nums font-semibold">
                        {subjectStatsReport.map((row, idx) => (
                          <tr key={row.subject.id} className="hover:bg-slate-50/70">
                            <td className="px-3 py-2.5 text-center font-mono text-slate-500 border-r border-slate-100">{idx + 1}</td>
                            <td className="px-4 py-2.5 font-bold text-slate-800 border-r border-slate-100 whitespace-nowrap">{row.subject.name}</td>
                            <td className="px-2.5 py-2.5 text-center font-mono text-slate-500 border-r border-slate-100">{row.maxScore}</td>
                            <td className="px-2.5 py-2.5 text-center font-mono font-bold text-slate-800 border-r border-slate-100">{row.totalCount}</td>
                            <td className="px-2.5 py-2.5 text-center font-mono text-rose-600 border-r border-slate-100">{row.femaleCount}</td>
                            <td className="px-2.5 py-2.5 text-center font-mono text-emerald-700 border-r border-slate-100">{row.grades.A}</td>
                            <td className="px-2.5 py-2.5 text-center font-mono text-teal-700 border-r border-slate-100">{row.grades.B}</td>
                            <td className="px-2.5 py-2.5 text-center font-mono text-sky-700 border-r border-slate-100">{row.grades.C}</td>
                            <td className="px-2.5 py-2.5 text-center font-mono text-amber-700 border-r border-slate-100">{row.grades.D}</td>
                            <td className="px-2.5 py-2.5 text-center font-mono text-orange-700 border-r border-slate-100">{row.grades.E}</td>
                            <td className="px-2.5 py-2.5 text-center font-mono text-rose-700 border-r border-slate-100">{row.grades.F}</td>
                            <td className="px-2.5 py-2.5 text-center font-mono font-bold text-emerald-700 border-r border-slate-100 bg-emerald-50/30">{row.passedTotal}</td>
                            <td className="px-2.5 py-2.5 text-center font-mono text-emerald-700 border-r border-slate-100 bg-emerald-50/30">{row.passedFemale}</td>
                            <td className="px-2.5 py-2.5 text-center font-mono font-bold text-rose-600 border-r border-slate-100 bg-rose-50/20">{row.failedTotal}</td>
                            <td className="px-2.5 py-2.5 text-center font-mono text-rose-600 border-r border-slate-100 bg-rose-50/20">{row.failedFemale}</td>
                            <td className="px-3 py-2.5 text-center font-mono font-bold text-teal-700 border-r border-slate-100">
                              {row.totalCount > 0 ? `${row.passRate}%` : '-'}
                            </td>
                            <td className="px-3 py-2.5 text-center font-mono font-bold text-slate-800">
                              {row.totalCount > 0 ? row.meanScore.toFixed(2) : '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* VIEW STUDENT DETAILS MODAL */}
      {viewingStudent && (() => {
        const cls = classrooms.find(c => c.id === viewingStudent.classroomId);
        const className = cls ? toArabicClassname(cls.name) : '-';
        return (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden border border-slate-100 shadow-xl flex flex-col">
              {/* Header */}
              <div className="px-5 py-3.5 bg-emerald-700 text-white flex items-center justify-between">
                <h3 className="font-bold text-xs flex items-center gap-2">
                  <GraduationCap className="w-4 h-4" />
                  <span>ព័ត៌មានលម្អិតរបស់សិស្សានុសិស្ស</span>
                </h3>
                <button 
                  onClick={() => setViewingStudent(null)}
                  className="p-1 hover:bg-emerald-800 rounded-full text-white/80 hover:text-white transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Profile Content - scrollable on mobile */}
              <div className="p-4 space-y-3 overflow-y-auto max-h-[75vh] md:max-h-none md:overflow-visible">
                {/* Top Summary Banner */}
                <div className="flex items-center gap-4 bg-emerald-50/50 p-3 rounded-xl border border-emerald-100/60">
                  {viewingStudent.photoUrl ? (
                    <img 
                      src={viewingStudent.photoUrl} 
                      alt={viewingStudent.nameKhmer} 
                      className="w-24 h-30 rounded-lg object-cover object-top border-2 border-emerald-200 shrink-0 shadow-sm"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className={`w-24 h-30 rounded-lg flex flex-col items-center justify-center text-sm text-white font-bold shrink-0 shadow-sm ${
                      viewingStudent.gender === 'ប្រុស' ? 'bg-sky-500' : 'bg-pink-500'
                    }`}>
                      <span className="text-xl mb-1">
                        {viewingStudent.gender === 'ប្រុស' ? 'ប' : 'ស'}
                      </span>
                      <span className="text-[10px] opacity-80">
                        {viewingStudent.gender || 'សិស្ស'}
                      </span>
                    </div>
                  )}
                  <div className="space-y-2">
                    <h4 className="text-sm font-bold text-slate-800">
                      {viewingStudent.nameKhmer}
                    </h4>
                    <div className="flex flex-col gap-1.5 mt-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-500 font-bold min-w-[75px]">ភេទ៖</span>
                        <span className={`px-1.5 py-0.5 rounded-sm text-[9px] font-bold ${
                          viewingStudent.gender === 'ប្រុស' ? 'bg-sky-100 text-sky-800' : 'bg-pink-100 text-pink-800'
                        }`}>
                          {viewingStudent.gender}
                        </span>
                      </div>
                      {viewingStudent.studentIdCard && (
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-slate-500 font-bold min-w-[75px]">អត្តលេខសិស្ស៖</span>
                          <span className="text-[10px] font-mono font-bold text-teal-600 bg-slate-100 px-1.5 py-0.5 rounded-sm">
                            {viewingStudent.studentIdCard}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-500 font-bold min-w-[75px]">ថ្នាក់៖</span>
                        <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded-sm">
                          {className}
                        </span>
                      </div>
                      {viewingStudent.rollNumber && (
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-slate-500 font-bold min-w-[75px]">លេខរៀងបញ្ជី៖</span>
                          <span className="text-[10px] font-bold text-purple-800 bg-purple-50 px-1.5 py-0.5 rounded-sm">
                            {viewingStudent.rollNumber}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Info Grid - 1 column on mobile, 2 columns on medium screens and up */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
                  {/* Left Column: Personal info */}
                  <div className="bg-slate-50/50 p-3 rounded-xl border border-slate-100 space-y-1.5">
                    <h5 className="font-bold text-emerald-800 border-b border-slate-100 pb-1 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      ព័ត៌មានផ្ទាល់ខ្លួន
                    </h5>
                    <div className="grid grid-cols-3 gap-y-1.5 text-slate-650">
                      <span className="col-span-1 font-bold">ថ្ងៃខែឆ្នាំកំណើត:</span>
                      <span className="col-span-2 text-slate-800 font-semibold">{viewingStudent.dob ? viewingStudent.dob.split('-').reverse().join('-') : '-'}</span>
                      
                      <span className="col-span-1 font-bold">អាយុ:</span>
                      <span className="col-span-2 text-slate-800 font-semibold">
                        {calculateAge(viewingStudent.dob, schoolInfo.studentAgeLimitDate) ? `${calculateAge(viewingStudent.dob, schoolInfo.studentAgeLimitDate)} ឆ្នាំ` : '-'}
                      </span>
                      
                      <span className="col-span-1 font-bold">ទីកន្លែងកំណើត:</span>
                      <span className="col-span-2 text-slate-800 font-semibold leading-relaxed">
                        {[viewingStudent.pobVillage, viewingStudent.pobCommune, viewingStudent.pobDistrict, viewingStudent.pobProvince].filter(Boolean).join(' ') || viewingStudent.pob || '-'}
                      </span>

                      <span className="col-span-1 font-bold">ជនជាតិភាគតិច:</span>
                      <span className="col-span-2 text-slate-800 font-semibold">{viewingStudent.indigenousGroup || 'ទេ'}</span>

                      <span className="col-span-1 font-bold">បញ្ហាផ្សេងៗ:</span>
                      <span className="col-span-2 text-red-700 font-bold leading-relaxed">{viewingStudent.studentIssue || 'គ្មាន'}</span>
                    </div>
                  </div>

                  {/* Right Column: Family / Address info */}
                  <div className="bg-slate-50/50 p-3 rounded-xl border border-slate-100 space-y-1.5">
                    <h5 className="font-bold text-emerald-800 border-b border-slate-100 pb-1 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      ព័ត៌មានគ្រួសារ និងស្នាក់នៅ
                    </h5>
                    <div className="grid grid-cols-3 gap-y-1.5 text-slate-650">
                      <span className="col-span-1 font-bold">ឈ្មោះឪពុក:</span>
                      <span className="col-span-2 text-slate-800 font-semibold">{viewingStudent.fatherName || '-'} ({viewingStudent.fatherOccupation || '-'})</span>
                      
                      <span className="col-span-1 font-bold">ឈ្មោះម្តាយ:</span>
                      <span className="col-span-2 text-slate-800 font-semibold">{viewingStudent.motherName || '-'} ({viewingStudent.motherOccupation || '-'})</span>
                      
                      <span className="col-span-1 font-bold">លេខទូរស័ព្ទ:</span>
                      <span className="col-span-2 text-slate-800 font-mono font-semibold">
                        {viewingStudent.parentPhone || '-'}
                        {viewingStudent.parentPhone2 ? ` / ${viewingStudent.parentPhone2}` : ''}
                      </span>

                      <span className="col-span-1 font-bold">អាសយដ្ឋានបច្ចុប្បន្ន:</span>
                      <span className="col-span-2 text-slate-800 font-semibold leading-relaxed">
                        {[viewingStudent.currentAddressVillage, viewingStudent.currentAddressCommune, viewingStudent.currentAddressDistrict, viewingStudent.currentAddressProvince].filter(Boolean).join(' ') || viewingStudent.currentAddress || '-'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons inside footer */}
                <div className="flex justify-end pt-1.5 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setViewingStudent(null)}
                    className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer transition-colors"
                  >
                    បិទផ្ទាំង
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
