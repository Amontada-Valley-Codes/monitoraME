"use client";

import { useState } from "react";
import { toBlob, toPng, toSvg } from "html-to-image";
import { Copy, Download, FileDown, FileSpreadsheet, FileText, ImageDown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { downloadBlob, makeExport, type ExportDataset } from "@/shared/lib/export";

export type ChartImageDetail = { label: string; color: string; percentage: string; value: string };

function captureOptions(card: HTMLElement) {
  return {
    backgroundColor: getComputedStyle(card).backgroundColor || "#ffffff",
    cacheBust: true,
    filter: (node: HTMLElement) => node.dataset?.exportIgnore !== "true",
  };
}

export function CopyChartButton({ title, target, dataset, view }: {
  title: string;
  target: () => HTMLElement | null;
  dataset: ExportDataset;
  view: "chart" | "table";
}) {
  const [busy, setBusy] = useState(false);

  async function copyImage() {
    const itemName = view === "chart" ? "gráfico" : "tabela";
    const copiedMessage = view === "chart"
      ? "Gráfico copiado com a marca MonitoraME."
      : "Tabela copiada com a marca MonitoraME.";
    const card = target();
    if (!card) {
      toast.error(`Não foi possível localizar o ${itemName} para copiar.`);
      return;
    }

    setBusy(true);
    let exportHost: HTMLDivElement | null = null;
    try {
      const cardBounds = card.getBoundingClientRect();
      if (cardBounds.width <= 0 || cardBounds.height <= 0) {
        throw new Error("O card não possui dimensões válidas.");
      }
      await document.fonts?.ready;
      const clone = card.cloneNode(true) as HTMLElement;
      clone.querySelectorAll<HTMLElement>('[data-export-ignore="true"]').forEach((element) => element.remove());

      if (view === "chart") {
        const originalChart = card.querySelector<HTMLElement>('[role="group"]') ?? card;
        const clonedChart = clone.querySelector<HTMLElement>('[role="group"]') ?? clone;
        const findPlotSvg = (root: HTMLElement | null) => root
          ? Array.from(root.querySelectorAll<SVGSVGElement>("svg")).find((svg) =>
              svg.querySelector('g[transform^="translate("]')
            ) ?? null
          : null;
        const originalSvg = findPlotSvg(originalChart);
        const clonedSvg = findPlotSvg(clonedChart);
        if (!originalSvg || !clonedSvg) throw new Error("Não foi possível localizar o SVG do gráfico na composição.");
        const bounds = originalSvg.getBoundingClientRect();
        if (bounds.width <= 0 || bounds.height <= 0) throw new Error("O SVG ainda não terminou de renderizar.");
        const sourceParent = originalSvg.parentElement;
        const cloneParent = clonedSvg.parentElement;
        if (!sourceParent || !cloneParent) throw new Error("Não foi possível localizar o container do SVG.");
        const parentBounds = sourceParent.getBoundingClientRect();
        const svgOffsetX = bounds.left - parentBounds.left;
        const svgOffsetY = bounds.top - parentBounds.top;
        const pngDataUrl = await toPng(originalSvg as unknown as HTMLElement, {
          width: bounds.width,
          height: bounds.height,
          pixelRatio: Math.min(3, Math.max(2, window.devicePixelRatio || 1)),
          cacheBust: true,
        });
        if (!pngDataUrl.startsWith("data:image/png;base64,")) throw new Error("O SVG não foi convertido em PNG.");
        const image = document.createElement("img");
        image.src = pngDataUrl;
        image.alt = "Gráfico";
        image.style.cssText = `display:block;width:${bounds.width}px;height:${bounds.height}px;max-width:none;pointer-events:none`;

        // Keep the SVG tree (viewBox/defs/paths) for structural fidelity, but
        // render its PNG in the same layout slot so HTML overlays such as the
        // donut center remain above the slices as they do in the live chart.
        clonedSvg.style.setProperty("opacity", "0", "important");
        if (clonedSvg.style.gridArea) {
          image.style.gridArea = clonedSvg.style.gridArea;
        } else {
          image.style.position = "absolute";
          image.style.left = `${svgOffsetX}px`;
          image.style.top = `${svgOffsetY}px`;
        }
        clonedSvg.insertAdjacentElement("afterend", image);
      }

      const originalWidth = view === "table"
        ? Math.max(card.scrollWidth, card.clientWidth, cardBounds.width)
        : cardBounds.width;
      clone.style.setProperty("width", `${originalWidth}px`, "important");
      clone.style.setProperty("min-width", `${originalWidth}px`, "important");
      clone.style.setProperty("height", "auto", "important");
      clone.style.setProperty("max-height", "none", "important");
      clone.style.setProperty("overflow", "visible", "important");
      clone.style.setProperty("contain", "none", "important");

      if (view === "table") {
        clone.querySelectorAll<HTMLElement>("*").forEach((element) => {
          element.style.setProperty("max-height", "none", "important");
          element.style.setProperty("max-width", "none", "important");
        });
        clone.querySelectorAll<HTMLElement>('[data-slot="table-container"]').forEach((container) => {
          const table = container.querySelector("table");
          if (!table) return;
          const tableWidth = Math.max(table.scrollWidth, table.clientWidth, table.getBoundingClientRect().width);
          container.style.setProperty("width", `${tableWidth}px`, "important");
          container.style.setProperty("min-width", `${tableWidth}px`, "important");
          container.style.setProperty("max-width", "none", "important");
          container.style.setProperty("height", "auto", "important");
          container.style.setProperty("max-height", "none", "important");
          container.style.setProperty("overflow", "visible", "important");
        });
      }

      const brandFooter = document.createElement("footer");
      brandFooter.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:16px;margin:16px 24px 0;padding:12px 0 4px;border-top:1px solid rgba(148,163,184,.25);color:#94a3b8;font:500 12px/1.4 Arial,sans-serif";
      const brandLogo = document.createElement("img");
      brandLogo.src = "/brand/light-horizontal-logo.svg";
      brandLogo.alt = "MonitoraME";
      brandLogo.style.cssText = "display:block;width:112px;height:auto;max-width:none";
      const brandSource = document.createElement("span");
      brandSource.textContent = `Fonte: MonitoraME · ${new Date().toLocaleDateString("pt-BR")}`;
      brandFooter.append(brandLogo, brandSource);
      clone.appendChild(brandFooter);

      exportHost = document.createElement("div");
      Object.assign(exportHost.style, {
        position: "fixed", left: "0", top: "0", width: `${originalWidth}px`, height: "auto",
        overflow: "visible", pointerEvents: "none", opacity: "0", zIndex: "-1",
      });
      clone.style.setProperty("visibility", "visible", "important");
      clone.style.setProperty("opacity", "1", "important");
      exportHost.appendChild(clone);
      document.body.appendChild(exportHost);
      await brandLogo.decode();
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));

      const width = Math.max(clone.scrollWidth, clone.clientWidth, clone.getBoundingClientRect().width);
      const height = Math.max(clone.scrollHeight, clone.clientHeight, clone.getBoundingClientRect().height);
      if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
        throw new Error("A composição temporária não possui dimensões válidas.");
      }
      const pixelRatio = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
      const png = await toBlob(clone, {
        pixelRatio, width, height, canvasWidth: width * pixelRatio, canvasHeight: height * pixelRatio,
        backgroundColor: getComputedStyle(card).backgroundColor || "#ffffff", cacheBust: true,
      });
      if (!png || png.size === 0 || png.type !== "image/png") throw new Error("A captura não gerou um PNG válido.");
      const signature = new Uint8Array(await png.slice(0, 8).arrayBuffer());
      if (signature.join(",") !== "137,80,78,71,13,10,26,10") throw new Error("O arquivo gerado não tem assinatura PNG válida.");

      if (navigator.clipboard?.write && typeof ClipboardItem !== "undefined") {
        try {
          await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
          toast.success(copiedMessage);
          return;
        } catch {
          downloadBlob(png, `MonitoraME_${title.trim().replaceAll(/\s+/g, "_")}.png`);
          toast.warning(`Não foi possível copiar o ${itemName}. O PNG foi baixado.`);
          return;
        }
      }
      downloadBlob(png, `MonitoraME_${title.trim().replaceAll(/\s+/g, "_")}.png`);
      toast.warning(`Seu navegador não permite copiar ${itemName} como imagem. O PNG foi baixado.`);
    } catch (error) {
      console.error("Falha ao exportar card como PNG", error);
      toast.error(`Não foi possível copiar o ${itemName}. Tente novamente.`);
    } finally {
      exportHost?.remove();
      setBusy(false);
    }
  }
  async function download(format: "csv" | "xlsx" | "pdf") {
    setBusy(true);
    try {
      const blob = await makeExport(format, dataset);
      downloadBlob(blob, `MonitoraME_${title.trim().replaceAll(/\s+/g, "_")}.${format}`);
      toast.success(`Dados do ${view === "chart" ? "gráfico" : "tabela"} baixados em ${format.toUpperCase()}.`);
    } catch {
      toast.error(`Não foi possível exportar os dados do ${view === "chart" ? "gráfico" : "tabela"}.`);
    } finally {
      setBusy(false);
    }
  }

  async function downloadSvg() {
    const card = target();
    if (!card) {
      toast.error(`Não foi possível localizar a visualização do ${subject}.`);
      return;
    }

    setBusy(true);
    try {
      await document.fonts?.ready;
      const bounds = card.getBoundingClientRect();
      if (bounds.width <= 0 || bounds.height <= 0) throw new Error("A visualização ainda não está pronta.");
      const svgDataUrl = await toSvg(card, { ...captureOptions(card), width: bounds.width, height: bounds.height });
      if (!svgDataUrl.startsWith("data:image/svg+xml")) throw new Error("O arquivo SVG não foi gerado.");
      const svg = await fetch(svgDataUrl).then((response) => response.blob());
      if (!svg.size || !svg.type.includes("svg")) throw new Error("O arquivo gerado não é um SVG válido.");
      downloadBlob(svg, `MonitoraME_${title.trim().replaceAll(/\s+/g, "_")}_${view}.svg`);
      toast.success(`Visualização ${view === "chart" ? "do gráfico" : "da tabela"} baixada em SVG.`);
    } catch (error) {
      console.error("Falha ao exportar visualização como SVG", error);
      toast.error("Não foi possível gerar o SVG. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  async function downloadPdfWithVisualization() {
    const card = target();
    if (!card) {
      toast.error(`Não foi possível localizar a visualização do ${subject}.`);
      return;
    }

    setBusy(true);
    try {
      const { jsPDF } = await import("jspdf");
      const { default: autoTable } = await import("jspdf-autotable");
      const bounds = card.getBoundingClientRect();
      if (bounds.width <= 0 || bounds.height <= 0) throw new Error("A visualização ainda não está pronta.");

      const doc = new jsPDF({ orientation: dataset.columns.length > 4 ? "landscape" : "portrait" });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 14;
      doc.setFontSize(16);
      doc.text(title, margin, 16, { maxWidth: pageWidth - margin * 2 });
      doc.setFontSize(9);
      doc.setTextColor(90);
      doc.text(`Visualização selecionada: ${view === "chart" ? "gráfico" : "tabela"} \u00b7 Relatório visual e dados`, margin, 23);
      let tableStartY = 31;

      if (view === "chart") {
        await document.fonts?.ready;
        const image = await toPng(card, {
          ...captureOptions(card),
          width: bounds.width,
          height: bounds.height,
          pixelRatio: 4,
          canvasWidth: bounds.width * 4,
          canvasHeight: bounds.height * 4,
        });
        const maxImageWidth = pageWidth - margin * 2;
        const imageScale = Math.min(maxImageWidth / bounds.width, 90 / bounds.height);
        const imageWidth = bounds.width * imageScale;
        const imageHeight = bounds.height * imageScale;
        const imageX = (pageWidth - imageWidth) / 2;
        doc.addImage(image, "PNG", imageX, tableStartY, imageWidth, imageHeight, undefined, "FAST");
        tableStartY += imageHeight + 8;
      }

      if (tableStartY > pageHeight - 35) {
        doc.addPage();
        tableStartY = 18;
      }
      autoTable(doc, {
        startY: tableStartY,
        head: [dataset.columns],
        body: dataset.rows.map((row) => row.map((value) => typeof value === "number"
          ? new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 }).format(value)
          : value)),
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: { fillColor: [32, 88, 183] },
        didDrawPage: () => {
          const height = doc.internal.pageSize.getHeight();
          doc.setFontSize(8);
          doc.setTextColor(120);
          doc.text(`MonitoraME \u00b7 Dados ilustrativos | Página ${doc.getCurrentPageInfo().pageNumber}`, margin, height - 8);
        },
      });
      downloadBlob(doc.output("blob"), `MonitoraME_${title.trim().replaceAll(/\s+/g, "_")}_grafico_dados.pdf`);
      toast.success("Relatório visual e dados baixado em PDF.");
    } catch (error) {
      console.error("Falha ao gerar PDF com visualização", error);
      toast.error("Não foi possível gerar o PDF com visualização. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  const subject = view === "chart" ? "gráfico" : "tabela";

  return <Tooltip>
    <DropdownMenu>
      <TooltipTrigger asChild>
        <DropdownMenuTrigger asChild>
          <Button data-export-ignore="true" type="button" variant="outline" size="icon" className="size-9" disabled={busy} aria-label={`Exportar ${subject}: ${title}`}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
          </Button>
        </DropdownMenuTrigger>
      </TooltipTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => void copyImage()}><Copy className="size-4" />Copiar imagem PNG</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void downloadSvg()}><ImageDown className="size-4" />Baixar visualização SVG</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void download("csv")}><FileText className="size-4" />Baixar dados CSV</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void download("xlsx")}><FileSpreadsheet className="size-4" />Baixar dados Excel</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void download("pdf")}><FileText className="size-4" />PDF — somente dados</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void downloadPdfWithVisualization()}><FileDown className="size-4" />PDF — visualização + dados</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    <TooltipContent>Exportar {subject}</TooltipContent>
  </Tooltip>;
}
