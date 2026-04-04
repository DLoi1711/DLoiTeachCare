import React, { useState, useEffect } from "react";
import axios from "axios";
import { Search, Calculator, Save, X, CalendarCheck, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";

interface SalaryConfig {
  requiredHours: number;
  penaltyAmount: number; // Giữ nguyên tên gốc
  kpiTargetTickets: number;
  kpiBonusPercent: number;
}

interface SalaryPreview {
  userId: string;
  fullName: string;
  role: string;
  totalWorkHours: number;
  missingHours: number;
  totalTicketsCompleted: number;
  baseSalary: number;
  bonusAmount: number;
  penaltyAmount: number; // Tổng tiền bị phạt
  netSalary: number;
  config: SalaryConfig;
}

const API_BASE = "http://localhost:3000/api";

export const PayrollManagement: React.FC = () => {
  const [salaries, setSalaries] = useState<SalaryPreview[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const currentMonth = new Date().toISOString().slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);

  const [editingUser, setEditingUser] = useState<SalaryPreview | null>(null);
  const [editForm, setEditForm] = useState({
    baseSalary: 0,
    requiredHours: 0,
    penaltyAmount: 0, // Giữ nguyên tên gốc
    kpiTargetTickets: 0,
    kpiBonusPercent: 0,
  });

  useEffect(() => {
    fetchSalaries();
  }, [selectedMonth]);

  const fetchSalaries = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API_BASE}/payslips/preview?month=${selectedMonth}`, {
        withCredentials: true,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      setSalaries(response.data.data);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Lỗi khi tải dữ liệu lương");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenEdit = (user: SalaryPreview) => {
    setEditingUser(user);
    setEditForm({
      baseSalary: user.baseSalary,
      requiredHours: user.config.requiredHours,
      penaltyAmount: user.config.penaltyAmount || 0, // Gán từ config
      kpiTargetTickets: user.config.kpiTargetTickets,
      kpiBonusPercent: user.config.kpiBonusPercent,
    });
  };

  const handleSaveEdit = async () => {
    if (!editingUser) return;
    try {
      const token = localStorage.getItem("token");
      await axios.put(
        `${API_BASE}/salaryConfigs/${editingUser.userId}`,
        {
          baseSalary: editForm.baseSalary,
          requiredHours: editForm.requiredHours,
          penaltyAmount: editForm.penaltyAmount, // Bắn lên đúng tên thuộc tính backend
          kpiTargetTickets: editForm.kpiTargetTickets,
          kpiBonusPercent: editForm.kpiBonusPercent,
        },
        {
          withCredentials: true,
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );

      toast.success("Cập nhật cấu hình thành công!");
      setEditingUser(null);
      fetchSalaries();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Lỗi khi cập nhật cấu hình!");
    }
  };

  const handleFinalize = async () => {
    if (!window.confirm(`Bạn có chắc chắn muốn chốt lương cho tháng ${selectedMonth} không?`)) return;

    try {
      const token = localStorage.getItem("token");
      await axios.post(
        `${API_BASE}/payslips/finalize`,
        { month: selectedMonth, payslips: salaries },
        {
          withCredentials: true,
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );
      toast.success("Đã chốt lương tháng thành công!");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Lỗi khi chốt lương!");
    }
  };

  const filteredSalaries = salaries.filter(
    (s) =>
      s.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.role?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Bảng Lương
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Bảng lương tạm tính dựa trên Check-in và KPI. Phạt thiếu giờ tính theo Block.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 items-center">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-4 py-2 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
          />
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Tìm nhân viên..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700 dark:text-slate-200"
            />
          </div>
          <button
            onClick={handleFinalize}
            disabled={salaries.length === 0}
            className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white rounded-xl font-medium flex items-center gap-2 shadow-sm transition"
          >
            <CheckCircle2 size={18} /> Chốt Lương
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        {loading ? (
          <div className="text-center py-10 text-slate-500">Đang tổng hợp dữ liệu...</div>
        ) : filteredSalaries.length === 0 ? (
          <div className="text-center py-10 text-slate-500">Không có dữ liệu trong tháng này.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400">
                <tr>
                  <th className="px-6 py-4 font-semibold">Nhân sự</th>
                  <th className="px-4 py-4 font-semibold text-right">Lương Cứng</th>
                  <th className="px-4 py-4 font-semibold text-center">Giờ làm / Yêu cầu</th>
                  <th className="px-4 py-4 font-semibold text-center">Ticket / KPI</th>
                  <th className="px-4 py-4 font-semibold text-right text-emerald-600">Thưởng KPI (+)</th>
                  <th className="px-4 py-4 font-semibold text-right text-red-500">Phạt Thiếu Giờ (-)</th>
                  <th className="px-6 py-4 font-semibold text-right text-indigo-600 text-base">Thực Nhận</th>
                  <th className="px-4 py-4 font-semibold text-center">Cấu hình</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                {filteredSalaries.map((s) => (
                  <tr key={s.userId} className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900 dark:text-white">{s.fullName}</p>
                      <p className="text-xs text-slate-500 capitalize">{s.role}</p>
                    </td>
                    <td className="px-4 py-4 text-right font-medium text-slate-700 dark:text-slate-300">
                      {(s.baseSalary || 0).toLocaleString()} ₫
                    </td>
                    <td className="px-4 py-4 text-center">
                      <span className={`font-semibold ${s.totalWorkHours < s.config.requiredHours ? 'text-red-500' : 'text-emerald-600'}`}>
                        {s.totalWorkHours}h
                      </span>
                      <span className="text-slate-400"> / {s.config.requiredHours}h</span>
                    </td>
                    <td className="px-4 py-4 text-center">
                      <span className={`font-semibold ${s.totalTicketsCompleted < s.config.kpiTargetTickets ? 'text-slate-600 dark:text-slate-300' : 'text-emerald-600'}`}>
                        {s.totalTicketsCompleted}
                      </span>
                      <span className="text-slate-400"> / {s.config.kpiTargetTickets}</span>
                    </td>
                    <td className="px-4 py-4 text-right text-emerald-600 font-medium">
                      +{s.bonusAmount.toLocaleString()} ₫
                    </td>
                    <td className="px-4 py-4 text-right text-red-500 font-medium">
                      <div className="flex flex-col items-end">
                        <span>-{s.penaltyAmount.toLocaleString()} ₫</span>
                        {s.missingHours > 0 && (
                          <span className="text-xs text-red-400 bg-red-50 dark:bg-red-900/20 px-2 py-0.5 rounded-full mt-1">
                            thiếu {s.missingHours}h
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-indigo-600 dark:text-indigo-400 text-base">
                      {s.netSalary.toLocaleString()} ₫
                    </td>
                    <td className="px-4 py-4 text-center">
                      <button
                        onClick={() => handleOpenEdit(s)}
                        className="p-2 text-slate-500 hover:text-indigo-600 bg-slate-100 dark:bg-slate-800 rounded-lg transition"
                      >
                        <Calculator size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="flex justify-between items-center p-5 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Cấu hình Lương: {editingUser.fullName}
              </h3>
              <button onClick={() => setEditingUser(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                <X size={20} />
              </button>
            </div>

            <div className="p-5 space-y-5">
              <div>
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 block">Lương cơ bản (VNĐ)</label>
                <input
                  type="number"
                  value={editForm.baseSalary}
                  onChange={(e) => setEditForm({ ...editForm, baseSalary: Number(e.target.value) })}
                  className="w-full border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2 focus:ring-2 focus:ring-indigo-500 outline-none bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-red-50 dark:bg-red-900/10 rounded-xl border border-red-100 dark:border-red-900/30">
                  <h4 className="text-sm font-semibold text-red-700 dark:text-red-400 mb-3 flex items-center gap-2">
                    <CalendarCheck size={16} /> Quy định Giờ làm
                  </h4>
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs text-slate-600 dark:text-slate-400 block mb-1">Giờ tối thiểu / Tháng</label>
                      <input
                        type="number"
                        value={editForm.requiredHours}
                        onChange={(e) => setEditForm({ ...editForm, requiredHours: Number(e.target.value) })}
                        className="w-full border border-red-200 dark:border-red-800/50 rounded-lg px-3 py-1.5 outline-none bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                      />
                    </div>
                    <div>
                      {/* ĐỔI LABEL Ở ĐÂY ĐỂ TRÁNH NHẦM LẪN */}
                      <label className="text-xs text-slate-600 dark:text-slate-400 block mb-1">Mức phạt / 1 Giờ thiếu</label>
                      <input
                        type="number"
                        value={editForm.penaltyAmount}
                        onChange={(e) => setEditForm({ ...editForm, penaltyAmount: Number(e.target.value) })}
                        className="w-full border border-red-200 dark:border-red-800/50 rounded-lg px-3 py-1.5 outline-none bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                      />
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-emerald-50 dark:bg-emerald-900/10 rounded-xl border border-emerald-100 dark:border-emerald-900/30">
                  <h4 className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 mb-3 flex items-center gap-2">
                    <CheckCircle2 size={16} /> Thưởng KPI
                  </h4>
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs text-slate-600 dark:text-slate-400 block mb-1">Chỉ tiêu máy</label>
                      <input
                        type="number"
                        value={editForm.kpiTargetTickets}
                        onChange={(e) => setEditForm({ ...editForm, kpiTargetTickets: Number(e.target.value) })}
                        className="w-full border border-emerald-200 dark:border-emerald-800/50 rounded-lg px-3 py-1.5 outline-none bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-600 dark:text-slate-400 block mb-1">% Thưởng (Trên lương)</label>
                      <input
                        type="number"
                        value={editForm.kpiBonusPercent}
                        onChange={(e) => setEditForm({ ...editForm, kpiBonusPercent: Number(e.target.value) })}
                        className="w-full border border-emerald-200 dark:border-emerald-800/50 rounded-lg px-3 py-1.5 outline-none bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/80 flex justify-end gap-3 border-t border-slate-200 dark:border-slate-700">
              <button onClick={() => setEditingUser(null)} className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl">
                Hủy
              </button>
              <button onClick={handleSaveEdit} className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl flex items-center gap-2">
                <Save size={16} /> Lưu & Tính lại
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};