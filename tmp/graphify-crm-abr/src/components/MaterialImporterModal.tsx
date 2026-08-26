"use client";

import { useState, useRef } from "react";
import Papa from "papaparse";
import { 
  Upload, 
  X, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  Settings2,
  Calculator,
  ArrowRight
} from "lucide-react";
import { toast } from "sonner";

type MaterialMapping = {
  id: string;
  name: string;
  price: number;
};

type ImporterProps = {
  onImport: (total: number, scope: string) => void;
  onClose: () => void;
  availableMaterials: MaterialMapping[];
};

type CsvRow = Record<string, string | number | null | undefined>;

type PreviewItem = {
  name: string;
  qty: number;
  price: number;
  rowTotal: number;
  source: "csv" | "saas";
};

function normalizeMaterialText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getUniqueMatch(matches: MaterialMapping[]) {
  return matches.length === 1 ? matches[0] : null;
}

function findSafeMaterialMatch(name: string, materialHint: string, availableMaterials: MaterialMapping[]) {
  const candidates = [materialHint, name]
    .map((value) => normalizeMaterialText(value || ""))
    .filter(Boolean);

  for (const candidate of candidates) {
    const exactMatch = availableMaterials.find(
      (material) => normalizeMaterialText(material.name) === candidate,
    );
    if (exactMatch) {
      return exactMatch;
    }
  }

  for (const candidate of candidates) {
    const candidateMatches = availableMaterials.filter((material) => {
      const normalizedMaterial = normalizeMaterialText(material.name);
      return (
        candidate.length >= 4 &&
        normalizedMaterial.length >= 4 &&
        (candidate.includes(normalizedMaterial) || normalizedMaterial.includes(candidate))
      );
    });

    const uniqueMatch = getUniqueMatch(candidateMatches);
    if (uniqueMatch) {
      return uniqueMatch;
    }
  }

  return null;
}

function getCsvCell(row: CsvRow, column: string) {
  return String(row[column] ?? "").trim();
}

