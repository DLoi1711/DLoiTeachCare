import React, { useState, useEffect } from "react";
import {
  Smartphone,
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
  ChevronRight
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
  device: { _id: string; brand: string; model: string; deviceType: string };
  description: string;
  img: string;
  status: string;
  createdDate: string;
  customerId: { _id: string; fullName: string; phone: string; email: string };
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

const API_BASE = "http://localhost:3000/api";

export const ReceptionistBoard: React.FC = () => {
  const [tickets, setTickets] = useState<Ticket[]>([]);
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
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    customerAddress: "",
    deviceType: "",
    brand: "",
    model: "",
    description: "",
    deviceId: "",
    customerId: "",
  });

  const fetchTickets = async () => {
    try {
      setIsLoadingTickets(true);
      const res = await axios.get(`${API_BASE}/tickets/pending`);
      setTickets(res.data.data || res.data || []);
    } catch (err) {
      console.error("Lỗi tải danh sách ticket:", err);
    } finally {
      setIsLoadingTickets(false);
    }
  };

  useEffect(() => { fetchTickets(); }, []);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
  };

  // Tìm kiếm khách hàng (Debounce)
  useEffect(() => {
    if (selectedCustomerId) { setShowSuggestions(false); return; }
    const timer = setTimeout(async () => {
      if (formData.customerPhone.trim().length >= 3) {
        try {
          const res = await axios.get(`${API_BASE}/customers`, { params: { phone: formData.customerPhone } });
          setSuggestions(res.data);
          setShowSuggestions(res.data.length > 0);
        } catch (err) { console.error(err); }
      } else { setShowSuggestions(false); }
    }, 400);
    return () => clearTimeout(timer);
  }, [formData.customerPhone, selectedCustomerId]);

  // Tìm kiếm thiết bị (Debounce)
  useEffect(() => {
    const timer = setTimeout(async () => {
      const query = formData.model.trim();
      if (query.length >= 2) {
        try {
          const res = await axios.get(`${API_BASE}/devices/search`, { params: { q: query } });
          setDeviceSuggestions(res.data);
          setShowDeviceSuggestions(res.data.length > 0);
        } catch (err) { console.error(err); }
      } else { setShowDeviceSuggestions(false); }
    }, 400);
    return () => clearTimeout(timer);
  }, [formData.model]);

  const handleSelectCustomer = (c: CustomerSuggestion) => {
    setFormData({ ...formData, customerId: c._id, customerName: c.fullName, customerPhone: c.phone, customerEmail: c.email, customerAddress: c.address || "" });
    setSelectedCustomerId(c._id);
    setShowSuggestions(false);
  };

  const handleSelectDevice = (d: DeviceSuggestion) => {
    setFormData({ ...formData, deviceId: d._id, deviceType: d.deviceType, brand: d.brand, model: d.model });
    setShowDeviceSuggestions(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageFile) return alert("Vui lòng chụp ảnh tình trạng máy trước khi tạo phiếu!");

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const data = new FormData();
      data.append("customerName", formData.customerName);
      data.append("customerPhone", formData.customerPhone);
      data.append("customerEmail", formData.customerEmail);
      data.append("customerAddress", formData.customerAddress);
      if (selectedCustomerId) data.append("customerId", selectedCustomerId);

      data.append('deviceId', formData.deviceId);
      data.append("deviceType", formData.deviceType);
      data.append("brand", formData.brand);
      data.append("model", formData.model);
      data.append("description", formData.description);
      data.append("img", imageFile);

      await axios.post(`${API_BASE}/tickets`, data, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      setSubmitSuccess(true);
      setFormData({ customerName: "", customerPhone: "", customerEmail: "", customerAddress: "", deviceType: "", brand: "", model: "", description: "", deviceId: "", customerId: "" });
      removeImage();
      setSelectedCustomerId(null);
      fetchTickets();
      setTimeout(() => setSubmitSuccess(false), 3000);
    } catch (err: any) {
      setSubmitError(err.response?.data?.message || "Không thể kết nối đến máy chủ");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 p-4 md:p-8 font-sans">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* CỘT TRÁI: FORM TIẾP NHẬN */}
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

        {/* CỘT PHẢI: DANH SÁCH ĐƠN */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 px-2">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <div className="w-2 h-8 bg-indigo-600 rounded-full"></div>
                <h2 className="text-4xl font-black text-slate-800 dark:text-white uppercase tracking-tighter leading-none">Phiếu chờ</h2>
              </div>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-[0.2em] ml-5">Trạng thái: Pending ({tickets.length})</p>
            </div>
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input placeholder="Số điện thoại, mã phiếu..." className="pl-12 pr-6 py-3.5 bg-white dark:bg-slate-900 border-none rounded-2xl text-sm font-medium outline-none w-full md:w-80 shadow-sm focus:ring-2 focus:ring-indigo-500 transition-all" />
            </div>
          </div>

          {isLoadingTickets ? (
            <div className="h-[60vh] flex items-center justify-center bg-white dark:bg-slate-900 rounded-[3.5rem] border-2 border-dashed border-slate-100 dark:border-slate-800"><Loader2 className="animate-spin text-indigo-500" size={48} /></div>
          ) : tickets.length === 0 ? (
            <div className="h-[60vh] flex flex-col items-center justify-center bg-white dark:bg-slate-900 rounded-[3.5rem] border border-slate-100 dark:border-slate-800">
              <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                <ClipboardList className="text-slate-300" size={40} />
              </div>
              <p className="text-slate-400 font-bold text-sm uppercase tracking-widest">Không có phiếu nào đang chờ</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {tickets.map((t, i) => {
                const customerName = t.customerId?.fullName || "Khách hàng";
                const customerPhone = t.customerId?.phone || "N/A";
                const ticketId = t._id.slice(-6).toUpperCase();

                return (
                  <motion.div
                    key={t._id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-2xl transition-all flex flex-col overflow-hidden group border-b-4 border-b-transparent hover:border-b-indigo-500"
                  >
                    {/* Ticket Header */}
                    <div className="px-6 py-4 bg-slate-50/50 dark:bg-slate-800/50 border-b dark:border-slate-800 flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <Hash className="text-indigo-500" size={14} />
                        <span className="text-xs font-black text-slate-700 dark:text-slate-200">#{ticketId}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                        <span className="text-[10px] font-black text-amber-600 uppercase tracking-wider">Đang chờ</span>
                      </div>
                    </div>

                    <div className="p-6 flex gap-5">
                      {/* Ảnh máy */}
                      <div className="w-24 h-24 rounded-3xl overflow-hidden flex-shrink-0 bg-slate-100 border border-slate-100 dark:border-slate-700 shadow-inner group-hover:scale-105 transition-transform">
                        <img src={t.img} alt="Máy" className="w-full h-full object-cover" />
                      </div>

                      {/* Thông tin thiết bị & Khách hàng */}
                      <div className="flex-1 min-w-0 space-y-3">
                        <div>
                          <h3 className="font-black text-slate-900 dark:text-white text-lg uppercase leading-tight truncate">
                            {t.device?.brand} {t.device?.model}
                          </h3>
                          <p className="text-[10px] text-indigo-600 font-black uppercase tracking-widest mt-1">
                            {t.device?.deviceType || "Thiết bị"}
                          </p>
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

                    {/* Footer: Mô tả & Ngày */}
                    <div className="px-6 pb-6 pt-0 space-y-4">
                      <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-3xl border border-slate-100 dark:border-slate-800">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Mô tả lỗi:</p>
                        <p className="text-xs text-slate-600 dark:text-slate-400 font-medium italic leading-relaxed line-clamp-2">
                          "{t.description}"
                        </p>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-slate-400">
                          <Calendar size={14} />
                          <span className="text-[10px] font-black uppercase">
                            {new Date(t.createdDate).toLocaleDateString("vi-VN")}
                          </span>
                        </div>
                        <button className="flex items-center gap-1.5 text-[10px] font-black text-white bg-slate-900 dark:bg-indigo-600 px-5 py-2.5 rounded-2xl hover:bg-indigo-700 transition-colors uppercase shadow-lg shadow-indigo-100">
                          Xử lý <ChevronRight size={14} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};