import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { PublicLayout } from './layouts/PublicLayout';
import { RequireAuth } from './components/RequireAuth';
import { PageSpinner } from './components/ui/States';
import { HomePage } from './pages/HomePage';

const page = <K extends string>(load: () => Promise<Record<K, React.ComponentType>>, name: K) =>
  lazy(async () => ({ default: (await load())[name] }));

const AboutPage = page(() => import('./pages/InfoPages'), 'AboutPage');
const WhyPage = page(() => import('./pages/InfoPages'), 'WhyPage');
const ResultsPage = page(() => import('./pages/InfoPages'), 'ResultsPage');
const FacultyPage = page(() => import('./pages/InfoPages'), 'FacultyPage');
const ContactPage = page(() => import('./pages/InfoPages'), 'ContactPage');
const PrivacyPage = page(() => import('./pages/InfoPages'), 'PrivacyPage');
const TermsPage = page(() => import('./pages/InfoPages'), 'TermsPage');
const NotFoundPage = page(() => import('./pages/InfoPages'), 'NotFoundPage');
const UsatPage = page(() => import('./pages/UsatPage'), 'UsatPage');
const CoursesPage = page(() => import('./pages/CoursePages'), 'CoursesPage');
const CategoryPage = page(() => import('./pages/CoursePages'), 'CategoryPage');
const CoursePage = page(() => import('./pages/CoursePage'), 'CoursePage');
const BlogPage = page(() => import('./pages/BlogPages'), 'BlogPage');
const ArticlePage = page(() => import('./pages/BlogPages'), 'ArticlePage');
const LoginPage = page(() => import('./pages/AuthPages'), 'LoginPage');
const RegisterPage = page(() => import('./pages/AuthPages'), 'RegisterPage');
const ForgotPasswordPage = page(() => import('./pages/AuthPages'), 'ForgotPasswordPage');
const ResetPasswordPage = page(() => import('./pages/AuthPages'), 'ResetPasswordPage');
const AccountPage = page(() => import('./pages/AccountPage'), 'AccountPage');
const DashboardPage = page(() => import('./pages/DashboardPage'), 'DashboardPage');
const AdminApp = page(() => import('./admin/AdminApp'), 'AdminApp');

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);
  return null;
}

export function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageSpinner />}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<HomePage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="courses" element={<CoursesPage />} />
            <Route path="courses/:category" element={<CategoryPage />} />
            <Route path="courses/:category/:slug" element={<CoursePage />} />
            <Route path="usat" element={<UsatPage />} />
            <Route path="study-material/*" element={<Navigate to="/" replace />} />
            <Route path="scholarships" element={<Navigate to="/usat" replace />} />
            <Route path="why-udvexa" element={<WhyPage />} />
            <Route path="results" element={<ResultsPage />} />
            <Route path="faculty" element={<FacultyPage />} />
            <Route path="contact" element={<ContactPage />} />
            <Route path="blog" element={<BlogPage />} />
            <Route path="blog/:slug" element={<ArticlePage />} />
            <Route path="privacy-policy" element={<PrivacyPage />} />
            <Route path="terms" element={<TermsPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            <Route path="forgot-password" element={<ForgotPasswordPage />} />
            <Route path="reset-password" element={<ResetPasswordPage />} />
            <Route path="account" element={<RequireAuth><AccountPage /></RequireAuth>} />
            <Route path="dashboard/*" element={<RequireAuth roles={['student']}><DashboardPage /></RequireAuth>} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
          <Route path="admin/*" element={<RequireAuth roles={['admin', 'faculty']}><AdminApp /></RequireAuth>} />
        </Routes>
      </Suspense>
    </>
  );
}
