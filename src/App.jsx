import { useState, useEffect, useRef, useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Globe, Plus, Search, Settings, Trash2, Edit3, Bell, Moon, Sun, LayoutGrid, List, Table2, Filter, Tag, Clock, AlertTriangle, X, Save, Upload, Folder, Home, Languages, RefreshCcw, ChevronRight, ChevronLeft, Archive, Eye, EyeOff, Package, Star, Copy, Users, DollarSign, TrendingUp, CheckCircle2 } from "lucide-react";

// ── localStorage helpers (sync — works everywhere) ──────────
function lsGet(k) {
  try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch { return null; }
}
function lsSet(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch(e) { console.warn("localStorage full:", e); }
}

// ── JSON Backup / Restore ────────────────────────────────────
function exportBackup(domains, trash, groups, cfg) {
  const data = { version: 2, exportedAt: new Date().toISOString(), domains, trash, groups, cfg };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = `domain-crm-backup-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function importBackup(file, onSuccess, onError) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      if (!data.domains || !Array.isArray(data.domains)) throw new Error("Invalid backup file");
      onSuccess(data);
    } catch(err) { onError(err.message); }
  };
  reader.readAsText(file);
}

// ── CSV Export ────────────────────────────────────────────────
function exportCSV(domains) {
  const rows = [["Domain","Type","Price","Status","Company","Email","Contact","Lead Status","Sent","Notes"]];
  domains.forEach(d => {
    const leads = d.leads || [];
    if (leads.length === 0) {
      rows.push([d.name, d.type||"", d.askingPrice||"", d.status, "", "", "", "", "", (d.notes||"").replace(/,/g," ")]);
    } else {
      leads.forEach(l => rows.push([d.name, d.type||"", d.askingPrice||"", d.status, l.companyName, l.email||"", l.contactName||"", l.status, l.sentDate||"", (l.notes||"").replace(/,/g," ")]));
    }
  });
  const csv  = rows.map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = "domain_crm.csv";
  a.click();
  URL.revokeObjectURL(url);
}

// ── Translations ──────────────────────────────────────────────
const LANG = {
  ar: {
    app:"Domain CRM Pro", sub:"نظام إدارة وتسويق الدومينات",
    dashboard:"الإحصائيات", domains:"الدومينات", sold:"المبيعات", leads:"العملاء",
    prospects:"اقتراحات AI", groups:"المجموعات", trash:"المحذوفات", settings:"الإعدادات",
    addDomain:"+ دومين", addLead:"+ عميل", addGroup:"+ مجموعة",
    search:"بحث سريع في كل شيء...", exportCSV:"📤 CSV", edit:"تعديل", delete:"حذف",
    save:"حفظ", cancel:"إلغاء", add:"إضافة", restore:"استعادة",
    domainName:"اسم الدومين", domainType:"نوع الدومين", askPrice:"سعر البيع ($)",
    purchaseCost:"تكلفة الشراء ($)", renewalCost:"تكلفة التجديد/سنة ($)",
    purchaseDate:"تاريخ الشراء", years:"سنوات التسجيل", registrar:"المسجّل",
    group:"المجموعة", status:"الحالة", notes:"ملاحظات", estimatedValue:"القيمة التقديرية ($)",
    soldPrice:"سعر البيع الفعلي ($)", soldDate:"تاريخ البيع", profit:"الربح الصافي",
    potentialBuyer:"المشتري المحتمل", uploadImage:"رفع صورة",
    companyName:"اسم الشركة", currentDomain:"دومينهم الحالي",
    email:"الإيميل", contactName:"اسم جهة الاتصال", msgLang:"لغة الرسالة",
    sentDate:"تاريخ الإرسال", genMsg:"✨ رسالة AI", generating:"⏳ جاري...",
    copy:"📋 نسخ", copied:"✅ نُسخ!", followup:"⚠️ يحتاج متابعة",
    daysSince:"يوم منذ الإرسال", allStatus:"كل الحالات",
    analyzing:"🔍 يحلل ويبحث...", prospectSub:"AI يبحث عبر كل دوماناتك",
    reminderDue:"متابعة مطلوبة", addProspect:"⭐ أضف كعميل",
    totalDomains:"إجمالي الدومينات", forSale:"للبيع", expiringSoon:"تنتهي قريباً",
    totalValue:"إجمالي القيمة", totalProfit:"إجمالي الأرباح", totalCost:"إجمالي التكاليف",
    expiresIn:"ينتهي خلال", expired:"منتهي", months:"شهر", days:"يوم",
    noDomainsYet:"لا توجد دومينات", noLeads:"لا يوجد عملاء", noResults:"لا توجد نتائج",
    trashEmpty:"سلة المحذوفات فارغة", emptyTrash:"تفريغ", confirmDelete:"نقل إلى المحذوفات؟",
    for_sale:"للبيع", reserved:"محتجز", soldLabel:"مباع",
    theme:"الثيم", dark:"داكن", light:"فاتح", language:"اللغة",
    navStyle:"القائمة", viewMode:"عرض", sidebar:"جانبي", topnav:"علوي", bottomnav:"سفلي",
    grid:"بطاقات", list:"قائمة", table:"جدول",
    sortBy:"ترتيب", byExpiry:"الانتهاء", byName:"الاسم", byValue:"القيمة", byDate:"التاريخ", byRegistrar:"المسجّل",
    searchResults:"نتائج البحث", allGroups:"كل المجموعات",
    replyRate:"معدل الرد", convRate:"معدل التحويل", totalLeads:"إجمالي العملاء",
    unsent:"لم يُرسل", sent:"مرسل", replied:"رد", negotiating:"مفاوضة", closed:"مغلق",
    backupTitle:"النسخ الاحتياطي", backupExport:"تصدير بيانات كاملة (JSON)",
    backupImport:"استيراد نسخة احتياطية", backupWarn:"⚠️ سيستبدل كل البيانات الحالية",
    backupSuccess:"✅ تم الاستيراد بنجاح!", backupError:"❌ ملف غير صالح",
    apiKeyTitle:"مفتاح Anthropic API", apiKeyDesc:"أدخل مفتاحك من console.anthropic.com — يُحفظ محلياً في متصفحك فقط ولا يُرسل لأي خادم خارجي.",
    apiKeyPlaceholder:"sk-ant-api03-...", apiKeySave:"حفظ المفتاح", apiKeySaved:"✅ تم الحفظ!",
    apiKeyMissing:"⚠️ أدخل API Key في الإعدادات أولاً", apiKeyClear:"حذف المفتاح",
    apiKeyStatus:"الحالة:", apiKeyActive:"✅ مفعّل", apiKeyNone:"❌ غير مُدخل",
  },
  en: {
    app:"Domain CRM Pro", sub:"Domain Sales Management System",
    dashboard:"Dashboard", domains:"Domains", sold:"Sold", leads:"Leads",
    prospects:"AI Prospects", groups:"Groups", trash:"Trash", settings:"Settings",
    addDomain:"+ Domain", addLead:"+ Lead", addGroup:"+ Group",
    search:"Search everything...", exportCSV:"📤 CSV", edit:"Edit", delete:"Delete",
    save:"Save", cancel:"Cancel", add:"Add", restore:"Restore",
    domainName:"Domain Name", domainType:"Domain Type", askPrice:"Asking Price ($)",
    purchaseCost:"Purchase Cost ($)", renewalCost:"Renewal/Year ($)",
    purchaseDate:"Purchase Date", years:"Reg. Years", registrar:"Registrar",
    group:"Group", status:"Status", notes:"Notes", estimatedValue:"Est. Value ($)",
    soldPrice:"Sold Price ($)", soldDate:"Sale Date", profit:"Net Profit",
    potentialBuyer:"Potential Buyer", uploadImage:"Upload Image",
    companyName:"Company Name", currentDomain:"Their Current Domain",
    email:"Email", contactName:"Contact Name", msgLang:"Message Language",
    sentDate:"Sent Date", genMsg:"✨ AI Message", generating:"⏳ Generating...",
    copy:"📋 Copy", copied:"✅ Copied!", followup:"⚠️ Needs Follow-up",
    daysSince:"days since sent", allStatus:"All Statuses",
    analyzing:"🔍 Analyzing & Searching...", prospectSub:"AI searches across all your domains",
    reminderDue:"Follow-up Due", addProspect:"⭐ Add as Lead",
    totalDomains:"Total Domains", forSale:"For Sale", expiringSoon:"Expiring Soon",
    totalValue:"Total Value", totalProfit:"Total Profit", totalCost:"Total Cost",
    expiresIn:"Expires in", expired:"Expired", months:"mo", days:"d",
    noDomainsYet:"No domains yet", noLeads:"No leads yet", noResults:"No results found",
    trashEmpty:"Trash is empty", emptyTrash:"Empty", confirmDelete:"Move to trash?",
    for_sale:"For Sale", reserved:"Reserved", soldLabel:"Sold",
    theme:"Theme", dark:"Dark", light:"Light", language:"Language",
    navStyle:"Navigation", viewMode:"View", sidebar:"Sidebar", topnav:"Top", bottomnav:"Bottom",
    grid:"Grid", list:"List", table:"Table",
    sortBy:"Sort By", byExpiry:"Expiry", byName:"Name", byValue:"Value", byDate:"Date", byRegistrar:"Registrar",
    searchResults:"Search Results", allGroups:"All Groups",
    replyRate:"Reply Rate", convRate:"Conv. Rate", totalLeads:"Total Leads",
    unsent:"Unsent", sent:"Sent", replied:"Replied", negotiating:"Negotiating", closed:"Closed",
    backupTitle:"Data Backup", backupExport:"Export Full Backup (JSON)",
    backupImport:"Import Backup", backupWarn:"⚠️ Will replace all current data",
    backupSuccess:"✅ Import successful!", backupError:"❌ Invalid file",
    apiKeyTitle:"Anthropic API Key", apiKeyDesc:"Enter your key from console.anthropic.com — saved locally in your browser only, never sent anywhere.",
    apiKeyPlaceholder:"sk-ant-api03-...", apiKeySave:"Save Key", apiKeySaved:"✅ Saved!",
    apiKeyMissing:"⚠️ Add your API Key in Settings first", apiKeyClear:"Clear Key",
    apiKeyStatus:"Status:", apiKeyActive:"✅ Active", apiKeyNone:"❌ Not set",
  }
};

// ── Constants ─────────────────────────────────────────────────
const LEAD_STATUS = {
  unsent:      { ar:"لم يُرسل", en:"Unsent",      c:"#64748b", bg:"#0f172a" },
  sent:        { ar:"مرسل",     en:"Sent",        c:"#3b82f6", bg:"#0d2040" },
  replied:     { ar:"رد",       en:"Replied",     c:"#f59e0b", bg:"#231800" },
  negotiating: { ar:"مفاوضة",  en:"Negotiating", c:"#a855f7", bg:"#1a0d2e" },
  closed:      { ar:"مغلق",    en:"Closed",      c:"#22c55e", bg:"#0a1f12" },
};

const DOM_STATUS_CFG = {
  for_sale: { bg:"#1e3a5f", c:"#60a5fa", border:"#2563eb" },
  sold:     { bg:"#14532d", c:"#4ade80", border:"#16a34a" },
  reserved: { bg:"#431407", c:"#fb923c", border:"#ea580c" },
};

const TYPES = [
  {v:"emd_local",  ar:"EMD محلي",   en:"Local EMD"},
  {v:"brandable",  ar:"براندابل",    en:"Brandable"},
  {v:"keyword",    ar:"كيورد عام",   en:"Generic Keyword"},
  {v:"geo_niche",  ar:"جيو + نيش",  en:"Geo + Niche"},
  {v:"b2b_tech",   ar:"B2B تقني",    en:"B2B Tech"},
];

const DEF_GROUPS = [
  {id:"g1",name:"تقنية",nameEn:"Tech",color:"#6366f1"},
  {id:"g2",name:"طبية",nameEn:"Medical",color:"#22c55e"},
  {id:"g3",name:"عقارات",nameEn:"Real Estate",color:"#f59e0b"},
  {id:"g4",name:"تعليم",nameEn:"Education",color:"#06b6d4"},
  {id:"g5",name:"تجارة",nameEn:"Commerce",color:"#ec4899"},
];

const DEF_CFG = { theme:"dark", lang:"ar", navStyle:"sidebar", viewMode:"grid", sortBy:"expiry", collapsed:false, apiKey:"" };
const FOLLOWUP_DAYS = [3, 5, 5, 7];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,6);

// ── Helpers ───────────────────────────────────────────────────
function getExpiry(domain) {
  if (!domain.purchaseDate || !domain.years) return null;
  const p = new Date(domain.purchaseDate);
  const exp = new Date(p); exp.setFullYear(exp.getFullYear() + +domain.years);
  const today = new Date();
  const daysLeft = Math.ceil((exp - today) / 86400000);
  const totalDays = Math.ceil((exp - p) / 86400000);
  const abs = Math.abs(daysLeft);
  return {
    exp, daysLeft, totalDays,
    months: Math.floor(abs / 30), days: abs % 30,
    pct: Math.max(0, Math.min(100, daysLeft / totalDays * 100)),
    color: daysLeft > 90 ? "#22c55e" : daysLeft > 14 ? "#f59e0b" : "#ef4444",
    expired: daysLeft <= 0,
  };
}
const daysSince = d => d ? Math.floor((Date.now()-new Date(d))/86400000) : null;
const totalCost = d => (+d.purchaseCost || 0) + (d.renewalsHistory || []).reduce((s,r) => s + +r.cost, 0);
const netProfit = d => d.status === "sold" && d.soldPrice ? +d.soldPrice - totalCost(d) : null;

function getNextFollowup(lead) {
  if (lead.status !== "sent" && lead.status !== "replied") return null;
  const d = daysSince(lead.sentDate);
  if (d === null) return null;
  let cum = 0;
  for (const days of FOLLOWUP_DAYS) {
    cum += days;
    if (d < cum) return cum - d;
    if (d === cum) return 0;
  }
  return null;
}

const emptyDomain = () => ({id:uid(),name:"",groupId:"g1",type:"emd_local",registrar:"",purchaseDate:"",years:1,purchaseCost:"",renewalCostY:"",renewalsHistory:[],status:"for_sale",askingPrice:"",estimatedValue:"",soldPrice:"",soldDate:"",potentialBuyer:"",notes:"",image:null,leads:[],createdAt:new Date().toISOString()});
const emptyLead   = () => ({id:uid(),companyName:"",currentDomain:"",email:"",contactName:"",language:"en",status:"unsent",sentDate:"",notes:""});

// ── Theme colors ──────────────────────────────────────────────
const DARK  = { bg:"#07070e", card:"#0e0e1c", border:"#1c1c30", text:"#e2e8f0", sub:"#94a3b8", accent:"#6366f1", aLight:"#1e1e3f", hover:"#111120", inp:"#0a0a16", sidebar:"#0b0b18", gold:"#d4af37", gold2:"#f0c040" };
const LIGHT = { bg:"#f0f4ff", card:"#ffffff", border:"#e2e8f0", text:"#1e293b", sub:"#64748b", accent:"#6366f1", aLight:"#ede9fe", hover:"#f8fafc", inp:"#f1f5f9", sidebar:"#fff", gold:"#b5900e", gold2:"#c8a000" };

// ═══════════════════════════════════════════════════════════════
export default function App() {
  const [domains, setDomains] = useState([]);
  const [trash, setTrash]     = useState([]);
  const [groups, setGroups]   = useState(DEF_GROUPS);
  const [cfg, setCfg]         = useState(DEF_CFG);
  const loadedRef = useRef(false); // prevents saving before initial load

  // UI state
  const [page, setPage]             = useState("dashboard");
  const [q, setQ]                   = useState("");
  const [globalSearch, setGlobalSearch] = useState("");
  const [fStatus, setFStatus]       = useState("all");
  const [fGroup, setFGroup]         = useState("all");
  const [selDomain, setSelDomain]   = useState(null);
  const [modal, setModal]           = useState(null);
  const [editingDomain, setEditingDomain] = useState(null);
  const [editingLead, setEditingLead]     = useState(null);
  const [editingLeadDomId, setEditingLeadDomId] = useState(null);
  const [delId, setDelId]           = useState(null);
  const [detailId, setDetailId]     = useState(null);
  const [toasts, setToasts]         = useState([]);
  const [showNotif, setShowNotif]   = useState(false);
  const [domainForm, setDomainForm] = useState(emptyDomain());
  const [leadForm, setLeadForm]     = useState(emptyLead());
  const [newGroup, setNewGroup]     = useState({name:"",nameEn:"",color:"#6366f1"});
  const [editGroup, setEditGroup]   = useState(null);
  const [collapsed, setCollapsed]   = useState(false);

  // Leads / AI state
  const [genMsg, setGenMsg]         = useState(null);
  const [generatingFor, setGeneratingFor] = useState(null);
  const [copied, setCopied]         = useState(false);
  const [prospects, setProspects]   = useState([]);
  const [prospecting, setProspecting] = useState(false);
  const [prospectPage, setProspectPage] = useState(0);
  const prospectRef    = useRef(false);
  const prospectBottom = useRef(null);
  const imgRef         = useRef(null);
  const importRef      = useRef(null);

  const L    = LANG[cfg.lang];
  const dark = cfg.theme === "dark";
  const C    = dark ? DARK : LIGHT;
  const isRTL = cfg.lang === "ar";
  const dir   = isRTL ? "rtl" : "ltr";

  const css = `
    @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700;800&family=IBM+Plex+Mono:wght@400;600&display=swap');
    *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
    body,html{height:100%;overflow:hidden;}
    ::-webkit-scrollbar{width:4px;height:4px;}
    ::-webkit-scrollbar-track{background:transparent;}
    ::-webkit-scrollbar-thumb{background:${C.border};border-radius:4px;}
    *{font-family:'Sora',sans-serif;}
    input,select,textarea{font-family:'Sora',sans-serif!important;}
    .dc{transition:transform 0.18s ease,box-shadow 0.18s ease;}
    .dc:hover{transform:translateY(-3px);box-shadow:0 12px 32px rgba(99,102,241,0.18);}
    .ni{transition:background 0.12s,color 0.12s;}
    .ni:hover{background:${C.hover}!important;}
    .ni.act{background:${C.aLight}!important;color:${C.accent}!important;}
    .bp{transition:all 0.15s;}
    .bp:hover{opacity:0.85;transform:translateY(-1px);}
    input:focus,select:focus,textarea:focus{outline:2px solid ${C.accent}40;border-color:${C.accent}!important;}
    .mo{position:fixed;inset:0;background:rgba(0,0,0,0.75);backdrop-filter:blur(6px);z-index:999;display:flex;align-items:center;justify-content:center;}
    .mb{background:${C.card};border:1px solid ${C.border};border-radius:20px;padding:28px;max-width:640px;width:95%;max-height:90vh;overflow-y:auto;}
    .grid2{display:grid;grid-template-columns:1fr 1fr;gap:14px;}
    @keyframes slideIn{from{opacity:0;transform:translateY(10px);}to{opacity:1;transform:translateY(0);}}
    @keyframes toastIn{from{opacity:0;transform:translateX(60px);}to{opacity:1;transform:translateX(0);}}
    @keyframes spin{to{transform:rotate(360deg);}}
    .slide{animation:slideIn 0.25s ease;}
    .toast-item{animation:toastIn 0.3s ease;}
    .spin{animation:spin 1s linear infinite;}
    @keyframes pulse{0%,100%{opacity:1;}50%{opacity:0.5;}}
    .pulse{animation:pulse 2s infinite;}
    .badge{border:1px solid;border-radius:20px;padding:2px 9px;font-size:11px;font-weight:700;}
  `;

  // ── Load from localStorage (runs once on mount) ─────────────
  useEffect(() => {
    const d = lsGet("crm_domains");
    const t = lsGet("crm_trash");
    const g = lsGet("crm_groups");
    const s = lsGet("crm_cfg");
    if (d) setDomains(d);
    if (t) setTrash(t);
    if (g) setGroups(g);
    if (s) setCfg(prev => ({...DEF_CFG, ...s}));
    // Mark as loaded after setState queue processes
    setTimeout(() => { loadedRef.current = true; }, 0);
  }, []);

  // ── Auto-save to localStorage ────────────────────────────────
  useEffect(() => { if (loadedRef.current) lsSet("crm_domains", domains); }, [domains]);
  useEffect(() => { if (loadedRef.current) lsSet("crm_trash",   trash);   }, [trash]);
  useEffect(() => { if (loadedRef.current) lsSet("crm_groups",  groups);  }, [groups]);
  useEffect(() => { if (loadedRef.current) lsSet("crm_cfg",     cfg);     }, [cfg]);

  // ── Notifications ──────────────────────────────────────────
  const notifs = useMemo(() => {
    const ns = [];
    domains.forEach(d => {
      const e = getExpiry(d);
      if (e && e.daysLeft > 0 && e.daysLeft <= 14) ns.push({id:d.id,domain:d.name,days:e.daysLeft,lvl:e.daysLeft<=7?"urgent":"warn"});
      (d.leads||[]).forEach(l => {
        const next = getNextFollowup(l);
        if (next !== null && next <= 0) ns.push({id:l.id,domain:d.name,lead:l.companyName,lvl:"followup"});
      });
    });
    return ns;
  }, [domains]);

  const toast = (msg, type="ok") => {
    const id = uid();
    setToasts(p => [...p, {id,msg,type}]);
    setTimeout(() => setToasts(p => p.filter(t=>t.id!==id)), 3000);
  };

  // ── Global search ──────────────────────────────────────────
  const searchResults = useMemo(() => {
    if (!globalSearch.trim()) return [];
    const qq = globalSearch.toLowerCase();
    const res = [];
    domains.forEach(d => {
      if (d.name.toLowerCase().includes(qq)) res.push({type:"domain",domain:d});
      (d.leads||[]).forEach(l => {
        if ((l.companyName+l.email+l.contactName+l.currentDomain).toLowerCase().includes(qq))
          res.push({type:"lead",domain:d,lead:l});
      });
    });
    return res;
  }, [globalSearch, domains]);

  // ── Follow-up alerts ───────────────────────────────────────
  const allFollowups = useMemo(() => {
    const res = [];
    domains.forEach(d => (d.leads||[]).forEach(l => {
      const next = getNextFollowup(l);
      if (next !== null && next <= 0) res.push({domain:d, lead:l});
    }));
    return res;
  }, [domains]);

  // ── Stats ──────────────────────────────────────────────────
  const stats = useMemo(() => {
    const allLeads = domains.flatMap(d => d.leads||[]);
    const sent = allLeads.filter(l=>l.status!=="unsent");
    const replied = allLeads.filter(l=>["replied","negotiating","closed"].includes(l.status));
    const closed = allLeads.filter(l=>l.status==="closed");
    const soldDomains = domains.filter(d=>d.status==="sold");
    return {
      total: domains.length,
      forSale: domains.filter(d=>d.status==="for_sale").length,
      reserved: domains.filter(d=>d.status==="reserved").length,
      soldCount: soldDomains.length,
      expiring: domains.filter(d=>{ const e=getExpiry(d); return e&&e.daysLeft>0&&e.daysLeft<=30; }).length,
      value: domains.filter(d=>d.status!=="sold").reduce((s,d)=>s+(+d.estimatedValue||0),0),
      totalRevenue: soldDomains.reduce((s,d)=>s+(+d.soldPrice||0),0),
      totalProfits: soldDomains.reduce((s,d)=>s+(netProfit(d)||0),0),
      cost: domains.reduce((s,d)=>s+totalCost(d),0),
      leadsTotal: allLeads.length, sent:sent.length, replied:replied.length, closed:closed.length,
      replyRate: sent.length ? Math.round(replied.length/sent.length*100) : 0,
      convRate: sent.length ? Math.round(closed.length/sent.length*100) : 0,
    };
  }, [domains]);

  // ── Filtered domains ───────────────────────────────────────
  const filtered = useMemo(() => {
    return domains.filter(d => {
      const qq = q.toLowerCase();
      const mQ = !qq || d.name.toLowerCase().includes(qq) || (d.notes||"").toLowerCase().includes(qq);
      const mS = fStatus==="all" || d.status===fStatus;
      const mG = fGroup==="all" || d.groupId===fGroup;
      return mQ && mS && mG;
    }).sort((a,b) => {
      if (cfg.sortBy==="expiry") { const ae=getExpiry(a),be=getExpiry(b); return (ae?ae.daysLeft:9999)-(be?be.daysLeft:9999); }
      if (cfg.sortBy==="name") return a.name.localeCompare(b.name);
      if (cfg.sortBy==="value") return (+b.estimatedValue||0)-(+a.estimatedValue||0);
      if (cfg.sortBy==="registrar") return (a.registrar||"").localeCompare(b.registrar||"");
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [domains, q, fStatus, fGroup, cfg.sortBy]);

  const activeFiltered = filtered.filter(d=>d.status!=="sold");
  const soldFiltered   = domains.filter(d=>d.status==="sold").sort((a,b)=>new Date(b.soldDate||b.createdAt).getTime()-new Date(a.soldDate||a.createdAt).getTime());
  const chartData = groups.map(g => ({name:cfg.lang==="ar"?g.name:g.nameEn, count:domains.filter(d=>d.groupId===g.id).length, value:domains.filter(d=>d.groupId===g.id).reduce((s,d)=>s+(+d.estimatedValue||0),0), color:g.color})).filter(g=>g.count>0);
  const statusData = [
    {name:L.for_sale, val:stats.forSale, color:"#60a5fa"},
    {name:L.soldLabel, val:stats.soldCount, color:"#4ade80"},
    {name:L.reserved, val:stats.reserved, color:"#fb923c"},
  ].filter(x=>x.val>0);

  // ── CRUD Domains ───────────────────────────────────────────
  function saveDomain(data) {
    if (data.id && domains.find(d=>d.id===data.id)) {
      setDomains(p => p.map(d=>d.id===data.id?data:d));
    } else {
      setDomains(p => [...p, {...data, id:uid(), leads:[], createdAt:new Date().toISOString()}]);
    }
    setModal(null); setEditingDomain(null); toast(L.save+" ✓");
  }
  function doDeleteDomain(id) {
    const d = domains.find(x=>x.id===id);
    if (d) { setTrash(p=>[{...d,deletedAt:new Date().toISOString()},...p]); setDomains(p=>p.filter(x=>x.id!==id)); toast(L.delete+" ✓","warn"); }
    setModal(null); setDelId(null);
  }
  function doRestoreDomain(id) {
    const d = trash.find(x=>x.id===id);
    if (d) { const {deletedAt,...rest}=d; setDomains(p=>[...p,rest]); setTrash(p=>p.filter(x=>x.id!==id)); toast(L.restore+" ✓"); }
  }

  // ── CRUD Leads ─────────────────────────────────────────────
  function saveLead(domainId) {
    setDomains(p => p.map(d => {
      if (d.id !== domainId) return d;
      if (editingLead) return {...d, leads:(d.leads||[]).map(l=>l.id===editingLead?{...leadForm,id:editingLead}:l)};
      return {...d, leads:[...(d.leads||[]),{...leadForm,id:uid()}]};
    }));
    setModal(null); setEditingLead(null); setEditingLeadDomId(null); setLeadForm(emptyLead()); toast(L.save+" ✓");
  }
  function updateLeadStatus(domainId, leadId, status) {
    setDomains(p => p.map(d => {
      if (d.id !== domainId) return d;
      return {...d, leads:(d.leads||[]).map(l => l.id!==leadId?l:{
        ...l, status,
        sentDate: status==="sent"&&!l.sentDate ? new Date().toISOString().split("T")[0] : l.sentDate
      })};
    }));
  }
  function deleteLead(domainId, leadId) {
    setDomains(p=>p.map(d=>d.id!==domainId?d:{...d,leads:(d.leads||[]).filter(l=>l.id!==leadId)}));
    toast(L.delete+" ✓","warn");
  }

  // ── AI helpers ─────────────────────────────────────────────
  function aiHeaders() {
    return {
      "Content-Type": "application/json",
      "x-api-key": cfg.apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    };
  }

  // ── AI Message ─────────────────────────────────────────────
  async function generateMessage(domain, lead) {
    if (!cfg.apiKey) { toast(L.apiKeyMissing, "warn"); return; }
    setGeneratingFor(lead.id); setGenMsg(null);
    const langLabel = lead.language==="ar"?"Arabic (Algerian business style)":lead.language==="fr"?"French":"English";
    const dtype = TYPES.find(t=>t.v===domain.type);
    const prompt = `You are an expert domain broker. Write a highly personalized outreach message.

DOMAIN FOR SALE: "${domain.name}"
Type: ${dtype ? dtype.en : ""}
Asking Price: ${domain.askingPrice ? "$"+domain.askingPrice : "negotiable"}
Domain notes: ${domain.notes||"none"}

PROSPECT: "${lead.companyName}"
Their current domain: ${lead.currentDomain||"unknown"}
Contact: ${lead.contactName||"not specified"}
Notes: ${lead.notes||"none"}

Analyze how "${domain.name}" fits "${lead.companyName}", identify 2-3 weaknesses of their current domain/branding, show how "${domain.name}" solves those weaknesses.

Write in ${langLabel}. Max 6 sentences, professional and persuasive.

Output:
Subject: [subject line]
---
[email body]
---
Tone: [why this tone]`;
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: aiHeaders(),
        body: JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:1000,
          messages:[{role:"user",content:prompt}] })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      const text = (data.content||[]).map(b=>b.type==="text"?b.text:"").join("") || "No response.";
      setGenMsg({leadId:lead.id,text});
    } catch(err) { setGenMsg({leadId:lead.id,text:"❌ "+(err.message||"Error connecting to AI.")}); }
    setGeneratingFor(null);
  }

  // ── Prospects ──────────────────────────────────────────────
  async function loadProspects() {
    if (!cfg.apiKey) { toast(L.apiKeyMissing, "warn"); return; }
    if (prospecting || prospectRef.current || domains.length===0) return;
    prospectRef.current = true; setProspecting(true);
    const allD = domains.map(d=>`"${d.name}" (${(TYPES.find(t=>t.v===d.type)||{}).en||d.type}, $${d.askingPrice||"negotiable"})`).join("; ");
    const existing = domains.flatMap(d=>(d.leads||[]).map(l=>l.companyName.toLowerCase()));
    const prompt = `You are an expert domain broker. I own: ${allD}. Already contacted: ${existing.join(",")||"none"}.
Find 5 NEW high-potential prospect companies for batch ${prospectPage+1}.
Respond ONLY with valid JSON array (no markdown):
[{"companyName":"","currentDomain":"","industry":"","companySize":"","recommendedDomain":"","matchScore":85,"weaknesses":[],"whyThisDomain":"","estimatedEmail":"","contactName":"","location":""}]`;
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: aiHeaders(),
        body: JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:2000,
          messages:[{role:"user",content:prompt}] })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      const text = (data.content||[]).map(b=>b.type==="text"?b.text:"").join("");
      const clean = text.replace(/```json|```/g,"").trim();
      const start = clean.indexOf("["); const end = clean.lastIndexOf("]");
      if (start!==-1&&end!==-1) { const arr = JSON.parse(clean.slice(start,end+1)); setProspects(p=>[...p,...arr]); setProspectPage(p=>p+1); }
    } catch(e) { console.error(e); }
    setProspecting(false); prospectRef.current = false;
  }

  function addProspectAsLead(pItem) {
    const domId = selDomain || (domains.length>0 ? domains[0].id : null);
    if (!domId) { toast("اختر دومين أولاً"); return; }
    const lead = {id:uid(),companyName:pItem.companyName,currentDomain:pItem.currentDomain||"",email:pItem.estimatedEmail||"",contactName:pItem.contactName||"",language:"en",status:"unsent",sentDate:"",notes:`Score:${pItem.matchScore}% | ${pItem.whyThisDomain}`};
    setDomains(p=>p.map(d=>d.id===domId?{...d,leads:[...(d.leads||[]),lead]}:d));
    setProspects(p=>p.filter(x=>x.companyName!==pItem.companyName));
    toast(pItem.companyName+" ✓");
  }

  useEffect(() => {
    if (page!=="prospects") return;
    if (prospects.length===0) loadProspects();
  }, [page]);

  useEffect(() => {
    if (page!=="prospects") return;
    const obs = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && !prospecting) loadProspects();
    }, {threshold:0.1});
    if (prospectBottom.current) obs.observe(prospectBottom.current);
    return () => obs.disconnect();
  }, [page, prospecting]);

  // ── Nav pages ──────────────────────────────────────────────
  const navPages = [
    {id:"dashboard", icon:<Home size={18}/>, label:L.dashboard},
    {id:"domains",   icon:<Globe size={18}/>, label:L.domains, badge:stats.forSale+stats.reserved||null},
    {id:"sold",      icon:<CheckCircle2 size={18}/>, label:L.sold, badge:stats.soldCount||null},
    {id:"leads",     icon:<Users size={18}/>, label:L.leads, badge:stats.leadsTotal||null},
    {id:"prospects", icon:<Star size={18}/>, label:L.prospects},
    {id:"groups",    icon:<Folder size={18}/>, label:L.groups},
    {id:"trash",     icon:<Trash2 size={18}/>, label:L.trash, badge:trash.length||null},
    {id:"settings",  icon:<Settings size={18}/>, label:L.settings},
  ];

  // ── Input helpers ──────────────────────────────────────────
  const Inp = ({label, ...p}) => (
    <div style={{marginBottom:12}}>
      {label && <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4,textTransform:"uppercase",letterSpacing:1}}>{label}</label>}
      <input {...p} style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,borderRadius:8,padding:"9px 12px",color:C.text,fontSize:14,outline:"none",boxSizing:"border-box",...(p.style||{})}}/>
    </div>
  );
  const Sel = ({label, children, ...p}) => (
    <div style={{marginBottom:12}}>
      {label && <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4,textTransform:"uppercase",letterSpacing:1}}>{label}</label>}
      <select {...p} style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,borderRadius:8,padding:"9px 12px",color:C.text,fontSize:14,outline:"none",boxSizing:"border-box"}}>{children}</select>
    </div>
  );

  // ── Sidebar ────────────────────────────────────────────────
  const Sidebar = () => (
    <div style={{width:collapsed?60:200,background:C.sidebar,borderRight:`1px solid ${C.border}`,display:"flex",flexDirection:"column",flexShrink:0,transition:"width 0.2s",overflow:"hidden"}}>
      <div style={{padding:"14px 10px",display:"flex",alignItems:"center",gap:8,borderBottom:`1px solid ${C.border}`,justifyContent:collapsed?"center":"flex-start"}}>
        {!collapsed && <span style={{color:C.accent,fontWeight:800,fontSize:13,whiteSpace:"nowrap",overflow:"hidden"}}>🌐 Domain CRM</span>}
        <button onClick={()=>setCollapsed(p=>!p)} style={{background:"none",border:"none",cursor:"pointer",color:C.sub,padding:4,borderRadius:5,display:"flex",alignItems:"center",justifyContent:"center",marginLeft:collapsed?"0":"auto",flexShrink:0}}>
          {collapsed?<ChevronRight size={16}/>:<ChevronLeft size={16}/>}
        </button>
      </div>
      <div style={{overflowY:"auto",flex:1,padding:"8px 6px"}}>
        {navPages.map(n=>(
          <button key={n.id} onClick={()=>setPage(n.id)} className="ni"
            style={{width:"100%",background:page===n.id?C.aLight:"transparent",border:"none",cursor:"pointer",padding:collapsed?"10px 0":"9px 10px",borderRadius:9,marginBottom:2,display:"flex",alignItems:"center",gap:10,justifyContent:collapsed?"center":"flex-start",color:page===n.id?C.accent:C.sub,position:"relative"}}>
            {n.icon}
            {!collapsed && <span style={{fontSize:13,fontWeight:page===n.id?600:400,whiteSpace:"nowrap"}}>{n.label}</span>}
            {n.badge && <span style={{position:collapsed?"absolute":"static",top:collapsed?4:undefined,right:collapsed?4:undefined,background:C.accent,color:"#fff",fontSize:9,padding:"0 5px",borderRadius:7,marginLeft:collapsed?"0":"auto"}}>{n.badge}</span>}
          </button>
        ))}
      </div>
      {!collapsed && (
        <div style={{padding:"10px 12px",borderTop:`1px solid ${C.border}`}}>
          <div style={{color:C.sub,fontSize:10,marginBottom:6}}>Data</div>
          <button onClick={()=>exportCSV(domains)} style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.sub,padding:"6px 10px",borderRadius:7,cursor:"pointer",fontSize:11,marginBottom:4,textAlign:"left"}}>📤 CSV</button>
          <button onClick={()=>exportBackup(domains,trash,groups,cfg)} style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.sub,padding:"6px 10px",borderRadius:7,cursor:"pointer",fontSize:11,textAlign:"left"}}>💾 {cfg.lang==="ar"?"نسخ احتياطي":"Backup"}</button>
        </div>
      )}
    </div>
  );

  // ── Header ─────────────────────────────────────────────────
  const Header = () => (
    <div style={{background:C.card,borderBottom:`1px solid ${C.border}`,padding:"0 18px",height:52,display:"flex",alignItems:"center",gap:10,flexShrink:0}}>
      <div style={{flex:1,position:"relative",maxWidth:420}}>
        <Search size={14} style={{position:"absolute",top:"50%",transform:"translateY(-50%)",left:10,color:C.sub,pointerEvents:"none"}}/>
        <input value={globalSearch} onChange={e=>setGlobalSearch(e.target.value)} placeholder={L.search}
          style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,borderRadius:9,padding:"7px 12px 7px 32px",color:C.text,fontSize:13,outline:"none"}}/>
        {globalSearch && <button onClick={()=>setGlobalSearch("")} style={{position:"absolute",top:"50%",right:8,transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",color:C.sub,padding:0}}><X size={13}/></button>}
      </div>
      <div style={{display:"flex",gap:8,alignItems:"center",marginLeft:"auto",flexShrink:0}}>
        <button onClick={()=>setCfg(p=>({...p,theme:p.theme==="dark"?"light":"dark"}))} style={{background:C.inp,border:`1px solid ${C.border}`,color:C.sub,padding:"5px 8px",borderRadius:7,cursor:"pointer",display:"flex",alignItems:"center"}}>
          {dark?<Sun size={14}/>:<Moon size={14}/>}
        </button>
        <button onClick={()=>setCfg(p=>({...p,lang:p.lang==="ar"?"en":"ar"}))} style={{background:C.inp,border:`1px solid ${C.border}`,color:C.accent,padding:"5px 10px",borderRadius:7,cursor:"pointer",fontSize:12,fontWeight:600}}>
          {cfg.lang==="ar"?"EN":"عر"}
        </button>
        <div style={{position:"relative"}}>
          <button onClick={()=>setShowNotif(p=>!p)} style={{background:notifs.length?C.aLight:C.inp,border:`1px solid ${notifs.length?C.accent:C.border}`,color:notifs.length?C.accent:C.sub,padding:"5px 8px",borderRadius:7,cursor:"pointer",display:"flex",alignItems:"center",gap:4}}>
            <Bell size={14}/>
            {notifs.length>0 && <span style={{background:C.accent,color:"#fff",fontSize:9,padding:"0 4px",borderRadius:5}}>{notifs.length}</span>}
          </button>
        </div>
        <button onClick={()=>{setEditingDomain(null);setDomainForm(emptyDomain());setModal("domain");}} className="bp"
          style={{background:C.accent,color:"#fff",border:"none",padding:"6px 12px",borderRadius:8,cursor:"pointer",fontSize:12,fontWeight:600,display:"flex",alignItems:"center",gap:5}}>
          <Plus size={14}/>{L.addDomain}
        </button>
      </div>
    </div>
  );

  // ── Domain Card ────────────────────────────────────────────
  const DomainCard = ({domain}) => {
    const e = getExpiry(domain);
    const g = groups.find(x=>x.id===domain.groupId);
    const sb = DOM_STATUS_CFG[domain.status] || DOM_STATUS_CFG.for_sale;
    const leadsCount = (domain.leads||[]).length;
    const p = netProfit(domain);
    return (
      <div className="dc" onClick={()=>{setSelDomain(domain.id);setDetailId(domain.id);setModal("detail");}}
        style={{background:C.card,border:`1px solid ${e?.daysLeft<=7&&e?.daysLeft>0?"#ef444440":C.border}`,borderRadius:16,padding:18,cursor:"pointer",position:"relative",overflow:"hidden"}}>
        {g && <div style={{position:"absolute",top:0,left:0,right:0,height:3,background:g.color,borderRadius:"16px 16px 0 0"}}/>}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10,marginTop:4}}>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            {domain.image ? <img src={domain.image} alt="" style={{width:32,height:32,borderRadius:8,objectFit:"cover"}}/> : <div style={{width:32,height:32,borderRadius:8,background:(g?g.color:"#6366f1")+"22",display:"flex",alignItems:"center",justifyContent:"center"}}><Globe size={16} color={g?g.color:C.sub}/></div>}
            <div>
              <div style={{color:C.text,fontWeight:700,fontSize:14}}>{domain.name}</div>
              {domain.registrar && <div style={{color:C.sub,fontSize:11}}>{domain.registrar}</div>}
            </div>
          </div>
          <span className="badge" style={{background:sb.bg,color:sb.c,borderColor:sb.border}}>
            {L[domain.status]||domain.status}
          </span>
        </div>
        {g && <div style={{marginBottom:8}}><span style={{background:g.color+"22",color:g.color,fontSize:11,padding:"2px 8px",borderRadius:5,fontWeight:500}}>{cfg.lang==="ar"?g.name:g.nameEn}</span></div>}
        {e && (
          <div style={{marginBottom:10}}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
              <span style={{color:C.sub,fontSize:11}}>{L.expiresIn}</span>
              <span style={{color:e.expired?"#ef4444":e.color,fontSize:11,fontFamily:"IBM Plex Mono",fontWeight:600}}>{e.expired?L.expired:(e.months>0?e.months+L.months+" ":"")+e.days+L.days}</span>
            </div>
            <div style={{height:4,borderRadius:3,background:C.border}}><div style={{height:"100%",width:e.pct+"%",background:e.color,borderRadius:3}}/></div>
          </div>
        )}
        <div style={{display:"flex",justifyContent:"space-between",borderTop:`1px solid ${C.border}`,paddingTop:10,marginTop:2}}>
          <div>
            <div style={{color:C.sub,fontSize:10}}>{L.askPrice}</div>
            <div style={{color:"#4ade80",fontWeight:700,fontSize:13,fontFamily:"IBM Plex Mono"}}>{domain.askingPrice?"$"+Number(domain.askingPrice).toLocaleString():"—"}</div>
          </div>
          <div style={{textAlign:"right"}}>
            <div style={{color:C.sub,fontSize:10}}>{L.leads}</div>
            <div style={{color:C.accent,fontWeight:700,fontSize:13,fontFamily:"IBM Plex Mono"}}>{leadsCount}</div>
          </div>
        </div>
        {domain.status==="sold" && p!==null && (
          <div style={{marginTop:8,background:p>0?"#14532d":"#2d0b0b",border:`1px solid ${p>0?"#16a34a":"#dc2626"}`,borderRadius:8,padding:"6px 10px",display:"flex",justifyContent:"space-between"}}>
            <span style={{color:C.sub,fontSize:11}}>{L.profit}</span>
            <span style={{color:p>0?"#4ade80":"#fca5a5",fontFamily:"IBM Plex Mono",fontWeight:700,fontSize:13}}>{p>0?"+":""}${p.toLocaleString()}</span>
          </div>
        )}
        <div style={{display:"flex",gap:6,marginTop:12}} onClick={ev=>ev.stopPropagation()}>
          <button onClick={()=>{setEditingDomain(domain);setDomainForm({...domain});setModal("domain");}}
            style={{flex:1,background:C.aLight,border:"none",cursor:"pointer",color:C.accent,padding:"5px 0",borderRadius:7,fontSize:12,display:"flex",alignItems:"center",justifyContent:"center",gap:4}}>
            <Edit3 size={12}/> {L.edit}
          </button>
          <button onClick={()=>{setDelId(domain.id);setModal("confirm");}}
            style={{background:"#2d0b0b",border:"none",cursor:"pointer",color:"#fca5a5",padding:"5px 10px",borderRadius:7}}>
            <Trash2 size={12}/>
          </button>
        </div>
      </div>
    );
  };

  // ── Dashboard ──────────────────────────────────────────────
  const DashPage = () => (
    <div style={{padding:24}}>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(150px,1fr))",gap:12,marginBottom:24}}>
        {[
          {l:L.totalDomains,v:stats.total,c:C.accent,i:"🌐"},
          {l:L.forSale,v:stats.forSale,c:"#60a5fa",i:"🏷️"},
          {l:L.expiringSoon,v:stats.expiring,c:"#f59e0b",i:"⏰"},
          {l:L.totalValue,v:"$"+stats.value.toLocaleString(),c:"#c084fc",i:"💎"},
          {l:L.totalProfit,v:"$"+stats.totalProfits.toLocaleString(),c:"#4ade80",i:"💰"},
          {l:L.totalLeads,v:stats.leadsTotal,c:"#fb923c",i:"👥"},
          {l:L.replyRate,v:stats.replyRate+"%",c:"#f59e0b",i:"📨"},
          {l:L.convRate,v:stats.convRate+"%",c:"#22c55e",i:"✅"},
        ].map((k,i)=>(
          <div key={i} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:16,textAlign:"center"}}>
            <div style={{fontSize:22,marginBottom:4}}>{k.i}</div>
            <div style={{fontSize:22,fontWeight:800,color:k.c,fontFamily:"IBM Plex Mono"}}>{k.v}</div>
            <div style={{color:C.sub,fontSize:11,marginTop:3}}>{k.l}</div>
          </div>
        ))}
      </div>
      {chartData.length>0 && (
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:20}}>
          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:16}}>
            <div style={{color:C.text,fontWeight:600,fontSize:13,marginBottom:12}}>{L.domains} by Group</div>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={chartData}><XAxis dataKey="name" tick={{fill:C.sub,fontSize:11}} axisLine={false}/><YAxis tick={{fill:C.sub,fontSize:10}} axisLine={false}/><Tooltip contentStyle={{background:C.card,border:`1px solid ${C.border}`,borderRadius:8,color:C.text}}/><Bar dataKey="count" radius={[4,4,0,0]}>{chartData.map((e,i)=><Cell key={i} fill={e.color}/>)}</Bar></BarChart>
            </ResponsiveContainer>
          </div>
          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:16}}>
            <div style={{color:C.text,fontWeight:600,fontSize:13,marginBottom:12}}>Status</div>
            {statusData.length>0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <PieChart><Pie data={statusData} cx="50%" cy="50%" innerRadius={45} outerRadius={75} dataKey="val" nameKey="name" label={({name,val})=>`${name}:${val}`} labelLine={false}>{statusData.map((e,i)=><Cell key={i} fill={e.color}/>)}</Pie><Tooltip contentStyle={{background:C.card,border:`1px solid ${C.border}`,borderRadius:8,color:C.text}}/></PieChart>
              </ResponsiveContainer>
            ) : <div style={{color:C.sub,textAlign:"center",padding:40,fontSize:12}}>No data</div>}
          </div>
        </div>
      )}
      {allFollowups.length>0 && (
        <div style={{background:"#231800",border:"1px solid #f59e0b30",borderRadius:14,padding:16,marginBottom:16}}>
          <div style={{color:"#f59e0b",fontWeight:700,fontSize:13,marginBottom:10}}>⚠️ {L.reminderDue}</div>
          {allFollowups.slice(0,5).map((f,i)=>(
            <div key={i} onClick={()=>{setSelDomain(f.domain.id);setPage("leads");}}
              style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"6px 0",borderBottom:"1px solid #3d2c00",cursor:"pointer"}}>
              <span style={{color:"#fcd34d",fontSize:13}}>{f.lead.companyName}</span>
              <span style={{color:C.sub,fontSize:11}}>{f.domain.name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // ── Domains Page ───────────────────────────────────────────
  const DomainsPage = () => (
    <div style={{padding:24}}>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:20,flexWrap:"wrap"}}>
        <span style={{color:C.sub,fontSize:13}}>{L.sortBy}:</span>
        {[["expiry",L.byExpiry],["name",L.byName],["value",L.byValue],["date",L.byDate],["registrar",L.byRegistrar]].map(([v,lb])=>(
          <button key={v} onClick={()=>setCfg(p=>({...p,sortBy:v}))}
            style={{background:cfg.sortBy===v?C.accent:C.inp,border:`1px solid ${cfg.sortBy===v?C.accent:C.border}`,color:cfg.sortBy===v?"#fff":C.sub,padding:"4px 10px",borderRadius:7,cursor:"pointer",fontSize:12}}>{lb}</button>
        ))}
        <div style={{display:"flex",gap:6,marginLeft:"auto",alignItems:"center"}}>
          <select value={fStatus} onChange={e=>setFStatus(e.target.value)} style={{background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"5px 10px",borderRadius:7,fontSize:12}}>
            <option value="all">{L.allStatus}</option>
            <option value="for_sale">{L.for_sale}</option>
            <option value="reserved">{L.reserved}</option>
          </select>
          {[["grid",<LayoutGrid size={14}/>],["list",<List size={14}/>],["table",<Table2 size={14}/>]].map(([v,ic])=>(
            <button key={v} onClick={()=>setCfg(p=>({...p,viewMode:v}))} style={{background:cfg.viewMode===v?C.accent:C.inp,border:`1px solid ${cfg.viewMode===v?C.accent:C.border}`,color:cfg.viewMode===v?"#fff":C.sub,padding:"5px 7px",borderRadius:7,cursor:"pointer",display:"flex",alignItems:"center"}}>{ic}</button>
          ))}
        </div>
        <span style={{color:C.sub,fontSize:12}}>{activeFiltered.length}/{domains.filter(d=>d.status!=="sold").length}</span>
      </div>
      {activeFiltered.length===0 ? (
        <div style={{textAlign:"center",padding:"80px 20px"}}>
          <Globe size={48} color={C.border} style={{margin:"0 auto 14px",display:"block"}}/>
          <div style={{color:C.sub,fontSize:14}}>{L.noDomainsYet}</div>
          <button onClick={()=>{setEditingDomain(null);setDomainForm(emptyDomain());setModal("domain");}} className="bp"
            style={{background:C.accent,color:"#fff",border:"none",cursor:"pointer",padding:"10px 24px",borderRadius:10,fontSize:14,marginTop:16,display:"inline-flex",alignItems:"center",gap:6}}>
            <Plus size={14}/> {L.addDomain}
          </button>
        </div>
      ) : cfg.viewMode==="grid" ? (
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(270px,1fr))",gap:16}}>
          {activeFiltered.map(d=><DomainCard key={d.id} domain={d}/>)}
        </div>
      ) : cfg.viewMode==="list" ? (
        <div>
          {activeFiltered.map(d=>{
            const e=getExpiry(d); const g=groups.find(x=>x.id===d.groupId); const sb=DOM_STATUS_CFG[d.status]||DOM_STATUS_CFG.for_sale;
            return (
              <div key={d.id} onClick={()=>{setSelDomain(d.id);setDetailId(d.id);setModal("detail");}}
                style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"12px 16px",marginBottom:8,display:"flex",alignItems:"center",gap:14,cursor:"pointer"}}>
                <div style={{width:36,height:36,borderRadius:8,background:(g?g.color:"#6366f1")+"22",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                  {d.image?<img src={d.image} style={{width:36,height:36,borderRadius:8,objectFit:"cover"}} alt=""/>:<Globe size={16} color={g?g.color:C.sub}/>}
                </div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{color:C.text,fontWeight:600,fontSize:14,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{d.name}</div>
                  <div style={{color:C.sub,fontSize:11}}>{d.registrar}</div>
                </div>
                {g && <span style={{background:g.color+"22",color:g.color,fontSize:11,padding:"2px 8px",borderRadius:5,flexShrink:0}}>{cfg.lang==="ar"?g.name:g.nameEn}</span>}
                <span className="badge" style={{background:sb.bg,color:sb.c,borderColor:sb.border,flexShrink:0}}>{L[d.status]||d.status}</span>
                {e && <span style={{color:e.color,fontSize:12,fontFamily:"IBM Plex Mono",flexShrink:0}}>{e.expired?L.expired:(e.months>0?e.months+L.months+" ":"")+e.days+L.days}</span>}
                <span style={{color:"#4ade80",fontWeight:700,fontSize:13,fontFamily:"IBM Plex Mono",flexShrink:0}}>{d.askingPrice?"$"+Number(d.askingPrice).toLocaleString():"—"}</span>
                <div style={{display:"flex",gap:5}} onClick={ev=>ev.stopPropagation()}>
                  <button onClick={()=>{setEditingDomain(d);setDomainForm({...d});setModal("domain");}} style={{background:C.aLight,border:"none",cursor:"pointer",color:C.accent,padding:"4px 8px",borderRadius:6}}><Edit3 size={12}/></button>
                  <button onClick={()=>{setDelId(d.id);setModal("confirm");}} style={{background:"#2d0b0b",border:"none",cursor:"pointer",color:"#fca5a5",padding:"4px 8px",borderRadius:6}}><Trash2 size={12}/></button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:16,overflow:"auto"}}>
          <table style={{width:"100%",borderCollapse:"collapse",minWidth:600}}>
            <thead>
              <tr style={{background:C.inp,borderBottom:`1px solid ${C.border}`}}>
                {[L.domainName,L.group,L.registrar,L.status,L.expiresIn,L.askPrice,L.leads,""].map((h,i)=>(
                  <th key={i} style={{color:C.sub,fontSize:12,fontWeight:600,padding:"10px 12px",textAlign:isRTL?"right":"left",whiteSpace:"nowrap"}}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {activeFiltered.map(d=>{
                const e=getExpiry(d); const g=groups.find(x=>x.id===d.groupId); const sb=DOM_STATUS_CFG[d.status]||DOM_STATUS_CFG.for_sale;
                return (
                  <tr key={d.id} style={{borderBottom:`1px solid ${C.border}`,cursor:"pointer"}} onClick={()=>{setSelDomain(d.id);setDetailId(d.id);setModal("detail");}}>
                    <td style={{padding:"9px 12px",color:C.text,fontWeight:600,fontSize:13}}>{d.name}</td>
                    <td style={{padding:"9px 12px"}}>{g&&<span style={{background:g.color+"22",color:g.color,fontSize:11,padding:"2px 7px",borderRadius:5}}>{cfg.lang==="ar"?g.name:g.nameEn}</span>}</td>
                    <td style={{padding:"9px 12px",color:C.sub,fontSize:12}}>{d.registrar}</td>
                    <td style={{padding:"9px 12px"}}><span className="badge" style={{background:sb.bg,color:sb.c,borderColor:sb.border}}>{L[d.status]||d.status}</span></td>
                    <td style={{padding:"9px 12px",color:e?e.color:C.sub,fontSize:12,fontFamily:"IBM Plex Mono"}}>{e?(e.expired?L.expired:(e.months>0?e.months+L.months+" ":"")+e.days+L.days):"—"}</td>
                    <td style={{padding:"9px 12px",color:"#4ade80",fontWeight:700,fontSize:13,fontFamily:"IBM Plex Mono"}}>{d.askingPrice?"$"+Number(d.askingPrice).toLocaleString():"—"}</td>
                    <td style={{padding:"9px 12px",color:C.accent,fontSize:13,fontFamily:"IBM Plex Mono"}}>{(d.leads||[]).length}</td>
                    <td style={{padding:"9px 12px"}} onClick={ev=>ev.stopPropagation()}>
                      <div style={{display:"flex",gap:4}}>
                        <button onClick={()=>{setEditingDomain(d);setDomainForm({...d});setModal("domain");}} style={{background:C.aLight,border:"none",cursor:"pointer",color:C.accent,padding:"4px 7px",borderRadius:6}}><Edit3 size={11}/></button>
                        <button onClick={()=>{setDelId(d.id);setModal("confirm");}} style={{background:"#2d0b0b",border:"none",cursor:"pointer",color:"#fca5a5",padding:"4px 7px",borderRadius:6}}><Trash2 size={11}/></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  // ── Sold Page ──────────────────────────────────────────────
  const SoldPage = () => {
    const totalRev = soldFiltered.reduce((s,d)=>s+(+d.soldPrice||0),0);
    const totalPft = soldFiltered.reduce((s,d)=>s+(netProfit(d)||0),0);
    const totalCst = soldFiltered.reduce((s,d)=>s+totalCost(d),0);
    return (
      <div style={{padding:24}}>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(180px,1fr))",gap:14,marginBottom:24}}>
          {[
            {label:L.soldLabel+" Domains",val:soldFiltered.length,color:"#4ade80"},
            {label:"Total Revenue",val:"$"+totalRev.toLocaleString(),color:"#60a5fa"},
            {label:L.totalProfit,val:"$"+totalPft.toLocaleString(),color:"#a78bfa"},
            {label:L.totalCost,val:"$"+totalCst.toLocaleString(),color:"#fb923c"},
          ].map((c,i)=>(
            <div key={i} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:18}}>
              <div style={{color:c.color,fontSize:26,fontWeight:800,fontFamily:"IBM Plex Mono"}}>{c.val}</div>
              <div style={{color:C.sub,fontSize:11,marginTop:4}}>{c.label}</div>
            </div>
          ))}
        </div>
        {soldFiltered.length===0 ? (
          <div style={{textAlign:"center",padding:"60px 20px"}}>
            <CheckCircle2 size={48} color={C.border} style={{margin:"0 auto 14px",display:"block"}}/>
            <div style={{color:C.sub,fontSize:14}}>No sold domains yet</div>
          </div>
        ) : (
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:14}}>
            {soldFiltered.map(d=>{
              const g=groups.find(x=>x.id===d.groupId); const p=netProfit(d); const tc=totalCost(d);
              return (
                <div key={d.id} className="dc" style={{background:C.card,border:"1px solid #14532d",borderRadius:16,padding:18,position:"relative",overflow:"hidden"}}>
                  <div style={{position:"absolute",top:0,left:0,right:0,height:3,background:"#22c55e",borderRadius:"16px 16px 0 0"}}/>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12,marginTop:4}}>
                    <div>
                      <div style={{color:C.text,fontWeight:800,fontSize:15}}>{d.name}</div>
                      {d.registrar && <div style={{color:C.sub,fontSize:11,marginTop:2}}>{d.registrar}</div>}
                    </div>
                    <span className="badge" style={{background:"#14532d",color:"#4ade80",borderColor:"#16a34a"}}>✅ {L.soldLabel}</span>
                  </div>
                  {g && <div style={{marginBottom:10}}><span style={{background:g.color+"22",color:g.color,fontSize:11,padding:"2px 8px",borderRadius:5}}>{cfg.lang==="ar"?g.name:g.nameEn}</span></div>}
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:10}}>
                    {[{l:"Sold For",v:"$"+(+d.soldPrice||0).toLocaleString(),c:"#4ade80"},{l:L.totalCost,v:"$"+tc.toLocaleString(),c:"#fb923c"},{l:L.profit,v:p!==null?(p>0?"+":"")+"$"+p.toLocaleString():"—",c:p!==null&&p>0?"#4ade80":"#fca5a5"},{l:"Sale Date",v:d.soldDate||"—",c:C.sub}].map((item,i)=>(
                      <div key={i} style={{background:C.inp,borderRadius:8,padding:"8px 10px"}}>
                        <div style={{color:C.sub,fontSize:10}}>{item.l}</div>
                        <div style={{color:item.c,fontWeight:700,fontSize:13,fontFamily:"IBM Plex Mono"}}>{item.v}</div>
                      </div>
                    ))}
                  </div>
                  {d.notes && <div style={{color:"#475569",fontSize:11,marginTop:8,fontStyle:"italic"}}>{d.notes}</div>}
                  <div style={{marginTop:12,display:"flex",gap:6}}>
                    <button onClick={()=>{setEditingDomain(d);setDomainForm({...d});setModal("domain");}} style={{flex:1,background:C.aLight,border:"none",cursor:"pointer",color:C.accent,padding:"6px 0",borderRadius:7,fontSize:12,display:"flex",alignItems:"center",justifyContent:"center",gap:4}}><Edit3 size={12}/>{L.edit}</button>
                    <button onClick={()=>{setDelId(d.id);setModal("confirm");}} style={{background:"#2d0b0b",border:"none",cursor:"pointer",color:"#fca5a5",padding:"6px 10px",borderRadius:7}}><Trash2 size={12}/></button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  // ── Leads Page ─────────────────────────────────────────────
  const LeadsPage = () => {
    const [selectedDomId, setSelectedDomId] = useState(selDomain || (domains.length>0?domains[0].id:null));
    const [leadFilter, setLeadFilter] = useState("all");
    const curDom = domains.find(d=>d.id===selectedDomId);
    const domLeads = curDom ? (curDom.leads||[]) : [];
    const filteredLeads = leadFilter==="all" ? domLeads : domLeads.filter(l=>l.status===leadFilter);

    const allLeadsStats = useMemo(()=>{
      const all = domains.flatMap(d=>d.leads||[]);
      const sent = all.filter(l=>l.status!=="unsent");
      const replied = all.filter(l=>["replied","negotiating","closed"].includes(l.status));
      return {total:all.length,sent:sent.length,replied:replied.length,
        replyRate:sent.length?Math.round(replied.length/sent.length*100):0};
    },[domains]);

    return (
      <div style={{padding:24}}>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(130px,1fr))",gap:10,marginBottom:20}}>
          {[{l:L.totalLeads,v:allLeadsStats.total,c:C.accent},{l:LEAD_STATUS.sent[cfg.lang],v:allLeadsStats.sent,c:"#3b82f6"},{l:LEAD_STATUS.replied[cfg.lang],v:allLeadsStats.replied,c:"#f59e0b"},{l:L.replyRate,v:allLeadsStats.replyRate+"%",c:"#22c55e"}].map((s,i)=>(
            <div key={i} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:14,textAlign:"center"}}>
              <div style={{color:s.c,fontWeight:800,fontSize:20,fontFamily:"IBM Plex Mono"}}>{s.v}</div>
              <div style={{color:C.sub,fontSize:11,marginTop:3}}>{s.l}</div>
            </div>
          ))}
        </div>
        <div style={{display:"flex",gap:10,marginBottom:14,flexWrap:"wrap"}}>
          <select value={selectedDomId||""} onChange={e=>setSelectedDomId(e.target.value)}
            style={{background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"7px 12px",borderRadius:8,fontSize:13,flex:"1 1 180px"}}>
            {domains.map(d=><option key={d.id} value={d.id}>{d.name} ({(d.leads||[]).length})</option>)}
          </select>
          <select value={leadFilter} onChange={e=>setLeadFilter(e.target.value)}
            style={{background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"7px 12px",borderRadius:8,fontSize:13}}>
            <option value="all">{L.allStatus}</option>
            {Object.entries(LEAD_STATUS).map(([k,v])=><option key={k} value={k}>{v[cfg.lang]||v.en}</option>)}
          </select>
          <button onClick={()=>{if(!selectedDomId)return;setEditingLead(null);setLeadForm(emptyLead());setEditingLeadDomId(selectedDomId);setModal("lead");}} className="bp"
            style={{background:C.accent,color:"#fff",border:"none",padding:"7px 14px",borderRadius:8,cursor:"pointer",fontSize:13,fontWeight:600,display:"flex",alignItems:"center",gap:5}}>
            <Plus size={14}/>{L.addLead}
          </button>
        </div>
        {!curDom ? (
          <div style={{textAlign:"center",padding:60,color:C.sub}}>{L.noDomainsYet}</div>
        ) : filteredLeads.length===0 ? (
          <div style={{textAlign:"center",padding:60,color:C.sub}}>{L.noLeads}</div>
        ) : (
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {filteredLeads.map(lead=>{
              const ds = daysSince(lead.sentDate);
              const next = getNextFollowup(lead);
              const isGen = generatingFor===lead.id;
              const hasMsg = genMsg?.leadId===lead.id;
              const lsb = LEAD_STATUS[lead.status]||LEAD_STATUS.unsent;
              return (
                <div key={lead.id} style={{background:C.card,border:`1px solid ${next===0?"#f59e0b40":C.border}`,borderRadius:12,padding:16}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",flexWrap:"wrap",gap:8}}>
                    <div style={{flex:1}}>
                      <div style={{display:"flex",alignItems:"center",gap:7,flexWrap:"wrap",marginBottom:5}}>
                        <span style={{fontWeight:700,fontSize:14,color:C.text}}>{lead.companyName}</span>
                        <span className="badge" style={{background:lsb.bg,color:lsb.c,borderColor:lsb.c+"40"}}>{lsb[cfg.lang]||lsb.en}</span>
                        <span style={{fontSize:10,background:C.inp,color:C.sub,padding:"1px 6px",borderRadius:8}}>{lead.language==="ar"?"🇩🇿":lead.language==="fr"?"🇫🇷":"🇺🇸"}</span>
                        {next===0 && <span style={{fontSize:10,fontWeight:700,color:"#f59e0b",background:"#231800",padding:"2px 7px",borderRadius:8}}>{L.followup}</span>}
                        {next!==null&&next>0 && <span style={{fontSize:10,color:C.sub}}>📅 +{next}d</span>}
                      </div>
                      <div style={{display:"flex",gap:12,flexWrap:"wrap"}}>
                        {lead.currentDomain && <span style={{color:C.sub,fontSize:12}}>🌐 {lead.currentDomain}</span>}
                        {lead.email && <span style={{color:C.sub,fontSize:12}}>✉️ {lead.email}</span>}
                        {lead.contactName && <span style={{color:C.sub,fontSize:12}}>👤 {lead.contactName}</span>}
                        {ds!==null && <span style={{color:ds>=5?"#f59e0b":C.sub,fontSize:12}}>📅 {ds} {L.daysSince}</span>}
                      </div>
                      {lead.notes && <div style={{color:"#475569",fontSize:11,marginTop:4,fontStyle:"italic"}}>{lead.notes}</div>}
                    </div>
                    <div style={{display:"flex",gap:5,flexWrap:"wrap",flexShrink:0}}>
                      <select value={lead.status} onChange={e=>updateLeadStatus(selectedDomId,lead.id,e.target.value)}
                        style={{background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"5px 7px",borderRadius:6,fontSize:11}}>
                        {Object.entries(LEAD_STATUS).map(([k,v])=><option key={k} value={k}>{v[cfg.lang]||v.en}</option>)}
                      </select>
                      <button onClick={()=>generateMessage(curDom,lead)} disabled={isGen}
                        style={{background:isGen?C.inp:C.aLight,border:`1px solid ${C.accent}40`,color:C.accent,padding:"5px 10px",borderRadius:6,cursor:isGen?"not-allowed":"pointer",fontSize:11,fontWeight:600,opacity:isGen?0.6:1}}>
                        {isGen?L.generating:L.genMsg}
                      </button>
                      <button onClick={()=>{setLeadForm({...lead});setEditingLead(lead.id);setEditingLeadDomId(selectedDomId);setModal("lead");}}
                        style={{background:C.aLight,border:"none",cursor:"pointer",color:C.accent,padding:"5px 8px",borderRadius:6}}><Edit3 size={12}/></button>
                      <button onClick={()=>deleteLead(selectedDomId,lead.id)}
                        style={{background:"#2d0b0b",border:"none",cursor:"pointer",color:"#fca5a5",padding:"5px 8px",borderRadius:6}}><Trash2 size={12}/></button>
                    </div>
                  </div>
                  {hasMsg && (
                    <div style={{marginTop:12,background:"#0a0f1e",border:"1px solid #1e3a5f",borderRadius:10,padding:12}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
                        <span style={{color:"#60a5fa",fontSize:11,fontWeight:700}}>✨ AI Message</span>
                        <button onClick={()=>{navigator.clipboard.writeText(genMsg.text).then(()=>{setCopied(true);setTimeout(()=>setCopied(false),2000);}).catch(()=>toast("Copy failed"));}}
                          style={{background:C.inp,border:`1px solid ${C.border}`,color:C.sub,padding:"3px 9px",borderRadius:6,cursor:"pointer",fontSize:10}}>
                          {copied?L.copied:L.copy}
                        </button>
                      </div>
                      <pre style={{color:"#cbd5e1",fontSize:11,whiteSpace:"pre-wrap",fontFamily:"IBM Plex Mono",lineHeight:1.7,margin:0}}>{genMsg.text}</pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  // ── Prospects ──────────────────────────────────────────────
  const ProspectsPage = () => (
    <div style={{padding:24}}>
      <div style={{marginBottom:16}}>
        <h3 style={{color:"#c084fc",fontSize:17,fontWeight:700,margin:"0 0 4px"}}>🤖 {L.prospects}</h3>
        <p style={{color:C.sub,fontSize:12,margin:0}}>{L.prospectSub}</p>
      </div>
      {prospecting && prospects.length===0 && (
        <div style={{textAlign:"center",padding:60}}>
          <div className="spin" style={{display:"inline-block",fontSize:32,marginBottom:12}}>⏳</div>
          <div style={{color:"#c084fc"}}>{L.analyzing}</div>
        </div>
      )}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(270px,1fr))",gap:12}}>
        {prospects.map((p,i)=>(
          <div key={i} style={{background:C.card,border:"1px solid #a855f720",borderRadius:14,padding:15}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
              <div>
                <div style={{fontWeight:700,fontSize:13,color:C.text}}>{p.companyName}</div>
                <div style={{color:C.sub,fontSize:11,marginTop:2}}>🌐 {p.currentDomain||"unknown"}</div>
                {p.location && <div style={{color:C.sub,fontSize:11}}>📍 {p.location}</div>}
              </div>
              <span style={{background:"#1a0d2e",border:"1px solid #a855f740",borderRadius:20,padding:"3px 9px",fontSize:11,fontWeight:700,color:"#c084fc",flexShrink:0}}>{p.matchScore||"?"}%</span>
            </div>
            <div style={{background:C.inp,borderRadius:8,padding:9,marginBottom:9}}>
              <div style={{fontSize:11,color:C.gold2||"#f0c040",fontWeight:700,marginBottom:2}}>🎯 {p.recommendedDomain}</div>
              <div style={{fontSize:11,color:C.sub}}>{p.whyThisDomain}</div>
            </div>
            {p.estimatedEmail && p.estimatedEmail!=="unknown" && (
              <div style={{fontSize:11,color:C.sub,marginBottom:9}}>✉️ {p.estimatedEmail}</div>
            )}
            <button onClick={()=>addProspectAsLead(p)} className="bp"
              style={{width:"100%",background:C.accent,color:"#fff",border:"none",cursor:"pointer",padding:"7px 0",borderRadius:8,fontSize:12,fontWeight:600}}>
              {L.addProspect}
            </button>
          </div>
        ))}
      </div>
      <div ref={prospectBottom} style={{padding:20,textAlign:"center"}}>
        {prospecting && prospects.length>0 && <div style={{color:"#c084fc",fontSize:13}}><span className="spin" style={{display:"inline-block",marginRight:6}}>⏳</span>{L.analyzing}</div>}
      </div>
    </div>
  );

  // ── Groups ─────────────────────────────────────────────────
  const GroupsPage = () => (
    <div style={{padding:24}}>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))",gap:14,marginBottom:24}}>
        {groups.map(g=>{
          const count = domains.filter(d=>d.groupId===g.id).length;
          const val = domains.filter(d=>d.groupId===g.id).reduce((s,d)=>s+(+d.estimatedValue||0),0);
          return (
            <div key={g.id} style={{background:C.card,border:`2px solid ${g.color}40`,borderRadius:16,padding:18}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
                <div style={{display:"flex",alignItems:"center",gap:8}}>
                  <div style={{width:14,height:14,borderRadius:3,background:g.color}}/>
                  <span style={{color:C.text,fontWeight:700,fontSize:15}}>{cfg.lang==="ar"?g.name:g.nameEn}</span>
                </div>
                <div style={{display:"flex",gap:5}}>
                  {editGroup && editGroup.id===g.id ? (
                    <>
                      <button onClick={()=>{setGroups(p=>p.map(x=>x.id===g.id?{...x,...editGroup}:x));setEditGroup(null);}}
                        style={{background:"#14532d",border:"none",cursor:"pointer",color:"#4ade80",padding:"4px 8px",borderRadius:6}}><Save size={12}/></button>
                      <button onClick={()=>setEditGroup(null)} style={{background:C.inp,border:"none",cursor:"pointer",color:C.sub,padding:"4px 8px",borderRadius:6}}><X size={12}/></button>
                    </>
                  ) : (
                    <>
                      <button onClick={()=>setEditGroup({...g})} style={{background:C.aLight,border:"none",cursor:"pointer",color:C.accent,padding:"4px 8px",borderRadius:6}}><Edit3 size={12}/></button>
                      {count===0 && <button onClick={()=>setGroups(p=>p.filter(x=>x.id!==g.id))} style={{background:"#2d0b0b",border:"none",cursor:"pointer",color:"#fca5a5",padding:"4px 8px",borderRadius:6}}><Trash2 size={12}/></button>}
                    </>
                  )}
                </div>
              </div>
              {editGroup && editGroup.id===g.id ? (
                <div style={{display:"flex",flexDirection:"column",gap:8}}>
                  <input value={editGroup.name} onChange={e=>setEditGroup(p=>({...p,name:e.target.value}))} placeholder="الاسم بالعربي" dir="rtl" style={{background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"6px 10px",borderRadius:7,fontSize:13}}/>
                  <input value={editGroup.nameEn} onChange={e=>setEditGroup(p=>({...p,nameEn:e.target.value}))} placeholder="English name" style={{background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"6px 10px",borderRadius:7,fontSize:13}}/>
                  <div style={{display:"flex",alignItems:"center",gap:8}}>
                    <label style={{color:C.sub,fontSize:12}}>Color:</label>
                    <input type="color" value={editGroup.color} onChange={e=>setEditGroup(p=>({...p,color:e.target.value}))} style={{width:40,height:28,border:"none",borderRadius:6,cursor:"pointer"}}/>
                  </div>
                </div>
              ) : (
                <>
                  <div style={{display:"flex",justifyContent:"space-between"}}>
                    <div><div style={{color:g.color,fontSize:26,fontWeight:800,fontFamily:"IBM Plex Mono"}}>{count}</div><div style={{color:C.sub,fontSize:11}}>{L.domains}</div></div>
                    <div style={{textAlign:"right"}}><div style={{color:C.text,fontSize:18,fontWeight:700,fontFamily:"IBM Plex Mono"}}>${val.toLocaleString()}</div><div style={{color:C.sub,fontSize:11}}>{L.totalValue}</div></div>
                  </div>
                  <div style={{marginTop:10,height:4,borderRadius:3,background:C.border}}><div style={{height:"100%",width:(domains.length?count/domains.length*100:0)+"%",background:g.color,borderRadius:3}}/></div>
                </>
              )}
            </div>
          );
        })}
      </div>
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:18}}>
        <div style={{color:C.text,fontWeight:700,marginBottom:12,fontSize:13}}>{L.addGroup}</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr auto auto",gap:10,alignItems:"center"}}>
          <input value={newGroup.name} onChange={e=>setNewGroup(p=>({...p,name:e.target.value}))} placeholder="الاسم بالعربي" dir="rtl" style={{background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"8px 12px",borderRadius:8,fontSize:13}}/>
          <input value={newGroup.nameEn} onChange={e=>setNewGroup(p=>({...p,nameEn:e.target.value}))} placeholder="English name" style={{background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"8px 12px",borderRadius:8,fontSize:13}}/>
          <input type="color" value={newGroup.color} onChange={e=>setNewGroup(p=>({...p,color:e.target.value}))} style={{width:40,height:36,border:"none",borderRadius:7,cursor:"pointer"}}/>
          <button onClick={()=>{if(!newGroup.name&&!newGroup.nameEn)return;setGroups(p=>[...p,{...newGroup,id:uid()}]);setNewGroup({name:"",nameEn:"",color:"#6366f1"});}} className="bp"
            style={{background:C.accent,color:"#fff",border:"none",cursor:"pointer",padding:"8px 14px",borderRadius:8,fontSize:13,fontWeight:600,display:"flex",alignItems:"center"}}>
            <Plus size={14}/>
          </button>
        </div>
      </div>
    </div>
  );

  // ── Trash ──────────────────────────────────────────────────
  const TrashPage = () => (
    <div style={{padding:24}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
        <span style={{color:C.sub,fontSize:13}}>{trash.length} {L.domains}</span>
        {trash.length>0 && <button onClick={()=>setTrash([])} style={{background:"#2d0b0b",border:"1px solid #7f1d1d",color:"#fca5a5",padding:"6px 14px",borderRadius:8,cursor:"pointer",fontSize:12}}>{L.emptyTrash}</button>}
      </div>
      {trash.length===0 ? (
        <div style={{textAlign:"center",padding:"60px 20px"}}><Archive size={48} color={C.border} style={{margin:"0 auto 12px",display:"block"}}/><div style={{color:C.sub,fontSize:13}}>{L.trashEmpty}</div></div>
      ) : (
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))",gap:12}}>
          {trash.map(d=>{
            const g = groups.find(x=>x.id===d.groupId);
            return (
              <div key={d.id} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:14,opacity:0.75}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
                  <div>
                    <div style={{color:C.text,fontWeight:700}}>{d.name}</div>
                    {g && <span style={{color:g.color,fontSize:11}}>{cfg.lang==="ar"?g.name:g.nameEn}</span>}
                  </div>
                  <button onClick={()=>doRestoreDomain(d.id)} style={{background:C.aLight,border:"none",cursor:"pointer",color:C.accent,padding:"5px 10px",borderRadius:7,fontSize:12,display:"flex",alignItems:"center",gap:4}}>
                    <RefreshCcw size={12}/>{L.restore}
                  </button>
                </div>
                <div style={{color:C.sub,fontSize:11}}>{L.delete}: {new Date(d.deletedAt||"").toLocaleDateString()}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  // ── Settings ───────────────────────────────────────────────
  const SettingsPage = () => {
    const [importStatus, setImportStatus] = useState(null);
    const localImportRef = useRef(null);

    function handleImport(file) {
      importBackup(file, (data) => {
        setDomains(data.domains || []);
        setTrash(data.trash || []);
        setGroups(data.groups || DEF_GROUPS);
        if (data.cfg) setCfg(p => ({...DEF_CFG, ...data.cfg}));
        setImportStatus("ok");
        toast(L.backupSuccess);
        setTimeout(() => setImportStatus(null), 3000);
      }, (err) => {
        setImportStatus("err");
        toast(L.backupError + ": " + err, "warn");
        setTimeout(() => setImportStatus(null), 3000);
      });
    }

    return (
      <div style={{padding:24,maxWidth:640}}>
        {[
          {title:"🎨 "+L.theme+" & "+L.language, content:(
            <div className="grid2">
              <div>
                <label style={{color:C.sub,fontSize:12,display:"block",marginBottom:8}}>{L.theme}</label>
                <div style={{display:"flex",gap:8}}>
                  {["dark","light"].map(t=>(
                    <button key={t} onClick={()=>setCfg(p=>({...p,theme:t}))}
                      style={{flex:1,padding:"8px 0",borderRadius:8,cursor:"pointer",background:cfg.theme===t?C.accent:C.inp,border:`1px solid ${cfg.theme===t?C.accent:C.border}`,color:cfg.theme===t?"#fff":C.sub,fontSize:12}}>
                      {t==="dark"?"🌙 "+L.dark:"☀️ "+L.light}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label style={{color:C.sub,fontSize:12,display:"block",marginBottom:8}}>{L.language}</label>
                <div style={{display:"flex",gap:8}}>
                  {[["ar","عربي"],["en","English"]].map(([v,lb])=>(
                    <button key={v} onClick={()=>setCfg(p=>({...p,lang:v}))}
                      style={{flex:1,padding:"8px 0",borderRadius:8,cursor:"pointer",background:cfg.lang===v?C.accent:C.inp,border:`1px solid ${cfg.lang===v?C.accent:C.border}`,color:cfg.lang===v?"#fff":C.sub,fontSize:12}}>
                      {lb}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )},
          {title:"📐 "+L.navStyle+" & "+L.viewMode, content:(
            <div className="grid2">
              <div>
                <label style={{color:C.sub,fontSize:12,display:"block",marginBottom:8}}>{L.navStyle}</label>
                <div style={{display:"flex",gap:6}}>
                  {[["sidebar",L.sidebar],["topnav",L.topnav],["bottomnav",L.bottomnav]].map(([v,lb])=>(
                    <button key={v} onClick={()=>setCfg(p=>({...p,navStyle:v}))}
                      style={{flex:1,padding:"7px 0",borderRadius:7,cursor:"pointer",background:cfg.navStyle===v?C.accent:C.inp,border:`1px solid ${cfg.navStyle===v?C.accent:C.border}`,color:cfg.navStyle===v?"#fff":C.sub,fontSize:11}}>
                      {lb}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label style={{color:C.sub,fontSize:12,display:"block",marginBottom:8}}>{L.viewMode}</label>
                <div style={{display:"flex",gap:6}}>
                  {[["grid",L.grid],["list",L.list],["table",L.table]].map(([v,lb])=>(
                    <button key={v} onClick={()=>setCfg(p=>({...p,viewMode:v}))}
                      style={{flex:1,padding:"7px 0",borderRadius:7,cursor:"pointer",background:cfg.viewMode===v?C.accent:C.inp,border:`1px solid ${cfg.viewMode===v?C.accent:C.border}`,color:cfg.viewMode===v?"#fff":C.sub,fontSize:11}}>
                      {lb}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )},
          {title:"🔑 "+L.apiKeyTitle, content:(
            <div>
              <p style={{color:C.sub,fontSize:12,marginBottom:14}}>{L.apiKeyDesc}</p>
              <div style={{background:C.inp,border:`1px solid ${C.border}`,borderRadius:10,padding:14,marginBottom:12}}>
                <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
                  <span style={{color:C.sub,fontSize:12}}>{L.apiKeyStatus}</span>
                  <span style={{fontSize:12,fontWeight:700,color:cfg.apiKey?"#4ade80":"#f87171"}}>{cfg.apiKey?L.apiKeyActive:L.apiKeyNone}</span>
                  {cfg.apiKey && <span style={{fontSize:11,color:C.sub,fontFamily:"IBM Plex Mono"}}>{"sk-ant-..."+cfg.apiKey.slice(-6)}</span>}
                </div>
                <div style={{display:"flex",gap:8}}>
                  <input
                    type="password"
                    placeholder={L.apiKeyPlaceholder}
                    defaultValue={cfg.apiKey}
                    id="apikey-input"
                    style={{flex:1,background:C.card,border:`1px solid ${C.border}`,color:C.text,padding:"9px 12px",borderRadius:8,fontSize:13,outline:"none"}}
                  />
                  <button
                    onClick={()=>{
                      const val = document.getElementById("apikey-input").value.trim();
                      if(val) { setCfg(p=>({...p,apiKey:val})); toast(L.apiKeySaved); }
                    }}
                    className="bp"
                    style={{background:C.accent,color:"#fff",border:"none",padding:"9px 16px",borderRadius:8,cursor:"pointer",fontSize:13,fontWeight:600,whiteSpace:"nowrap"}}>
                    {L.apiKeySave}
                  </button>
                </div>
              </div>
              {cfg.apiKey && (
                <button onClick={()=>{setCfg(p=>({...p,apiKey:""}));document.getElementById("apikey-input")&&(document.getElementById("apikey-input").value="");toast(L.apiKeyClear,"warn");}}
                  style={{background:"#1e0a0a",border:"1px solid #7f1d1d",color:"#fca5a5",padding:"6px 14px",borderRadius:7,cursor:"pointer",fontSize:12}}>
                  🗑️ {L.apiKeyClear}
                </button>
              )}
              <div style={{marginTop:14,padding:12,background:"#0a1020",border:"1px solid #1e3a5f30",borderRadius:10}}>
                <div style={{color:"#60a5fa",fontSize:12,fontWeight:600,marginBottom:6}}>
                  {cfg.lang==="ar"?"🔗 كيف تحصل على المفتاح؟":"🔗 How to get your key?"}
                </div>
                <ol style={{color:C.sub,fontSize:11,paddingRight:cfg.lang==="ar"?16:0,paddingLeft:cfg.lang==="ar"?0:16,lineHeight:2,margin:0}}>
                  {cfg.lang==="ar" ? <>
                    <li>اذهب إلى <span style={{color:"#60a5fa",fontFamily:"IBM Plex Mono"}}>console.anthropic.com</span></li>
                    <li>سجّل دخول أو أنشئ حساباً جديداً</li>
                    <li>اذهب إلى <strong style={{color:C.text}}>API Keys</strong></li>
                    <li>اضغط <strong style={{color:C.text}}>Create Key</strong> ← انسخه والصقه هنا</li>
                    <li>⚠️ المفتاح يُحفظ في متصفحك فقط — آمن تماماً</li>
                  </> : <>
                    <li>Go to <span style={{color:"#60a5fa",fontFamily:"IBM Plex Mono"}}>console.anthropic.com</span></li>
                    <li>Sign in or create an account</li>
                    <li>Go to <strong style={{color:C.text}}>API Keys</strong></li>
                    <li>Click <strong style={{color:C.text}}>Create Key</strong> → copy it and paste here</li>
                    <li>⚠️ Key is saved only in your browser — completely safe</li>
                  </>}
                </ol>
              </div>
            </div>
          )},
          {title:"💾 "+L.backupTitle, content:(
            <div>
              <p style={{color:C.sub,fontSize:12,marginBottom:14}}>
                {cfg.lang==="ar"
                  ? "صدِّر بياناتك كملف JSON لحفظها أو نقلها لجهاز آخر. عند الاستيراد ستُستبدل البيانات الحالية."
                  : "Export your data as JSON to save it or transfer to another device. Importing will replace current data."}
              </p>
              <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
                <button onClick={()=>exportBackup(domains,trash,groups,cfg)} className="bp"
                  style={{background:"#14532d",border:"1px solid #16a34a",color:"#4ade80",padding:"9px 18px",borderRadius:9,cursor:"pointer",fontSize:13,fontWeight:600,display:"flex",alignItems:"center",gap:7}}>
                  📥 {L.backupExport}
                </button>
                <button onClick={()=>exportCSV(domains)} className="bp"
                  style={{background:C.inp,border:`1px solid ${C.border}`,color:C.sub,padding:"9px 18px",borderRadius:9,cursor:"pointer",fontSize:13,display:"flex",alignItems:"center",gap:7}}>
                  📊 {L.exportCSV}
                </button>
              </div>
              <div style={{marginTop:12,padding:14,background:C.inp,border:`1px solid ${C.border}`,borderRadius:10}}>
                <div style={{color:C.text,fontSize:13,fontWeight:600,marginBottom:4}}>{L.backupImport}</div>
                <div style={{color:"#f59e0b",fontSize:11,marginBottom:10}}>{L.backupWarn}</div>
                <input ref={localImportRef} type="file" accept=".json" style={{display:"none"}}
                  onChange={e=>{if(e.target.files[0])handleImport(e.target.files[0]);e.target.value="";}}/>
                <button onClick={()=>localImportRef.current?.click()} className="bp"
                  style={{background:importStatus==="ok"?"#14532d":importStatus==="err"?"#7f1d1d":C.card,border:`1px solid ${importStatus==="ok"?"#16a34a":importStatus==="err"?"#dc2626":C.border}`,color:importStatus==="ok"?"#4ade80":importStatus==="err"?"#fca5a5":C.sub,padding:"8px 16px",borderRadius:8,cursor:"pointer",fontSize:13,display:"flex",alignItems:"center",gap:6}}>
                  <Upload size={13}/>{importStatus==="ok"?L.backupSuccess:importStatus==="err"?L.backupError:L.backupImport}
                </button>
              </div>
              <div style={{marginTop:14,padding:12,background:"#1e0a0a",border:"1px solid #7f1d1d30",borderRadius:10}}>
                <div style={{color:"#fca5a5",fontSize:12,fontWeight:600,marginBottom:6}}>⚠️ {cfg.lang==="ar"?"حذف كل البيانات":"Clear All Data"}</div>
                <div style={{color:C.sub,fontSize:11,marginBottom:8}}>{cfg.lang==="ar"?"هذا الإجراء لا يمكن التراجع عنه":"This action cannot be undone"}</div>
                <button onClick={()=>{if(window.confirm(cfg.lang==="ar"?"هل أنت متأكد؟ سيُحذف كل شيء!":"Are you sure? This will delete everything!")){setDomains([]);setTrash([]);setGroups(DEF_GROUPS);toast(cfg.lang==="ar"?"تم الحذف":"Cleared","warn");}}}
                  style={{background:"#7f1d1d",border:"none",color:"#fca5a5",padding:"6px 14px",borderRadius:7,cursor:"pointer",fontSize:12,fontWeight:600}}>
                  🗑️ {cfg.lang==="ar"?"حذف كل البيانات":"Clear All Data"}
                </button>
              </div>
            </div>
          )},
        ].map((s,i)=>(
          <div key={i} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:18,marginBottom:14}}>
            <div style={{color:C.text,fontWeight:700,fontSize:14,marginBottom:14}}>{s.title}</div>
            {s.content}
          </div>
        ))}
      </div>
    );
  };

  // ── Domain Form Modal ──────────────────────────────────────
  const DomainModal = () => {
    const F = (k,v) => setDomainForm(p=>({...p,[k]:v}));
    const e = getExpiry(domainForm);
    const profit = domainForm.status==="sold" && domainForm.soldPrice ? +domainForm.soldPrice - totalCost(domainForm) : null;
    return (
      <div className="mo" onClick={()=>{setModal(null);setEditingDomain(null);}}>
        <div className="mb slide" onClick={ev=>ev.stopPropagation()} dir={dir}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
            <h3 style={{color:C.text,fontSize:17,fontWeight:800,margin:0}}>{editingDomain?L.edit:L.addDomain}</h3>
            <button onClick={()=>{setModal(null);setEditingDomain(null);}} style={{background:"none",border:"none",color:C.sub,fontSize:22,cursor:"pointer"}}>×</button>
          </div>
          <div style={{textAlign:"center",marginBottom:16}}>
            <div style={{width:72,height:72,borderRadius:14,margin:"0 auto 8px",background:C.inp,border:`2px dashed ${C.border}`,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",overflow:"hidden"}}
              onClick={()=>{if(imgRef.current)imgRef.current.click();}}>
              {domainForm.image?<img src={domainForm.image} style={{width:"100%",height:"100%",objectFit:"cover"}} alt=""/>:<Upload size={22} color={C.sub}/>}
            </div>
            <input ref={imgRef} type="file" accept="image/*" onChange={ev=>{const file=ev.target.files[0];if(!file)return;const r=new FileReader();r.onload=e=>F("image",e.target.result);r.readAsDataURL(file);}} style={{display:"none"}}/>
          </div>
          <div className="grid2">
            <div>
              <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4}}>{L.domainName} *</label>
              <input value={domainForm.name} onChange={e=>F("name",e.target.value)} placeholder="example.com"
                style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 12px",borderRadius:8,fontSize:13}}/>
            </div>
            <div>
              <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4}}>{L.group}</label>
              <select value={domainForm.groupId} onChange={e=>F("groupId",e.target.value)}
                style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 12px",borderRadius:8,fontSize:13}}>
                {groups.map(g=><option key={g.id} value={g.id}>{cfg.lang==="ar"?g.name:g.nameEn}</option>)}
              </select>
            </div>
            <div>
              <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4}}>{L.domainType}</label>
              <select value={domainForm.type} onChange={e=>F("type",e.target.value)}
                style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 12px",borderRadius:8,fontSize:13}}>
                {TYPES.map(t=><option key={t.v} value={t.v}>{t.ar} — {t.en}</option>)}
              </select>
            </div>
            <div>
              <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4}}>{L.registrar}</label>
              <input value={domainForm.registrar} onChange={e=>F("registrar",e.target.value)} placeholder="Namecheap, GoDaddy..."
                style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 12px",borderRadius:8,fontSize:13}}/>
            </div>
            <div>
              <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4}}>{L.status}</label>
              <select value={domainForm.status} onChange={e=>F("status",e.target.value)}
                style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 12px",borderRadius:8,fontSize:13}}>
                <option value="for_sale">{L.for_sale}</option>
                <option value="sold">{L.soldLabel}</option>
                <option value="reserved">{L.reserved}</option>
              </select>
            </div>
            <div>
              <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4}}>{L.purchaseDate}</label>
              <input type="date" value={domainForm.purchaseDate} onChange={e=>F("purchaseDate",e.target.value)}
                style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 12px",borderRadius:8,fontSize:13}}/>
            </div>
            <div>
              <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4}}>{L.years}</label>
              <select value={domainForm.years} onChange={e=>F("years",+e.target.value)}
                style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 12px",borderRadius:8,fontSize:13}}>
                {[1,2,3,5,10].map(y=><option key={y} value={y}>{y} {cfg.lang==="ar"?"سنة":"year"+(y>1?"s":"")}</option>)}
              </select>
            </div>
            <div>
              <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4}}>{L.purchaseCost}</label>
              <input type="number" value={domainForm.purchaseCost} onChange={e=>F("purchaseCost",e.target.value)} placeholder="0"
                style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 12px",borderRadius:8,fontSize:13}}/>
            </div>
            <div>
              <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4}}>{L.renewalCost}</label>
              <input type="number" value={domainForm.renewalCostY} onChange={e=>F("renewalCostY",e.target.value)} placeholder="0"
                style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 12px",borderRadius:8,fontSize:13}}/>
            </div>
            <div>
              <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4}}>{L.askPrice}</label>
              <input type="number" value={domainForm.askingPrice} onChange={e=>F("askingPrice",e.target.value)} placeholder="0"
                style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 12px",borderRadius:8,fontSize:13}}/>
            </div>
            <div>
              <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4}}>{L.estimatedValue}</label>
              <input type="number" value={domainForm.estimatedValue} onChange={e=>F("estimatedValue",e.target.value)} placeholder="0"
                style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 12px",borderRadius:8,fontSize:13}}/>
            </div>
            <div>
              <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4}}>{L.potentialBuyer}</label>
              <input value={domainForm.potentialBuyer} onChange={e=>F("potentialBuyer",e.target.value)}
                style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 12px",borderRadius:8,fontSize:13}}/>
            </div>
            {domainForm.status==="sold" && (
              <>
                <div>
                  <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4}}>{L.soldPrice}</label>
                  <input type="number" value={domainForm.soldPrice} onChange={e=>F("soldPrice",e.target.value)} placeholder="0"
                    style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 12px",borderRadius:8,fontSize:13}}/>
                </div>
                <div>
                  <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4}}>{L.soldDate}</label>
                  <input type="date" value={domainForm.soldDate} onChange={e=>F("soldDate",e.target.value)}
                    style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 12px",borderRadius:8,fontSize:13}}/>
                </div>
              </>
            )}
          </div>
          <div style={{marginTop:12}}>
            <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4}}>{L.notes}</label>
            <textarea value={domainForm.notes} onChange={e=>F("notes",e.target.value)} rows={2} dir={dir}
              style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 12px",borderRadius:8,fontSize:13,resize:"vertical"}}/>
          </div>
          {e && (
            <div style={{marginTop:12,background:e.expired?"#2d0b0b":e.daysLeft<=14?"#2d1f00":C.aLight,border:`1px solid ${e.color}40`,borderRadius:9,padding:"10px 14px"}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                <span style={{color:C.sub,fontSize:12}}>{L.expiresIn}</span>
                <span style={{color:e.color,fontFamily:"IBM Plex Mono",fontSize:12,fontWeight:700}}>{e.expired?"⚠️ "+L.expired:(e.months>0?e.months+L.months+" ":"")+e.days+L.days}</span>
              </div>
              <div style={{height:5,borderRadius:3,background:C.border}}><div style={{height:"100%",width:e.pct+"%",background:e.color,borderRadius:3}}/></div>
            </div>
          )}
          {profit!==null && (
            <div style={{marginTop:10,background:profit>0?"#14532d":"#2d0b0b",border:`1px solid ${profit>0?"#16a34a":"#dc2626"}40`,borderRadius:9,padding:"9px 14px",display:"flex",justifyContent:"space-between"}}>
              <span style={{color:C.sub,fontSize:12}}>{L.profit}</span>
              <span style={{color:profit>0?"#4ade80":"#fca5a5",fontFamily:"IBM Plex Mono",fontWeight:700}}>{profit>0?"+":""}${profit.toLocaleString()}</span>
            </div>
          )}
          <div style={{display:"flex",gap:10,marginTop:18,justifyContent:"flex-end"}}>
            <button onClick={()=>{setModal(null);setEditingDomain(null);}}
              style={{background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 20px",borderRadius:8,cursor:"pointer",fontSize:13}}>{L.cancel}</button>
            <button onClick={()=>saveDomain(domainForm)} disabled={!domainForm.name.trim()}
              style={{background:domainForm.name.trim()?C.accent:C.border,color:"#fff",border:"none",padding:"9px 22px",borderRadius:8,cursor:domainForm.name.trim()?"pointer":"default",fontSize:13,fontWeight:600,display:"flex",alignItems:"center",gap:6}}>
              <Save size={14}/>{L.save}
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ── Lead Form Modal ────────────────────────────────────────
  const LeadModal = () => {
    const F = (k,v) => setLeadForm(p=>({...p,[k]:v}));
    return (
      <div className="mo" onClick={()=>{setModal(null);setEditingLead(null);setEditingLeadDomId(null);}}>
        <div className="mb slide" onClick={ev=>ev.stopPropagation()} dir={dir}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
            <h3 style={{color:C.text,fontSize:17,fontWeight:800,margin:0}}>{editingLead?"Edit Lead":L.addLead}</h3>
            <button onClick={()=>{setModal(null);setEditingLead(null);}} style={{background:"none",border:"none",color:C.sub,fontSize:22,cursor:"pointer"}}>×</button>
          </div>
          <div className="grid2">
            <div>
              <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4}}>{L.companyName} *</label>
              <input value={leadForm.companyName} onChange={e=>F("companyName",e.target.value)} placeholder="ABC Dental Dallas"
                style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 12px",borderRadius:8,fontSize:13}}/>
            </div>
            <div>
              <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4}}>{L.currentDomain}</label>
              <input value={leadForm.currentDomain} onChange={e=>F("currentDomain",e.target.value)} placeholder="abcdental.net"
                style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 12px",borderRadius:8,fontSize:13}}/>
            </div>
            <div>
              <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4}}>{L.email}</label>
              <input value={leadForm.email} onChange={e=>F("email",e.target.value)} placeholder="info@company.com"
                style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 12px",borderRadius:8,fontSize:13}}/>
            </div>
            <div>
              <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4}}>{L.contactName}</label>
              <input value={leadForm.contactName} onChange={e=>F("contactName",e.target.value)} placeholder="John Smith"
                style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 12px",borderRadius:8,fontSize:13}}/>
            </div>
            <div>
              <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4}}>{L.msgLang}</label>
              <select value={leadForm.language} onChange={e=>F("language",e.target.value)}
                style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 12px",borderRadius:8,fontSize:13}}>
                <option value="en">🇺🇸 English</option>
                <option value="ar">🇩🇿 العربية</option>
                <option value="fr">🇫🇷 Français</option>
              </select>
            </div>
            <div>
              <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4}}>{L.status}</label>
              <select value={leadForm.status} onChange={e=>F("status",e.target.value)}
                style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 12px",borderRadius:8,fontSize:13}}>
                {Object.entries(LEAD_STATUS).map(([k,v])=><option key={k} value={k}>{v[cfg.lang]||v.en}</option>)}
              </select>
            </div>
            <div>
              <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4}}>{L.sentDate}</label>
              <input type="date" value={leadForm.sentDate} onChange={e=>F("sentDate",e.target.value)}
                style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 12px",borderRadius:8,fontSize:13}}/>
            </div>
            <div>
              <label style={{display:"block",color:C.sub,fontSize:11,fontWeight:700,marginBottom:4}}>{L.notes}</label>
              <input value={leadForm.notes} onChange={e=>F("notes",e.target.value)}
                style={{width:"100%",background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 12px",borderRadius:8,fontSize:13}}/>
            </div>
          </div>
          <div style={{display:"flex",gap:10,marginTop:16,justifyContent:"flex-end"}}>
            <button onClick={()=>{setModal(null);setEditingLead(null);}}
              style={{background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"9px 20px",borderRadius:8,cursor:"pointer",fontSize:13}}>{L.cancel}</button>
            <button onClick={()=>saveLead(editingLeadDomId||selDomain||(domains.length>0?domains[0].id:""))} disabled={!leadForm.companyName.trim()}
              style={{background:leadForm.companyName.trim()?C.accent:C.border,color:"#fff",border:"none",padding:"9px 22px",borderRadius:8,cursor:leadForm.companyName.trim()?"pointer":"default",fontSize:13,fontWeight:600,display:"flex",alignItems:"center",gap:6}}>
              <Save size={14}/>{editingLead?L.save:L.add}
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ── Detail Modal ───────────────────────────────────────────
  const DetailModal = () => {
    const domain = domains.find(d=>d.id===detailId);
    if (!domain) return null;
    const e = getExpiry(domain);
    const g = groups.find(x=>x.id===domain.groupId);
    const sb = DOM_STATUS_CFG[domain.status] || DOM_STATUS_CFG.for_sale;
    const p = netProfit(domain);
    const tc = totalCost(domain);
    const domLeads = domain.leads || [];
    return (
      <div className="mo" onClick={()=>{setModal(null);setDetailId(null);}}>
        <div className="mb slide" onClick={ev=>ev.stopPropagation()} dir={dir} style={{maxWidth:580}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:18}}>
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              {domain.image ? <img src={domain.image} style={{width:48,height:48,borderRadius:12,objectFit:"cover"}} alt=""/> : <div style={{width:48,height:48,borderRadius:12,background:(g?g.color:"#6366f1")+"22",display:"flex",alignItems:"center",justifyContent:"center"}}><Globe size={22} color={g?g.color:C.sub}/></div>}
              <div>
                <h2 style={{color:C.text,fontSize:19,fontWeight:800,margin:0}}>{domain.name}</h2>
                <div style={{display:"flex",gap:7,marginTop:4}}>
                  {g && <span style={{background:g.color+"22",color:g.color,fontSize:11,padding:"2px 8px",borderRadius:5}}>{cfg.lang==="ar"?g.name:g.nameEn}</span>}
                  <span className="badge" style={{background:sb.bg,color:sb.c,borderColor:sb.border}}>{L[domain.status]||domain.status}</span>
                </div>
              </div>
            </div>
            <div style={{display:"flex",gap:6}}>
              <button onClick={()=>{setModal(null);setTimeout(()=>{setEditingDomain(domain);setDomainForm({...domain});setModal("domain");},50);}}
                style={{background:C.aLight,border:"none",cursor:"pointer",color:C.accent,padding:"6px 12px",borderRadius:7,display:"flex",alignItems:"center",gap:4,fontSize:12}}>
                <Edit3 size={12}/>{L.edit}
              </button>
              <button onClick={()=>{setModal(null);setDetailId(null);}} style={{background:C.inp,border:"none",cursor:"pointer",color:C.sub,padding:6,borderRadius:7}}><X size={15}/></button>
            </div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:14}}>
            {[{l:L.askPrice,v:domain.askingPrice?"$"+Number(domain.askingPrice).toLocaleString():"—",c:"#4ade80"},{l:L.estimatedValue,v:domain.estimatedValue?"$"+Number(domain.estimatedValue).toLocaleString():"—",c:C.text},{l:L.totalCost,v:"$"+tc.toLocaleString(),c:"#fb923c"}].map((s,i)=>(
              <div key={i} style={{background:C.inp,border:`1px solid ${C.border}`,borderRadius:9,padding:"10px 12px",textAlign:"center"}}>
                <div style={{color:s.c,fontWeight:800,fontSize:16,fontFamily:"IBM Plex Mono"}}>{s.v}</div>
                <div style={{color:C.sub,fontSize:10,marginTop:2}}>{s.l}</div>
              </div>
            ))}
          </div>
          {p!==null && (
            <div style={{background:p>0?"#14532d":"#2d0b0b",border:`1px solid ${p>0?"#16a34a":"#dc2626"}`,borderRadius:9,padding:"9px 14px",display:"flex",justifyContent:"space-between",marginBottom:14}}>
              <span style={{color:C.sub,fontSize:12}}>{L.profit}</span>
              <span style={{color:p>0?"#4ade80":"#fca5a5",fontFamily:"IBM Plex Mono",fontWeight:800,fontSize:16}}>{p>0?"+":""}${p.toLocaleString()}</span>
            </div>
          )}
          {e && (
            <div style={{background:C.inp,borderRadius:9,padding:"10px 13px",marginBottom:14}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                <span style={{color:C.sub,fontSize:12}}>{L.expiresIn}</span>
                <span style={{color:e.color,fontFamily:"IBM Plex Mono",fontWeight:700}}>{e.expired?"⚠️ "+L.expired:(e.months>0?e.months+L.months+" ":"")+e.days+L.days}</span>
              </div>
              <div style={{height:7,borderRadius:3,background:C.border}}><div style={{height:"100%",width:e.pct+"%",background:e.color,borderRadius:3}}/></div>
            </div>
          )}
          <div style={{background:C.inp,borderRadius:9,padding:"10px 13px",marginBottom:14}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
              <span style={{color:C.text,fontWeight:700,fontSize:13}}>{L.leads} ({domLeads.length})</span>
              <button onClick={()=>{setModal(null);setDetailId(null);setTimeout(()=>{setSelDomain(domain.id);setPage("leads");},50);}}
                style={{background:C.aLight,border:"none",cursor:"pointer",color:C.accent,padding:"4px 10px",borderRadius:6,fontSize:12}}>
                {L.leads} →
              </button>
            </div>
            {domLeads.slice(0,3).map(l=>{
              const lsb = LEAD_STATUS[l.status]||LEAD_STATUS.unsent;
              return (
                <div key={l.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:5}}>
                  <span style={{color:C.text,fontSize:12}}>{l.companyName}</span>
                  <span style={{background:lsb.bg,color:lsb.c,border:`1px solid ${lsb.c}40`,padding:"1px 8px",borderRadius:10,fontSize:10,fontWeight:700}}>{lsb[cfg.lang]||lsb.en}</span>
                </div>
              );
            })}
            {domLeads.length>3 && <div style={{color:C.sub,fontSize:11,textAlign:"center",marginTop:4}}>+{domLeads.length-3} more</div>}
          </div>
          {domain.notes && <div style={{background:C.inp,borderRadius:9,padding:"10px 13px",marginBottom:14}}><div style={{color:C.sub,fontSize:11,marginBottom:4}}>{L.notes}</div><div style={{color:C.text,fontSize:13}}>{domain.notes}</div></div>}
        </div>
      </div>
    );
  };

  // ── Notification Panel ─────────────────────────────────────
  const NotifPanel = () => showNotif && (
    <div style={{position:"fixed",top:62,right:isRTL?"auto":12,left:isRTL?12:"auto",zIndex:500,background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:16,width:300,boxShadow:"0 20px 60px rgba(0,0,0,0.4)"}} className="slide">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
        <span style={{color:C.text,fontWeight:700,fontSize:13}}>{L.reminderDue}</span>
        <button onClick={()=>setShowNotif(false)} style={{background:"none",border:"none",cursor:"pointer",color:C.sub}}><X size={14}/></button>
      </div>
      {notifs.length===0 ? <p style={{color:C.sub,fontSize:13,textAlign:"center",padding:"10px 0"}}>✅ All good!</p> : notifs.map((n,i)=>(
        <div key={i} style={{background:n.lvl==="urgent"?"#2d0b0b":n.lvl==="followup"?"#231800":"#2d1f00",border:`1px solid ${n.lvl==="urgent"?"#ef4444":n.lvl==="followup"?"#f59e0b":"#f59e0b"}`,borderRadius:9,padding:"9px 12px",marginBottom:7,display:"flex",alignItems:"center",gap:8}}>
          <AlertTriangle size={15} color={n.lvl==="urgent"?"#ef4444":"#f59e0b"}/>
          <div>
            <div style={{color:C.text,fontSize:12,fontWeight:600}}>{n.lead||n.domain}</div>
            <div style={{color:n.lvl==="urgent"?"#fca5a5":"#fcd34d",fontSize:11}}>{n.lead?n.domain+" · "+L.followup:n.days+" "+L.days}</div>
          </div>
        </div>
      ))}
    </div>
  );

  // ── Top / Bottom Nav ───────────────────────────────────────
  const TopNav = () => (
    <div style={{background:C.card,borderBottom:`1px solid ${C.border}`,padding:"0 16px",display:"flex",alignItems:"center",gap:6,height:50,overflowX:"auto"}}>
      <span style={{color:C.accent,fontWeight:800,fontSize:14,marginRight:10,flexShrink:0}}>🌐 CRM</span>
      {navPages.map(n=>(
        <button key={n.id} onClick={()=>setPage(n.id)} style={{background:page===n.id?C.aLight:"none",border:"none",color:page===n.id?C.accent:C.sub,padding:"5px 10px",borderRadius:7,cursor:"pointer",fontSize:12,fontWeight:500,display:"flex",alignItems:"center",gap:5,flexShrink:0,whiteSpace:"nowrap"}}>
          {n.icon}<span>{n.label}</span>
          {n.badge?<span style={{background:C.accent,color:"#fff",fontSize:9,padding:"0 5px",borderRadius:7}}>{n.badge}</span>:null}
        </button>
      ))}
    </div>
  );
  const BottomNav = () => (
    <div style={{background:C.card,borderTop:`1px solid ${C.border}`,display:"flex",justifyContent:"space-around",padding:"5px 0",flexShrink:0}}>
      {navPages.map(n=>(
        <button key={n.id} onClick={()=>setPage(n.id)} style={{background:"none",border:"none",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:2,color:page===n.id?C.accent:C.sub,padding:"4px 6px",borderRadius:7,position:"relative",minWidth:0}}>
          {n.icon}<span style={{fontSize:9,whiteSpace:"nowrap"}}>{n.label}</span>
          {n.badge?<span style={{position:"absolute",top:0,right:2,background:C.accent,color:"#fff",fontSize:8,padding:"0 3px",borderRadius:5}}>{n.badge}</span>:null}
        </button>
      ))}
    </div>
  );

  // ── Page content ───────────────────────────────────────────
  const pageContent = () => {
    if (page==="dashboard") return DashPage();
    if (page==="domains")   return DomainsPage();
    if (page==="sold")      return SoldPage();
    if (page==="leads")     return LeadsPage();
    if (page==="prospects") return ProspectsPage();
    if (page==="groups")    return GroupsPage();
    if (page==="trash")     return TrashPage();
    if (page==="settings")  return SettingsPage();
    return null;
  };

  return (
    <div dir={dir} style={{minHeight:"100vh",background:C.bg,color:C.text,fontFamily:"'Sora',sans-serif",fontSize:14}}>
      <style>{css}</style>

      {/* Follow-up banner */}
      {allFollowups.length>0 && (
        <div style={{background:"#231800",borderBottom:"1px solid #f59e0b40",padding:"7px 20px",display:"flex",gap:10,alignItems:"center",flexWrap:"wrap",flexShrink:0}}>
          <span style={{color:"#f59e0b",fontWeight:700,fontSize:12}}>⚠️ {L.reminderDue}:</span>
          {allFollowups.slice(0,4).map((f,i)=>(
            <span key={i} onClick={()=>{setSelDomain(f.domain.id);setPage("leads");}}
              style={{background:"#3d2c00",color:"#f59e0b",padding:"2px 9px",borderRadius:10,fontSize:11,cursor:"pointer",fontWeight:600}}>
              {f.lead.companyName} ({f.domain.name})
            </span>
          ))}
          {allFollowups.length>4 && <span style={{color:C.sub,fontSize:11}}>+{allFollowups.length-4} more</span>}
        </div>
      )}

      {cfg.navStyle==="topnav" ? (
        <div style={{display:"flex",flexDirection:"column",height:"100vh"}}>
          {TopNav()}
          {Header()}
          <div style={{flex:1,overflowY:"auto"}}>{pageContent()}</div>
        </div>
      ) : cfg.navStyle==="bottomnav" ? (
        <div style={{display:"flex",flexDirection:"column",height:"100vh"}}>
          {Header()}
          <div style={{flex:1,overflowY:"auto"}}>{pageContent()}</div>
          {BottomNav()}
        </div>
      ) : (
        <div style={{display:"flex",height:"100vh"}}>
          {Sidebar()}
          <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
            {Header()}
            <div style={{flex:1,overflowY:"auto"}}>{pageContent()}</div>
          </div>
        </div>
      )}

      {NotifPanel()}

      {/* Modals */}
      {modal==="domain"  && DomainModal()}
      {modal==="lead"    && LeadModal()}
      {modal==="detail"  && DetailModal()}
      {modal==="confirm" && (
        <div className="mo" onClick={()=>{setModal(null);setDelId(null);}}>
          <div onClick={ev=>ev.stopPropagation()} style={{background:C.card,border:"1px solid #7f1d1d",borderRadius:14,padding:26,maxWidth:360,width:"90%",textAlign:"center"}} className="slide">
            <AlertTriangle size={38} color="#ef4444" style={{margin:"0 auto 12px",display:"block"}}/>
            <p style={{color:C.text,fontSize:14,marginBottom:18}}>{L.confirmDelete}</p>
            <div style={{display:"flex",gap:10,justifyContent:"center"}}>
              <button onClick={()=>{setModal(null);setDelId(null);}} style={{background:C.inp,border:`1px solid ${C.border}`,color:C.text,padding:"8px 22px",borderRadius:8,cursor:"pointer",fontSize:13}}>{L.cancel}</button>
              <button onClick={()=>doDeleteDomain(delId)} style={{background:"#7f1d1d",border:"none",color:"#fca5a5",padding:"8px 22px",borderRadius:8,cursor:"pointer",fontSize:13,fontWeight:600}}>✓ {L.delete}</button>
            </div>
          </div>
        </div>
      )}

      {/* Global search dropdown */}
      {globalSearch.trim() && (
        <div style={{position:"fixed",top:allFollowups.length>0?96:52,left:collapsed?60:200,right:0,zIndex:150,background:C.card,border:`1px solid ${C.border}`,maxHeight:320,overflowY:"auto",boxShadow:"0 8px 32px rgba(0,0,0,0.4)"}}>
          <div style={{padding:"8px 14px",color:C.sub,fontSize:12,borderBottom:`1px solid ${C.border}`}}>{L.searchResults} ({searchResults.length})</div>
          {searchResults.length===0 && <div style={{padding:20,color:C.sub,textAlign:"center"}}>{L.noResults}</div>}
          {searchResults.map((r,i)=>(
            <div key={i} onClick={()=>{setSelDomain(r.domain.id);setGlobalSearch("");r.type==="domain"?setPage("domains"):setPage("leads");}}
              style={{padding:"9px 14px",borderBottom:`1px solid ${C.border}`,cursor:"pointer",display:"flex",gap:10,alignItems:"center"}}
              onMouseEnter={e=>e.currentTarget.style.background=C.inp}
              onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
              <span style={{fontSize:16}}>{r.type==="domain"?"🌐":"👤"}</span>
              <div>
                <div style={{fontWeight:700,color:C.text,fontSize:13}}>{r.type==="domain"?r.domain.name:r.lead.companyName}</div>
                <div style={{color:C.sub,fontSize:11}}>{r.type==="domain"?((r.domain.leads||[]).length)+" leads":r.domain.name+" · "+(r.lead.email||"")}</div>
              </div>
              {r.type==="lead" && (() => { const lsb=LEAD_STATUS[r.lead.status]||LEAD_STATUS.unsent; return <span style={{background:lsb.bg,color:lsb.c,border:`1px solid ${lsb.c}40`,padding:"2px 9px",borderRadius:20,fontSize:10,fontWeight:700,marginLeft:"auto"}}>{lsb[cfg.lang]||lsb.en}</span>; })()}
            </div>
          ))}
        </div>
      )}

      {/* Toast notifications */}
      <div style={{position:"fixed",bottom:20,right:isRTL?"auto":16,left:isRTL?16:"auto",zIndex:9999,display:"flex",flexDirection:"column",gap:7}}>
        {toasts.map(t=>(
          <div key={t.id} className="toast-item" style={{background:t.type==="warn"?"#431407":C.card,border:`1px solid ${t.type==="warn"?"#ea580c":C.border}`,borderRadius:9,padding:"9px 14px",color:C.text,fontSize:13,fontWeight:500,boxShadow:"0 8px 24px rgba(0,0,0,0.3)"}}>
            {t.msg}
          </div>
        ))}
      </div>
    </div>
  );
}
