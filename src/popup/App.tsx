import { useEffect, useState } from "react";
import useWXTStorage from "@/hooks/use-wxt-storage";
import { disabledSites, loomAgentEnabled } from "@/lib/storage";
import { Button, Switch, Popconfirm } from "antd";
import Logo from "@/assets/logo.png";
import "./App.css";
import supabase from "@/lib/supabase";
import { useSession } from "@/hooks/auth";

function App() {
  const session = useSession();
  const isLoggedIn = !!session;

  // 全局开关
  const [globalEnabled, setGlobalEnabled] = useWXTStorage(
    loomAgentEnabled,
    true as boolean,
  );

  // 当前站点禁用设置
  const [disabledList, setDisabledList] = useWXTStorage(
    disabledSites,
    [] as string[],
  );
  const [currentHost, setCurrentHost] = useState<string>("");

  // 已接受建议计数
  const acceptCount = 123;

  useEffect(() => {
    // 读取当前活动标签页 hostname
    (async () => {
      try {
        const tabs = await browser.tabs.query({
          active: true,
          currentWindow: true,
        });
        const tab = tabs?.[0];
        const url = tab?.url ?? "";
        const host = new URL(url).hostname;
        setCurrentHost(host || "");
      } catch {
        setCurrentHost("");
      }
    })();
  }, []);

  const disabledForCurrent = currentHost
    ? (disabledList?.includes(currentHost) ?? false)
    : false;

  return (
    <div className="min-h-screen flex flex-col gap-4 p-5 pb-24 text-slate-900 text-xs">
      <div className="w-full flex items-center font-extrabold text-sm text-white justify-between">
        <img
          src={Logo}
          alt="Loom AI助手"
          className="w-10 h-10 rounded-lg mr-2"
        />
        Loom AI补全助手
      </div>

      <div className="rounded-full border border-slate-900/5 bg-white/70 backdrop-blur-md shadow-lg px-3 py-1.5 flex items-center justify-between">
        <div className="flex flex-col">
          <span className="font-bold">{session?.user?.email || "请登录"}</span>
          {isLoggedIn && (
            <span className="text-[10px] text-slate-500">
              已接受建议：{acceptCount}次
            </span>
          )}
        </div>

        {session ? (
          <Popconfirm
            title="确认退出登录？"
            okText="确定"
            cancelText="取消"
            onConfirm={async () => {
              try {
                await supabase.auth.signOut();
              } catch (error) {
                console.error("Sign out failed", error);
              }
            }}
          >
            <Button
              danger
              style={{
                borderRadius: "9999px",
                height: "20px",
                padding: "0 6px",
                fontSize: "10px",
              }}
            >
              退出登录
            </Button>
          </Popconfirm>
        ) : (
          <Button
            className="shadow-md !text-white !border-0 !bg-[linear-gradient(135deg,_#7c3aed_0%,_#6d28d9_50%,_#4f46e5_100%)] hover:!opacity-95"
            style={{
              borderRadius: "9999px",
              height: "20px",
              padding: "0 6px",
              fontSize: "10px",
            }}
            onClick={async () => {
              const url = browser.runtime.getURL("/welcome.html");
              await browser.tabs.create({ url });
            }}
          >
            登录
          </Button>
        )}
      </div>

      <div className="rounded-3xl border border-slate-900/5 bg-white/70 backdrop-blur-md shadow-lg px-3 py-3">
        <div className="flex items-center justify-between gap-3">
          <span className="font-bold">启用插件</span>
          <Switch
            checked={Boolean(globalEnabled)}
            onChange={(checked) => setGlobalEnabled(checked)}
            style={
              globalEnabled
                ? {
                    background:
                      "linear-gradient(135deg, #7c3aed 0%, #6d28d9 50%, #4f46e5 100%)",
                  }
                : {}
            }
          />
        </div>
        <div className="h-px bg-slate-900/5 my-2" />
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-col">
            <span className="font-bold">当前网站启用</span>
            <span className="text-[10px] text-slate-500">
              {currentHost || "www.example.com"}
            </span>
          </div>
          <Switch
            checked={!disabledForCurrent}
            disabled={!currentHost}
            onChange={(checked) => {
              if (currentHost) {
                const currentList = disabledList || [];
                if (!checked) {
                  if (!currentList.includes(currentHost)) {
                    setDisabledList([...currentList, currentHost]);
                  }
                } else {
                  setDisabledList(
                    currentList.filter((host) => host !== currentHost),
                  );
                }
              }
            }}
            style={
              !disabledForCurrent
                ? {
                    background:
                      "linear-gradient(135deg, #7c3aed 0%, #6d28d9 50%, #4f46e5 100%)",
                  }
                : {}
            }
          />
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 w-full px-5 pb-5 pt-4 flex items-center justify-between gap-3 bg-gradient-to-b from-transparent via-white/80 to-white">
        <Button
          className="h-9 px-4 text-xs shadow-md !text-white !border-0 !bg-[linear-gradient(135deg,_#7c3aed_0%,_#6d28d9_50%,_#4f46e5_100%)] hover:!opacity-95"
          style={{ borderRadius: "9999px" }}
          onClick={async () => {
            const url = browser.runtime.getURL("/welcome.html");
            await browser.tabs.create({ url });
          }}
        >
          欢迎页
        </Button>
        <Button
          className="rounded-full h-9 px-4 text-xs"
          type="text"
          onClick={async () => {
            await browser.tabs.create({ url: "https://github.com" });
          }}
        >
          问题、建议反馈
        </Button>
      </div>
    </div>
  );
}

export default App;
