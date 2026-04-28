import { useState, useEffect } from "react";
import { format } from "date-fns";
import { vi } from "date-fns/locale";
import { Package, Users, Banknote, CreditCard, ArrowUpRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalCustomers: 0,
    todayRevenue: 0,
    totalDebt: 0
  });

  useEffect(() => {
    fetch("/api/dashboard")
      .then(res => res.json())
      .then(data => setStats(data))
      .catch(console.error);
  }, []);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount);
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Tổng quan</h1>
          <p className="text-sm text-slate-400 mt-1">
            Hôm nay: {format(new Date(), "EEEE, dd 'tháng' MM yyyy", { locale: vi })}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-slate-800/40 border border-slate-700 shadow-none">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-400">Doanh thu hôm nay</CardTitle>
            <Banknote className="h-4 w-4 text-emerald-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{formatCurrency(stats.todayRevenue)}</div>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
              <ArrowUpRight className="h-3 w-3 text-emerald-400" />
              <span>Chốt ca tự động</span>
            </p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/40 border border-slate-700 shadow-none">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-400">Tổng sản phẩm</CardTitle>
            <Package className="h-4 w-4 text-indigo-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{stats.totalProducts}</div>
            <p className="text-xs text-slate-500 mt-1">Trong kho</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/40 border border-slate-700 shadow-none">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-400">Tổng khách hàng</CardTitle>
            <Users className="h-4 w-4 text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{stats.totalCustomers}</div>
            <p className="text-xs text-slate-500 mt-1">Đã giao dịch</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800/40 border border-slate-700 shadow-none">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-400">Khách nợ (Công nợ)</CardTitle>
            <CreditCard className="h-4 w-4 text-rose-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{formatCurrency(stats.totalDebt)}</div>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
              <span>Cần thu hồi</span>
            </p>
          </CardContent>
        </Card>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
        <div className="bg-slate-800/40 rounded-xl p-6 border border-slate-700 min-h-[300px] flex items-center justify-center">
            <p className="text-slate-500 text-sm">Biểu đồ doanh thu tuần (MVP)</p>
        </div>
        <div className="bg-slate-800/40 rounded-xl p-6 border border-slate-700 min-h-[300px] flex items-center justify-center">
            <p className="text-slate-500 text-sm">Top SP bán chạy (MVP)</p>
        </div>
      </div>
    </div>
  );
}
