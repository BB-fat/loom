import { useEffect, useMemo, useState } from "react";
import { Button, Card, Form, Input, Typography, Checkbox, message } from "antd";
import supabase from "@/lib/supabase";

type LoginFormValues = {
  email?: string;
  code?: string;
  agree?: boolean;
};

export default function LoginView() {
  const [form] = Form.useForm<LoginFormValues>();
  const [countdown, setCountdown] = useState<number>(0);

  const emailRules = useMemo(
    () => [
      { required: true, message: "请输入邮箱" },
      { type: "email" as const, message: "请输入有效的邮箱地址" },
    ],
    [],
  );

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const handleGetCode = async () => {
    try {
      await form.validateFields(["email"]);
      const email = form.getFieldValue("email");
      setCountdown(60);
      const { error } = await supabase.auth.signInWithOtp({
        email,
      });
      if (error) throw error;
      message.success("验证码已发送到邮箱，请注意查收");
    } catch (error) {
      console.error(`get verification code failed:`, error);
      message.error("验证码发送失败，请稍后重试");
    }
  };

  const handleSubmit = async (values: LoginFormValues) => {
    try {
      const { email, code } = values;
      if (!email || !code) return;
      const { error } = await supabase.auth.verifyOtp({
        email,
        token: code,
        type: "email",
      });
      if (error) throw error;
      message.success("登录成功");
    } catch (error) {
      console.error("verify otp failed:", error);
      message.error("验证码校验失败，请重试");
    }
  };

  return (
    <Card variant="outlined" className="shadow-sm">
      <Typography.Title level={4} style={{ marginTop: 0 }}>
        邮箱验证码登录
      </Typography.Title>
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        requiredMark={false}
      >
        <Form.Item label="邮箱" name="email" rules={emailRules}>
          <Input size="large" placeholder="请输入邮箱" type="email" />
        </Form.Item>

        <Form.Item label="验证码" required>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <Form.Item
              name="code"
              noStyle
              rules={[{ required: true, message: "请输入验证码" }]}
            >
              <Input.OTP length={6} size="large" />
            </Form.Item>
            <Form.Item shouldUpdate noStyle>
              {() => (
                <Button
                  size="large"
                  onClick={handleGetCode}
                  disabled={countdown > 0}
                >
                  {countdown > 0 ? `${countdown}s` : "获取验证码"}
                </Button>
              )}
            </Form.Item>
          </div>
        </Form.Item>

        <Form.Item
          name="agree"
          valuePropName="checked"
          rules={[
            {
              validator: async (_, value) => {
                if (value) return Promise.resolve();
                return Promise.reject(new Error("请勾选并同意相关条款"));
              },
            },
          ]}
        >
          <Checkbox>我已阅读并同意《用户协议》和《隐私政策》</Checkbox>
        </Form.Item>

        <Form.Item>
          <Button type="primary" htmlType="submit" size="large" block>
            登录
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
}
