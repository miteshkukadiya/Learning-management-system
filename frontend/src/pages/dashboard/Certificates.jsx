import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiAward, FiExternalLink } from 'react-icons/fi';
import EmptyState from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { certificateService } from '../../services/certificateService';
import { formatDate } from '../../utils/formatters';
import Pagination from '../../components/ui/Pagination';

export default function Certificates() {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  useEffect(() => {
    certificateService
      .getMyCertificates({ page, limit: 10 })
      .then((data) => {
        setCertificates(data.certificates || data.items || []);
        setPages(data.pages || 1);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page]);

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink-900">My certificates</h1>
      <p className="mt-1 text-sm text-ink-900/55">Earned by finishing 100% of a course.</p>

      <div className="mt-6">
        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-40 w-full" />)}
          </div>
        ) : certificates.length === 0 ? (
          <EmptyState
            icon={FiAward}
            title="No certificates yet"
            description="Complete 100% of a course to unlock its certificate."
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {certificates.map((cert) => (
              <Link
                key={cert._id}
                to={`/certificates/${cert._id}`}
                className="group relative overflow-hidden rounded-2xl border border-ink-900/8 bg-grad-cobalt p-6 text-white shadow-card transition-transform hover:-translate-y-0.5"
              >
                <div className="absolute inset-0 opacity-[0.1]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '22px 22px' }} />
                <div className="relative">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15">
                    <FiAward size={18} />
                  </span>
                  <p className="mt-4 line-clamp-2 font-display text-base font-semibold">{cert.course?.title || cert.courseName}</p>
                  <p className="mt-1 text-xs text-white/60">Issued {formatDate(cert.completionDate)} · Grade {cert.grade}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-white/80 group-hover:text-white">
                    View certificate <FiExternalLink size={12} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
        <Pagination page={page} pages={pages} onPageChange={setPage} className="mt-6" />
      </div>
    </div>
  );
}
