import { useEffect, useRef } from "react";
import useWXTStorage from "@/hooks/use-wxt-storage";
import { LLMAPIConfig, llmApiConfig, llmModel } from "@/lib/storage";
import { Card, Form, Input } from "antd";
import isEqual from "react-fast-compare";
import { Subject } from "rxjs";
import { debounceTime, distinctUntilChanged } from "rxjs/operators";
import "./App.css";

function App() {
  const [storedApiConfig, setStoredApiConfig] = useWXTStorage(llmApiConfig, {
    apiKey: "",
    baseUrl: "",
  } as LLMAPIConfig);
  const [storedModel, setStoredModel] = useWXTStorage(llmModel, "");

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

  return (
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
  );
}

export default App;
