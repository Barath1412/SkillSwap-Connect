import React from 'react';

export default function Footer({ setView }) {
  return (
    <footer className="bg-gray-900 text-gray-300 pt-16 pb-12 border-t border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 mb-12">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-xl">S</span>
              </div>
              <span className="text-2xl font-extrabold text-white tracking-tight">
                SkillSwap <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">Connect</span>
              </span>
            </div>
            <p className="text-gray-400 text-sm leading-relaxed max-w-sm">
              The modern marketplace for freelancing and direct skill exchange. Connect with top talent, trade skills, and build collaborative success.
            </p>
          </div>

          {/* Column 1: Marketplace */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Marketplace</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button onClick={() => setView?.('home')} className="hover:text-white transition-colors">
                  Browse Services
                </button>
              </li>
              <li>
                <button onClick={() => setView?.('barter')} className="hover:text-white transition-colors">
                  Skill Barter
                </button>
              </li>
              <li>
                <button onClick={() => setView?.('new')} className="hover:text-white transition-colors">
                  Post a Project
                </button>
              </li>
            </ul>
          </div>

          {/* Column 2: Account */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Account</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button onClick={() => setView?.('dashboard')} className="hover:text-white transition-colors">
                  Dashboard
                </button>
              </li>
              <li>
                <button onClick={() => setView?.('profile')} className="hover:text-white transition-colors">
                  Profile
                </button>
              </li>
              <li>
                <button onClick={() => setView?.('messages')} className="hover:text-white transition-colors">
                  Messages
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Platform */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">Platform</h4>
            <ul className="space-y-2.5 text-sm">
              <li className="hover:text-white transition-colors cursor-pointer">About Us</li>
              <li className="hover:text-white transition-colors cursor-pointer">Privacy Policy</li>
              <li className="hover:text-white transition-colors cursor-pointer">Terms of Service</li>
              <li className="hover:text-white transition-colors cursor-pointer">Help & Support</li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-gray-800 flex flex-col sm:flex-row items-center justify-between text-xs text-gray-500 gap-4">
          <p>© {new Date().getFullYear()} SkillSwap Connect. All rights reserved.</p>
          <p className="flex items-center gap-1">
            Built with <span className="text-red-500">♥</span> using React & Tailwind CSS
          </p>
        </div>
      </div>
    </footer>
  );
}
