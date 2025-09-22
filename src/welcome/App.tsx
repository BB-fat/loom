import Logo from "~/assets/logo.png";
import LoginView from "./LoginView";
import { useSession } from "@/hooks/auth";
import ThemeProvider from "@/lib/theme";

function App() {
  const session = useSession();
  const isLoggedIn = !!session;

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
            <p className="mt-2 text-sm text-gray-600">
              {isLoggedIn ? "您已成功登录" : "首次使用，请先登录"}
            </p>
          </div>
          {!isLoggedIn && <LoginView />}
        </div>
      </div>
    </ThemeProvider>
  );
}

export default App;
