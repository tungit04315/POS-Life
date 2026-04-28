import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Search, Plus, Minus, Trash2, Printer, CheckCircle2, ShoppingCart } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";

interface Product {
  id: number;
  code: string;
  name: string;
  sell_price: number;
  stock: number;
  unit: string;
}

interface CartItem extends Product {
  cart_quantity: number;
}

export default function POS() {
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);
  
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState("");
  const [discountStr, setDiscountStr] = useState("0");

  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [payments, setPayments] = useState<{id: number, method: string, amountStr: string}[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [printData, setPrintData] = useState<any>(null);

  useEffect(() => {
    fetch("/api/products").then(res => res.json()).then(data => setProducts(data)).catch(e => toast.error("Không thể tải SP"));
    fetch("/api/customers").then(res => res.json()).then(data => setCustomers(data)).catch(e => console.error(e));
    fetch("/api/settings").then(res => res.json()).then(data => setSettings(data)).catch(e => console.error(e));
  }, []);

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        if (existing.cart_quantity >= product.stock) {
          toast.warning(`Không đủ tồn kho. Tồn: ${product.stock}`);
          return prev;
        }
        return prev.map(item => item.id === product.id ? { ...item, cart_quantity: item.cart_quantity + 1 } : item);
      }
      return [...prev, { ...product, cart_quantity: 1 }];
    });
  };

  const updateQuantity = (id: number, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQ = item.cart_quantity + delta;
        if (newQ > item.stock) {
          toast.warning(`Chỉ còn ${item.stock} ${item.unit} trong kho`);
          return item;
        }
        return newQ > 0 ? { ...item, cart_quantity: newQ } : item;
      }
      return item;
    }));
  };

  const clearCart = () => {
    if (confirm("Huỷ giỏ hàng hiện tại?")) {
      setCart([]);
      setDiscountStr("0");
    }
  };

  const openCheckout = () => {
    if (cart.length === 0) return toast.error("Giỏ hàng trống!");
    setPayments([{ id: Date.now(), method: "Tiền mặt", amountStr: finalTotal.toString() }]);
    setIsCheckoutOpen(true);
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return toast.error("Giỏ hàng trống!");
    
    const paid = payments.reduce((sum, p) => sum + (Number(p.amountStr) || 0), 0);
    const selectedCustomer = customers.find(c => c.id === Number(selectedCustomerId));

    try {
      const orderPayload = {
        customer_id: selectedCustomer ? selectedCustomer.id : null,
        total_amount: subTotal,
        discount: discount,
        amount_paid: paid,
        payment_methods: payments.map(p => ({ method: p.method, amount: Number(p.amountStr) || 0 })),
        items: cart.map(i => ({ product_id: i.id, name: i.name, quantity: i.cart_quantity, price: i.sell_price }))
      };

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderPayload)
      });
      if (!res.ok) throw new Error("Lỗi thanh toán");
      toast.success("Thanh toán thành công!");
      
      // Setup Print Data
      setPrintData({
         orderId: Math.floor(Math.random() * 1000000), // Random ID for display since backend might not return it immediately
         date: new Date(),
         customer: selectedCustomer,
         items: [...cart],
         subTotal,
         discount,
         finalTotal,
         paid,
         change,
         payment_methods: orderPayload.payment_methods
      });

      setCart([]);
      setDiscountStr("0");
      setIsCheckoutOpen(false);
      setSelectedCustomerId("");
      // refresh products for stock
      fetch("/api/products").then(r=>r.json()).then(setProducts);
    } catch(e) {
      toast.error("Thanh toán thất bại");
    }
  };

  const updatePaymentRow = (id: number, field: string, value: string) => {
    setPayments(prev => prev.map(p => p.id === id ? { ...p, [field]: value } : p));
  };

  const addPaymentRow = () => {
    const paidSoFar = payments.reduce((sum, p) => sum + (Number(p.amountStr) || 0), 0);
    const diff = finalTotal - paidSoFar;
    setPayments([...payments, { id: Date.now(), method: "Chuyển khoản", amountStr: diff > 0 ? diff.toString() : "0" }]);
  };

  const removePaymentRow = (id: number) => {
    setPayments(prev => prev.filter(p => p.id !== id));
  };

  const formatCurrency = (amount: number) => 
    new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount);

  const subTotal = cart.reduce((acc, item) => acc + (item.sell_price * item.cart_quantity), 0);
  const discount = Number(discountStr) || 0;
  const finalTotal = subTotal - discount;
  
  const totalPaid = payments.reduce((sum, p) => sum + (Number(p.amountStr) || 0), 0);
  const change = totalPaid - finalTotal;

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    p.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full animate-in fade-in duration-500">
      {/* HEADER */}
      <header className="h-16 border-b border-slate-800 flex items-center justify-between px-6 shrink-0">
        <div className="flex items-center bg-slate-800/50 rounded-lg px-4 py-2 w-96 border border-slate-700 focus-within:border-indigo-500 transition-colors">
          <Search className="w-4 h-4 text-slate-500 mr-2" />
          <input 
            type="text" 
            placeholder="Tìm mã sản phẩm, tên hàng (F1)..." 
            className="bg-transparent border-none text-sm w-full outline-none text-slate-300"
            value={search}
            onChange={e => setSearch(e.target.value)}
            autoFocus
          />
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-xs text-slate-400">Nhân viên thu ngân</p>
            <p className="text-sm font-semibold text-slate-200">Tung To</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center font-bold text-slate-400">T</div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Products Grid */}
        <div className="flex-1 p-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 overflow-y-auto content-start">
          {filteredProducts.map(p => (
            <div 
              key={p.id} 
              onClick={() => p.stock > 0 && addToCart(p)}
              className={`bg-slate-800/40 border border-slate-700 rounded-xl p-3 flex flex-col transition-all cursor-pointer ${
                p.stock > 0 
                ? "hover:border-indigo-500" 
                : "opacity-60 cursor-not-allowed"
              }`}
            >
              <div className="w-full aspect-square bg-slate-900 rounded-lg mb-3 flex items-center justify-center text-slate-700 text-6xl font-black opacity-50 uppercase">{p.name.charAt(0)}</div>
              <p className="text-sm font-medium text-slate-200 line-clamp-2" title={p.name}>{p.name}</p>
              <p className="text-indigo-400 font-bold mt-1">{formatCurrency(p.sell_price)}</p>
              <div className="flex justify-between items-end mt-auto pt-2">
                 <p className="text-[10px] text-slate-500 font-mono">{p.code}</p>
                 <p className="text-[10px] text-slate-500">Tồn kho: {p.stock}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Cart Sidebar */}
        <aside className="w-[360px] bg-[#1e293b] border-l border-slate-800 flex flex-col shrink-0 shadow-2xl">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <span className="font-bold flex items-center gap-2 text-slate-200"><ShoppingCart className="w-4 h-4" /> Đơn hàng hiện tại</span>
            <Button variant="ghost" size="sm" onClick={clearCart} className="text-slate-400 hover:text-white hover:bg-slate-800 h-6 px-2 text-xs">
              <Trash2 className="w-3 h-3 mr-1" /> Xoá 
            </Button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {cart.length === 0 ? (
               <div className="h-full flex flex-col items-center justify-center text-slate-600 gap-4">
                 <ShoppingCart className="w-12 h-12 opacity-20" />
                 <p className="text-sm">Chưa có sản phẩm nào</p>
               </div>
            ) : cart.map(item => (
              <div key={item.id} className="flex justify-between items-start group">
                <div className="flex-1 pr-2">
                  <div className="flex items-start justify-between">
                     <p className="text-xs font-medium text-slate-200">{item.name}</p>
                     <button onClick={() => setCart(c => c.filter(i => i.id !== item.id))} className="text-slate-600 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity">
                       <Trash2 className="w-3 h-3" />
                     </button>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <p className="text-[10px] text-slate-500">{formatCurrency(item.sell_price)} x </p>
                    <div className="flex items-center gap-1 bg-slate-900 rounded border border-slate-700">
                      <button onClick={() => updateQuantity(item.id, -1)} className="p-0.5 hover:text-white text-slate-400"><Minus className="w-2.5 h-2.5"/></button>
                      <span className="text-[11px] font-medium w-4 text-center text-slate-200">{item.cart_quantity}</span>
                      <button onClick={() => updateQuantity(item.id, 1)} className="p-0.5 hover:text-white text-slate-400"><Plus className="w-2.5 h-2.5"/></button>
                    </div>
                  </div>
                </div>
                <p className="text-xs font-bold text-slate-200">{formatCurrency(item.sell_price * item.cart_quantity)}</p>
              </div>
            ))}
          </div>

          {/* BILL SUMMARY */}
          <div className="p-4 bg-slate-900 border-t border-slate-800 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Tạm tính ({cart.length} SP)</span>
              <span className="text-slate-200">{formatCurrency(subTotal)}</span>
            </div>
            <div className="flex justify-between text-sm items-center">
              <span className="text-slate-400">Giảm giá</span>
              <input 
                type="number" 
                value={discountStr} 
                onChange={e => setDiscountStr(e.target.value)}
                className="bg-transparent border-b border-slate-700 w-20 text-right px-1 text-rose-400 outline-none focus:border-rose-500" 
              />
            </div>
            <div className="flex justify-between items-center py-2 border-t border-slate-800 mt-2">
              <span className="font-bold text-slate-200">Tổng tiền</span>
              <span className="text-xl font-bold text-indigo-400">{formatCurrency(finalTotal)}</span>
            </div>
            <div className="space-y-2 pt-2">
              <div className="flex justify-between items-center text-xs text-slate-400 border-t border-slate-800 pt-3 mb-2">
                <span>Nhấn Thanh toán để chọn PT thanh toán</span>
              </div>
            </div>
            <button onClick={openCheckout} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-indigo-900/20 active:scale-[0.98] transition-all uppercase tracking-wider text-sm mt-3 flex items-center justify-center gap-2 border border-indigo-500">
              <CheckCircle2 className="w-4 h-4" /> Thanh toán (F12)
            </button>
          </div>
        </aside>
      </div>

      <Dialog open={isCheckoutOpen} onOpenChange={setIsCheckoutOpen}>
        <DialogContent className="sm:max-w-[500px] bg-[#1e293b] text-slate-200 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white text-xl">Thanh toán đơn hàng</DialogTitle>
          </DialogHeader>
          <div className="grid gap-6 py-4">
            <div className="flex justify-between items-center p-4 bg-slate-800 rounded-xl">
              <span className="text-slate-400">Khách phải trả</span>
              <span className="text-3xl font-black text-indigo-400">{formatCurrency(finalTotal)}</span>
            </div>

            <div className="space-y-3">
              <h4 className="font-semibold text-slate-200 text-sm">Khách hàng</h4>
              <select 
                className="w-full bg-slate-900 border border-slate-700 text-slate-200 rounded-lg p-2.5 outline-none focus:border-indigo-500"
                value={selectedCustomerId}
                onChange={e => setSelectedCustomerId(e.target.value)}
              >
                <option value="">-- Khách lẻ --</option>
                {customers.map(c => (
                  <option key={c.id} value={c.id}>{c.name} - {c.phone}</option>
                ))}
              </select>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h4 className="font-semibold text-slate-200 text-sm">Phương thức thanh toán</h4>
                <Button variant="ghost" size="sm" onClick={addPaymentRow} className="text-indigo-400 hover:text-indigo-300 hover:bg-indigo-950/30 h-7 text-xs">
                  <Plus className="w-3 h-3 mr-1" /> Chia thanh toán
                </Button>
              </div>
              
              <div className="space-y-2">
                {payments.map((p, idx) => (
                  <div key={p.id} className="flex gap-2 items-center">
                    <select 
                      className="bg-slate-900 border border-slate-700 text-slate-200 text-sm rounded-lg p-2.5 w-1/3 outline-none focus:border-indigo-500"
                      value={p.method}
                      onChange={e => updatePaymentRow(p.id, "method", e.target.value)}
                    >
                      <option value="Tiền mặt">Tiền mặt</option>
                      <option value="Chuyển khoản">Chuyển khoản</option>
                      <option value="Thẻ tín dụng">Thẻ</option>
                      <option value="Ví điện tử">Ví ĐT</option>
                    </select>
                    <div className="relative flex-1">
                      <input 
                        type="number"
                        className="bg-slate-900 border border-slate-700 text-slate-200 text-sm rounded-lg p-2.5 w-full pr-8 text-right outline-none focus:border-indigo-500 font-bold"
                        value={p.amountStr}
                        onChange={e => updatePaymentRow(p.id, "amountStr", e.target.value)}
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 font-medium">đ</span>
                    </div>
                    {payments.length > 1 && (
                      <Button variant="ghost" size="icon" onClick={() => removePaymentRow(p.id)} className="h-10 w-10 text-rose-400 hover:text-rose-300 hover:bg-rose-950/30 shrink-0">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
              
              {/* QR Code Section */}
              {payments.some(p => p.method === "Chuyển khoản") && settings?.bank_id && settings?.account_no && (
                <div className="mt-4 p-4 bg-slate-800 rounded-xl flex items-center justify-center gap-6">
                  <div className="bg-white p-2 rounded-lg">
                     <img 
                       src={`https://img.vietqr.io/image/${settings.bank_id}-${settings.account_no}-compact2.png?amount=${
                         payments.filter(p => p.method === "Chuyển khoản").reduce((sum, p) => sum + (Number(p.amountStr) || 0), 0)
                       }&addInfo=${encodeURIComponent(`TT Don Hang ${Math.floor(Math.random() * 1000)}`)}&accountName=${encodeURIComponent(settings.account_name || '')}`}
                       alt="VietQR"
                       className="w-32 h-32 object-contain"
                     />
                  </div>
                  <div className="flex-1 space-y-1">
                    <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">Quét mã thanh toán</p>
                    <p className="font-bold text-slate-200">{settings.bank_id}</p>
                    <p className="font-mono text-indigo-400">{settings.account_no}</p>
                    <p className="text-sm font-semibold">{settings.account_name}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-between items-center pt-4 border-t border-slate-800">
               <span className="text-slate-400">{change < 0 ? 'Còn thiếu (Nợ)' : 'Tiền thừa'}</span>
               <span className={`${change < 0 ? 'text-rose-400' : 'text-emerald-400'} font-bold text-xl`}>{formatCurrency(Math.abs(change))}</span>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleCheckout} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold h-12 text-lg">
              XÁC NHẬN THANH TOÁN
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* INVOICE PRINT DIALOG */}
      <Dialog open={!!printData} onOpenChange={(open) => !open && setPrintData(null)}>
        <DialogContent className="sm:max-w-[400px] bg-white text-slate-900 border-none print:shadow-none print:p-0">
          <DialogHeader className="print:hidden">
            <DialogTitle>In Hoá Đơn</DialogTitle>
          </DialogHeader>

          {printData && (
            <div className="bg-white p-4" id="printable-invoice">
               <div className="text-center mb-4">
                 <h2 className="text-xl font-bold uppercase">{settings?.store_name || "CỬA HÀNG"}</h2>
                 <p className="text-sm">{settings?.store_address}</p>
                 <p className="text-sm">SĐT: {settings?.store_phone}</p>
                 <hr className="my-2 border-dashed border-slate-400" />
                 <h3 className="text-lg font-bold">HOÁ ĐƠN THANH TOÁN</h3>
                 <p className="text-xs text-slate-500">Mã HĐ: #{printData.orderId}</p>
                 <p className="text-xs text-slate-500">{printData.date.toLocaleString('vi-VN')}</p>
               </div>

               {printData.customer && (
                 <div className="mb-4 text-sm border-b border-dashed border-slate-400 pb-2">
                    <p>Khách hàng: <strong>{printData.customer.name}</strong></p>
                    <p>SĐT: {printData.customer.phone}</p>
                 </div>
               )}

               <table className="w-full text-sm mb-4">
                 <thead>
                   <tr className="border-b border-dashed border-slate-400">
                     <th className="text-left py-1">Tên món</th>
                     <th className="text-center py-1">SL</th>
                     <th className="text-right py-1">T.Tiền</th>
                   </tr>
                 </thead>
                 <tbody>
                   {printData.items.map((item: any, i: number) => (
                     <tr key={i}>
                       <td className="py-1">
                          <p className="font-medium">{item.name}</p>
                          <p className="text-xs text-slate-500">{formatCurrency(item.sell_price)}</p>
                       </td>
                       <td className="text-center py-1">{item.cart_quantity}</td>
                       <td className="text-right py-1">{formatCurrency(item.sell_price * item.cart_quantity)}</td>
                     </tr>
                   ))}
                 </tbody>
               </table>

               <div className="space-y-1 text-sm border-t border-dashed border-slate-400 pt-2 mb-4">
                 <div className="flex justify-between"><span>Tổng cộng:</span><span>{formatCurrency(printData.subTotal)}</span></div>
                 {printData.discount > 0 && <div className="flex justify-between"><span>Giảm giá:</span><span>- {formatCurrency(printData.discount)}</span></div>}
                 <div className="flex justify-between font-bold text-lg pt-1"><span>KHÁCH PHẢI TRẢ:</span><span>{formatCurrency(printData.finalTotal)}</span></div>
               </div>

               <div className="space-y-1 text-xs border-t border-dashed border-slate-400 pt-2">
                 <div className="flex justify-between"><span>Khách đã trả:</span><span>{formatCurrency(printData.paid)}</span></div>
                 <div className="flex justify-between"><span>Tiền thừa/Nợ:</span><span>{formatCurrency(printData.change)}</span></div>
               </div>

               <div className="mt-4 pt-4 text-center border-t border-dashed border-slate-400 text-xs">
                 <p className="mb-1"><strong>Hình thức TT:</strong> {printData.payment_methods?.map((m:any) => m.method).join(", ")}</p>
                 <p>Cảm ơn quý khách và hẹn gặp lại!</p>
               </div>
            </div>
          )}

          <DialogFooter className="print:hidden">
            <Button variant="outline" onClick={() => setPrintData(null)}>Đóng</Button>
            <Button onClick={() => window.print()} className="bg-indigo-600 hover:bg-indigo-700 text-white">
               <Printer className="w-4 h-4 mr-2" /> In Hoá Đơn
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* GLOBAL PRINT STYLES */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-invoice, #printable-invoice * {
            visibility: visible;
          }
          #printable-invoice {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 0;
          }
        }
      `}} />
    </div>
  );
}
