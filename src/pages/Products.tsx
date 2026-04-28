import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Search, Plus, Trash2, Edit } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

interface Product {
  id: number;
  code: string;
  name: string;
  category: string;
  unit: string;
  buy_price: number;
  sell_price: number;
  stock: number;
}

export default function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  const [formData, setFormData] = useState<Partial<Product>>({
    code: "", name: "", category: "Chung", unit: "Cái", buy_price: 0, sell_price: 0, stock: 0
  });

  const fetchProducts = async () => {
    try {
      const res = await fetch("/api/products");
      const data = await res.json();
      setProducts(data);
    } catch (e) {
      toast.error("Không thể tải sản phẩm");
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleSave = async () => {
    if (!formData.name || !formData.code) {
      toast.error("Vui lòng nhập mã và tên sản phẩm");
      return;
    }
    
    try {
      const url = formData.id ? `/api/products/${formData.id}` : "/api/products";
      const method = formData.id ? "PUT" : "POST";
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });
      
        if (!res.ok) {
          const errData = await res.json();
          if (errData.error && errData.error.includes("UNIQUE constraint failed: products.code")) {
             throw new Error("Mã sản phẩm đã tồn tại. Vui lòng sử dụng mã khác.");
          }
          throw new Error(errData.error || "Lỗi lưu sản phẩm");
        }
      
      toast.success(formData.id ? "Đã cập nhật sản phẩm" : "Đã thêm sản phẩm");
      setIsDialogOpen(false);
      fetchProducts();
      setFormData({ code: "", name: "", category: "Chung", unit: "Cái", buy_price: 0, sell_price: 0, stock: 0 });
    } catch(e: any) {
      toast.error("Lỗi: " + e.message);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Bạn có chắc chắn muốn xoá sản phẩm này?")) return;
    try {
      await fetch(`/api/products/${id}`, { method: "DELETE" });
      toast.success("Đã xoá sản phẩm");
      fetchProducts();
    } catch(e) {
      toast.error("Lỗi khi xoá");
    }
  };

  const formatCurrency = (amount: number) => 
    new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount);

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    p.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight text-white">Sản phẩm & Kho hàng</h1>
        <Button 
          onClick={() => {
            const spCodes = products
              .map(p => p.code)
              .filter(code => /^SP\d+$/i.test(code))
              .map(code => parseInt(code.replace(/^SP/i, ''), 10));
            const maxCode = spCodes.length > 0 ? Math.max(...spCodes) : 0;
            const nextCode = `SP${String(maxCode + 1).padStart(5, '0')}`;
            
            setFormData({ code: nextCode, name: "", category: "Chung", unit: "Cái", buy_price: 0, sell_price: 0, stock: 0 });
            setIsDialogOpen(true);
          }} 
          className="bg-indigo-600 hover:bg-indigo-700 text-white border-0 shadow-lg shadow-indigo-900/20"
        >
          <Plus className="w-4 h-4 mr-2" /> Thêm sản phẩm
        </Button>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="sm:max-w-[425px] bg-[#1e293b] text-slate-200 border-slate-700">
            <DialogHeader>
              <DialogTitle className="text-white">{formData.id ? "Sửa sản phẩm" : "Thêm sản phẩm mới"}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right text-slate-400">Mã hàng</Label>
                <Input className="col-span-3 bg-slate-900 border-slate-700 text-slate-200" value={formData.code} onChange={e => setFormData({...formData, code: e.target.value})} placeholder="SP001..." />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right text-slate-400">Tên hàng</Label>
                <Input className="col-span-3 bg-slate-900 border-slate-700 text-slate-200" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Bia Heineken..." />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right text-slate-400">Nhóm</Label>
                <Input className="col-span-3 bg-slate-900 border-slate-700 text-slate-200" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right text-slate-400">ĐVT</Label>
                <Input className="col-span-3 bg-slate-900 border-slate-700 text-slate-200" value={formData.unit} onChange={e => setFormData({...formData, unit: e.target.value})} />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right text-slate-400">Giá bán</Label>
                <Input type="number" className="col-span-3 bg-slate-900 border-slate-700 text-slate-200" value={formData.sell_price} onChange={e => setFormData({...formData, sell_price: Number(e.target.value)})} />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right text-slate-400">Tồn kho</Label>
                <Input type="number" className="col-span-3 bg-slate-900 border-slate-700 text-slate-200" value={formData.stock} onChange={e => setFormData({...formData, stock: Number(e.target.value)})} />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleSave} className="bg-indigo-600 text-white hover:bg-indigo-700">Lưu thay đổi</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <Input 
            placeholder="Tìm theo tên hoặc mã SP..." 
            className="pl-9 bg-slate-800/50 border-slate-700 text-slate-200 focus-visible:ring-indigo-500 shadow-none focus-within:border-indigo-500"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      <Card className="bg-slate-800/40 border-slate-700 shadow-none overflow-hidden rounded-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#1e293b] border-b border-slate-700 text-slate-400">
              <tr>
                <th className="px-6 py-4 font-medium">Mã SP</th>
                <th className="px-6 py-4 font-medium">Tên Hàng</th>
                <th className="px-6 py-4 font-medium">Nhóm</th>
                <th className="px-6 py-4 font-medium text-right">Tồn Kho</th>
                <th className="px-6 py-4 font-medium text-right">Giá Bán</th>
                <th className="px-6 py-4 font-medium text-right">ĐVT</th>
                <th className="px-6 py-4 font-medium text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {filteredProducts.map(p => (
                <tr key={p.id} className="hover:bg-slate-800/60 transition-colors">
                  <td className="px-6 py-4 font-mono text-xs text-slate-400">{p.code}</td>
                  <td className="px-6 py-4 font-medium text-slate-200">{p.name}</td>
                  <td className="px-6 py-4 text-slate-400">{p.category}</td>
                  <td className="px-6 py-4 text-right font-medium">
                    <span className={p.stock <= 5 ? "text-rose-400" : "text-emerald-400"}>{p.stock}</span>
                  </td>
                  <td className="px-6 py-4 text-right font-medium text-slate-200">{formatCurrency(p.sell_price)}</td>
                  <td className="px-6 py-4 text-right text-slate-400">{p.unit}</td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="icon" className="hover:bg-slate-700" onClick={() => { setFormData(p); setIsDialogOpen(true); }}>
                        <Edit className="w-4 h-4 text-slate-400" />
                      </Button>
                      <Button variant="ghost" size="icon" className="hover:bg-slate-700" onClick={() => handleDelete(p.id)}>
                        <Trash2 className="w-4 h-4 text-rose-400" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-slate-500">
                    Không tìm thấy sản phẩm nào.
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
