/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from "react-router-dom";
import { LayoutDashboard, ShoppingCart, Package, Users, Settings } from "lucide-react";
import Dashboard from "./pages/Dashboard";
import POS from "./pages/POS";
import Products from "./pages/Products";
import Customers from "./pages/Customers";
import SettingsPage from "./pages/Settings";
import { Toaster } from "./components/ui/sonner";

function NavLink({ to, icon: Icon, children }: { to: string, icon: any, children: React.ReactNode }) {
  const location = useLocation();
  const isActive = location.pathname === to;
  return (
    <Link 
      to={to} 
      className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
        isActive 
          ? "bg-indigo-600/20 text-indigo-400 font-medium" 
          : "text-slate-400 hover:bg-slate-800"
      }`}
    >
      <Icon className={`w-4 h-4 ${isActive ? "text-indigo-400" : "text-slate-400"}`} />
      <span className="text-sm">{children}</span>
    </Link>
  );
}

function AppLayout() {
  return (
    <div className="flex h-screen w-full bg-[#0f172a] text-[#f8fafc] font-sans tracking-tight overflow-hidden">
      <aside className="w-52 bg-[#1e293b] border-r border-slate-800 flex flex-col shrink-0">
        <div className="p-6 flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded flex items-center justify-center font-bold text-white">
            <Package className="w-5 h-5" />
          </div>
          <span className="font-bold text-lg tracking-tight uppercase">SalesPro</span>
        </div>
        
        <nav className="flex-1 px-4 py-2 space-y-1 overflow-y-auto">
          <NavLink to="/" icon={LayoutDashboard}>Tổng quan</NavLink>
          <NavLink to="/pos" icon={ShoppingCart}>Bán hàng (POS)</NavLink>
          <NavLink to="/products" icon={Package}>Kho & Sản phẩm</NavLink>
          <NavLink to="/customers" icon={Users}>Khách hàng</NavLink>
        </nav>
        
        <div className="p-4 border-t border-slate-800">
          <Link to="/settings" className="flex items-center gap-3 px-3 py-2 w-full rounded-lg hover:bg-slate-800 transition-colors text-slate-400 hover:text-slate-200 text-sm mb-2">
            <Settings className="w-4 h-4" />
            <span>Cài đặt hệ thống</span>
          </Link>
          <div className="mt-4 bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-lg flex flex-col">
            <span className="text-[10px] uppercase text-emerald-400 font-bold tracking-widest">Trạng thái</span>
            <span className="text-xs text-emerald-200">● Offline (Local SQLite)</span>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto w-full h-full relative">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/pos" element={<POS />} />
          <Route path="/products" element={<Products />} />
          <Route path="/customers" element={<Customers />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </main>
      <Toaster />
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AppLayout />
    </Router>
  );
}
