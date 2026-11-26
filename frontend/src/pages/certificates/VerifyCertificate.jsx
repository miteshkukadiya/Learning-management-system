import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiSearch, FiCheckCircle, FiXCircle } from 'react-icons/fi';
import Button from '../../components/ui/Button';
import { certificateService } from '../../services/certificateService';
import { formatDate } from '../../utils/formatters';

export default function VerifyCertificate() {
  const [searchParams] = useSearchParams();
  const [certId, setCertId] = useState(searchParams.get('id') || '');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [checked, setChecked] = useState(false);

  const verify = async (e) => {
    e?.preventDefault();
    if (!certId.trim()) return;
    setLoading(true);
    setChecked(false);
    try {
      const res = await certificateService.verify(certId.trim());
      setResult(res);
    } catch (err) {
      setResult({ isValid: false });
    } finally {
      setLoading(false);
      setChecked(true);
    }
  };

  useEffect(() => {
    if (searchParams.get('id')) verify();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="container-page flex max-w-lg flex-col items-center py-16 text-center">
      <h1 className="font-display text-2xl font-bold text-ink-900">Verify a certificate</h1>
      <p className="mt-2 text-sm text-ink-900/55">Enter a LearnHub certificate ID to confirm it's genuine.</p>

      <form onSubmit={verify} className="mt-6 flex w-full gap-2">
        <input
          value={certId}
          onChange={(e) => setCertId(e.target.value)}
          placeholder="e.g. LH-XXXXXX-XXXXXX"
          className="flex-1 rounded-xl border border-ink-900/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-cobalt-500"
        />
        <Button type="submit" loading={loading}>
          <FiSearch size={15} /> Verify
        </Button>
      </form>

      {checked && (
        <div className="mt-6 w-full">
          {result?.isValid ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-left">
              <span className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                <FiCheckCircle size={16} /> Certificate verified
              </span>
              <div className="mt-4 space-y-1.5 text-sm text-ink-900/70">
                <p><span className="text-ink-900/45">Student:</span> {result.data.studentName}</p>
                <p><span className="text-ink-900/45">Course:</span> {result.data.courseName}</p>
                <p><span className="text-ink-900/45">Instructor:</span> {result.data.instructorName}</p>
                <p><span className="text-ink-900/45">Completed:</span> {formatDate(result.data.completionDate)}</p>
                <p><span className="text-ink-900/45">Grade:</span> {result.data.grade}</p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm font-semibold text-red-600">
              <FiXCircle size={16} /> This certificate ID couldn't be verified.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
