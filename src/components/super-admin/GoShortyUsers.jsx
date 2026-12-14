import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";
import AccountManagement from "./AccountManagement";

// Use the same directory and edit/status/delete controls as Account Controls,
// but exclusively the dedicated, creator-scoped GoShorty API.
export default function GoShortyUsers({ axiosInstance }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState(null);
  const [detailError, setDetailError] = useState("");
  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const all = []; let page = 1, total;
      do {
        const { data } = await axiosInstance.get("/api/management/goshorty-users", { params: { page, directory: "1" } });
        all.push(...data.users); total = data.total; page++;
        if (!data.users.length) break;
      } while (all.length < total);
      setUsers(all);
    } catch (err) { setError(err.response?.data?.message || "Unable to load GoShorty accounts."); }
    finally { setLoading(false); }
  }, [axiosInstance]);
  useEffect(() => { refresh(); }, [refresh]);
  const view = async id => {
    setDetail({ loading: true }); setDetailError("");
    try { const { data } = await axiosInstance.get(`/api/management/goshorty-users/${id}`); setDetail(data.user); }
    catch (err) { setDetailError(err.response?.data?.message || "Unable to load account details."); setDetail({}); }
  };
  const value = v => v == null || v === "" ? "—" : String(v);
  const date = v => v && !Number.isNaN(new Date(v).getTime()) ? new Date(v).toLocaleString("en-GB") : "—";
  const rows = detail && !detail.loading ? [
    ["Client reference", detail.clientReference], ["Name", detail.fullName], ["Email", detail.email], ["Role", detail.role], ["Status", detail.status],
    ["Phone", detail.phone], ["Additional phones", detail.additionalPhones?.join(", ")],
    ["Date of birth", detail.dateOfBirth && new Date(detail.dateOfBirth).toLocaleDateString("en-GB")],
    ["Gender", detail.gender], ["Driving licence", detail.drivingLicenceNumber],
    ["Address", detail.address && [detail.address.line1, detail.address.line2, detail.address.city, detail.address.county, detail.address.postcode, detail.address.country].filter(Boolean).join(", ")],
    ["Card last four digits", detail.lastFourDigits], ["Created by", detail.createdBy?.fullName],
    ["Created", date(detail.createdAt)], ["Expires", date(detail.expiresAt)],
    ["Suspended until", date(detail.suspendedUntil)], ["Suspended by", detail.suspendedBy?.fullName],
  ] : [];
  return <>
    {error && <div role="alert" className="mb-3 text-sm text-red-400">{error} <button onClick={refresh} className="underline">Retry</button></div>}
    {loading && <p className="mb-3 text-xs text-[#8a8fbc]" role="status">Loading GoShorty accounts…</p>}
    <AccountManagement subAdmins={users.filter(u => u.role === "Sub Admin")} customers={users.filter(u => u.role === "Customer")} axiosInstance={axiosInstance} onRefresh={refresh} goShorty onViewDetails={view} />
    {detail && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 md:items-center md:p-4" role="dialog" aria-modal="true" aria-label="GoShorty account details" onClick={() => setDetail(null)}>
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-t-3xl border border-[#1e2238] bg-[#0d0f1d] p-6 text-white md:rounded-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center border-b border-[#1e2238] pb-4"><h2 className="text-xl font-bold">Account Details</h2><button type="button" onClick={() => setDetail(null)} aria-label="Close details"><X size={20}/></button></div>
        {detail.loading ? <p className="mt-4 text-sm text-[#8a8fbc]">Loading…</p> : detailError ? <p role="alert" className="mt-4 text-sm text-red-400">{detailError}</p> : <dl className="grid gap-4 mt-5 sm:grid-cols-2">{rows.map(([label, v]) => <div key={label}><dt className="text-[10px] font-bold uppercase tracking-wider text-[#8a8fbc]">{label}</dt><dd className="mt-1 text-sm break-words">{value(v)}</dd></div>)}</dl>}
        <p className="mt-6 text-xs text-[#8a8fbc]">GoShorty Sub Admin sign-in is not available yet.</p>
      </div>
    </div>}
  </>;
}
