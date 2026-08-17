'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../../lib/supabaseClient';

export default function AdminDashboard() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [exams, setExams] = useState([]);
  const [teacherNames, setTeacherNames] = useState({});
  const [loading, setLoading] = useState(true);

  const [subjectFilter, setSubjectFilter] = useState('all');
  const [classFilter, setClassFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const loadData = useCallback(async () => {
    setLoading(true);

    const { data: examData, error: examError } = await supabase
      .from('exams')
      .select('*')
      .order('uploaded_at', { ascending: false });

    if (!examError) setExams(examData || []);

    const { data: profileData } = await supabase
      .from('profiles')
      .select('id, full_name, email');

    if (profileData) {
      const map = {};
      profileData.forEach((p) => {
        map[p.id] = p.full_name || p.email;
      });
      setTeacherNames(map);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    async function init() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace('/login');
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single();

      if (!profile || profile.role !== 'admin') {
        router.replace('/teacher/dashboard');
        return;
      }

      setCheckingAuth(false);
      loadData();
    }
    init();
  }, [router, loadData]);

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push('/login');
  }

  async function handleOpenFile(filePath) {
    const { data, error } = await supabase.storage
      .from('exams')
      .createSignedUrl(filePath, 60 * 5);
    if (!error) window.open(data.signedUrl, '_blank');
  }

  async function toggleStatus(exam) {
    const newStatus = exam.status === 'pending' ? 'reviewed' : 'pending';
    const { error } = await supabase
      .from('exams')
      .update({ status: newStatus })
      .eq('id', exam.id);

    if (!error) {
      setExams((prev) =>
        prev.map((e) => (e.id === exam.id ? { ...e, status: newStatus } : e))
      );
    }
  }

  const subjects = useMemo(
    () => Array.from(new Set(exams.map((e) => e.subject))).sort(),
    [exams]
  );
  const classes = useMemo(
    () => Array.from(new Set(exams.map((e) => e.class_grade))).sort(),
    [exams]
  );

  const filteredExams = useMemo(() => {
    return exams.filter((e) => {
      if (subjectFilter !== 'all' && e.subject !== subjectFilter) return false;
      if (classFilter !== 'all' && e.class_grade !== classFilter) return false;
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      return true;
    });
  }, [exams, subjectFilter, classFilter, statusFilter]);

  if (checkingAuth) {
    return (
      <div className="page-shell">
        <div className="auth-wrap">
          <p className="loading-text">Loading&hellip;</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <header className="topbar">
        <div className="brand">
          Exam<span className="brand-mark">Portal</span>
        </div>
        <div className="topbar-meta">
          <span>Admin</span>
          <button className="btn btn-text" onClick={handleSignOut}>Sign out</button>
        </div>
      </header>

      <main className="dashboard">
        <div className="dash-header">
          <div className="dash-eyebrow">Admin</div>
          <h1 className="dash-title">All exam uploads</h1>
        </div>

        <section className="panel">
          <div className="filters">
            <select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
              <option value="all">All subjects</option>
              {subjects.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
              <option value="all">All classes</option>
              {classes.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="reviewed">Reviewed</option>
            </select>
          </div>

          {loading ? (
            <p className="loading-text">Loading&hellip;</p>
          ) : filteredExams.length === 0 ? (
            <div className="empty-state">No exams match these filters yet.</div>
          ) : (
            <div className="table-wrap">
              <table className="exams-table">
                <thead>
                  <tr>
                    <th>Teacher</th>
                    <th>Subject</th>
                    <th>Class</th>
                    <th>Term</th>
                    <th>Uploaded</th>
                    <th>Status</th>
                    <th>File</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExams.map((exam) => (
                    <tr key={exam.id}>
                      <td>{teacherNames[exam.teacher_id] || 'Unknown'}</td>
                      <td>{exam.subject}</td>
                      <td>{exam.class_grade}</td>
                      <td>{exam.term}</td>
                      <td>{new Date(exam.uploaded_at).toLocaleDateString()}</td>
                      <td>
                        <span className={`stamp ${exam.status === 'reviewed' ? 'stamp-reviewed' : 'stamp-pending'}`}>
                          {exam.status}
                        </span>
                      </td>
                      <td>
                        <button className="file-link" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }} onClick={() => handleOpenFile(exam.file_url)}>
                          Open
                        </button>
                      </td>
                      <td>
                        <button className="status-toggle" onClick={() => toggleStatus(exam)}>
                          Mark {exam.status === 'pending' ? 'reviewed' : 'pending'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
