"use client";

import { cn } from "@/lib/utils";
import { useScroll } from "@/hooks/use-scroll";
import { Button } from "@/components/ui/button";
import { DesktopNav } from "@/components/desktop-nav";
import { MobileNav } from "@/components/mobile-nav";
import Link from "next/link";
import Image from "next/image";

export function Header() {
	const scrolled = useScroll(10);

	return (
		<>
		<header
			className={cn(
				"sticky top-0 z-50 w-full border-transparent border-b transition-[background-color,border-color,padding] duration-300 ease-out md:pb-0",
				scrolled && "fixed inset-x-0 top-0 border-border bg-background/95 backdrop-blur-sm supports-backdrop-filter:bg-background/50 md:border-transparent md:bg-transparent md:pt-2 md:backdrop-blur-none"
			)}
		>
			<nav
				aria-label="Navegação principal"
				className={cn(
					"mx-auto flex h-16 w-full items-center justify-between px-4 transition-[max-width,height,border-radius,background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] sm:px-6",
					scrolled
							? "max-w-7xl md:h-14 md:max-w-272 md:rounded-full md:border md:border-border md:bg-[var(--landing-header-bg)] md:shadow-sm md:backdrop-blur-sm"
						: "max-w-7xl md:rounded-none md:border-transparent md:bg-transparent md:shadow-none"
				)}
			>
				<div className="flex items-center gap-10">
					<Link className="rounded-lg px-2 py-2" href="/#inicio" aria-label="MonitoraME, início">
						<Image
							src="/brand/default-text-dark.svg"
							alt="MonitoraME"
							width={160}
							height={36}
							priority
							className="h-5 w-auto sm:h-6 dark:hidden"
						/>
						<Image
							src="/brand/light-horizontal-logo.svg"
							alt="MonitoraME"
							width={160}
							height={36}
							priority
							className="hidden h-5 w-auto sm:h-6 dark:block"
						/>
					</Link>
					<DesktopNav />
				</div>
				<div className="hidden items-center gap-2 md:flex">
					<Button size="lg" variant="secondary" className={cn(scrolled && "min-h-10")} asChild><Link href="/login">Entrar</Link></Button>
					<Button size="lg" variant="default" className={cn(scrolled && "min-h-10")} asChild><Link href="/register">Criar conta</Link></Button>
				</div>
				<MobileNav />
			</nav>
		</header>
		{scrolled && <div aria-hidden="true" className="h-16" />}
		</>
	);
}
