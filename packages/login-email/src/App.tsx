import './App.css'
import Background from './assets/bg.svg'
import Logo from './assets/logo.svg'

function App() {

  return (
    <div
      className='w-[705px] h-[920px] relative px-[53px] py-[28px] flex flex-col'
      style={{
        backgroundImage: `url(${Background})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}
    >
      <h1>登录验证码</h1>
      <span>您好！您正在尝试登录Loom AI。请使用以下6位验证码完成身份验证：</span>

      <div className='flex flex-col items-center justify-center w-[105%] h-30 bg-white self-center rounded-3xl my-[35px] text-[64px] font-bold'>
        {"{{ .Token }}"}
      </div>

      <span>此验证码<strong>10分钟</strong>内有效，请勿转发或泄露给他人。<strong>首次登录将自动注册账号。</strong></span>
      <span>如非本人操作，请立即忽略本邮件并检查账户安全。</span>

      <span className='mt-6'>为保障您的账户安全：</span>
      <span className='ml-4'>• 切勿通过邮件或电话向他人提供验证码</span>
      <span className='ml-4'>• 定期更新浏览器插件至最新版本</span>

      <span className='mt-6'>忘记如何使用？</span>
      <button className='intro-button mt-4' onClick={() => {
        window.open('https://ecnm69st746d.feishu.cn/wiki/AdZawd7NQi0lbSkz9QUcuqPCnzb?from=from_copylink', '_blank')
      }}>快速入门 Loom AI</button>

      <Footer className="absolute bottom-[28px] left-[53px] right-[53px]" />

      <img src={Logo} alt="Loom Logo" className='absolute top-0 right-0 z-10' />
    </div>
  )
}


function Footer({ className }: { className?: string }) {
  return <div className={`flex flex-col ${className}`}>
    <span>© 2025 Loom AI Browser Extension. 保留所有权利</span>
    <span>此为系统自动发送邮件，请勿直接回复</span>
  </div>
}

export default App
