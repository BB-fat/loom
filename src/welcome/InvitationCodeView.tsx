import { useEffect, useRef, useState } from "react";
import { Card, Form, Input, Typography, message, Spin } from "antd";
import type { OTPRef } from "antd/es/input/OTP";
import { invokeEdgeFunction } from "../lib/supabase";
import uuidv4 from "@/lib/uuid";

type InvitationFormValues = {
  invitationCode?: string;
};

interface ActivateCodeResponse {
  success: boolean;
  message: string;
}

async function activateInvitationCode(code: string): Promise<void> {
  const { data, error } = await invokeEdgeFunction<ActivateCodeResponse>(
    "activate-invitation-code",
    {
      body: { code, request_id: uuidv4() },
    },
  );

  if (error || !data?.success) {
    throw new Error(data?.message || "激活失败");
  }
}

export default function InvitationCodeView() {
  const [form] = Form.useForm<InvitationFormValues>();
  const [isActivating, setIsActivating] = useState<boolean>(false);
  const otpRef = useRef<OTPRef | null>(null);

  useEffect(() => {
    // 自动聚焦到输入框
    otpRef.current?.focus();
  }, []);

  const handleSubmit = async (values: InvitationFormValues) => {
    try {
      const { invitationCode } = values;
      if (!invitationCode || invitationCode.length !== 6) return;

      setIsActivating(true);
      await activateInvitationCode(invitationCode);
      message.success("账户激活成功！");
    } catch (error) {
      console.error("[loom] activate invitation code failed:", error);
      message.error(error instanceof Error ? error.message : "激活失败");
      form.resetFields();
      otpRef.current?.focus();
    } finally {
      setIsActivating(false);
    }
  };

  return (
    <Card variant="outlined" className="shadow-sm">
      <Typography.Title level={4} style={{ marginTop: 0 }}>
        账户待激活
      </Typography.Title>
      <Typography.Paragraph type="secondary" style={{ marginBottom: 24 }}>
        您的账户需要激活后才能使用。请输入 6 位邀请码以激活您的账户。
      </Typography.Paragraph>
      <Spin spinning={isActivating} tip="正在激活...">
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          requiredMark={false}
        >
          <Form.Item
            label="邀请码"
            name="invitationCode"
            rules={[
              { required: true, message: "请输入邀请码" },
              { len: 6, message: "邀请码必须是6位" },
            ]}
          >
            <Input.OTP
              length={6}
              size="large"
              ref={otpRef}
              disabled={isActivating}
              onChange={(value) => {
                if (value?.length === 6) {
                  form.submit();
                }
              }}
            />
          </Form.Item>

          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            如需获取邀请码，请联系管理员或通过官方渠道申请。
          </Typography.Text>
        </Form>
      </Spin>
    </Card>
  );
}
