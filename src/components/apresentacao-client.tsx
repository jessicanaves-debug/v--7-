"use client";

import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import {
  ChevronRight, ChevronLeft, Check, Loader2, Plus, Trash2,
  Eye, Presentation,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  generatePresentationPpt,
  PROXIMOS_PASSOS_DEFAULT,
  HEATMAP_ICON_LABEL,
  type PresentationData,
  type BigNumbers,
  type TratativaRow,
  type ResolvidoEntry,
  type ProximoPasso,
  type HeatmapRow,
  type HeatmapIcon,
  type EvolucaoRow,
  type NegativacaoRow,
  type CampanhaSlideData,
  type TrademarkEvidence,
  type MediacaoStep,
} from "@/lib/generate-pptx";
import { ChartSection, type AnalysisOptions } from "@/components/chart-section";
import { type SlideChartType } from "@/lib/apresentacao-prompt";

// ─── Steps ────────────────────────────────────────────────────────────────────

const STEPS = [
  { id: 1, label: "Capa & Big Numbers" },
  { id: 2, label: "Análises (Score, Agressores, Termos)" },
  { id: 3, label: "Share & Trademark" },
  { id: 4, label: "Heatmap & Tratativas" },
  { id: 5, label: "Campanha & Saving" },
  { id: 6, label: "Resolvidos & Preview" },
];

function StepIndicator({ current }: { current: number }) {
  return (
    <div className="flex items-center justify-center gap-0 mb-6 flex-wrap">
      {STEPS.map((step, i) => (
        <div key={step.id} className="flex items-center">
          <div className="flex flex-col items-center gap-1.5">
            <div
              className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold border-2 transition-all",
                current > step.id
                  ? "bg-primary border-primary text-white"
                  : current === step.id
                  ? "border-primary text-primary bg-primary/5"
                  : "border-border text-muted-foreground bg-white"
              )}
            >
              {current > step.id ? <Check size={14} /> : step.id}
            </div>
            <span className={cn("text-[10px] font-medium whitespace-nowrap max-w-[100px] text-center", current === step.id ? "text-primary" : "text-muted-foreground")}>
              {step.label}
            </span>
          </div>
          {i < STEPS.length - 1 && (
            <div className={cn("h-0.5 w-8 mx-1 mt-[-14px] transition-all", current > step.id ? "bg-primary" : "bg-border")} />
          )}
        </div>
      ))}
    </div>
  );
}

function SectionLabel({ number, title }: { number: number | string; title: string }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <div className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0">
        {number}
      </div>
      <h3 className="font-semibold text-sm text-foreground">{title}</h3>
    </div>
  );
}

// Hook customizado pra gerenciar análise de gráfico (image + analysis + opts + sidenote opcional)
function useChart() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [analysis, setAnalysis] = useState("");
  const [opts, setOpts] = useState<AnalysisOptions | null>(null);
  const [loading, setLoading] = useState(false);
  return { file, setFile, preview, setPreview, analysis, setAnalysis, opts, setOpts, loading, setLoading };
}

const HEATMAP_ICONS: HeatmapIcon[] = ["nenhum", "sucesso", "whitelist", "tratativa", "parceiro"];

function emptyTrademarkEvidence(): TrademarkEvidence {
  return { caption: "", imageDataUrl: null };
}

function emptyHeatmapRow(): HeatmapRow {
  return { icon: "nenhum", domain: "" };
}

function emptyEvolucaoRow(): EvolucaoRow {
  return { domain: "", mes1: "", mes2: "", mes3: "" };
}

function emptyNegRow(): NegativacaoRow {
  return { agressor: "", data: "", observacao: "" };
}

function emptyCampanha(): CampanhaSlideData {
  return { keywordIs: "", keywordContains: "", inicioAtuacao: "", imageDataUrl: null, analysis: "" };
}

function emptyBigNumbers(): BigNumbers {
  return {
    identificados: "", inativos: "", ocorrencias: "",
    notificados: "", resolvidos: "", notificacoesEnviadas: "",
  };
}

// ─── Componente principal ────────────────────────────────────────────────────

