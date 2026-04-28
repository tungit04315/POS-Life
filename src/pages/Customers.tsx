import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Search, Plus, CreditCard } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

export default function Customers() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({ name: "", phone: "", address: "" });

  const fetchCustomers = async () => {
    try {
      const res = await fetch("/api/customers");
      const data = await res.json();
      setCustomers(data);
    } catch (e) {
      toast.error("Không thể tải KH");
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleSave = async () => {
    if (!formData.name) return toast.error("Vui lòng nhập tên khách hàng");
    try {
      const res = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type" : "application/json" },
        body: JSON.stringify(formData)
      });
      if (!res.ok) throw new Error("Lỗi");
      toast.success("Đã thêm khách hàng");
      setIsDialogOpen(false);
      setFormData({ name: "", phone: "", address: "" });
      fetchCustomers();
    } catch(e) {
      toast.error("Không thể thêm khách hàng");
    }
  };

  const formatCurrency = (amount: number) => 
    new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount);

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight text-white">Khách hàng</h1>
        
        <Button 
          onClick={() => {
            setFormData({ name: "", phone: "", address: "" });
            setIsDialogOpen(true);
          }}
          className="bg-indigo-600 hover:bg-indigo-700 text-white border-0 shadow-lg shadow-indigo-900/20"
        >
          <Plus className="w-4 h-4 mr-2" /> Thêm khách hàng
        </Button>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="sm:max-w-[425px] bg-[#1e293b] text-slate-200 border-slate-700">
            <DialogHeader>
              <DialogTitle className="text-white">Thêm khách hàng mới</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right text-slate-400">Tên KH</Label>
                <Input className="col-span-3 bg-slate-900 border-slate-700 text-slate-200" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Nguyễn Văn A..." />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right text-slate-400">SĐT</Label>
                <Input className="col-span-3 bg-slate-900 border-slate-700 text-slate-200" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} placeholder="090..." />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right text-slate-400">Địa chỉ</Label>
                <Input className="col-span-3 bg-slate-900 border-slate-700 text-slate-200" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleSave} className="bg-indigo-600 text-white hover:bg-indigo-700">Lưu thay đổi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="bg-slate-800/40 border-slate-700 shadow-none overflow-hidden rounded-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#1e293b] border-b border-slate-700 text-slate-400">
              <tr>
                <th className="px-6 py-4 font-medium">Tên Khách Hàng</th>
                <th className="px-6 py-4 font-medium">Số điện thoại</th>
                <th className="px-6 py-4 font-medium">Địa chỉ</th>
                <th className="px-6 py-4 font-medium text-right flex items-center justify-end gap-1">
                  Công Nợ <CreditCard className="w-4 h-4 text-rose-400" />
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {customers.map(c => (
                <tr key={c.id} className="hover:bg-slate-800/60 transition-colors">
                  <td className="px-6 py-4 font-medium text-slate-200">{c.name}</td>
                  <td className="px-6 py-4 text-slate-400 font-mono text-xs">{c.phone}</td>
                  <td className="px-6 py-4 text-slate-400">{c.address}</td>
                  <td className="px-6 py-4 text-right font-medium">
                    <span className={c.debt > 0 ? "text-rose-400" : "text-emerald-400"}>
                      {formatCurrency(c.debt)}
                    </span>
                  </td>
                </tr>
              ))}
              {customers.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-slate-500">
                    Chưa có khách hàng
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
