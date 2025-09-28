import React from 'react'

type AppProps = {
  token?: string
}

export default function App({ token }: AppProps) {
  return (
    <div
      style={{
        width: 705,
        height: 920,
        position: 'relative',
        padding: '28px 53px',
        display: 'flex',
        flexDirection: 'column',
        background: 'linear-gradient(135deg, rgba(79, 70, 229, 0.15) 0%, rgba(59, 130, 246, 0.18) 50%, rgba(139, 92, 246, 0.22) 100%)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        fontFamily: 'ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial',
        color: '#404040',
        borderRadius: 24,
      }}
    >
      <h1 style={{ fontWeight: 700, fontSize: 36, margin: 0, marginBottom: 8 }}>登录验证码</h1>
      <span style={{ fontSize: 16 }}>您好！您正在尝试登录Loom AI。请使用以下6位验证码完成身份验证：</span>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          width: '105%',
          background: '#ffffff',
          alignSelf: 'center',
          borderRadius: 24,
          margin: '35px 0',
          fontSize: 64,
          fontWeight: 700,
          padding: '24px 16px',
        }}
      >
        {token}
      </div>

      <span style={{ fontSize: 16, marginBottom: 8 }}>
        此验证码<strong>10分钟</strong>内有效，请勿转发或泄露给他人。<strong>首次登录将自动注册账号。</strong>
      </span>
      <span style={{ fontSize: 16, marginBottom: 12 }}>如非本人操作，请立即忽略本邮件并检查账户安全。</span>

      <span style={{ marginTop: 24 }}>为保障您的账户安全：</span>
      <span style={{ marginLeft: 16 }}>• 切勿通过邮件或电话向他人提供验证码</span>
      <span style={{ marginLeft: 16 }}>• 定期更新浏览器插件至最新版本</span>

      <span style={{ marginTop: 24 }}>忘记如何使用？</span>
      <a
        href="https://ecnm69st746d.feishu.cn/wiki/AdZawd7NQi0lbSkz9QUcuqPCnzb?from=from_copylink"
        target="_blank"
        rel="noreferrer"
        style={{
          display: 'inline-block',
          marginTop: 16,
          width: 200,
          height: 50,
          lineHeight: '50px',
          textAlign: 'center',
          color: '#ffffff',
          textDecoration: 'none',
          fontSize: 16,
          fontWeight: 600,
          borderRadius: 25,
          background: 'linear-gradient(135deg, #4F46E5 0%, #3B82F6 50%, #8B5CF6 100%)',
          boxShadow: '0px 4px 15px rgba(79, 70, 229, 0.3)'
        }}
      >
        快速入门 Loom AI
      </a>

      <div style={{ position: 'absolute', bottom: 28, left: 53, right: 53 }}>
        <span style={{ display: 'block' }}>© 2025 Loom AI Browser Extension. 保留所有权利</span>
        <span style={{ display: 'block' }}>此为系统自动发送邮件，请勿直接回复</span>
      </div>
      {/* <img
          alt="Loom Logo"
          src={"https://uaopxqczsqnalkdkzeob.supabase.co/storage/v1/object/public/Public/imgs/logo.svg"}
          style={{ position: 'absolute', top: 0, right: 0, zIndex: 10 }}
        /> */}
    </div>
  )
}
