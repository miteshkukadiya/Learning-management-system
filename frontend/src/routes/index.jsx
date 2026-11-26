import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import AuthLayout from '../layouts/AuthLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import InstructorLayout from '../layouts/InstructorLayout';
import AdminLayout from '../layouts/AdminLayout';
import ProtectedRoute from '../components/routing/ProtectedRoute';
import InstructorSubscriptionGuard from '../components/routing/InstructorSubscriptionGuard';
import { ROLES } from '../constants';

const Home = lazy(() => import('../pages/Home'));
const CourseListing = lazy(() => import('../pages/courses/CourseListing'));
const CourseDetail = lazy(() => import('../pages/courses/CourseDetail'));
const Checkout = lazy(() => import('../pages/courses/Checkout'));
const Learn = lazy(() => import('../pages/courses/Learn'));
const QuizPage = lazy(() => import('../pages/courses/QuizPage'));

const Login = lazy(() => import('../pages/auth/Login'));
const Register = lazy(() => import('../pages/auth/Register'));
const ForgotPassword = lazy(() => import('../pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('../pages/auth/ResetPassword'));

const InstructorRequest = lazy(() => import('../pages/InstructorRequest'));
const Profile = lazy(() => import('../pages/dashboard/Profile'));
const Payments = lazy(() => import('../pages/dashboard/Payments'));

const Overview = lazy(() => import('../pages/dashboard/Overview'));
const MyCourses = lazy(() => import('../pages/dashboard/MyCourses'));
const Wishlist = lazy(() => import('../pages/dashboard/Wishlist'));
const Certificates = lazy(() => import('../pages/dashboard/Certificates'));
const Settings = lazy(() => import('../pages/dashboard/Settings'));
const CertificateView = lazy(() => import('../pages/certificates/CertificateView'));
const VerifyCertificate = lazy(() => import('../pages/certificates/VerifyCertificate'));

const InstructorOverview = lazy(() => import('../pages/instructor/InstructorOverview'));
const InstructorCourses = lazy(() => import('../pages/instructor/InstructorCourses'));
const InstructorSubscription = lazy(() => import('../pages/instructor/Subscription'));
const CourseBuilder = lazy(() => import('../pages/instructor/CourseBuilder'));
const InstructorQuizzes = lazy(() => import('../pages/instructor/InstructorQuizzes'));

const AdminOverview = lazy(() => import('../pages/admin/AdminOverview'));
const AdminUsers = lazy(() => import('../pages/admin/AdminUsers'));
const AdminCourses = lazy(() => import('../pages/admin/AdminCourses'));
const AdminPayments = lazy(() => import('../pages/admin/AdminPayments'));
const AdminRevenue = lazy(() => import('../pages/admin/AdminRevenue'));
const AdminCategories = lazy(() => import('../pages/admin/AdminCategories'));
const AdminSubscriptions = lazy(() => import('../pages/admin/AdminSubscriptions'));

const NotFound = lazy(() => import('../pages/errors/NotFound'));
const Forbidden = lazy(() => import('../pages/errors/Forbidden'));
const ServerError = lazy(() => import('../pages/errors/ServerError'));

function PageFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-cobalt-500 border-t-transparent" />
    </div>
  );
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        {/* Full-bleed course player + quiz — no navbar/footer chrome */}
        <Route element={<ProtectedRoute />}>
          <Route path="/learn/:courseId" element={<Learn />} />
          <Route path="/learn/:courseId/quiz/:quizId" element={<QuizPage />} />
          <Route path="/learn/:courseId/quiz" element={<QuizPage />} />
        </Route>

        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/courses" element={<CourseListing />} />
          <Route path="/courses/:id" element={<CourseDetail />} />
          <Route path="/verify-certificate" element={<VerifyCertificate />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/checkout/:courseId" element={<Checkout />} />
            <Route path="/instructor-request" element={<InstructorRequest />} />
            <Route path="/certificates/:id" element={<CertificateView />} />

            <Route element={<DashboardLayout />}>
              <Route path="/dashboard" element={<Overview />} />
              <Route path="/dashboard/my-courses" element={<MyCourses />} />
              <Route path="/dashboard/payments" element={<Payments />} />
              <Route path="/dashboard/wishlist" element={<Wishlist />} />
              <Route path="/dashboard/certificates" element={<Certificates />} />
              <Route path="/dashboard/profile" element={<Profile />} />
              <Route path="/dashboard/settings" element={<Settings />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute roles={[ROLES.INSTRUCTOR]} />}>
            <Route path="/instructor/subscription" element={<InstructorSubscription />} />

            <Route element={<InstructorSubscriptionGuard />}>
              <Route element={<InstructorLayout />}>
                <Route path="/instructor" element={<InstructorOverview />} />
                <Route path="/instructor/courses" element={<InstructorCourses />} />
                <Route path="/instructor/quizzes" element={<InstructorQuizzes />} />
              </Route>
              <Route path="/instructor/courses/new" element={<CourseBuilder />} />
              <Route path="/instructor/courses/:id/edit" element={<CourseBuilder />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute roles={[ROLES.ADMIN]} />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<AdminOverview />} />
              <Route path="/admin/users" element={<AdminUsers />} />
              <Route path="/admin/courses" element={<AdminCourses />} />
              <Route path="/admin/subscriptions" element={<AdminSubscriptions />} />
              <Route path="/admin/payments" element={<AdminPayments />} />
              <Route path="/admin/revenue" element={<AdminRevenue />} />
              <Route path="/admin/categories" element={<AdminCategories />} />
            </Route>
          </Route>

          <Route path="/403" element={<Forbidden />} />
          <Route path="/500" element={<ServerError />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:resettoken" element={<ResetPassword />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