export function MaterialImporterModal({ onImport, onClose, availableMaterials }: ImporterProps) {
  const [step, setStep] = useState<"upload" | "mapping" | "preview">("upload");
  const [csvData, setCsvData] = useState<CsvRow[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [forceSaaS, setForceSaaS] = useState(false);
  
  // Mapping state
  const [mappedColumns, setMappedColumns] = useState({
    name: "",
    quantity: "",
    price: "",
  });

  const [previewResults, setPreviewResults] = useState<{
    items: PreviewItem[];
    total: number;
    matchedCount: number;
    unmatchedCount: number;
    generatedScope: string;
  }>({ items: [], total: 0, matchedCount: 0, unmatchedCount: 0, generatedScope: "" });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    if (!selectedFile.name.endsWith(".csv")) {
      toast.error("Por favor, selecione um arquivo CSV.");
      return;
    }

    Papa.parse(selectedFile, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const data = results.data as CsvRow[];
        if (data.length === 0) {
          toast.error("O arquivo CSV está vazio.");
          return;
        }
        setCsvData(data);
        const firstRow = data[0];
        const headers = Object.keys(firstRow);
        setHeaders(headers);
        setStep("mapping");
        
        // Auto-detect common headers
        const nameCol = headers.find(c => /nome|desc|design|item|material/i.test(c)) || "";
        const qtyCol = headers.find(c => /qtd|quant|qty/i.test(c)) || "";
        const priceCol = headers.find(c => /preço|valor|total|unit|price/i.test(c)) || "";
        
        setMappedColumns({ name: nameCol, quantity: qtyCol, price: priceCol });
      },
    });
  };

  const handleProcessPreview = () => {
    if (!mappedColumns.name) {
      toast.error("Selecione a coluna de Nome/Descrição.");
      return;
    }

    let total = 0;
    let matched = 0;
    let unmatched = 0;
    const uniqueMaterials = new Set<string>();
    const composition: Record<string, number> = {};
    
    // Dimension detection logic
    let maxWidth = 0;
    let maxHeight = 0;
    let maxDepth = 0;

    const items: PreviewItem[] = csvData.map((row) => {
      const name = getCsvCell(row, mappedColumns.name);
      const materialHint = getCsvCell(row, "Material") || getCsvCell(row, "material");
      const qty = parseFloat(getCsvCell(row, mappedColumns.quantity).replace(",", ".")) || 1;
      const priceFromCsv = parseFloat(getCsvCell(row, mappedColumns.price).replace(",", ".")) || 0;
      
      // Track dimensions
      Object.keys(row).forEach(key => {
        const val = parseFloat(getCsvCell(row, key).replace(",", ".")) || 0;
        if (/largura|width|dim1/i.test(key) && val > maxWidth) maxWidth = val;
        if (/altura|height|dim2/i.test(key) && val > maxHeight) maxHeight = val;
        if (/profundidade|depth|dim3/i.test(key) && val > maxDepth) maxDepth = val;
      });

      // Track composition
      composition[name] = (composition[name] || 0) + qty;

      let price = priceFromCsv;
      let source: PreviewItem["source"] = "csv";

      const match = findSafeMaterialMatch(name, materialHint, availableMaterials);

      if (forceSaaS && match) {
        price = match.price;
        source = "saas";
        matched++;
      } else if (price <= 0) {
        if (match) {
          price = match.price;
          matched++;
          source = "saas";
        } else {
          unmatched++;
        }
      } else {
        matched++;
      }

      if (match) {
        uniqueMaterials.add(match.name);
      } else {
        if (materialHint) uniqueMaterials.add(materialHint);
      }

      const rowTotal = price * qty;
      total += rowTotal;

      return { name, qty, price, rowTotal, source };
    });

    // Build Structured Scope
    let scopeText = `Resumo de Orçamento\n`;
    if (maxWidth || maxHeight || maxDepth) {
      scopeText += `Dimensões Gerais: ${maxWidth} x ${maxHeight} x ${maxDepth} mm (LxAxP)\n\n`;
    } else {
      scopeText += `\n`;
    }

    scopeText += `1. Especificações de Materiais\n`;
    uniqueMaterials.forEach(m => {
      scopeText += `- ${m}\n`;
    });
    
    scopeText += `\n2. Composição do Módulo\n`;
    Object.entries(composition).forEach(([name, qty]) => {
      scopeText += `- ${qty.toString().padStart(2, '0')}x ${name}\n`;
    });

    scopeText += `\n3. Observações\n- ${matched} itens foram precificados automaticamente.\n- ${unmatched} itens ficaram sem preço automático e podem exigir conferência.\n- Valor final depende da marca do MDF e tipo de corrediça.\n- Ferragens e acessórios conforme detalhamento técnico.`;

    setPreviewResults({ items, total, matchedCount: matched, unmatchedCount: unmatched, generatedScope: scopeText });
    setStep("preview");
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={onClose} />
      
      <div className="relative w-full max-w-2xl bg-card border border-border rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-5 border-b border-border flex items-center justify-between bg-secondary/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <Upload size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold">Importar do SketchUp</h2>
              <p className="text-xs text-muted-foreground">Converta sua lista de peças em custo de material.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-secondary rounded-full transition-colors">
            <X size={20} className="text-muted-foreground" />
          </button>
        </div>

        <div className="p-6">
          {step === "upload" && (
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="group border-2 border-dashed border-border hover:border-primary/50 rounded-2xl p-12 text-center cursor-pointer transition-all hover:bg-primary/5"
            >
              <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".csv" className="hidden" />
              <div className="w-16 h-16 bg-secondary rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                <FileText size={32} className="text-muted-foreground group-hover:text-primary transition-colors" />
              </div>
              <h3 className="text-sm font-bold">Clique para selecionar o arquivo</h3>
              <p className="text-xs text-muted-foreground mt-2 max-w-xs mx-auto">
                Selecione o arquivo CSV exportado pelo OpenCutList, Hellomob ou Cortecloud.
              </p>
            </div>
          )}

          {step === "mapping" && (
            <div className="space-y-6">
              <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-xl flex gap-3">
                <Settings2 className="text-amber-500 flex-shrink-0" size={18} />
                <p className="text-xs text-amber-500 font-medium leading-relaxed">
                  Identificamos as colunas abaixo. Verifique se o mapeamento está correto para que o sistema possa somar os valores.
                </p>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest pl-1">Coluna de Nome/Material</label>
                    <select 
                      value={mappedColumns.name}
                      onChange={(e) => setMappedColumns({ ...mappedColumns, name: e.target.value })}
                      className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-2 text-sm appearance-none cursor-pointer focus:ring-1 focus:ring-primary"
                    >
                      <option value="">Selecione...</option>
                      {headers.map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest pl-1">Coluna de Quantidade</label>
                    <select 
                      value={mappedColumns.quantity}
                      onChange={(e) => setMappedColumns({ ...mappedColumns, quantity: e.target.value })}
                      className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-2 text-sm appearance-none cursor-pointer focus:ring-1 focus:ring-primary"
                    >
                      <option value="">Selecione...</option>
                      {headers.map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest pl-1">Coluna de Preço/Total</label>
                  <select 
                    value={mappedColumns.price}
                    onChange={(e) => setMappedColumns({ ...mappedColumns, price: e.target.value })}
                    className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-2 text-sm appearance-none cursor-pointer focus:ring-1 focus:ring-primary"
                  >
                    <option value="">Selecione... (Caso vazio, usaremos o Banco SaaS)</option>
                    {headers.map(h => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>

                <div className="pt-2">
                  <label className="flex items-center gap-3 p-3 bg-secondary/40 border border-border rounded-xl cursor-pointer hover:bg-secondary/60 transition-all">
                    <input 
                      type="checkbox" 
                      checked={forceSaaS}
                      onChange={(e) => setForceSaaS(e.target.checked)}
                      className="w-4 h-4 rounded border-border text-primary focus:ring-primary/20"
                    />
                    <div className="flex-1">
                      <p className="text-xs font-bold">Ignorar preços do CSV</p>
                      <p className="text-[10px] text-muted-foreground">Usar exclusivamente meus valores pré-cadastrados no SaaS para itens encontrados.</p>
                    </div>
                  </label>
                </div>
              </div>

              <div className="pt-4 flex justify-between">
                <button onClick={() => setStep("upload")} className="text-sm font-bold text-muted-foreground hover:text-foreground">Voltar</button>
                <button 
                  onClick={handleProcessPreview}
                  className="flex items-center gap-2 px-6 py-2 bg-primary text-white rounded-xl text-sm font-bold hover:bg-primary/90 shadow-lg shadow-primary/20"
                >
                  Processar Lista
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {step === "preview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-emerald-500/5 border border-emerald-500/20 p-4 rounded-xl">
                  <div className="flex items-center gap-2 text-emerald-500 mb-1">
                    <CheckCircle2 size={16} />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Itens Mapeados</span>
                  </div>
                  <p className="text-2xl font-black">{previewResults.matchedCount}</p>
                </div>
                <div className="bg-amber-500/5 border border-amber-500/20 p-4 rounded-xl">
                  <div className="flex items-center gap-2 text-amber-500 mb-1">
                    <AlertCircle size={16} />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Sem Preço</span>
                  </div>
                  <p className="text-2xl font-black">{previewResults.unmatchedCount}</p>
                </div>
              </div>

              <div className="max-h-[300px] overflow-y-auto border border-border rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-secondary/50 sticky top-0 z-10">
                    <tr>
                      <th className="p-3 text-[10px] font-bold uppercase tracking-tight text-muted-foreground">Material</th>
                      <th className="p-3 text-[10px] font-bold uppercase tracking-tight text-muted-foreground text-center">Fonte</th>
                      <th className="p-3 text-[10px] font-bold uppercase tracking-tight text-muted-foreground text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40">
                    {previewResults.items.slice(0, 50).map((item, i) => (
                      <tr key={i} className="hover:bg-secondary/20">
                        <td className="p-3">
                          <p className="text-xs font-bold line-clamp-1">{item.name}</p>
                          <p className="text-[10px] text-muted-foreground">{item.qty} un x R$ {item.price.toFixed(2).replace(".", ",")}</p>
                        </td>
                        <td className="p-3 text-center">
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${item.source === "saas" ? "bg-primary/20 text-primary" : "bg-blue-500/20 text-blue-400"}`}>
                            {item.source.toUpperCase()}
                          </span>
                        </td>
                        <td className="p-3 text-right font-mono-num text-xs font-bold">
                          R$ {item.rowTotal.toFixed(2).replace(".", ",")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-primary/10 p-5 rounded-2xl flex items-center justify-between border border-primary/20">
                <button 
                  onClick={() => setStep("mapping")} 
                  className="text-sm font-bold text-muted-foreground hover:text-foreground px-4 py-2"
                >
                  Voltar
                </button>
                <button 
                  onClick={() => onImport(previewResults.total, previewResults.generatedScope)}
                  className="px-8 py-3 bg-primary text-white rounded-xl text-sm font-black hover:bg-primary/90 shadow-xl shadow-primary/30 flex items-center gap-2"
                >
                  <Calculator size={18} />
                  Usar Este Valor
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
