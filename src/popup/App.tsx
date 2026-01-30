import { useEffect, useState } from "react";
import useWXTStorage from "@/hooks/use-wxt-storage";
import {
  disabledSites,
  loomAgentEnabled,
  devModeEnabled,
  flexbarSuggestionEnabled,
  flexbarOnlyMode,
} from "@/lib/storage";
import { Popconfirm } from "antd";
import { Switch, Button, Popover } from "@/components";
import Logo from "@/assets/logo.png";
import "./App.css";
import supabase from "@/lib/supabase";
import { useSession, useUserProfile } from "@/hooks/auth";
import ThemeProvider from "@/lib/theme";
import { UserIdentity } from "./UserIdentity";
import { sendMessage, FlexbarStatus } from "@/lib/message";
import "./dev-mode-keyboard";

function App() {
  const session = useSession();
  const isLoggedIn = !!session;

  // 全局开关
  const [globalEnabled, setGlobalEnabled] = useWXTStorage(
    loomAgentEnabled,
    true,
  );

  // 当前站点禁用设置
  const [disabledList, setDisabledList] = useWXTStorage(disabledSites, []);
  const [currentHost, setCurrentHost] = useState<string>("");

  // 已接受建议计数
  const [acceptCount, setAcceptCount] = useState<number | null>(null);

  // Developer mode state
  const [devMode] = useWXTStorage(devModeEnabled, false);

  // Flexbar integration state
  const [flexbarSuggestionToggle, setFlexbarSuggestionToggle] = useWXTStorage(
    flexbarSuggestionEnabled,
    true,
  );
  const [flexbarOnly, setFlexbarOnly] = useWXTStorage(flexbarOnlyMode, false);
  const [flexbarStatus, setFlexbarStatus] = useState<FlexbarStatus>({
    connected: false,
    suggestionEnabled: true,
  });

  // Tutorial button hover state
  const [isTutorialHovered, setIsTutorialHovered] = useState(false);

  const userProfile = useUserProfile();

  // Fetch Flexbar status periodically
  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const status = await sendMessage("getFlexbarStatus", undefined);
        setFlexbarStatus(status);
      } catch (error) {
        console.error("Failed to get Flexbar status:", error);
      }
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 2000);
    return () => clearInterval(interval);
  }, []);

  // Reset flexbarOnly when FlexBar suggestion is disabled
  useEffect(() => {
    if (!flexbarSuggestionToggle) {
      setFlexbarOnly(false);
    }
  }, [flexbarSuggestionToggle, setFlexbarOnly]);

  useEffect(() => {
    if (isLoggedIn) {
      supabase
        .from("suggestions")
        .select("*")
        .eq("user_id", session?.user?.id)
        .eq("status", "accepted")
        .then(({ data }) => {
          setAcceptCount(data?.length ?? 0);
        });
    } else {
      setAcceptCount(null);
    }
  }, [session?.user?.id, isLoggedIn]);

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
    <ThemeProvider>
      <div className="min-h-screen flex flex-col px-3 py-2 text-slate-900 text-xs">
        <div className="flex flex-col justify-between flex-1">
          {/* 顶部区域（所有上方组件） */}
          <div>
            <div className="w-full flex items-center font-extrabold text-sm text-white justify-between">
              <img
                src={Logo}
                alt="Loom AI助手"
                className="w-14 h-14 rounded-lg mr-2"
              />
              <span className="font-bold text-base mr-1">Loom AI 补全助手</span>
            </div>

            <div className="h-[48px] rounded-full border border-slate-900/5 bg-white/70 backdrop-blur-md pl-4 pr-3 py-1.5 flex items-center justify-between mt-2">
              <div className="flex flex-col">
                <span className="font-bold">
                  {session?.user?.email || "请登录"}
                </span>
                {isLoggedIn && acceptCount !== null && (
                  <span className="text-[8px] text-slate-500 mt-[-1.5px]">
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
                  <Button variant="danger" size="small">
                    退出登录
                  </Button>
                </Popconfirm>
              ) : (
                <Button
                  variant="primary"
                  size="small"
                  onClick={async () => {
                    const url = browser.runtime.getURL("/welcome.html");
                    await browser.tabs.create({ url });
                  }}
                >
                  登录
                </Button>
              )}
            </div>

            <div className="rounded-3xl border border-slate-900/5 bg-white/70 backdrop-blur-md p-3 mt-2">
              <div className="flex items-center justify-between gap-3 h-6">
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
              <div className="flex items-center justify-between gap-3 h-6">
                <div className="flex flex-col">
                  <span className="font-bold">当前网站启用</span>
                  <span className="text-[8px] text-slate-500 mt-[-1.5px]">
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

              {isLoggedIn && <UserIdentity userProfile={userProfile} />}
            </div>

            <div className="text-[8px] text-slate-500 leading-relaxed ml-3 mt-2">
              <div>
                内测期间，为优化体验，我们只会统计您使用本功能的时间和次数
              </div>
              <div>不会存储您的任何隐私数据</div>
            </div>

            {/* 版本号 */}
            <div className="text-[8px] text-slate-400 ml-3 mt-1">
              版本 {browser.runtime.getManifest().version}
            </div>

            {/* Developer Mode: Case Viewer Button */}
            {devMode && (
              <div className="rounded-3xl border border-blue-900/20 bg-blue-50/70 backdrop-blur-md pl-4 pr-3 py-3 mt-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex flex-col">
                    <span className="font-bold text-blue-900">开发者工具</span>
                  </div>
                  <Button
                    variant="primary"
                    size="small"
                    onClick={async () => {
                      await sendMessage("openCaseViewer", undefined);
                    }}
                  >
                    案例查看器
                  </Button>
                </div>
              </div>
            )}

            {/* Flexbar Integration - Only show when connected */}
            {flexbarStatus.connected && (
              <div className="rounded-3xl border border-slate-900/5 bg-white/70 backdrop-blur-md p-3 mt-2">
                <div className="flex items-center justify-between gap-3 h-6">
                  <div className="flex flex-col">
                    <span className="font-bold">FlexBar</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={Boolean(flexbarSuggestionToggle)}
                      onChange={(checked) =>
                        setFlexbarSuggestionToggle(checked)
                      }
                      style={
                        flexbarSuggestionToggle
                          ? {
                              background:
                                "linear-gradient(135deg, #7c3aed 0%, #6d28d9 50%, #4f46e5 100%)",
                            }
                          : {}
                      }
                    />
                  </div>
                </div>
                {/* FlexBar Only Mode - Only show when FlexBar suggestion is enabled */}
                {flexbarSuggestionToggle && (
                  <>
                    <div className="h-px bg-slate-900/5 my-2" />
                    <div className="flex items-center justify-between gap-3 h-6">
                      <div className="flex flex-col">
                        <span className="font-bold">仅在 FlexBar 上显示</span>
                        <span className="text-[8px] text-slate-500 mt-[-1.5px]">
                          启用后，建议仅在 FlexBar 上显示
                        </span>
                      </div>
                      <Switch
                        checked={Boolean(flexbarOnly)}
                        onChange={(checked) => setFlexbarOnly(checked)}
                        style={
                          flexbarOnly
                            ? {
                                background:
                                  "linear-gradient(135deg, #7c3aed 0%, #6d28d9 50%, #4f46e5 100%)",
                              }
                            : {}
                        }
                      />
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* 底部按钮区域 */}
          <div className="w-full flex items-center justify-between gap-3 pt-3 mt-4">
            {isLoggedIn ? (
              <Popover
                content={
                  <div className="text-[11px] text-slate-700 leading-relaxed py-0.5">
                    <div>在你输入内容时 Loom将根据上下文进行预测</div>
                    <div>
                      并将预测内容显示为
                      <span className="text-slate-400">灰色文本</span>或
                      <span className="text-[#7c3aed] font-bold">气泡</span>
                    </div>
                    <div className="mt-1">
                      此时 按下
                      <span className="font-bold text-slate-900">Tab</span>键
                      接受预测；按下
                      <span className="font-bold text-slate-900">Esc</span>键
                      拒绝预测
                    </div>
                  </div>
                }
                placement="top"
                overlayClassName="!px-4 !py-3 !rounded-2xl !bg-white !shadow-2xl !border-slate-50"
              >
                <Button
                  variant="primary"
                  className="min-w-[92px]"
                  onMouseEnter={() => setIsTutorialHovered(true)}
                  onMouseLeave={() => setIsTutorialHovered(false)}
                  onClick={async () => {
                    await browser.tabs.create({
                      url: "https://ecnm69st746d.feishu.cn/wiki/AdZawd7NQi0lbSkz9QUcuqPCnzb?from=from_copylink",
                    });
                  }}
                >
                  {isTutorialHovered ? "教程文档" : "如何使用"}
                </Button>
              </Popover>
            ) : (
              <div />
            )}
            <Button
              variant="secondary"
              style={{ background: "rgba(255,255,255,0.5)" }}
              onClick={async () => {
                await browser.tabs.create({
                  url: "https://ecnm69st746d.feishu.cn/share/base/form/shrcnv1uju5Gw96aVIaMeeUyXHb",
                });
              }}
            >
              问题、建议反馈
            </Button>
          </div>
        </div>
      </div>
    </ThemeProvider>
  );
}

export default App;
