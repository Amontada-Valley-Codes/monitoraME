import { cn } from "@/lib/utils";
import React from "react";
import { Button } from "@/components/ui/button";
import { Portal, PortalBackdrop } from "@/components/portal";
import { companyLinks, companyLinks2, productLinks } from "@/components/nav-links";
import { LinkItem } from "@/components/sheard";
import { XIcon, MenuIcon } from "lucide-react";

export function MobileNav() {
	const [open, setOpen] = React.useState(false);

	return (
		<div className="md:hidden">
			<Button
				aria-controls="mobile-menu"
				aria-expanded={open}
				aria-label={open ? "Fechar menu" : "Abrir menu"}
				className={cn(
					"relative border-0 bg-transparent shadow-none hover:bg-transparent active:translate-y-0",
					open && "invisible"
				)}
				onClick={() => setOpen(!open)}
				size="icon"
				variant="ghost"
			>
				<div
					className={cn(
						"transition-all",
						open ? "scale-100 opacity-100" : "scale-0 opacity-0"
					)}
				>
					<XIcon
					/>
				</div>
				<div
					className={cn(
						"absolute transition-all",
						open ? "scale-0 opacity-0" : "scale-100 opacity-100"
					)}
				>
					<MenuIcon
					/>
				</div>
			</Button>
			{open && (
				<Portal className="top-14 z-[60]">
					<PortalBackdrop />
					<Button
						aria-label="Fechar menu"
						className="absolute -top-11 right-4 z-50 border-0 bg-transparent shadow-none hover:bg-transparent active:translate-y-0"
						onClick={() => setOpen(false)}
						size="icon"
						variant="ghost"
					>
						<XIcon aria-hidden="true" />
					</Button>
					<div
						id="mobile-menu"
						className={cn(
							"min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 [touch-action:pan-y]",
							"data-[slot=open]:zoom-in-97 ease-out data-[slot=open]:animate-in"
						)}
						data-slot={open ? "open" : "closed"}
					>
						<div className="flex w-full flex-col gap-y-2">
							<span className="text-sm font-medium text-muted-foreground">Explorar dados</span>
							{productLinks.map((link) => (
								<LinkItem
									className="rounded-lg p-2 active:bg-muted dark:active:bg-muted/50"
									key={`product-${link.label}`}
									{...link}
								/>
							))}
							<span className="text-sm font-medium text-muted-foreground">Para quem</span>
							{companyLinks.map((link) => (
								<LinkItem
									className="rounded-lg p-2 active:bg-muted dark:active:bg-muted/50"
									key={`company-${link.label}`}
									{...link}
								/>
							))}
							{companyLinks2.map((link) => (
								<LinkItem
									className="rounded-lg p-2 active:bg-muted dark:active:bg-muted/50"
									key={`company-${link.label}`}
									{...link}
								/>
							))}
						</div>
						<div className="mt-5 flex flex-col gap-2">
							<Button nativeButton={false} size="lg" className="w-full rounded-full bg-[#f7931e] font-extrabold text-white hover:bg-[#df7908]" render={<a href="/login" />}>
								Entrar
							</Button>
							<Button nativeButton={false} size="lg" className="w-full rounded-full bg-[var(--landing-blue)] font-extrabold text-white hover:bg-[var(--landing-blue-2)]" render={<a href="#criar-conta" />}>
								Criar conta gratuita
							</Button>
						</div>
					</div>
				</Portal>
			)}
		</div>
	);
}
