import { useEffect, useRef } from "react";
import useWXTStorage from "@/hooks/use-wxt-storage";
import { LLMAPIConfig, llmApiConfig, llmModel } from "@/lib/storage";
import { Button, Card, Form, Input, Typography, message } from "antd";
import "./App.css";

function App() {
  const [storedApiConfig, setStoredApiConfig] = useWXTStorage(llmApiConfig, {
    apiKey: "",
    baseUrl: "",
  } as LLMAPIConfig);
  const [storedModel, setStoredModel] = useWXTStorage(llmModel, "");

  const [form] = Form.useForm();
  const [msg, contextHolder] = message.useMessage();
  const userTouchedRef = useRef(false);

  useEffect(() => {
    if (userTouchedRef.current) return;
    form.setFieldsValue({
      baseUrl: storedApiConfig?.baseUrl ?? "",
      apiKey: storedApiConfig?.apiKey ?? "",
      model: storedModel ?? "",
    });
  }, [form, storedApiConfig, storedModel]);

  const handleFinish = (values: {
    baseUrl: string;
    apiKey: string;
    model: string;
  }) => {
    const nextApi = {
      apiKey: values.apiKey.trim(),
      baseUrl: values.baseUrl.trim(),
    };
    const nextModel = values.model.trim();
    setStoredApiConfig(nextApi);
    setStoredModel(nextModel);
    msg.success("已保存");
  };

  return (
    <Card title="Loom 模型设置" style={{ maxWidth: 420 }}>
      {contextHolder}
      <Form
        form={form}
        layout="vertical"
        onFinish={handleFinish}
        onFieldsChange={() => {
          userTouchedRef.current = true;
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

        <Form.Item>
          <Button type="primary" htmlType="submit" block>
            保存
          </Button>
        </Form.Item>
      </Form>
      <Typography.Paragraph type="secondary" style={{ marginTop: -8 }}>
        以上配置仅保存在本地浏览器存储中。
      </Typography.Paragraph>
    </Card>
  );
}

export default App;
