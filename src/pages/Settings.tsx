import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Save } from "lucide-react";

export default function Settings() {
  const [formData, setFormData] = useState({
    bank_id: "",
    account_no: "",
    account_name: "",
    store_name: "",
    store_address: "",
    store_phone: ""
  });

  useEffect(() => {
    fetch("/api/settings")
      .then(res => res.json())
      .then(data => {
        if (data.id) {
          setFormData({
            bank_id: data.bank_id || "",
            account_no: data.account_no || "",
            account_name: data.account_name || "",
            store_name: data.store_name || "",
            store_address: data.store_address || "",
            store_phone: data.store_phone || ""
          });
        }
      });
  }, []);

  const handleSave = async () => {
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });
      if (!res.ok) throw new Error("Could not save settings");
      toast.success("Cài đặt đã được lưu!");
    } catch (e) {
      toast.error("Lỗi lưu cài đặt");
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">Cài đặt hệ thống</h1>
        <p className="text-sm text-slate-400 mt-1">
          Thiết lập thông tin cửa hàng, tài khoản ngân hàng để in trên hoá đơn
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-[#1e293b] p-6 rounded-xl border border-slate-800 space-y-4">
          <h2 className="text-lg font-semibold text-white mb-2">Thông tin cửa hàng</h2>
          
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-400">Tên cửa hàng</label>
            <input 
              type="text" 
              className="w-full bg-slate-900 border border-slate-700 text-slate-200 rounded p-2 focus:border-indigo-500 outline-none"
              value={formData.store_name}
              onChange={e => setFormData({...formData, store_name: e.target.value})}
              placeholder="Ví dụ: Tạp Hóa Cô 5"
            />
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-400">Số điện thoại</label>
            <input 
              type="text" 
              className="w-full bg-slate-900 border border-slate-700 text-slate-200 rounded p-2 focus:border-indigo-500 outline-none"
              value={formData.store_phone}
              onChange={e => setFormData({...formData, store_phone: e.target.value})}
              placeholder="0912..."
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-400">Địa chỉ</label>
            <textarea 
              className="w-full bg-slate-900 border border-slate-700 text-slate-200 rounded p-2 focus:border-indigo-500 outline-none"
              value={formData.store_address}
              onChange={e => setFormData({...formData, store_address: e.target.value})}
              rows={3}
            />
          </div>
        </div>

        <div className="bg-[#1e293b] p-6 rounded-xl border border-slate-800 space-y-4">
          <h2 className="text-lg font-semibold text-white mb-2">Tài khoản Ngân hàng (VietQR)</h2>
          
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-400">Mã ngân hàng (BIN hoặc tên viết tắt)</label>
            <input 
              type="text" 
              className="w-full bg-slate-900 border border-slate-700 text-slate-200 rounded p-2 focus:border-indigo-500 outline-none"
              value={formData.bank_id}
              onChange={e => setFormData({...formData, bank_id: e.target.value})}
              placeholder="Ví dụ: MB, VCB, TCB,..."
            />
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-400">Số tài khoản</label>
            <input 
              type="text" 
              className="w-full bg-slate-900 border border-slate-700 text-slate-200 rounded p-2 focus:border-indigo-500 outline-none"
              value={formData.account_no}
              onChange={e => setFormData({...formData, account_no: e.target.value})}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-400">Tên chủ tài khoản</label>
            <input 
              type="text" 
              className="w-full bg-slate-900 border border-slate-700 text-slate-200 rounded p-2 focus:border-indigo-500 outline-none"
              value={formData.account_name}
              onChange={e => setFormData({...formData, account_name: e.target.value})}
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-4">
        <button 
          onClick={handleSave} 
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 px-6 rounded-lg flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          Lưu cài đặt
        </button>
      </div>

    </div>
  );
}
