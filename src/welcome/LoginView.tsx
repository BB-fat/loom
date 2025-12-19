import { useEffect, useMemo, useRef, useState } from "react";
import { Card, Form, Input, Typography, message } from "antd";
import { Button } from "@/components";
import supabase from "@/lib/supabase";
import type { OTPRef } from "antd/es/input/OTP";

type LoginFormValues = {
  email?: string;
  code?: string;
  agree?: boolean;
};

export default function LoginView() {
  const [form] = Form.useForm<LoginFormValues>();
  const [countdown, setCountdown] = useState<number>(0);
  const [codeSent, setCodeSent] = useState<boolean>(false);
  const otpRef = useRef<OTPRef | null>(null);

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

  useEffect(() => {
    if (codeSent) {
      otpRef.current?.focus();
    }
  }, [codeSent]);

  const handleGetCode = async () => {
    try {
      await form.validateFields(["email"]);
      const email = form.getFieldValue("email");

      setCodeSent(true);
      setCountdown(60);

      const { error } = await supabase.auth.signInWithOtp({
        email,
      });

      if (error) throw error;
      message.success("验证码已发送到邮箱，请注意查收");
    } catch (error) {
      setCodeSent(false);
      setCountdown(0);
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

        {!codeSent && (
          <Form.Item>
            <Button
              size="default"
              onClick={handleGetCode}
              disabled={countdown > 0}
            >
              获取验证码
            </Button>
          </Form.Item>
        )}

        {codeSent && (
          <Form.Item label="验证码" required>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <Form.Item
                name="code"
                noStyle
                rules={[{ required: true, message: "请输入验证码" }]}
              >
                <Input.OTP
                  length={6}
                  size="large"
                  ref={otpRef}
                  onChange={(value) => {
                    if (value?.length === 6) {
                      form.submit();
                    }
                  }}
                />
              </Form.Item>
              <Form.Item shouldUpdate noStyle>
                {() => (
                  <Button
                    size="default"
                    onClick={handleGetCode}
                    disabled={countdown > 0}
                  >
                    {countdown > 0 ? `${countdown}s` : "获取验证码"}
                  </Button>
                )}
              </Form.Item>
            </div>
          </Form.Item>
        )}

        <Form.Item>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            登录即表示您已阅读并同意我们的{" "}
            <Typography.Link
              href="https://ecnm69st746d.feishu.cn/wiki/Syf4w4yS1iHhatk9VijcTei5nmc?from=from_copylink"
              target="_blank"
              style={{ fontSize: 12 }}
            >
              隐私政策
            </Typography.Link>
          </Typography.Text>
        </Form.Item>
      </Form>
    </Card>
  );
}
