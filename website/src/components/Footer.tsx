export default function Footer() {
  return (
    <footer className="border-t border-white/10 py-8 px-4">
      <div className="max-w-3xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <img src="/icon-48.png" alt="Loom" className="w-5 h-5 rounded-md opacity-60" />
          <span className="text-slate-500 text-sm">
            © 2025 Loom. All rights reserved.
          </span>
        </div>
        <div className="flex items-center gap-4 text-sm text-slate-600">
          <a href="#" className="hover:text-slate-400 transition-colors duration-200">
            Privacy Policy
          </a>
          <span className="text-slate-700">|</span>
          <a href="#" className="hover:text-slate-400 transition-colors duration-200">
            Terms of Service
          </a>
        </div>
      </div>
    </footer>
  )
}
