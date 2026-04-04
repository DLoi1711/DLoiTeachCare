import React, { useState, useEffect, useMemo } from "react";
import axios from "axios";
import {
  CheckCircle2,
  Wrench,
  X,
  Cpu,
  User,
  Phone,
  AlertCircle,
  Search,
  Eraser,
  Hammer,
  Check
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";

axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

interface Ticket {
  _id: string;
  img: string;
  description: string;
  issue?: string;
  price?: number;
  status: string;
  createdDate: string;
  customerId?: { fullName: string; phone: string };
  deviceId?: { brand: string; model: string; deviceType: string };
}

export default function TechnicianBoard() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  // State cho Modal báo lỗi & báo giá
  const [activeTicket, setActiveTicket] = useState<Ticket | null>(null);
  const [issueText, setIssueText] = useState("");
  const [priceValue, setPriceValue] = useState<number | "">("");
  const [newImageFile, setNewImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Hàm gọi API gộp: Lấy cả phiếu đang chờ và phiếu của KTV này
  const fetchAllTickets = async () => {
    try {
      setLoading(true);
      const [pendingRes, techRes] = await Promise.all([
        axios.get(`${API_BASE}/tickets/pending`),
        axios.get(`${API_BASE}/tickets/technician`)
      ]);

      const pendingData = Array.isArray(pendingRes.data) ? pendingRes.data : pendingRes.data.data || pendingRes.data.tickets || [];
      const techData = Array.isArray(techRes.data) ? techRes.data : techRes.data.data || techRes.data.tickets || [];

      setTickets([...pendingData, ...techData]);
    } catch (err) {
      console.error("Lỗi tải danh sách phiếu:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllTickets();
    const interval = setInterval(fetchAllTickets, 60000);
    return () => clearInterval(interval);
  }, []);

  const filteredTickets = useMemo(() => {
    if (!searchTerm.trim()) return tickets;
    const s = searchTerm.toLowerCase();
    return tickets.filter(t =>
      t.customerId?.fullName?.toLowerCase().includes(s) ||
      t.customerId?.phone?.includes(s) ||
      t.deviceId?.brand?.toLowerCase().includes(s) ||
      t.deviceId?.model?.toLowerCase().includes(s) ||
      t.description?.toLowerCase().includes(s)
    );
  }, [searchTerm, tickets]);

  // Hành động: Nhận máy (Pending -> Diagnosing)
  const handleAcceptTicket = async (ticketId: string) => {
    try {
      await axios.put(`${API_BASE}/tickets/${ticketId}/diagnosing`);
      fetchAllTickets();
    } catch (err) {
      alert("Lỗi khi nhận máy!");
      console.error(err);
    }
  };

  // Hành động: Nộp báo giá & báo lỗi
  const handleSubmitDiagnosis = async () => {
    if (!activeTicket) return;
    try {
      const formData = new FormData();
      formData.append("issue", issueText);
      formData.append("price", String(priceValue));
      formData.append("status", "AwaitingQuote");

      if (newImageFile) formData.append("img", newImageFile);

      await axios.patch(`${API_BASE}/tickets/${activeTicket._id}/diagnose`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setActiveTicket(null);
      setIssueText("");
      setPriceValue("");
      setNewImageFile(null);
      setImagePreview(null);
      fetchAllTickets();
    } catch (err) {
      alert("Lỗi khi lưu thông tin báo giá!");
      console.error(err);
    }
  };

  const handleCompleteTicket = async (ticketId: string) => {
    if (!confirm("Xác nhận đã sửa xong máy này?")) return;
    try {
      await axios.put(`${API_BASE}/tickets/${ticketId}/repaired`);
      fetchAllTickets();
    } catch (err) {
      alert("Lỗi khi cập nhật hoàn thành!");
      console.error(err);
    }
  };

  // Phân loại vé
  const pendingTickets = filteredTickets.filter((t) => t.status === "Pending");
  const diagnosingTickets = filteredTickets.filter((t) => t.status === "Diagnosing");
  const repairingTickets = filteredTickets.filter((t) => t.status === "Repairing");

  return (
    <div className="p-6 bg-slate-50 min-h-screen text-slate-800">
      {/* HEADER & SEARCH BAR */}
      <div className="mb-8 space-y-4 md:space-y-0 md:flex md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Khu vực Kỹ Thuật Viên</h1>
          <p className="text-slate-500 text-sm mt-1">Quản lý tiếp nhận và xử lý sửa chữa thiết bị.</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Tìm tên, SĐT, dòng máy..."
              className="w-full bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-10 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-500"
              >
                <Eraser size={16} />
              </button>
            )}
          </div>

          <button onClick={fetchAllTickets} className="bg-white border text-slate-600 px-4 py-2.5 rounded-xl font-bold text-sm hover:bg-slate-50 transition-colors shadow-sm">
            Làm mới
          </button>
        </div>
      </div>

      {loading && tickets.length === 0 ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* CỘT 1: CHỜ TIẾP NHẬN */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b">
              <div className="p-2 bg-rose-100 text-rose-600 rounded-lg"><AlertCircle size={20} /></div>
              <h2 className="text-lg font-bold">Chờ nhận máy ({pendingTickets.length})</h2>
            </div>

            <div className="space-y-4 max-h-[75vh] overflow-y-auto pr-2 custom-scrollbar">
              {pendingTickets.map((t) => (
                <div key={t._id} className="border border-slate-200 rounded-xl p-4 hover:border-indigo-300 transition-colors bg-slate-50/50">
                  <div className="flex gap-4">
                    <img src={t.img} alt="Máy" className="w-20 h-20 rounded-lg object-cover border border-slate-200 bg-white flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-base text-indigo-900 flex flex-wrap items-center gap-1.5 leading-tight mb-2">
                        <Cpu size={16} className="text-indigo-500 flex-shrink-0" />
                        <span className="truncate">{t.deviceId?.brand} {t.deviceId?.model}</span>
                        {t.deviceId?.deviceType && (
                          <span className="text-[10px] text-slate-700 bg-indigo-100/50 px-2 py-0.5 rounded-full border border-indigo-200 whitespace-nowrap">
                            {t.deviceId.deviceType}
                          </span>
                        )}
                      </h3>

                      <div className="text-xs text-slate-500 space-y-1.5">
                        <p className="flex items-center gap-1.5 truncate">
                          <User size={12} /> {t.customerId?.fullName || "Khách vãng lai"}
                        </p>
                        <p className="flex items-center gap-1.5 truncate">
                          <Phone size={12} /> {t.customerId?.phone || "Không rõ SĐT"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 bg-white p-3 rounded-xl border border-slate-100 text-sm text-slate-600">
                    <span className="font-semibold text-slate-800">Lỗi:</span> {t.description}
                  </div>

                  <button
                    onClick={() => handleAcceptTicket(t._id)}
                    className="w-full mt-3 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl font-bold text-sm transition-all"
                  >
                    <CheckCircle2 size={18} />
                    Nhận Máy Kiểm Tra
                  </button>
                </div>
              ))}
              {pendingTickets.length === 0 && <p className="text-center text-slate-400 py-10 text-sm">Không tìm thấy máy phù hợp</p>}
            </div>
          </div>

          {/* CỘT 2: CÔNG VIỆC CỦA KTV NÀY (Bao gồm Diagnosing và Repairing) */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 border-t-4 border-t-indigo-400">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b">
              <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg"><Wrench size={20} /></div>
              <h2 className="text-lg font-bold">Công việc đang xử lý ({diagnosingTickets.length + repairingTickets.length})</h2>
            </div>

            <div className="space-y-6 max-h-[75vh] overflow-y-auto pr-2 custom-scrollbar">

              {/* NHÓM: ĐANG KIỂM TRA (DIAGNOSING) */}
              {diagnosingTickets.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-black text-amber-600 uppercase tracking-widest flex items-center gap-2 bg-amber-50 p-2 rounded-lg border border-amber-100">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span> Cần kiểm tra & báo giá ({diagnosingTickets.length})
                  </h3>
                  {diagnosingTickets.map((t) => (
                    <div key={t._id} className="border border-amber-200 rounded-xl p-4 bg-amber-50/30 hover:border-amber-400 transition-colors">
                      <div className="flex gap-4 mb-3">
                        <img src={t.img} alt="Máy" className="w-16 h-16 rounded-lg object-cover border border-amber-100 bg-white flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-slate-800 flex flex-wrap items-center gap-1.5 leading-tight">
                            {t.deviceId?.brand} {t.deviceId?.model}
                            {t.deviceId?.deviceType && (
                              <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full border border-amber-200 whitespace-nowrap">
                                {t.deviceId.deviceType}
                              </span>
                            )}
                          </h3>
                          <p className="text-xs text-slate-600 line-clamp-2 mt-2 bg-white/50 p-2 rounded-lg border border-amber-100 italic">
                            "{t.description}"
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setActiveTicket(t);
                          setIssueText(t.issue || "");
                          setPriceValue(t.price || "");
                          setImagePreview(null);
                        }}
                        className="w-full bg-amber-500 hover:bg-amber-600 text-white py-2.5 rounded-xl font-bold text-sm transition-colors shadow-sm"
                      >
                        Cập nhật kết quả kiểm tra
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* NHÓM: ĐANG SỬA CHỮA (REPAIRING) */}
              {repairingTickets.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-black text-blue-600 uppercase tracking-widest flex items-center gap-2 bg-blue-50 p-2 rounded-lg border border-blue-100">
                    <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span> Đang tiến hành sửa chữa ({repairingTickets.length})
                  </h3>
                  {repairingTickets.map((t) => (
                    <div key={t._id} className="border border-blue-200 rounded-xl p-4 bg-blue-50/30 hover:border-blue-400 transition-colors shadow-sm">
                      <div className="flex gap-4 mb-3">
                        <img src={t.img} alt="Máy" className="w-16 h-16 rounded-lg object-cover border border-blue-100 bg-white flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-slate-800 flex flex-wrap items-center gap-1.5 leading-tight mb-2">
                            {t.deviceId?.brand} {t.deviceId?.model}
                            {t.deviceId?.deviceType && (
                              <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200 whitespace-nowrap">
                                {t.deviceId.deviceType}
                              </span>
                            )}
                          </h3>
                          <div className="space-y-1 text-xs">
                            <p className="text-slate-500">
                              <span className="font-bold text-slate-700">Lỗi xác nhận:</span> {t.issue || t.description}
                            </p>
                            {t.price && (
                              <p className="text-slate-500">
                                <span className="font-bold text-slate-700">Giá chốt:</span> <span className="text-rose-600 font-bold">{t.price.toLocaleString("vi-VN")} đ</span>
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleCompleteTicket(t._id)}
                        className="w-full flex justify-center items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white py-2.5 rounded-xl font-bold text-sm transition-colors shadow-sm"
                      >
                        <Check size={18} /> Đã sửa xong
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {diagnosingTickets.length === 0 && repairingTickets.length === 0 && (
                <div className="flex flex-col items-center justify-center py-10 opacity-50">
                  <Hammer size={48} className="text-slate-300 mb-3" />
                  <p className="text-center text-slate-500 font-medium">Chưa có máy nào đang xử lý</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL BÁO LỖI VÀ BÁO GIÁ (Giữ nguyên không đổi) */}
      {activeTicket && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl animate-in zoom-in duration-200">
            <div className="px-6 py-4 border-b flex justify-between items-center bg-slate-50 rounded-t-2xl">
              <div>
                <h3 className="font-black text-slate-800 text-lg">Ghi nhận báo giá</h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">{activeTicket.deviceId?.brand} {activeTicket.deviceId?.model}</p>
              </div>
              <button onClick={() => setActiveTicket(null)} className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-full transition-colors"><X size={20} /></button>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase block mb-2 tracking-wider">1. Ảnh tình trạng bên trong</label>
                <div className="flex gap-4 items-end">
                  <img src={imagePreview || activeTicket.img} className="w-24 h-24 rounded-xl object-cover border-2 border-slate-200" alt="Preview" />
                  <label className="cursor-pointer bg-indigo-50 text-indigo-700 border border-indigo-100 px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-indigo-100 transition-colors">
                    Tải ảnh mới lên
                    <input type="file" className="hidden" accept="image/*" onChange={(e) => {
                      if (e.target.files?.[0]) {
                        setNewImageFile(e.target.files[0]);
                        setImagePreview(URL.createObjectURL(e.target.files[0]));
                      }
                    }} />
                  </label>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase block mb-2 tracking-wider">2. Báo lỗi chi tiết</label>
                <textarea
                  className="w-full border-2 border-slate-200 rounded-xl p-3 text-sm focus:border-indigo-500 outline-none transition-colors"
                  rows={3}
                  value={issueText}
                  onChange={(e) => setIssueText(e.target.value)}
                  placeholder="VD: Chết IC Nguồn, cần thay thế..."
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-500 uppercase block mb-2 tracking-wider">3. Chi phí dự kiến (VNĐ)</label>
                <input
                  type="number"
                  className="w-full border-2 border-slate-200 rounded-xl p-3 text-lg font-bold focus:border-indigo-500 outline-none transition-colors"
                  value={priceValue}
                  onChange={(e) => setPriceValue(Number(e.target.value))}
                  placeholder="VD: 500000"
                />
              </div>
            </div>

            <div className="p-4 px-6 bg-slate-50 rounded-b-2xl flex gap-3 border-t border-slate-100">
              <button onClick={() => setActiveTicket(null)} className="flex-1 py-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-600 hover:bg-slate-100 transition-colors">Hủy</button>
              <button
                onClick={handleSubmitDiagnosis}
                disabled={!issueText || !priceValue}
                className="flex-[2] bg-indigo-600 disabled:bg-slate-300 disabled:cursor-not-allowed text-white py-3 rounded-xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-colors"
              >
                Lưu & Chuyển báo khách
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}