"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { ExternalLink, QrCode } from "lucide-react";
import QRCode from "react-qr-code";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent } from "@/components/ui/popover";

const QR_HOVER_DELAY_MS = 2_000;
const QR_CLOSE_DELAY_MS = 180;

export function OfficialLinkQr({ url, title, visible = false, trailingAction }: { url: string; title: string; visible?: boolean; trailingAction?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const hintId = useId();
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const actionsRef = useRef<HTMLDivElement>(null);

  const cancelOpen = () => {
    if (openTimerRef.current) clearTimeout(openTimerRef.current);
    openTimerRef.current = null;
  };

  const cancelClose = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = null;
  };

  const startHover = () => {
    cancelClose();
    if (open) return;
    cancelOpen();
    openTimerRef.current = setTimeout(() => setOpen(true), QR_HOVER_DELAY_MS);
  };

  const finishHover = () => {
    cancelOpen();
    cancelClose();
    closeTimerRef.current = setTimeout(() => setOpen(false), QR_CLOSE_DELAY_MS);
  };

  useEffect(() => () => {
    if (openTimerRef.current) clearTimeout(openTimerRef.current);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
  }, []);

  if (visible) {
    return (
      <div className="flex w-full min-w-0 flex-col items-center gap-2.5">
        <figure className="rounded-lg border border-border/70 bg-white p-2.5" aria-label="QR Code para abrir o edital no celular">
          <QRCode value={url} size={144} bgColor="#ffffff" fgColor="#0f172a" level="M" />
          <figcaption className="sr-only">QR Code de {title} para abrir a publicação oficial no PNCP.</figcaption>
        </figure>
        <div className="flex w-full min-w-0 items-center gap-2">
          <Button asChild size="sm" className="h-11 min-w-0 basis-0 flex-1 shrink gap-2 px-2">
            <a href={url} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Abrir no PNCP</span>
            </a>
          </Button>
          {trailingAction}
        </div>
      </div>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div
          ref={actionsRef}
          className="flex min-w-0 sm:flex-1"
          onMouseEnter={startHover}
          onMouseLeave={finishHover}
          onFocus={() => { cancelOpen(); cancelClose(); setOpen(true); }}
          onBlur={(event) => {
            if (!actionsRef.current?.contains(event.relatedTarget)) finishHover();
          }}
        >
          <Button asChild className="min-w-0 flex-1 rounded-r-none bg-primary text-primary-foreground hover:bg-primary/90">
            <a href={url} target="_blank" rel="noopener noreferrer" aria-describedby={hintId}>
              <ExternalLink className="size-4" />
              <span className="truncate">Acessar edital no PNCP</span>
            </a>
          </Button>
          <Button
            type="button"
            className="size-11 shrink-0 rounded-l-none border-l border-primary-foreground/25 bg-primary px-0 text-primary-foreground hover:bg-primary/90"
            aria-label="Mostrar QR Code do edital"
            aria-describedby={hintId}
            aria-expanded={open}
            onClick={() => { cancelOpen(); cancelClose(); setOpen(true); }}
          >
            <QrCode className="size-4" aria-hidden="true" />
          </Button>
          <span id={hintId} className="sr-only">
            Mantenha o ponteiro por dois segundos ou use o botão de QR Code para abrir no celular.
          </span>
      </div>

      <PopoverContent
        align="center"
        side="top"
        sideOffset={10}
        anchor={actionsRef}
        className="w-56 rounded-xl p-3"
        aria-label="QR Code para abrir o edital no celular"
        onMouseEnter={cancelClose}
        onMouseLeave={finishHover}
        initialFocus={false}
        finalFocus={false}
      >
        <div className="mx-auto w-fit rounded-lg bg-white p-2">
          <QRCode value={url} size={144} bgColor="#ffffff" fgColor="#0f172a" level="M" />
        </div>
        <h3 className="mt-2 text-center text-sm font-semibold">Abra este edital no celular</h3>
        <p className="mt-1 text-center text-xs leading-4 text-foreground/75">
          Aponte a câmera para o QR Code. O endereço leva à publicação oficial no PNCP.
        </p>
        <p className="sr-only">QR Code de {title}</p>
      </PopoverContent>
    </Popover>
  );
}
