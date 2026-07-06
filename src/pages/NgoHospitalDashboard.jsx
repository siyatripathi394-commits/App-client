import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { Table, ShieldAlert, Award, Activity, HeartHandshake, Eye, Edit2, AlertCircle, CheckCircle, RefreshCw, Filter, ListCollapse, ChevronRight } from 'lucide-react';

const API_URL = "https://app-server-yqpg.onrender.com";

const NgoHospitalDashboard = () => {
  const { apiHeaders } = useAuth();
  
  // Data States
  const [emergencies, setEmergencies] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [loadingData, setLoadingData] = useState(true);

  // Filters State
  const [statusFilter, setStatusFilter] = useState('');
  const [urgencyFilter, setUrgencyFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  // Selected details modal/panel
  const [selectedIncident, setSelectedIncident] = useState(null);
  
  // Action state tracking
  const [submittingId, setSubmittingId] = useState(null);
  const [assignmentSelection, setAssignmentSelection] = useState({}); // { [emergencyId]: volunteerId }
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Load everything on mount and poll
  useEffect(() => {
    loadDashboardData();
    const interval = setInterval(fetchEmergenciesOnly, 6000); // Poll emergencies for live table updates
    return () => clearInterval(interval);
  }, []);

  const loadDashboardData = async () => {
    setLoadingData(true);
    setErrorMsg('');
    try {
      await Promise.all([
        fetchEmergenciesOnly(),
        fetchVolunteers()
      ]);
    } catch (e) {
      console.error(e);
      setErrorMsg('Failed to load active response data.');
    } finally {
      setLoadingData(false);
    }
  };

  const fetchEmergenciesOnly = async () => {
    try {
      const response = await fetch(`${API_URL}/api/emergencies`, {
        headers: apiHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setEmergencies(data);
      }
    } catch (e) {
      console.error("Error fetching emergencies:", e);
    }
  };

  const fetchVolunteers = async () => {
    try {
      const response = await fetch(`${API_URL}/api/auth/volunteers`, {
        headers: apiHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setVolunteers(data);
      }
    } catch (e) {
      console.error("Error fetching volunteers:", e);
    }
  };

  // Stats computation
  const totalActive = emergencies.filter(e => e.status !== 'Resolved').length;
  const resolvedCount = emergencies.filter(e => e.status === 'Resolved').length;
  const criticalCount = emergencies.filter(e => e.urgency === 'Critical' && e.status !== 'Resolved').length;

  // Filter logic
  const filteredEmergencies = emergencies.filter(item => {
    if (statusFilter && item.status !== statusFilter) return false;
    if (urgencyFilter && item.urgency !== urgencyFilter) return false;
    if (typeFilter && !item.type.toLowerCase().includes(typeFilter.toLowerCase())) return false;
    return true;
  });

  // Assign volunteer
  const handleAssignVolunteer = async (emergencyId) => {
    const volId = assignmentSelection[emergencyId];
    if (!volId) {
      setErrorMsg('Please select a volunteer from the list before assigning');
      return;
    }

    setErrorMsg('');
    setSuccessMsg('');
    setSubmittingId(emergencyId);

    try {
      const response = await fetch(`/api/emergencies/${emergencyId}/assign`, {
        method: 'PATCH',
        headers: apiHeaders(),
        body: JSON.stringify({ volunteerId: volId })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Assignment failed');
      }

      setSuccessMsg('Volunteer assigned successfully!');
      
      // Update selected incident detail panel if it matches
      if (selectedIncident && (selectedIncident.id === emergencyId || selectedIncident._id === emergencyId)) {
        const updated = await response.clone().json();
        setSelectedIncident(updated);
      }

      await fetchEmergenciesOnly();
    } catch (err) {
      setErrorMsg(err.message || 'Error assigning volunteer');
    } finally {
      setSubmittingId(null);
    }
  };

  // Change emergency status
  const handleUpdateStatus = async (emergencyId, newStatus) => {
    setErrorMsg('');
    setSuccessMsg('');
    setSubmittingId(emergencyId);

    try {
      const response = await fetch(`/api/emergencies/${emergencyId}/status`, {
        method: 'PATCH',
        headers: apiHeaders(),
        body: JSON.stringify({ status: newStatus })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Status update failed');
      }

      setSuccessMsg(`Status updated to ${newStatus}!`);

      // Update selected incident detail panel if it matches
      if (selectedIncident && (selectedIncident.id === emergencyId || selectedIncident._id === emergencyId)) {
        const updated = await response.clone().json();
        setSelectedIncident(updated);
      }

      await fetchEmergenciesOnly();
    } catch (err) {
      setErrorMsg(err.message || 'Error updating status');
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      {/* HEADER & SUMMARY BAR */}
      <div>
        <h2 className="text-xl font-extrabold tracking-tight text-white">NGO & Hospital Command Portal</h2>
        <p className="text-xs text-slate-400 mt-1">
          Monitor emergency broadcasts, assign resource personnel, and manage resolution states in real-time.
        </p>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-sm flex items-start gap-3">
          <CheckCircle className="h-5 w-5 shrink-0 text-emerald-400" />
          <p>{successMsg}</p>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm flex items-start gap-3">
          <AlertCircle className="h-5 w-5 shrink-0 text-rose-400" />
          <p>{errorMsg}</p>
        </div>
      )}

      {/* STATS CARDS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {/* Card 1: Critical */}
        <div className="glass-panel p-5 rounded-2xl border-l-4 border-l-rose-500 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Critical Cases</span>
            <span className="text-3xl font-extrabold text-white mt-1 block">{criticalCount}</span>
            <span className="text-[10px] text-slate-500 mt-1 block">Requires immediate responder dispatch</span>
          </div>
          <div className="h-12 w-12 rounded-xl bg-rose-500/10 flex items-center justify-center text-rose-400">
            <ShieldAlert className="h-6 w-6 animate-pulse" />
          </div>
        </div>

        {/* Card 2: Active */}
        <div className="glass-panel p-5 rounded-2xl border-l-4 border-l-blue-500 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Active Reports</span>
            <span className="text-3xl font-extrabold text-white mt-1 block">{totalActive}</span>
            <span className="text-[10px] text-slate-500 mt-1 block">Incidents awaiting resolution</span>
          </div>
          <div className="h-12 w-12 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400">
            <Activity className="h-6 w-6" />
          </div>
        </div>

        {/* Card 3: Resolved */}
        <div className="glass-panel p-5 rounded-2xl border-l-4 border-l-emerald-500 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Resolved Cases</span>
            <span className="text-3xl font-extrabold text-white mt-1 block">{resolvedCount}</span>
            <span className="text-[10px] text-slate-500 mt-1 block">Successfully closed logs</span>
          </div>
          <div className="h-12 w-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
            <Award className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* FILTER & TABLE SECTION */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        
        {/* Left Side: Table & Filters (8 or 12 cols depending on details open) */}
        <div className={`xl:col-span-${selectedIncident ? '8' : '12'} flex flex-col gap-4`}>
          
          {/* Filters Bar */}
          <div className="glass-panel p-4 rounded-xl flex flex-wrap items-center justify-between gap-4 border border-slate-850">
            <div className="flex items-center gap-2 text-slate-300 font-bold text-xs uppercase tracking-wider">
              <Filter className="h-4 w-4 text-blue-400" />
              <span>Filters</span>
            </div>
            
            <div className="flex flex-wrap gap-4 items-center">
              {/* Type Search Input */}
              <input
                type="text"
                placeholder="Search type..."
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="bg-slate-900 border border-slate-800 focus:border-blue-500 focus:ring-0 rounded-lg px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 outline-none w-36 transition-all"
              />

              {/* Urgency Filter */}
              <select
                value={urgencyFilter}
                onChange={(e) => setUrgencyFilter(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300 cursor-pointer outline-none"
              >
                <option value="">All Urgency</option>
                <option value="Critical" className="text-rose-400">Critical</option>
                <option value="High" className="text-orange-400">High</option>
                <option value="Medium" className="text-yellow-400">Medium</option>
                <option value="Low" className="text-blue-400">Low</option>
              </select>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300 cursor-pointer outline-none"
              >
                <option value="">All Statuses</option>
                <option value="New">New</option>
                <option value="Assigned">Assigned</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>

              <button
                onClick={loadDashboardData}
                className="p-1.5 bg-slate-850 hover:bg-slate-800 border border-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
                title="Refresh logs"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Incidents Table */}
          <div className="glass-panel rounded-2xl overflow-hidden border border-slate-850 shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-900 bg-slate-900/30 text-slate-400 font-bold text-xs uppercase tracking-wider">
                    <th className="px-6 py-4">Incident Info</th>
                    <th className="px-6 py-4">Urgency</th>
                    <th className="px-6 py-4">Location</th>
                    <th className="px-6 py-4">Assign Staff</th>
                    <th className="px-6 py-4">Status Dispatch</th>
                    <th className="px-6 py-4 text-center">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900 text-sm">
                  {loadingData ? (
                    <tr>
                      <td colSpan="6" className="text-center py-12 text-slate-500 font-medium">
                        <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-slate-400" />
                        Fetching incident directory...
                      </td>
                    </tr>
                  ) : filteredEmergencies.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center py-12 text-slate-500 font-medium">
                        No incidents found matching these criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredEmergencies.map((item) => {
                      const id = item.id || item._id;
                      
                      // Color schemes
                      let urgencyColor = 'text-blue-400 bg-blue-500/10 border-blue-500/20';
                      if (item.urgency === 'Critical') urgencyColor = 'text-rose-400 bg-rose-500/10 border-rose-500/20';
                      else if (item.urgency === 'High') urgencyColor = 'text-orange-400 bg-orange-500/10 border-orange-500/20';
                      else if (item.urgency === 'Medium') urgencyColor = 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20';

                      return (
                        <tr
                          key={id}
                          className={`hover:bg-slate-900/10 transition-colors ${
                            selectedIncident && (selectedIncident.id === id || selectedIncident._id === id)
                              ? 'bg-indigo-500/5'
                              : ''
                          }`}
                        >
                          <td className="px-6 py-4">
                            <span className="font-bold text-slate-200 block">{item.type}</span>
                            <span className="text-[10px] text-slate-500 block mt-0.5 font-mono">
                              Report ID: {id.substring(0, 8)}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${urgencyColor}`}>
                              {item.urgency}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-xs font-medium text-slate-300">
                            {item.location}
                          </td>
                          
                          {/* Volunteer Manual Assignment Select */}
                          <td className="px-6 py-4">
                            {item.status === 'Resolved' ? (
                              <span className="text-slate-500 text-xs">Job Resolved</span>
                            ) : (
                              <div className="flex gap-2 items-center">
                                <select
                                  value={assignmentSelection[id] || item.assignedVolunteerId || ''}
                                  onChange={(e) => setAssignmentSelection({
                                    ...assignmentSelection,
                                    [id]: e.target.value
                                  })}
                                  disabled={submittingId === id}
                                  className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-300 outline-none cursor-pointer max-w-[140px]"
                                >
                                  <option value="">Choose Staff</option>
                                  {volunteers.map(v => (
                                    <option key={v.id || v._id} value={v.id || v._id} className="text-slate-200 bg-slate-950">
                                      {v.name} ({v.skills.length > 0 ? v.skills[0] : 'Volunteer'})
                                    </option>
                                  ))}
                                </select>
                                <button
                                  onClick={() => handleAssignVolunteer(id)}
                                  disabled={submittingId === id || !assignmentSelection[id] || assignmentSelection[id] === item.assignedVolunteerId}
                                  className="p-1 px-2 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-all cursor-pointer disabled:opacity-50"
                                >
                                  Assign
                                </button>
                              </div>
                            )}
                          </td>

                          {/* Status dispatcher select */}
                          <td className="px-6 py-4">
                            <select
                              value={item.status}
                              onChange={(e) => handleUpdateStatus(id, e.target.value)}
                              disabled={submittingId === id}
                              className={`border border-slate-800 rounded-lg px-2.5 py-1 text-xs font-semibold outline-none cursor-pointer ${
                                item.status === 'New' ? 'text-rose-400 bg-slate-900' :
                                item.status === 'Assigned' ? 'text-blue-400 bg-slate-900' :
                                item.status === 'In Progress' ? 'text-amber-400 bg-slate-900' :
                                'text-emerald-400 bg-slate-900'
                              }`}
                            >
                              <option value="New">New</option>
                              <option value="Assigned">Assigned</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Resolved">Resolved</option>
                            </select>
                          </td>

                          {/* Row Details Trigger */}
                          <td className="px-6 py-4 text-center">
                            <button
                              onClick={() => setSelectedIncident(item)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer"
                            >
                              <ChevronRight className="h-4.5 w-4.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Side: Detail Sidepanel (4 cols, shows only when selectedIncident is set) */}
        {selectedIncident && (
          <div className="xl:col-span-4 flex flex-col gap-4 animate-in slide-in-from-right-5 duration-300">
            <div className="glass-panel p-6 rounded-2xl border border-slate-800 flex flex-col gap-5 sticky top-24 shadow-xl">
              
              <div className="flex justify-between items-start pb-3 border-b border-slate-900">
                <div>
                  <h3 className="font-extrabold text-slate-100 text-base">{selectedIncident.type}</h3>
                  <span className="text-[10px] text-slate-500 font-mono mt-0.5 block">
                    ID: {selectedIncident.id || selectedIncident._id}
                  </span>
                </div>
                <button
                  onClick={() => setSelectedIncident(null)}
                  className="text-xs font-bold text-slate-500 hover:text-slate-300 transition-colors"
                >
                  Close
                </button>
              </div>

              {/* Description */}
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Citizen Statement</span>
                <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/60 p-3 rounded-lg border border-slate-850">
                  "{selectedIncident.description}"
                </p>
              </div>

              {/* Supporting Image */}
              {selectedIncident.imageUrl && (
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Attached Incident Photo</span>
                  <div className="rounded-xl overflow-hidden border border-slate-850 max-h-48 shadow-inner">
                    <img src={selectedIncident.imageUrl} alt="Incident File" className="w-full h-full object-cover" />
                  </div>
                </div>
              )}

              {/* Gemini AI summary */}
              {selectedIncident.aiSummary && (
                <div>
                  <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider block mb-1">Gemini AI Synopsis</span>
                  <p className="text-xs font-medium text-slate-200 bg-slate-900/40 p-3.5 rounded-lg border border-slate-850 leading-relaxed">
                    {selectedIncident.aiSummary}
                  </p>
                </div>
              )}

              {/* Resource Needs */}
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Required Resources</span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedIncident.needs && selectedIncident.needs.length > 0 ? (
                    selectedIncident.needs.map((n, idx) => (
                      <span key={idx} className="text-[10px] px-2 py-0.5 rounded bg-slate-900 border border-slate-850 text-slate-300 flex items-center gap-1.5">
                        <span className="h-1 w-1 bg-amber-400 rounded-full"></span>
                        {n.type} <strong className="text-[9px] text-slate-500">({n.urgency})</strong>
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-500">No resources specified.</span>
                  )}
                </div>
              </div>

              {/* Responder Info */}
              <div className="border-t border-slate-900 pt-4 flex flex-col gap-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-semibold">Incident Coordinates:</span>
                  <span className="text-slate-300 font-mono">
                    {selectedIncident.lat.toFixed(5)}, {selectedIncident.long.toFixed(5)}
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-semibold">Assigned Responder:</span>
                  <span className="font-bold text-blue-400">
                    {selectedIncident.assignedVolunteerName || 'Unassigned'}
                  </span>
                </div>
              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default NgoHospitalDashboard;
