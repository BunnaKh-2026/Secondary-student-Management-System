import React, { useMemo, useState } from 'react';
import {
  FileText,
  Printer,
  Users,
  GraduationCap,
  Calendar,
  School,
  BarChart3,
  BookOpen,
} from 'lucide-react';
import {
  Classroom,
  SchoolInfo,
  Student,
  StudentAttendance,
  StudentScore,
  Teacher,
  TeacherAttendance,
} from '../types';
import {
  getDefaultSubjectsForClass,
  isSubjectExcludedForGrade,
} from '../data/subjectLayouts';

interface SchoolReportsProps {
  schoolInfo: SchoolInfo;
  classrooms: Classroom[];
  students: Student[];
  teachers: Teacher[];
  studentScores: StudentScore[];
  studentAttendance: StudentAttendance[];
  teacherAttendance: TeacherAttendance[];
  academicYear: string;
  onSelectClassroom?: (classId: string) => void;
}

type ReportCategory = 'enrollment' | 'results' | 'attendance' | 'teachers';

const toArabicClassnameWithPrefix = (name: string): string => {
  if (!name) return '';
  const prefix = name.startsWith('ថ្នាក់ទី') ? 'ថ្នាក់ទី ' : name.startsWith('ថ្នាក់') ? 'ថ្នាក់ ' : '';
  const clean = name.replace(/^(ថ្នាក់ទី|ថ្នាក់)\s*/g, '').trim();
  const khmerToArabic: { [key: string]: string } = {
    '០': '0', '១': '1', '២': '2', '៣': '3', '៤': '4',
    '៥': '5', '៦': '6', '៧': '7', '៨': '8', '៩': '9',
  };
  let replaced = '';
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    replaced += khmerToArabic[ch] !== undefined ? khmerToArabic[ch] : ch;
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

const toArabicClassToken = (name: string): string =>
  toArabicClassnameWithPrefix(name).replace(/^(ថ្នាក់ទី|ថ្នាក់)\s*/g, '').trim().toLowerCase();

const getGradeFromAverage = (avg: number): string => {
  if (avg <= 0) return '-';
  try {
    const activeScale =
      (localStorage.getItem('active_grading_scale_v1') as 'english6' | 'khmer6' | 'khmer4') || 'english6';
    const savedRaw = localStorage.getItem('secondary_school_grading_config_v1');
    if (savedRaw) {
      const savedConfig = JSON.parse(savedRaw);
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
    // Fallback to default scale
  }
  if (avg >= 45) return 'A';
  if (avg >= 40) return 'B';
  if (avg >= 35) return 'C';
  if (avg >= 30) return 'D';
  if (avg >= 25) return 'E';
  return 'F';
};

const DEFAULT_MONTHS = [
  'វិច្ឆិកា', 'ធ្នូ', 'មករា', 'កុម្ភៈ', 'មីនា',
  'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា',
];

export default function SchoolReports({
  schoolInfo,
  classrooms,
  students,
  teachers,
  studentScores,
  studentAttendance,
  teacherAttendance,
  academicYear,
  onSelectClassroom,
}: SchoolReportsProps) {
  const [reportTab, setReportTab] = useState<ReportCategory>('enrollment');
  const [gradeFilter, setGradeFilter] = useState<string>('all');
  const [resultPeriod, setResultPeriod] = useState<'monthly' | 'ឆមាសទី១' | 'ឆមាសទី២'>('monthly');
  const [selectedMonth, setSelectedMonth] = useState<string>('វិច្ឆិកា');
  const [attendancePeriod, setAttendancePeriod] = useState<'monthly' | 'ឆមាសទី១' | 'ឆមាសទី២' | 'annual'>('annual');

  const availableMonths = useMemo(() => {
    const set = new Set<string>(DEFAULT_MONTHS);
    classrooms.forEach(c => {
      c.preStartConfig?.semester1Months?.forEach(m => set.add(m));
      c.preStartConfig?.semester2Months?.forEach(m => set.add(m));
    });
    return Array.from(set);
  }, [classrooms]);

  const filteredClassrooms = useMemo(() => {
    if (gradeFilter === 'all') return classrooms;
    return classrooms.filter(c => c.grade === gradeFilter);
  }, [classrooms, gradeFilter]);

  const getHomeTeacherForClass = (cls: Classroom): string => {
    const matched = teachers.find(
      t => t.classCharge && toArabicClassToken(t.classCharge) === toArabicClassToken(cls.name)
    );
    return matched?.name || cls.preStartConfig?.homeTeacherName || 'មិនទាន់កំណត់';
  };

  // 1. Enrollment summary per classroom & grade
  const enrollmentRows = useMemo(() => {
    return filteredClassrooms.map(cls => {
      const clsStudents = students.filter(s => s.classroomId === cls.id);
      const maleCount = clsStudents.filter(s => s.gender === 'ប្រុស').length;
      const femaleCount = clsStudents.filter(s => s.gender === 'ស្រី').length;
      return {
        classroom: cls,
        homeTeacher: getHomeTeacherForClass(cls),
        total: clsStudents.length,
        male: maleCount,
        female: femaleCount,
      };
    });
  }, [filteredClassrooms, students, teachers]);

  const enrollmentTotals = useMemo(() => {
    return enrollmentRows.reduce(
      (acc, r) => ({
        total: acc.total + r.total,
        male: acc.male + r.male,
        female: acc.female + r.female,
      }),
      { total: 0, male: 0, female: 0 }
    );
  }, [enrollmentRows]);

  const gradeSummaryRows = useMemo(() => {
    const grades: Array<Classroom['grade']> = ['៧', '៨', '៩', '១០', '១១', '១២'];
    return grades
      .map(g => {
        const clsList = classrooms.filter(c => c.grade === g);
        const clsIds = new Set(clsList.map(c => c.id));
        const gradeStudents = students.filter(s => clsIds.has(s.classroomId));
        return {
          grade: g,
          classCount: clsList.length,
          total: gradeStudents.length,
          male: gradeStudents.filter(s => s.gender === 'ប្រុស').length,
          female: gradeStudents.filter(s => s.gender === 'ស្រី').length,
        };
      })
      .filter(r => r.classCount > 0);
  }, [classrooms, students]);

  // 2. Academic Results Report per classroom
  const resultsRows = useMemo(() => {
    const targetMonthKey = resultPeriod === 'monthly' ? selectedMonth : resultPeriod;
    return filteredClassrooms.map(cls => {
      const clsStudents = students.filter(s => s.classroomId === cls.id);
      const defaultSubs = getDefaultSubjectsForClass(cls.grade, cls.classType);
      const rawSubs =
        resultPeriod === 'monthly'
          ? (cls.preStartConfig?.subjects && cls.preStartConfig.subjects.length > 0
              ? cls.preStartConfig.subjects
              : defaultSubs)
          : (cls.preStartConfig?.semesterSubjects && cls.preStartConfig.semesterSubjects.length > 0
              ? cls.preStartConfig.semesterSubjects
              : cls.preStartConfig?.subjects && cls.preStartConfig.subjects.length > 0
                ? cls.preStartConfig.subjects
                : defaultSubs);

      const activeSubs = rawSubs
        .filter(sub => sub.isActive && !isSubjectExcludedForGrade(cls.grade, sub.name, sub.id));
      const totalCoeff =
        activeSubs.reduce((acc, s) => acc + (s.maxScore ? s.maxScore / 50 : s.coefficient), 0) || 1;

      let examined = 0;
      let passedTotal = 0;
      let passedFemale = 0;
      let failedTotal = 0;
      let failedFemale = 0;
      let avgSum = 0;
      const gradesCount: Record<string, number> = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };

      clsStudents.forEach(s => {
        const scDoc = studentScores.find(sc => sc.studentId === s.id && sc.month === targetMonthKey);
        if (!scDoc) return;

        let totalPts = 0;
        let hasAny = false;
        activeSubs.forEach(sub => {
          const val = scDoc.scores[sub.id];
          if (val !== undefined && val !== null && !isNaN(val)) {
            totalPts += val;
            hasAny = true;
          }
        });
        if (!hasAny) return;

        const avg = totalPts / totalCoeff;
        examined++;
        avgSum += avg;
        const grade = getGradeFromAverage(avg);
        if (gradesCount[grade] !== undefined) {
          gradesCount[grade]++;
        }
        if (avg >= 25) {
          passedTotal++;
          if (s.gender === 'ស្រី') passedFemale++;
        } else {
          failedTotal++;
          if (s.gender === 'ស្រី') failedFemale++;
        }
      });

      const passRate = examined > 0 ? (passedTotal / examined) * 100 : 0;
      const classMean = examined > 0 ? avgSum / examined : 0;

      return {
        classroom: cls,
        totalStudents: clsStudents.length,
        examined,
        passedTotal,
        passedFemale,
        failedTotal,
        failedFemale,
        passRate,
        classMean,
        gradesCount,
      };
    });
  }, [filteredClassrooms, students, studentScores, resultPeriod, selectedMonth]);

  const resultsTotals = useMemo(() => {
    const totals = resultsRows.reduce(
      (acc, r) => ({
        totalStudents: acc.totalStudents + r.totalStudents,
        examined: acc.examined + r.examined,
        passedTotal: acc.passedTotal + r.passedTotal,
        passedFemale: acc.passedFemale + r.passedFemale,
        failedTotal: acc.failedTotal + r.failedTotal,
        failedFemale: acc.failedFemale + r.failedFemale,
        A: acc.A + r.gradesCount.A,
        B: acc.B + r.gradesCount.B,
        C: acc.C + r.gradesCount.C,
        D: acc.D + r.gradesCount.D,
        E: acc.E + r.gradesCount.E,
        F: acc.F + r.gradesCount.F,
      }),
      {
        totalStudents: 0,
        examined: 0,
        passedTotal: 0,
        passedFemale: 0,
        failedTotal: 0,
        failedFemale: 0,
        A: 0,
        B: 0,
        C: 0,
        D: 0,
        E: 0,
        F: 0,
      }
    );
    const passRate = totals.examined > 0 ? (totals.passedTotal / totals.examined) * 100 : 0;
    return { ...totals, passRate };
  }, [resultsRows]);

  // 3. Attendance Report per classroom
  const attendanceRows = useMemo(() => {
    return filteredClassrooms.map(cls => {
      const clsStudents = students.filter(s => s.classroomId === cls.id);
      const clsRecords = studentAttendance.filter(a => {
        if (a.classroomId !== cls.id) return false;
        if (attendancePeriod === 'monthly') return a.month === selectedMonth;
        if (attendancePeriod === 'ឆមាសទី១' || attendancePeriod === 'ឆមាសទី២') {
          return a.semester === attendancePeriod;
        }
        return true;
      });
      const present = clsRecords.filter(a => a.status === 'វត្តមាន').length;
      const excused = clsRecords.filter(a => a.status === 'អវត្តមានមានច្បាប់').length;
      const unexcused = clsRecords.filter(a => a.status === 'អវត្តមានគ្មានច្បាប់').length;
      const totalAbsent = excused + unexcused;
      const totalRecs = present + totalAbsent;
      const rate = totalRecs > 0 ? (present / totalRecs) * 100 : 0;

      return {
        classroom: cls,
        studentCount: clsStudents.length,
        present,
        excused,
        unexcused,
        totalAbsent,
        totalRecs,
        rate,
      };
    });
  }, [filteredClassrooms, students, studentAttendance, attendancePeriod, selectedMonth]);

  const attendanceTotals = useMemo(() => {
    const totals = attendanceRows.reduce(
      (acc, r) => ({
        studentCount: acc.studentCount + r.studentCount,
        present: acc.present + r.present,
        excused: acc.excused + r.excused,
        unexcused: acc.unexcused + r.unexcused,
        totalAbsent: acc.totalAbsent + r.totalAbsent,
        totalRecs: acc.totalRecs + r.totalRecs,
      }),
      { studentCount: 0, present: 0, excused: 0, unexcused: 0, totalAbsent: 0, totalRecs: 0 }
    );
    const rate = totals.totalRecs > 0 ? (totals.present / totals.totalRecs) * 100 : 0;
    return { ...totals, rate };
  }, [attendanceRows]);

  // 4. Teacher & Staff Report
  const teacherStats = useMemo(() => {
    const total = teachers.length;
    const female = teachers.filter(t => t.gender === 'ស្រី').length;
    const male = teachers.filter(t => t.gender === 'ប្រុស').length;
    const homeTeachers = teachers.filter(t => t.classCharge && t.classCharge.trim() !== '').length;
    const subjectMap = new Map<string, { total: number; female: number }>();
    teachers.forEach(t => {
      const subj = (t.subject || t.teachingSubjects || 'មិនទាន់កំណត់').trim() || 'មិនទាន់កំណត់';
      const curr = subjectMap.get(subj) || { total: 0, female: 0 };
      curr.total += 1;
      if (t.gender === 'ស្រី') curr.female += 1;
      subjectMap.set(subj, curr);
    });
    const bySubject = Array.from(subjectMap.entries()).map(([subject, counts]) => ({
      subject,
      ...counts,
    }));
    return { total, female, male, homeTeachers, bySubject };
  }, [teachers]);

  const reportTitleLabel = useMemo(() => {
    if (reportTab === 'enrollment') return 'របាយការណ៍ស្ថិតិថ្នាក់រៀន និងចំនួនសិស្សទូទាំងសាលា';
    if (reportTab === 'results') {
      const pLabel = resultPeriod === 'monthly' ? `ប្រចាំខែ ${selectedMonth}` : resultPeriod;
      return `របាយការណ៍បូកសរុបលទ្ធផលសិក្សា (${pLabel})`;
    }
    if (reportTab === 'attendance') {
      const aLabel =
        attendancePeriod === 'monthly'
          ? `ប្រចាំខែ ${selectedMonth}`
          : attendancePeriod === 'annual'
            ? 'ប្រចាំឆ្នាំសិក្សា'
            : attendancePeriod;
      return `របាយការណ៍បូកសរុបវត្តមានសិស្ស (${aLabel})`;
    }
    return 'របាយការណ៍ស្ថិតិបុគ្គលិក និងគ្រូបង្រៀន';
  }, [reportTab, resultPeriod, selectedMonth, attendancePeriod]);

  return (
    <div id="school-reports-section" className="space-y-5 w-full max-w-full animate-fade-in">
      {/* Top Controls Bar (Hidden when Printing) */}
      <div className="print:hidden bg-white p-5 rounded-2xl border border-slate-100 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <h1 className="text-xl text-slate-800 tracking-tight flex items-center gap-2">
              <FileText className="w-5 h-5 text-teal-600 shrink-0" />
              <span>របាយការណ៍រួមប្រចាំសាលា</span>
            </h1>
            <p className="text-xs text-slate-500">
              បូកសរុបស្ថិតិសិស្ស លទ្ធផលសិក្សា វត្តមាន និងបុគ្គលិកទូទាំងសាលាសម្រាប់បោះពុម្ព
            </p>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs flex items-center gap-1.5 cursor-pointer self-start lg:self-auto whitespace-nowrap shadow-xs transition-colors"
          >
            <Printer className="w-4 h-4" />
            បោះពុម្ពរបាយការណ៍
          </button>
        </div>

        {/* Category Switcher + Contextual Filters */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl w-fit">
            {[
              { id: 'enrollment' as const, label: 'ស្ថិតិសិស្សតាមថ្នាក់', icon: School },
              { id: 'results' as const, label: 'លទ្ធផលសិក្សាសាលា', icon: BarChart3 },
              { id: 'attendance' as const, label: 'វត្តមានសិស្ស', icon: Calendar },
              { id: 'teachers' as const, label: 'បុគ្គលិក-គ្រូបង្រៀន', icon: Users },
            ].map(tab => {
              const Icon = tab.icon;
              const active = reportTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setReportTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                    active ? 'bg-teal-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            {reportTab !== 'teachers' && (
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-500">កម្រិតថ្នាក់៖</span>
                <select
                  value={gradeFilter}
                  onChange={e => setGradeFilter(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 outline-none cursor-pointer focus:border-teal-500"
                >
                  <option value="all">គ្រប់កម្រិតថ្នាក់</option>
                  {(['៧', '៨', '៩', '១០', '១១', '១២'] as const).map(g => (
                    <option key={g} value={g}>ថ្នាក់ទី {g}</option>
                  ))}
                </select>
              </div>
            )}

            {reportTab === 'results' && (
              <>
                <select
                  value={resultPeriod}
                  onChange={e => setResultPeriod(e.target.value as 'monthly' | 'ឆមាសទី១' | 'ឆមាសទី២')}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-teal-700 outline-none cursor-pointer focus:border-teal-500"
                >
                  <option value="monthly">ប្រចាំខែ</option>
                  <option value="ឆមាសទី១">ប្រឡងឆមាសទី១</option>
                  <option value="ឆមាសទី២">ប្រឡងឆមាសទី២</option>
                </select>
                {resultPeriod === 'monthly' && (
                  <select
                    value={selectedMonth}
                    onChange={e => setSelectedMonth(e.target.value)}
                    className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 outline-none cursor-pointer focus:border-teal-500"
                  >
                    {availableMonths.map(m => (
                      <option key={`rep-res-${m}`} value={m}>{m}</option>
                    ))}
                  </select>
                )}
              </>
            )}

            {reportTab === 'attendance' && (
              <>
                <select
                  value={attendancePeriod}
                  onChange={e => setAttendancePeriod(e.target.value as 'monthly' | 'ឆមាសទី១' | 'ឆមាសទី២' | 'annual')}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-teal-700 outline-none cursor-pointer focus:border-teal-500"
                >
                  <option value="annual">ប្រចាំឆ្នាំសិក្សា</option>
                  <option value="ឆមាសទី១">ឆមាសទី១</option>
                  <option value="ឆមាសទី២">ឆមាសទី២</option>
                  <option value="monthly">ប្រចាំខែ</option>
                </select>
                {attendancePeriod === 'monthly' && (
                  <select
                    value={selectedMonth}
                    onChange={e => setSelectedMonth(e.target.value)}
                    className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 outline-none cursor-pointer focus:border-teal-500"
                  >
                    {availableMonths.map(m => (
                      <option key={`rep-att-${m}`} value={m}>{m}</option>
                    ))}
                  </select>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="print:hidden grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-teal-50 text-teal-700">
            <School className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] text-slate-500">ថ្នាក់រៀនសរុប</p>
            <p className="text-lg text-slate-800">{classrooms.length} ថ្នាក់</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] text-slate-500">សិស្សសរុប</p>
            <p className="text-lg text-slate-800">
              {students.length} នាក់{' '}
              <span className="text-xs text-rose-600">(ស្រី {students.filter(s => s.gender === 'ស្រី').length})</span>
            </p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-sky-50 text-sky-700">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] text-slate-500">បុគ្គលិក-គ្រូបង្រៀន</p>
            <p className="text-lg text-slate-800">
              {teachers.length} នាក់{' '}
              <span className="text-xs text-rose-600">(ស្រី {teachers.filter(t => t.gender === 'ស្រី').length})</span>
            </p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-700">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] text-slate-500">កំណត់ត្រាពិន្ទុ / វត្តមាន</p>
            <p className="text-lg text-slate-800">
              {studentScores.length} / {studentAttendance.length}
            </p>
          </div>
        </div>
      </div>

      {/* Main Report Sheet Container */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-5 print:border-none print:shadow-none print:p-0">
        {/* Official MoEYS Print Header */}
        <div className="hidden print:block space-y-2 mb-4">
          <div className="text-center space-y-0.5">
            <p className="text-xs text-slate-900">ព្រះរាជាណាចក្រកម្ពុជា</p>
            <p className="text-[11px] text-slate-700">ជាតិ សាសនា ព្រះមហាក្សត្រ</p>
          </div>
          <div className="flex items-end justify-between text-xs text-slate-700">
            <div>
              <p>មន្ទីរអប់រំ យុវជន និងកីឡា {schoolInfo.province}</p>
              <p>{schoolInfo.schoolType} {schoolInfo.schoolName}</p>
            </div>
            <div className="text-right">
              <p>ឆ្នាំសិក្សា៖ {academicYear}</p>
            </div>
          </div>
          <h3 className="text-center text-base text-slate-900 pt-2 border-t border-slate-300">
            {reportTitleLabel}
          </h3>
        </div>

        {/* 1. ENROLLMENT REPORT */}
        {reportTab === 'enrollment' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-sm text-slate-800 mb-3 print:hidden">{reportTitleLabel}</h2>
              <div className="overflow-x-auto border border-slate-200 rounded-xl print:border-slate-400 print:rounded-none">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-emerald-700 text-white print:bg-slate-100 print:text-slate-900">
                      <th className="px-3 py-3 text-center w-12 border-r border-emerald-600 print:border-slate-300">ល.រ</th>
                      <th className="px-4 py-3 border-r border-emerald-600 print:border-slate-300">ឈ្មោះថ្នាក់រៀន</th>
                      <th className="px-3 py-3 text-center border-r border-emerald-600 print:border-slate-300">កម្រិតថ្នាក់</th>
                      <th className="px-3 py-3 text-center border-r border-emerald-600 print:border-slate-300">ប្រភេទថ្នាក់</th>
                      <th className="px-4 py-3 border-r border-emerald-600 print:border-slate-300">គ្រូបន្ទុកថ្នាក់</th>
                      <th className="px-3 py-3 text-center border-r border-emerald-600 bg-emerald-800 print:bg-slate-200 print:border-slate-300">សរុប</th>
                      <th className="px-3 py-3 text-center border-r border-emerald-600 bg-emerald-800 print:bg-slate-200 print:border-slate-300">ប្រុស</th>
                      <th className="px-3 py-3 text-center bg-emerald-900 print:bg-slate-200">ស្រី</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 print:divide-slate-300">
                    {enrollmentRows.map((row, idx) => (
                      <tr key={row.classroom.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2.5 text-center font-mono text-slate-500 border-r border-slate-100 print:border-slate-300">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-2.5 border-r border-slate-100 print:border-slate-300">
                          {onSelectClassroom ? (
                            <button
                              type="button"
                              onClick={() => onSelectClassroom(row.classroom.id)}
                              className="text-teal-700 hover:underline cursor-pointer print:text-slate-900 print:no-underline"
                            >
                              {toArabicClassnameWithPrefix(row.classroom.name)}
                            </button>
                          ) : (
                            <span>{toArabicClassnameWithPrefix(row.classroom.name)}</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-center border-r border-slate-100 print:border-slate-300">
                          ថ្នាក់ទី {row.classroom.grade}
                        </td>
                        <td className="px-3 py-2.5 text-center border-r border-slate-100 print:border-slate-300">
                          {row.classroom.classType || 'ធម្មតា'}
                        </td>
                        <td className="px-4 py-2.5 text-slate-700 border-r border-slate-100 print:border-slate-300">
                          {row.homeTeacher}
                        </td>
                        <td className="px-3 py-2.5 text-center font-mono text-slate-800 border-r border-slate-100 print:border-slate-300">
                          {row.total}
                        </td>
                        <td className="px-3 py-2.5 text-center font-mono text-sky-700 border-r border-slate-100 print:border-slate-300">
                          {row.male}
                        </td>
                        <td className="px-3 py-2.5 text-center font-mono text-rose-600">
                          {row.female}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-50 text-slate-900 border-t border-slate-200 print:bg-slate-100 print:border-slate-400">
                      <td colSpan={5} className="px-4 py-2.5 text-right border-r border-slate-200 print:border-slate-300">
                        សរុបរួម ({enrollmentRows.length} ថ្នាក់)
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono border-r border-slate-200 print:border-slate-300">
                        {enrollmentTotals.total}
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono text-sky-700 border-r border-slate-200 print:border-slate-300">
                        {enrollmentTotals.male}
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono text-rose-600">
                        {enrollmentTotals.female}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {gradeSummaryRows.length > 0 && (
              <div>
                <h3 className="text-xs text-slate-700 mb-2">សង្ខេបតាមកម្រិតថ្នាក់</h3>
                <div className="overflow-x-auto border border-slate-200 rounded-xl print:border-slate-400 print:rounded-none">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-800">
                        <th className="px-4 py-2.5 border-r border-slate-200">កម្រិតថ្នាក់</th>
                        <th className="px-3 py-2.5 text-center border-r border-slate-200">ចំនួនថ្នាក់</th>
                        <th className="px-3 py-2.5 text-center border-r border-slate-200">សិស្សសរុប</th>
                        <th className="px-3 py-2.5 text-center border-r border-slate-200">ប្រុស</th>
                        <th className="px-3 py-2.5 text-center">ស្រី</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {gradeSummaryRows.map(g => (
                        <tr key={g.grade}>
                          <td className="px-4 py-2 border-r border-slate-100">ថ្នាក់ទី {g.grade}</td>
                          <td className="px-3 py-2 text-center font-mono border-r border-slate-100">{g.classCount}</td>
                          <td className="px-3 py-2 text-center font-mono border-r border-slate-100">{g.total}</td>
                          <td className="px-3 py-2 text-center font-mono text-sky-700 border-r border-slate-100">{g.male}</td>
                          <td className="px-3 py-2 text-center font-mono text-rose-600">{g.female}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2. ACADEMIC RESULTS REPORT */}
        {reportTab === 'results' && (
          <div className="space-y-4">
            <h2 className="text-sm text-slate-800 print:hidden">{reportTitleLabel}</h2>
            <div className="overflow-x-auto border border-slate-200 rounded-xl print:border-slate-400 print:rounded-none">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-emerald-700 text-white print:bg-slate-100 print:text-slate-900">
                    <th className="px-3 py-3 text-center w-10 border-r border-emerald-600 print:border-slate-300">ល.រ</th>
                    <th className="px-4 py-3 border-r border-emerald-600 print:border-slate-300">ថ្នាក់រៀន</th>
                    <th className="px-2.5 py-3 text-center border-r border-emerald-600 print:border-slate-300">សិស្សសរុប</th>
                    <th className="px-2.5 py-3 text-center border-r border-emerald-600 print:border-slate-300">បានប្រឡង</th>
                    <th className="px-2.5 py-3 text-center border-r border-emerald-600 bg-emerald-800 print:bg-slate-200 print:border-slate-300">ជាប់ (ស្រី)</th>
                    <th className="px-2.5 py-3 text-center border-r border-emerald-600 bg-emerald-800 print:bg-slate-200 print:border-slate-300">ធ្លាក់ (ស្រី)</th>
                    <th className="px-2.5 py-3 text-center border-r border-emerald-600 print:border-slate-300">% ជាប់</th>
                    <th className="px-2.5 py-3 text-center border-r border-emerald-600 print:border-slate-300">មធ្យមភាគ</th>
                    <th className="px-2 py-3 text-center border-r border-emerald-600 print:border-slate-300">A</th>
                    <th className="px-2 py-3 text-center border-r border-emerald-600 print:border-slate-300">B</th>
                    <th className="px-2 py-3 text-center border-r border-emerald-600 print:border-slate-300">C</th>
                    <th className="px-2 py-3 text-center border-r border-emerald-600 print:border-slate-300">D</th>
                    <th className="px-2 py-3 text-center border-r border-emerald-600 print:border-slate-300">E</th>
                    <th className="px-2 py-3 text-center">F</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 print:divide-slate-300">
                  {resultsRows.map((row, idx) => (
                    <tr key={row.classroom.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 text-center font-mono text-slate-500 border-r border-slate-100 print:border-slate-300">{idx + 1}</td>
                      <td className="px-4 py-2.5 border-r border-slate-100 print:border-slate-300 whitespace-nowrap">
                        {toArabicClassnameWithPrefix(row.classroom.name)}
                      </td>
                      <td className="px-2.5 py-2.5 text-center font-mono border-r border-slate-100 print:border-slate-300">{row.totalStudents}</td>
                      <td className="px-2.5 py-2.5 text-center font-mono border-r border-slate-100 print:border-slate-300">{row.examined}</td>
                      <td className="px-2.5 py-2.5 text-center font-mono text-emerald-700 border-r border-slate-100 print:border-slate-300 whitespace-nowrap">
                        {row.passedTotal} ({row.passedFemale})
                      </td>
                      <td className="px-2.5 py-2.5 text-center font-mono text-rose-600 border-r border-slate-100 print:border-slate-300 whitespace-nowrap">
                        {row.failedTotal} ({row.failedFemale})
                      </td>
                      <td className="px-2.5 py-2.5 text-center font-mono text-teal-700 border-r border-slate-100 print:border-slate-300">
                        {row.examined > 0 ? `${row.passRate.toFixed(1)}%` : '-'}
                      </td>
                      <td className="px-2.5 py-2.5 text-center font-mono text-slate-800 border-r border-slate-100 print:border-slate-300">
                        {row.examined > 0 ? row.classMean.toFixed(2) : '-'}
                      </td>
                      {(['A', 'B', 'C', 'D', 'E', 'F'] as const).map(gr => (
                        <td key={gr} className="px-2 py-2.5 text-center font-mono text-slate-700 border-r last:border-r-0 border-slate-100 print:border-slate-300">
                          {row.gradesCount[gr]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 text-slate-900 border-t border-slate-200 print:bg-slate-100 print:border-slate-400">
                    <td colSpan={2} className="px-4 py-2.5 text-right border-r border-slate-200 print:border-slate-300">សរុបរួម</td>
                    <td className="px-2.5 py-2.5 text-center font-mono border-r border-slate-200 print:border-slate-300">{resultsTotals.totalStudents}</td>
                    <td className="px-2.5 py-2.5 text-center font-mono border-r border-slate-200 print:border-slate-300">{resultsTotals.examined}</td>
                    <td className="px-2.5 py-2.5 text-center font-mono text-emerald-700 border-r border-slate-200 print:border-slate-300">
                      {resultsTotals.passedTotal} ({resultsTotals.passedFemale})
                    </td>
                    <td className="px-2.5 py-2.5 text-center font-mono text-rose-600 border-r border-slate-200 print:border-slate-300">
                      {resultsTotals.failedTotal} ({resultsTotals.failedFemale})
                    </td>
                    <td className="px-2.5 py-2.5 text-center font-mono text-teal-700 border-r border-slate-200 print:border-slate-300">
                      {resultsTotals.examined > 0 ? `${resultsTotals.passRate.toFixed(1)}%` : '-'}
                    </td>
                    <td className="px-2.5 py-2.5 text-center font-mono border-r border-slate-200 print:border-slate-300">-</td>
                    <td className="px-2 py-2.5 text-center font-mono border-r border-slate-200 print:border-slate-300">{resultsTotals.A}</td>
                    <td className="px-2 py-2.5 text-center font-mono border-r border-slate-200 print:border-slate-300">{resultsTotals.B}</td>
                    <td className="px-2 py-2.5 text-center font-mono border-r border-slate-200 print:border-slate-300">{resultsTotals.C}</td>
                    <td className="px-2 py-2.5 text-center font-mono border-r border-slate-200 print:border-slate-300">{resultsTotals.D}</td>
                    <td className="px-2 py-2.5 text-center font-mono border-r border-slate-200 print:border-slate-300">{resultsTotals.E}</td>
                    <td className="px-2 py-2.5 text-center font-mono">{resultsTotals.F}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* 3. ATTENDANCE REPORT */}
        {reportTab === 'attendance' && (
          <div className="space-y-4">
            <h2 className="text-sm text-slate-800 print:hidden">{reportTitleLabel}</h2>
            <div className="overflow-x-auto border border-slate-200 rounded-xl print:border-slate-400 print:rounded-none">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-emerald-700 text-white print:bg-slate-100 print:text-slate-900">
                    <th className="px-3 py-3 text-center w-12 border-r border-emerald-600 print:border-slate-300">ល.រ</th>
                    <th className="px-4 py-3 border-r border-emerald-600 print:border-slate-300">ថ្នាក់រៀន</th>
                    <th className="px-3 py-3 text-center border-r border-emerald-600 print:border-slate-300">សិស្សសរុប</th>
                    <th className="px-3 py-3 text-center border-r border-emerald-600 bg-emerald-800 print:bg-slate-200 print:border-slate-300">វត្តមាន (វ)</th>
                    <th className="px-3 py-3 text-center border-r border-emerald-600 bg-emerald-800 print:bg-slate-200 print:border-slate-300">មានច្បាប់ (ច)</th>
                    <th className="px-3 py-3 text-center border-r border-emerald-600 bg-emerald-800 print:bg-slate-200 print:border-slate-300">គ្មានច្បាប់ (អ)</th>
                    <th className="px-3 py-3 text-center border-r border-emerald-600 print:border-slate-300">សរុបអវត្តមាន</th>
                    <th className="px-3 py-3 text-center bg-emerald-900 print:bg-slate-200">អត្រាវត្តមាន</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 print:divide-slate-300">
                  {attendanceRows.map((row, idx) => (
                    <tr key={row.classroom.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 text-center font-mono text-slate-500 border-r border-slate-100 print:border-slate-300">{idx + 1}</td>
                      <td className="px-4 py-2.5 border-r border-slate-100 print:border-slate-300">
                        {toArabicClassnameWithPrefix(row.classroom.name)}
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono border-r border-slate-100 print:border-slate-300">{row.studentCount}</td>
                      <td className="px-3 py-2.5 text-center font-mono text-emerald-700 border-r border-slate-100 print:border-slate-300">{row.present}</td>
                      <td className="px-3 py-2.5 text-center font-mono text-sky-700 border-r border-slate-100 print:border-slate-300">{row.excused}</td>
                      <td className="px-3 py-2.5 text-center font-mono text-rose-600 border-r border-slate-100 print:border-slate-300">{row.unexcused}</td>
                      <td className="px-3 py-2.5 text-center font-mono text-slate-800 border-r border-slate-100 print:border-slate-300">{row.totalAbsent}</td>
                      <td className="px-3 py-2.5 text-center font-mono text-teal-700">
                        {row.totalRecs > 0 ? `${row.rate.toFixed(1)}%` : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 text-slate-900 border-t border-slate-200 print:bg-slate-100 print:border-slate-400">
                    <td colSpan={2} className="px-4 py-2.5 text-right border-r border-slate-200 print:border-slate-300">សរុបរួម</td>
                    <td className="px-3 py-2.5 text-center font-mono border-r border-slate-200 print:border-slate-300">{attendanceTotals.studentCount}</td>
                    <td className="px-3 py-2.5 text-center font-mono text-emerald-700 border-r border-slate-200 print:border-slate-300">{attendanceTotals.present}</td>
                    <td className="px-3 py-2.5 text-center font-mono text-sky-700 border-r border-slate-200 print:border-slate-300">{attendanceTotals.excused}</td>
                    <td className="px-3 py-2.5 text-center font-mono text-rose-600 border-r border-slate-200 print:border-slate-300">{attendanceTotals.unexcused}</td>
                    <td className="px-3 py-2.5 text-center font-mono border-r border-slate-200 print:border-slate-300">{attendanceTotals.totalAbsent}</td>
                    <td className="px-3 py-2.5 text-center font-mono text-teal-700">
                      {attendanceTotals.totalRecs > 0 ? `${attendanceTotals.rate.toFixed(1)}%` : '-'}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* 4. TEACHERS REPORT */}
        {reportTab === 'teachers' && (
          <div className="space-y-5">
            <h2 className="text-sm text-slate-800 print:hidden">{reportTitleLabel}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <p className="text-slate-500">បុគ្គលិក-គ្រូសរុប</p>
                <p className="text-base text-slate-900 mt-0.5">{teacherStats.total} នាក់</p>
              </div>
              <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200/70">
                <p className="text-sky-700">គ្រូប្រុស</p>
                <p className="text-base text-sky-900 mt-0.5">{teacherStats.male} នាក់</p>
              </div>
              <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200/70">
                <p className="text-rose-700">គ្រូស្រី</p>
                <p className="text-base text-rose-900 mt-0.5">{teacherStats.female} នាក់</p>
              </div>
              <div className="p-3.5 rounded-xl bg-teal-50/70 border border-teal-200/70">
                <p className="text-teal-700">គ្រូបន្ទុកថ្នាក់</p>
                <p className="text-base text-teal-900 mt-0.5">{teacherStats.homeTeachers} នាក់</p>
              </div>
            </div>

            {teachers.length === 0 ? (
              <div className="p-10 border border-dashed border-slate-200 rounded-2xl text-center text-slate-400 text-xs">
                មិនទាន់មានទិន្នន័យគ្រូបង្រៀននៅឡើយទេ។
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 overflow-x-auto border border-slate-200 rounded-xl print:border-slate-400 print:rounded-none">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-emerald-700 text-white print:bg-slate-100 print:text-slate-900">
                        <th className="px-3 py-3 text-center w-10 border-r border-emerald-600 print:border-slate-300">ល.រ</th>
                        <th className="px-4 py-3 border-r border-emerald-600 print:border-slate-300">គោត្តនាម-នាម</th>
                        <th className="px-3 py-3 text-center border-r border-emerald-600 print:border-slate-300">ភេទ</th>
                        <th className="px-3 py-3 border-r border-emerald-600 print:border-slate-300">តួនាទី</th>
                        <th className="px-3 py-3 border-r border-emerald-600 print:border-slate-300">មុខវិជ្ជា</th>
                        <th className="px-3 py-3 text-center border-r border-emerald-600 print:border-slate-300">បន្ទុកថ្នាក់</th>
                        <th className="px-3 py-3 text-center">អវត្តមាន</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 print:divide-slate-300">
                      {teachers.map((t, idx) => {
                        const attAbs = teacherAttendance.filter(
                          a => a.teacherId === t.id && (a.status === 'ច្បាប់' || a.status === 'អវត្តមាន')
                        ).length;
                        return (
                          <tr key={t.id} className="hover:bg-slate-50/70">
                            <td className="px-3 py-2 text-center font-mono text-slate-500 border-r border-slate-100 print:border-slate-300">{idx + 1}</td>
                            <td className="px-4 py-2 text-slate-800 border-r border-slate-100 print:border-slate-300 whitespace-nowrap">{t.name}</td>
                            <td className="px-3 py-2 text-center border-r border-slate-100 print:border-slate-300">{t.gender}</td>
                            <td className="px-3 py-2 text-slate-600 border-r border-slate-100 print:border-slate-300">{t.role || '-'}</td>
                            <td className="px-3 py-2 text-slate-700 border-r border-slate-100 print:border-slate-300">{t.subject || t.teachingSubjects || '-'}</td>
                            <td className="px-3 py-2 text-center text-teal-700 border-r border-slate-100 print:border-slate-300">{t.classCharge || '-'}</td>
                            <td className="px-3 py-2 text-center font-mono text-rose-600">{attAbs}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-xl h-fit print:border-slate-400 print:rounded-none">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-800">
                        <th className="px-3 py-2.5 border-r border-slate-200">ឯកទេស / មុខវិជ្ជា</th>
                        <th className="px-3 py-2.5 text-center border-r border-slate-200">សរុប</th>
                        <th className="px-3 py-2.5 text-center">ស្រី</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {teacherStats.bySubject.map(item => (
                        <tr key={item.subject}>
                          <td className="px-3 py-2 border-r border-slate-100">{item.subject}</td>
                          <td className="px-3 py-2 text-center font-mono border-r border-slate-100">{item.total}</td>
                          <td className="px-3 py-2 text-center font-mono text-rose-600">{item.female}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Print Signature Block */}
        <div className="hidden print:flex justify-between items-start pt-6 text-xs text-slate-700 px-6">
          <div className="text-center space-y-10">
            <p>បានឃើញ និងឯកភាព<br />នាយកសាលា</p>
            <p className="text-slate-900">{schoolInfo.directorName || '........................'}</p>
          </div>
          <div className="text-center space-y-10">
            <p>អ្នកធ្វើរបាយការណ៍</p>
            <p className="text-slate-900">........................</p>
          </div>
        </div>
      </div>
    </div>
  );
}
