import {useCallback,useEffect,useState} from 'react';
import PolicyContracts from './PolicyContracts';
export default function GoShortyPolicies({axiosInstance}) {
 const [policies,setPolicies]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 const refresh=useCallback(async()=>{setLoading(true);setError('');try{const r=await axiosInstance.get('/api/goshorty-policies');setPolicies(r.data.policies||[])}catch(e){setError(e.response?.data?.message||'Unable to load GoShorty policies.')}finally{setLoading(false)}},[axiosInstance]);
 useEffect(()=>{refresh()},[refresh]);
 return <>{error&&<p role="alert" className="text-red-400">{error} <button onClick={refresh}>Retry</button></p>}{loading&&<p role="status">Loading GoShorty policies…</p>}<PolicyContracts policies={policies} onRefresh={refresh} axiosInstance={axiosInstance} goShorty/></>;
}
