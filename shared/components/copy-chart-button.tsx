"use client";

import { useState } from "react";
import { Copy, Download, FileSpreadsheet, FileText, ImageDown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { downloadBlob, makeExport, type ExportDataset } from "@/shared/lib/export";

type ExportView = "chart" | "table";
export type ChartImageDetail = { label: string; color: string; percentage: string; value: string };
type Colors = { background: string; foreground: string; secondary: string; muted: string; border: string; primary: string };
type SvgOptions = { width: number; height: number; colors: Colors };

export function CopyChartButton({
  title,
  target,
  dataset,
  view,
  legend = [],
  imageDetails,
  imageCenter,
}: {
  title: string;
  target: () => HTMLElement | null;
  dataset: ExportDataset;
  view: ExportView;
  legend?: { label: string; color: string }[];
  imageDetails?: ChartImageDetail[];
  imageCenter?: { value: string; label: string };
}) {
  const [busy, setBusy] = useState(false);

  function createSvg({ width, height, colors }: SvgOptions) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    svg.setAttribute("width", String(width));
    svg.setAttribute("height", String(height));
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    const background = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    background.setAttribute("width", String(width));
    background.setAttribute("height", String(height));
    background.setAttribute("fill", colors.background);
    svg.appendChild(background);
    return svg;
  }

  function appendText(
    svg: SVGSVGElement,
    value: string,
    x: number,
    y: number,
    colors: Colors,
    options: { size?: number; weight?: string; color?: string; anchor?: string } = {},
  ) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", "text");
    node.setAttribute("x", String(x));
    node.setAttribute("y", String(y));
    node.setAttribute("fill", options.color ?? colors.foreground);
    node.setAttribute("font-family", "Arial, sans-serif");
    node.setAttribute("font-size", String(options.size ?? 16));
    node.setAttribute("font-weight", options.weight ?? "400");
    node.setAttribute("text-anchor", options.anchor ?? "start");
    node.textContent = value;
    svg.appendChild(node);
  }

  function buildChartImage(source: SVGSVGElement, colors: Colors, container: HTMLElement | null) {
    const bounds = source.getBoundingClientRect();
    const sourceWidth = Math.max(1, Math.round(bounds.width));
    const sourceHeight = Math.max(1, Math.round(bounds.height));
    const width = Math.max(1100, sourceWidth * 2);
    const detailedDonut = Boolean(imageDetails?.length && imageCenter);
    const chartWidth = detailedDonut ? Math.min(480, width - 64) : width - 64;
    const chartHeight = Math.round(sourceHeight * (chartWidth / sourceWidth));
    const chartTop = 88;
    const chartLeft = detailedDonut ? 56 : 32;
    const detailsLeft = chartLeft + chartWidth + 52;
    const legendColumns = Math.max(1, Math.floor(chartWidth / 280));
    const legendRows = Math.ceil(legend.length / legendColumns);
    const legendTop = chartTop + chartHeight + 20;
    const detailCount = imageDetails?.length ?? 0;
    const detailRowHeight = 64;
    const detailsTop = chartTop + 24;
    const detailsHeight = detailedDonut
      ? Math.max(detailCount * detailRowHeight, chartHeight - 48)
      : 0;
    const detailStep = detailCount > 1
      ? (detailsHeight - detailRowHeight) / (detailCount - 1)
      : 0;
    const height = detailedDonut
      ? Math.max(chartTop + chartHeight, detailsTop + detailsHeight) + 76
      : legendTop + legendRows * 30 + 52;
    const svg = createSvg({ width, height, colors });

    appendText(svg, title, 32, 52, colors, { size: 28, weight: "700" });

    const chart = source.cloneNode(true) as SVGSVGElement;
    const originals = Array.from(source.querySelectorAll<SVGElement>("*"));
    const rootStyle = getComputedStyle(source);
    for (const property of ["fill", "stroke", "stroke-width", "opacity", "font-family", "font-size", "font-weight", "color"]) {
      const value = rootStyle.getPropertyValue(property);
      if (value) chart.style.setProperty(property, value);
    }
    chart.querySelectorAll<SVGElement>("*").forEach((element, index) => {
      const computed = getComputedStyle(originals[index] ?? element);
      for (const property of ["fill", "stroke", "stroke-width", "opacity", "font-family", "font-size", "font-weight", "color"]) {
        const value = computed.getPropertyValue(property);
        if (value) element.style.setProperty(property, value);
      }
    });
    chart.setAttribute("x", String(chartLeft));
    chart.setAttribute("y", String(chartTop));
    chart.setAttribute("width", String(chartWidth));
    chart.setAttribute("height", String(chartHeight));
    chart.setAttribute("viewBox", source.getAttribute("viewBox") ?? `0 0 ${sourceWidth} ${sourceHeight}`);
    chart.style.setProperty("width", `${chartWidth}px`);
    chart.style.setProperty("height", `${chartHeight}px`);
    svg.appendChild(chart);
    const sourceBounds = source.getBoundingClientRect();
    const scale = chartWidth / sourceWidth;
    container?.querySelectorAll<HTMLElement>(".text-chart-label").forEach((label) => {
      const bounds = label.getBoundingClientRect();
      const style = getComputedStyle(label);
      const x = 32 + (bounds.left + bounds.width / 2 - sourceBounds.left) * scale;
      const y = chartTop + (bounds.top + bounds.height / 2 - sourceBounds.top) * (chartHeight / sourceHeight);
      appendText(svg, label.textContent?.trim() ?? "", x, y, colors, {
        size: Math.max(12, Number.parseFloat(style.fontSize) * scale),
        color: style.color || colors.secondary,
        anchor: "middle",
      });
    });
    imageDetails?.forEach((item, index) => {
      const y = detailsTop + index * detailStep;
      const probe = document.createElement("span");
      probe.style.color = item.color;
      probe.style.position = "absolute";
      probe.style.visibility = "hidden";
      (container ?? document.body).appendChild(probe);
      const color = getComputedStyle(probe).color || colors.foreground;
      probe.remove();

      const marker = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      marker.setAttribute("cx", String(detailsLeft + 8));
      marker.setAttribute("cy", String(y - 5));
      marker.setAttribute("r", "7");
      marker.setAttribute("fill", color);
      svg.appendChild(marker);
      const labelX = detailsLeft + 28;
      const estimatedLabelWidth = item.label.length * 10;
      const percentageX = Math.min(width - 56, labelX + estimatedLabelWidth + 16);
      appendText(svg, item.label, labelX, y, colors, { size: 18, weight: "600" });
      appendText(svg, item.percentage, percentageX, y, colors, { size: 18, weight: "700" });
      appendText(svg, item.value, labelX, y + 26, colors, { size: 16, color: colors.secondary });
    });
    if (detailedDonut && imageCenter) {
      const centerX = chartLeft + chartWidth / 2;
      const centerY = chartTop + chartHeight / 2;
      appendText(svg, imageCenter.value, centerX, centerY + 4, colors, { size: 26, weight: "700", color: colors.primary, anchor: "middle" });
      appendText(svg, imageCenter.label, centerX, centerY + 30, colors, { size: 14, color: colors.secondary, anchor: "middle" });
    }
    if (!detailedDonut) legend.forEach((item, index) => {
      const row = Math.floor(index / legendColumns);
      const column = index % legendColumns;
      const x = 32 + column * (chartWidth / legendColumns);
      const probe = document.createElement("span");
      probe.style.color = item.color;
      probe.style.position = "absolute";
      probe.style.visibility = "hidden";
      (container ?? document.body).appendChild(probe);
      const resolvedColor = getComputedStyle(probe).color || colors.foreground;
      probe.remove();
      const marker = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      marker.setAttribute("cx", String(x + 6));
      marker.setAttribute("cy", String(legendTop + row * 30 - 5));
      marker.setAttribute("r", "6");
      marker.setAttribute("fill", resolvedColor);
      svg.appendChild(marker);
      appendText(svg, item.label, x + 20, legendTop + row * 30, colors, { size: 15, color: resolvedColor });
    });
    appendText(svg, `Fonte: MonitoraME · ${new Date().toLocaleDateString("pt-BR")}`, 32, height - 24, colors, { size: 14, weight: "600", color: colors.secondary });
    return svg;
  }

  function buildTableImage(colors: Colors) {
    const margin = 32;
    const rowHeight = 44;
    const width = Math.max(900, Math.min(1800, dataset.columns.length * 260));
    const tableTop = 96;
    const footerHeight = 56;
    const height = tableTop + rowHeight * (dataset.rows.length + 1) + footerHeight;
    const svg = createSvg({ width, height, colors });
    const contentWidth = width - margin * 2;
    const columnWidth = contentWidth / Math.max(1, dataset.columns.length);
    const truncate = (value: string | number, maxChars: number) => {
      const label = String(value);
      return label.length > maxChars ? `${label.slice(0, Math.max(1, maxChars - 1))}…` : label;
    };

    appendText(svg, title, margin, 54, colors, { size: 28, weight: "700" });
    const header = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    header.setAttribute("x", String(margin));
    header.setAttribute("y", String(tableTop));
    header.setAttribute("width", String(contentWidth));
    header.setAttribute("height", String(rowHeight));
    header.setAttribute("rx", "6");
    header.setAttribute("fill", colors.muted);
    svg.appendChild(header);

    dataset.columns.forEach((column, index) => {
      appendText(svg, truncate(column, Math.floor(columnWidth / 9)), margin + index * columnWidth + 10, tableTop + 28, colors, { size: 15, weight: "700" });
    });
    dataset.rows.forEach((row, rowIndex) => {
      const y = tableTop + rowHeight * (rowIndex + 1);
      if (rowIndex % 2 === 1) {
        const stripe = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        stripe.setAttribute("x", String(margin));
        stripe.setAttribute("y", String(y));
        stripe.setAttribute("width", String(contentWidth));
        stripe.setAttribute("height", String(rowHeight));
        stripe.setAttribute("fill", colors.muted);
        stripe.setAttribute("opacity", ".35");
        svg.appendChild(stripe);
      }
      row.forEach((value, index) => {
        appendText(svg, truncate(value, Math.floor(columnWidth / 8)), margin + index * columnWidth + 10, y + 28, colors, { size: 14 });
      });
      const divider = document.createElementNS("http://www.w3.org/2000/svg", "line");
      divider.setAttribute("x1", String(margin));
      divider.setAttribute("x2", String(width - margin));
      divider.setAttribute("y1", String(y + rowHeight));
      divider.setAttribute("y2", String(y + rowHeight));
      divider.setAttribute("stroke", colors.border);
      svg.appendChild(divider);
    });
    appendText(svg, `Fonte: MonitoraME · ${new Date().toLocaleDateString("pt-BR")}`, margin, height - 20, colors, { size: 14, weight: "600", color: colors.secondary });
    return svg;
  }

  async function copyChart() {
    if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
      toast.error("Seu navegador nÃ£o permite copiar imagens para a Ã¡rea de transferÃªncia.");
      return;
    }

    const source = view === "chart" ? target()?.querySelector("svg") : null;
    if (view === "chart" && !source) {
      toast.error("NÃo foi possi­vel localizar o gráfico para copiar.");
      return;
    }

    setBusy(true);
    let objectUrl: string | undefined;
    try {
      const rootStyle = getComputedStyle(document.documentElement);
      const themeColor = (token: string, fallback: string) => rootStyle.getPropertyValue(token).trim() || fallback;
      const colors: Colors = {
        background: themeColor("--card", "#ffffff"),
        foreground: themeColor("--foreground", "#172033"),
        secondary: themeColor("--muted-foreground", "#64748b"),
        muted: themeColor("--muted", "#e8edf5"),
        border: themeColor("--border", "#d7deea"),
        primary: themeColor("--primary", "#5951d8"),
      };
      const svg = view === "chart"
        ? buildChartImage(source as SVGSVGElement, colors, target())
        : buildTableImage(colors);
      const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml;charset=utf-8" });
      objectUrl = URL.createObjectURL(blob);
      const image = new Image();
      image.src = objectUrl;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = Number(svg.getAttribute("width"));
      canvas.height = Number(svg.getAttribute("height"));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas indisponÃ­vel");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const png = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("PNG indisponÃ­vel")), "image/png"));
      await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
      toast.success(view === "chart" ? "Gráfico copiado" : "Tabela copiada como imagem.");
    } catch {
      toast.error("NÃo foi possi­vel copiar a imagem. Tente novamente.");
    } finally {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setBusy(false);
    }
  }

  async function download(format: "csv" | "xlsx" | "pdf") {
    setBusy(true);
    try {
      const blob = await makeExport(format, dataset);
      downloadBlob(blob, `MonitoraME_${title.trim().replaceAll(/\s+/g, "_")}.${format}`);
      toast.success(`Dados do grfico baixados em ${format.toUpperCase()}.`);
    } catch {
      toast.error("NÃo foi possi­vel exportar os dados do gráfico.");
    } finally {
      setBusy(false);
    }
  }

  return <Tooltip>
    <DropdownMenu>
      <TooltipTrigger asChild>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="outline" size="icon" className="size-9" disabled={busy} aria-label={`Exportar ${view === "chart" ? "gráfico" : "tabela"}: ${title}`}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
          </Button>
        </DropdownMenuTrigger>
      </TooltipTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => void copyChart()}><Copy className="size-4" />Copiar imagem PNG</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void download("csv")}><FileText className="size-4" />Baixar dados CSV</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void download("xlsx")}><FileSpreadsheet className="size-4" />Baixar dados Excel</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void download("pdf")}><ImageDown className="size-4" />Baixar tabela em PDF</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    <TooltipContent>Exportar {view === "chart" ? "gráfico" : "tabela"}</TooltipContent>
  </Tooltip>;
}
