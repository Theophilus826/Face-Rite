import { useEffect, lazy, Suspense } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  useParams,
} from "react-router-dom";

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import type { AppDispatch, RootState } from "./app/store";

// Redux
import { fetchCoins } from "./features/coins/CoinSlice";
// Pages
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import FeedbackPages from "./pages/FeedbackPages";
import FeedbackDetail from "./pages/Feedback";
import NewFeedback from "./pages/NewFeedback";
import Me from "./pages/Me";
import CoinHistory from "./pages/CoinHistory";
import AdminMonitor from "./pages/AdminMonitor";
import AdminCreditCoins from "./pages/AdminCreditCoins";
import Notifications from "./pages/Notifications";
import DepositPanel from "./pages/DepositPanel";
import Withdraw from "./pages/Withdraw";
import Gemes from "./pages/Gemes";
import ChatPage from "./pages/ChatPage";
import GroupChatPage from "./pages/GroupChatPage";
import PostComments, { type CommentType } from "./pages/PostComments";
import AdminDeposit from "./pages/AdminDeposit";
import AdminWithdrawals from "./pages/AdminWithdrawals";
import ChatContant from "./pages/ChatContant";
import AboutPage from "./pages/AboutPage";
import DownloadPage from "./pages/Download";
import IncomingCallModal from "./component/IncomingCallModal";
import CallPage from "./pages/CallPage";
import OutgoingCallModal from "./component/OutgoingCallModal";
import AdminUploadApk from "./component/AdminUploadApk";
// Components
import Navbar from "./component/Navbar";
import CardGrid from "./component/CardGrid";
// import ProtectedRoute from "./component/ProtectedRoute";
import BottomNav from "./component/BottomNav";
import AdminLayout from "./component/AdminLayout";
import AdminRoute from "./component/AdminRoute";
import CarouselUploader from "./component/CarouselUploader";
import PostGalleryWithUpload from "./component/PostGallery";
import Profile from "./component/UserProfile";
import AdminBubble from "./pages/AdminBubble";
import Share from "./component/Share";
import {
  initializePushNotifications,
  resetPushNotifications,
} from "./features/PushNotifications";
import { Preferences } from "@capacitor/preferences";
import HostBubble from "./component/HostBubble";
import AdminSharePage from "./pages/AdminSharePage";
import TaskDetails from "./pages/TaskDetails";
import ShareTasks from "./pages/ShareTasks";
import AdminTaskSharePage from "./component/AdminTaskSharePage";
import AdminUsersPanel from "./component/AdminUsersPanel";
import CallListener from "./component/CallListener";
import signalListener from "./features/callSignalListener";
// football route
import Dashboard from "./foot/Dashboard";
import Tournaments from "./foot/Tournaments";
import CreateTournament from "./foot/CreateTournament";
import PublicHome from "./foot/pages/PublicHome";
import PublicTournament from "./foot/pages/PublicTournament";
// import ResourcePage from "./foot/pages/ResourcePage";
import StaffRoles from "./foot/StaffRoles";
import FootLayout from "./foot/FootLayout";
import TournamentCommittee from "./foot/TournamentCommittee";

import TournamentSettings from "./foot/pages/Settings";
import Users from "./foot/pages/Users";
import Reports from "./foot/pages/Reports";
import ActivityLogs from "./foot/pages/ActivityLogs";
import Settings from "./foot/pages/Settings";
import Teams from "./foot/pages/Teams";
import Matches from "./foot/pages/Matches";
import Payments from "./foot/pages/Payments";

// Tournament Director workspace
import ProtectedDirectorRoute from "./director/ProtectedDirectorRoute";
import DirectorLayout from "./director/layouts/DirectorLayout";
import DirectorDashboard from "./director/DirectorDashboard";
import DirectorTournaments from "./director/MyTournaments";
import TournamentOverview from "./director/TournamentOverview";
import DirectorTeams from "./director/DirectorTeams";
import TeamRegistrationReview from "./director/TeamRegistrationReview";
import DirectorFixtures from "./director/DirectorFixtures";
import DirectorFinance from "./director/DirectorFinance";
import TournamentReport from "./director/TournamentReport";
import TournamentResults from "./director/TournamentResults";
import DirectorAppointmentPage from "./director/DirectorAppointmentPage";
import DirectorDashboardEntry from "./director/DirectorDashboardEntry";
import TournamentTeams from "./director/TournamentTeams";
import MatchesManagement from "./director/MatchesManagement";
// import DirectorMatches from "../director/DirectorMatches";
// import DirectorResults from "../director/DirectorResults";
import DirectorCommittee from "./director/DirectorCommittee";
// import DirectorFinance from "../director/DirectorFinance";
// import DirectorReports from "../director/DirectorReports";
// import DirectorSettings from "../director/DirectorSettings";