export function ApresentacaoMensalClient() {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [generating, setGenerating] = useState(false);

  // CAPA
  const [clientName, setClientName] = useState("");
  const [monthYear, setMonthYear] = useState("");

  // BIG NUMBERS - Total
  const [bigNumbersTotal, setBigNumbersTotal] = useState<BigNumbers>(emptyBigNumbers());
  const [bigNumbersTotalAnalysis, setBigNumbersTotalAnalysis] = useState("");
  const [economiaTotal, setEconomiaTotal] = useState("");

  // BIG NUMBERS - Mês
  const [periodoMes, setPeriodoMes] = useState("");
  const [bigNumbersMes, setBigNumbersMes] = useState<BigNumbers>(emptyBigNumbers());
  const [taxaSucessoMes, setTaxaSucessoMes] = useState("");
  const [economiaMes, setEconomiaMes] = useState("");

  // GRÁFICOS
  const branddiScore = useChart();
  const [bsSideNote, setBsSideNote] = useState("");

  const agressoresTotal = useChart();
  const [atSideNote, setAtSideNote] = useState("");

  const agressoresSemanal = useChart();
  const [asSideNote, setAsSideNote] = useState("");

  const termosComposto = useChart();
  const termoPuro = useChart();
  const termos2Composto = useChart();
  const termos2Puro = useChart();

  const shareKeyword = useChart();
  const shareAgressor = useChart();
  const [shareAgressorAnalysis2, setShareAgressorAnalysis2] = useState("");

  // TRADEMARK
  const [trademarkAgressores, setTrademarkAgressores] = useState("");
  const [trademarkOcorrencias, setTrademarkOcorrencias] = useState("");
  const trademarkShare = useChart();
  const [trademarkEvidences, setTrademarkEvidences] = useState<TrademarkEvidence[]>([
    emptyTrademarkEvidence(), emptyTrademarkEvidence()
  ]);

  const [trademarkAprovAgressores, setTrademarkAprovAgressores] = useState("");
  const [trademarkAprovOcorrencias, setTrademarkAprovOcorrencias] = useState("");
  const trademarkAprov = useChart();

  // HEATMAP
  const heatmap = useChart();
  const [heatmapRows, setHeatmapRows] = useState<HeatmapRow[]>([
    emptyHeatmapRow(), emptyHeatmapRow(), emptyHeatmapRow(),
  ]);

  // EVOLUÇÃO
  const [evolucaoMeses, setEvolucaoMeses] = useState<[string, string, string]>(["Janeiro", "Fevereiro", "Março"]);
  const [evolucaoRows, setEvolucaoRows] = useState<EvolucaoRow[]>([emptyEvolucaoRow()]);
  const [evolucaoAnalysis, setEvolucaoAnalysis] = useState("");

  // TRATATIVAS
  const [tratativas, setTratativas] = useState<TratativaRow[]>([
    { agressor: "", agressividade: "", termos: "", topLeilao: "—", notificacoes: "", ultimaComunicacao: "", respondeu: "—", observacao: "" },
  ]);

  const [termosAtingidosRows, setTermosAtingidosRows] = useState<{ agressor: string; termos: string }[]>([{ agressor: "", termos: "" }]);

  // PRIORIDADE
  const [prioridadeAgressor, setPrioridadeAgressor] = useState("");
  const [prioridadeTexto, setPrioridadeTexto] = useState("");
  const [prioridadeMediacaoSteps, setPrioridadeMediacaoSteps] = useState<MediacaoStep[]>([
    { text: "" }, { text: "" }, { text: "" }
  ]);

  // NEGATIVAÇÕES
  const [negativacoes, setNegativacoes] = useState<NegativacaoRow[]>([emptyNegRow()]);

  // RESOLVIDOS
  const [resolvedTitle, setResolvedTitle] = useState("");
  const [resolved, setResolved] = useState<ResolvidoEntry[]>([{ domain: "" }]);

  // CAMPANHA
  const [cpc, setCpc] = useState<CampanhaSlideData>(emptyCampanha());
  const [ctr, setCtr] = useState<CampanhaSlideData>(emptyCampanha());
  const [parcelaImpressao, setParcelaImpressao] = useState<CampanhaSlideData>(emptyCampanha());
  const [impressao1aPosicao, setImpressao1aPosicao] = useState<CampanhaSlideData>(emptyCampanha());
  const [impressaoParteSuperior, setImpressaoParteSuperior] = useState<CampanhaSlideData>(emptyCampanha());

  // SAVING
  const [saving, setSaving] = useState({
    keyword: "", inicioAtuacao: "", savingValue: "", roiValue: "", tableImage: null as string | null, analysis: "",
  });

  // PRÓXIMOS PASSOS
  const [proximosPassos, setProximosPassos] = useState<ProximoPasso[]>(PROXIMOS_PASSOS_DEFAULT);

  useEffect(() => {
    return () => {
      [branddiScore.preview, agressoresTotal.preview, agressoresSemanal.preview,
       termosComposto.preview, termoPuro.preview, termos2Composto.preview, termos2Puro.preview,
       shareKeyword.preview, shareAgressor.preview,
       trademarkShare.preview, trademarkAprov.preview, heatmap.preview]
        .forEach((p) => p && URL.revokeObjectURL(p));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── IA ─────────────────────────────────────────────────────────────────────

  async function callAi(file: File, chartType: SlideChartType): Promise<AnalysisOptions | null> {
    const fd = new FormData();
    fd.append("image", file);
    fd.append("chartType", chartType);
    try {
      const res = await fetch("/api/analyze-presentation-chart", { method: "POST", body: fd });
      const json = await res.json();
      if (!json.success) {
        toast.error(json.error || "Erro ao gerar análise.", { duration: 6000 });
        return null;
      }
      return json.data as AnalysisOptions;
    } catch {
      toast.error("Erro de conexão.", { duration: 5000 });
      return null;
    }
  }

  async function handleChartFile(
    file: File, chartType: SlideChartType,
    chart: ReturnType<typeof useChart>
  ) {
    if (chart.preview) URL.revokeObjectURL(chart.preview);
    const url = URL.createObjectURL(file);
    chart.setFile(file);
    chart.setPreview(url);
    chart.setLoading(true);
    chart.setOpts(null);
    const opts = await callAi(file, chartType);
    chart.setLoading(false);
    if (opts) {
      chart.setOpts(opts);
      chart.setAnalysis(opts.exemplo1);
      toast.success("Análise gerada!");
    }
  }

  async function handleRegenerate(chartType: SlideChartType, chart: ReturnType<typeof useChart>) {
    if (!chart.file) return;
    chart.setLoading(true);
    const opts = await callAi(chart.file, chartType);
    chart.setLoading(false);
    if (opts) {
      chart.setOpts(opts);
      chart.setAnalysis(opts.exemplo1);
      toast.success("Novas análises geradas!");
    }
  }

  function handleClear(chart: ReturnType<typeof useChart>) {
    if (chart.preview) URL.revokeObjectURL(chart.preview);
    chart.setFile(null);
    chart.setPreview("");
    chart.setOpts(null);
    chart.setAnalysis("");
  }

  // ── Helper: cria props pra ChartSection automaticamente ────────────────────
  function chartProps(
    chart: ReturnType<typeof useChart>,
    chartType: SlideChartType,
    uploadLabel: string,
    slot: "agressores" | "heatmap" = "agressores"
  ) {
    return {
      slot,
      uploadLabel,
      preview: chart.preview,
      analysisText: chart.analysis,
      options: chart.opts,
      loading: chart.loading,
      onFile: (f: File) => handleChartFile(f, chartType, chart),
      onClear: () => handleClear(chart),
      onSelectAnalysis: chart.setAnalysis,
      onEditAnalysis: chart.setAnalysis,
      onRegenerate: () => handleRegenerate(chartType, chart),
    };
  }

  // ── Helpers de listas ──────────────────────────────────────────────────────

  function updateTrat(i: number, field: keyof TratativaRow, value: string) {
    setTratativas((prev) => prev.map((item, idx) => idx === i ? { ...item, [field]: value } : item));
  }

  // ── fileToDataUrl (pra trademark evidence) ─────────────────────────────────
  async function readFileAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function handleTradEvidImage(i: number, file: File) {
    const url = await readFileAsDataUrl(file);
    setTrademarkEvidences((prev) => prev.map((e, idx) => idx === i ? { ...e, imageDataUrl: url } : e));
  }

  async function handleCampanhaImage(setter: (c: CampanhaSlideData) => void, current: CampanhaSlideData, file: File) {
    const url = await readFileAsDataUrl(file);
    setter({ ...current, imageDataUrl: url });
  }

  async function handleSavingTableImage(file: File) {
    const url = await readFileAsDataUrl(file);
    setSaving({ ...saving, tableImage: url });
  }

  // ── Calculos ───────────────────────────────────────────────────────────────

  const taxaTotalCalc = (() => {
    const n = parseInt(bigNumbersTotal.notificados) || 0;
    const r = parseInt(bigNumbersTotal.resolvidos) || 0;
    return n > 0 ? Math.round((r / n) * 100) : 0;
  })();

  const taxaMesCalc = (() => {
    const n = parseInt(bigNumbersMes.notificados) || 0;
    const r = parseInt(bigNumbersMes.resolvidos) || 0;
    return n > 0 ? Math.round((r / n) * 100) : 0;
  })();

  // ── Gerar PPT ──────────────────────────────────────────────────────────────

  async function downloadPpt() {
    setGenerating(true);
    try {
      const fileToData = async (f: File | null) => f ? await readFileAsDataUrl(f) : null;

      const data: PresentationData = {
        clientName, monthYear,
        bigNumbersTotal, bigNumbersTotalAnalysis, economiaTotal,
        bigNumbersMes, periodoMes, taxaSucessoMes: taxaSucessoMes || `${taxaMesCalc}%`, economiaMes,

        branddiScoreImage: await fileToData(branddiScore.file),
        branddiScoreAnalysis: branddiScore.analysis,
        branddiScoreSideNote: bsSideNote,

        agressoresTotalImage: await fileToData(agressoresTotal.file),
        agressoresTotalAnalysis: agressoresTotal.analysis,
        agressoresTotalSideNote: atSideNote,

        agressoresSemanalImage: await fileToData(agressoresSemanal.file),
        agressoresSemanalAnalysis: agressoresSemanal.analysis,
        agressoresSemanalSideNote: asSideNote,

        termosCompostoImage: await fileToData(termosComposto.file),
        termosCompostoAnalysis: termosComposto.analysis,
        termoPuroImage: await fileToData(termoPuro.file),
        termoPuroAnalysis: termoPuro.analysis,

        termos2CompostoImage: await fileToData(termos2Composto.file),
        termos2CompostoAnalysis: termos2Composto.analysis,
        termos2PuroImage: await fileToData(termos2Puro.file),
        termos2PuroAnalysis: termos2Puro.analysis,

        shareKeywordImage: await fileToData(shareKeyword.file),
        shareKeywordAnalysis: shareKeyword.analysis,
        shareAgressorImage: await fileToData(shareAgressor.file),
        shareAgressorAnalysis: shareAgressor.analysis,
        shareAgressorAnalysis2,

        trademarkAgressores, trademarkOcorrencias,
        trademarkShareImage: await fileToData(trademarkShare.file),
        trademarkAnalysis: trademarkShare.analysis,
        trademarkEvidences,

        trademarkAprovAgressores, trademarkAprovOcorrencias,
        trademarkAprovImage: await fileToData(trademarkAprov.file),
        trademarkAprovAnalysis: trademarkAprov.analysis,

        heatmapImage: await fileToData(heatmap.file),
        heatmapAnalysis: heatmap.analysis,
        heatmapRows: heatmapRows.filter((r) => r.domain.trim()),

        evolucaoMeses,
        evolucaoRows: evolucaoRows.filter((r) => r.domain.trim()),
        evolucaoAnalysis,

        tratativas: tratativas.filter((t) => t.agressor.trim()),
        termosAtingidosRows: termosAtingidosRows.filter((r) => r.agressor.trim()),

        prioridadeAgressor, prioridadeTexto,
        prioridadeMediacaoSteps: prioridadeMediacaoSteps.filter((s) => s.text.trim()),

        negativacoes: negativacoes.filter((n) => n.agressor.trim()),

        resolvedTitle,
        resolved: resolved.filter((r) => r.domain.trim()),

        cpc, ctr, parcelaImpressao, impressao1aPosicao, impressaoParteSuperior,
        saving,

        proximosPassos,
      };

      await generatePresentationPpt(data);
      toast.success("Apresentação gerada!");
    } catch (err) {
      console.error(err);
      toast.error("Erro ao gerar apresentação.");
    } finally {
      setGenerating(false);
    }
  }

  // ── Renderização dos passos ────────────────────────────────────────────────

  function renderStep1() {
    return (
      <div className="space-y-5">
        {/* Identificação */}
        <div className="rounded-xl border border-border bg-white p-5">
          <SectionLabel number="1" title="Identificação (Capa)" />
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Nome do cliente</label>
              <input type="text" value={clientName} onChange={(e) => setClientName(e.target.value)}
                placeholder="Ex: PACCO"
                className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Mês | Ano</label>
              <input type="text" value={monthYear} onChange={(e) => setMonthYear(e.target.value)}
                placeholder="Ex: Março | 2026"
                className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
            </div>
          </div>
        </div>

        {/* Big Numbers Total */}
        <div className="rounded-xl border border-border bg-white p-5">
          <SectionLabel number="3" title="Big Numbers (Toda a parceria)" />
          <p className="text-xs text-muted-foreground mb-3 italic">
            Pegue do dashboard da Branddi (filtro do onboarding até hoje).
          </p>
          <div className="grid grid-cols-3 gap-3">
            {([
              { key: "identificados", label: "Identificados" },
              { key: "inativos", label: "Inativos" },
              { key: "ocorrencias", label: "Ocorrências" },
              { key: "notificados", label: "Notificados" },
              { key: "resolvidos", label: "Resolvidos" },
              { key: "notificacoesEnviadas", label: "Notif. Enviadas" },
            ] as { key: keyof BigNumbers; label: string }[]).map(({ key, label }) => (
              <div key={key}>
                <label className="block text-xs text-muted-foreground mb-1">{label}</label>
                <input type="text" value={bigNumbersTotal[key]}
                  onChange={(e) => setBigNumbersTotal((p) => ({ ...p, [key]: e.target.value }))}
                  placeholder="—"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm text-center font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-primary/5 border border-primary/10 px-4 py-3">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Taxa Sucesso (calc)</p>
              <p className="text-2xl font-bold text-primary">{taxaTotalCalc}%</p>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">
                Economia total (R$ em notif. enviadas)
              </label>
              <input type="text" value={economiaTotal} onChange={(e) => setEconomiaTotal(e.target.value)}
                placeholder="Ex: 105.000"
                className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
            </div>
          </div>
          <div className="mt-3">
            <label className="block text-xs text-muted-foreground mb-1">Análise (opcional)</label>
            <textarea value={bigNumbersTotalAnalysis} onChange={(e) => setBigNumbersTotalAnalysis(e.target.value)}
              rows={2} placeholder="Ex: Mantemos uma blindagem efetiva..."
              className="w-full rounded-lg border border-border px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
          </div>
        </div>

        {/* Big Numbers Mês */}
        <div className="rounded-xl border border-border bg-white p-5">
          <SectionLabel number="4" title="Big Numbers (Período mensal)" />
          <div className="mb-3">
            <label className="block text-xs text-muted-foreground mb-1">Período (ex: &quot;Apenas dezembro&quot;)</label>
            <input type="text" value={periodoMes} onChange={(e) => setPeriodoMes(e.target.value)}
              placeholder="Ex: Apenas Janeiro"
              className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            {([
              { key: "identificados", label: "Identificados" },
              { key: "inativos", label: "Inativos" },
              { key: "ocorrencias", label: "Ocorrências" },
              { key: "notificados", label: "Notificados" },
              { key: "resolvidos", label: "Resolvidos" },
              { key: "notificacoesEnviadas", label: "Notif. Enviadas" },
            ] as { key: keyof BigNumbers; label: string }[]).map(({ key, label }) => (
              <div key={key}>
                <label className="block text-xs text-muted-foreground mb-1">{label}</label>
                <input type="text" value={bigNumbersMes[key]}
                  onChange={(e) => setBigNumbersMes((p) => ({ ...p, [key]: e.target.value }))}
                  placeholder="—"
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm text-center font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-primary/5 border border-primary/10 px-4 py-3">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Taxa Sucesso Mês (calc)</p>
              <p className="text-2xl font-bold text-primary">{taxaMesCalc}%</p>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Economia do mês (R$)</label>
              <input type="text" value={economiaMes} onChange={(e) => setEconomiaMes(e.target.value)}
                placeholder="Ex: 8.500"
                className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button onClick={() => setStep(2)} disabled={!clientName.trim() || !monthYear.trim()}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold bg-primary text-white hover:bg-primary/90 transition-all shadow-sm disabled:opacity-60 disabled:cursor-not-allowed">
            Próximo<ChevronRight size={15} />
          </button>
        </div>
      </div>
    );
  }

  function renderStep2() {
    return (
      <div className="space-y-5">
        {/* Branddi Score */}
        <div className="rounded-xl border border-border bg-white p-5">
          <SectionLabel number="5" title="Branddi Score" />
          <ChartSection {...chartProps(branddiScore, "branddi_score", "Print do gráfico Branddi Score")} />
          <div className="mt-3">
            <label className="block text-xs text-muted-foreground mb-1">📌 Detalhe lateral em azul (opcional)</label>
            <input type="text" value={bsSideNote} onChange={(e) => setBsSideNote(e.target.value)}
              placeholder="Ex: Estabilização no patamar mais alto..."
              className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
          </div>
        </div>

        {/* Agressores Total */}
        <div className="rounded-xl border border-border bg-white p-5">
          <SectionLabel number="6" title="Agressores - Visão Total" />
          <ChartSection {...chartProps(agressoresTotal, "agressores_total", "Print agressores total")} />
          <div className="mt-3">
            <label className="block text-xs text-muted-foreground mb-1">📌 Detalhe lateral em azul</label>
            <input type="text" value={atSideNote} onChange={(e) => setAtSideNote(e.target.value)}
              placeholder="Ex: Aumento em relação ao último mês"
              className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
          </div>
        </div>

        {/* Agressores Semanal */}
        <div className="rounded-xl border border-border bg-white p-5">
          <SectionLabel number="7" title="Agressores - Semanal (Últimos 2 meses)" />
          <ChartSection {...chartProps(agressoresSemanal, "agressores_semanal", "Print agressores semanal")} />
          <div className="mt-3">
            <label className="block text-xs text-muted-foreground mb-1">📌 Detalhe lateral em azul</label>
            <input type="text" value={asSideNote} onChange={(e) => setAsSideNote(e.target.value)}
              placeholder="Ex: Aumento em relação ao último mês (Novos Termos)"
              className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
          </div>
        </div>

        {/* Análise de Termos - Slide 8 */}
        <div className="rounded-xl border border-border bg-white p-5">
          <SectionLabel number="8" title="Análise de Termos - V1" />
          <p className="text-xs text-muted-foreground mb-3 italic">2 gráficos lado a lado.</p>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold text-primary mb-2">Todos os termos</p>
              <ChartSection {...chartProps(termosComposto, "termos_composto", "Print termos compostos")} />
            </div>
            <div>
              <p className="text-xs font-semibold text-primary mb-2">Termo puro - Página 1</p>
              <ChartSection {...chartProps(termoPuro, "termos_puro", "Print termo puro")} />
            </div>
          </div>
        </div>

        {/* Análise de Termos - Slide 9 */}
        <div className="rounded-xl border border-border bg-white p-5">
          <SectionLabel number="9" title="Análise de Termos - V2 (visualização alt.)" />
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold text-primary mb-2">Todos os termos (V2)</p>
              <ChartSection {...chartProps(termos2Composto, "termos_composto", "Print termos compostos V2")} />
            </div>
            <div>
              <p className="text-xs font-semibold text-primary mb-2">Termo puro V2</p>
              <ChartSection {...chartProps(termos2Puro, "termos_puro", "Print termo puro V2")} />
            </div>
          </div>
        </div>

        <div className="flex justify-between pt-1">
          <button onClick={() => setStep(1)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-all">
            <ChevronLeft size={15} />Voltar
          </button>
          <button onClick={() => setStep(3)} className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold bg-primary text-white hover:bg-primary/90 transition-all shadow-sm">
            Próximo<ChevronRight size={15} />
          </button>
        </div>
      </div>
    );
  }

  function renderStep3() {
    return (
      <div className="space-y-5">
        {/* Share Keyword */}
        <div className="rounded-xl border border-border bg-white p-5">
          <SectionLabel number="11" title="Share de Ocorrências - por keyword" />
          <ChartSection {...chartProps(shareKeyword, "share_keyword", "Print share por keyword")} />
        </div>

        {/* Share Agressor */}
        <div className="rounded-xl border border-border bg-white p-5">
          <SectionLabel number="12" title="Share de Ocorrências - por agressor" />
          <ChartSection {...chartProps(shareAgressor, "share_agressor", "Print share por agressor")} />
          <div className="mt-3">
            <label className="block text-xs text-muted-foreground mb-1">Análise complementar (2ª linha azul)</label>
            <input type="text" value={shareAgressorAnalysis2} onChange={(e) => setShareAgressorAnalysis2(e.target.value)}
              placeholder="Ex: Ameaças fraudulentas concentram 71,4%..."
              className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
          </div>
        </div>

        {/* Trademark - Evidência */}
        <div className="rounded-xl border border-border bg-white p-5">
          <SectionLabel number="13" title="Trademark - Uso Indevido (Evidências)" />
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Agressores</label>
              <input type="text" value={trademarkAgressores} onChange={(e) => setTrademarkAgressores(e.target.value)}
                placeholder="Ex: 15"
                className="w-full rounded-lg border border-border px-3 py-2 text-sm text-center font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Ocorrências</label>
              <input type="text" value={trademarkOcorrencias} onChange={(e) => setTrademarkOcorrencias(e.target.value)}
                placeholder="Ex: 196+"
                className="w-full rounded-lg border border-border px-3 py-2 text-sm text-center font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
            </div>
          </div>
          <ChartSection {...chartProps(trademarkShare, "trademark_evidencia", "Print Share de Trademark")} />

          <div className="mt-4">
            <p className="text-xs font-semibold text-primary mb-2">Evidências (até 2 prints)</p>
            {trademarkEvidences.map((ev, i) => (
              <div key={i} className="rounded-lg border border-border p-3 mb-2 space-y-2">
                <input type="text" value={ev.caption}
                  onChange={(e) => setTrademarkEvidences((prev) => prev.map((x, idx) => idx === i ? { ...x, caption: e.target.value } : x))}
                  placeholder={`Legenda da Evidência ${i + 1}`}
                  className="w-full rounded-lg border border-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
                <input type="file" accept="image/*"
                  onChange={(e) => e.target.files?.[0] && handleTradEvidImage(i, e.target.files[0])}
                  className="text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-border file:bg-secondary file:text-foreground file:text-xs file:cursor-pointer cursor-pointer text-muted-foreground" />
                {ev.imageDataUrl && (
                  <img src={ev.imageDataUrl} alt="" className="max-h-24 rounded border border-border" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Trademark - Aprovação */}
        <div className="rounded-xl border border-border bg-white p-5">
          <SectionLabel number="14" title="Trademark - Aguardando Aprovação" />
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Agressores aguardando</label>
              <input type="text" value={trademarkAprovAgressores} onChange={(e) => setTrademarkAprovAgressores(e.target.value)}
                placeholder="Ex: 2"
                className="w-full rounded-lg border border-border px-3 py-2 text-sm text-center font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Ocorrências aguardando</label>
              <input type="text" value={trademarkAprovOcorrencias} onChange={(e) => setTrademarkAprovOcorrencias(e.target.value)}
                placeholder="Ex: 2"
                className="w-full rounded-lg border border-border px-3 py-2 text-sm text-center font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
            </div>
          </div>
          <ChartSection {...chartProps(trademarkAprov, "trademark_aprovacao", "Print Trademark - Aprovação")} />
        </div>

        <div className="flex justify-between pt-1">
          <button onClick={() => setStep(2)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-all">
            <ChevronLeft size={15} />Voltar
          </button>
          <button onClick={() => setStep(4)} className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold bg-primary text-white hover:bg-primary/90 transition-all shadow-sm">
            Próximo<ChevronRight size={15} />
          </button>
        </div>
      </div>
    );
  }

  function renderStep4() {
    return (
      <div className="space-y-5">
        {/* Heatmap */}
        <div className="rounded-xl border border-border bg-white p-5">
          <SectionLabel number="15" title="Heatmap (com classificação)" />
          <ChartSection {...chartProps(heatmap, "heatmap", "Print do heatmap", "heatmap")} />

          <div className="mt-4">
            <p className="text-xs font-semibold text-primary mb-2">Classificação por linha (emoji + domínio)</p>
            <p className="text-[11px] text-muted-foreground mb-2 italic">
              Selecione um ícone (✅ Sucesso, 🚫 Whitelist, 🔔 Em tratativa, 🤝 Parceiro) para cada agressor.
            </p>
            {heatmapRows.map((row, i) => (
              <div key={i} className="flex gap-2 mb-2">
                <select value={row.icon}
                  onChange={(e) => setHeatmapRows((prev) => prev.map((r, idx) => idx === i ? { ...r, icon: e.target.value as HeatmapIcon } : r))}
                  className="rounded-lg border border-border px-2 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary w-44 shrink-0">
                  {HEATMAP_ICONS.map((ic) => (
                    <option key={ic} value={ic}>{HEATMAP_ICON_LABEL[ic]}</option>
                  ))}
                </select>
                <input type="text" value={row.domain}
                  onChange={(e) => setHeatmapRows((prev) => prev.map((r, idx) => idx === i ? { ...r, domain: e.target.value } : r))}
                  placeholder="dominio.com.br"
                  className="flex-1 rounded-lg border border-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
                <button onClick={() => setHeatmapRows((prev) => prev.filter((_, idx) => idx !== i))}
                  className="w-9 h-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/5 border border-border transition-colors">
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
            <button onClick={() => setHeatmapRows([...heatmapRows, emptyHeatmapRow()])}
              className="flex items-center gap-2 text-sm text-primary hover:text-primary/80 font-medium transition-colors">
              <Plus size={14} />Adicionar agressor
            </button>
          </div>
        </div>

        {/* Evolução */}
        <div className="rounded-xl border border-border bg-white p-5">
          <SectionLabel number="16" title="Evolução de Agressividade (tabela)" />
          <div className="grid grid-cols-3 gap-2 mb-3">
            {[0, 1, 2].map((i) => (
              <input key={i} type="text" value={evolucaoMeses[i]}
                onChange={(e) => setEvolucaoMeses((prev) => {
                  const next = [...prev] as [string, string, string];
                  next[i] = e.target.value;
                  return next;
                })}
                placeholder={`Mês ${i + 1}`}
                className="w-full rounded-lg border border-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
            ))}
          </div>
          {evolucaoRows.map((r, i) => (
            <div key={i} className="grid grid-cols-5 gap-2 mb-2 items-center">
              <input type="text" value={r.domain}
                onChange={(e) => setEvolucaoRows((prev) => prev.map((x, idx) => idx === i ? { ...x, domain: e.target.value } : x))}
                placeholder="dominio.com.br"
                className="col-span-2 rounded-lg border border-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
              <input type="text" value={r.mes1}
                onChange={(e) => setEvolucaoRows((prev) => prev.map((x, idx) => idx === i ? { ...x, mes1: e.target.value } : x))}
                placeholder="Mês 1"
                className="rounded-lg border border-border px-3 py-2 text-xs text-center focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
              <input type="text" value={r.mes2}
                onChange={(e) => setEvolucaoRows((prev) => prev.map((x, idx) => idx === i ? { ...x, mes2: e.target.value } : x))}
                placeholder="Mês 2"
                className="rounded-lg border border-border px-3 py-2 text-xs text-center focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
              <div className="flex gap-1">
                <input type="text" value={r.mes3}
                  onChange={(e) => setEvolucaoRows((prev) => prev.map((x, idx) => idx === i ? { ...x, mes3: e.target.value } : x))}
                  placeholder="Mês 3"
                  className="flex-1 rounded-lg border border-border px-3 py-2 text-xs text-center focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
                <button onClick={() => setEvolucaoRows((prev) => prev.filter((_, idx) => idx !== i))}
                  className="w-9 h-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-destructive border border-border">
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))}
          <button onClick={() => setEvolucaoRows([...evolucaoRows, emptyEvolucaoRow()])}
            className="flex items-center gap-2 text-sm text-primary hover:text-primary/80 font-medium transition-colors">
            <Plus size={14} />Adicionar linha
          </button>
          <textarea value={evolucaoAnalysis} onChange={(e) => setEvolucaoAnalysis(e.target.value)}
            rows={2} placeholder="📌 Análise (texto azul abaixo da tabela)"
            className="w-full mt-3 rounded-lg border border-border px-3 py-2 text-xs resize-none focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
        </div>

        {/* Tratativas */}
        <div className="rounded-xl border border-border bg-white p-5">
          <SectionLabel number="17" title="Tratativas em Andamento" />
          {tratativas.map((t, i) => (
            <div key={i} className="rounded-lg border border-border p-3 mb-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-primary">Agressor {i + 1}</span>
                {tratativas.length > 1 && (
                  <button onClick={() => setTratativas((prev) => prev.filter((_, idx) => idx !== i))} className="text-muted-foreground hover:text-destructive">
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input type="text" value={t.agressividade} onChange={(e) => updateTrat(i, "agressividade", e.target.value)}
                  placeholder="Agressiv. (8.5)"
                  className="rounded-lg border border-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
                <input type="text" value={t.agressor} onChange={(e) => updateTrat(i, "agressor", e.target.value)}
                  placeholder="Domínio agressor"
                  className="col-span-2 rounded-lg border border-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
              </div>
              <input type="text" value={t.termos} onChange={(e) => updateTrat(i, "termos", e.target.value)}
                placeholder="Termos atingidos"
                className="w-full rounded-lg border border-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
              <div className="grid grid-cols-4 gap-2">
                <select value={t.topLeilao} onChange={(e) => updateTrat(i, "topLeilao", e.target.value)}
                  className="rounded-lg border border-border px-2 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary">
                  <option value="—">Top Leilão: —</option>
                  <option value="sim">Top Leilão: Sim</option>
                  <option value="nao">Top Leilão: Não</option>
                </select>
                <input type="text" value={t.notificacoes} onChange={(e) => updateTrat(i, "notificacoes", e.target.value)} placeholder="Nº Notif."
                  className="rounded-lg border border-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
                <input type="text" value={t.ultimaComunicacao} onChange={(e) => updateTrat(i, "ultimaComunicacao", e.target.value)} placeholder="Última (DD/MM/AA)"
                  className="rounded-lg border border-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
                <select value={t.respondeu} onChange={(e) => updateTrat(i, "respondeu", e.target.value)}
                  className="rounded-lg border border-border px-2 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary">
                  <option value="—">Respondeu: —</option>
                  <option value="sim">Respondeu: Sim</option>
                  <option value="nao">Respondeu: Não</option>
                </select>
              </div>
              <textarea value={t.observacao} onChange={(e) => updateTrat(i, "observacao", e.target.value)}
                rows={2} placeholder="Observação"
                className="w-full rounded-lg border border-border px-3 py-2 text-xs resize-none focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
            </div>
          ))}
          <button onClick={() => setTratativas([...tratativas, { agressor: "", agressividade: "", termos: "", topLeilao: "—", notificacoes: "", ultimaComunicacao: "", respondeu: "—", observacao: "" }])}
            className="flex items-center gap-2 text-sm text-primary hover:text-primary/80 font-medium transition-colors">
            <Plus size={14} />Adicionar
          </button>
        </div>

        {/* Termos atingidos */}
        <div className="rounded-xl border border-border bg-white p-5">
          <SectionLabel number="18" title="Termos atingidos pelos principais agressores" />
          {termosAtingidosRows.map((r, i) => (
            <div key={i} className="grid grid-cols-3 gap-2 mb-2">
              <input type="text" value={r.agressor}
                onChange={(e) => setTermosAtingidosRows((prev) => prev.map((x, idx) => idx === i ? { ...x, agressor: e.target.value } : x))}
                placeholder="Agressor"
                className="rounded-lg border border-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
              <div className="col-span-2 flex gap-1">
                <input type="text" value={r.termos}
                  onChange={(e) => setTermosAtingidosRows((prev) => prev.map((x, idx) => idx === i ? { ...x, termos: e.target.value } : x))}
                  placeholder="Termos atingidos"
                  className="flex-1 rounded-lg border border-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
                <button onClick={() => setTermosAtingidosRows((prev) => prev.filter((_, idx) => idx !== i))}
                  className="w-9 h-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-destructive border border-border">
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))}
          <button onClick={() => setTermosAtingidosRows([...termosAtingidosRows, { agressor: "", termos: "" }])}
            className="flex items-center gap-2 text-sm text-primary hover:text-primary/80 font-medium transition-colors">
            <Plus size={14} />Adicionar
          </button>
        </div>

        {/* Tratativa em Prioridade */}
        <div className="rounded-xl border border-border bg-white p-5">
          <SectionLabel number="19" title="Tratativa em Prioridade" />
          <input type="text" value={prioridadeAgressor} onChange={(e) => setPrioridadeAgressor(e.target.value)}
            placeholder="Agressor (ex: wise.com.br)"
            className="w-full rounded-lg border border-border px-3 py-2 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
          <textarea value={prioridadeTexto} onChange={(e) => setPrioridadeTexto(e.target.value)}
            rows={3} placeholder="Texto/contexto sobre o agressor"
            className="w-full rounded-lg border border-border px-3 py-2 text-sm resize-none mb-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
          <p className="text-xs font-semibold text-primary mb-2">Steps de Mediação</p>
          {prioridadeMediacaoSteps.map((s, i) => (
            <div key={i} className="flex gap-2 mb-2">
              <span className="w-6 text-xs text-muted-foreground pt-2.5">{i + 1}.</span>
              <input type="text" value={s.text}
                onChange={(e) => setPrioridadeMediacaoSteps((prev) => prev.map((x, idx) => idx === i ? { text: e.target.value } : x))}
                placeholder="Step de mediação"
                className="flex-1 rounded-lg border border-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
              <button onClick={() => setPrioridadeMediacaoSteps((prev) => prev.filter((_, idx) => idx !== i))}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-destructive border border-border">
                <Trash2 size={12} />
              </button>
            </div>
          ))}
          <button onClick={() => setPrioridadeMediacaoSteps([...prioridadeMediacaoSteps, { text: "" }])}
            className="flex items-center gap-2 text-sm text-primary hover:text-primary/80 font-medium transition-colors">
            <Plus size={14} />Adicionar step
          </button>
        </div>

        {/* Negativações */}
        <div className="rounded-xl border border-border bg-white p-5">
          <SectionLabel number="20" title="Negativações Confirmadas" />
          {negativacoes.map((n, i) => (
            <div key={i} className="grid grid-cols-5 gap-2 mb-2">
              <input type="text" value={n.agressor}
                onChange={(e) => setNegativacoes((prev) => prev.map((x, idx) => idx === i ? { ...x, agressor: e.target.value } : x))}
                placeholder="Agressor"
                className="rounded-lg border border-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
              <input type="text" value={n.data}
                onChange={(e) => setNegativacoes((prev) => prev.map((x, idx) => idx === i ? { ...x, data: e.target.value } : x))}
                placeholder="Data"
                className="rounded-lg border border-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
              <div className="col-span-3 flex gap-1">
                <input type="text" value={n.observacao}
                  onChange={(e) => setNegativacoes((prev) => prev.map((x, idx) => idx === i ? { ...x, observacao: e.target.value } : x))}
                  placeholder="Observação"
                  className="flex-1 rounded-lg border border-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
                <button onClick={() => setNegativacoes((prev) => prev.filter((_, idx) => idx !== i))}
                  className="w-9 h-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-destructive border border-border">
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))}
          <button onClick={() => setNegativacoes([...negativacoes, emptyNegRow()])}
            className="flex items-center gap-2 text-sm text-primary hover:text-primary/80 font-medium transition-colors">
            <Plus size={14} />Adicionar
          </button>
        </div>

        <div className="flex justify-between pt-1">
          <button onClick={() => setStep(3)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-all">
            <ChevronLeft size={15} />Voltar
          </button>
          <button onClick={() => setStep(5)} className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold bg-primary text-white hover:bg-primary/90 transition-all shadow-sm">
            Próximo<ChevronRight size={15} />
          </button>
        </div>
      </div>
    );
  }

  function renderStep5() {
    return (
      <div className="space-y-5">
        {([
          { label: "23. CPC mensal", state: cpc, setter: setCpc, type: "cpc" as SlideChartType },
          { label: "24. CTR mensal", state: ctr, setter: setCtr, type: "ctr" as SlideChartType },
          { label: "25. Parcela de impressão mensal", state: parcelaImpressao, setter: setParcelaImpressao, type: "parcela_impressao" as SlideChartType },
          { label: "26. % Impressão 1ª posição", state: impressao1aPosicao, setter: setImpressao1aPosicao, type: "impressao_1a_posicao" as SlideChartType },
          { label: "27. % Impressão Parte Superior", state: impressaoParteSuperior, setter: setImpressaoParteSuperior, type: "impressao_parte_superior" as SlideChartType },
        ] as const).map((s, idx) => (
          <div key={idx} className="rounded-xl border border-border bg-white p-5">
            <h3 className="font-semibold text-sm text-primary mb-3">{s.label}</h3>
            <div className="grid grid-cols-3 gap-2 mb-3">
              <input type="text" value={s.state.keywordIs}
                onChange={(e) => s.setter({ ...s.state, keywordIs: e.target.value })}
                placeholder="Palavra-Chave É"
                className="rounded-lg border border-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
              <input type="text" value={s.state.keywordContains}
                onChange={(e) => s.setter({ ...s.state, keywordContains: e.target.value })}
                placeholder="Palavra-Chave Contém"
                className="rounded-lg border border-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
              <input type="text" value={s.state.inicioAtuacao}
                onChange={(e) => s.setter({ ...s.state, inicioAtuacao: e.target.value })}
                placeholder="Início (mês/ano)"
                className="rounded-lg border border-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
            </div>
            <input type="file" accept="image/*"
              onChange={async (e) => {
                if (e.target.files?.[0]) {
                  await handleCampanhaImage(s.setter, s.state, e.target.files[0]);
                }
              }}
              className="text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-border file:bg-secondary file:text-foreground file:text-xs file:cursor-pointer cursor-pointer text-muted-foreground mb-2" />
            {s.state.imageDataUrl && (
              <img src={s.state.imageDataUrl} alt="" className="max-h-32 rounded border border-border mb-2" />
            )}
            <textarea value={s.state.analysis}
              onChange={(e) => s.setter({ ...s.state, analysis: e.target.value })}
              rows={2} placeholder="Análise"
              className="w-full rounded-lg border border-border px-3 py-2 text-xs resize-none focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
          </div>
        ))}

        {/* Saving */}
        <div className="rounded-xl border border-border bg-white p-5">
          <SectionLabel number="28" title="Análise de Saving" />
          <div className="grid grid-cols-2 gap-2 mb-3">
            <input type="text" value={saving.keyword}
              onChange={(e) => setSaving({ ...saving, keyword: e.target.value })}
              placeholder="Palavra-Chave"
              className="rounded-lg border border-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
            <input type="text" value={saving.inicioAtuacao}
              onChange={(e) => setSaving({ ...saving, inicioAtuacao: e.target.value })}
              placeholder="Início (mês/ano)"
              className="rounded-lg border border-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
          </div>
          <div className="grid grid-cols-2 gap-2 mb-3">
            <input type="text" value={saving.savingValue}
              onChange={(e) => setSaving({ ...saving, savingValue: e.target.value })}
              placeholder="Saving (R$ 999.999,99)"
              className="rounded-lg border border-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
            <input type="text" value={saving.roiValue}
              onChange={(e) => setSaving({ ...saving, roiValue: e.target.value })}
              placeholder="ROI (99,9)"
              className="rounded-lg border border-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
          </div>
          <input type="file" accept="image/*"
            onChange={async (e) => e.target.files?.[0] && handleSavingTableImage(e.target.files[0])}
            className="text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-border file:bg-secondary file:text-foreground file:text-xs file:cursor-pointer cursor-pointer text-muted-foreground mb-2" />
          {saving.tableImage && <img src={saving.tableImage} alt="" className="max-h-32 rounded border border-border mb-2" />}
          <textarea value={saving.analysis}
            onChange={(e) => setSaving({ ...saving, analysis: e.target.value })}
            rows={2} placeholder="Análise do saving"
            className="w-full rounded-lg border border-border px-3 py-2 text-xs resize-none focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
        </div>

        <div className="flex justify-between pt-1">
          <button onClick={() => setStep(4)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-all">
            <ChevronLeft size={15} />Voltar
          </button>
          <button onClick={() => setStep(6)} className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold bg-primary text-white hover:bg-primary/90 transition-all shadow-sm">
            Próximo<ChevronRight size={15} />
          </button>
        </div>
      </div>
    );
  }

  function renderStep6() {
    return (
      <div className="space-y-5">
        {/* Resolvidos */}
        <div className="rounded-xl border border-border bg-white p-5">
          <SectionLabel number="21" title="Agressores Resolvidos" />
          <input type="text" value={resolvedTitle}
            onChange={(e) => setResolvedTitle(e.target.value)}
            placeholder="Título (ex: Mais de 30 agressores resolvidos em Janeiro)"
            className="w-full rounded-lg border border-border px-3 py-2 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
          <p className="text-xs text-muted-foreground mb-2 italic">Até 18 domínios.</p>
          <div className="grid grid-cols-3 gap-2">
            {resolved.map((r, i) => (
              <div key={i} className="flex gap-1">
                <input type="text" value={r.domain}
                  onChange={(e) => setResolved((prev) => prev.map((x, idx) => idx === i ? { domain: e.target.value } : x))}
                  placeholder="dominio.com.br"
                  className="flex-1 rounded-lg border border-border px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
                {resolved.length > 1 && (
                  <button onClick={() => setResolved((prev) => prev.filter((_, idx) => idx !== i))}
                    className="w-7 h-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-destructive border border-border">
                    <Trash2 size={11} />
                  </button>
                )}
              </div>
            ))}
          </div>
          {resolved.length < 18 && (
            <button onClick={() => setResolved([...resolved, { domain: "" }])}
              className="mt-3 flex items-center gap-2 text-sm text-primary hover:text-primary/80 font-medium transition-colors">
              <Plus size={14} />Adicionar
            </button>
          )}
        </div>

        {/* Próximos Passos */}
        <div className="rounded-xl border border-border bg-white p-5">
          <SectionLabel number="29" title="Próximos Passos" />
          {proximosPassos.map((p, i) => (
            <div key={i} className="flex items-start gap-2 mb-2">
              <input type="checkbox" checked={p.enabled}
                onChange={() => setProximosPassos((prev) => prev.map((x, idx) => idx === i ? { ...x, enabled: !x.enabled } : x))}
                className="mt-2 w-4 h-4 rounded text-primary focus:ring-primary" />
              <input type="text" value={p.text}
                onChange={(e) => setProximosPassos((prev) => prev.map((x, idx) => idx === i ? { ...x, text: e.target.value } : x))}
                className="flex-1 rounded-lg border border-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary" />
              <button onClick={() => setProximosPassos((prev) => prev.filter((_, idx) => idx !== i))}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-destructive border border-border">
                <Trash2 size={12} />
              </button>
            </div>
          ))}
          <button onClick={() => setProximosPassos([...proximosPassos, { text: "", enabled: true }])}
            className="flex items-center gap-2 text-sm text-primary hover:text-primary/80 font-medium transition-colors">
            <Plus size={14} />Adicionar
          </button>
        </div>

        {/* Preview & Download */}
        <div className="rounded-xl border-2 border-primary/30 bg-primary/5 p-5">
          <h3 className="font-bold text-primary mb-2">📊 Pronto pra gerar!</h3>
          <p className="text-xs text-muted-foreground mb-4">
            Vão ser gerados <strong>30 slides</strong>. Após baixar o .pptx, você pode abrir no Google Slides (Drive → upload) e refinar detalhes finos.
          </p>
          <button onClick={downloadPpt} disabled={generating}
            className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-primary text-white hover:bg-primary/90 transition-all shadow-sm disabled:opacity-60">
            {generating ? <Loader2 size={14} className="animate-spin" /> : <Presentation size={14} />}
            {generating ? "Gerando..." : "Baixar PPT (30 slides)"}
          </button>
        </div>

        <div className="flex justify-between pt-1">
          <button onClick={() => setStep(5)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-all">
            <ChevronLeft size={15} />Voltar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 bg-background overflow-hidden">
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-3xl mx-auto">
          <StepIndicator current={step} />
          <div className="bg-white rounded-2xl border border-border shadow-sm p-6">
            {step === 1 && renderStep1()}
            {step === 2 && renderStep2()}
            {step === 3 && renderStep3()}
            {step === 4 && renderStep4()}
            {step === 5 && renderStep5()}
            {step === 6 && renderStep6()}
          </div>
        </div>
      </div>
    </div>
  );
}
