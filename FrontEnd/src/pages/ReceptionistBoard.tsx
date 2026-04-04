import React, { useState, useEffect } from "react";
import {
  User,
  Phone,
  Plus,
  Search,
  ClipboardList,
  Loader2,
  Mail,
  Cpu,
  Image as ImageIcon,
  X,
  CheckCircle2,
  Hash,
  Calendar,
  Check,
  XCircle,
  Wrench,
  QrCode,
  Wallet,
  ArrowRight
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";

// Cấu hình axios interceptor để gửi Token nếu có
axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

interface Ticket {
  _id: string;
  ticketCode?: string;
  deviceId?: { _id: string; brand: string; model: string; deviceType: string; serialNumber?: string };
  description: string;
  issue?: string;
  price?: number;
  img: string;
  status: string;
  createdDate: string;
  customerId: { _id: string; fullName: string; phone: string; email: string };
  userId?: { _id: string; fullName: string };
}

interface CustomerSuggestion {
  _id: string;
  fullName: string;
  phone: string;
  email: string;
  address?: string;
}

interface DeviceSuggestion {
  _id: string;
  deviceType: string;
  brand: string;
  model: string;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";

// bank info
const BANK_ID = "OCB";
const ACCOUNT_NO = "CASS049204001504";
const ACCOUNT_NAME = "Nguyen Viet Nguyen";
const QR_TEMPLATE = "qr-only";

export const ReceptionistBoard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"pending" | "awaiting" | "repaired">("pending");

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [awaitingTickets, setAwaitingTickets] = useState<Ticket[]>([]);
  const [repairedTickets, setRepairedTickets] = useState<Ticket[]>([]);

  const [isLoadingTickets, setIsLoadingTickets] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // State khách hàng & thiết bị
  const [suggestions, setSuggestions] = useState<CustomerSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [deviceSuggestions, setDeviceSuggestions] = useState<DeviceSuggestion[]>([]);
  const [showDeviceSuggestions, setShowDeviceSuggestions] = useState(false);

  // State Form & Ảnh
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    customerName: "", customerPhone: "", customerEmail: "", customerAddress: "",
    deviceType: "", brand: "", model: "", description: "", deviceId: "", customerId: "",
  });

  // --- STATE THANH TOÁN ---
  const [paymentTicket, setPaymentTicket] = useState<Ticket | null>(null);
  const [isPaymentSuccess, setIsPaymentSuccess] = useState(false);

  // FETCH DATA
  const fetchTicketsData = async () => {
    try {
      setIsLoadingTickets(true);
      const [pendingRes, awaitingRes, repairedRes] = await Promise.all([
        axios.get(`${API_BASE}/tickets/pending`),
        axios.get(`${API_BASE}/tickets/awaitingQuote`),
        axios.get(`${API_BASE}/tickets/repaired`)
      ]);

      setTickets(pendingRes.data.data || pendingRes.data || []);
      setAwaitingTickets(awaitingRes.data.data || awaitingRes.data || []);
      setRepairedTickets(repairedRes.data.data || repairedRes.data || []);
    } catch (err) {
      console.error("Lỗi tải danh sách ticket:", err);
    } finally {
      setIsLoadingTickets(false);
    }
  };

  useEffect(() => {
    fetchTicketsData();
  }, []);

  // AUTO CHECK THANH TOÁN (Chỉ chạy khi mở Modal PaymentTicket)
  useEffect(() => {
    let intervalId: NodeJS.Timeout;

    if (paymentTicket && !isPaymentSuccess) {

      intervalId = setInterval(() => {
        checkPaid(paymentTicket.price || 0, `Pay${paymentTicket._id}`)
      }, 5000);
    }
    if (isPaymentSuccess) {
      completedTicket(paymentTicket?._id);
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [paymentTicket, isPaymentSuccess]);
  const completedTicket = async (ticketId: string | undefined) => {
    try {
      console.log(`Completing ticket with ID: ${ticketId}`);
      await axios.put(`${API_BASE}/tickets/${ticketId}/completed`);
      fetchTicketsData();
    } catch (err) {
      console.error(err);
    }
  }
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
      setImagePreview(URL.createObjectURL(e.target.files[0]));
    }
  };
  const removeImage = () => { setImageFile(null); setImagePreview(null); };

  // Khách hàng & Thiết bị gợi ý (Debounce logic...)
  useEffect(() => {
    if (selectedCustomerId) { setShowSuggestions(false); return; }
    const timer = setTimeout(async () => {
      if (formData.customerPhone.trim().length >= 3) {
        try {
          const res = await axios.get(`${API_BASE}/customers`, { params: { phone: formData.customerPhone } });
          setSuggestions(res.data); setShowSuggestions(res.data.length > 0);
        } catch (err) { console.error(err); }
      } else { setShowSuggestions(false); }
    }, 400);
    return () => clearTimeout(timer);
  }, [formData.customerPhone, selectedCustomerId]);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (formData.model.trim().length >= 2) {
        try {
          const res = await axios.get(`${API_BASE}/devices/search`, { params: { q: formData.model.trim() } });
          setDeviceSuggestions(res.data); setShowDeviceSuggestions(res.data.length > 0);
        } catch (err) { console.error(err); }
      } else { setShowDeviceSuggestions(false); }
    }, 400);
    return () => clearTimeout(timer);
  }, [formData.model]);

  const handleSelectCustomer = (c: CustomerSuggestion) => {
    setFormData({ ...formData, customerId: c._id, customerName: c.fullName, customerPhone: c.phone, customerEmail: c.email, customerAddress: c.address || "" });
    setSelectedCustomerId(c._id); setShowSuggestions(false);
  };
  const handleSelectDevice = (d: DeviceSuggestion) => {
    setFormData({ ...formData, deviceId: d._id, deviceType: d.deviceType, brand: d.brand, model: d.model });
    setShowDeviceSuggestions(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageFile) return alert("Vui lòng chụp ảnh tình trạng máy trước khi tạo phiếu!");
    setIsSubmitting(true); setSubmitError(null);
    try {
      const data = new FormData();
      data.append("customerName", formData.customerName); data.append("customerPhone", formData.customerPhone);
      data.append("customerEmail", formData.customerEmail); data.append("customerAddress", formData.customerAddress);
      if (selectedCustomerId) data.append("customerId", selectedCustomerId);
      data.append('deviceId', formData.deviceId); data.append("deviceType", formData.deviceType);
      data.append("brand", formData.brand); data.append("model", formData.model);
      data.append("description", formData.description); data.append("img", imageFile);

      await axios.post(`${API_BASE}/tickets`, data, { headers: { "Content-Type": "multipart/form-data" } });

      setSubmitSuccess(true);
      setFormData({ customerName: "", customerPhone: "", customerEmail: "", customerAddress: "", deviceType: "", brand: "", model: "", description: "", deviceId: "", customerId: "" });
      removeImage(); setSelectedCustomerId(null);
      fetchTicketsData(); setActiveTab("pending");
      setTimeout(() => setSubmitSuccess(false), 3000);
    } catch (err: any) {
      setSubmitError(err.response?.data?.message || "Lỗi kết nối máy chủ");
    }
    finally { setIsSubmitting(false); }
  };

  const handleAgreeQuote = async (ticketId: string) => {
    if (!confirm("Xác nhận KHÁCH ĐỒNG Ý sửa chữa?")) return;
    try {
      await axios.put(`${API_BASE}/tickets/${ticketId}/agree`);
      fetchTicketsData();
    } catch (err) {
      alert("Lỗi khi xác nhận!");
      console.error(err);
    }
  };

  const handleDenyQuote = async (ticketId: string) => {
    if (!confirm("Xác nhận KHÁCH TỪ CHỐI sửa chữa?")) return;
    try {
      await axios.put(`${API_BASE}/tickets/${ticketId}/deny`); fetchTicketsData();
    } catch (err) {
      alert("Lỗi khi từ chối!");
      console.error(err);
    }
  };

  // Xác nhận đã nhận tiền (Dành cho thu tiền mặt hoặc gọi thủ công)
  const handleCompleteTicket = async (ticketId: string) => {
    try {
      // Gọi API cập nhật trạng thái phiếu thành Completed hoặc Recived
      await axios.put(`${API_BASE}/tickets/${ticketId}`, { status: "Completed" });
      setIsPaymentSuccess(true);
      fetchTicketsData();
    } catch (error) {
      alert("Lỗi khi cập nhật trạng thái hoàn thành!");
      console.error(error);

    }
  };

  const checkPaid = async (amount: number, infor: string) => {
    if (isPaymentSuccess) return;
    try {
      const response = await fetch(
        'https://script.google.com/macros/s/AKfycbxHT2rsbazaMghhZJHZdtb1aXDnTmIBEFMN2ndH4cgKRg0JHS_dgVR8sLwJbvqaqWc9/exec',
        {
          method: 'GET',
        }
      );
      if (!response.ok) {
        throw new Error('Không thể kết nối đến server.');
      }
      const responseData = await response.json();
      const dataList = responseData.data;
      if (!dataList || dataList.length === 0) {
        console.log('Chưa có dữ liệu giao dịch nào.');
        return;
      }
      const lastPaid = dataList[dataList.length - 1];
      const paidInfor: string = lastPaid["Mô tả"];
      const paidAmount: number = lastPaid["Giá trị"];
      if (paidAmount === amount && paidInfor === infor) {
        setIsPaymentSuccess(true);
        alert('Thanh toán thành công!');
      } else {
        console.log('Giao dịch cuối cùng không khớp với yêu cầu.');
      }
    } catch (err) {
      alert(`Lỗi giao dịch: ${err}`);
      console.error('Chi tiết lỗi:', err);
    }
  };

  // Mảng dữ liệu hiển thị hiện tại dựa trên Tab
  const currentTickets = activeTab === "pending" ? tickets : activeTab === "awaiting" ? awaitingTickets : repairedTickets;

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 p-4 md:p-8 font-sans">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* CỘT TRÁI: FORM TIẾP NHẬN (Giữ nguyên) */}
        <div className="lg:col-span-5 xl:col-span-4">
          <div className="sticky top-8 bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="bg-gradient-to-br from-indigo-600 to-violet-700 p-8 text-white">
              <h2 className="text-2xl font-black uppercase tracking-tight flex items-center gap-3">
                <Plus className="bg-white/20 rounded-xl p-1.5" size={32} /> Tiếp nhận máy
              </h2>
              <p className="text-indigo-100 text-xs mt-2 font-medium uppercase tracking-widest opacity-80">Thông tin phiếu sửa chữa mới</p>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              {/* PHẦN 1: KHÁCH HÀNG */}
              <div className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest">1. Thông tin khách hàng</label>
                  {selectedCustomerId && (
                    <button type="button" onClick={() => setSelectedCustomerId(null)} className="text-[10px] text-indigo-600 font-bold hover:underline bg-indigo-50 px-2 py-1 rounded-md">Thay đổi</button>
                  )}
                </div>

                {!selectedCustomerId ? (
                  <div className="space-y-3">
                    <div className="relative">
                      <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                      <input required placeholder="Số điện thoại" className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-sm font-medium" value={formData.customerPhone} onChange={e => setFormData({ ...formData, customerPhone: e.target.value })} />
                      {showSuggestions && (
                        <div className="absolute z-50 w-full mt-2 bg-white dark:bg-slate-800 shadow-2xl rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                          {suggestions.map(s => (
                            <button key={s._id} type="button" onClick={() => handleSelectCustomer(s)} className="w-full p-4 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 text-left border-b dark:border-slate-700 last:border-0 flex items-center gap-3 transition-colors">
                              <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-sm">{s.fullName.charAt(0)}</div>
                              <div><p className="text-sm font-bold dark:text-white">{s.fullName}</p><p className="text-xs text-slate-500">{s.phone}</p></div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="relative"><User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} /><input required placeholder="Họ và tên" className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl outline-none text-sm font-medium" value={formData.customerName} onChange={e => setFormData({ ...formData, customerName: e.target.value })} /></div>
                    <div className="relative"><Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} /><input required type="email" placeholder="Email" className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl outline-none text-sm font-medium" value={formData.customerEmail} onChange={e => setFormData({ ...formData, customerEmail: e.target.value })} /></div>
                  </div>
                ) : (
                  <div className="p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-3xl border border-indigo-100 dark:border-indigo-800 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white font-black text-lg shadow-lg shadow-indigo-200">{formData.customerName.charAt(0)}</div>
                      <div><h4 className="font-bold text-sm dark:text-indigo-200">{formData.customerName}</h4><p className="text-xs text-indigo-600 font-bold tracking-tight">{formData.customerPhone}</p></div>
                    </div>
                    <CheckCircle2 className="text-indigo-500" size={20} />
                  </div>
                )}
              </div>

              {/* PHẦN 2: THIẾT BỊ & ẢNH */}
              <div className="space-y-4">
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-1">2. Thiết bị & Tình trạng</label>
                <div className="grid grid-cols-2 gap-3">
                  <div className="relative col-span-2">
                    <Cpu className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input required placeholder="Model (VD: iPhone 15 Pro)" className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl outline-none text-sm font-medium" value={formData.model} onChange={e => setFormData({ ...formData, model: e.target.value })} />
                    {showDeviceSuggestions && (
                      <div className="absolute z-50 w-full mt-2 bg-white dark:bg-slate-800 shadow-2xl rounded-2xl border border-slate-200 dark:border-slate-700 max-h-48 overflow-y-auto">
                        {deviceSuggestions.map(d => (
                          <button key={d._id} type="button" onClick={() => handleSelectDevice(d)} className="w-full p-4 hover:bg-slate-50 dark:hover:bg-slate-700/50 text-left border-b dark:border-slate-700 last:border-0 transition-colors">
                            <p className="text-sm font-bold dark:text-white">{d.brand} {d.model}</p>
                            <p className="text-[10px] text-slate-400 font-bold uppercase">{d.deviceType}</p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <input required placeholder="Loại máy" className="p-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-500" value={formData.deviceType} onChange={e => setFormData({ ...formData, deviceType: e.target.value })} />
                  <input required placeholder="Hãng" className="p-3.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-500" value={formData.brand} onChange={e => setFormData({ ...formData, brand: e.target.value })} />
                </div>

                <textarea required rows={3} placeholder="Mô tả chi tiết tình trạng lỗi của thiết bị..." className="w-full p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl outline-none text-sm font-medium resize-none focus:ring-2 focus:ring-indigo-500" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />

                <div className="relative group">
                  {imagePreview ? (
                    <div className="relative rounded-3xl overflow-hidden border-2 border-indigo-500 shadow-xl">
                      <img src={imagePreview} alt="Tình trạng máy" className="w-full h-44 object-cover" />
                      <button type="button" onClick={removeImage} className="absolute top-3 right-3 p-2 bg-red-500 text-white rounded-xl hover:scale-110 transition-transform shadow-lg">
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center w-full h-36 bg-slate-50 dark:bg-slate-800/50 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-3xl hover:border-indigo-400 hover:bg-indigo-50/30 transition-all cursor-pointer group">
                      <div className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-800 flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                        <ImageIcon className="text-indigo-500" size={24} />
                      </div>
                      <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mt-3">Chụp ảnh tình trạng máy</p>
                      <input type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
                    </label>
                  )}
                </div>
              </div>

              <button type="submit" disabled={isSubmitting} className="w-full h-12 bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4.5 rounded-2xl shadow-xl shadow-indigo-500/30 transition-all flex items-center justify-center gap-3 active:scale-[0.97] disabled:opacity-50 text-sm uppercase tracking-wider">
                {isSubmitting ? <Loader2 className="animate-spin" /> : <ClipboardList size={20} />} Xác nhận tạo phiếu
              </button>

              <AnimatePresence>
                {submitSuccess && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center justify-center gap-2 p-4 bg-emerald-50 text-emerald-600 rounded-2xl text-xs font-black border border-emerald-100 uppercase tracking-tight">
                    <CheckCircle2 size={18} /> Đã tiếp nhận máy thành công!
                  </motion.div>
                )}
                {submitError && (
                  <div className="p-4 bg-red-50 text-red-500 text-center font-black rounded-2xl text-[10px] border border-red-100 uppercase tracking-widest">
                    {submitError}
                  </div>
                )}
              </AnimatePresence>
            </form>
          </div>
        </div>

        {/* CỘT PHẢI: DANH SÁCH ĐƠN & TABS */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 px-2">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-2 h-8 bg-indigo-600 rounded-full"></div>
                <h2 className="text-4xl font-black text-slate-800 dark:text-white uppercase tracking-tighter leading-none">Danh sách phiếu</h2>
              </div>

              {/* TABS CONTROLS VỚI 3 TRẠNG THÁI */}
              <div className="flex flex-wrap items-center gap-3 ml-5">
                <button
                  onClick={() => setActiveTab("pending")}
                  className={`px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all border ${activeTab === "pending"
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-200 dark:shadow-indigo-900/50"
                    : "bg-white dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700 hover:bg-slate-50"
                    }`}
                >
                  Phiếu mới ({tickets.length})
                </button>
                <button
                  onClick={() => setActiveTab("awaiting")}
                  className={`px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all border ${activeTab === "awaiting"
                    ? "bg-amber-500 text-white border-amber-500 shadow-md shadow-amber-200 dark:shadow-amber-900/50"
                    : "bg-white dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700 hover:bg-slate-50"
                    }`}
                >
                  Chờ báo giá ({awaitingTickets.length})
                </button>
                <button
                  onClick={() => setActiveTab("repaired")}
                  className={`px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all border flex items-center gap-2 ${activeTab === "repaired"
                    ? "bg-emerald-500 text-white border-emerald-500 shadow-md shadow-emerald-200 dark:shadow-emerald-900/50"
                    : "bg-white dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700 hover:bg-slate-50"
                    }`}
                >
                  <Wallet size={14} /> Đã sửa xong ({repairedTickets.length})
                </button>
              </div>
            </div>

            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input placeholder="Tìm kiếm..." className="pl-12 pr-6 py-3.5 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl text-sm font-medium outline-none w-full md:w-80 shadow-sm focus:ring-2 focus:ring-indigo-500 transition-all" />
            </div>
          </div>

          {/* RENDER LIST TICKETS */}
          {isLoadingTickets ? (
            <div className="h-[60vh] flex items-center justify-center bg-white dark:bg-slate-900 rounded-[3.5rem] border-2 border-dashed border-slate-100 dark:border-slate-800"><Loader2 className="animate-spin text-indigo-500" size={48} /></div>
          ) : currentTickets.length === 0 ? (
            <div className="h-[60vh] flex flex-col items-center justify-center bg-white dark:bg-slate-900 rounded-[3.5rem] border border-slate-100 dark:border-slate-800">
              <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                <ClipboardList className="text-slate-300" size={40} />
              </div>
              <p className="text-slate-400 font-bold text-sm uppercase tracking-widest">Không có phiếu nào ở mục này</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {currentTickets.map((t, i) => {
                const customerName = t.customerId?.fullName || "Khách hàng";
                const customerPhone = t.customerId?.phone || "N/A";
                const ticketId = t._id.slice(-6).toUpperCase();

                // Color mapping
                const isAwaiting = activeTab === "awaiting";
                const isRepaired = activeTab === "repaired";
                const accentColor = isRepaired ? "emerald" : isAwaiting ? "amber" : "indigo";

                return (
                  <motion.div
                    key={t._id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className={`bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-xl transition-all flex flex-col overflow-hidden group border-b-4 border-b-transparent hover:border-b-${accentColor}-500`}
                  >
                    {/* Ticket Header */}
                    <div className={`px-6 py-4 bg-slate-50/50 dark:bg-slate-800/50 border-b dark:border-slate-800 flex justify-between items-center`}>
                      <div className="flex items-center gap-2">
                        <Hash className={`text-${accentColor}-500`} size={14} />
                        <span className="text-xs font-black text-slate-700 dark:text-slate-200">#{ticketId}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className={`w-1.5 h-1.5 rounded-full bg-${accentColor}-500 animate-pulse`}></span>
                        <span className={`text-[10px] font-black text-${accentColor}-600 uppercase tracking-wider`}>
                          {isRepaired ? "Sẵn sàng bàn giao" : isAwaiting ? "Chờ khách duyệt" : "Mới tiếp nhận"}
                        </span>
                      </div>
                    </div>

                    <div className="p-6 flex gap-5">
                      <div className="w-24 h-24 rounded-3xl overflow-hidden flex-shrink-0 bg-slate-100 border border-slate-100 dark:border-slate-700 shadow-inner group-hover:scale-105 transition-transform">
                        <img src={t.img} alt="Máy" className="w-full h-full object-cover" />
                      </div>

                      <div className="flex-1 min-w-0 space-y-3">
                        <div>
                          <h3 className="font-black text-slate-900 dark:text-white text-lg uppercase leading-tight truncate">
                            {t.deviceId?.brand} {t.deviceId?.model}
                          </h3>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`text-[10px] bg-${accentColor}-100 text-${accentColor}-700 px-2 py-0.5 rounded-full font-black uppercase tracking-widest`}>
                              {t.deviceId?.deviceType || "Thiết bị"}
                            </span>
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 text-slate-500">
                            <User size={12} className="text-slate-400" />
                            <span className="text-xs font-bold truncate text-slate-700 dark:text-slate-300">{customerName}</span>
                          </div>
                          <div className="flex items-center gap-2 text-slate-500">
                            <Phone size={12} className="text-slate-400" />
                            <span className="text-xs font-bold text-indigo-600">{customerPhone}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Vùng thân */}
                    <div className="px-6 pb-6 pt-0 flex flex-col flex-1">

                      {/* Tab: Chờ xử lý */}
                      {!isAwaiting && !isRepaired && (
                        <div className="space-y-4 flex-1 flex flex-col justify-between">
                          <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-3xl border border-slate-100 dark:border-slate-800">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Mô tả lỗi KH báo:</p>
                            <p className="text-xs text-slate-600 dark:text-slate-400 font-medium italic leading-relaxed line-clamp-2">"{t.description}"</p>
                          </div>
                          <div className="flex items-center justify-between mt-auto pt-2">
                            <div className="flex items-center gap-2 text-slate-400">
                              <Calendar size={14} />
                              <span className="text-[10px] font-black uppercase">{new Date(t.createdDate).toLocaleDateString("vi-VN")}</span>
                            </div>
                            <span className="text-[10px] font-black text-slate-400 uppercase">Chờ KTV nhận...</span>
                          </div>
                        </div>
                      )}

                      {/* Tab: Chờ Báo Giá */}
                      {isAwaiting && (
                        <div className="space-y-4 flex-1 flex flex-col">
                          <div className="bg-amber-50 dark:bg-amber-900/10 p-4 rounded-3xl border border-amber-100 dark:border-amber-900/30">
                            <div className="flex items-center gap-1.5 mb-2">
                              <Wrench size={12} className="text-amber-600" />
                              <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest">KTV {t.userId?.fullName || "N/A"} chẩn đoán:</p>
                            </div>
                            <p className="text-xs text-slate-700 dark:text-slate-300 font-bold mb-3 bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-amber-100 dark:border-amber-800">{t.issue || "Chưa có thông tin lỗi"}</p>
                            <div className="flex justify-between items-end border-t border-amber-200/50 pt-2">
                              <span className="text-[10px] font-black text-slate-500 uppercase">Báo giá:</span>
                              <span className="text-lg font-black text-rose-600">{t.price?.toLocaleString("vi-VN")} <span className="text-xs underline">đ</span></span>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-2 mt-auto pt-2">
                            <button onClick={() => handleDenyQuote(t._id)} className="flex items-center justify-center gap-1.5 py-3 rounded-2xl font-black text-[10px] uppercase text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-100">
                              <XCircle size={14} /> Từ chối
                            </button>
                            <button onClick={() => handleAgreeQuote(t._id)} className="flex items-center justify-center gap-1.5 py-3 rounded-2xl font-black text-[10px] uppercase text-white bg-emerald-500 hover:bg-emerald-600 shadow-lg shadow-emerald-200">
                              <Check size={14} /> Đồng ý sửa
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Tab: Đã Sửa Xong (Thanh toán) */}
                      {isRepaired && (
                        <div className="space-y-4 flex-1 flex flex-col">
                          <div className="bg-emerald-50 dark:bg-emerald-900/10 p-4 rounded-3xl border border-emerald-100 dark:border-emerald-900/30">
                            <p className="text-xs text-slate-700 font-bold bg-white p-2.5 rounded-xl border border-emerald-100 mb-3">Lỗi đã xử lý: {t.issue || t.description}</p>
                            <div className="flex justify-between items-end border-t border-emerald-200/50 pt-2">
                              <span className="text-[10px] font-black text-emerald-600 uppercase">Tổng thanh toán:</span>
                              <span className="text-xl font-black text-emerald-600">{t.price?.toLocaleString("vi-VN")} <span className="text-xs underline">đ</span></span>
                            </div>
                          </div>
                          <button
                            onClick={() => { setPaymentTicket(t); setIsPaymentSuccess(false); }}
                            className="w-full mt-auto flex items-center justify-center gap-2 py-3 rounded-2xl font-black text-[11px] uppercase text-white bg-emerald-600 hover:bg-emerald-700 shadow-xl shadow-emerald-200 transition-transform active:scale-95"
                          >
                            <QrCode size={18} /> Thanh toán & Giao máy
                          </button>
                        </div>
                      )}

                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* POPUP THANH TOÁN QR */}
      <AnimatePresence>
        {paymentTicket && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col md:flex-row"
            >
              {/* Bên trái: Thông tin hóa đơn */}
              <div className="flex-1 bg-slate-50 p-8 flex flex-col border-r border-slate-200">
                <div className="mb-6">
                  <div className="w-12 h-12 bg-indigo-100 text-indigo-600 flex items-center justify-center rounded-2xl mb-4">
                    <Wallet size={24} />
                  </div>
                  <h3 className="font-black text-2xl text-slate-800 tracking-tight">Thanh toán</h3>
                  <p className="text-slate-500 text-sm font-medium mt-1">Hóa đơn sửa chữa #{paymentTicket._id.slice(-6).toUpperCase()}</p>
                </div>

                <div className="space-y-4 flex-1">
                  <div className="bg-white p-4 rounded-2xl border border-slate-200">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Khách hàng</p>
                    <p className="font-bold text-slate-800">{paymentTicket.customerId?.fullName}</p>
                    <p className="text-xs font-bold text-indigo-600">{paymentTicket.customerId?.phone}</p>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-slate-200">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Thiết bị</p>
                    <p className="font-bold text-slate-800">{paymentTicket.deviceId?.brand} {paymentTicket.deviceId?.model}</p>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-slate-200">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Số tiền cần thanh toán</p>
                    <p className="text-2xl font-black text-rose-600">{paymentTicket.price?.toLocaleString("vi-VN")} đ</p>
                  </div>
                </div>
              </div>

              {/* Bên phải: Mã QR và Status */}
              <div className="flex-1 p-8 flex flex-col items-center justify-center relative bg-white">
                <button
                  onClick={() => setPaymentTicket(null)}
                  className="absolute top-4 right-4 p-2 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>

                {!isPaymentSuccess ? (
                  <div className="flex flex-col items-center w-full">
                    <h4 className="font-black text-slate-800 mb-4 text-center">Quét mã VietQR</h4>
                    <div className="p-4 border-2 border-indigo-100 rounded-3xl bg-white shadow-xl shadow-indigo-100/50 mb-6">
                      <img
                        src={`https://img.vietqr.io/image/${BANK_ID}-${ACCOUNT_NO}-${QR_TEMPLATE}.png?amount=${paymentTicket.price}&addInfo=Pay${paymentTicket._id}&accountName=${encodeURIComponent(ACCOUNT_NAME)}`}
                        alt="QR Code Thanh Toán"
                        className="w-48 h-48 object-contain"
                      />
                    </div>

                    <div className="flex items-center gap-2 text-indigo-600 font-bold text-sm bg-indigo-50 px-4 py-2.5 rounded-full mb-6">
                      <Loader2 size={16} className="animate-spin" />
                      Hệ thống đang tự động kiểm tra...
                    </div>

                    <div className="w-full flex flex-col gap-2 border-t border-slate-100 pt-6 mt-2">
                      <p className="text-[10px] text-center font-black text-slate-400 uppercase mb-2">Hoặc xác nhận thủ công</p>
                      <button
                        onClick={() => handleCompleteTicket(paymentTicket._id)}
                        className="w-full py-3 bg-slate-900 hover:bg-black text-white font-black text-xs uppercase tracking-wider rounded-xl transition-colors"
                      >
                        Đã thu tiền mặt
                      </button>
                    </div>
                  </div>
                ) : (
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                    className="flex flex-col items-center justify-center text-center w-full"
                  >
                    <div className="w-24 h-24 bg-emerald-100 text-emerald-500 rounded-full flex items-center justify-center mb-6">
                      <CheckCircle2 size={48} />
                    </div>
                    <h4 className="font-black text-2xl text-emerald-600 mb-2">Thanh toán thành công!</h4>
                    <p className="text-slate-500 text-sm font-medium mb-8">Máy đã được chuyển trạng thái hoàn thành.</p>

                    <button
                      onClick={() => setPaymentTicket(null)}
                      className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-600 text-white font-black text-sm uppercase tracking-wider rounded-2xl shadow-lg shadow-emerald-200 transition-colors"
                    >
                      Đóng giao diện
                    </button>
                  </motion.div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};