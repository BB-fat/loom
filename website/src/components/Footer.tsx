export default function Footer() {
  return (
    <footer className="border-t border-white/10 py-8 px-4">
      <div className="max-w-3xl mx-auto flex flex-col items-center gap-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 w-full">
          <div className="flex items-center gap-2">
            <img src="/icon-48.png" alt="Loom" className="w-5 h-5 rounded-md opacity-60" />
            <span className="text-slate-500 text-sm">
              © 2025 Loom. 保留所有权利。
            </span>
          </div>
          <div className="flex items-center gap-4 text-sm text-slate-600">
            <a href="#" className="hover:text-slate-400 transition-colors duration-200">
              隐私政策
            </a>
            <span className="text-slate-700">|</span>
            <a href="#" className="hover:text-slate-400 transition-colors duration-200">
              服务条款
            </a>
          </div>
        </div>
        <a
          href="https://beian.miit.gov.cn/#/Integrated/index"
          target="_blank"
          rel="noopener noreferrer"
          className="text-slate-600 text-sm hover:text-slate-400 transition-colors duration-200"
        >
          浙ICP备2026009289号
        </a>
      </div>
    </footer>
  )
}
