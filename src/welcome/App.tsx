import Logo from "~/assets/logo.png";

function App() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="max-w-md w-full space-y-8 p-8">
        <div className="text-center">
          <img
            src={Logo}
            alt="Loom Logo"
            className="mx-auto h-16 w-auto mb-4"
          />
          <h2 className="text-3xl font-bold text-gray-900">欢迎使用 Loom</h2>
          <p className="mt-2 text-sm text-gray-600">首次使用，请完成登录设置</p>
        </div>
        <div className="bg-white shadow rounded-lg p-6">
          <p className="text-gray-700">
            Loom 是一个 AI 浏览器扩展，帮助您更高效地浏览和工作。
          </p>
          <div className="mt-4">
            <button className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors">
              登录
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
