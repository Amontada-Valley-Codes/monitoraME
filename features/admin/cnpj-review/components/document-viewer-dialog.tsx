"use client";

import { useState } from "react";
import { ZoomIn, ZoomOut, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import type { CnpjCardDocument } from "../types";
import Image from "next/image";

type Props = {
    document: CnpjCardDocument | null;
    isOpen: boolean;
    onClose: () => void;
};

export function DocumentViewerDialog({
    document,
    isOpen,
    onClose,
}: Props) {
    const [scale, setScale] = useState(1);
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

    const isImage = document?.mime_type.startsWith("image/") ?? false;

    // Funções de Zoom
    const handleZoomIn = () => setScale((prev) => Math.min(prev + 0.5, 4));
    const handleZoomOut = () => {
        setScale((prev) => {
            const newScale = Math.max(prev - 0.5, 1);
            if (newScale === 1) setPosition({ x: 0, y: 0 });
            return newScale;
        });
    };
    const handleResetZoom = () => {
        setScale(1);
        setPosition({ x: 0, y: 0 });
    };

    const handleMouseDown = (e: React.MouseEvent) => {
        if (scale > 1) {
            setIsDragging(true);
            setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
        }
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isDragging) return;
        setPosition({
            x: e.clientX - dragStart.x,
            y: e.clientY - dragStart.y,
        });
    };

    const handleMouseUp = () => setIsDragging(false);

    return (
        <Dialog
            open={isOpen && !!document}
            onOpenChange={(open) => {
                if (!open) {
                    handleResetZoom();
                    onClose();
                }
            }}
        >
            <DialogContent
                showCloseButton={false}
                className="flex h-[85dvh] w-[calc(100%-2rem)] max-w-4xl flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl"
            >
                <DialogHeader className="flex shrink-0 flex-row items-center justify-between space-y-0 border-b p-4">
                    <DialogTitle className="min-w-0 truncate pr-4 text-base font-medium">
                        {document?.file_name ?? "Visualizar documento"}
                    </DialogTitle>

                    <div className="flex shrink-0 items-center gap-2">
                        {/* Controles de Zoom visíveis apenas se for imagem */}
                        {document?.url && isImage && (
                            <div className="flex items-center gap-1 bg-muted/50 rounded-md p-1 border">
                                {scale > 1 && (
                                    <Button
                                        variant="ghost"
                                        size="icon-sm"
                                        className="h-7 w-7"
                                        onClick={handleResetZoom}
                                        title="Resetar Zoom"
                                    >
                                        <RotateCcw className="size-3.5" />
                                    </Button>
                                )}
                                
                                <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    className="h-7 w-7"
                                    onClick={handleZoomOut}
                                    disabled={scale <= 1}
                                    title="Diminuir Zoom"
                                >
                                    <ZoomOut className="size-4" />
                                </Button>
                                <span className="text-xs font-medium px-1.5 min-w-12 text-center">
                                    {Math.round(scale * 100)}%
                                </span>
                                <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    className="h-7 w-7"
                                    onClick={handleZoomIn}
                                    disabled={scale >= 4}
                                    title="Aumentar Zoom"
                                >
                                    <ZoomIn className="size-4" />
                                </Button>
                                
                            </div>
                        )}

                        <DialogClose
                            render={
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    className="h-8 w-8"
                                    aria-label="Fechar visualizador"
                                />
                            }
                        >
                            <X className="size-4" />
                            <span className="sr-only">Fechar</span>
                        </DialogClose>
                    </div>
                </DialogHeader>

                {/* Pad (Área do arquivo) */}
                <div 
                    className="flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-muted/30 p-4 relative select-none"
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                >
                    {document?.url ? (
                        isImage ? (
                            <div 
                                className={`w-full h-full flex items-center justify-center ${scale > 1 ? "cursor-grab active:cursor-grabbing" : ""}`}
                                onMouseDown={handleMouseDown}
                            >
                                <Image
                                    width={1000}
                                    height={1000}
                                    src={document.url}
                                    alt={document.file_name}
                                    className="max-h-full max-w-full rounded-md object-contain shadow-sm transition-transform duration-75 ease-out"
                                    style={{
                                        transform: `scale(${scale}) translate(${position.x / scale}px, ${position.y / scale}px)`,
                                    }}
                                    draggable={false}
                                />
                            </div>
                        ) : (
                            <iframe
                                src={document.url}
                                title={document.file_name}
                                className="h-full w-full rounded-md border-0 bg-white"
                            />
                        )
                    ) : (
                        <p className="text-sm text-muted-foreground">
                            Não há arquivo real disponível para visualização neste documento.
                        </p>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}