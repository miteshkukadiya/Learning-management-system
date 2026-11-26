import { useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';
import toast from 'react-hot-toast';
import { FiCreditCard, FiDownload, FiTrendingUp, FiUser, FiCalendar, FiClock } from 'react-icons/fi';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { useAuth } from '../../hooks/useAuth';
import { paymentService } from '../../services/paymentService';
import { formatDate, formatPrice, initials } from '../../utils/formatters';
import Pagination from '../../components/ui/Pagination';

function DownloadBillButton({ payment, student }) {
  const handleDownload = () => {
    try {
      const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 40;
      const contentWidth = pageWidth - margin * 2;
      const receiptId = payment.razorpayPaymentId || payment._id;
      const orderId = payment.razorpayOrderId || payment._id;
      const invoiceNumber = `LH-${String(payment._id).slice(-8).toUpperCase()}`;
      const generatedOn = formatDate(new Date());
      const studentName = student?.name || 'Student';
      const studentEmail = student?.email || '-';
      const courseTitle = payment.course?.title || 'Course enrollment fee';
      const formattedAmount = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(Number(payment.amount || 0));

      const colors = {
        ink: [15, 23, 42],
        muted: [100, 116, 139],
        line: [226, 232, 240],
        soft: [248, 250, 252],
        brand: [37, 99, 235],
        brandSoft: [239, 246, 255],
        accent: [245, 158, 11],
        success: [16, 185, 129],
        white: [255, 255, 255],
      };

      const safeText = (value) => String(value ?? '-');

      const drawPanel = (x, y, w, h, fillColor = colors.white) => {
        doc.setDrawColor(...colors.line);
        doc.setFillColor(...fillColor);
        doc.roundedRect(x, y, w, h, 14, 14, 'FD');
      };

      const drawLabelValue = (label, value, x, y, width, valueSize = 10.5, valueColor = colors.ink) => {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(...colors.muted);
        doc.text(label.toUpperCase(), x, y);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(valueSize);
        doc.setTextColor(...valueColor);
        const lines = doc.splitTextToSize(safeText(value), width);
        doc.text(lines, x, y + 15);
        return y + 15 + lines.length * (valueSize * 1.18);
      };

      const drawBadge = (label, x, y, w, fillColor, textColor) => {
        doc.setDrawColor(...fillColor);
        doc.setFillColor(...fillColor);
        doc.roundedRect(x, y, w, 24, 12, 12, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...textColor);
        doc.text(label.toUpperCase(), x + w / 2, y + 16, { align: 'center' });
      };

      doc.setProperties({
        title: `LearnHub Invoice ${invoiceNumber}`,
        subject: 'LearnHub fee receipt and invoice',
        author: 'LearnHub Institute',
        creator: 'LearnHub',
      });

      doc.setFillColor(245, 247, 250);
      doc.rect(0, 0, pageWidth, pageHeight, 'F');

      doc.setFillColor(...colors.white);
      doc.roundedRect(margin, 32, contentWidth, 122, 18, 18, 'FD');

      doc.setFillColor(...colors.brand);
      doc.roundedRect(margin + 14, 46, 56, 56, 16, 16, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(20);
      doc.setTextColor(...colors.white);
      doc.text('LH', margin + 42, 81, { align: 'center' });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(22);
      doc.setTextColor(...colors.ink);
      doc.text('LearnHub', margin + 86, 67);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(...colors.muted);
      doc.text('Fee Invoice / Receipt', margin + 86, 87);
      doc.setFontSize(9);
      doc.text('Professional course payment receipt', margin + 86, 104);

      const metaX = pageWidth - margin - 236;
      drawPanel(metaX, 50, 224, 80, colors.soft);
      drawBadge('Paid', metaX + 148, 60, 62, colors.brandSoft, colors.brand);
      drawLabelValue('Invoice no.', invoiceNumber, metaX + 14, 68, 116, 10);
      drawLabelValue('Issued on', generatedOn, metaX + 14, 104, 116, 10);

      const sectionY = 172;
      const cardGap = 14;
      const cardWidth = (contentWidth - cardGap) / 2;
      const studentCardHeight = 136;
      const paymentCardHeight = 136;

      drawPanel(margin, sectionY, cardWidth, studentCardHeight);
      drawPanel(margin + cardWidth + cardGap, sectionY, cardWidth, paymentCardHeight);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...colors.muted);
      doc.text('STUDENT DETAILS', margin + 16, sectionY + 20);
      doc.text('PAYMENT DETAILS', margin + cardWidth + cardGap + 16, sectionY + 20);

      let leftY = sectionY + 42;
      leftY = drawLabelValue('Student name', studentName, margin + 16, leftY, cardWidth - 32, 11);
      drawLabelValue('Email address', studentEmail, margin + 16, leftY + 10, cardWidth - 32, 10.5);

      let rightY = sectionY + 42;
      rightY = drawLabelValue('Payment date', formatDate(payment.createdAt), margin + cardWidth + cardGap + 16, rightY, cardWidth - 32, 10.5);
      rightY = drawLabelValue('Payment ID', receiptId, margin + cardWidth + cardGap + 16, rightY + 10, cardWidth - 32, 10.2);
      rightY = drawLabelValue('Order ID', orderId, margin + cardWidth + cardGap + 16, rightY + 10, cardWidth - 32, 10.2);
      
      // ✅ FIXED: Proper status display
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...colors.muted);
      doc.text('STATUS', margin + cardWidth + cardGap + 16, rightY + 22);
      
      doc.setDrawColor(16, 185, 129);
      doc.setFillColor(220, 252, 231);
      doc.roundedRect(margin + cardWidth + cardGap + 16, rightY + 28, 120, 24, 12, 12, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(16, 185, 129);
      doc.text('✓ SUCCESSFUL', margin + cardWidth + cardGap + 76, rightY + 44, { align: 'center' });

      const tableY = sectionY + studentCardHeight + 18;
      drawPanel(margin, tableY, contentWidth, 180);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...colors.muted);
      doc.text('INVOICE ITEMS', margin + 16, tableY + 20);

      const headerTop = tableY + 32;
      const tableLeft = margin + 16;
      const tableRight = pageWidth - margin - 16;
      const qtyCol = 56;
      const rateCol = 92;
      const amountCol = 112;
      const descCol = tableRight - tableLeft - qtyCol - rateCol - amountCol;
      const rowY = headerTop + 18;

      doc.setDrawColor(...colors.line);
      doc.line(tableLeft, headerTop, tableRight, headerTop);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...colors.muted);
      doc.text('DESCRIPTION', tableLeft, headerTop + 12);
      doc.text('QTY', tableLeft + descCol + 10, headerTop + 12, { align: 'center' });
      doc.text('RATE', tableLeft + descCol + qtyCol + 12, headerTop + 12, { align: 'center' });
      doc.text('AMOUNT', tableLeft + descCol + qtyCol + rateCol + 12, headerTop + 12, { align: 'right' });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(...colors.ink);
      const itemLines = doc.splitTextToSize(courseTitle, descCol - 8);
      doc.text(itemLines, tableLeft, rowY + 12);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(...colors.muted);
      doc.text(
            'Course enrollment fee',
            tableLeft,
            rowY + 12 + itemLines.length * 12 + 10
    );

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(...colors.ink);
      doc.text('1', tableLeft + descCol + 10, rowY + 10, { align: 'center' });
      doc.text(formattedAmount, tableLeft + descCol + qtyCol + 12, rowY + 10, { align: 'center' });
      doc.text(formattedAmount, tableRight, rowY + 10, { align: 'right' });

      doc.setDrawColor(...colors.line);
      doc.line(tableLeft, rowY + 42, tableRight, rowY + 42);

      const summaryTop = tableY + 200;
      const summaryWidth = 238;
      const summaryX = pageWidth - margin - summaryWidth;
      drawPanel(summaryX, summaryTop, summaryWidth, 148, colors.soft);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...colors.muted);
      doc.text('PAYMENT SUMMARY', summaryX + 16, summaryTop + 20);

      const summaryLabelX = summaryX + 16;
      const summaryValueX = summaryX + summaryWidth - 16;
      const summaryStart = summaryTop + 42;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(...colors.muted);
      doc.text('Subtotal', summaryLabelX, summaryStart);
      doc.text(formattedAmount, summaryValueX, summaryStart, { align: 'right' });
      doc.text('Taxes / fees', summaryLabelX, summaryStart + 22);
      doc.text('₹0.00', summaryValueX, summaryStart + 22, { align: 'right' });

      doc.setDrawColor(...colors.line);
      doc.line(summaryLabelX, summaryStart + 34, summaryValueX, summaryStart + 34);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(...colors.ink);
      doc.text('Total paid', summaryLabelX, summaryStart + 54);
      doc.setFontSize(15);
      doc.setTextColor(...colors.brand);
      doc.text(formattedAmount, summaryValueX, summaryStart + 56, { align: 'right' });

      drawBadge('Razorpay', summaryX + 16, summaryTop + 108, 76, colors.brandSoft, colors.brand);
      drawBadge('Verified', summaryX + 100, summaryTop + 108, 68, colors.brandSoft, colors.brand);
      drawBadge('Paid', summaryX + 176, summaryTop + 108, 46, [236, 253, 245], colors.success);

      const notesX = margin;
      const notesY = summaryTop;
      const notesWidth = contentWidth - summaryWidth - 18;
      drawPanel(notesX, notesY, notesWidth, 148);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...colors.muted);
      doc.text('INVOICE NOTES', notesX + 16, notesY + 20);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(...colors.ink);
      const notes = [
        'This is a computer-generated receipt issued by LearnHub Institute.',
        'Keep this invoice for refund, accounting, or verification requests.',
        `Paid through Razorpay against payment ID ${receiptId}.`,
      ];
      let noteY = notesY + 44;
      notes.forEach((line) => {
        const wrapped = doc.splitTextToSize(line, notesWidth - 32);
        doc.text(wrapped, notesX + 16, noteY);
        noteY += wrapped.length * 14 + 8;
      });

      doc.setDrawColor(...colors.line);
      doc.line(margin, pageHeight - 86, pageWidth - margin, pageHeight - 86);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...colors.muted);
      doc.text('LearnHub Institute · professional fee receipt', margin, pageHeight - 62);
      doc.text(`Generated on ${generatedOn}`, margin, pageHeight - 46);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...colors.brand);
      doc.text('Thank you for your payment', pageWidth - margin, pageHeight - 54, { align: 'right' });

      doc.save(`learnhub-fee-receipt-${String(invoiceNumber).replace(/[^A-Z0-9-]/gi, '')}.pdf`);
    } catch (error) {
      toast.error(error.message || 'Could not generate the bill');
    }
  };

  return (
    <Button 
      variant="outline" 
      size="sm" 
      onClick={handleDownload} 
      className="gap-1.5 bg-gradient-to-r from-cobalt-50 to-indigo-50 border-cobalt-200 hover:border-cobalt-300 hover:from-cobalt-100 hover:to-indigo-100 transition-all duration-200 shadow-sm hover:shadow"
    >
      <FiDownload size={13} className="text-cobalt-600" /> 
      <span className="text-cobalt-700 font-medium">Download Bill</span>
    </Button>
  );
}

