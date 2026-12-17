import React, { useCallback, useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';
import { Bot, Download, Edit3, Eye, FileText, Plus, Printer, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { LANGUAGE_OPTIONS } from '../i18n';
import { apiRequest } from '../services/api';
import { AGREEMENT_LEGAL_NOTICE, formatAgreementStatus } from '../utils/listingFormat';
import type {
  AgreementStructuredClauses,
  DigitalAgreement,
  RentalRequest,
  SupportedLanguage,
} from '../types';

interface AgreementsPageProps {
  onRequireAuth: () => void;
}

const DEFAULT_CLAUSES: Required<Omit<AgreementStructuredClauses, 'is_demo'>> = {
  payment_terms: 'Rent shall be paid on time as per the agreed frequency via bank transfer or UPI.',
  owner_responsibilities:
    'Landowner guarantees peaceful possession, clear rental authorization, and disclosed boundary access.',
  seeker_responsibilities:
    'Land Seeker shall use the land lawfully for the stated purpose without unauthorized subletting.',
  maintenance_terms:
    'Routine upkeep and crop/facility maintenance remain the Seeker’s responsibility; structural repairs require mutual consent.',
  utility_terms:
    'Electricity and water usage charges during the rental term shall be borne as mutually agreed.',
  permitted_usage: 'Strictly limited to the intended agricultural or commercial usage specified herein.',
  termination_terms:
    'Either party may terminate with 30 days prior written notice and settlement of pending dues.',
  additional_terms: '',
};

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function resolveAgreementMeta(agr: DigitalAgreement) {
  const l = agr.listing;
  const cj = (agr.content_json || {}) as Record<string, unknown>;
  const listingAddr = [l?.full_address || l?.city_village, l?.district_name, l?.state_name]
    .filter(Boolean)
    .join(', ');
  const listingArea = l?.land_area ? `${l.land_area} ${l.area_unit || ''}`.trim() : '';
  return {
    ownerName:
      agr.owner?.full_name ||
      l?.owner_name ||
      agr.owner_name ||
      (typeof cj.owner_name === 'string' ? cj.owner_name : '') ||
      '',
    seekerName:
      agr.seeker?.full_name ||
      agr.seeker_name ||
      (typeof cj.seeker_name === 'string' ? cj.seeker_name : '') ||
      '',
    ownerContact:
      agr.owner_contact ||
      (typeof cj.owner_contact === 'string' ? cj.owner_contact : '') ||
      agr.owner?.phone ||
      l?.contact_number ||
      '',
    seekerContact:
      agr.seeker_contact ||
      (typeof cj.seeker_contact === 'string' ? cj.seeker_contact : '') ||
      agr.seeker?.phone ||
      '',
    landTitle:
      l?.title ||
      agr.land_title ||
      (typeof cj.land_title === 'string' ? cj.land_title : '') ||
      '',
    landAddress:
      listingAddr ||
      agr.land_address ||
      (typeof cj.land_address === 'string' ? cj.land_address : '') ||
      '',
    landType:
      l?.land_type ||
      agr.land_type ||
      (typeof cj.land_type === 'string' ? cj.land_type : '') ||
      '',
    landArea:
      listingArea ||
      agr.land_area ||
      (typeof cj.land_area === 'string' ? cj.land_area : '') ||
      '',
    isDemo: Boolean(agr.is_demo || l?.is_demo || cj.is_demo),
  };
}

export function AgreementsPage({ onRequireAuth }: AgreementsPageProps) {
  const { t } = useTranslation();
  const { userId, language } = useAuth();

  const [allRequests, setAllRequests] = useState<RentalRequest[]>([]);
  const [agreements, setAgreements] = useState<DigitalAgreement[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'preview'>('create');
  const [selectedReqId, setSelectedReqId] = useState('');
  const [editingAgreement, setEditingAgreement] = useState<DigitalAgreement | null>(null);

  const [ownerName, setOwnerName] = useState('');
  const [seekerName, setSeekerName] = useState('');
  const [ownerContact, setOwnerContact] = useState('');
  const [seekerContact, setSeekerContact] = useState('');
  const [landTitle, setLandTitle] = useState('');
  const [landAddress, setLandAddress] = useState('');
  const [landType, setLandType] = useState('');
  const [landAreaText, setLandAreaText] = useState('');
  const [intendedUsage, setIntendedUsage] = useState('');
  const [paymentFrequency, setPaymentFrequency] = useState('monthly');
  const [durationText, setDurationText] = useState('1 Year');
  const [isDemoAgreement, setIsDemoAgreement] = useState(false);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [rentalPrice, setRentalPrice] = useState('');
  const [securityDeposit, setSecurityDeposit] = useState('10000');
  const [draftLang, setDraftLang] = useState<SupportedLanguage>(language);
  const [clauses, setClauses] = useState<AgreementStructuredClauses>(DEFAULT_CLAUSES);
  const [termsText, setTermsText] = useState('');
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const [reqRes, agrRes] = await Promise.all([
        apiRequest<{ requests: RentalRequest[] }>('/api/rentals?scope=all'),
        apiRequest<{ agreements: DigitalAgreement[] }>('/api/agreements'),
      ]);
      const statusRank: Record<string, number> = {
        accepted: 0,
        completed: 1,
        pending: 2,
        rejected: 3,
        cancelled: 4,
      };
      const sortedRequests = [...(reqRes.requests || [])].sort(
        (a, b) => (statusRank[a.status] ?? 5) - (statusRank[b.status] ?? 5)
      );
      setAllRequests(sortedRequests);
      setAgreements(agrRes.agreements || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load agreements.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (!userId) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14 text-center">
        <div className="bg-white border border-gray-200 rounded-2xl p-8 space-y-4 shadow-xs">
          <h1 className="text-2xl font-bold text-[#111827]">{t('agreements.title')}</h1>
          <p className="text-[#6B7280]">{t('common.signInRequired')}</p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="px-6 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold cursor-pointer"
          >
            {t('nav.signIn')}
          </button>
        </div>
      </div>
    );
  }

  const resetStandaloneFields = () => {
    const today = new Date().toISOString().slice(0, 10);
    const nextYear = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    setSelectedReqId('');
    setOwnerName('');
    setSeekerName('');
    setOwnerContact('');
    setSeekerContact('');
    setLandTitle('');
    setLandAddress('');
    setLandType('');
    setLandAreaText('');
    setIntendedUsage('');
    setPaymentFrequency('monthly');
    setDurationText('1 Year');
    setIsDemoAgreement(false);
    setStartDate(today);
    setEndDate(nextYear);
    setRentalPrice('');
    setSecurityDeposit('10000');
    setClauses(DEFAULT_CLAUSES);
  };

  const populateFromRequest = (reqId: string) => {
    if (!reqId) {
      resetStandaloneFields();
      return;
    }
    setSelectedReqId(reqId);
    const req = allRequests.find((r) => r.id === reqId);
    if (!req) {
      resetStandaloneFields();
      return;
    }
    const l = req.listing;
    setOwnerName(req.owner?.full_name || l?.owner_name || '');
    setSeekerName(req.seeker?.full_name || '');
    setOwnerContact(req.owner?.phone || l?.contact_number || '');
    setSeekerContact(req.seeker?.phone || '');
    setLandTitle(l?.title || '');
    setLandAddress(
      [l?.full_address || l?.city_village, l?.district_name, l?.state_name]
        .filter(Boolean)
        .join(', ')
    );
    setLandType(l?.land_type || '');
    setLandAreaText(l?.land_area ? `${l.land_area} ${l.area_unit || ''}`.trim() : '');
    setIntendedUsage(req.intended_purpose || l?.intended_usage || '');
    setPaymentFrequency(l?.payment_frequency || 'monthly');
    setDurationText(req.proposed_duration || l?.rental_duration || '1 Year');
    setIsDemoAgreement(Boolean(req.is_demo || l?.is_demo));

    setStartDate(req.proposed_start_date || new Date().toISOString().slice(0, 10));
    const baseStart = req.proposed_start_date ? new Date(req.proposed_start_date) : new Date();
    const defaultEnd = new Date(baseStart.getTime() + 365 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    setEndDate(defaultEnd);
    setRentalPrice(String(req.proposed_price ?? l?.rental_price ?? 0));
    setClauses({
      ...DEFAULT_CLAUSES,
      permitted_usage: req.intended_purpose || DEFAULT_CLAUSES.permitted_usage,
    });
  };

  const openCreateModal = () => {
    setError('');
    setModalMode('create');
    setEditingAgreement(null);
    setTermsText('');
    setDraftLang(language);
    setClauses(DEFAULT_CLAUSES);
    const preferredAccepted = allRequests.find(
      (r) => r.status === 'accepted' || r.status === 'completed'
    );
    if (preferredAccepted) {
      populateFromRequest(preferredAccepted.id);
    } else {
      resetStandaloneFields();
    }
    setModalOpen(true);
  };

  const openAgreementModal = (agr: DigitalAgreement, mode: 'edit' | 'preview') => {
    setError('');
    setModalMode(mode);
    setEditingAgreement(agr);
    setSelectedReqId(agr.request_id || '');
    const meta = resolveAgreementMeta(agr);
    setOwnerName(meta.ownerName);
    setSeekerName(meta.seekerName);
    setOwnerContact(meta.ownerContact);
    setSeekerContact(meta.seekerContact);
    setLandTitle(meta.landTitle);
    setLandAddress(meta.landAddress);
    setLandType(meta.landType);
    setLandAreaText(meta.landArea);
    setIntendedUsage(agr.intended_usage || '');
    setPaymentFrequency(agr.payment_frequency || 'monthly');
    setDurationText(agr.duration_text || '1 Year');
    setIsDemoAgreement(meta.isDemo);

    setStartDate(agr.start_date);
    setEndDate(agr.end_date);
    setRentalPrice(String(agr.rental_amount));
    setSecurityDeposit(String(agr.security_deposit));
    setDraftLang((agr.language as SupportedLanguage) || language);
    setClauses({
      payment_terms: agr.content_json?.payment_terms || DEFAULT_CLAUSES.payment_terms,
      owner_responsibilities:
        agr.content_json?.owner_responsibilities || DEFAULT_CLAUSES.owner_responsibilities,
      seeker_responsibilities:
        agr.content_json?.seeker_responsibilities || DEFAULT_CLAUSES.seeker_responsibilities,
      maintenance_terms: agr.content_json?.maintenance_terms || DEFAULT_CLAUSES.maintenance_terms,
      utility_terms: agr.content_json?.utility_terms || DEFAULT_CLAUSES.utility_terms,
      permitted_usage: agr.content_json?.permitted_usage || agr.intended_usage,
      termination_terms: agr.content_json?.termination_terms || DEFAULT_CLAUSES.termination_terms,
      additional_terms: agr.content_json?.additional_terms || '',
    });
    setTermsText(agr.draft_text);
    setModalOpen(true);
  };

  const handleInsertStandardTemplate = () => {
    setError('');
    const owner = ownerName.trim() || '[Landowner Full Name]';
    const seeker = seekerName.trim() || '[Land Seeker Full Name]';
    const ownerPhone = ownerContact.trim() ? ` (Contact: ${ownerContact.trim()})` : '';
    const seekerPhone = seekerContact.trim() ? ` (Contact: ${seekerContact.trim()})` : '';
    const title = landTitle.trim() || '[Land Parcel Title / Survey No.]';
    const address = landAddress.trim() || '[Village / Town, District, State]';
    const category = landType.trim() || 'Agricultural / Commercial';
    const area = landAreaText.trim() || '[Land Area]';
    const usage = intendedUsage.trim() || 'Mutually agreed lawful land use';
    const rent = Number(rentalPrice || 0).toLocaleString('en-IN');
    const deposit = Number(securityDeposit || 0).toLocaleString('en-IN');
    const banner = isDemoAgreement
      ? '=== DEMO – NOT A LEGAL AGREEMENT (Sample Demonstration Document) ===\n\n'
      : '';

    const template = `${banner}LAND RENTAL AGREEMENT
Prepared on Bhoomi – Land Rental Application

This Land Rental Agreement is entered into on ${startDate || '[Start Date]'} between:
1. Landowner (Lessor): ${owner}${ownerPhone}
2. Land Seeker (Lessee): ${seeker}${seekerPhone}

1. PROPERTY DETAILS
- Land Title / Reference: ${title}
- Location / Address: ${address}
- Category & Area: ${category} · ${area}
- Permitted Purpose: ${usage}

2. RENTAL TERM
The rental period begins on ${startDate || '[Start Date]'} and ends on ${endDate || '[End Date]'} (${durationText || 'Agreed Term'}).

3. RENT & SECURITY DEPOSIT
- Agreed Rent: ₹${rent} per ${paymentFrequency || 'monthly'}.
- Refundable Security Deposit: ₹${deposit}.
- Payment Terms: ${clauses.payment_terms || DEFAULT_CLAUSES.payment_terms}

4. LANDOWNER RESPONSIBILITIES
${clauses.owner_responsibilities || DEFAULT_CLAUSES.owner_responsibilities}

5. LAND SEEKER RESPONSIBILITIES
${clauses.seeker_responsibilities || DEFAULT_CLAUSES.seeker_responsibilities}

6. MAINTENANCE & UTILITIES
- Maintenance: ${clauses.maintenance_terms || DEFAULT_CLAUSES.maintenance_terms}
- Utilities: ${clauses.utility_terms || DEFAULT_CLAUSES.utility_terms}

7. PERMITTED USAGE
${clauses.permitted_usage || DEFAULT_CLAUSES.permitted_usage}

8. TERMINATION & NOTICE
${clauses.termination_terms || DEFAULT_CLAUSES.termination_terms}${
      clauses.additional_terms?.trim()
        ? `\n\n9. ADDITIONAL TERMS\n${clauses.additional_terms.trim()}`
        : ''
    }

NOTE: ${AGREEMENT_LEGAL_NOTICE}`;

    setTermsText(template);
  };

  const handleGenerateTermsWithAI = async () => {
    if (!ownerName.trim() || !seekerName.trim() || !startDate || !endDate) {
      setError('Please enter Owner Name, Seeker Name, Start Date, and End Date first.');
      return;
    }

    setGenerating(true);
    setError('');
    try {
      const res = await apiRequest<{ termsText: string }>('/api/agreements/generate-terms', {
        method: 'POST',
        body: JSON.stringify({
          request_id: selectedReqId || undefined,
          owner_name: ownerName.trim(),
          seeker_name: seekerName.trim(),
          owner_contact: ownerContact.trim() || undefined,
          seeker_contact: seekerContact.trim() || undefined,
          start_date: startDate,
          end_date: endDate,
          duration_text: durationText,
          rental_price: Number(rentalPrice) || 0,
          payment_frequency: paymentFrequency,
          security_deposit: Number(securityDeposit) || 0,
          intended_usage: intendedUsage || undefined,
          land_title: landTitle || undefined,
          land_address: landAddress || undefined,
          land_type: landType || undefined,
          land_area: landAreaText || undefined,
          language: draftLang,
          is_demo: isDemoAgreement,
          payment_terms: clauses.payment_terms,
          owner_responsibilities: clauses.owner_responsibilities,
          seeker_responsibilities: clauses.seeker_responsibilities,
          maintenance_terms: clauses.maintenance_terms,
          utility_terms: clauses.utility_terms,
          permitted_usage: clauses.permitted_usage,
          termination_terms: clauses.termination_terms,
          additional_terms: clauses.additional_terms,
        }),
      });
      setTermsText(res.termsText);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI terms generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const saveAgreement = async (saveStatus: 'draft' | 'created') => {
    setError('');
    setInfo('');

    if (!startDate || !endDate || endDate < startDate) {
      setError('End date cannot be earlier than start date.');
      return;
    }

    if (termsText.trim().length < 20) {
      setError('Please enter at least 20 characters for Terms & Conditions, or use a template / AI draft.');
      return;
    }

    setSaving(true);
    try {
      const structuredContent = {
        ...clauses,
        document_status: saveStatus,
        owner_name: ownerName.trim() || null,
        seeker_name: seekerName.trim() || null,
        owner_contact: ownerContact.trim() || null,
        seeker_contact: seekerContact.trim() || null,
        land_title: landTitle.trim() || null,
        land_address: landAddress.trim() || null,
        land_type: landType.trim() || null,
        land_area: landAreaText.trim() || null,
        is_demo: isDemoAgreement,
      };
      if (editingAgreement) {
        await apiRequest(`/api/agreements/${editingAgreement.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            draft_text: termsText,
            content_json: structuredContent,
            status: saveStatus,
            rental_amount: Number(rentalPrice) || 0,
            security_deposit: Number(securityDeposit) || 0,
            start_date: startDate,
            end_date: endDate,
            payment_frequency: paymentFrequency || 'monthly',
            duration_text: durationText,
            intended_usage: intendedUsage.trim() || editingAgreement.intended_usage || 'Land Rental',
            language: draftLang,
            owner_name: ownerName.trim() || null,
            seeker_name: seekerName.trim() || null,
            owner_contact: ownerContact.trim() || null,
            seeker_contact: seekerContact.trim() || null,
            land_title: landTitle.trim() || null,
            land_address: landAddress.trim() || null,
            land_type: landType.trim() || null,
            land_area: landAreaText.trim() || null,
            change_note: saveStatus === 'draft' ? 'Saved as draft' : 'Updated agreement',
          }),
        });
        setInfo(saveStatus === 'draft' ? 'Agreement saved as draft.' : 'Agreement updated successfully.');
      } else {
        const selectedReq = selectedReqId
          ? allRequests.find((r) => r.id === selectedReqId)
          : undefined;
        await apiRequest('/api/agreements', {
          method: 'POST',
          body: JSON.stringify({
            request_id: selectedReq?.id ?? null,
            listing_id: selectedReq?.listing_id ?? null,
            owner_id: selectedReq ? (selectedReq.owner_id ?? null) : null,
            seeker_id: selectedReq ? selectedReq.seeker_id : null,
            owner_name: ownerName.trim() || null,
            seeker_name: seekerName.trim() || null,
            owner_contact: ownerContact.trim() || null,
            seeker_contact: seekerContact.trim() || null,
            land_title: landTitle.trim() || null,
            land_address: landAddress.trim() || null,
            land_type: landType.trim() || null,
            land_area: landAreaText.trim() || null,
            rental_amount: Number(rentalPrice) || Number(selectedReq?.listing?.rental_price || 0),
            payment_frequency: paymentFrequency || selectedReq?.listing?.payment_frequency || 'monthly',
            security_deposit: Number(securityDeposit) || 0,
            start_date: startDate,
            end_date: endDate,
            duration_text: durationText,
            intended_usage: intendedUsage.trim() || selectedReq?.intended_purpose || 'Land Rental',
            language: draftLang,
            draft_text: termsText,
            content_json: structuredContent,
            status: saveStatus,
            is_demo: isDemoAgreement,
          }),
        });
        setInfo(
          saveStatus === 'draft'
            ? 'Digital agreement saved as Draft.'
            : 'Digital agreement created and saved. You can now preview, print, or download the PDF.'
        );
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save agreement.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAgreement = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveAgreement('created');
  };

  const handleDownloadPDF = async (agr: {
    id?: string;
    agreement_code: string;
    version?: number;
    title: string;
    address?: string;
    landType?: string;
    area?: string;
    ownerName: string;
    seekerName: string;
    ownerContact?: string;
    seekerContact?: string;
    rentalAmount: number;
    paymentFrequency: string;
    securityDeposit: number;
    durationText?: string;
    startDate: string;
    endDate: string;
    intendedUsage: string;
    isDemo?: boolean;
    content: string;
  }) => {
    const pageW = 1190;
    const pageH = 1684;
    const margin = 72;
    const contentW = pageW - margin * 2;
    const fontFamily = '"Noto Sans", "Noto Sans Telugu", "Noto Sans Devanagari", "Noto Sans Tamil", "Noto Sans Kannada", "Noto Sans Malayalam", "Noto Sans Gujarati", "Noto Sans Bengali", "Noto Nastaliq Urdu", system-ui, sans-serif';

    const makePageCanvas = () => {
      const c = document.createElement('canvas');
      c.width = pageW;
      c.height = pageH;
      const cx = c.getContext('2d')!;
      cx.fillStyle = '#FFFFFF';
      cx.fillRect(0, 0, pageW, pageH);
      return { canvas: c, ctx: cx };
    };

    const pages: HTMLCanvasElement[] = [];
    let current = makePageCanvas();
    pages.push(current.canvas);
    let { ctx } = current;

    // Header Bar
    ctx.fillStyle = '#16A34A';
    ctx.fillRect(0, 0, pageW, 130);

    // Rounded badge + sprout symbol
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(margin, 32, 64, 64, 14);
    ctx.fill();
    ctx.fillStyle = '#16A34A';
    ctx.font = `bold 34px ${fontFamily}`;
    ctx.fillText('B', margin + 20, 76);

    ctx.fillStyle = '#F59E0B';
    ctx.font = `bold 30px ${fontFamily}`;
    ctx.fillText('Bhoomi', margin + 84, 62);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `600 22px ${fontFamily}`;
    ctx.fillText('– Land Rental Application | Digital Agreement', margin + 196, 62);
    ctx.font = `500 18px ${fontFamily}`;
    ctx.fillText(
      `Agreement ID: ${agr.agreement_code} (v${agr.version || 1})`,
      margin + 84,
      94
    );

    let y = 160;

    if (agr.isDemo) {
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(margin, y, contentW, 48);
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2;
      ctx.strokeRect(margin, y, contentW, 48);
      ctx.fillStyle = '#92400E';
      ctx.font = `bold 20px ${fontFamily}`;
      ctx.fillText('DEMO – NOT A LEGAL AGREEMENT (Sample Demonstration Listing)', margin + 18, y + 31);
      y += 70;
    }

    // Metadata box
    const metaLines = [
      `Land Title: ${agr.title}`,
      `Location / Address: ${agr.address || 'As per Bhoomi listing'}`,
      `Category & Area: ${agr.landType || 'Land'} · ${agr.area || 'Specified in listing'}`,
      `Landowner: ${agr.ownerName || 'Landowner'}${agr.ownerContact ? ` (${agr.ownerContact})` : ''}    |    Land Seeker: ${agr.seekerName || 'Land Seeker'}${agr.seekerContact ? ` (${agr.seekerContact})` : ''}`,
      `Rent: ₹${Number(agr.rentalAmount).toLocaleString('en-IN')} / ${agr.paymentFrequency}    |    Deposit: ₹${Number(agr.securityDeposit).toLocaleString('en-IN')}`,
      `Term: ${agr.startDate} to ${agr.endDate} (${agr.durationText || 'Agreed term'})    |    Purpose: ${agr.intendedUsage}`,
    ];
    const metaHeight = metaLines.length * 30 + 30;
    ctx.fillStyle = '#F8F9FA';
    ctx.fillRect(margin, y, contentW, metaHeight);
    ctx.strokeStyle = '#E5E7EB';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(margin, y, contentW, metaHeight);

    ctx.fillStyle = '#111827';
    ctx.font = `600 18px ${fontFamily}`;
    metaLines.forEach((line, idx) => {
      ctx.fillText(line, margin + 20, y + 32 + idx * 30, contentW - 40);
    });
    y += metaHeight + 34;

    // Terms & Conditions Heading
    ctx.fillStyle = '#15803D';
    ctx.font = `bold 22px ${fontFamily}`;
    ctx.fillText('Terms & Conditions', margin, y);
    y += 14;
    ctx.strokeStyle = '#16A34A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(margin, y);
    ctx.lineTo(pageW - margin, y);
    ctx.stroke();
    y += 32;

    // Body text wrapped cleanly across Unicode scripts
    ctx.fillStyle = '#111827';
    ctx.font = `400 20px ${fontFamily}`;
    const bodyLines = wrapCanvasText(ctx, agr.content, contentW);
    const lineHeight = 30;
    const footerReserve = 140;

    for (const line of bodyLines) {
      if (y > pageH - footerReserve) {
        current = makePageCanvas();
        pages.push(current.canvas);
        ctx = current.ctx;
        ctx.fillStyle = '#111827';
        ctx.font = `400 20px ${fontFamily}`;
        y = 84;
      }
      ctx.fillText(line, margin, y);
      y += lineHeight;
    }

    // Signatures Section
    if (y > pageH - 310) {
      current = makePageCanvas();
      pages.push(current.canvas);
      ctx = current.ctx;
      y = 90;
    } else {
      y += 30;
    }

    ctx.strokeStyle = '#D1D5DB';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(margin, y);
    ctx.lineTo(pageW - margin, y);
    ctx.stroke();
    y += 32;

    const halfW = (contentW - 40) / 2;
    ctx.fillStyle = '#111827';
    ctx.font = `bold 19px ${fontFamily}`;
    ctx.fillText('Landowner Signature', margin, y);
    ctx.fillText('Land Seeker Signature', margin + halfW + 40, y);
    y += 34;
    ctx.strokeStyle = '#9CA3AF';
    ctx.beginPath();
    ctx.moveTo(margin, y);
    ctx.lineTo(margin + halfW - 20, y);
    ctx.moveTo(margin + halfW + 40, y);
    ctx.lineTo(pageW - margin - 20, y);
    ctx.stroke();
    y += 24;
    ctx.font = `400 17px ${fontFamily}`;
    ctx.fillText(agr.ownerName || 'Landowner', margin, y);
    ctx.fillText(agr.seekerName || 'Land Seeker', margin + halfW + 40, y);
    y += 24;
    ctx.fillStyle = '#6B7280';
    ctx.font = `400 16px ${fontFamily}`;
    ctx.fillText('Date: ______________________', margin, y);
    ctx.fillText('Date: ______________________', margin + halfW + 40, y);

    y += 44;
    ctx.fillStyle = '#111827';
    ctx.font = `bold 17px ${fontFamily}`;
    ctx.fillText('Witness 1 Signature', margin, y);
    ctx.fillText('Witness 2 Signature', margin + halfW + 40, y);
    y += 30;
    ctx.strokeStyle = '#9CA3AF';
    ctx.beginPath();
    ctx.moveTo(margin, y);
    ctx.lineTo(margin + halfW - 20, y);
    ctx.moveTo(margin + halfW + 40, y);
    ctx.lineTo(pageW - margin - 20, y);
    ctx.stroke();
    y += 24;
    ctx.fillStyle = '#6B7280';
    ctx.font = `400 16px ${fontFamily}`;
    ctx.fillText('Name / Date: ________________________', margin, y);
    ctx.fillText('Name / Date: ________________________', margin + halfW + 40, y);

    ctx.fillStyle = '#6B7280';
    ctx.font = `400 14px ${fontFamily}`;
    ctx.fillText(AGREEMENT_LEGAL_NOTICE, margin, pageH - 42, contentW);

    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const pdfW = doc.internal.pageSize.getWidth();
    const pdfH = doc.internal.pageSize.getHeight();
    pages.forEach((canvas, idx) => {
      if (idx > 0) doc.addPage();
      doc.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, pdfW, pdfH);
    });
    doc.save(`${agr.agreement_code || 'bhoomi-agreement'}.pdf`);

    // Log PDF download in History
    try {
      await apiRequest('/api/history/log', {
        method: 'POST',
        body: JSON.stringify({
          action_type: 'agreement_pdf_downloaded',
          entity_type: 'digital_agreement',
          entity_id: agr.id || undefined,
          details_json: {
            summary: `Downloaded PDF for ${agr.agreement_code} (${agr.title})`,
            agreement_code: agr.agreement_code,
            title: agr.title,
          },
        }),
      });
    } catch {
      // Non-blocking history log
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Top Header with Right Green Generate Agreement Button */}
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#111827]">
            {t('agreements.title')}
          </h1>
          <p className="text-sm text-[#6B7280] mt-1">{t('agreements.subtitle')}</p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t('agreements.generateAgreement')}</span>
        </button>
      </div>

      {/* Legal Notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs sm:text-sm text-amber-900 print:hidden">
        {t('agreements.draftNotice', AGREEMENT_LEGAL_NOTICE)}
      </div>

      {error && !modalOpen && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
          {error}
        </div>
      )}
      {info && (
        <div className="p-3.5 rounded-xl bg-green-50 border border-green-200 text-[#15803D] text-sm">
          {info}
        </div>
      )}

      {/* Main Content */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map((i) => (
            <div key={i} className="bg-white border border-gray-200 rounded-xl h-48 animate-pulse" />
          ))}
        </div>
      ) : agreements.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center max-w-lg mx-auto shadow-xs space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#16A34A]/10 text-[#16A34A] flex items-center justify-center mx-auto">
            <FileText className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-[#111827]">
              {t('agreements.noAgreementsYet')}
            </h2>
            <p className="text-sm text-[#6B7280]">{t('agreements.noAgreementsSub')}</p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('agreements.generateAgreement')}</span>
          </button>
        </div>
      ) : (
        <section className="space-y-4 print:hidden">
          <h2 className="text-lg font-bold text-[#111827]">
            {t('agreements.historyTitle', 'Digital Agreement History')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {agreements.map((agr) => {
              const meta = resolveAgreementMeta(agr);
              const isDemo = meta.isDemo;
              const isStandalone = !agr.request_id && !isDemo;
              const displayStatus = formatAgreementStatus(agr.status);
              return (
                <div
                  key={agr.id}
                  className="bg-white border border-gray-200 rounded-xl p-5 shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold text-[#6B7280]">
                        {agr.agreement_code} (v{agr.version})
                      </span>
                      {isDemo && (
                        <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[10px]">
                          {t('agreements.demoAgreementBadge', 'DEMO – NOT A LEGAL AGREEMENT')}
                        </span>
                      )}
                      {isStandalone && (
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-[#2563EB] font-bold text-[10px]">
                          {t('agreements.standaloneBadge', 'Standalone')}
                        </span>
                      )}
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-md font-bold ${
                        displayStatus === 'Created'
                          ? 'bg-green-50 text-[#15803D]'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {displayStatus === 'Created'
                        ? t('agreements.statusCreated', 'Created')
                        : t('agreements.statusDraft', 'Draft')}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-bold text-base text-[#111827]">
                      {meta.landTitle || agr.intended_usage || t('agreements.customAgreement', 'Custom Land Agreement')}
                    </h3>
                    <p className="text-xs text-[#6B7280] mt-1 tabular-nums">
                      ₹{Number(agr.rental_amount).toLocaleString('en-IN')} / {agr.payment_frequency} ·{' '}
                      {agr.start_date} → {agr.end_date}
                      {agr.duration_text ? ` (${agr.duration_text})` : ''}
                    </p>
                    <p className="text-xs text-[#6B7280] mt-0.5">
                      {meta.ownerName || 'Landowner'}
                      {meta.ownerContact ? ` (${meta.ownerContact})` : ''} ↔{' '}
                      {meta.seekerName || 'Land Seeker'}
                      {meta.seekerContact ? ` (${meta.seekerContact})` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-3 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => openAgreementModal(agr, 'preview')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold text-[#111827] hover:bg-gray-50 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{t('agreements.preview', 'Preview Agreement')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openAgreementModal(agr, 'edit')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold text-[#111827] hover:bg-gray-50 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{t('agreements.edit', 'Edit Agreement')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleDownloadPDF({
                          id: agr.id,
                          agreement_code: agr.agreement_code,
                          version: agr.version,
                          title: meta.landTitle || t('agreements.customAgreement', 'Custom Land Agreement'),
                          address: meta.landAddress || undefined,
                          landType: meta.landType || undefined,
                          area: meta.landArea || undefined,
                          ownerName: meta.ownerName || 'Landowner',
                          seekerName: meta.seekerName || 'Land Seeker',
                          ownerContact: meta.ownerContact || undefined,
                          seekerContact: meta.seekerContact || undefined,
                          rentalAmount: agr.rental_amount,
                          paymentFrequency: agr.payment_frequency,
                          securityDeposit: agr.security_deposit,
                          durationText: agr.duration_text || undefined,
                          startDate: agr.start_date,
                          endDate: agr.end_date,
                          intendedUsage: agr.intended_usage,
                          isDemo,
                          content: agr.draft_text,
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#111827] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{t('agreements.downloadPdf', 'Download PDF')}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Centered White Modal over Dark Backdrop */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden print:shadow-none print:max-h-none print:rounded-none">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between print:hidden">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-[#111827]">
                  {modalMode === 'preview'
                    ? t('agreements.preview')
                    : modalMode === 'edit'
                    ? t('agreements.edit')
                    : t('agreements.generateAgreement')}
                </h2>
                {isDemoAgreement && (
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-xs font-bold">
                    {t('agreements.demoAgreementBadge', 'DEMO – NOT A LEGAL AGREEMENT')}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label={t('common.close')}
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAgreement} className="p-6 overflow-y-auto space-y-4 print:overflow-visible">
              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs">
                  {error}
                </div>
              )}

              {modalMode === 'preview' ? (
                <div className="space-y-4">
                  {isDemoAgreement && (
                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold">
                      {t('agreements.demoAgreementBadge', 'DEMO – NOT A LEGAL AGREEMENT')}
                    </div>
                  )}

                  <div className="p-4 rounded-xl bg-[#F8F9FA] border border-gray-200 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <p>
                      <span className="text-[#6B7280]">Agreement ID: </span>
                      <strong>{editingAgreement?.agreement_code || 'DRAFT'}</strong>
                    </p>
                    <p>
                      <span className="text-[#6B7280]">Land: </span>
                      <strong>{landTitle || t('agreements.customAgreement', 'Custom Land Agreement')}</strong>
                    </p>
                    {landAddress && (
                      <p className="sm:col-span-2">
                        <span className="text-[#6B7280]">Address: </span>
                        <strong>{landAddress}</strong>
                      </p>
                    )}
                    <p>
                      <span className="text-[#6B7280]">{t('agreements.ownerName')}: </span>
                      <strong>{ownerName || '—'}</strong>
                    </p>
                    <p>
                      <span className="text-[#6B7280]">{t('agreements.seekerName')}: </span>
                      <strong>{seekerName || '—'}</strong>
                    </p>
                    <p>
                      <span className="text-[#6B7280]">{t('agreements.ownerContact', 'Landowner Contact Number')}: </span>
                      <strong>{ownerContact || '—'}</strong>
                    </p>
                    <p>
                      <span className="text-[#6B7280]">{t('agreements.seekerContact', 'Land Seeker Contact Number')}: </span>
                      <strong>{seekerContact || '—'}</strong>
                    </p>
                    <p>
                      <span className="text-[#6B7280]">{t('agreements.rentalPrice')}: </span>
                      <strong>
                        ₹{Number(rentalPrice || 0).toLocaleString('en-IN')} / {paymentFrequency}
                      </strong>
                    </p>
                    <p>
                      <span className="text-[#6B7280]">{t('agreements.securityDeposit')}: </span>
                      <strong>₹{Number(securityDeposit || 0).toLocaleString('en-IN')}</strong>
                    </p>
                    <p>
                      <span className="text-[#6B7280]">Term: </span>
                      <strong>
                        {startDate} → {endDate} {durationText ? `(${durationText})` : ''}
                      </strong>
                    </p>
                    {(landType || landAreaText) && (
                      <p>
                        <span className="text-[#6B7280]">Category &amp; Area: </span>
                        <strong>{[landType, landAreaText].filter(Boolean).join(' · ')}</strong>
                      </p>
                    )}
                  </div>

                  <div className="p-5 rounded-xl bg-[#F8F9FA] border border-gray-200 whitespace-pre-wrap text-sm leading-relaxed text-[#111827] max-h-[50vh] overflow-y-auto print:max-h-none">
                    {termsText}
                  </div>

                  {/* Signature Placeholders (Visible in Preview & Print) */}
                  <div className="p-4 rounded-xl border border-gray-200 bg-white space-y-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">
                      {t('agreements.signaturesTitle', 'Signatures & Witnesses')}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
                      <div className="space-y-1.5">
                        <p className="font-semibold text-[#111827]">
                          {t('agreements.ownerSignature', 'Landowner Signature')}
                        </p>
                        <div className="h-10 border-b border-dashed border-gray-400" />
                        <p className="text-[#4B5563]">{ownerName || 'Landowner'}</p>
                        <p className="text-[#6B7280]">{t('agreements.signatureDate', 'Date')}: __________________</p>
                      </div>
                      <div className="space-y-1.5">
                        <p className="font-semibold text-[#111827]">
                          {t('agreements.seekerSignature', 'Land Seeker Signature')}
                        </p>
                        <div className="h-10 border-b border-dashed border-gray-400" />
                        <p className="text-[#4B5563]">{seekerName || 'Land Seeker'}</p>
                        <p className="text-[#6B7280]">{t('agreements.signatureDate', 'Date')}: __________________</p>
                      </div>
                      <div className="space-y-1.5">
                        <p className="font-semibold text-[#111827]">
                          {t('agreements.witness1', 'Witness 1 Signature')}
                        </p>
                        <div className="h-8 border-b border-dashed border-gray-400" />
                        <p className="text-[#6B7280]">Name &amp; {t('agreements.signatureDate', 'Date')}: _______________</p>
                      </div>
                      <div className="space-y-1.5">
                        <p className="font-semibold text-[#111827]">
                          {t('agreements.witness2', 'Witness 2 Signature')}
                        </p>
                        <div className="h-8 border-b border-dashed border-gray-400" />
                        <p className="text-[#6B7280]">Name &amp; {t('agreements.signatureDate', 'Date')}: _______________</p>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-[#6B7280] bg-amber-50 border border-amber-200 rounded-lg p-3">
                    {t('agreements.draftNotice', AGREEMENT_LEGAL_NOTICE)}
                  </p>

                  <div className="flex flex-wrap justify-end gap-3 print:hidden">
                    <button
                      type="button"
                      onClick={() => setModalMode('edit')}
                      className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-semibold cursor-pointer"
                    >
                      {t('agreements.edit')}
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gray-300 text-sm font-semibold cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      <span>{t('agreements.print', 'Print Agreement')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleDownloadPDF({
                          id: editingAgreement?.id,
                          agreement_code: editingAgreement?.agreement_code || 'DRAFT',
                          version: editingAgreement?.version || 1,
                          title: landTitle || 'Agreement',
                          address: landAddress,
                          landType,
                          area: landAreaText,
                          ownerName,
                          seekerName,
                          ownerContact: ownerContact || undefined,
                          seekerContact: seekerContact || undefined,
                          rentalAmount: Number(rentalPrice || 0),
                          paymentFrequency,
                          securityDeposit: Number(securityDeposit || 0),
                          durationText,
                          startDate,
                          endDate,
                          intendedUsage,
                          isDemo: isDemoAgreement,
                          content: termsText,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#16A34A] text-white text-sm font-semibold cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>{t('agreements.downloadPdf')}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {modalMode === 'create' && (
                      <div className="sm:col-span-2 space-y-1.5">
                        <label className="block text-xs font-semibold text-[#6B7280]">
                          {t('agreements.selectRequest')}
                        </label>
                        <select
                          value={selectedReqId}
                          onChange={(e) => populateFromRequest(e.target.value)}
                          className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm bg-white"
                        >
                          <option value="">
                            {t(
                              'agreements.standaloneOption',
                              'Standalone / Custom Agreement (No Request Required)'
                            )}
                          </option>
                          {allRequests.map((req) => (
                            <option key={req.id} value={req.id}>
                              [{req.status.toUpperCase()}] {req.listing?.title || 'Land Listing'} —{' '}
                              {req.intended_purpose}
                              {req.is_demo || req.listing?.is_demo ? ' (Demo)' : ''}
                            </option>
                          ))}
                        </select>
                        <p className="text-[11px] text-[#6B7280]">
                          {t(
                            'agreements.standaloneHint',
                            'You can create a custom digital agreement at any time without an accepted rental request, or pick a request above to auto-fill details.'
                          )}
                        </p>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                        {t('agreements.ownerName')} *
                      </label>
                      <input
                        type="text"
                        required
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                        {t('agreements.seekerName')} *
                      </label>
                      <input
                        type="text"
                        required
                        value={seekerName}
                        onChange={(e) => setSeekerName(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                        {t('agreements.ownerContact', 'Landowner Contact Number')}
                      </label>
                      <input
                        type="tel"
                        value={ownerContact}
                        onChange={(e) => setOwnerContact(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                        {t('agreements.seekerContact', 'Land Seeker Contact Number')}
                      </label>
                      <input
                        type="tel"
                        value={seekerContact}
                        onChange={(e) => setSeekerContact(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                        {t('details.landTitleLabel', 'Land Title')}
                      </label>
                      <input
                        type="text"
                        value={landTitle}
                        onChange={(e) => setLandTitle(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                        {t('owner.rentalDuration')}
                      </label>
                      <input
                        type="text"
                        value={durationText}
                        onChange={(e) => setDurationText(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                        {t('owner.fullAddress', 'Land Address / Location')}
                      </label>
                      <input
                        type="text"
                        value={landAddress}
                        onChange={(e) => setLandAddress(e.target.value)}
                        placeholder="Village / Town, District, State"
                        className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                        {t('owner.landType', 'Land Type')}
                      </label>
                      <select
                        value={landType}
                        onChange={(e) => setLandType(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm bg-white"
                      >
                        <option value="">Select category (optional)</option>
                        <option value="agricultural">Agricultural</option>
                        <option value="commercial">Commercial</option>
                        <option value="other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                        {t('owner.landArea', 'Land Area')}
                      </label>
                      <input
                        type="text"
                        value={landAreaText}
                        onChange={(e) => setLandAreaText(e.target.value)}
                        placeholder="e.g. 2.5 acres or 5000 sq ft"
                        className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                        {t('owner.paymentFrequency', 'Payment Frequency')}
                      </label>
                      <select
                        value={paymentFrequency}
                        onChange={(e) => setPaymentFrequency(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm bg-white"
                      >
                        <option value="monthly">Monthly</option>
                        <option value="quarterly">Quarterly</option>
                        <option value="half_yearly">Half-Yearly</option>
                        <option value="yearly">Yearly</option>
                        <option value="seasonal">Seasonal</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                        {t('owner.intendedUsage', 'Intended Usage')}
                      </label>
                      <input
                        type="text"
                        value={intendedUsage}
                        onChange={(e) => setIntendedUsage(e.target.value)}
                        placeholder="e.g. Paddy farming, Warehouse, Retail shop"
                        className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                        {t('agreements.startDate')} *
                      </label>
                      <input
                        type="date"
                        required
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                        {t('agreements.endDate')} *
                      </label>
                      <input
                        type="date"
                        required
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                        {paymentFrequency === 'monthly'
                          ? t('agreements.monthlyRentalPrice', 'Monthly Rental Price (₹)')
                          : t('agreements.rentalPrice')}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={rentalPrice}
                        onChange={(e) => setRentalPrice(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                        {t('agreements.securityDeposit')}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={securityDeposit}
                        onChange={(e) => setSecurityDeposit(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm tabular-nums"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-[#6B7280] mb-1">
                        {t('nav.language')}
                      </label>
                      <select
                        value={draftLang}
                        onChange={(e) => setDraftLang(e.target.value as SupportedLanguage)}
                        className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm bg-white"
                      >
                        {LANGUAGE_OPTIONS.map((l) => (
                          <option key={l.code} value={l.code}>
                            {l.nativeName} ({l.englishName})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Structured Editable Clause Inputs */}
                  <details className="rounded-xl border border-gray-200 bg-[#F8F9FA] p-3.5">
                    <summary className="text-xs font-bold text-[#111827] cursor-pointer">
                      {t('agreements.structuredClauses', 'Structured Clause Details (Included in AI Draft)')}
                    </summary>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#6B7280] mb-1">
                          {t('agreements.paymentTerms', 'Payment Terms')}
                        </label>
                        <input
                          type="text"
                          value={clauses.payment_terms || ''}
                          onChange={(e) => setClauses({ ...clauses, payment_terms: e.target.value })}
                          className="w-full h-9 px-2.5 rounded-lg border border-gray-300 text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#6B7280] mb-1">
                          {t('agreements.utilityTerms', 'Water & Electricity Charges')}
                        </label>
                        <input
                          type="text"
                          value={clauses.utility_terms || ''}
                          onChange={(e) => setClauses({ ...clauses, utility_terms: e.target.value })}
                          className="w-full h-9 px-2.5 rounded-lg border border-gray-300 text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#6B7280] mb-1">
                          {t('agreements.ownerResponsibilities', 'Owner Responsibilities')}
                        </label>
                        <input
                          type="text"
                          value={clauses.owner_responsibilities || ''}
                          onChange={(e) =>
                            setClauses({ ...clauses, owner_responsibilities: e.target.value })
                          }
                          className="w-full h-9 px-2.5 rounded-lg border border-gray-300 text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#6B7280] mb-1">
                          {t('agreements.seekerResponsibilities', 'Seeker Responsibilities')}
                        </label>
                        <input
                          type="text"
                          value={clauses.seeker_responsibilities || ''}
                          onChange={(e) =>
                            setClauses({ ...clauses, seeker_responsibilities: e.target.value })
                          }
                          className="w-full h-9 px-2.5 rounded-lg border border-gray-300 text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#6B7280] mb-1">
                          {t('agreements.maintenanceTerms', 'Maintenance')}
                        </label>
                        <input
                          type="text"
                          value={clauses.maintenance_terms || ''}
                          onChange={(e) =>
                            setClauses({ ...clauses, maintenance_terms: e.target.value })
                          }
                          className="w-full h-9 px-2.5 rounded-lg border border-gray-300 text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#6B7280] mb-1">
                          {t('agreements.terminationTerms', 'Termination Clause')}
                        </label>
                        <input
                          type="text"
                          value={clauses.termination_terms || ''}
                          onChange={(e) =>
                            setClauses({ ...clauses, termination_terms: e.target.value })
                          }
                          className="w-full h-9 px-2.5 rounded-lg border border-gray-300 text-xs bg-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-[#6B7280] mb-1">
                          {t('agreements.additionalTerms', 'Additional Custom Terms')}
                        </label>
                        <input
                          type="text"
                          value={clauses.additional_terms || ''}
                          onChange={(e) =>
                            setClauses({ ...clauses, additional_terms: e.target.value })
                          }
                          className="w-full h-9 px-2.5 rounded-lg border border-gray-300 text-xs bg-white"
                        />
                      </div>
                    </div>
                  </details>

                  {/* Editable Terms & Conditions with Generate with AI */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-[#6B7280]">
                        {t('agreements.termsConditions')} *
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleInsertStandardTemplate}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 hover:bg-gray-50 text-[#111827] text-xs font-semibold cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>{t('agreements.insertTemplate', 'Insert Standard Template')}</span>
                        </button>
                        <button
                          type="button"
                          disabled={generating}
                          onClick={handleGenerateTermsWithAI}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#16A34A]/10 hover:bg-[#16A34A]/20 text-[#15803D] text-xs font-semibold disabled:opacity-50 cursor-pointer"
                        >
                          <Bot className="w-4 h-4" />
                          <span>
                            {generating ? t('common.loading') : t('agreements.generateWithAi')}
                          </span>
                        </button>
                      </div>
                    </div>

                    <textarea
                      required
                      rows={9}
                      value={termsText}
                      onChange={(e) => setTermsText(e.target.value)}
                      placeholder="Click 'Generate with AI' or write editable rental agreement clauses..."
                      className="w-full p-3 rounded-xl border border-gray-300 text-sm leading-relaxed"
                    />
                  </div>

                  <div className="flex flex-wrap justify-end gap-3 pt-2 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="px-4 py-2.5 rounded-lg border border-gray-300 text-sm font-medium text-[#111827] hover:bg-gray-50 cursor-pointer"
                    >
                      {t('common.cancel')}
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => saveAgreement('draft')}
                      className="px-4 py-2.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-sm font-semibold disabled:opacity-50 cursor-pointer"
                    >
                      {t('agreements.saveDraft', 'Save Draft')}
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-5 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
                    >
                      {saving
                        ? t('common.loading')
                        : editingAgreement
                        ? t('agreements.save')
                        : t('agreements.createAgreement')}
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
