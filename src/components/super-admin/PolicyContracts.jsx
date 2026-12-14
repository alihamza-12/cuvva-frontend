import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Calendar, FileText, Trash2 } from "lucide-react";
import ConfirmDeleteModal from "../common/ConfirmDeleteModal";

export default function PolicyContracts({
  policies = [],
  onRefresh,
  axiosInstance,
  goShorty = false,
}) {
  const navigate = useNavigate();

  // Search across policy number, customer details, vehicle and card marker.
  const [query, setQuery] = useState("");

  // Nothing is deleted until the modal's Confirm Delete is pressed.
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    setDeleteError("");
    try {
      await axiosInstance.delete(`${goShorty ? "/api/goshorty-policies" : "/api/policies"}/${deleteTarget._id}`);
      setDeleteTarget(null);
      if (onRefresh) onRefresh();
    } catch (error) {
      setDeleteError(
        error?.response?.data?.message || "Failed to delete this policy.",
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  const filteredPolicies = useMemo(() => {
    const q = (query || "").trim().toLowerCase();
    if (!q) return policies;

    return policies.filter((p) => {
      const haystack = [
        p?._id,
        p?.policyNumber,
        p?.quoteReference,
        p?.customerId?.fullName,
        p?.customerId?.email,
        p?.customerId?.phone,
        p?.customerId?.lastFourDigits,
        p?.vehicleId?.registration,
        p?.vehicleId?.make,
        p?.vehicleId?.model,
        p?.policyType,
        p?.coverageType,
        p?.underwriter,
        p?.status,
        p?.cardLast4,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [policies, query]);

  const formatDateString = (rawDate) => {
    if (!rawDate) return "N/A";
    return new Date(rawDate).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="grid w-full grid-cols-1 gap-8 text-xs animate-fadeIn">

      <div className="w-full bg-[#0d0f1d] border border-[#1e2238] rounded-2xl p-4 md:p-6 shadow-xl overflow-x-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold tracking-wide text-white">
              {goShorty ? "GoShorty Policy Feed" : "Global Platform Policy Feed"}
            </h3>
            <p className="text-[11px] text-[#6b7280]">
              Live validation view across instantiated active risk coverage
              profiles.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 bg-white/5 border border-[#1e2238] rounded-lg text-[10px] text-gray-400 font-mono">
              Count: {policies.length}
            </span>
            {query ? (
              <span className="px-2.5 py-1 bg-white/5 border border-[#1e2238] rounded-lg text-[10px] text-gray-400 font-mono">
                Filtered: {filteredPolicies.length}
              </span>
            ) : null}
          </div>
        </div>

        <div className="mb-4 space-y-1">
          <label className="text-[10px] font-bold text-[#8a8fbc] uppercase tracking-wider">
            Search
          </label>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Policy number, customer name, email, phone, vehicle, card, status..."
            className="w-full bg-white/5 border border-[#1e2238] rounded-xl py-2.5 px-3 text-white outline-none focus:border-[#644aff]"
          />
        </div>

        <div className="space-y-3">
          {filteredPolicies.length === 0 ? (
            <div className="text-center py-16 text-[#6b7280] font-medium tracking-wide">
              No insurance policies match your search.
            </div>
          ) : (
            filteredPolicies.map((p) => (
              <div
                key={p._id}
                className="w-full text-left p-4.5 bg-[#060814]/60 border border-[#1e2238] rounded-xl pace-y-3 cursor-pointer hover:border-[#3b4263] hover:ring-1 hover:ring-[#3b4263]/50 transition-all duration-300"
                onClick={() => navigate(`${goShorty ? "/admin/goshorty-policies" : "/admin/policies"}/${p._id}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    navigate(`${goShorty ? "/admin/goshorty-policies" : "/admin/policies"}/${p._id}`);
                  }
                }}
              >
        
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText size={14} className="text-[#644aff] shrink-0" />
                    <span className="text-[#8a8fbc] font-bold font-mono text-[11px] break-all">
                      {goShorty ? `Policy: ${p.policyNumber} · Quote: ${p.quoteReference}` : `ID: ${p._id}`}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 bg-purple-500/10 border border-purple-500/20 text-[#8a8fbc] font-bold rounded text-[9px] uppercase tracking-wide">
                      {p.policyType || "Short Term"}
                    </span>
                    <span className="px-2 py-0.5 bg-blue-500/10 border border-blue-500/20 text-cyan-400 font-bold rounded text-[9px] uppercase tracking-wide">
                      {p.coverageType || "Comprehensive"}
                    </span>
                    <span className="px-2.5 py-0.5 bg-green-500/10 border border-green-500/20 text-green-400 font-extrabold rounded text-xs inline-flex items-center">
                      £{Number(p.premiumAmount).toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setDeleteError("");
                        setDeleteTarget(p);
                      }}
                      className="px-2.5 py-1 bg-red-500/10 hover:bg-red-600 border border-red-500/30 hover:border-red-500 text-red-400 hover:text-white font-bold rounded text-[9px] uppercase tracking-wide transition-all inline-flex items-center gap-1"
                      aria-label="Delete policy"
                    >
                      <Trash2 size={11} />
                      Delete
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 bg-white/[0.01] border border-white/5 rounded-xl text-[#8a8fbc] text-[11px]">
                  <div className="space-y-0.5">
                    <span className="text-[9px] uppercase font-bold text-[#6b7280] block tracking-wide">
                      Assigned Driver
                    </span>
                    <div className="font-semibold text-white">
                      {p.customerId?.fullName || "Deleted Driver Context"}
                    </div>
                    <div className="text-[10px] text-[#6b7280] break-all md:truncate">
                      {p.customerId?.email || "N/A"}
                    </div>
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[9px] uppercase font-bold text-[#6b7280] block tracking-wide">
                      Covered Vehicle Asset
                    </span>
                    {p.vehicleId ? (
                      <div>
                        <span className="px-1.5 py-0.5 bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 font-mono font-bold rounded text-[10px] tracking-wider inline-block mr-2">
                          {p.vehicleId.registration}
                        </span>
                        <span className="font-medium text-white">
                          {p.vehicleId.make} {p.vehicleId.model}
                        </span>
                      </div>
                    ) : (
                      <span className="italic font-medium text-red-400">
                        Core Catalog Reference Missing
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between text-[11px] text-[#6b7280] pt-1.5 border-t border-white/5 gap-3">
                  <div className="flex flex-wrap items-center gap-1 font-medium text-gray-300">
                    <Calendar size={13} className="text-[#644aff]" />
                    <span>
                      {formatDateString(p.startDate)} ({p.startTime})
                    </span>
                    <span className="text-[#6b7280] px-1">➔</span>
                    <span>
                      {formatDateString(p.endDate)} ({p.endTime})
                    </span>
                  </div>

                  {p.createdBy && (
                    <div className="text-[10px] text-right bg-white/5 px-2 py-0.5 rounded border border-white/5">
                      <span className="text-gray-500">Issued By: </span>
                      <span className="font-medium text-gray-300">
                        {p.createdBy.fullName}
                      </span>
                      <span className="text-[9px] text-[#644aff] ml-1 uppercase tracking-wider font-bold">
                        ({p.createdBy.role})
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Delete policy"
        message="The policy will be permanently removed from the database."
        itemLabel={deleteTarget?.policyNumber || deleteTarget?._id || ""}
        details={
          deleteTarget
            ? [
                `Driver: ${deleteTarget.customerId?.fullName || "N/A"}`,
                `Vehicle: ${deleteTarget.vehicleId?.registration || "N/A"}`,
              ]
            : []
        }
        loading={deleteLoading}
        error={deleteError}
        onCancel={() => {
          setDeleteTarget(null);
          setDeleteError("");
        }}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
