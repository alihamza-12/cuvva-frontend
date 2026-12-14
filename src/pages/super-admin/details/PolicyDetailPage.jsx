import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, FileText, Car, User, ShieldAlert, Trash2 } from "lucide-react";

import Sidebar from "../../../components/super-admin/Sidebar";
import { deletePolicy, getPolicyById } from "../../../app/api/policyApi";
import { httpClient } from "../../../app/api/httpClient";
import { updatePolicyById } from "../../../app/api/policyUpdateApi";
import CurrencyInput from "../../../components/common/CurrencyInput";
import MaskedDateInput from "../../../components/common/MaskedDateInput";
import MaskedTimeInput from "../../../components/common/MaskedTimeInput";
import ConfirmDeleteModal from "../../../components/common/ConfirmDeleteModal";

export default function PolicyDetailPage({ goShorty = false }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Delete flow — nothing happens until Confirm Delete is pressed.
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [policy, setPolicy] = useState(null);
  const [updating, setUpdating] = useState(false);
  const goShortyUpdateLock = useRef(false);
  const [updateError, setUpdateError] = useState("");
  const [updateSuccess, setUpdateSuccess] = useState("");

  const [editForm, setEditForm] = useState({
    premiumAmount: "",
    excess: "500",
    startDate: "",
    endDate: "",
    startTime: "",
    endTime: "",
    policyType: "Temporary Car",
    coverageType: "Comprehensive",
    underwriter: "Wakam",
    status: "Upcoming",
    internalNotes: "",
  });

  const isEditMode =
    new URLSearchParams(goShorty ? location.search : window.location.search).get("edit") === "1";

  useEffect(() => {
    let mounted = true;

    const fetchPolicy = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await (goShorty ? httpClient.get(`/api/goshorty-policies/${id}`) : getPolicyById(id));
        if (!mounted) return;
        setPolicy(res.data?.policy || null);
      } catch (err) {
        if (!mounted) return;
        // A 404 here usually means the retention sweep removed the policy
        // 20 days after its cover ended, so say that plainly instead of
        // showing a generic failure.
        setError(
          err.response?.status === 404
            ? (goShorty ? "This GoShorty policy is not available." : "This policy is no longer available. It may have been removed automatically 20 days after its cover ended.")
            : err.response?.data?.message || "Failed to load policy detail.",
        );
      } finally {
        if (!mounted) return;
        setLoading(false);
      }
    };

    fetchPolicy();

    return () => {
      mounted = false;
    };
  }, [id, goShorty]);

  useEffect(() => {
    if (!policy) return;
    setEditForm({
      premiumAmount: Number(policy.premiumAmount),
      excess: policy.excess ?? 500,
      startDate: policy.startDate
        ? new Date(policy.startDate).toISOString().split("T")[0]
        : "",
      endDate: policy.endDate
        ? new Date(policy.endDate).toISOString().split("T")[0]
        : "",
      startTime: policy.startTime || "",
      endTime: policy.endTime || "",
      policyType: policy.policyType || "Temporary Car",
      coverageType: policy.coverageType || "Comprehensive",
      underwriter: policy.underwriter || "Wakam",
      status: policy.status || "Upcoming",
      internalNotes: policy.internalNotes || "",
    });
  }, [policy]);

  const formatDate = (d) => {
    if (!d) return "N/A";
    try {
      return new Date(d).toISOString().split("T")[0];
    } catch {
      return "N/A";
    }
  };

  const statusPill = (status) => {
    const safe = status || "Upcoming";
    return (
      <span
        className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-extrabold tracking-wide uppercase border ${
          safe === "Active"
            ? "bg-green-500/10 text-green-400 border-green-500/20"
            : safe === "Upcoming"
              ? "bg-purple-500/10 text-purple-300 border-purple-500/20"
              : "bg-red-500/10 text-red-400 border-red-500/20"
        }`}
      >
        {safe}
      </span>
    );
  };

  const handleUpdatePolicy = async (e) => {
    e.preventDefault();
    if (!policy?._id || (goShorty && goShortyUpdateLock.current)) return;
    if (goShorty) goShortyUpdateLock.current = true;

    setUpdating(true);
    setUpdateError("");
    setUpdateSuccess("");

    try {
      const payload = {
        premiumAmount: editForm.premiumAmount,
        excess: editForm.excess,
        startDate: editForm.startDate,
        endDate: editForm.endDate,
        startTime: editForm.startTime,
        endTime: editForm.endTime,
        policyType: editForm.policyType,
        coverageType: editForm.coverageType,
        underwriter: editForm.underwriter,
        status: editForm.status,
        internalNotes: editForm.internalNotes,
      };

      const res = await (goShorty ? httpClient.patch(`/api/goshorty-policies/${policy._id}`, payload) : updatePolicyById(policy._id, payload));
      setUpdateSuccess(res.data?.message || "Policy updated successfully.");

      if (goShorty) {
        // PATCH already succeeded. A failed follow-up GET must not imply the
        // save failed or encourage another email-producing submission.
        if (res.data?.policy) {
          setPolicy(res.data.policy);
        } else {
          try {
            const refreshed = await httpClient.get(`/api/goshorty-policies/${policy._id}`);
            if (refreshed.data?.policy) setPolicy(refreshed.data.policy);
            else setUpdateSuccess("Policy saved. Refresh the page to see the latest details.");
          } catch {
            setUpdateSuccess("Policy saved. Refresh the page to see the latest details.");
          }
        }
        navigate({ pathname: location.pathname, search: "" }, { replace: true, state: null });
      } else {
        const refreshed = await getPolicyById(policy._id);
        setPolicy(refreshed.data?.policy || null);
      }
    } catch (err) {
      setUpdateError(goShorty && !err.response ? "The save result is unknown. Refresh the policy and check its details before trying again." : (err.response?.data?.message || "Failed to update policy."));
    } finally {
      if (goShorty) goShortyUpdateLock.current = false;
      setUpdating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060814] text-white flex">
      <div className="hidden lg:block">
        <Sidebar
          activeTab={"accounts"}
          setActiveTab={() => {}}
          user={{
            fullName: policy?.createdBy?.fullName || "Super Admin",
            role: "Super Admin",
          }}
          onLogout={() => {}}
        />
      </div>

      <div className="flex-1 w-full p-4 space-y-6 pb-28 md:p-10 md:pb-24 lg:pb-10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 px-3 py-2 min-h-[44px] rounded-xl bg-white/5 border border-[#1e2238] hover:bg-white/10 text-xs uppercase tracking-wider font-bold"
          >
            <ArrowLeft size={14} /> Back
          </button>
          <h1 className="text-sm font-bold tracking-wider uppercase text-[#8a8fbc]">
            Policy Detail
          </h1>
        </div>

        {goShorty && !updateSuccess && location.state?.goShortyNotice && <div role="status" className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">{location.state.goShortyNotice}</div>}
        {goShorty && !isEditMode && updateSuccess && <div role="status" className="rounded-xl border border-green-500/30 bg-green-500/10 p-3 text-xs text-green-300">{updateSuccess}</div>}
        {goShorty && <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">Administrative record only. Insurer integration and approved GoShorty policy documents are not connected.</div>}
        {loading && (
          <div className="text-xs text-[#8a8fbc] animate-pulse">
            Loading policy record...
          </div>
        )}

        {!loading && error && (
          <div className="inline-flex items-center gap-2 p-4 text-xs font-semibold text-red-400 border rounded-2xl border-red-500/20 bg-red-500/10">
            <ShieldAlert size={14} /> {error}
          </div>
        )}

        {!loading && !error && policy && (
          <div className="space-y-5">
            <div className="bg-[#0d0f1d] border border-[#1e2238] rounded-2xl p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="p-2.5 bg-white/5 border border-white/5 rounded-xl text-[#644aff]">
                      <FileText size={18} />
                    </div>
                    <div>
                      <div className="text-[11px] text-[#8a8fbc] font-mono uppercase tracking-wider break-all">
                        {policy.policyNumber ? policy.policyNumber : policy._id}
                        {goShorty && <div>Quote reference: {policy.quoteReference}</div>}
                      </div>
                      <div className="mt-1 text-sm font-bold text-white">
                        {policy.policyType || "Short Term"} •{" "}
                        {policy.coverageType || "Comprehensive"}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {statusPill(policy.status)}
                  {!isEditMode ? (
                    <button
                      type="button"
                      className="px-3 py-2 rounded-xl bg-[#644aff]/10 border border-[#644aff]/30 hover:bg-[#644aff]/20 text-xs uppercase tracking-wider font-bold"
                      onClick={() => {
                        if (goShorty) { setUpdateSuccess(""); setUpdateError(""); }
                        navigate(`?edit=1`);
                      }}
                    >
                      Edit Policy
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="px-3 py-2 rounded-xl bg-white/5 border border-[#1e2238] hover:bg-white/10 text-xs uppercase tracking-wider font-bold"
                      onClick={() => navigate(`?`)}
                    >
                      Cancel
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError("");
                      setDeleteOpen(true);
                    }}
                    className="px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/30 hover:bg-red-600 hover:border-red-500 hover:text-white text-red-400 text-xs uppercase tracking-wider font-bold inline-flex items-center gap-1.5"
                    aria-label="Delete policy"
                  >
                    <Trash2 size={13} />
                    Delete
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 mt-4 md:grid-cols-2">
                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#8a8fbc]">
                    Assigned Driver (Customer)
                  </div>
                  <div className="flex items-center gap-2">
                    <User size={14} className="text-[#6b7280]" />
                    <div className="text-xs font-semibold text-white">
                      {policy.customerId?.fullName || "N/A"}
                    </div>
                  </div>
                  <div className="text-[11px] text-[#6b7280]">
                    {policy.customerId?.email || "N/A"}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#8a8fbc]">
                    Covered Vehicle Asset
                  </div>
                  {policy.vehicleId ? (
                    <div>
                      <div className="flex items-center gap-2">
                        <Car size={14} className="text-[#6b7280]" />
                        <div className="text-xs font-semibold text-white">
                          {policy.vehicleId.make} {policy.vehicleId.model}
                        </div>
                      </div>
                      <div className="mt-1 text-[11px] text-[#6b7280]">
                        Registration: {policy.vehicleId.registration}
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs italic text-red-400">
                      Missing vehicle reference
                    </div>
                  )}
                </div>

                <div className="space-y-1 md:col-span-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#8a8fbc]">
                    Coverage Window
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6b7280]">
                    <span className="px-2.5 py-1 bg-white/[0.04] border border-white/5 rounded-lg">
                      {formatDate(policy.startDate)} • {policy.startTime}
                    </span>
                    <span className="text-[#644aff] font-bold">→</span>
                    <span className="px-2.5 py-1 bg-white/[0.04] border border-white/5 rounded-lg">
                      {formatDate(policy.endDate)} • {policy.endTime}
                    </span>
                  </div>
                </div>

                {!isEditMode && (
                  <>
                    <div className="space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#8a8fbc]">
                        Premium Amount
                      </div>
                      <div className="text-xs font-semibold text-white">
                        £
                        {typeof policy.premiumAmount === "number" ||
                        policy.premiumAmount
                          ? Number(policy.premiumAmount).toFixed(2)
                          : ""}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#8a8fbc]">
                        Excess
                      </div>
                      <div className="text-xs font-semibold text-white">
                        £{Number(policy.excess ?? 500).toFixed(2)}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#8a8fbc]">
                        Underwriter
                      </div>
                      <div className="text-xs font-semibold text-white">
                        {policy.underwriter || "N/A"}
                      </div>
                    </div>

                    <div className="space-y-1 md:col-span-2">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#8a8fbc]">
                        Internal Notes
                      </div>
                      <div className="text-xs text-[#6b7280]">
                        {policy.internalNotes ? policy.internalNotes : "—"}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {isEditMode ? (
              <form
                onSubmit={handleUpdatePolicy}
                className="bg-[#0d0f1d] border border-[#1e2238] rounded-2xl p-6"
              >
                <h3 className="mb-3 text-xs font-bold tracking-wider text-white uppercase">
                  Update Policy
                </h3>

                {updateError && (
                  <div className="flex items-center gap-2 p-3 mb-3 text-xs text-red-400 border bg-red-500/10 border-red-500/20 rounded-xl">
                    {updateError}
                  </div>
                )}
                {updateSuccess && (
                  <div className="flex items-center gap-2 p-3 mb-3 text-xs text-green-400 border bg-green-500/10 border-green-500/20 rounded-xl">
                    {updateSuccess}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-1">
                    <CurrencyInput
                      label="Premium Amount (£)"
                      value={editForm.premiumAmount}
                      onChange={(v) =>
                        setEditForm({ ...editForm, premiumAmount: v })
                      }
                      required
                      accentClass="focus:border-[#644aff]"
                    />
                  </div>

                  <div className="space-y-1">
                    <CurrencyInput
                      label="Excess (£)"
                      value={editForm.excess}
                      onChange={(v) =>
                        setEditForm({ ...editForm, excess: v })
                      }
                      required
                      accentClass="focus:border-[#644aff]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#8a8fbc]">
                      Status
                    </label>
                    <select
                      value={editForm.status}
                      onChange={(e) =>
                        setEditForm({ ...editForm, status: e.target.value })
                      }
                      className="w-full min-h-[44px] bg-[#0d0f1d] border border-[#1e2238] rounded-xl p-2 text-white outline-none focus:border-[#644aff]"
                    >
                      <option value="Upcoming">Upcoming</option>
                      <option value="Active">Active</option>
                      <option value="Expired">Expired</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>

                  <MaskedDateInput
                    label="Start Date"
                    value={editForm.startDate}
                    onChange={(v) => setEditForm({ ...editForm, startDate: v })}
                    required
                    accentClass="focus:border-[#644aff]"
                  />

                  <div className="space-y-1">
                    <MaskedTimeInput
                      label="Start Time (HH:MM)"
                      value={editForm.startTime}
                      onChange={(v) =>
                        setEditForm({ ...editForm, startTime: v })
                      }
                      required
                      accentClass="focus:border-[#644aff]"
                    />
                  </div>

                  <MaskedDateInput
                    label="End Date"
                    value={editForm.endDate}
                    onChange={(v) => setEditForm({ ...editForm, endDate: v })}
                    required
                    accentClass="focus:border-[#644aff]"
                  />

                  <div className="space-y-1">
                    <MaskedTimeInput
                      label="End Time (HH:MM)"
                      value={editForm.endTime}
                      onChange={(v) => setEditForm({ ...editForm, endTime: v })}
                      required
                      accentClass="focus:border-[#644aff]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#8a8fbc]">
                      Policy Type
                    </label>
                    <select
                      value={editForm.policyType}
                      onChange={(e) =>
                        setEditForm({ ...editForm, policyType: e.target.value })
                      }
                      className="w-full min-h-[44px] bg-[#0d0f1d] border border-[#1e2238] rounded-xl p-2 text-white outline-none focus:border-[#644aff]"
                    >
                      <option value="Temporary Car">Temporary Car</option>
                      <option value="Temporary Van">Temporary Van</option>
                      <option value="Learner Driver">Learner Driver</option>
                      <option value="Impound">Impound</option>
                      <option value="Motorhome">Motorhome</option>
                      <option value="Drive Away">Drive Away</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#8a8fbc]">
                      Coverage Type
                    </label>
                    <select
                      value={editForm.coverageType}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          coverageType: e.target.value,
                        })
                      }
                      className="w-full min-h-[44px] bg-[#0d0f1d] border border-[#1e2238] rounded-xl p-2 text-white outline-none focus:border-[#644aff]"
                    >
                      <option value="Comprehensive">Comprehensive</option>
                      <option value="Third Party Only">Third Party Only</option>
                    </select>
                  </div>

                  <div className="space-y-1 md:col-span-2">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#8a8fbc]">
                      Underwriter
                    </label>
                    <select
                      value={editForm.underwriter}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          underwriter: e.target.value,
                        })
                      }
                      className="w-full min-h-[44px] bg-[#0d0f1d] border border-[#1e2238] rounded-xl p-2 text-white outline-none focus:border-[#644aff]"
                    >
                      <option value="Wakam">Wakam</option>
                      <option value="ERS Syndicate">ERS Syndicate</option>
                      <option value="Crawford">Crawford</option>
                    </select>
                  </div>

                  <div className="space-y-1 md:col-span-2">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#8a8fbc]">
                      Internal Notes
                    </label>
                    <textarea
                      rows={2}
                      value={editForm.internalNotes}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          internalNotes: e.target.value,
                        })
                      }
                      className="w-full min-h-[88px] bg-white/5 border border-[#1e2238] rounded-xl p-3 text-white outline-none resize-none focus:border-[#644aff]"
                      placeholder="Administrative internal notes (optional)"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={updating}
                  className="mt-4 w-full py-3 bg-[#644aff] hover:bg-[#523ad1] disabled:opacity-50 text-white font-bold rounded-xl uppercase tracking-wider transition-all shadow-lg shadow-[#644aff]/10"
                >
                  {updating ? "Updating Policy..." : "Save Changes"}
                </button>
              </form>
            ) : (
              <div className="bg-[#0d0f1d] border border-[#1e2238] rounded-2xl p-6">
                <h3 className="mb-3 text-xs font-bold tracking-wider text-white uppercase">
                  Metadata
                </h3>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#8a8fbc]">
                      Policy DB ID
                    </div>
                    <div className="font-mono text-xs text-white break-all">
                      {policy._id}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#8a8fbc]">
                      Issued By (CreatedBy)
                    </div>
                    <div className="text-xs text-[#6b7280]">
                      {policy.createdBy?.fullName
                        ? `${policy.createdBy.fullName} (${policy.createdBy.role})`
                        : "N/A"}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#8a8fbc]">
                      Created At
                    </div>
                    <div className="text-xs text-[#6b7280]">
                      {formatDate(policy.createdAt)}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#8a8fbc]">
                      Updated At
                    </div>
                    <div className="text-xs text-[#6b7280]">
                      {formatDate(policy.updatedAt)}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {!loading && !error && !policy && (
          <div className="text-xs text-[#8a8fbc]">No record found.</div>
        )}
      </div>

      <ConfirmDeleteModal
        open={deleteOpen}
        title="Delete policy"
        message="The policy will be permanently removed from the database."
        itemLabel={policy?.policyNumber || policy?._id || ""}
        details={
          policy
            ? [
                `Driver: ${policy.customerId?.fullName || "N/A"}`,
                `Vehicle: ${policy.vehicleId?.registration || "N/A"}`,
              ]
            : []
        }
        loading={deleteLoading}
        error={deleteError}
        onCancel={() => {
          setDeleteOpen(false);
          setDeleteError("");
        }}
        onConfirm={async () => {
          if (!policy?._id) return;
          setDeleteLoading(true);
          setDeleteError("");
          try {
            await (goShorty ? httpClient.delete(`/api/goshorty-policies/${policy._id}`) : deletePolicy(policy._id));
            setDeleteOpen(false);
            // The record is gone, so return to the list rather than sit on a
            // detail page for something that no longer exists.
            navigate(goShorty ? "/admin/dashboard?tab=goshorty-policies" : "/admin/dashboard?tab=policies", { replace: true });
          } catch (deleteErr) {
            setDeleteError(
              deleteErr?.response?.data?.message ||
                "Failed to delete this policy.",
            );
          } finally {
            setDeleteLoading(false);
          }
        }}
      />
    </div>
  );
}