import TeamRoutes from "./routes/TeamRoutes";
// Lazy
const HostGame = lazy(() => import("./component/HostGame"));

/* ---------------- Loader ---------------- */
function GameLoader() {
  return (
    <div className="h-screen flex items-center justify-center text-white text-xl animate-pulse">
      🎮 Loading game...
    </div>
  );
}

/* ---------------- Post Gallery Wrapper ---------------- */
function PostGalleryWrapper() {
  const user = useSelector((state: RootState) => state.auth.user);

  return (
    <PostGalleryWithUpload
      postId="example-post-id"
      postOwnerId={user?.id || ""}
      token={user?.token || ""}
      createdAt={new Date().toISOString()}
      user={user}
      comments={[]}
    />
  );
}

/* ---------------- Post Comments Wrapper ---------------- */
function PostCommentsWrapper() {
  const user = useSelector((state: RootState) => state.auth.user);
  const { id } = useParams();

  return (
    <PostComments
      postId={id || ""}
      user={user}
      comments={[]}
      onNewComment={(c: CommentType) => console.log("New comment:", c)}
    />
  );
}

function DirectorComingSoon({ title }: { title: string }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-10 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-400">
        Director Workspace
      </p>
      <h2 className="mt-4 text-2xl font-bold text-white">{title}</h2>
      <p className="mt-3 text-sm text-slate-400">
        This section is ready for the next implementation step.
      </p>
    </div>
  );
}

/* ---------------- App Root ---------------- */
export default function App() {
  return (
    <BrowserRouter>
      <CallListener />

      <IncomingCallModal />

      <OutgoingCallModal />

      <CallPage />

      <AppContent />
    </BrowserRouter>
  );
}

