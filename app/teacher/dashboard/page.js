'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../../lib/supabaseClient';

const TERMS = ['Term 1', 'Term 2', 'Term 3'];

export default function TeacherDashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [exams, setExams] = useState([]);
  const [loadingExams, setLoadingExams] = useState(true);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [subject, setSubject] = useState('');
  const [classGrade, setClassGrade] = useState('');
  const [term, setTerm] = useState(TERMS[0]);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');

  const loadExams = useCallback(async (userId) => {
    setLoadingExams(true);
    const { data, error } = await supabase
      .from('exams')
      .select('*')
      .eq('teacher_id', userId)
      .order('uploaded_at', { ascending: false });

    if (!error) setExams(data || []);
    setLoadingExams(false);
  }, []);

  useEffect(() => {
    async function init() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace('/login');
        return;
      }

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();

      if (profileData?.role === 'admin') {
        router.replace('/admin/dashboard');
        return;
      }

      setUser(session.user);
      setProfile(profileData);
      setCheckingAuth(false);
      loadExams(session.user.id);
    }
    init();
  }, [router, loadExams]);

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push('/login');
  }

  async function handleUpload(e) {
    e.preventDefault();
    setUploadError('');
    setUploadSuccess('');

    if (!file) {
      setUploadError('Choose a file to upload.');
      return;
    }
    if (!subject.trim() || !classGrade.trim()) {
      setUploadError('Fill in subject and class before uploading.');
      return;
    }

    setUploading(true);

    const fileExt = file.name.split('.').pop();
    const safeName = `${Date.now()}.${fileExt}`;
    const filePath = `${user.id}/${safeName}`;

    const { error: uploadErr } = await supabase.storage
      .from('exams')
      .upload(filePath, file);

    if (uploadErr) {
      setUploadError(`Upload failed: ${uploadErr.message}`);
      setUploading(false);
      return;
    }

    const { error: insertErr } = await supabase.from('exams').insert({
      teacher_id: user.id,
      subject: subject.trim(),
      class_grade: classGrade.trim(),
      term,
      file_url: filePath,
    });

    if (insertErr) {
      setUploadError(`Saved the file but failed to record it: ${insertErr.message}`);
      setUploading(false);
      return;
    }

    setUploadSuccess('Exam uploaded.');
    setSubject('');
    setClassGrade('');
    setFile(null);
    e.target.reset?.();
    setUploading(false);
    loadExams(user.id);
  }

  async function getFileUrl(filePath) {
    const { data, error } = await supabase.storage
      .from('exams')
      .createSignedUrl(filePath, 60 * 5);
    if (error) return null;
    return data.signedUrl;
  }

  async function handleOpenFile(filePath) {
    const url = await getFileUrl(filePath);
    if (url) window.open(url, '_blank');
  }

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
          <span>{profile?.full_name || user?.email}</span>
          <button className="btn btn-text" onClick={handleSignOut}>Sign out</button>
        </div>
      </header>

      <main className="dashboard">
        <div className="dash-header">
          <div className="dash-eyebrow">Teacher</div>
          <h1 className="dash-title">Your exams</h1>
        </div>

        <section className="panel">
          <h2 className="panel-title">Upload a new exam</h2>

          {uploadError && <div className="form-error">{uploadError}</div>}
          {uploadSuccess && <div className="success-banner">{uploadSuccess}</div>}

          <form onSubmit={handleUpload}>
            <div className="upload-grid">
              <div className="field">
                <label htmlFor="subject">Subject</label>
                <input
                  id="subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Mathematics"
                />
              </div>
              <div className="field">
                <label htmlFor="classGrade">Class / Grade</label>
                <input
                  id="classGrade"
                  type="text"
                  value={classGrade}
                  onChange={(e) => setClassGrade(e.target.value)}
                  placeholder="e.g. Form 3 / Grade 9"
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="term">Term</label>
              <select id="term" value={term} onChange={(e) => setTerm(e.target.value)}>
                {TERMS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="file">Exam file</label>
              <div className="file-drop">
                PDF, Word, or image of the exam paper
                <br />
                <input
                  id="file"
                  type="file"
                  accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={uploading}>
              {uploading ? 'Uploading…' : 'Upload exam'}
            </button>
          </form>
        </section>

        <section className="panel">
          <h2 className="panel-title">Upload history</h2>
          {loadingExams ? (
            <p className="loading-text">Loading&hellip;</p>
          ) : exams.length === 0 ? (
            <div className="empty-state">You haven&rsquo;t uploaded any exams yet. Use the form above to add your first one.</div>
          ) : (
            <div className="table-wrap">
              <table className="exams-table">
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Class</th>
                    <th>Term</th>
                    <th>Uploaded</th>
                    <th>Status</th>
                    <th>File</th>
                  </tr>
                </thead>
                <tbody>
                  {exams.map((exam) => (
                    <tr key={exam.id}>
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
