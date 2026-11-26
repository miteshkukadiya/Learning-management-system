import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FiAward, FiDownload, FiShare2 } from 'react-icons/fi';
import Button from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { certificateService } from '../../services/certificateService';
import { formatDate } from '../../utils/formatters';
import toast from 'react-hot-toast';

export default function CertificateView() {
  const { id } = useParams();
  const [certificate, setCertificate] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    certificateService
      .getCertificate(id)
      .then(setCertificate)
      .catch(() => toast.error('Could not load this certificate'))
      .finally(() => setLoading(false));
  }, [id]);

  const copyVerifyLink = () => {
    const url = `${window.location.origin}/verify-certificate?id=${certificate.certificateId}`;
    navigator.clipboard.writeText(url);
    toast.success('Verification link copied');
  };

  if (loading) {
    return (
      <div className="container-page max-w-3xl py-16">
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!certificate) return null;

  return (
    <div className="container-page flex flex-col items-center py-14">
      <div
        id="certificate-print"
        className="relative w-full max-w-3xl overflow-hidden rounded-2xl border-4 border-gold-300 bg-white p-10 shadow-glass sm:p-14"
      >
        <div className="absolute inset-0 opacity-[0.04]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, #3B4FE0 1px, transparent 0)', backgroundSize: '24px 24px' }} />
        <div className="relative text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-grad-gold text-ink-950">
            <FiAward size={28} />
          </span>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-cobalt-500">Certificate of Completion</p>
          <h1 className="mt-4 font-display text-3xl font-bold text-ink-900 sm:text-4xl">{certificate.studentName}</h1>
          <p className="mt-3 text-sm text-ink-900/55">has successfully completed</p>
          <h2 className="mt-2 font-display text-xl font-semibold text-cobalt-600 sm:text-2xl">{certificate.courseName}</h2>

          <div className="mx-auto mt-8 flex max-w-md items-center justify-between border-t border-ink-900/10 pt-6 text-left text-sm">
            <div>
              <p className="text-ink-900/40">Instructor</p>
              <p className="font-semibold text-ink-900">{certificate.instructorName}</p>
            </div>
            <div>
              <p className="text-ink-900/40">Grade</p>
              <p className="font-semibold text-ink-900">{certificate.grade}</p>
            </div>
            <div>
              <p className="text-ink-900/40">Date</p>
              <p className="font-semibold text-ink-900">{formatDate(certificate.completionDate)}</p>
            </div>
          </div>

          <p className="mt-8 font-mono text-xs text-ink-900/35">Certificate ID: {certificate.certificateId}</p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button onClick={() => window.print()}>
          <FiDownload size={15} /> Print / Save as PDF
        </Button>
        <Button variant="outline" onClick={copyVerifyLink}>
          <FiShare2 size={15} /> Copy verification link
        </Button>
      </div>
      <Link to="/dashboard/certificates" className="mt-5 text-xs font-semibold text-ink-900/40 hover:text-ink-900/60">
        Back to my certificates
      </Link>
    </div>
  );
}
