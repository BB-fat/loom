import { useEffect, useRef, useState } from "react";
import useWXTStorage from "@/hooks/use-wxt-storage";
import {
  LLMAPIConfig,
  llmApiConfig,
  llmModel,
  promptTemplate,
  disabledSites,
  loomAgentEnabled,
} from "@/lib/storage";
import {
  Alert,
  Button,
  Card,
  Form,
  Input,
  Space,
  Typography,
  Switch,
  Popconfirm,
} from "antd";
import { validateTemplateContent } from "@/lib/prompt/templete";
import isEqual from "react-fast-compare";
import { Subject } from "rxjs";
import { debounceTime, distinctUntilChanged } from "rxjs/operators";
import "./App.css";
import supabase from "@/lib/supabase";
import { useSession } from "@/hooks/auth";

function App() {
  const session = useSession();
  const [storedApiConfig, setStoredApiConfig] = useWXTStorage(llmApiConfig, {
    apiKey: "",
    baseUrl: "",
  } as LLMAPIConfig);
  const [storedModel, setStoredModel] = useWXTStorage(llmModel, "");

  const [storedTemplate, setStoredTemplate] = useWXTStorage(promptTemplate);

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

  type FormValues = {
    baseUrl?: string;
    apiKey?: string;
    model?: string;
  };

  const [form] = Form.useForm();
  const userTouchedRef = useRef(false);
  const saveSubjectRef = useRef<Subject<FormValues> | null>(null);
  if (!saveSubjectRef.current) {
    saveSubjectRef.current = new Subject<FormValues>();
  }

  useEffect(() => {
    if (userTouchedRef.current) return;
    form.setFieldsValue({
      baseUrl: storedApiConfig?.baseUrl ?? "",
      apiKey: storedApiConfig?.apiKey ?? "",
      model: storedModel ?? "",
    });
  }, [form, storedApiConfig, storedModel]);

  useEffect(() => {
    const subscription = saveSubjectRef
      .current!.pipe(
        debounceTime(400),
        distinctUntilChanged((a, b) => isEqual(a, b)),
      )
      .subscribe((allValues) => {
        const nextApi = {
          apiKey: (allValues.apiKey ?? "").trim(),
          baseUrl: (allValues.baseUrl ?? "").trim(),
        } as LLMAPIConfig;
        const nextModel = (allValues.model ?? "").trim();
        setStoredApiConfig(nextApi);
        setStoredModel(nextModel);
      });

    return () => subscription.unsubscribe();
  }, [setStoredApiConfig, setStoredModel]);

  // ===== Template Editor =====
  type TemplateFormValues = {
    content?: string;
    partials?: Array<{ name?: string; content?: string }>;
  };

  const [tplForm] = Form.useForm<TemplateFormValues>();
  const tplUserTouchedRef = useRef(false);
  const tplSaveSubjectRef = useRef<Subject<TemplateFormValues> | null>(null);
  if (!tplSaveSubjectRef.current) {
    tplSaveSubjectRef.current = new Subject<TemplateFormValues>();
  }
  const [tplError, setTplError] = useState<string | null>(null);

  useEffect(() => {
    if (tplUserTouchedRef.current) return;
    const entries = Object.entries(storedTemplate?.partials || {});
    tplForm.setFieldsValue({
      content: storedTemplate?.content ?? "",
      partials: entries.map(([name, content]) => ({ name, content })),
    });
  }, [tplForm, storedTemplate]);

  useEffect(() => {
    const sub = tplSaveSubjectRef
      .current!.pipe(
        debounceTime(400),
        distinctUntilChanged((a, b) => isEqual(a, b)),
      )
      .subscribe((values) => {
        const content = (values.content ?? "").trim();
        const partialsArr = values.partials ?? [];
        const partials: Record<string, string> = {};
        for (const item of partialsArr) {
          const key = (item.name ?? "").trim();
          if (!key) continue;
          partials[key] = (item.content ?? "").toString();
        }

        const { valid, error } = validateTemplateContent(content, partials);
        if (!valid) {
          setTplError(error ?? "模板无效");
          return;
        }
        setTplError(null);
        setStoredTemplate({ content, partials });
      });

    return () => sub.unsubscribe();
  }, [setStoredTemplate]);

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

      <Card title="Loom 模型设置" style={{ maxWidth: 420, border: "none" }}>
        <Form
          form={form}
          layout="vertical"
          onValuesChange={(_, allValues) => {
            userTouchedRef.current = true;
            saveSubjectRef.current?.next(allValues as FormValues);
          }}
          autoComplete="off"
        >
          <Form.Item
            label="Base URL"
            name="baseUrl"
            rules={[{ required: true, message: "请输入 Base URL" }]}
          >
            <Input placeholder="https://api.openai.com/v1" />
          </Form.Item>

          <Form.Item
            label="API Key"
            name="apiKey"
            rules={[{ required: true, message: "请输入 API Key" }]}
          >
            <Input.Password placeholder="sk-..." />
          </Form.Item>

          <Form.Item
            label="Model"
            name="model"
            rules={[{ required: true, message: "请输入模型名称" }]}
          >
            <Input placeholder="gpt-4o-mini / doubao / deepseek" />
          </Form.Item>
        </Form>
      </Card>

      <Card title="提示模板设置" style={{ maxWidth: 420, border: "none" }}>
        <Space direction="vertical" style={{ width: "100%" }} size="small">
          <Typography.Text type="secondary">
            使用 Liquid 语法；可在下方管理自定义分部模板（partials）。
          </Typography.Text>
          {tplError ? (
            <Alert type="error" showIcon message={tplError} />
          ) : (
            <Alert type="success" showIcon message="模板有效" />
          )}
        </Space>
        <Form
          form={tplForm}
          layout="vertical"
          onValuesChange={(_, allValues) => {
            tplUserTouchedRef.current = true;
            tplSaveSubjectRef.current?.next(allValues as TemplateFormValues);
          }}
          autoComplete="off"
          style={{ marginTop: 12 }}
        >
          <Form.Item
            label={
              <Space
                align="center"
                style={{ width: "100%", justifyContent: "space-between" }}
              >
                <Typography.Text>主模板内容</Typography.Text>
                <Button
                  size="small"
                  onClick={() => {
                    const defaultValue = promptTemplate.fallback;
                    tplUserTouchedRef.current = false;
                    tplSaveSubjectRef.current?.next(
                      defaultValue as TemplateFormValues,
                    );
                    promptTemplate.removeValue();
                  }}
                >
                  恢复默认模板
                </Button>
              </Space>
            }
            name="content"
            rules={[{ required: true, message: "请输入模板内容" }]}
          >
            <Input.TextArea rows={8} placeholder="模板内容（Liquid）" />
          </Form.Item>

          <Form.List name="partials">
            {(fields, { add, remove }) => (
              <>
                <Space align="center" style={{ marginBottom: 8 }}>
                  <Typography.Text strong>分部模板（partials）</Typography.Text>
                  <Button size="small" onClick={() => add()}>
                    新增 partial
                  </Button>
                </Space>
                {fields.map((field) => (
                  <Space
                    key={field.key}
                    direction="vertical"
                    style={{ width: "100%", marginBottom: 8 }}
                  >
                    <Space.Compact style={{ width: "100%" }}>
                      <Form.Item
                        name={[field.name, "name"]}
                        rules={[{ required: true, message: "请输入名称" }]}
                        style={{ flex: 1 }}
                      >
                        <Input placeholder="partial 名称，例如 principles" />
                      </Form.Item>
                      <Button danger onClick={() => remove(field.name)}>
                        删除
                      </Button>
                    </Space.Compact>
                    <Form.Item name={[field.name, "content"]}>
                      <Input.TextArea rows={3} placeholder="partial 内容" />
                    </Form.Item>
                  </Space>
                ))}
              </>
            )}
          </Form.List>
        </Form>
      </Card>
    </div>
  );
}

export default App;