export default function Payments() {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  useEffect(() => {
    setLoading(true);
    paymentService
      .getMyPayments({ page, limit: 10 })
      .then((data) => { setPayments(data.payments || data.items || []); setPages(data.pages || 1); })
      .catch(() => toast.error('Could not load your payment history'))
      .finally(() => setLoading(false));
  }, [page]);

  // Calculate statistics
  const totalPayments = payments.length;
  const totalAmount = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const lastPayment = payments.length > 0 ? payments[0] : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header Section */}
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-ink-900 bg-gradient-to-r from-cobalt-600 to-indigo-600 bg-clip-text text-transparent">
          Payments
        </h1>
        <p className="mt-2 text-sm text-ink-900/60 flex items-center gap-2">
          <FiCreditCard className="text-cobalt-500" size={16} />
          Download PDF bills for your completed course payments
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-2xl shadow-sm border border-ink-900/5 p-6 hover:shadow-md transition-all duration-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-ink-900/50 font-medium">Total Orders</p>
              <p className="text-2xl font-bold text-ink-900 mt-1">{totalPayments}</p>
            </div>
            <div className="bg-cobalt-50 rounded-xl p-3">
              <FiCreditCard className="text-cobalt-600" size={20} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-ink-900/5 p-6 hover:shadow-md transition-all duration-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-ink-900/50 font-medium">Total Spent</p>
              <p className="text-2xl font-bold text-ink-900 mt-1">{formatPrice(totalAmount)}</p>
            </div>
            <div className="bg-emerald-50 rounded-xl p-3">
              <FiTrendingUp className="text-emerald-600" size={20} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-ink-900/5 p-6 hover:shadow-md transition-all duration-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-ink-900/50 font-medium">Last Payment</p>
              <p className="text-sm font-medium text-ink-900 mt-1">
                {lastPayment ? formatDate(lastPayment.createdAt) : 'No payments yet'}
              </p>
            </div>
            <div className="bg-amber-50 rounded-xl p-3">
              <FiClock className="text-amber-600" size={20} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-ink-900/5 p-6 hover:shadow-md transition-all duration-200">
          <div className="flex items-center gap-3">
            {user?.profileImage ? (
              <img src={user.profileImage} alt={user.name} className="h-12 w-12 rounded-full object-cover ring-2 ring-cobalt-100" />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-cobalt-500 to-indigo-600 text-sm font-bold text-white shadow-md">
                {initials(user?.name)}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-ink-900">{user?.name || 'Student'}</p>
              <p className="truncate text-xs text-ink-900/50 flex items-center gap-1">
                <FiUser size={11} />
                {user?.email || '-'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Payment History Table */}
      <div className="mt-6">
        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        ) : payments.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm border border-ink-900/5 p-12">
            <EmptyState
              icon={FiCreditCard}
              title="No completed payments yet"
              description="Your paid course orders will appear here with a bill download button."
              className="py-8"
            />
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-ink-900/5 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-sm">
                <thead>
                  <tr className="bg-gradient-to-r from-ink-50/50 to-transparent border-b border-ink-900/5">
                    <th className="px-6 py-4 text-left text-xs font-semibold text-ink-900/50 uppercase tracking-wider">
                      Course Details
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-ink-900/50 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-ink-900/50 uppercase tracking-wider">
                      Payment ID
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-ink-900/50 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-ink-900/50 uppercase tracking-wider">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-900/5">
                  {payments.map((payment, index) => (
                    <tr 
                      key={payment._id} 
                      className={`hover:bg-ink-50/30 transition-colors duration-150 ${
                        index % 2 === 0 ? 'bg-white' : 'bg-ink-50/20'
                      }`}
                    >
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <p className="font-medium text-ink-900">{payment.course?.title || 'Course Payment'}</p>
                          <p className="text-xs text-ink-900/50 flex items-center gap-1">
                            <span className="inline-block w-1.5 h-1.5 rounded-full bg-cobalt-400"></span>
                            {payment.course?.instructor?.name || 'Instructor'}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-sm">
                          {formatPrice(payment.amount)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <code className="text-xs bg-ink-50 px-2 py-1 rounded-md text-ink-700 font-mono">
                          {payment.razorpayPaymentId?.slice(0, 12) || payment._id?.slice(0, 12)}...
                        </code>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="text-sm text-ink-900">{formatDate(payment.createdAt)}</span>
                          <span className="text-xs text-ink-900/40 flex items-center gap-1">
                            <FiCalendar size={10} />
                            {new Date(payment.createdAt).toLocaleTimeString('en-IN', { 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <DownloadBillButton payment={payment} student={user} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            {/* Footer with summary */}
            <div className="px-6 py-3 bg-ink-50/30 border-t border-ink-900/5 flex justify-between items-center">
              <p className="text-xs text-ink-900/40">
                Showing {payments.length} payment{payments.length > 1 ? 's' : ''}
              </p>
              <p className="text-xs text-ink-900/40">
                Total: <span className="font-medium text-ink-900">{formatPrice(totalAmount)}</span>
              </p>
            </div>
          </div>
        )}
      </div>
      <Pagination page={page} pages={pages} onPageChange={setPage} className="mt-6" />
    </div>
  );
}