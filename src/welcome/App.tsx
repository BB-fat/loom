import Logo from "~/assets/logo.png";
import LoginView from "./LoginView";
import InvitationCodeView from "./InvitationCodeView";
import { useSession, useUserProfile } from "@/hooks/auth";
import ThemeProvider from "@/lib/theme";

function App() {
  const session = useSession();
  const isLoggedIn = !!session;

  const userProfile = useUserProfile();
  const isLoadingProfile = isLoggedIn && userProfile === null;
  const isPending = userProfile?.status === "pending";
  const isActive = userProfile?.status === "active";

  const getStatusMessage = () => {
    if (!isLoggedIn) return "首次使用，请先登录";
    if (isLoadingProfile) return "加载中...";
    if (isPending) return "账户待激活";
    if (isActive) return "您已成功登录";
    return "您已成功登录";
  };

  return (
    <ThemeProvider>
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full space-y-8 p-8">
          <div className="text-center">
            <img
              src={Logo}
              alt="Loom Logo"
              className="mx-auto h-28 w-auto mb-4"
            />
            <h2 className="text-3xl font-bold text-gray-900">欢迎使用 Loom</h2>
            <p className="mt-2 text-sm text-gray-600">{getStatusMessage()}</p>
          </div>
          {!isLoggedIn && <LoginView />}
          {isLoadingProfile && (
            <div className="flex justify-center items-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          )}
          {isLoggedIn && isPending && <InvitationCodeView />}
        </div>
      </div>
    </ThemeProvider>
  );
}

export default App;