/* ---------------- App Content ---------------- */
function AppContent() {
  const dispatch = useDispatch<AppDispatch>();
  const location = useLocation();

  const user = useSelector((state: RootState) => state.auth.user);

  const API_BASE =
    import.meta.env.VITE_API_URL || "https://swordgame-5.onrender.com";

  /* ================= INITIAL DATA ================= */

  useEffect(() => {
    dispatch(fetchCoins());
  }, [dispatch]);

  /* ================= RESTORE TOKEN ================= */

  useEffect(() => {
    const restoreToken = async () => {
      try {
        const { value } = await Preferences.get({
          key: "token",
        });

        if (!value) return;

        console.log("Restored token:", value);

        // TODO:
        // Restore user profile here.
      } catch (err) {
        console.error("Restore token failed:", err);
      }
    };

    restoreToken();
  }, []);

  /* ================= PUSH NOTIFICATIONS ================= */

  useEffect(() => {
    if (!user?.token) {
      resetPushNotifications();
      return;
    }

    initializePushNotifications(user.token, API_BASE);
  }, [user?.token, API_BASE]);

  /* ================= CALL SIGNAL LISTENER ================= */

  useEffect(() => {
    if (!user?._id) return;

    signalListener.connect(user._id);

    return () => {
      signalListener.disconnect();
    };
  }, [user?._id]);

  /* ================= UI ================= */

  const isGame =
    location.pathname.startsWith("/host-game") ||
    location.pathname.startsWith("/bubble");

  const hideLayout =
    isGame ||
    location.pathname.startsWith("/chat") ||
    location.pathname.startsWith("/group") ||
    location.pathname.startsWith("/director")||
  location.pathname.startsWith("/team");


  if (isGame) {
    return (
      <Suspense fallback={<GameLoader />}>
        <Routes>
          <Route path="/host-game" element={<HostGame />} />
          <Route path="/bubble/:gameId" element={<HostBubble />} />
        </Routes>
      </Suspense>
    );
  }
  return (
    <div
      className="min-h-screen w-full bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: "url('/backgd.jpg')" }}
    >
      <ToastContainer position="top-right" autoClose={3000} />

      {!hideLayout && <Navbar />}
      {!hideLayout && <BottomNav />}

      <Suspense fallback={<GameLoader />}>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route
            path="/login"
            element={user?.token ? <Navigate to="/home" replace /> : <Login />}
          />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/download" element={<DownloadPage />} />

          {/* App Routes */}
          <Route path="/home" element={<Home />} />
          <Route path="/me" element={<Me />} />
          <Route path="/deposit" element={<DepositPanel />} />
          <Route path="/withdraw" element={<Withdraw />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/profile/:profileUserId" element={<Profile />} />
          <Route path="/post" element={<PostGalleryWrapper />} />
          <Route path="/postComments/:id" element={<PostCommentsWrapper />} />
          <Route path="/coin-history" element={<CoinHistory />} />
          <Route path="/feedbacks" element={<FeedbackPages />} />
          <Route path="/newfeedback" element={<NewFeedback />} />
          <Route path="/feedback/:id" element={<FeedbackDetail />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/gemes" element={<Gemes />} />
          <Route path="/chat" element={<ChatContant />} />
          <Route path="/chat/:chatUserId" element={<ChatPage />} />
          <Route path="/group/:groupId" element={<GroupChatPage />} />
          <Route path="/share" element={<Share user={user} />} />
          <Route path="/TaskDetails" element={<TaskDetails />} />
          <Route path="/TaskDetails/:id" element={<TaskDetails />} />
          <Route path="/ShareTasks" element={<ShareTasks />} />
          <Route path="/call" element={<CallPage />} />

          {/* Public football routes */}

          {/* Public */}
          <Route path="/public" element={<PublicHome />} />
          <Route path="/tournaments/:id" element={<PublicTournament />} />

          {/* Super Admin */}
          <Route path="/footadmin" element={<FootLayout />}>
            <Route index element={<Dashboard />} />

            <Route path="staff" element={<StaffRoles />} />

            <Route path="tournaments" element={<Tournaments />} />
            <Route path="tournaments/new" element={<CreateTournament />} />

            {/* <Route path="tournaments/:id" element={<TournamentDetails />} /> */}

            <Route
              path="tournaments/:id/committee"
              element={<TournamentCommittee />}
            />

            <Route
              path="tournaments/:id/settings"
              element={<TournamentSettings />}
            />

            <Route path="teams" element={<Teams />} />
            <Route path="matches" element={<Matches />} />
            <Route path="payments" element={<Payments />} />

            <Route path="users" element={<Users />} />
            <Route path="reports" element={<Reports />} />
            <Route path="activity-logs" element={<ActivityLogs />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          {/* Tournament Director Workspace */}

          <Route element={<ProtectedDirectorRoute />}>
            <Route path="/director" element={<DirectorLayout />}>
              {/* Default director page */}
              <Route index element={<DirectorDashboardEntry />} />

              {/* General director pages */}
              <Route path="dashboard" element={<DirectorDashboard />} />
              <Route path="appointment" element={<DirectorAppointmentPage />} />
              <Route path="tournaments" element={<DirectorTournaments />} />
              <Route path="teams" element={<DirectorTeams />} />
              <Route
                path="team-registrations"
                element={<TeamRegistrationReview />}
              />

              <Route
                path="fixtures"
                element={<DirectorFixtures />}
              />
              <Route
                path="results"
                element={<DirectorComingSoon title="Results" />}
              />
              <Route
                path="/director/committee"
                element={<DirectorCommittee />}
              />

              <Route
                path="finance"
                element={<DirectorFinance />}
              />
              <Route
                path="reports"
                element={<DirectorComingSoon title="Reports" />}
              />

              {/* Tournament-specific pages */}
              <Route path="tournaments/:id" element={<TournamentOverview />} />

              <Route
                path="tournaments/:id/teams"
                element={<TournamentTeams />}
              />

              <Route
                path="tournaments/:id/matches"
                element={<MatchesManagement />}
              />

              <Route
                path="tournaments/:id/fixtures"
                element={<MatchesManagement />}
              />

              <Route
                path="tournaments/:id/results"
                element={<TournamentResults />}
              />

              <Route
                path="tournaments/:id/committee"
                element={<TournamentCommittee />}
              />

              <Route
                path="tournaments/:id/finance"
                element={<DirectorFinance />}
              />

              <Route
                path="tournaments/:id/reports"
                element={<TournamentReport />}
              />
            </Route>
          </Route>

          {/* Team Pages */}

          {/* Separate Team Portal */}
          <Route path="/team/*" element={<TeamRoutes />} />


          {/* Admin */}
          <Route path="/admin" element={<AdminRoute />}>
            <Route element={<AdminLayout />}>
              <Route index element={<Navigate to="monitor" replace />} />
              <Route path="monitor" element={<AdminMonitor />} />
              <Route path="credit-coins" element={<AdminCreditCoins />} />
              <Route path="carousel-upload" element={<CarouselUploader />} />
              <Route path="deposits" element={<AdminDeposit />} />
              <Route path="withdraw" element={<AdminWithdrawals />} />
              <Route path="adminuploadapk" element={<AdminUploadApk />} />
              <Route path="bubble" element={<AdminBubble />} />
              <Route path="feedbacks" element={<FeedbackPages />} />
              <Route path="share" element={<AdminSharePage />} />
              <Route path="share-tasks" element={<AdminTaskSharePage />} />
              <Route path="Admin-users" element={<AdminUsersPanel />} />
            </Route>
          </Route>

          {/* Other */}
          <Route path="/cards" element={<CardGrid />} />
          <Route path="/about" element={<AboutPage />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </div>
  );
}
