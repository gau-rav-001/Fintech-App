import { useState, useEffect, useCallback } from "react";
import {
  Briefcase, Award, Check, XCircle, CheckCircle2, Clock, Building,
  Phone, Mail, Search, X, AlertCircle, Shield, MapPin, Calendar,
  ExternalLink, RotateCw, AlertTriangle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { adminAPI } from "../services/api";

interface AdvisorsTabProps {
  showToast: (msg: string) => void;
  onStatsChange: () => void;
}

export function AdvisorsTab({ showToast, onStatsChange }: AdvisorsTabProps) {
  const [advisors, setAdvisors] = useState<any[]>([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, rejected: 0, suspended: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Modals for rejection / suspension reason
  const [rejectionModal, setRejectionModal] = useState<{ open: boolean; advisorId: string | null; advisorName: string; reason: string }>({
    open: false,
    advisorId: null,
    advisorName: "",
    reason: "",
  });

  const [suspensionModal, setSuspensionModal] = useState<{ open: boolean; advisorId: string | null; advisorName: string; reason: string }>({
    open: false,
    advisorId: null,
    advisorName: "",
    reason: "",
  });

  const fetchAdvisors = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await adminAPI.getAdvisors({
        status: statusFilter === "all" ? undefined : statusFilter,
        search: search.trim() || undefined,
        limit: 100,
      });
      const list = res.data?.advisors ?? [];
      setAdvisors(list);
      if (res.data?.stats) {
        setStats(res.data.stats);
      }
      if (list.length > 0) {
        setSelectedId(prev => (prev && list.some((a: any) => a.id === prev) ? prev : list[0].id));
      } else {
        setSelectedId(null);
      }
    } catch (err: any) {
      showToast(err.message || "Failed to load financial advisors.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, showToast]);

  useEffect(() => {
    fetchAdvisors();
  }, [fetchAdvisors]);

  const selectedAdvisor = advisors.find((a: any) => a.id === selectedId) || null;

  async function handleApprove(id: string, name: string) {
    if (!window.confirm(`Are you sure you want to approve ${name} as an authorized Financial Advisor?`)) return;
    setActionLoading(true);
    try {
      await adminAPI.updateAdvisorApproval(id, { status: "approved" });
      showToast(`Advisor ${name} approved successfully. Confirmation email sent.`);
      await fetchAdvisors();
      onStatsChange();
    } catch (err: any) {
      showToast(err.message || "Failed to approve advisor.");
    } finally {
      setActionLoading(false);
    }
  }

  async function submitReject() {
    if (!rejectionModal.advisorId) return;
    if (!rejectionModal.reason.trim()) {
      showToast("Please provide a reason for rejection.");
      return;
    }
    setActionLoading(true);
    try {
      await adminAPI.updateAdvisorApproval(rejectionModal.advisorId, {
        status: "rejected",
        rejectionReason: rejectionModal.reason.trim(),
      });
      showToast(`Advisor ${rejectionModal.advisorName} application rejected.`);
      setRejectionModal({ open: false, advisorId: null, advisorName: "", reason: "" });
      await fetchAdvisors();
      onStatsChange();
    } catch (err: any) {
      showToast(err.message || "Failed to reject advisor.");
    } finally {
      setActionLoading(false);
    }
  }

  async function submitSuspend() {
    if (!suspensionModal.advisorId) return;
    if (!suspensionModal.reason.trim()) {
      showToast("Please specify the reason for suspension.");
      return;
    }
    setActionLoading(true);
    try {
      await adminAPI.updateAdvisorApproval(suspensionModal.advisorId, {
        status: "suspended",
        suspensionReason: suspensionModal.reason.trim(),
      });
      showToast(`Advisor ${suspensionModal.advisorName} practice suspended.`);
      setSuspensionModal({ open: false, advisorId: null, advisorName: "", reason: "" });
      await fetchAdvisors();
      onStatsChange();
    } catch (err: any) {
      showToast(err.message || "Failed to suspend advisor.");
    } finally {
      setActionLoading(false);
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Approved
          </span>
        );
      case "pending":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
            Pending Review
          </span>
        );
      case "rejected":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            Rejected
          </span>
        );
      case "suspended":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 border border-gray-300">
            <AlertTriangle className="w-3.5 h-3.5 text-gray-500" />
            Suspended
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-600">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Subtitle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-[#1A5F3D]" />
            Financial Advisor Approvals
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Verify regulatory licensing, review credential submissions, and authorize wealth practices.
          </p>
        </div>
        <button
          onClick={fetchAdvisors}
          disabled={loading}
          className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 shadow-sm transition-all cursor-pointer self-start sm:self-auto disabled:opacity-50"
        >
          <RotateCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-[#1A5F3D]" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: "Total Applications", value: stats.total, color: "text-gray-900", border: "border-gray-200", filter: "all", bg: "bg-white" },
          { label: "Pending Review", value: stats.pending, color: "text-amber-600", border: "border-amber-200", filter: "pending", bg: "bg-amber-50/50", badge: stats.pending > 0 ? "Action Required" : undefined },
          { label: "Authorized Practice", value: stats.approved, color: "text-emerald-600", border: "border-emerald-200", filter: "approved", bg: "bg-emerald-50/40" },
          { label: "Rejected / Suspended", value: stats.rejected + stats.suspended, color: "text-rose-600", border: "border-rose-200", filter: "rejected", bg: "bg-rose-50/40" },
        ].map((c) => (
          <div
            key={c.label}
            onClick={() => setStatusFilter(c.filter)}
            className={`p-4 rounded-2xl border transition-all cursor-pointer hover:shadow-md ${c.border} ${c.bg} ${statusFilter === c.filter ? "ring-2 ring-[#1A5F3D]" : ""}`}
            style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{c.label}</span>
              {c.badge && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500 text-white animate-pulse">
                  {c.badge}
                </span>
              )}
            </div>
            <p className={`text-2xl font-black mt-2 ${c.color}`}>{c.value}</p>
          </div>
        ))}
      </div>

      {/* Filters & Search Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between bg-white p-3.5 rounded-2xl border border-gray-200 shadow-sm">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {[
            { id: "all", label: "All Advisors", count: stats.total },
            { id: "pending", label: "Pending Review", count: stats.pending, countColor: "bg-amber-500 text-white" },
            { id: "approved", label: "Approved", count: stats.approved },
            { id: "rejected", label: "Rejected", count: stats.rejected },
            { id: "suspended", label: "Suspended", count: stats.suspended },
          ].map((pill) => {
            const active = statusFilter === pill.id;
            return (
              <button
                key={pill.id}
                onClick={() => setStatusFilter(pill.id)}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-[#1A5F3D] text-white shadow-sm"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                <span>{pill.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    pill.countColor && !active ? pill.countColor : active ? "bg-white/20 text-white" : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {pill.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative min-w-[260px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, firm, license…"
            className="w-full pl-10 pr-8 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-700 outline-none focus:border-[#1A5F3D] focus:ring-2 focus:ring-[#1A5F3D]/10 transition-all"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Master Detail View */}
      <div className="grid lg:grid-cols-5 gap-5">
        {/* Advisor List Column */}
        <div
          className="lg:col-span-2 bg-white rounded-2xl overflow-hidden border border-gray-200 shadow-sm flex flex-col"
          style={{ maxHeight: 680 }}
        >
          <div className="p-3.5 bg-gray-50 border-b border-gray-200 text-xs font-bold text-gray-600 flex items-center justify-between">
            <span>Roster ({advisors.length})</span>
            {statusFilter !== "all" && <span className="capitalize text-[#1A5F3D]">Filter: {statusFilter}</span>}
          </div>

          <div className="overflow-y-auto flex-1 divide-y divide-gray-100">
            {advisors.length === 0 && !loading && (
              <div className="py-16 text-center px-4">
                <Briefcase className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-gray-600">No advisors found</p>
                <p className="text-xs text-gray-400 mt-1">
                  Try clearing search filters or check another approval status.
                </p>
              </div>
            )}

            {advisors.map((adv) => {
              const active = selectedId === adv.id;
              const initials = (adv.fullName ?? "FA")
                .split(" ")
                .map((n: string) => n[0])
                .join("")
                .slice(0, 2)
                .toUpperCase();

              return (
                <div
                  key={adv.id}
                  onClick={() => setSelectedId(adv.id)}
                  className={`p-4 cursor-pointer transition-all hover:bg-gray-50 ${
                    active ? "bg-emerald-50/60 border-l-4 border-l-[#1A5F3D]" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1A5F3D] to-[#3FAF7D] flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-sm">
                        {initials}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-gray-900 leading-snug">{adv.fullName}</p>
                        <p className="text-xs text-gray-500 flex items-center gap-1.5 mt-0.5">
                          <Building className="w-3 h-3 text-gray-400" />
                          <span className="truncate max-w-[150px]">{adv.firmName || "Independent Practice"}</span>
                        </p>
                      </div>
                    </div>
                    <div>{getStatusBadge(adv.approvalStatus)}</div>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs text-gray-500 pt-2 border-t border-gray-100/80">
                    <span className="font-mono bg-gray-100 px-1.5 py-0.5 rounded text-[11px] text-gray-700">
                      {adv.licenseNumber ? `Reg: ${adv.licenseNumber}` : "ARN: Pending"}
                    </span>
                    <span>
                      {adv.experienceYears ? `${adv.experienceYears} yrs exp` : "Registered"} • {adv.location?.city || adv.city || "India"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Advisor Detail Column */}
        <div className="lg:col-span-3">
          {selectedAdvisor ? (
            <motion.div
              key={selectedAdvisor.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm"
            >
              {/* Detail Header Banner */}
              <div
                className="p-5"
                style={{
                  background: "linear-gradient(135deg, #050a07, #0f2419)",
                  borderBottom: "1px solid rgba(255,255,255,0.08)",
                }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#1A5F3D] to-[#3FAF7D] flex items-center justify-center text-white text-lg font-bold shadow-md">
                      {(selectedAdvisor.fullName ?? "FA")
                        .split(" ")
                        .map((n: string) => n[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        {selectedAdvisor.fullName}
                      </h3>
                      <p className="text-xs text-emerald-300 font-medium flex items-center gap-1.5 mt-0.5">
                        <Building className="w-3.5 h-3.5" />
                        {selectedAdvisor.firmName || "Private Advisory Practice"}
                      </p>
                      <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                        <span className="flex items-center gap-1">
                          <Mail className="w-3 h-3 text-gray-500" /> {selectedAdvisor.email}
                        </span>
                        {(selectedAdvisor.mobile || selectedAdvisor.phone) && (
                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3 text-gray-500" /> {selectedAdvisor.mobile || selectedAdvisor.phone}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0">{getStatusBadge(selectedAdvisor.approvalStatus)}</div>
                </div>
              </div>

              {/* Action Banner (Primary Requirement: Approve / Reject / Suspend) */}
              <div className="p-5 border-b border-gray-100 bg-gray-50/70">
                {selectedAdvisor.approvalStatus === "pending" && (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm font-bold text-amber-900">Compliance Verification Required</p>
                        <p className="text-xs text-amber-800/90 mt-1">
                          Review the advisor's regulatory license (SEBI/AMFI/ARN) and professional credentials below. Approving will authorize client roster access and notify the advisor via email.
                        </p>
                        <div className="flex flex-wrap items-center gap-2.5 mt-3.5">
                          <button
                            onClick={() => handleApprove(selectedAdvisor.id, selectedAdvisor.fullName)}
                            disabled={actionLoading}
                            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer disabled:opacity-50"
                          >
                            <Check className="w-4 h-4" />
                            Approve Advisor
                          </button>
                          <button
                            onClick={() =>
                              setRejectionModal({
                                open: true,
                                advisorId: selectedAdvisor.id,
                                advisorName: selectedAdvisor.fullName,
                                reason: "",
                              })
                            }
                            disabled={actionLoading}
                            className="flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer disabled:opacity-50"
                          >
                            <XCircle className="w-4 h-4" />
                            Reject Application
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {selectedAdvisor.approvalStatus === "approved" && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      <div>
                        <p className="text-xs font-bold text-emerald-900">Authorized Financial Advisor</p>
                        <p className="text-[11px] text-emerald-700">
                          Account is active with full access to client management tools and webinars.
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        setSuspensionModal({
                          open: true,
                          advisorId: selectedAdvisor.id,
                          advisorName: selectedAdvisor.fullName,
                          reason: "",
                        })
                      }
                      disabled={actionLoading}
                      className="px-3 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg text-xs font-semibold transition-all self-start sm:self-auto cursor-pointer"
                    >
                      Suspend Practice
                    </button>
                  </div>
                )}

                {selectedAdvisor.approvalStatus === "rejected" && (
                  <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-rose-900">Application Rejected</p>
                      <p className="text-xs text-rose-700 mt-0.5">
                        Reason: {selectedAdvisor.rejectionReason || "Credentials verification could not be validated."}
                      </p>
                    </div>
                    <button
                      onClick={() => handleApprove(selectedAdvisor.id, selectedAdvisor.fullName)}
                      disabled={actionLoading}
                      className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer self-start sm:self-auto"
                    >
                      Re-Approve Advisor
                    </button>
                  </div>
                )}

                {selectedAdvisor.approvalStatus === "suspended" && (
                  <div className="p-4 rounded-xl bg-gray-100 border border-gray-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-gray-900">Practice Suspended</p>
                      <p className="text-xs text-gray-600 mt-0.5">
                        Reason: {selectedAdvisor.suspensionReason || "Administrative hold applied."}
                      </p>
                    </div>
                    <button
                      onClick={() => handleApprove(selectedAdvisor.id, selectedAdvisor.fullName)}
                      disabled={actionLoading}
                      className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer self-start sm:self-auto"
                    >
                      Lift Suspension & Re-Authorize
                    </button>
                  </div>
                )}
              </div>

              {/* Advisor Information Grid */}
              <div className="p-5 space-y-5">
                {/* Credentials & Firm Details */}
                <div>
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
                    Professional Registration & Credentials
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
                      <p className="text-[11px] font-semibold text-gray-500 mb-1 flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-[#1A5F3D]" />
                        SEBI / AMFI Registration No.
                      </p>
                      <p className="text-sm font-mono font-bold text-gray-900">
                        {selectedAdvisor.licenseNumber || "Not Provided"}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
                      <p className="text-[11px] font-semibold text-gray-500 mb-1 flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5 text-blue-600" />
                        Experience
                      </p>
                      <p className="text-sm font-bold text-gray-900">
                        {selectedAdvisor.experienceYears ? `${selectedAdvisor.experienceYears} Years` : "—"}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
                      <p className="text-[11px] font-semibold text-gray-500 mb-1 flex items-center gap-1.5">
                        <Building className="w-3.5 h-3.5 text-amber-600" />
                        Registered Practice Firm
                      </p>
                      <p className="text-sm font-bold text-gray-900">
                        {selectedAdvisor.firmName || "Private Wealth Practice"}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-gray-50 border border-gray-200">
                      <p className="text-[11px] font-semibold text-gray-500 mb-1 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-rose-600" />
                        Operating Location
                      </p>
                      <p className="text-sm font-bold text-gray-900">
                        {selectedAdvisor.location?.city || selectedAdvisor.city || "National"}
                        {(selectedAdvisor.location?.state || selectedAdvisor.state) ? `, ${selectedAdvisor.location?.state || selectedAdvisor.state}` : ""}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Specializations */}
                <div>
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
                    Advisory Specializations
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {Array.isArray(selectedAdvisor.specializations) && selectedAdvisor.specializations.length > 0 ? (
                      selectedAdvisor.specializations.map((spec: string, idx: number) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 bg-emerald-50 text-[#1A5F3D] border border-emerald-200 rounded-lg text-xs font-medium"
                        >
                          {spec}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-gray-400 italic">Comprehensive Wealth & Financial Advisory</span>
                    )}
                  </div>
                </div>

                {/* Professional Statement / Bio */}
                <div>
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
                    Professional Background & Bio
                  </h4>
                  <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-700 leading-relaxed">
                    {selectedAdvisor.bio || (
                      <span className="text-gray-400 italic">No biographical statement provided.</span>
                    )}
                  </div>
                </div>

                {/* Metadata Timestamps */}
                <div className="pt-3 border-t border-gray-100 grid grid-cols-2 text-xs text-gray-500">
                  <div>
                    <span className="text-gray-400">Application Submitted: </span>
                    <span className="font-medium text-gray-700">
                      {selectedAdvisor.createdAt ? new Date(selectedAdvisor.createdAt).toLocaleDateString() : "—"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400">Email Verification: </span>
                    <span className={`font-semibold ${selectedAdvisor.isEmailVerified ? "text-emerald-600" : "text-amber-600"}`}>
                      {selectedAdvisor.isEmailVerified ? "Verified" : "Pending"}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center shadow-sm">
              <Briefcase className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-gray-800">Select an Advisor</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1">
                Choose an application from the roster on the left to inspect credentials, licensing, and approve or reject practice authorization.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Rejection Reason Modal */}
      <AnimatePresence>
        {rejectionModal.open && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-white rounded-2xl p-6 shadow-2xl border border-gray-200"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-rose-600">
                  <XCircle className="w-5 h-5" />
                  <h3 className="text-base font-bold text-gray-900">Reject Advisor Application</h3>
                </div>
                <button
                  onClick={() => setRejectionModal({ open: false, advisorId: null, advisorName: "", reason: "" })}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs text-gray-600 mb-4">
                Provide a reason for rejecting <span className="font-bold">{rejectionModal.advisorName}</span>. This message will be recorded in the compliance audit trail and sent to the applicant.
              </p>

              <textarea
                value={rejectionModal.reason}
                onChange={(e) => setRejectionModal((prev) => ({ ...prev, reason: e.target.value }))}
                placeholder="E.g., Invalid SEBI registration number, ARN expired, or credentials could not be validated..."
                rows={4}
                className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/10 mb-4 resize-none"
              />

              <div className="flex items-center justify-end gap-2.5">
                <button
                  onClick={() => setRejectionModal({ open: false, advisorId: null, advisorName: "", reason: "" })}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={submitReject}
                  disabled={actionLoading || !rejectionModal.reason.trim()}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition-all shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  {actionLoading ? "Rejecting..." : "Confirm Rejection"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Suspension Reason Modal */}
      <AnimatePresence>
        {suspensionModal.open && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-white rounded-2xl p-6 shadow-2xl border border-gray-200"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-amber-600">
                  <AlertTriangle className="w-5 h-5" />
                  <h3 className="text-base font-bold text-gray-900">Suspend Advisor Practice</h3>
                </div>
                <button
                  onClick={() => setSuspensionModal({ open: false, advisorId: null, advisorName: "", reason: "" })}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs text-gray-600 mb-4">
                Specify the compliance or administrative reason for suspending <span className="font-bold">{suspensionModal.advisorName}</span>.
              </p>

              <textarea
                value={suspensionModal.reason}
                onChange={(e) => setSuspensionModal((prev) => ({ ...prev, reason: e.target.value }))}
                placeholder="E.g., Temporary regulatory license audit, client complaints, or pending verification..."
                rows={4}
                className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/10 mb-4 resize-none"
              />

              <div className="flex items-center justify-end gap-2.5">
                <button
                  onClick={() => setSuspensionModal({ open: false, advisorId: null, advisorName: "", reason: "" })}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={submitSuspend}
                  disabled={actionLoading || !suspensionModal.reason.trim()}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl transition-all shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  {actionLoading ? "Suspending..." : "Confirm Suspension"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
