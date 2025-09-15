import { useEffect, useState } from "react";
import useWXTStorage from "@/hooks/use-wxt-storage";
import { disabledSites, loomAgentEnabled } from "@/lib/storage";
import { Button, Card, Space, Typography, Switch, Popconfirm } from "antd";
import "./App.css";
import supabase from "@/lib/supabase";
import { useSession } from "@/hooks/auth";

function App() {
  const session = useSession();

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
    <div style={{ width: "100%" }}>
      <Card title="账户" style={{ maxWidth: 420, border: "none" }}>
        <Space direction="vertical" style={{ width: "100%" }} size="small">
          <Space
            align="center"
            style={{ width: "100%", justifyContent: "space-between" }}
          >
            <Typography.Text type="secondary">
              {session?.user?.email || "未登录"}
            </Typography.Text>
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
                <Button danger>退出登录</Button>
              </Popconfirm>
            ) : (
              <Button
                type="primary"
                onClick={async () => {
                  const url = browser.runtime.getURL("/welcome.html");
                  await browser.tabs.create({ url });
                }}
              >
                打开欢迎页
              </Button>
            )}
          </Space>
        </Space>
      </Card>

      <Card title="全局设置" style={{ maxWidth: 420, border: "none" }}>
        <Space direction="vertical" style={{ width: "100%" }} size="small">
          <Space
            align="center"
            style={{ width: "100%", justifyContent: "space-between" }}
          >
            <Typography.Text>启用建议</Typography.Text>
            <Switch
              checked={Boolean(globalEnabled)}
              onChange={(checked) => setGlobalEnabled(checked)}
            />
          </Space>
        </Space>
      </Card>

      <Card title="当前网站设置" style={{ maxWidth: 420, border: "none" }}>
        <Space direction="vertical" style={{ width: "100%" }} size="small">
          <Typography.Text type="secondary">
            {currentHost
              ? `当前站点：${currentHost}`
              : "无法获取当前站点（系统页面或无效 URL）"}
          </Typography.Text>
          <Space
            align="center"
            style={{ width: "100%", justifyContent: "space-between" }}
          >
            <Typography.Text>在此网站启用建议</Typography.Text>
            <Switch
              checked={!disabledForCurrent}
              disabled={!currentHost}
              onChange={(checked) => {
                if (currentHost) {
                  const currentList = disabledList || [];
                  if (!checked) {
                    // 添加到黑名单
                    if (!currentList.includes(currentHost)) {
                      setDisabledList([...currentList, currentHost]);
                    }
                  } else {
                    // 从黑名单移除
                    setDisabledList(
                      currentList.filter((host) => host !== currentHost),
                    );
                  }
                }
              }}
            />
          </Space>
        </Space>
      </Card>
    </div>
  );
}

export default App;
