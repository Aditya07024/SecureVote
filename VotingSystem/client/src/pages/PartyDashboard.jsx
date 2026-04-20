import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../lib/axios';
import { useAuth } from '../context/AuthContext';

const PartyDashboard = () => {
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const [party, setParty] = useState(null);
  const [elections, setElections] = useState([]);
  const [activeElectionId, setActiveElectionId] = useState('');
  const [form, setForm] = useState({
    candidateName: '',
    candidateSymbol: '',
    manifesto: '',
    propaganda: '',
    headquartersAddress: '',
    contactPhone: '',
    contactEmail: '',
    officeBearers: '',
    officeBearerAffidavits: '',
    constitutionText: '',
    internalDemocracyNotes: '',
    membershipRules: '',
    meetingProcedures: '',
    membershipCount: '100',
    membershipProof: '',
    ideology: '',
    objectives: '',
    constitutionalCommitment: '',
    declarations: '',
    bankAccountDetails: '',
    panNumber: '',
    fundingSources: '',
    preferredSymbols: '',
    publicationNotice: '',
    applicationFeeAmount: '10000',
    applicationFeeStatus: 'paid',
  });

  const [members, setMembers] = useState([]);
  const [showMemberForm, setShowMemberForm] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [activeTab, setActiveTab] = useState('elections');
  const [memberForm, setMemberForm] = useState({
    name: '',
    email: '',
    phone: '',
    age: '',
    gender: '',
    address: '',
    state: '',
    district: '',
    constituencyId: '',
    role: 'Member',
    joinDate: new Date().toISOString().split('T')[0],
    membershipId: '',
    aadhaarNumber: '',
    panNumber: '',
    voterId: '',
    photoPath: '',
    idProofPath: '',
    previousExperience: '',
    criminalRecord: false,
    assetsDeclaration: '',
    affidavitPath: '',
    membershipType: 'Core Member',
    activeStatus: 'Active',
  });

  const selectedElection = elections.find((election) => election.id === activeElectionId) || null;

  const fetchData = async () => {
    const [partyResponse, electionsResponse, membersResponse] = await Promise.all([
      api.get('/party/me'),
      api.get('/party/elections'),
      api.get('/party-members'),
    ]);

    setParty(partyResponse.data.data.party);
    setElections(electionsResponse.data.data.elections);
    setMembers(membersResponse.data.data.members);
    setActiveElectionId((current) => {
      const next = electionsResponse.data.data.elections;
      if (current && next.some((election) => election.id === current)) {
        return current;
      }
      return next[0]?.id || '';
    });
  };

  useEffect(() => {
    fetchData().catch((error) => {
      toast.error(error.response?.data?.error || 'Unable to load party dashboard');
    });
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const updateField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const fillSampleApplication = () => {
    setForm({
      candidateName: 'Sample Candidate',
      candidateSymbol: 'Lotus',
      manifesto: 'A fair and transparent election process prioritizing citizens.',
      propaganda: 'Join the democratic movement for open governance.',
      headquartersAddress: '123 Democracy Avenue, Capital City',
      contactPhone: '9999999999',
      contactEmail: 'sample.party@example.com',
      officeBearers: 'President - Progressive Party Leader\nSecretary - Sample Secretary',
      officeBearerAffidavits: 'Affidavits filed for all office bearers.',
      constitutionText: 'This party upholds democracy, accountability, and inclusion.',
      internalDemocracyNotes: 'Internal leader selection by members every 2 years.',
      membershipRules: 'Open membership for all registered voters.',
      meetingProcedures: 'Quarterly meetings with transparent minutes.',
      membershipCount: '150',
      membershipProof: 'Membership records available for audit.',
      ideology: 'Transparent governance and citizen participation.',
      objectives: 'Increase voter engagement and uphold constitutional values.',
      constitutionalCommitment: 'Commitment to secular democracy and rule of law.',
      declarations: 'No criminal record; campaign funding is ethical.',
      bankAccountDetails: 'Sample Bank, Account 1234567890',
      panNumber: 'AAAAA1234A',
      fundingSources: 'Membership fees and public donations.',
      preferredSymbols: 'Lotus, Star',
      publicationNotice: 'Published in national newspapers.',
      applicationFeeAmount: '50000',
      applicationFeeStatus: 'paid',
    });
  };

  const fillSampleMember = () => {
    setMemberForm({
      name: 'Sample Member',
      email: 'sample.member@example.com',
      phone: '9999999999',
      age: '35',
      gender: 'Other',
      address: '456 Citizen Street, Capital City',
      state: 'Delhi',
      district: 'Central',
      constituencyId: '1',
      role: 'Volunteer',
      joinDate: new Date().toISOString().split('T')[0],
      membershipId: 'DEM-001',
      aadhaarNumber: '100000000002',
      panNumber: 'AAAAA1234A',
      voterId: 'VOTER123456',
      photoPath: '',
      idProofPath: '',
      previousExperience: 'Campaign volunteer for local elections.',
      criminalRecord: false,
      assetsDeclaration: 'No significant assets.',
      affidavitPath: '',
      membershipType: 'Volunteer',
      activeStatus: 'Active',
    });
  };

  const submitApplication = async (event) => {
    event.preventDefault();

    try {
      await api.post(`/party/elections/${activeElectionId}/apply`, {
        ...form,
        officeBearers: form.officeBearers.split('\n').map((line) => line.trim()).filter(Boolean),
        preferredSymbols: form.preferredSymbols.split(',').map((value) => value.trim()).filter(Boolean),
        declarations: { summary: form.declarations },
      });
      await fetchData();
      toast.success('Nomination form submitted for Commission approval');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Unable to submit nomination form');
    }
  };

  const updateMemberField = (field) => (event) => {
    setMemberForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleAddMember = () => {
    setEditingMember(null);
    setMemberForm({
      name: '',
      email: '',
      phone: '',
      age: '',
      gender: '',
      address: '',
      state: '',
      district: '',
      constituencyId: '',
      role: 'Member',
      joinDate: new Date().toISOString().split('T')[0],
      membershipId: '',
      aadhaarNumber: '',
      panNumber: '',
      voterId: '',
      photoPath: '',
      idProofPath: '',
      previousExperience: '',
      criminalRecord: false,
      assetsDeclaration: '',
      affidavitPath: '',
      membershipType: 'Core Member',
      activeStatus: 'Active',
    });
    setShowMemberForm(true);
  };

  const handleEditMember = (member) => {
    setEditingMember(member);
    setMemberForm({
      name: member.name || '',
      email: member.email || '',
      phone: member.phone || '',
      age: member.age || '',
      gender: member.gender || '',
      address: member.address || '',
      state: member.state || '',
      district: member.district || '',
      constituencyId: member.constituency_id || '',
      role: member.role || 'Member',
      joinDate: member.join_date || new Date().toISOString().split('T')[0],
      membershipId: member.membership_id || '',
      aadhaarNumber: member.aadhaar_number || '',
      panNumber: member.pan_number || '',
      voterId: member.voter_id || '',
      photoPath: member.photo_path || '',
      idProofPath: member.id_proof_path || '',
      previousExperience: member.previous_experience || '',
      criminalRecord: member.criminal_record || false,
      assetsDeclaration: member.assets_declaration || '',
      affidavitPath: member.affidavit_path || '',
      membershipType: member.membership_type || 'Core Member',
      activeStatus: member.active_status || 'Active',
    });
    setShowMemberForm(true);
  };

  const handleSaveMember = async (event) => {
    event.preventDefault();

    try {
      if (editingMember) {
        await api.put(`/party-members/${editingMember.id}`, memberForm);
        toast.success('Member updated successfully');
      } else {
        await api.post('/party-members', memberForm);
        toast.success('Member added successfully');
      }
      setShowMemberForm(false);
      await fetchData();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Unable to save member');
    }
  };

  const handleDeleteMember = async (memberId) => {
    if (!confirm('Are you sure you want to delete this member?')) return;

    try {
      await api.delete(`/party-members/${memberId}`);
      toast.success('Member deleted successfully');
      await fetchData();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Unable to delete member');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.35em] text-emerald-300">Party Portal</p>
            <h1 className="mt-3 text-3xl font-semibold">{party?.name || 'Party dashboard'}</h1>
            <p className="mt-2 text-slate-400">Signed in as {user?.email}</p>
          </div>
          <button className="rounded-full border border-rose-400/30 px-5 py-2 text-sm text-rose-300" onClick={handleLogout} type="button">
            Logout
          </button>
        </div>

        {party ? (
          <div className="mb-6 rounded-[1.75rem] border border-white/10 bg-white/5 p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex items-start gap-4">
                {party.logo_url ? <img className="h-20 w-20 rounded-2xl object-cover ring-1 ring-white/10" src={party.logo_url} alt={party.name} /> : null}
                <div>
                  <p className="text-sm text-slate-400">Registration status</p>
                  <h2 className="mt-2 text-2xl font-semibold">{party.status}</h2>
                  <p className="mt-2 max-w-3xl text-slate-300">{party.slogan || party.description}</p>
                  <p className="mt-3 text-sm text-slate-400">Leader: {party.leader_name}</p>
                </div>
              </div>
              <div className="rounded-3xl border border-emerald-300/20 bg-emerald-300/10 p-5 text-sm text-emerald-100">
                Registration is now simple. The full party details are submitted only when you apply for a specific election nomination.
              </div>
            </div>
          </div>
        ) : null}

        <div className="mb-6 flex space-x-4">
          <button
            className={`rounded-2xl px-6 py-3 font-medium ${activeTab === 'elections' ? 'bg-emerald-400 text-slate-950' : 'border border-white/10 bg-white/5 text-white'}`}
            onClick={() => setActiveTab('elections')}
            type="button"
          >
            Elections
          </button>
          <button
            className={`rounded-2xl px-6 py-3 font-medium ${activeTab === 'members' ? 'bg-emerald-400 text-slate-950' : 'border border-white/10 bg-white/5 text-white'}`}
            onClick={() => setActiveTab('members')}
            type="button"
          >
            Party Members ({members.length})
          </button>
        </div>

        {activeTab === 'elections' ? (
          <>
            <div className="rounded-[1.75rem] border border-white/10 bg-white/5 p-5">
              <p className="text-sm uppercase tracking-[0.3em] text-emerald-300">Invited Elections</p>
              <div className="mt-5 space-y-3">
                {elections.map((election) => (
                  <button
                    key={election.id}
                    className={`w-full rounded-2xl px-4 py-4 text-left ${activeElectionId === election.id ? 'bg-emerald-400 text-slate-950' : 'border border-white/10 bg-slate-950 text-slate-200'}`}
                    onClick={() => setActiveElectionId(election.id)}
                    type="button"
                  >
                    <div className="font-medium">{election.title}</div>
                    <div className="mt-1 text-sm opacity-80">{election.constituency_name}, {election.constituency_state}</div>
                    <div className="mt-3 text-xs uppercase opacity-70">
                      {election.invited ? 'Invited' : 'Not invited'} | Submission: {election.application?.status || 'not submitted'}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-6">
              {selectedElection ? (
                <div className="rounded-[1.75rem] border border-white/10 bg-white/5 p-6">
                  <h2 className="text-2xl font-semibold">{selectedElection.title}</h2>
                  <p className="mt-2 text-slate-400">{selectedElection.constituency_name}, {selectedElection.constituency_state}</p>
                  <p className="mt-2 text-sm text-slate-500">Voting window: {selectedElection.starts_at ? new Date(selectedElection.starts_at).toLocaleString() : '-'} to {selectedElection.ends_at ? new Date(selectedElection.ends_at).toLocaleString() : '-'}</p>
                  <p className="mt-1 text-sm text-slate-500">Result date: {selectedElection.result_date ? new Date(selectedElection.result_date).toLocaleString() : '-'}</p>
                </div>
              ) : null}

              {selectedElection?.application ? (
                <div className="rounded-[1.75rem] border border-white/10 bg-white/5 p-6">
                  <p className="text-sm uppercase tracking-[0.3em] text-emerald-300">Current nomination form</p>
                  <h3 className="mt-3 text-xl font-semibold">{selectedElection.application.candidate_name}</h3>
                  <p className="mt-2 text-slate-300">Status: {selectedElection.application.status}</p>
                  <p className="mt-4 text-sm text-slate-400">Manifesto: {selectedElection.application.manifesto}</p>
                  <p className="mt-2 text-sm text-slate-400">Propaganda: {selectedElection.application.propaganda}</p>
                </div>
              ) : null}

              <form className="rounded-[1.75rem] border border-white/10 bg-white/5 p-6" onSubmit={submitApplication}>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-2xl font-semibold">Election nomination form</h2>
                    <p className="mt-3 text-sm text-slate-400">
                      The Election Commission will approve or disapprove this form for the selected election.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={fillSampleApplication}
                    className="rounded-2xl border border-emerald-400 bg-transparent px-4 py-3 text-sm font-medium text-emerald-300 hover:bg-emerald-400/10"
                  >
                    Fill sample nomination data
                  </button>
                </div>
                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  <input className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" placeholder="Candidate name" value={form.candidateName} onChange={updateField('candidateName')} required />
                  <input className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" placeholder="Candidate symbol" value={form.candidateSymbol} onChange={updateField('candidateSymbol')} required />
                  <textarea className="md:col-span-2 rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" rows={4} placeholder="Manifesto" value={form.manifesto} onChange={updateField('manifesto')} required />
                  <textarea className="md:col-span-2 rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" rows={5} placeholder="Propaganda details" value={form.propaganda} onChange={updateField('propaganda')} required />
                  <textarea className="md:col-span-2 rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" rows={2} placeholder="Headquarters address" value={form.headquartersAddress} onChange={updateField('headquartersAddress')} required />
                  <input className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" placeholder="Contact phone" value={form.contactPhone} onChange={updateField('contactPhone')} required />
                  <input className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" placeholder="Contact email" type="email" value={form.contactEmail} onChange={updateField('contactEmail')} required />
                  <textarea className="md:col-span-2 rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" rows={4} placeholder="Office bearers, one per line" value={form.officeBearers} onChange={updateField('officeBearers')} required />
                  <textarea className="md:col-span-2 rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" rows={3} placeholder="Affidavits of office bearers" value={form.officeBearerAffidavits} onChange={updateField('officeBearerAffidavits')} />
                  <textarea className="md:col-span-2 rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" rows={4} placeholder="Party constitution" value={form.constitutionText} onChange={updateField('constitutionText')} required />
                  <textarea className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" rows={4} placeholder="Internal democracy" value={form.internalDemocracyNotes} onChange={updateField('internalDemocracyNotes')} required />
                  <textarea className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" rows={4} placeholder="Membership rules" value={form.membershipRules} onChange={updateField('membershipRules')} required />
                  <textarea className="md:col-span-2 rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" rows={4} placeholder="Meeting and decision procedures" value={form.meetingProcedures} onChange={updateField('meetingProcedures')} required />
                  <input className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" placeholder="Total members" type="number" value={form.membershipCount} onChange={updateField('membershipCount')} required />
                  <textarea className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" rows={3} placeholder="Membership proof" value={form.membershipProof} onChange={updateField('membershipProof')} />
                <textarea className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" rows={4} placeholder="Ideology" value={form.ideology} onChange={updateField('ideology')} required />
                <textarea className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" rows={4} placeholder="Objectives" value={form.objectives} onChange={updateField('objectives')} required />
                <textarea className="md:col-span-2 rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" rows={3} placeholder="Constitutional commitment" value={form.constitutionalCommitment} onChange={updateField('constitutionalCommitment')} required />
                <textarea className="md:col-span-2 rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" rows={3} placeholder="Declarations and criminal record details" value={form.declarations} onChange={updateField('declarations')} />
                <input className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" placeholder="Bank account details" value={form.bankAccountDetails} onChange={updateField('bankAccountDetails')} required />
                <input className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" placeholder="PAN number" value={form.panNumber} onChange={updateField('panNumber')} required />
                <textarea className="md:col-span-2 rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" rows={3} placeholder="Funding sources" value={form.fundingSources} onChange={updateField('fundingSources')} />
                <input className="md:col-span-2 rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" placeholder="Preferred symbols, comma separated" value={form.preferredSymbols} onChange={updateField('preferredSymbols')} />
                <textarea className="md:col-span-2 rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" rows={3} placeholder="Publication notice details" value={form.publicationNotice} onChange={updateField('publicationNotice')} required />
                <input className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" placeholder="Application fee amount" type="number" value={form.applicationFeeAmount} onChange={updateField('applicationFeeAmount')} />
                <select className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" value={form.applicationFeeStatus} onChange={updateField('applicationFeeStatus')}>
                  <option value="paid">Fee paid</option>
                  <option value="pending">Fee pending</option>
                </select>
                <button className="md:col-span-2 rounded-2xl bg-emerald-400 px-4 py-3 font-medium text-slate-950 disabled:opacity-60" type="submit" disabled={!selectedElection?.invited}>
                  {selectedElection?.invited ? 'Submit Nomination Form' : 'This election has not invited your party'}
                </button>
              </div>
            </form>
          </div>
      </>
        ) : (
          <div className="space-y-6">
            <div className="rounded-[1.75rem] border border-white/10 bg-white/5 p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-semibold">Party Members</h2>
                <button
                  className="rounded-2xl bg-emerald-400 px-4 py-2 font-medium text-slate-950"
                  onClick={handleAddMember}
                  type="button"
                >
                  Add Member
                </button>
              </div>
              <div className="mt-6 space-y-4">
                {members.map((member) => (
                  <div key={member.id} className="rounded-2xl border border-white/10 bg-slate-950 p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-medium">{member.name}</h3>
                        <p className="text-sm text-slate-400">{member.email} • {member.phone}</p>
                        <p className="text-sm text-slate-400">Role: {member.role} • Joined: {new Date(member.join_date).toLocaleDateString()}</p>
                        <p className="text-sm text-slate-400">State: {member.state} • Constituency: {member.constituency_name}</p>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          className="rounded-lg border border-blue-400/30 px-3 py-1 text-sm text-blue-300"
                          onClick={() => handleEditMember(member)}
                          type="button"
                        >
                          Edit
                        </button>
                        <button
                          className="rounded-lg border border-rose-400/30 px-3 py-1 text-sm text-rose-300"
                          onClick={() => handleDeleteMember(member.id)}
                          type="button"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {members.length === 0 && (
                  <p className="text-center text-slate-400">No members added yet. Click "Add Member" to get started.</p>
                )}
              </div>
            </div>

            {showMemberForm && (
              <form className="rounded-[1.75rem] border border-white/10 bg-white/5 p-6" onSubmit={handleSaveMember}>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <h2 className="text-2xl font-semibold">{editingMember ? 'Edit Member' : 'Add New Member'}</h2>
                  <button
                    type="button"
                    onClick={fillSampleMember}
                    className="rounded-2xl border border-emerald-400 bg-transparent px-4 py-3 text-sm font-medium text-emerald-300 hover:bg-emerald-400/10"
                  >
                    Fill sample member data
                  </button>
                </div>
                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  <input className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" placeholder="Full Name" value={memberForm.name} onChange={updateMemberField('name')} required />
                  <input className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" placeholder="Email" type="email" value={memberForm.email} onChange={updateMemberField('email')} />
                  <input className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" placeholder="Phone" value={memberForm.phone} onChange={updateMemberField('phone')} />
                  <input className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" placeholder="Age" type="number" value={memberForm.age} onChange={updateMemberField('age')} />
                  <select className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" value={memberForm.gender} onChange={updateMemberField('gender')}>
                    <option value="">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                  <input className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" placeholder="State" value={memberForm.state} onChange={updateMemberField('state')} />
                  <input className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" placeholder="District" value={memberForm.district} onChange={updateMemberField('district')} />
                  <input className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" placeholder="Constituency" value={memberForm.constituencyId} onChange={updateMemberField('constituencyId')} />
                  <select className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" value={memberForm.role} onChange={updateMemberField('role')}>
                    <option value="Member">Member</option>
                    <option value="Leader">Leader</option>
                    <option value="President">President</option>
                    <option value="Treasurer">Treasurer</option>
                    <option value="Volunteer">Volunteer</option>
                  </select>
                  <input className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" placeholder="Join Date" type="date" value={memberForm.joinDate} onChange={updateMemberField('joinDate')} />
                  <input className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" placeholder="Membership ID" value={memberForm.membershipId} onChange={updateMemberField('membershipId')} />
                  <input className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" placeholder="Aadhaar Number" value={memberForm.aadhaarNumber} onChange={updateMemberField('aadhaarNumber')} />
                  <input className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" placeholder="PAN Number" value={memberForm.panNumber} onChange={updateMemberField('panNumber')} />
                  <input className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" placeholder="Voter ID" value={memberForm.voterId} onChange={updateMemberField('voterId')} />
                  <select className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" value={memberForm.membershipType} onChange={updateMemberField('membershipType')}>
                    <option value="Core Member">Core Member</option>
                    <option value="Volunteer">Volunteer</option>
                    <option value="Office Bearer">Office Bearer</option>
                    <option value="Candidate">Candidate</option>
                  </select>
                  <select className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" value={memberForm.activeStatus} onChange={updateMemberField('activeStatus')}>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                  <textarea className="md:col-span-2 rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" rows={2} placeholder="Address" value={memberForm.address} onChange={updateMemberField('address')} />
                  <textarea className="md:col-span-2 rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" rows={2} placeholder="Previous Political Experience" value={memberForm.previousExperience} onChange={updateMemberField('previousExperience')} />
                  <textarea className="md:col-span-2 rounded-2xl border border-white/10 bg-slate-950 px-4 py-3" rows={2} placeholder="Assets Declaration" value={memberForm.assetsDeclaration} onChange={updateMemberField('assetsDeclaration')} />
                  <div className="md:col-span-2 flex items-center space-x-4">
                    <label className="flex items-center space-x-2">
                      <input type="checkbox" checked={memberForm.criminalRecord} onChange={(e) => setMemberForm(prev => ({ ...prev, criminalRecord: e.target.checked }))} />
                      <span className="text-sm">Has Criminal Record</span>
                    </label>
                  </div>
                  <div className="md:col-span-2 flex space-x-4">
                    <button className="rounded-2xl bg-emerald-400 px-6 py-3 font-medium text-slate-950" type="submit">
                      {editingMember ? 'Update Member' : 'Add Member'}
                    </button>
                    <button className="rounded-2xl border border-white/10 px-6 py-3" onClick={() => setShowMemberForm(false)} type="button">
                      Cancel
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
export default PartyDashboard;
